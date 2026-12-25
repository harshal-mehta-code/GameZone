import * as THREE from 'three';
const C = (h) => new THREE.Color().setHex(h);
const px1 = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
/** One shared uniform set drives every material, so time of day and weather change the whole scene together. All light is linear HDR. */
export const U = {
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0.3, 0.6, 0.4) }, uSunCol: { value: C(0xffffff) }, uAmb: { value: C(0x8899bb) },
  uHor: { value: C(0xbcd8f0) }, uGlow: { value: C(0xffd9a0) }, uNight: { value: 0 }, uFar: { value: 3800 }, uFog: { value: 1 },
  uCloud: { value: 0.35 }, uWet: { value: 0 }, uFlash: { value: 0 }, uAur: { value: 0 }, uSnow: { value: 0 }, uPx: { value: 900 }, uQ: { value: 1 },
  uPano: { value: px1(91, 91, 91) }, uBase: { value: px1(120, 150, 200) }, uPR: { value: new THREE.Vector2(7, 2.5) }, uRot: { value: 0 },
  uSh0: { value: null }, uSh1: { value: null }, uShM0: { value: new THREE.Matrix4() }, uShM1: { value: new THREE.Matrix4() }, uShOn: { value: new THREE.Vector2() },
  uHgt: { value: null }, uHgtR: { value: new THREE.Vector4(0, 0, 0, 0) }, uMatC: { value: null }, uMatN: { value: null }, uBird: { value: new THREE.Vector4(0, -999, 0, 2) },
  uW0: { value: C(0xb8a58c) }, uW1: { value: C(0x8f8f96) }, uW2: { value: C(0xa3644c) }, uW3: { value: C(0x6f8ca3) }, uRoof: { value: C(0x77716a) }, uGround: { value: C(0x8b8880) }, uGreen: { value: C(0x4f7d3a) }, uWater: { value: C(0x1d5a78) }, uLit: { value: C(0xffc46b) },
};
export const ATMO = /* glsl */ `
precision highp float;precision highp sampler2DShadow;precision highp sampler2DArray;
uniform float uTime,uNight,uFar,uFog,uCloud,uWet,uFlash,uAur,uSnow,uRot,uQ;
uniform vec3 uSun,uSunCol,uAmb,uHor,uGlow;uniform vec2 uPR,uShOn;uniform vec4 uHgtR,uBird;uniform mat4 uShM0,uShM1;
uniform sampler2D uPano,uBase,uHgt;uniform sampler2DShadow uSh0,uSh1;uniform sampler2DArray uMatC,uMatN;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
// ---- photographed sky: smooth HDR base times a sharp detail panorama
vec2 skyUv(vec3 d){return vec2(atan(d.x,-d.z)*.15915494+uRot,1.-asin(clamp(d.y,0.,1.))*.63661977);}
vec3 skyBase(vec3 d){return textureLod(uBase,skyUv(d),0.).rgb+uFlash*vec3(.5,.55,.7);}
vec3 skyTex(vec3 d,float lod){vec2 u=skyUv(d);return textureLod(uBase,u,0.).rgb*exp2(textureLod(uPano,u,lod).rgb*uPR.x-uPR.y)+uFlash*vec3(.5,.55,.7);}
// ---- air: haze thins with height and glows towards the sun
vec3 fogged(vec3 c,vec3 wp){
  vec3 v=wp-cameraPosition;float d=length(v);v/=d;
  float hz=1.-exp(-d*uFog*.000105*mix(1.35,.45,clamp((cameraPosition.y+wp.y)*.0011,0.,1.)));
  float f=max(hz*.94,smoothstep(.74,.985,d/uFar));vec3 dir=normalize(vec3(v.x,clamp(v.y,0.,.3)+.03,v.z));
  vec3 k=skyBase(dir);float l=dot(k,vec3(.3,.5,.2)),cap=dot(uAmb,vec3(.3,.5,.2))*1.9;k*=cap/(cap+max(l-cap*.45,0.));return mix(c,k,f);
}
// ---- sun shadows: a sharp map around the bird, a wide one for the skyline
float sh4(sampler2DShadow s,vec3 q,float r){return .25*(textureLod(s,q+vec3(r,r*.4,0.),0.)+textureLod(s,q+vec3(-r*.4,r,0.),0.)+textureLod(s,q+vec3(-r,-r*.4,0.),0.)+textureLod(s,q+vec3(r*.4,-r,0.),0.));}
float shadow(vec3 p,vec3 n){
  float s=1.;vec3 q=(uShM0*vec4(p+n*.38,1.)).xyz;vec2 e=abs(q.xy-.5);float m=max(e.x,e.y),k=smoothstep(.43,.485,m);
  if(uShOn.y>.5&&k>0.){vec3 w=(uShM1*vec4(p+n*2.2,1.)).xyz;vec2 g=abs(w.xy-.5);float o=max(g.x,g.y);if(o<.495)s=mix(sh4(uSh1,w-vec3(0.,0.,.0009),.00042),1.,smoothstep(.44,.49,o));}
  if(uShOn.x>.5&&k<1.)s=mix(sh4(uSh0,q-vec3(0.,0.,.00022),.00042),s,k);
  vec3 a=p-uBird.xyz;float t=-dot(a,uSun);if(t>0.&&t<260.){float d=length(a+uSun*t),w=uBird.w+t*.012;s*=1.-.62*smoothstep(w,w*.25,d)*(1.-t/260.);}
  return s;
}
// ---- how much sky a point can see, read from a map of rooftop heights
float hgt(vec2 xz,float lod){return textureLod(uHgt,(xz-uHgtR.xy)*uHgtR.z+.5,lod).r;}
float skyVis(vec3 p,vec3 n){
  vec2 u=(p.xz-uHgtR.xy)*uHgtR.z;float e=max(abs(u.x),abs(u.y));if(uHgtR.w<.5||e>.49)return .82;
  float o=0.,r=4.;for(int i=0;i<3;i++){float h=hgt(p.xz+n.xz*r*.9,.6+float(i)*1.5);o+=(.42-.07*float(i))*clamp((h-p.y)/(r*1.7),0.,1.);r*=3.1;}
  return mix(exp(-1.75*o),.82,smoothstep(.42,.49,e));
}
vec3 ambient(vec3 n){vec3 s=skyBase(normalize(n+vec3(0.,.75,0.)));return mix(uAmb,s,.36)*(.68+.32*n.y)+(uSunCol*.075*max(uSun.y+.25,0.)+uAmb*.14)*(1.-n.y)*.9+uSunCol*.018;}
// ---- reflections: sky, plus the real skyline by marching the height map
vec3 refl(vec3 p,vec3 R,float lod){
  vec3 s=skyTex(vec3(R.x,max(R.y,.015),R.z),lod);float hit=0.;
  if(uQ>.5&&uHgtR.w>.5){float t=16.;for(int i=0;i<4;i++){vec3 q=p+R*t;vec2 u=abs((q.xz-uHgtR.xy)*uHgtR.z);if(max(u.x,u.y)<.48)hit=max(hit,smoothstep(-2.,7.,hgt(q.xz,float(i)*.8+.5)-q.y));t*=2.5;}}
  hit=max(hit,smoothstep(.0,-.12,R.y));
  vec3 b=(uAmb*.24+uSunCol*.085)*(.7+.6*h21(floor(p.xz*.02+R.xz*9.)))+uNight*vec3(1.,.72,.42)*.16;return mix(s,mix(b,skyBase(normalize(vec3(R.x,.05,R.z))),.18),hit);
}
float ggx(vec3 n,vec3 V,float a){vec3 h=normalize(V+uSun);float d=max(dot(n,h),0.);float a2=a*a;float k=d*d*(a2-1.)+1.;return a2/(3.14159*k*k)*max(dot(n,uSun),0.);}
vec3 glow(vec3 c){return c*c*2.1;}
vec3 fin(vec3 c){return c;}
`;
export const mat = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: 'precision highp float;\n' + o.vertexShader, fragmentShader: ATMO + o.fragmentShader });

/** Facades. Windows are cut into the wall with parallax, have rooms, curtains and frames behind the glass, and reflect the real skyline. */
export const buildingMat = () => mat({
  side: THREE.DoubleSide,
  vertexShader: `attribute vec4 aPos;attribute vec4 aAux;attribute vec2 aHt;
varying vec3 vW;varying vec3 vN;varying vec4 vI;varying float vF;
void main(){vec4 w=modelMatrix*vec4(aPos.xyz*.1,1.);vW=w.xyz;float f=aAux.w;vec2 h=aAux.xy/127.;
 vN=f==1.||f==3.?vec3(0.,1.,0.):f==-1.?vec3(0.,-1.,0.):f==4.||f==6.?vec3(h.x,sqrt(max(0.,1.-dot(h,h))),h.y):vec3(h.x,0.,h.y);
 vI=vec4(aPos.w*.1,aHt.x*.1,aAux.z,aHt.y*.1);vF=f;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform vec3 uW0,uW1,uW2,uW3,uRoof,uLit;varying vec3 vW;varying vec3 vN;varying vec4 vI;varying float vF;
vec2 bx(vec2 f,vec2 lo,vec2 hi,vec2 w){return smoothstep(lo-w,lo+w,f)*(1.-smoothstep(hi-w,hi+w,f));}
void main(){
 vec3 n=normalize(vN),V=cameraPosition-vW;float dist=length(V);V/=dist;
 float fl=floor(vF+.5),sd=floor(vI.z+.5),H=vI.w,r=h11(sd*1.7+3.),r2=h11(sd*3.1+9.),r3=h11(sd*7.3+1.);
 bool wall=fl==0.&&gl_FrontFacing;if(fl==0.&&!gl_FrontFacing)n=-n;
 float glass=step(.5,smoothstep(50.,95.,H+r*40.)*step(.28,r2));
 // material: colour from the city, surface from a photographed texture
 float kind=r<.34?1.:r<.62?2.:r<.84?0.:3.;vec3 tint=r<.34?uW0:r<.62?uW1:r<.84?uW2:uW3;tint=mix(tint,vec3(dot(tint,vec3(.3,.5,.2))),.28)*(.78+.44*r2);float lay=kind,sc=kind<.5?1.12:kind<1.5?2.5:kind<2.5?3.4:3.;
 if(glass>.5){tint=mix(vec3(.2,.21,.22),vec3(.42,.43,.44),r3);lay=3.;}
 vec2 uv=vec2(vI.x,vI.y)/sc;vec3 T=vec3(-n.z,0.,n.x),B=vec3(0.,1.,0.);
 if(fl==1.||fl==3.||fl==-1.){uv=vW.xz/3.6;lay=5.;T=vec3(1.,0.,0.);B=vec3(0.,0.,-1.);tint=mix(uRoof,vec3(dot(uRoof,vec3(.33))),.35)*(.6+.8*r2);if(r3>.72)tint=mix(tint,vec3(.62,.61,.58),.7);}
 else if(fl==0.&&!wall){lay=2.;uv=vec2(vI.x,vI.y)/5.;tint=mix(tint,vec3(.4),.5);}
 else if(fl==2.){lay=4.;uv=vec2(vI.x,vI.y)/3.;tint=mix(vec3(.34,.35,.36),vec3(.55,.54,.52),h11(sd+vI.w));}
 else if(fl==5.||fl==6.){lay=3.;uv=vec2(vI.x*2.,vI.y*.3);tint=fl==5.?vec3(.2,.12,.07):vec3(.13,.1,.08);}
 else if(fl==4.){vec2 d=normalize(n.xz+1e-4);bool clay=uRoof.r>uRoof.b*1.5;uv=vec2(dot(vW.xz,vec2(-d.y,d.x)),dot(vW.xz,d)/max(n.y,.3))/(clay?4.4:4.6);if(clay)uv=uv.yx;lay=clay?6.:7.;T=normalize(vec3(-d.y,0.,d.x));B=cross(n,T);tint=uRoof*(.55+.6*r2);}
 vec3 mc=texture(uMatC,vec3(uv,lay)).rgb,mn=texture(uMatN,vec3(uv,lay)).rgb;vec3 alb=tint*mc*mc*3.96;mn.xy=mn.xy*2.-1.;
 float vis=skyVis(vW,n);float sh=dot(n,uSun)>-.05?shadow(vW,n):0.;vec3 col,em=vec3(0.);
 vec3 bn=normalize(n+(T*mn.x+B*mn.y)*.85);
 if(!wall){
  float g=vn(vW.xz*.12+sd)*.6+vn(vW.xz*.6)*.4;alb*=.68+.62*g;
  if(fl==2.){float lv=smoothstep(.3,.5,abs(fract(vI.y*4.)-.5));alb*=mix(1.,.55,lv*step(.5,h11(vI.w*3.+sd)));}
  if(n.y>.4)alb=mix(alb,vec3(.86,.9,.96),uSnow*(.75+.25*g));
  if(H>70.&&fl==1.){float b=step(.985,h21(floor(vW.xz/9.)));em+=vec3(1.,.06,.03)*b*uNight*(.5+.5*sin(uTime*2.5+sd))*5.;}
  col=alb*(ambient(bn)*vis+uSunCol*max(dot(bn,uSun),0.)*sh);col+=uSunCol*ggx(bn,V,.55)*sh*.04;
  if(uWet>.01&&n.y>.4){float pd=smoothstep(.45,.62,vn(vW.xz*.16+sd));col*=1.-.4*uWet;col+=skyBase(reflect(-V,n))*uWet*(.06+.4*pow(1.-max(dot(n,V),0.),4.))*(.35+.65*pd);}
 }else{
  // ---- window layout
  float gf=H>10.&&r2>.35?4.4:0.;bool shop=vI.y<gf;vec2 cell,lo,hi;float dp;bool res=false;
  if(shop){cell=vec2(4.8,4.4);lo=vec2(.05,.1);hi=vec2(.95,.7);dp=.35;}
  else if(glass>.5){cell=vec2(1.5+.8*r3,3.8);lo=vec2(.025,.012);hi=vec2(.975,.988);dp=.05;}
  else if(kind>1.5&&kind<2.5&&r3>.45){cell=vec2(1.7,3.5);lo=vec2(.035,.3);hi=vec2(.965,.84);dp=.34;}
  else{cell=vec2(2.4+1.5*r,3.3);lo=vec2(.29,.23);hi=vec2(.71,.8);dp=.24;res=true;}
  vec2 P=vec2(vI.x,vI.y-(shop?0.:gf))/cell,id=floor(P),f=P-id,fw=fwidth(vec2(vI.x,vI.y))/cell+1e-4;float fm=max(fw.x,fw.y),near=1.-smoothstep(.05,.28,fm),far=smoothstep(.35,1.1,fm);
  float ok=step(vI.y,H-1.3)*step(.15,vI.y);vec2 o2=bx(f,lo,hi,fw*.75);float op=mix(o2.x*o2.y,(hi.x-lo.x)*(hi.y-lo.y),far)*ok;
  // ---- wall
  float st=vn(vec2(vI.x*.55+sd*3.,vI.y*.035)),mac=vn(vec2(vI.x,vI.y)*.07+sd);alb*=(.84+.14*st+.22*mac)*mix(.72,1.,smoothstep(0.,7.,vI.y));
  if(res){float un=smoothstep(lo.y,lo.y-.22,f.y)*step(f.y,lo.y)*bx(f,vec2(lo.x-.03,-1.),vec2(hi.x+.03,2.),fw).x;alb*=1.-.22*(1.-un)*un*4.*near;float sill=bx(f,vec2(lo.x-.04,lo.y-.045),vec2(hi.x+.04,lo.y),fw).x*bx(f,vec2(lo.x-.04,lo.y-.045),vec2(hi.x+.04,lo.y),fw).y;alb=mix(alb,vec3(.5,.49,.46),sill*.7*near);}
  if(!shop&&glass<.5){float sl=1.-smoothstep(.035,.035+fw.y*1.5,abs(f.y-.02));alb*=1.-.28*sl*near;}
  float cor=smoothstep(H-1.5,H-1.35,vI.y);alb*=1.-.25*smoothstep(.12,.0,abs(vI.y-H+1.4))*near;alb*=1.+.12*cor;
  if(shop&&f.y>.74&&ok>.5){float sg=step(.7,h21(vec2(id.x,sd)));vec3 sc2=mix(alb*.45,.20*(.62+.38*cos(6.283*(h11(sd+id.x*.7)+vec3(0.,.33,.67)))),sg);alb=mix(alb,sc2,step(.05,f.x)*step(f.x,.95));em+=sc2*uNight*1.6*sg*step(.05,f.x)*step(f.x,.95)*step(f.y,.94);}
  float sun=max(dot(bn,uSun),0.)*sh;vec3 amb=ambient(bn)*vis,lit0=amb+uSunCol*sun;
  float lampY=exp(-max(vI.y-2.,0.)/7.);vec3 lampC=mix(uLit,vec3(1.,.56,.22),.6)*uNight*(.75*lampY+.05);lit0+=lampC;
  vec3 wc=alb*lit0;wc=mix(wc,wc*.75,uWet);col=wc;
  if(op>.002){
   float vt=-dot(V,T),vq=max(dot(V,n),.05);vec2 par=vec2(vt,-V.y)/vq*dp/cell*near;par=clamp(par,-.9,.9);vec2 g=f+par;
   vec2 p2=bx(g,lo,hi,fw*.75);float pane=mix(1.,p2.x*p2.y,near);
   // the cut edge of the wall
   vec2 ov=max(lo-g,g-hi);vec3 jn=ov.x>ov.y?(g.x<lo.x?T:-T):(g.y<lo.y?B:-B);vec3 rev=alb*(ambient(jn)*vis*.55+uSunCol*max(dot(jn,uSun),0.)*sh*.8+lampC);
   // glass
   vec2 q=clamp((g-lo)/(hi-lo),0.,1.),sz=(hi-lo)*cell,ed=min(q,1.-q)*sz,wf=fw*cell;float fr=1.-smoothstep(.055,.055+wf.x+wf.y,min(ed.x,ed.y));
   if(res){fr=max(fr,1.-smoothstep(.028,.028+wf.x*1.5,abs(q.x-.5)*sz.x));if(r3>.5)fr=max(fr,1.-smoothstep(.025,.025+wf.y*1.5,abs(q.y-.66)*sz.y));}
   vec3 so=vec3(dot(uSun,T),uSun.y,max(dot(uSun,n),.06));vec2 sq=bx(g+so.xy/so.z*dp/cell,lo,hi,fw+.02);float ps=mix(1.,sq.x*sq.y,near)*sh*step(0.,dot(n,uSun));
   float hh=h21(id+sd*17.),h2=h21(id*1.7+sd*5.),on=.26+.36*r;if(shop)on=.86;float lit=mix(step(1.-on,hh),on,far);
   vec3 lc=mix(uLit*vec3(1.,.86,.66),mix(vec3(.72,.86,1.),vec3(1.,.72,.42),h11(hh*91.)),.3+.35*glass);if(shop)lc=mix(lc,vec3(1.,.93,.82),.5);
   float power=lit*(uNight*mix(1.3+2.4*h2,2.9,far)+.10);vec3 inn=vec3(.045)*uAmb*vis;vec3 room;
   if(uQ>.5&&near>.02){
    vec3 ro=vec3(g*cell,0.),rd=normalize(vec3(vt,-V.y,vq));vec3 ts=vec3((rd.x>0.?cell.x-ro.x:ro.x)/max(abs(rd.x),1e-3),(rd.y>0.?cell.y-ro.y:ro.y)/max(abs(rd.y),1e-3),(3.2+2.*h2)/max(rd.z,1e-3));float t=min(ts.x,min(ts.y,ts.z));vec3 ip=ro+rd*t;
    float k=t==ts.y?(rd.y>0.?.95:.3):t==ts.x?.55:.7;vec3 wt=.55+.35*cos(6.283*(h11(hh*37.)+vec3(0.,.1,.25)));if(t==ts.z){float pic=step(.62,h21(floor(ip.xy*vec2(1.3,1.1))+id))*step(.9,ip.y)*step(ip.y,2.3);k*=mix(1.,.45,pic);k*=ip.y<1.?.55+.3*h21(vec2(floor(ip.x*2.),id.y+sd)):1.;}
    float fall=1.25/(1.+.22*ip.z*ip.z*.4);if(t==ts.y&&rd.y>0.)fall+=2.2*step(abs(ip.x-cell.x*.5),.35)*step(abs(ip.z-1.8),.5);room=wt*k*(inn*2.2+uSunCol*ps*.16*exp(-ip.z*.8)+lc*power*fall);
   }else room=vec3(.4)*inn*2.+lc*power*.62;
   room=mix(lc*power*(.35+.3*h2)+inn,room,near);
   float cu=h21(id*3.3+sd*7.),cm=0.;if(res){float w=.1+.24*h2;cm=cu>.5?1.-smoothstep(w,w+fw.x*2.+.01,min(q.x,1.-q.x)):cu>.28?smoothstep(1.-.75*h2,1.-.75*h2+.02,q.y):0.;}else if(glass<.5&&!shop)cm=cu>.55?smoothstep(1.-.7*h2,1.-.7*h2+.02,q.y):0.;
   vec3 cloth=mix(vec3(.66,.63,.57),vec3(.5,.46,.42),h11(cu*53.))*(.82+.18*sin(q.x*sz.x*46.)*near);room=mix(room,cloth*((amb*.42+uSunCol*ps*max(dot(n,uSun),0.)*.55)+lc*power*.42),cm*.92);
   float jt=glass>.5?.020:.012;vec3 rn=normalize(n+T*((h2-.5)*jt+(vn(vec2(vI.x,vI.y)*.3)-.5)*jt*1.4)+B*((hh-.5)*jt+(vn(vec2(vI.y,vI.x)*.24+9.)-.5)*jt*1.4));
   vec3 R=reflect(-V,rn);float c5=1.-max(dot(n,V),0.);c5=c5*c5*c5*c5*c5;float f0=glass>.5?.30+.25*r3:.07,F=f0+(1.-f0)*c5;vec3 rc=refl(vW,R,.8);float ss=max(dot(R,uSun),0.);rc+=uSunCol*sh*(pow(ss,1800.)*55.+pow(ss,160.)*1.6);
   vec3 gt=glass>.5?(r3<.4?vec3(.38,.54,.70):r3<.65?vec3(.38,.52,.56):r3<.85?vec3(.42,.46,.52):vec3(.62,.5,.36)):vec3(.8,.86,.85);vec3 pc=mix(room*gt,rc*mix(vec3(1.),gt*1.6,.6*glass),F*(1.-cm*.35));
   if(glass>.5&&q.y<.17){pc=mix(gt*.10*(amb+uSunCol*sun),rc,F*.8);}
   vec3 fc=(res?mix(vec3(.62,.61,.58),vec3(.09),step(.6,r2)):glass>.5?vec3(.24,.25,.26):vec3(.12))*(amb+uSunCol*max(dot(n,uSun),0.)*ps+lampC);pc=mix(pc,fc,mix(fr,.12,far));
   col=mix(col,mix(rev,pc,pane),op);
  }
 }
 gl_FragColor=vec4(fogged(col+em,vW),1.);}`,
});

export const groundMat = (tex, size) => mat({
  uniforms: { uMask: { value: tex }, uSize: { value: size }, uRib: { value: 0 } },
  vertexShader: `uniform float uSize;varying vec3 vW;varying vec2 vU;varying vec3 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vU=position.xz/uSize;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform sampler2D uMask;uniform float uRib;uniform vec3 uGround,uGreen,uWater,uLit;varying vec3 vW;varying vec2 vU;varying vec3 vN;
vec3 tx(vec2 p,float l){vec3 c=texture(uMatC,vec3(p,l)).rgb;return c*c*3.96;}
#define LMP mix(uLit,vec3(1.,.56,.22),.72)
void main(){
 vec3 m=texture2D(uMask,vU).rgb;vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;vec3 n=normalize(vN);
 float road=smoothstep(.12,.34,m.b),wat=smoothstep(.4,.6,m.r)*(1.-road),gr=smoothstep(.35,.65,m.g)*(1.-road);
 float n1=vn(vW.xz*.021),n2=vn(vW.xz*.13+7.),n3=vn(vW.xz*.7);
 // paving, bare yards, lawns; each photographed texture is broken up at two scales
 vec3 pv=tx(vW.xz/2.7,9.),yd=tx(vW.xz/4.,5.)*mix(vec3(1.),tx(vW.zx/23.,5.),.6),gs=tx(vW.xz/2.3,10.)*mix(vec3(1.),tx(vW.xz.yx/31.,11.),.55),as=max(tx(vW.xz/2.8,8.),vec3(.6));
 vec3 nm=texture(uMatN,vec3(mix(vW.xz/2.7,vW.xz/2.3,step(.5,gr)),mix(9.,10.,step(.5,gr)))).rgb;
 vec3 g=mix(uGround*yd*(.50+.14*n1+.12*n2),uGround*pv*(.62+.2*n2),max(road,smoothstep(.45,.6,n1)*.7));
 vec3 grn=mix(uGreen,vec3(dot(uGreen,vec3(.35,.55,.1))),.42)*vec3(1.12,.95,.85);vec3 lawn=1.3*mix(grn,grn.grb*vec3(1.05,.72,.6)+vec3(.04,.03,.01),.35*n2)*gs*(.5+.55*n1);
 // steep green ground is woodland: rounded crowns with dark gaps, seen from above
 float wood=smoothstep(.975,.90,n.y);if(wood*gr>.01){float c1=vn(vW.xz*.16),c2=vn(vW.xz*.42+5.),c3=vn(vW.xz*.045);float can=smoothstep(.15,.85,c1*.55+c2*.45);vec3 fo=grn*(.16+.95*can)*(.55+.7*c3)*mix(vec3(.75,.85,.7),vec3(1.2,1.05,.7),vn(vW.xz*.09+31.))*gs;lawn=mix(lawn,fo,wood);nm.xy=mix(nm.xy,vec2(.5)+vec2(vn((vW.xz+vec2(1.2,0.))*.3)-vn((vW.xz-vec2(1.2,0.))*.3),vn((vW.xz+vec2(0.,1.2))*.3)-vn((vW.xz-vec2(0.,1.2))*.3))*vec2(-1.1,1.1),wood*gr);}g=mix(g,lawn,gr);
 g=mix(g,vec3(.062)*as*(.85+.3*n2),road*(1.-uRib));g=mix(g,vec3(.82,.86,.93),uSnow*(.7+.3*n3)*(1.-road*.7));
 vec3 bn=normalize(n+vec3(nm.x*2.-1.,0.,1.-nm.y*2.)*(.5+.5*gr)*(1.-wat));
 float vis=skyVis(vW+vec3(0.,.3,0.),vec3(0.)),sh=shadow(vW,n);
 vec3 col=g*(ambient(bn)*vis+uSunCol*max(dot(bn,uSun),0.)*sh);
 float lamp=pow(vn(vW.xz*.085+7.),3.)*1.5+.35;col+=g*uNight*LMP*(road*lamp*2.4+(.45+1.5*uRib*smoothstep(.0,.3,m.b))*(1.-gr*.6)*(1.-wat));col+=uNight*LMP*vec3(1.,.8,.6)*road*(1.-uRib)*.10*lamp;
 if(uWet>.01){float pd=smoothstep(.42,.6,vn(vW.xz*.22)*.6+n2*.4);vec3 R=reflect(-V,normalize(n+vec3(n3-.5,0.,n2-.5)*.03));float F=.03+.9*pow(1.-max(dot(n,V),0.),4.);col*=1.-.45*uWet*(1.-wat);col+=refl(vW,R,1.5)*F*uWet*(.3+.7*pd)*(1.-gr*.8);}
 if(wat>.01){
  float lod=clamp(log2(dist*.004),0.,4.);vec2 w=vW.xz,t=vec2(uTime*.9,uTime*.55);
  vec3 a=texture(uMatN,vec3((w+t*2.6)/61.,12.)).rgb,b=texture(uMatN,vec3((w.yx*vec2(1.,-1.)-t*1.5)/23.,12.)).rgb,c=texture(uMatN,vec3((w+t.yx*5.)/210.,12.)).rgb;
  vec2 s=(a.xy+b.xy*.8+c.xy*.8-1.3)*mix(.42,.16,smoothstep(200.,2500.,dist))*(1.+uWet*.5);vec3 wn=normalize(vec3(s.x,1.,s.y));
  vec3 R=reflect(-V,wn);R.y=abs(R.y);float F=.02+.98*pow(1.-max(dot(wn,V),0.02),5.);
  float shr=smoothstep(.98,.6,m.r);vec3 wk=mix(uWater,vec3(dot(uWater,vec3(.4,.4,.2))),.35);vec3 deep=wk*wk*1.2;vec3 body=(deep+wk*.09*(.5+.5*a.z)+wk*.35*shr)*(uAmb*.8+uSunCol*.28*max(uSun.y,.1)*sh);
  vec3 rc=refl(vW,normalize(R+vec3(0.,.02,0.)),1.2+lod*.6);vec3 wc=mix(body,rc,clamp(F,0.,.96));
  float ro=mix(.05,.16,smoothstep(100.,2500.,dist));wc+=uSunCol*min(ggx(wn,V,ro),30.)*sh*.16;
  float fo=smoothstep(.55,.95,shr*1.1+(vn(w*.5+t)-.5)*.9)*.5;wc=mix(wc,vec3(.75)*(uAmb+uSunCol*.6*sh),fo*.6);
  wc+=uNight*LMP*.05*pow(vn(vec2(w.x*.05,w.y*.05)+s*3.),3.)*2.;col=mix(col,wc,wat);
 }
 gl_FragColor=vec4(fogged(col,vW),1.);}`,
});

/** Asphalt ribbons with kerbs, lane paint, crossings and pools of lamplight. */
export const roadMat = () => mat({
  side: THREE.DoubleSide, depthWrite: false,
  // the constant pulls the paint about 1% closer, so bumps in the ground never poke through
  vertexShader: `attribute vec4 aR;varying vec3 vW;varying vec4 vR;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=aR;gl_Position=projectionMatrix*viewMatrix*w;gl_Position.z+=projectionMatrix[3][2]*.012;}`,
  fragmentShader: `uniform vec3 uLit;varying vec3 vW;varying vec4 vR;
#define LMP mix(uLit,vec3(1.,.56,.22),.72)
void main(){
 float x=vR.x,al=vR.y,cd=floor(vR.z/8192.+.0001),L=vR.z-cd*8192.,hw=vR.w,en=min(al,L-al);vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;vec3 n=vec3(0.,1.,0.);
 float n1=vn(vW.xz*.07),n2=vn(vec2(x*.6,al*.03));vec3 c=texture(uMatC,vec3(vW.xz/2.8,8.)).rgb,nm=texture(uMatN,vec3(vW.xz/2.8,8.)).rgb;
 // the photo has cracks in it; keep them only in the odd worn patch
 c=max(c,vec3(mix(.44,.1,smoothstep(.8,.88,vn(vW.xz*.045+13.)))));
 vec3 g=vec3(.075,.076,.08)*c*c*3.96*(.8+.4*n1);g*=1.-.22*smoothstep(.55,.0,abs(abs(x)-hw*.42))*n2;
 float fx=fwidth(x)+.01,fa=fwidth(al)+.01,p=0.;float wear=.55+.45*smoothstep(.25,.6,vn(vW.xz*1.7));
 #define LN(c,w) (1.-smoothstep(w,w+fx,abs(x-(c))))*min(1.,w*2./fx)
 float mid=smoothstep(7.,8.,en),dash=smoothstep(0.,fa,fract(al/9.)*9.-1.)*(1.-smoothstep(4.-fa,4.,fract(al/9.)*9.-1.));
 vec3 pc=vec3(.62);
 if(cd>2.5&&cd<5.5){float lw=(2.*hw-1.1)/3.;p=max(LN(hw-.62,.06),LN(.62-hw,.06));if(cd<3.5)p=max(p,(LN(lw*.5,.06)+LN(-lw*.5,.06))*dash);else if(cd<4.5)p=max(p,LN(0.,.06)*dash);}
 else if(cd<.5){p=max(LN(.16,.06),LN(-.16,.06))*mid;p=max(p,(LN(hw*.5,.06)+LN(-hw*.5,.06))*dash*mid);}
 else if(cd<1.5)p=LN(0.,.06)*dash*mid;
 if(cd<1.5&&L>40.){float z=smoothstep(2.2,2.2+fa,en)*(1.-smoothstep(5.2,5.2+fa,en));p=max(p,z*smoothstep(.0,fx,abs(fract(x/1.1)-.5)*1.1-.27)*step(abs(x),hw-.5));p=max(p,smoothstep(6.2,6.2+fa,en)*(1.-smoothstep(6.6,6.6+fa,en))*step(0.,al<L*.5?x:-x)*step(abs(x),hw-.4));}
 g=mix(g,pc,clamp(p,0.,1.)*wear*.85);if(cd>6.5)g=vec3(.30,.295,.28)*(.85+.3*n1);
 g=mix(g,vec3(.8,.84,.9),uSnow*(.25+.6*smoothstep(.3,.8,n1)*(1.-smoothstep(.5,.0,abs(abs(x)-hw*.42)))));
 float vis=skyVis(vW+vec3(0.,.3,0.),vec3(0.)),sh=shadow(vW,n);vec3 bn=normalize(n+vec3(nm.x*2.-1.,0.,1.-nm.y*2.)*.35);
 vec3 l=ambient(bn)*vis+uSunCol*max(dot(bn,uSun),0.)*sh;
 float s=fract(al/52.)*52.,side=s<26.?1.:-1.,da=mod(s,26.)-13.;vec2 q=vec2(da,x-side*(hw+.6));float pool=exp(-dot(q,q)/46.)+.2*exp(-dot(q,q)/240.);l+=LMP*vec3(1.,.82,.6)*uNight*pool*11.;l+=LMP*uNight*.6;
 vec3 col=g*l;float F=.03+.6*pow(1.-max(V.y,0.),5.);
 vec3 R=reflect(-V,normalize(bn+vec3(0.,uWet*2.5,0.)));if(uWet>.01){float pd=smoothstep(.4,.6,n1);col*=1.-.45*uWet;col+=refl(vW,normalize(vec3(R.x,abs(R.y),R.z)),1.5)*(F+.05)*uWet*(.35+.65*pd);col+=LMP*uNight*pool*uWet*.35;}
 else col+=uSunCol*ggx(bn,V,.42)*sh*.05;
 gl_FragColor=vec4(fogged(col,vW),1.);}`,
});

export const treeMat = (leaf) => mat({
  side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { uLeaf: { value: leaf } },
  vertexShader: `attribute float aK;uniform float uTime;varying vec3 vW;varying vec3 vN;varying vec2 vU;varying vec4 vS;
void main(){vec3 p=position;vec4 b=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=fract(b.x*.137+b.z*.071);float an=s*6.283;mat2 r=mat2(cos(an),-sin(an),sin(an),cos(an));p.xz=r*p.xz;vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);w.xz+=sin(uTime*1.3+b.xz*.2+p.y*3.)*.09*max(p.y,0.)*vec2(1.,.7);
 vW=w.xyz;vN=normal;vN.xz=r*vN.xz;vU=uv;vS=vec4(s,aK,p.y,0.);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform sampler2D uLeaf;uniform vec3 uGreen;varying vec3 vW;varying vec3 vN;varying vec2 vU;varying vec4 vS;
void main(){float a=1.;vec3 V=normalize(cameraPosition-vW);vec3 n=normalize(vN),c;float sh=shadow(vW,n*.5);
 if(vS.y<.5){vec4 t=texture2D(uLeaf,vU);a=clamp((t.a-.42)/max(fwidth(t.a),.001)+.5,0.,1.);a*=smoothstep(.7,3.2,distance(cameraPosition,vW));if(a<.02)discard;
  vec3 G=mix(uGreen,vec3(dot(uGreen,vec3(.35,.55,.1))),.38);c=mix(G*vec3(.68,.74,.55),G*vec3(1.35,1.05,.6),vS.x)*(.35+1.1*t.g);c=mix(c,vec3(.8,.84,.9),uSnow*.75*smoothstep(.1,.8,n.y));}
 else{c=vec3(.12,.09,.065);n=normalize(vec3(n.x,0.,n.z));}
 float occ=mix(.38,1.,smoothstep(.1,1.15,vS.z));float d=max(dot(n,uSun)*.75+.25,0.),bk=pow(max(dot(-V,uSun),0.),3.)*step(vS.y,.5);
 vec3 l=ambient(n)*occ*skyVis(vW,vec3(0.))+uSunCol*(d*.85+bk*.6)*sh*mix(.55,1.,occ);l+=uNight*vec3(1.,.72,.42)*.12;
 gl_FragColor=vec4(fogged(c*l,vW),a);}`,
});

/** Real little cars that drive the real streets. aP: 0 paint, 1 glass, 2 headlamp, 3 tail lamp, 4 rubber */
export const carShadowMat = () => mat({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12,
  vertexShader: `attribute vec4 aA;attribute vec4 aB;uniform float uTime;varying vec2 vU;varying vec3 vW;
void main(){float t=fract(uTime*11./aB.w+aA.w);vec3 c=mix(aA.xyz,aB.xyz,t)-vec3(0.,1.05,0.),d=normalize(aB.xyz-aA.xyz),s=normalize(vec3(-d.z,0.,d.x)),u=cross(s,d);vec4 b=modelMatrix*vec4(c,1.);vU=position.xz/vec2(1.15,2.6);vW=(b+vec4(s*position.x+u*.05+d*position.z,0.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader: `varying vec2 vU;varying vec3 vW;void main(){vec2 a=abs(vU);float e=(1.-smoothstep(.62,1.,a.x))*(1.-smoothstep(.78,1.,a.y));gl_FragColor=vec4(0.,0.,0.,e*.72);}`,
});
export const carMeshMat = () => mat({
  side: THREE.DoubleSide,
  vertexShader: `attribute vec4 aA;attribute vec4 aB;attribute float aP;uniform float uTime;varying vec3 vW;varying vec3 vN;varying vec2 vP;
void main(){float t=fract(uTime*11./aB.w+aA.w);vec3 c=mix(aA.xyz,aB.xyz,t)-vec3(0.,1.05,0.),d=normalize(aB.xyz-aA.xyz),s=normalize(vec3(-d.z,0.,d.x)),u=cross(s,d);
 vec4 b=modelMatrix*vec4(c,1.);float k=(1.-smoothstep(420.,520.,distance(b.xyz,cameraPosition)))*smoothstep(0.,.03,t)*(1.-smoothstep(.97,1.,t));float z=1.+.18*fract(aA.w*7.);
 vec3 p=position*k*vec3(1.,z,1.);vec4 w=b+vec4(s*p.x+u*p.y+d*p.z,0.);vW=w.xyz;vN=s*normal.x+u*normal.y+d*normal.z;vP=vec2(aP,fract(aA.w*13.7));gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 vW;varying vec3 vN;varying vec2 vP;
void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vW);if(dot(n,V)<0.)n=-n;float h=vP.y,p=floor(vP.x+.5);vec3 c=h<.26?vec3(.62):h<.48?vec3(.03):h<.62?vec3(.24,.25,.27):h<.72?vec3(.32,.03,.03):h<.82?vec3(.03,.07,.2):h<.93?vec3(.75,.5,.04):vec3(.12,.16,.13);
 if(p==1.)c=vec3(.015);if(p==4.||p==6.)c=vec3(.014);if(p==5.)c=vec3(.30,.31,.32);float sh=shadow(vW,n),vis=skyVis(vW,vec3(0.));vec3 col=c*(ambient(n)*vis+uSunCol*max(dot(n,uSun),0.)*sh+uNight*vec3(1.,.72,.42)*.5);
 if(p<1.5){vec3 R=reflect(-V,n);float F=.05+.95*pow(1.-max(dot(n,V),0.),5.);col+=skyTex(vec3(R.x,abs(R.y),R.z),3.)*F*vis;col+=uSunCol*pow(max(dot(R,uSun),0.),300.)*14.*sh;}
 if(p==2.)col=vec3(.5)+vec3(1.,.92,.78)*uNight*7.;if(p==3.)col=vec3(.2,.01,.01)+vec3(1.,.03,.02)*uNight*4.;
 gl_FragColor=vec4(fogged(col,vW),1.);}`,
});
export const carMat = () => mat({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec4 aA;attribute vec4 aB;uniform float uTime,uPx,uNight;varying vec3 vC;varying float vA;
void main(){float t=fract(uTime*11./aB.w+aA.w);vec3 d=normalize(aB.xyz-aA.xyz),p=mix(aA.xyz,aB.xyz,t);vec4 w=modelMatrix*vec4(p,1.);
 float to=dot(d,normalize(cameraPosition-w.xyz));w.xyz+=d*sign(to)*2.3-vec3(0.,.3,0.);vC=to>0.?vec3(1.,.92,.75):vec3(1.,.05,.03);vec4 mv=viewMatrix*w;float ds=-mv.z;
 vA=smoothstep(0.,.06,t)*(1.-smoothstep(.94,1.,t))*uNight*abs(to)*(1.-smoothstep(1100.,2200.,ds));gl_Position=projectionMatrix*mv;gl_PointSize=vA<.003?0.:clamp(uPx*4.2/ds,2.2,44.);}`,
  fragmentShader: `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(vC*(a*a*a*5.+a*a*.5)*vA,1.);}`,
});
export const lampMat = () => mat({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `uniform float uPx,uNight;varying float vA;void main(){vec4 mv=viewMatrix*modelMatrix*vec4(position,1.);float ds=-mv.z;vA=uNight*uNight*(1.-smoothstep(1300.,2600.,ds));gl_Position=projectionMatrix*mv;gl_PointSize=vA<.003?0.:clamp(uPx*3.4/ds,1.6,34.);}`,
  fragmentShader: `
#define LMP mix(uLit,vec3(1.,.56,.22),.72)
uniform vec3 uLit;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(LMP*vec3(1.,.85,.65)*(a*a*a*a*7.+a*a*.35)*vA,1.);}`,
});

export const skyMat = () => mat({
  side: THREE.BackSide, depthWrite: false, depthTest: false,
  vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader: `varying vec3 vD;
void main(){vec3 d=normalize(vD);vec3 c=skyTex(d,max(0.,-log2(max(length(d.xz),.02))-.3));float s=max(dot(d,uSun),0.);
 float disc=smoothstep(.99988,.99996,s)*(1.-smoothstep(.75,.95,uCloud))*smoothstep(-.02,.01,d.y);c+=uSunCol*disc*mix(26.,9.,uNight);
 if(uAur>.01&&d.y>.02){vec2 q=d.xz/(d.y+.25);float a=0.;for(int i=0;i<4;i++){float k=float(i);float l=q.y*1.6+sin(q.x*1.3+uTime*.12+k*2.)*.7+vn(q*1.5+uTime*.05+k*9.)*1.1-k*1.0;float w=l>0.?exp(-l*2.2):exp(-l*l*40.);a+=w*(.35+.65*vn(vec2(q.x*11.+k*3.+l*.6,uTime*.4)))*(.7+.3*vn(vec2(q.x*40.,k)));}c+=mix(vec3(.02,.5,.2),vec3(.2,.05,.5),smoothstep(.12,.65,d.y))*a*uAur*uNight*smoothstep(.02,.2,d.y)*.8;}
 c=mix(skyBase(vec3(d.x,max(d.y,.03),d.z)),c,smoothstep(-.005,.05+.06*uFog*.3,d.y));
 gl_FragColor=vec4(c,1.);}`,
});
