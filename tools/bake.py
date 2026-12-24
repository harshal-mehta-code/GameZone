"""Bakes real cities into compact tiles for Wingbeat.
Sources: Overture Maps (buildings, water, land use, roads) and AWS Terrain Tiles. Both public S3.
Usage: python tools/bake.py [cityId ...]   (needs pyarrow shapely numpy pillow)"""
import sys, io, os, re, json, math, gzip, pickle, urllib.request, urllib.parse, concurrent.futures as cf
import warnings; warnings.filterwarnings('ignore')
import numpy as np, pyarrow.parquet as pq, shapely, shapely.wkb
from shapely.geometry import box
from shapely.ops import transform
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'../public/wingbeat/cities')
CACHE=os.environ.get('BAKE_CACHE','/tmp/wb-cache'); os.makedirs(CACHE,exist_ok=True)
REL='2026-12-16.0'; HOST='https://overturemaps-us-west-2.s3.amazonaws.com/'
Z=14; R=3; EXT=4096; G=33
def get(url,rng=None,tries=5):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url,headers={'Range':'bytes=%d-%d'%rng} if rng else {}),timeout=120).read()
        except Exception as e:
            if i==tries-1: raise
class RF(io.RawIOBase):
    def __init__(s,url,size): s.u,s.n,s.p=url,size,0
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.p
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def read(s,n=-1):
        if n<0: n=s.n-s.p
        n=min(n,s.n-s.p)
        if n<=0: return b''
        d=get(s.u,(s.p,s.p+n-1)); s.p+=len(d); return d
def listing(t):
    d=get(HOST+'?list-type=2&max-keys=1000&prefix=release/%s/%s/'%(REL,t)).decode()
    return list(zip(re.findall('<Key>(.*?)</Key>',d),map(int,re.findall('<Size>(.*?)</Size>',d))))
def index(t):
    p=os.path.join(CACHE,re.sub('[^a-z_]','_',t)+'.idx')
    if os.path.exists(p): return pickle.load(open(p,'rb'))
    def one(ks):
        k,s=ks; md=pq.ParquetFile(RF(HOST+k,s)).metadata; rows=[]
        cols={md.row_group(0).column(j).path_in_schema:j for j in range(md.num_columns)}
        for i in range(md.num_row_groups):
            rg=md.row_group(i); st=lambda c:rg.column(cols['bbox.'+c]).statistics
            rows.append((k,s,i,st('xmin').min,st('xmax').max,st('ymin').min,st('ymax').max))
        return rows
    with cf.ThreadPoolExecutor(24) as ex: out=[r for x in ex.map(one,listing(t)) for r in x]
    pickle.dump(out,open(p,'wb')); print(t,'row groups',len(out),flush=True); return out
def query(t,bb,cols):
    hits=[r for r in index(t) if r[3]<=bb[2] and r[4]>=bb[0] and r[5]<=bb[3] and r[6]>=bb[1]]
    def one(r):
        tb=pq.ParquetFile(RF(HOST+r[0],r[1]),pre_buffer=True).read_row_group(r[2],columns=cols+['bbox'])
        b=tb['bbox'].combine_chunks(); f=lambda n:np.asarray(b.field(n))
        m=(f('xmin')<=bb[2])&(f('xmax')>=bb[0])&(f('ymin')<=bb[3])&(f('ymax')>=bb[1])
        import pyarrow as pa; return tb.filter(pa.array(m)).drop(['bbox']).to_pylist()
    with cf.ThreadPoolExecutor(8) as ex: out=[x for y in ex.map(one,hits) for x in y]
    print('  ',t,len(hits),'groups',len(out),'rows',flush=True); return out
def m2t(lon,lat):
    n=2**Z; return (lon+180)/360*n,(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n
def t2ll(x,y): n=2**Z; return x/n*360-180, math.degrees(math.atan(math.sinh(math.pi*(1-2*y/n))))
def terrain(tx0,ty0,nt):
    """height grid across all tiles, G-1 cells per tile, light blur to strip building noise"""
    dz=2; step=1/(G-1); N=nt*(G-1)+1; H=np.zeros((N,N)); tiles={}
    def px(X,Y):
        k=(X//256,Y//256)
        if k not in tiles:
            d=np.asarray(Image.open(io.BytesIO(get('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png'%(Z-dz,k[0],k[1])))).convert('RGB')).astype(float)
            tiles[k]=d[...,0]*256+d[...,1]+d[...,2]/256-32768
        return tiles[k][Y%256,X%256]
    for j in range(N):
        for i in range(N):
            X=(tx0+i*step)/2**dz*256-.5; Y=(ty0+j*step)/2**dz*256-.5; a,b=int(X),int(Y); u,v=X-a,Y-b
            H[j,i]=(px(a,b)*(1-u)+px(a+1,b)*u)*(1-v)+(px(a,b+1)*(1-u)+px(a+1,b+1)*u)*v
    H=np.maximum(H,0)
    P=np.pad(H,1,'edge'); K=[[1,2,1],[2,4,2],[1,2,1]]
    return sum(K[a][b]*P[a:a+N,b:b+N] for a in range(3) for b in range(3))/16
class W:
    def __init__(s): s.b=bytearray()
    def u(s,v):
        v=int(v)
        while v>127: s.b.append(v&127|128); v>>=7
        s.b.append(v)
    def i(s,v): v=int(v); s.u((v<<1)^(v>>63))
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for q in getattr(g,'geoms',[]) for p in polys(q)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type=='LineString': return [g]
    return [p for q in getattr(g,'geoms',[]) for p in lines(q)]
def wring(w,c,cur):
    c=np.round(np.asarray(c)[:,:2]).astype(int); w.u(len(c))
    for x,y in c: w.i(x-cur[0]); w.i(y-cur[1]); cur[0],cur[1]=x,y
GREEN={'park','garden','grass','forest','wood','recreation_ground','cemetery','golf_course','pitch','playground','meadow','village_green','nature_reserve','national_park','protected','green','dog_park','fairway','shrub','scrub'}
MAJ={'motorway','trunk','primary'}; MID={'secondary','tertiary'}; MIN={'residential','unclassified','living_street','pedestrian'}
def bake(c):
    print(c['id'],flush=True); fx,fy=m2t(c['lon'],c['lat']); cx,cy=int(fx),int(fy); RR=R+1
    x0,y0,nt=cx-RR,cy-RR,2*RR+1; a=t2ll(x0,y0+nt); b=t2ll(x0+nt,y0); bb=(a[0],a[1],b[0],b[1])
    mpt=40075016.686*math.cos(math.radians(c['lat']))/2**Z; k=EXT/mpt
    def geom(r):
        g=shapely.wkb.loads(r['geometry'])
        def f(x,y,z=None): X,Y=m2t(np.asarray(x),np.asarray(y)); return (X-x0)*EXT,(Y-y0)*EXT
        return transform(f,g)
    B={}; W_={}; GR={}; RD={}
    cell=lambda g:(int(g.x//EXT),int(g.y//EXT))
    base=['id','geometry']
    parts=query('theme=buildings/type=building_part',bb,base+['height','min_height','num_floors','building_id','is_underground'])
    pid=set(p['building_id'] for p in parts if p['height'] and not p['is_underground'])
    blds=query('theme=buildings/type=building',bb,base+['height','min_height','num_floors','has_parts','is_underground'])
    n=nh=0; CL=[]
    for la,lo,rr in c.get('clear',[]):
        X,Y=m2t(lo,la); CL.append(shapely.Point((X-x0)*EXT,(Y-y0)*EXT).buffer(rr*k))
    for r in blds+parts:
        if r.get('is_underground'): continue
        if 'has_parts' in r and r['id'] in pid: continue
        h=r['height']
        if not h and r['num_floors']: h=r['num_floors']*3.3+1
        for g in polys(geom(r)):
            ar=g.area/k/k
            if ar<c.get('minA',22) or any(q.contains(g.centroid) for q in CL): continue
            if h: hh=h; nh+=1
            elif 'building_id' in r: continue
            else: hh=c['def']*(.7+.6*((int(g.centroid.x)*7+int(g.centroid.y)*13)%17)/17)*(1 if ar>90 else .55)
            if hh<2.5: continue
            s=g.simplify((1.2 if ar<1500 else 1.6)*k)
            s=polys(s if s.is_valid else s.buffer(0))
            if not s: continue
            s=max(s,key=lambda q:q.area); t=cell(s.representative_point())
            if not(0<=t[0]<nt and 0<=t[1]<nt): continue
            ring=abs(t[0]-RR)>R or abs(t[1]-RR)>R
            if ring and hh<22 and ar<1200: continue
            B.setdefault(t,[]).append((list(shapely.geometry.polygon.orient(s).exterior.coords)[:-1],hh,min(r['min_height'] or 0,hh-1))); n+=1
    print('   buildings',n,'with height',nh)
    def addpoly(D,r,minA):
        if 'Polygon' not in (g:=geom(r)).geom_type: return
        if not g.is_valid: g=g.buffer(0)
        g=g.simplify(2*k)
        x1,y1,x2,y2=g.bounds
        for tx in range(max(0,int(x1//EXT)),min(nt-1,int(x2//EXT))+1):
            for ty in range(max(0,int(y1//EXT)),min(nt-1,int(y2//EXT))+1):
                q=g.intersection(box(tx*EXT-80,ty*EXT-80,(tx+1)*EXT+80,(ty+1)*EXT+80))
                D.setdefault((tx,ty),[]).extend(p for p in polys(q) if p.area>minA*k*k)
    for r in query('theme=base/type=water',bb,base+['subtype','class']):
        if r['class'] in('swimming_pool','fountain','drain','ditch'): continue
        addpoly(W_,r,120)
    for r in query('theme=base/type=land_use',bb,base+['subtype','class']):
        if r['class'] in GREEN or r['subtype'] in('park','golf'): addpoly(GR,r,300)
    for r in query('theme=transportation/type=segment',bb,base+['subtype','class']):
        cl=r['class']; q=0 if cl in MAJ else 1 if cl in MID else 2 if cl in MIN else -1
        if r['subtype']!='road' or q<0: continue
        g=geom(r).simplify(1.5*k); x1,y1,x2,y2=g.bounds
        for tx in range(max(0,int(x1//EXT)),min(nt-1,int(x2//EXT))+1):
            for ty in range(max(0,int(y1//EXT)),min(nt-1,int(y2//EXT))+1):
                RD.setdefault((tx,ty),[]).extend((q,l) for l in lines(g.intersection(box(tx*EXT-40,ty*EXT-40,(tx+1)*EXT+40,(ty+1)*EXT+40))) if l.length>10*k)
    H=terrain(x0,y0,nt); d=os.path.join(OUT,c['id']); os.makedirs(d,exist_ok=True); tot=0
    for tx in range(nt):
        for ty in range(nt):
            w=W(); ox,oy=tx*EXT,ty*EXT; off=lambda cs:[(p[0]-ox,p[1]-oy) for p in cs]; cur=[0,0]
            bs=sorted(B.get((tx,ty),[]),key=lambda b:(int(b[0][0][1]//256),b[0][0][0])); w.u(len(bs))
            for ring,h,mh in bs: w.u(round(h*4)); w.u(round(mh*4)); wring(w,off(ring),cur)
            for D in(W_,GR):
                ps=D.get((tx,ty),[]); w.u(len(ps))
                for p in ps:
                    rs=[p.exterior]+[r for r in p.interiors if abs(shapely.Polygon(r).area)>200*k*k]; w.u(len(rs))
                    for r in rs: wring(w,off(list(r.coords)[:-1]),cur)
            rs=sorted(RD.get((tx,ty),[]),key=lambda r:-r[0]); w.u(len(rs))
            for q,l in rs: w.u(q); wring(w,off(l.coords),cur)
            hg=np.round(H[ty*(G-1):(ty+1)*(G-1)+1,tx*(G-1):(tx+1)*(G-1)+1]*10).astype(int).ravel(); p=0
            for v in hg: w.i(v-p); p=v
            z=gzip.compress(bytes(w.b),9,mtime=0); tot+=len(z); open(os.path.join(d,'%d_%d.bin'%(x0+tx,y0+ty)),'wb').write(z)
    print('   %.2f MB'%(tot/1e6),'hmax',H.max(),flush=True)
    return dict(id=c['id'],name=c['name'],lat=c['lat'],lon=c['lon'],x0=x0,y0=y0,n=nt,spots=c['spots'])
if __name__=='__main__':
    cs=json.load(open(os.path.join(HERE,'cities.json'))); want=sys.argv[1:]
    os.makedirs(OUT,exist_ok=True); mp=os.path.join(OUT,'index.json')
    from concurrent.futures import ProcessPoolExecutor
    for t in('buildings/type=building_part','buildings/type=building','base/type=water','base/type=land_use','transportation/type=segment'): index('theme='+t)
    todo=[c for c in cs if not want or c['id'] in want]
    man={m['id']:m for m in json.load(open(mp))} if os.path.exists(mp) else {}
    with ProcessPoolExecutor(min(4,len(todo))) as ex:
        for c,m in zip(todo,ex.map(bake,todo)): man[c['id']]=m
    json.dump([man[q['id']] for q in cs if q['id'] in man],open(mp,'w'),ensure_ascii=False)
