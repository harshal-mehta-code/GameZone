import * as THREE from 'three';
import { mat, U } from '../gfx/common.js'; import { COATS } from './coats.js'; import { Rig, POSE } from './anim.js';
const lin = (h) => new THREE.Color(h);
/** Reads a baked animal: skinned mesh, fur directions and paint masks. */
export async function loadCritter(name) {
  const r = await fetch(`/marmalade/gfx/${name}.bin`); if (!r.ok) throw new Error(name + ' ' + r.status); const b = await r.arrayBuffer(), hl = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))); let o = 4 + hl; const n = h.n, take = (T, c) => { const a = new T(b, o, c); o += a.byteLength; return a; };
  const g = new THREE.BufferGeometry(), at = (k, a, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, 4, norm)); at('position', take(Int16Array, n * 4), true); at('normal', take(Int8Array, n * 4), true); at('aFlow', take(Int8Array, n * 4), true); at('aBi', take(Uint8Array, n * 4), false); at('aBw', take(Uint8Array, n * 4), true); at('aC', take(Uint8Array, n * 4), true); g.setIndex(new THREE.BufferAttribute(take(Uint16Array, h.tris * 3), 1)); return { ...h, geo: g, name };
}
/** A tiling block of hair cross-sections: r = closeness to a hair's middle, g = that hair's length and tint. */
let hair; export function hairTex() {
  if (hair) return hair; const N = 64, C = 16, s = N / C, d = new Uint8Array(N * N * N * 2), P = new Float32Array(C * C * C * 4); let q = 7; const R = () => ((q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); for (let i = 0; i < C * C * C; i++) { P[i * 4] = R(); P[i * 4 + 1] = R(); P[i * 4 + 2] = R(); P[i * 4 + 3] = R(); }
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let m = 9, id = 0; const X = (x + 0.5) / s, Y = (y + 0.5) / s, Z = (z + 0.5) / s, cx = Math.floor(X), cy = Math.floor(Y), cz = Math.floor(Z); for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = (((cx + i) & 15) + C * (((cy + j) & 15) + C * ((cz + k) & 15))) * 4, a = cx + i + P[c] - X, b = cy + j + P[c + 1] - Y, e = cz + k + P[c + 2] - Z, l = a * a + b * b + e * e; if (l < m) { m = l; id = P[c + 3]; } } const o = (x + N * (y + N * z)) * 2; d[o] = Math.max(0, 1 - Math.sqrt(m)) * 255; d[o + 1] = id * 255; }
  hair = new THREE.Data3DTexture(d, N, N, N); hair.format = THREE.RGFormat; hair.type = THREE.UnsignedByteType; hair.wrapS = hair.wrapT = hair.wrapR = THREE.RepeatWrapping; hair.minFilter = THREE.LinearMipmapLinearFilter; hair.magFilter = THREE.LinearFilter; hair.generateMipmaps = true; hair.unpackAlignment = 1; hair.needsUpdate = true; return hair;
}
const SKIN = (n) => `uniform mat4 uB[${n}];attribute vec4 aBi,aBw;mat4 sk(){return uB[int(aBi.x)]*aBw.x+uB[int(aBi.y)]*aBw.y+uB[int(aBi.z)]*aBw.z+uB[int(aBi.w)]*aBw.w;}`;
const VS = (n) => `${SKIN(n)}attribute vec4 aFlow,aC;attribute float aLay;uniform float uFur,uPuff;uniform vec3 uSway;varying vec3 vW,vN,vR,vT;varying vec4 vC;varying float vLay;
void main(){mat4 m=sk();vec3 p=position*.9,n=normalize(normal),f=aFlow.xyz;float len=aC.r*.0145*uFur*(1.+uPuff);vec3 d=n+f*(.85+aLay*.55)*(1.-uPuff*.55);p+=normalize(d)*len*aLay*(.62+.38*length(d));
 vec4 w=modelMatrix*(m*vec4(p,1.));w.xyz+=uSway*len*aLay*aLay;vW=w.xyz;vN=normalize(mat3(modelMatrix)*(mat3(m)*n));vT=normalize(mat3(modelMatrix)*(mat3(m)*(f+n*.35)));vR=position*90.;vC=aC;vLay=aLay;gl_Position=projectionMatrix*viewMatrix*w;}`;
const PAT = /* glsl */ `
uniform vec3 cBase,cDark,cPale,cSkin,cThird;uniform float uPat,uStr;uniform vec3 uHd;uniform vec4 uGeo; // uHd: head joint, uGeo: chest z, pelvis z, hind foot y scale, tail z
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 u=i.xy+i.z*vec2(37.,17.);vec4 a=vec4(h21(u),h21(u+vec2(1.,0.)),h21(u+vec2(0.,1.)),h21(u+vec2(1.,1.)));u+=vec2(37.,17.);vec4 b=vec4(h21(u),h21(u+vec2(1.,0.)),h21(u+vec2(0.,1.)),h21(u+vec2(1.,1.)));a=mix(a,b,f.z);return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);}
vec3 coat(vec3 r,vec4 c){
 float ax=abs(r.x),nz=n3(vec3(ax,r.yz)*.42),nf=n3(vec3(ax,r.yz)*1.7),pale=c.g;vec3 h=r-uHd;float head=smoothstep(-1.5,1.,h.z+h.y*.45),legs=smoothstep(uGeo.z+2.,uGeo.z-3.,r.y),tail=smoothstep(uGeo.w+1.,uGeo.w-2.,r.z);
 vec3 k=cBase*(.9+.22*nz);
 if(uPat<.5)return mix(k,cPale,pale*.6);
 if(uPat<1.5||uPat>4.5&&uPat<5.5){
  float side=smoothstep(1.,5.5,ax),b=r.z*.86+(r.y-20.)*.10+sin(r.y*.42+nz*2.6)*.75+(nf-.5)*.9,st=smoothstep(.25,.85,sin(b*1.5)+nf*.55-.22)*smoothstep(-.1,.35,nz+.12);
  if(uPat>2.){st=smoothstep(.52,.62,n3(vec3(ax,r.yz)*.85))*(1.-smoothstep(.72,.78,n3(vec3(ax,r.yz)*.85)));}
  float sp=smoothstep(1.7,.5,ax+nf*.6)*smoothstep(uHd.y-8.,uHd.y-6.,r.y)*(1.-head);st=max(st*(.55+.45*side),sp*.9);
  float lb=smoothstep(.3,.8,sin(r.y*1.75+nz*3.)+nf*.35),tb=smoothstep(.1,.7,sin(r.z*1.25+nf*.7));st=mix(st,lb*.85,legs);st=mix(st,max(tb,smoothstep(uGeo.w-20.,uGeo.w-23.,r.z)),tail);
  // the face: an M on the forehead, lines from the eyes, dark rims
  float fm=smoothstep(.35,.85,cos(ax*2.35+h.y*.12)*.9+(nf-.5)*.5)*smoothstep(1.2,2.6,h.y)*smoothstep(6.4,4.4,h.z)*step(ax,4.);float ck=smoothstep(.45,.85,sin((h.y-ax*.42)*2.3+1.2+nf))*smoothstep(3.1,4.3,ax)*smoothstep(1.4,-.2,h.y)*smoothstep(5.8,4.2,h.z);
  float hs=max(fm,ck*.75)*1.05;st=mix(st,hs,head);k=mix(k,cDark,st*uStr*.86);return mix(k,cPale*(.95+.08*nz),pale*(1.-st*.25));}
 if(uPat<2.5){float blaze=head*smoothstep(1.3+h.z*.16,.5,ax+(h.y-2.)*.22+nz*.6)*smoothstep(3.,5.,h.z);float w=max(max(pale,blaze),legs*smoothstep(uGeo.z-5.5,uGeo.z-7.5,r.y+nz*1.6));return mix(k,cPale,smoothstep(.35,.6,w));}
 if(uPat<3.5){float a=n3(r*.17+3.1),b=n3(r*.15+11.7);vec3 q=mix(cBase,cThird*(.9+.2*nz),smoothstep(.52,.56,a+(nf-.5)*.06));q=mix(q,cDark,smoothstep(.57,.61,b+(nf-.5)*.06));return mix(q,cPale,smoothstep(.35,.7,pale));}
 if(uPat<4.5){float pt=max(max(legs*smoothstep(uGeo.z-1.,uGeo.z-8.,r.y),tail),head*max(smoothstep(4.4,6.4,h.z-ax*.25),smoothstep(3.4,5.,h.y)*smoothstep(1.8,3.,ax)));return mix(mix(k,cPale,pale*.5),cDark*(.9+.3*nz),clamp(pt,0.,1.)*.92);}
 float sad=smoothstep(-.1,.5,(r.y-uHd.y+9.)*.14+nz*.7-.2)*(1.-head*.5);k=mix(k,cDark,sad*.85*(1.-legs));k=mix(k,cDark,head*smoothstep(3.,5.,ax)*.7);float bl=head*smoothstep(1.5,.6,ax+nz*.4)*smoothstep(1.,3.,h.z);return mix(k,cPale,max(pale,bl)*.9);
}`;
const FS = PAT + /* glsl */ `
precision highp sampler3D;uniform sampler3D uHair;uniform float uFur,uGhost;uniform vec3 uTint,uMo;uniform float uMs2,uMth;uniform vec4 uEc[2];varying vec3 vW,vN,vR,vT;varying vec4 vC;varying float vLay;
void main(){
 vec2 h=texture(uHair,vR*.52).rg;float a=1.;if(vLay>.01){float L=.35+.65*h.g;float t=vLay/L;a=smoothstep(-.10,.10,(h.r-.36)-.52*t*t+.08);if(t>1.)a=0.;if(vC.r*uFur<.05)a=0.;if(a<.12)discard;}
 vec3 n=normalize(vN),T=normalize(vT),V=normalize(cameraPosition-vW);n=normalize(n+T*(h.g-.5)*.3);
 vec3 k=coat(vR,vC);float sf=smoothstep(.15,.5,vC.r);k*=mix(.96,.84,sf)+mix(.08,.32,sf)*h.g;vec3 ear=mix(cSkin*1.2,cPale,.30+.25*h.g);k=mix(k,ear,vC.b*(1.-vLay*.4));k=mix(k,cSkin,vC.a);
 // the line under the nose, a soft mouth, and dark eyeliner
vec3 m=(vR-uMo)/uMs2;float ml=exp(-m.x*m.x*90.)*smoothstep(-1.05,-.85,m.y)*smoothstep(-.25,-.40,m.y),ax2=abs(m.x),mw=exp(-pow(m.y+1.02+sin(clamp(ax2,0.,1.05)*3.0)*.20,2.)*150.)*smoothstep(1.12,.92,ax2);ml=max(ml,mw)*step(-2.2,m.z)*uMth;k=mix(k,vec3(.10,.035,.02),ml*.8);float nw=mix(.10,.60,smoothstep(-.42,.16,m.y)),nz2=smoothstep(.10,-.06,abs(m.x)-nw)*smoothstep(.40,.26,m.y+m.x*m.x*.25)*smoothstep(-.50,-.36,m.y)*step(-1.6,m.z)*uMth;k=mix(k,cSkin*vec3(1.,.72,.74),nz2);
 for(int i=0;i<2;i++){float d=length(vR-uEc[i].xyz);k=mix(k,k*.30,smoothstep(uEc[i].w*1.10,uEc[i].w*1.0,d)*.8);}
 float dep=mix(mix(.86,.46,sf),1.,smoothstep(0.,.75,vLay+max(0.,.5-vC.r*2.)));dep=mix(dep,1.,vC.a);
 float ndl=dot(n,uSun),sh=sunSh(vW,n),wrap=clamp((ndl+.32)/1.32,0.,1.);float TL=dot(T,uSun),TV=dot(T,V);float sp=pow(max(sqrt(max(1.-TL*TL,0.))*sqrt(max(1.-TV*TV,0.))-TL*TV,0.),26.)*(.4+.6*h.g);
 float rim=pow(1.-max(dot(n,V),0.),2.6);float back=pow(max(dot(-V,uSun),0.),3.);
 vec3 L=uSunCol*.70*sh*wrap*mix(.62,1.,sh)+amb2(n)*(.74+.26*n.y)+uSunCol*.07*(1.-n.y)+lamps(vW,n,.45);vec3 c=k*L*dep;
 c+=uSunCol*sh*sp*.10*(1.-vC.a)*dep*(k+.12);c+=(k*.7+.18)*rim*(uSunCol*sh*back*1.5+amb2(vec3(0.,1.,0.))*.30)*smoothstep(.1,.7,vLay+.15);
 if(vC.a>.4){float g=ggx(n,V,.32);c+=uSunCol*sh*g*.05+skyBase(vec3(0.,1.,0.))*.05;}
 c+=uTint*(rim*1.2+.10);gl_FragColor=vec4(fog2(c,vW),vLay>.01?a:1.);}`;
const DVS = (n) => `precision highp float;${SKIN(n)}attribute vec4 aC;void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*(sk()*vec4(position*.9+normalize(normal)*aC.r*.006,1.));}`;
// ---- eyes and whiskers follow the head bone
const eyeGeo = (() => { const g = new THREE.SphereGeometry(1, 20, 14); g.rotateX(Math.PI / 2); return g; })();
const EFS = `uniform vec3 cA,cB,cLid;uniform float uPup,uLid;varying vec3 vL,vW,vN;varying float vSd;void main(){
 vec3 n=normalize(vN),V=normalize(cameraPosition-vW);vec2 e=vL.xy/.80;float r=length(e),pr=mix(.38,.76,uPup);float p=smoothstep(pr+.05,pr-.05,length(e*vec2(mix(1.55,1.,uPup),1.)));
 float ray=.5+.5*sin(atan(e.y,e.x)*26.+sin(r*9.)*1.4);vec3 k=mix(cA*1.35,cB,smoothstep(.95,-.75,-e.y*.9+r*.15));k*=.86+.16*ray;k+=cA*smoothstep(.1,-.9,e.y)*.55;k=mix(k,k*.16,smoothstep(.80,1.0,r));k=mix(k,vec3(.010,.007,.008),p);k=mix(k,vec3(.012,.008,.008),smoothstep(.93,1.02,r));
 float sh=sunSh(vW,n);vec3 c=k*(uSunCol*sh*(max(dot(n,uSun),0.)*.5+.3)+amb2(n)*1.1+lamps(vW,n,.5)+uNight*.3);
 vec3 R=reflect(-V,n);c+=skyTex(vec3(R.x,abs(R.y),R.z),5.)*(.010+.16*pow(1.-max(dot(n,V),0.),4.));
 // two soft sparkles that always face the viewer
 float bri=.55+dot(uAmb,vec3(.6))+dot(uSunCol,vec3(.12));vec3 rt=normalize(cross(vec3(0.,1.,0.),V)),up2=cross(V,rt);vec2 s=vec2(dot(n,rt),dot(n,up2));c+=bri*(smoothstep(.215,.165,length((s-vec2(-.24,.34))*vec2(1.,.92)))+.55*smoothstep(.10,.06,length(s-vec2(.22,-.26)))+.14*smoothstep(.5,.2,length(s-vec2(.1,-.42))));
 float up=e.y,ld=mix(1.25,-.72,uLid)-e.x*e.x*.22*uLid,lo=mix(-1.3,-.66,uLid)+e.x*e.x*.30*uLid;float lid=max(smoothstep(ld-.04,ld+.04,up),smoothstep(lo+.04,lo-.04,up));vec3 lc=cLid*(uSunCol*sh*max(dot(n,uSun)*.6+.4,0.)*.75+amb2(n)*.85+lamps(vW,n,.4));lc=mix(lc,lc*.16,smoothstep(.13,.04,abs(up-ld)));c=mix(c,lc,lid);gl_FragColor=vec4(fog2(c,vW),1.);}`;
const EVS = `uniform vec4 uEye[2];uniform mat4 uHm;uniform float uEr;varying vec3 vL,vW,vN;varying float vSd;void main(){vec4 e=uEye[gl_InstanceID];vSd=sign(e.x);float a=e.w;mat3 R=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));vL=position;vec3 p=e.xyz+R*(position)*uEr;vec4 w=modelMatrix*uHm*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*mat3(uHm)*(R*position));gl_Position=projectionMatrix*viewMatrix*w;}`;
/** One animal in the scene: body, fur, eyes, whiskers and its own skeleton pose. */
export class Critter {
  constructor(data, coat = 'marmalade', layers = 14) {
    this.d = data; this.rig = new Rig(data); this.pose = new Float32Array(POSE); this.o = new THREE.Group(); this.o.matrixAutoUpdate = true; const n = data.bones.length, J = data.joints, H = J.head; this.u = { uB: { value: this.rig.m }, uHair: { value: hairTex() }, uFur: { value: 1 }, uPuff: { value: 0 }, uSway: { value: new THREE.Vector3() }, uTint: { value: new THREE.Vector3() }, uHd: { value: new THREE.Vector3(...H).multiplyScalar(100) }, uMo: { value: new THREE.Vector3(0, data.nose[1], data.nose[2]).multiplyScalar(100) }, uMs2: { value: data.headS }, uMth: { value: data.name === 'dog' ? 0 : 1 }, uEc: { value: data.eyes.map((e) => new THREE.Vector4(e[0] * 100, e[1] * 100, e[2] * 100, data.eyeR * 100)) }, uGeo: { value: new THREE.Vector4(J.chest[2] * 100, J.pelvis[2] * 100, J.FLb[1] * 100, J.tail2[2] * 100 + 3) } }; for (const k of ['cBase', 'cDark', 'cPale', 'cSkin', 'cThird']) this.u[k] = { value: new THREE.Color() }; this.u.uPat = { value: 0 }; this.u.uStr = { value: 1 };
    this.fm = mat({ uniforms: this.u, vertexShader: VS(n), fragmentShader: FS, alphaToCoverage: true }); this.body = new THREE.Mesh(this.shells(layers), this.fm); this.body.frustumCulled = false; this.o.add(this.body);
    this.dm = new THREE.ShaderMaterial({ uniforms: { uB: this.u.uB }, vertexShader: DVS(n), fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', colorWrite: false, side: THREE.DoubleSide }); this.shadow = new THREE.Mesh(data.geo, this.dm); this.shadow.frustumCulled = false;
    this.eu = { uEye: { value: data.eyes.map((e, i) => new THREE.Vector4(...e, (i ? -1 : 1) * (data.name === 'dog' ? 0.5 : 0.3))) }, uHm: { value: new THREE.Matrix4() }, uEr: { value: data.eyeR }, cA: { value: new THREE.Color() }, cB: { value: new THREE.Color() }, cLid: { value: new THREE.Color() }, uPup: { value: 0.3 }, uLid: { value: 0.1 } }; const eg = new THREE.InstancedBufferGeometry(); eg.index = eyeGeo.index; eg.attributes = eyeGeo.attributes; eg.instanceCount = 2; this.eyes = new THREE.Mesh(eg, mat({ uniforms: this.eu, vertexShader: EVS, fragmentShader: EFS })); this.eyes.frustumCulled = false; this.o.add(this.eyes);
    if (data.name !== 'dog') { const [px, py, pz] = data.pad, P = [], k = data.headS; for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const row = i % 3, l = (0.052 + 0.012 * (i % 2)) * k, y = py + (row - 1) * 0.0035, z = pz - (i > 2 ? 0.006 : 0), up = (row - 1) * 0.32 + 0.08, bk = i > 2 ? 0.55 : 0.18; let q = [s * px, y, z]; for (let j = 1; j <= 5; j++) { const t = j / 5, r = [s * (px + l * t), y + l * (up * t - 0.42 * t * t), z - l * bk * t]; P.push(...q, ...r); q = r; } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.wh = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uHm: this.eu.uHm, uA: U.uAmb, uS: U.uSunCol }, vertexShader: 'uniform mat4 uHm;void main(){gl_Position=projectionMatrix*modelViewMatrix*uHm*vec4(position,1.);}', fragmentShader: 'precision highp float;uniform vec3 uA,uS;void main(){gl_FragColor=vec4(uA*.8+uS*.45,.55);}' })); this.wh.frustumCulled = false; this.o.add(this.wh); }
    this.coat(coat); this.rig.solve(this.pose); this.sync();
  }
  shells(L) { const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(L); for (let i = 0; i < L; i++) a[i] = L > 1 ? i / (L - 1) : 0; g.index = this.d.geo.index; for (const k in this.d.geo.attributes) g.setAttribute(k, this.d.geo.attributes[k]); g.setAttribute('aLay', new THREE.InstancedBufferAttribute(a, 1)); g.instanceCount = L; this.layers = L; return g; }
  /** How many fur layers to draw: fewer when small on screen. */
  detail(L) { this.body.geometry.instanceCount = 1; if (L !== this.layers) { this.body.geometry.dispose(); this.body.geometry = this.shells(L); } else this.body.geometry.instanceCount = L; }
  coat(id) { const c = COATS[id]; this.coatId = id; for (const [k, v] of [['cBase', c.base], ['cDark', c.dark], ['cPale', c.pale], ['cSkin', c.skin], ['cThird', c.third || c.base]]) this.u[k].value.copy(lin(v)); this.u.uPat.value = c.pat; this.u.uStr.value = c.str; this.u.uFur.value = c.fur; this.eu.cA.value.copy(lin(c.eye[0])); this.eu.cB.value.copy(lin(c.eye[1])); this.eu.cLid.value.copy(lin(c.pat === 4 ? c.dark : c.base)).multiplyScalar(0.92); }
  sync() { this.eu.uHm.value.fromArray(this.rig.m, 5 * 16); this.shadow.matrixAutoUpdate = false; this.o.updateMatrix(); this.shadow.matrix.copy(this.o.matrix); this.shadow.matrixWorld.copy(this.o.matrix); }
  dispose() { this.body.geometry.dispose(); this.fm.dispose(); this.dm.dispose(); this.eyes.geometry.dispose(); this.eyes.material.dispose(); if (this.wh) { this.wh.geometry.dispose(); this.wh.material.dispose(); } }
}
