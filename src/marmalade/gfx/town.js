import * as THREE from 'three'; import { mat, U } from './common.js';
/** Reads the scanned props once; blocks copy from it. */
export async function loadProps() { const r = await fetch('/marmalade/gfx/props.bin'); if (!r.ok) throw new Error('props'); const b = await r.arrayBuffer(), hl = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))); let o = 4 + hl; const take = (T, n) => { const a = new T(b, o, n); o += a.byteLength; return a; }; return { props: h.props, layers: h.layers, pos: take(Int16Array, h.n * 4), nor: take(Int8Array, h.n * 4), uv: take(Int16Array, h.n * 2), ix: take(Uint16Array, h.ni) }; }
const img = async (f) => { const r = await fetch('/marmalade/gfx/' + f); if (!r.ok) throw new Error(f); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
const arr = (d, w, n, r) => { const t = new THREE.DataArrayTexture(d, w, w, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, r.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
export async function loadTextures(r) {
  const one = async (f, mask) => { const b = await img(f), w = mask ? b.width / 2 : b.width, n = b.height / w, d = new Uint8Array(w * w * n * 4), c = document.createElement('canvas'); c.width = b.width; c.height = w; const g = c.getContext('2d', { willReadFrequently: true }); for (let i = 0; i < n; i++) { g.drawImage(b, 0, i * w, b.width, w, 0, 0, b.width, w); const s = g.getImageData(0, 0, b.width, w).data; if (!mask) d.set(s, i * w * w * 4); else for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const o = (i * w * w + y * w + x) * 4, q = (y * b.width + x) * 4; d[o] = s[q]; d[o + 1] = s[q + 1]; d[o + 2] = s[q + 2]; d[o + 3] = s[q + w * 4]; } } b.close(); return arr(d, w, n, r); };
  const [c, n, p] = await Promise.all([one('mat_c.webp'), one('mat_n.webp'), one('props_c.webp', true)]); for (const t of [c, n, p]) { r.initTexture(t); t.image.data = null; } U.uMC.value = c; U.uMN.value = n; U.uPC.value = p; U.uLeaf.value ||= leaves();
}
/** Draws four sprays of foliage: leaves, ivy, blossom and grass. Red is shade, alpha the outline. */
function leaves() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N * 2; const g = c.getContext('2d'); let q = 11; const R = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  const leaf = (x, y, a, l, w, v) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, -l * 0.45, 0, -l); g.quadraticCurveTo(-w, -l * 0.45, 0, 0); g.fill(); g.strokeStyle = `rgba(255,255,255,.18)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * 0.9); g.stroke(); g.restore(); }, at = (i, f) => { g.save(); g.beginPath(); g.rect((i % 2) * N, Math.floor(i / 2) * N, N, N); g.clip(); g.translate((i % 2) * N, Math.floor(i / 2) * N); f(); g.restore(); };
  at(0, () => { for (let k = 0; k < 74; k++) { const a = R() * 6.28, d = Math.sqrt(R()) * 88; leaf(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, a + 1.57 + (R() - 0.5) * 1.6, 30 + R() * 16, 11 + R() * 5, 95 + k * 1.7 + R() * 30); } });
  at(1, () => { for (let k = 0; k < 40; k++) { const x = 34 + R() * 188, y = 34 + R() * 188, s = 17 + R() * 12, v = 95 + k * 3 + R() * 30; g.fillStyle = `rgb(${v},${v},${v})`; g.save(); g.translate(x, y); g.rotate((R() - 0.5) * 1.2); g.beginPath(); for (let i = 0; i < 5; i++) { const a = -1.57 + (i - 2) * 1.05, l = s * [0.72, 0.9, 1.15, 0.9, 0.72][i]; g.moveTo(0, 0); g.ellipse(Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.5, l * 0.58, l * 0.3, a, 0, 7); } g.fill(); g.restore(); } });
  at(2, () => { for (let k = 0; k < 13; k++) { const x = 40 + R() * 176, y = 40 + R() * 176, s = 17 + R() * 9, v = 175 + R() * 70; for (let i = 0; i < 5; i++) { const a = i * 1.257 + k; g.fillStyle = `rgb(${v - i * 7},${v - i * 7},${v - i * 7})`; g.beginPath(); g.ellipse(x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.6, s * 0.6, s * 0.44, a, 0, 7); g.fill(); } g.fillStyle = 'rgb(255,255,255)'; g.beginPath(); g.arc(x, y, s * 0.2, 0, 7); g.fill(); } });
  at(3, () => { for (let k = 0; k < 46; k++) { const x = 30 + R() * 196, l = 110 + R() * 130, b = (R() - 0.5) * 90, v = 80 + k * 2.4 + R() * 30; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x - 5, 256); g.quadraticCurveTo(x - 2, 256 - l * 0.6, x + b, 256 - l); g.quadraticCurveTo(x + 6, 256 - l * 0.6, x + 5, 256); g.fill(); } });
  const d = g.getImageData(0, 0, N * 2, N * 2), D = d.data; for (let i = 0; i < D.length; i += 4) if (D[i + 3] < 250) { const a = D[i + 3]; if (a < 8) D[i] = 150; D[i + 1] = D[i + 2] = D[i]; } const t = new THREE.DataTexture(new Uint8Array(D), N * 2, N * 2); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
U.uLeaf = { value: null }; U.uLitW = { value: 0 }; U.uCamP = { value: new THREE.Vector3() };
const SURF = /* glsl */ `
uniform sampler2D uLeaf;uniform sampler2DArray uMC,uMN,uPC;uniform float uLitW;
const float TS[16]=float[16](2.4,2.2,2.6,2.0,1.9,1.7,1.35,1.5,1.4,1.2,2.4,2.2,.6,.9,2.2,1.);
/** Photo surface: colour, bumped normal and roughness from a material number and uv in metres. */
void surf(int m,vec2 uv,vec3 tint,vec3 N,vec3 p,out vec3 k,out vec3 n,out float ro){
 vec2 u=uv/TS[m];vec4 c=texture(uMC,vec3(u,float(m))),q=texture(uMN,vec3(u,float(m)));k=min(c.rgb*c.rgb*tint*tint*4.6,vec3(.92));ro=q.b;
 vec3 dx=dFdx(p),dy=dFdy(p);vec2 ux=dFdx(uv),uy=dFdy(uv);vec3 a=cross(dy,N),b=cross(N,dx),T=a*ux.x+b*uy.x,B=a*ux.y+b*uy.y;float s=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));float px=max(length(dFdx(u)),length(dFdy(u)))*512.;vec3 t=vec3((q.xy*2.-1.)*(m==1?.42:1.)*mix(1.,.3,smoothstep(1.,6.,px)),0.);n=normalize(N*.9+(T*t.x+B*t.y)*s*(N.y<-.5?.25:.95));}
vec3 shade2(vec3 k,vec3 n,vec3 N,float ro,float ao,vec3 p){
 vec3 V=normalize(cameraPosition-p);float sh=sunSh(p,N)*smoothstep(0.,.1,dot(N,uSun)),nl=max(dot(n,uSun),0.);float wet=uWet*max(N.y,.0);k*=1.-wet*.42;ro=mix(ro,.16,wet*.85);
 vec3 L=uSunCol*sh*nl+amb2(n)*ao+uSunCol*.055*ao*(1.-abs(N.y)*.6)*max(uSun.y,0.)+lamps(p,n,.12);vec3 c=k*L;float fr=pow(1.-max(dot(n,V),0.),5.);
 c+=uSunCol*sh*min(ggx(n,V,max(ro*ro,.06)),8.)*(.03+.09*fr)*(1.-ro*.7);if(wet>.02){vec3 R=reflect(-V,normalize(mix(n,N,.6)));c+=skyTex(vec3(R.x,abs(R.y),R.z),3.)*(.03+.6*fr)*wet*ao;for(int i=0;i<${6};i++){vec3 d=uL[i].xyz-p;float a=max(dot(normalize(d),R),0.);c+=uLc[i]*pow(a,40.)*wet*.7*step(length(d),uL[i].w*1.6);}}return c;}
`;
export { SURF };
const VSW = `uniform vec2 uWind;uniform float uTime,uO;vec3 sway(vec3 q,float a,float t){vec3 w=q;w.z+=uO;if(t>1.5&&t<2.5){float s=sin(uTime*1.7+w.x*.9+w.z*.7)+.5*sin(uTime*4.3+w.x*3.1+w.y*2.);q.xz+=uWind*s*a*.035;q.y+=s*a*.012;}else if(t>2.5&&t<3.5){float s=sin(uTime*2.1+w.x*1.7+w.z*1.3+a*2.2)+.4*sin(uTime*5.3+w.z*4.+a*4.);q.xz+=uWind*(s*.5+.6)*a*a*.16;}return q;}`;
export const townMat = () => mat({ side: THREE.DoubleSide, alphaToCoverage: true,
  vertexShader: `${VSW}attribute vec4 aC,aE;varying vec3 vW,vN,vC;varying vec2 vU;varying float vA;flat varying float vM,vT;void main(){float t=floor(aE.g*255.+.5);mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=M*instanceMatrix;
#endif
vec3 w=sway((M*vec4(position,1.)).xyz,aE.b,t);vW=w;vN=normal.xyz;
#ifdef USE_INSTANCING
vN=normalize(mat3(M)*vN);
#endif
vC=aC.rgb/255.;\n#ifdef USE_INSTANCING_COLOR\nif(t>6.5&&vC.r>.9)vC=sqrt(instanceColor.rgb);\n#endif\nvU=uv;vA=aE.r;vM=aC.a;vT=t;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader: `${SURF}varying vec3 vW,vN,vC;varying vec2 vU;varying float vA;flat varying float vM,vT;
void main(){
 vec3 N=normalize(vN),V=normalize(cameraPosition-vW);if(dot(N,V)<0.&&(vT>1.5||vM>31.5))N=vT>1.5&&vT<2.5?N:-N;vec3 k,n=N,c;float ro=.8,al=1.;int m=int(vM+.5);
 if(vT>1.5&&vT<2.5){ // leaves: light from the front, glow from behind
  vec2 u=(vec2(mod(vM,2.),floor(vM*.5))+vec2(vU.x,1.-vU.y)*.98+.01)*.5;vec4 q=texture2D(uLeaf,u);float w=max(fwidth(q.a),.02);al=clamp((q.a-.45)/w+.5,0.,1.);if(al<.1)discard;k=vC*vC*(.35+q.r*1.25);
  float sh=sunSh(vW,N),nl=dot(N,uSun);float th=max(dot(-V,uSun),0.);c=k*(uSunCol*sh*(max(nl*.62+.38,0.)*.85+th*th*.9)+amb2(N)*vA*1.05+lamps(vW,N,.5));c+=uSunCol*sh*.02*pow(max(dot(reflect(-V,N),uSun),0.),8.);gl_FragColor=vec4(fog2(c,vW),al);return;}
 if(vT>.5&&vT<1.5){ // window: a glazed frame with a room behind it
  vec2 g=vU;float h=h11(vM*1.31+3.),W=max(dFdx(vU.x),.0);vec2 sz=vec2(abs(fract(h*7.)*.0+1.),1.);
  vec3 T=normalize(cross(vec3(0.,1.,0.),N));vec2 d=vec2(dot(-V,T),-V.y)/max(dot(V,N),.12);vec2 cell=vec2(fract(g.x/.46),fract(g.y/.62));float fw=max(fwidth(g.x),fwidth(g.y));float fr=1.-smoothstep(.028-fw,.028+fw,min(min(cell.x,1.-cell.x)*.46,min(cell.y,1.-cell.y)*.62));
  vec2 q=g+d*.9;float back=step(0.,q.y)*step(q.y,2.4);vec3 room=mix(vec3(.05,.04,.035),vec3(.13,.095,.07),h)*(.5+.5*vn(q*1.7+vM*7.))*(.4+dot(uAmb,vec3(.7)));float cur=smoothstep(.17,.13,min(cell.x*.0+g.x,9.))*0.;
  float cu=step(.45,h)*smoothstep(.02,.0,abs(fract((g.x+d.x*.1)*7.)-.5)-.47);float side=step(.4,h)*(1.-smoothstep(.16,.19,abs(g.x+d.x*.12-.0)));room=mix(room,vec3(.62,.58,.5)*(.2+.5*dot(uAmb,vec3(.4)))*(.8+.2*sin((g.x+d.x*.1)*60.)*(1.-smoothstep(.3,1.3,fwidth(g.x+d.x*.1)*60.))),side);
  float on=step(h11(vM*3.7+1.),.62)*uLitW;vec3 warm=mix(vec3(1.,.56,.22),vec3(1.,.72,.4),h);room=mix(room,warm*(1.1+.5*vn(q*2.2+vM*3.))*(1.-.35*side)*(.5+.5*smoothstep(-.4,1.6,q.y)),on*.9);
  vec3 R=reflect(-V,N);float f=.05+.72*pow(1.-max(dot(N,V),0.),4.);vec3 rf=skyTex(vec3(R.x,abs(R.y)*.9+.04,R.z),2.)*mix(.35,1.,smoothstep(-.1,.35,R.y));c=mix(room,rf,f);c+=uSunCol*sunSh(vW,N)*min(ggx(N,V,.05),30.)*.06;
  vec3 fk=mix(vC*vC,vec3(.8),step(.5,h11(vM+9.)));vec3 fc=fk*(uSunCol*sunSh(vW,N)*max(dot(N,uSun),0.)+amb2(N)*vA+lamps(vW,N,.2));c=mix(c,fc,fr);gl_FragColor=vec4(fog2(c,vW),1.);return;}
 if(vT>3.5&&vT<4.5){c=vC*vC*(.55+uLitW*5.);gl_FragColor=vec4(fog2(c,vW),1.);return;}
 if(vT>6.5){ // little animals and treats: painted colour, soft light, gold shines
  k=vC*vC;float g=step(7.5,vT);c=shade2(k,N,N,mix(.7,.25,g),vA,vW);c+=k*uSunCol*pow(1.-max(dot(N,V),0.),3.)*.25*sunSh(vW,N);if(g>.5){vec3 R=reflect(-V,N);c+=k*skyTex(vec3(R.x,abs(R.y),R.z),2.)*.8+k*(.55+.35*sin(uTime*4.+vW.x*3.+vW.z*2.));}gl_FragColor=vec4(fog2(c,vW),1.);return;}
 if(vT>5.5){ // pond
  vec2 r=vec2(vn(vW.xz*9.+uTime*.9),vn(vW.zx*9.-uTime*.8))-.5;n=normalize(vec3(r.x*.16,1.,r.y*.16));vec3 R=reflect(-V,n);float f=.04+.8*pow(1.-max(dot(n,V),0.),5.);c=mix(vec3(.02,.075,.08)*(uSunCol*sunSh(vW,N)*.5+amb2(N)),skyTex(vec3(R.x,abs(R.y),R.z),1.),f);c+=uSunCol*sunSh(vW,N)*min(ggx(n,V,.08),20.)*.1;gl_FragColor=vec4(fog2(c,vW),1.);return;}
 if(m>=32){vec4 q=texture(uPC,vec3(vU,float(m-32)));al=clamp((q.a-.5)/max(fwidth(q.a),.02)+.5,0.,1.);if(al<.1)discard;k=q.rgb*q.rgb;ro=.62;n=N;}
 else surf(m,vU,vC,N,vW,k,n,ro);
 float ao=vA;
 if(m<4&&abs(N.y)<.3){float st=vn(vec2(dot(vW.xz,vec2(1.3)),vW.y*.18)*1.7);k*=.86+.2*st;} // rain streaks
 if(m==4||m==5||m==10||m==11){float b=vn(vW.xz*.35);k*=.84+.3*b;if(m==4)k=mix(k,k*vec3(.62,.72,.42),smoothstep(.62,.9,b)*smoothstep(.75,.62,vA)*.7);}
 if(m==10){k*=vec3(.9,1.05,.7);}
 if(m==6){float t=mix(h21(floor(vec2(vU.x/.34,vU.y/.45))),.5,smoothstep(.2,.7,max(fwidth(vU.x)/.34,fwidth(vU.y)/.45)));k*=.72+.42*t;k=mix(k,vec3(dot(k,vec3(.4,.4,.2))),.16+.2*t);}
 c=shade2(k,n,N,ro,ao,vW);if(vT>2.5&&vT<3.5||vT>4.5){float tr=max(dot(-N,uSun),0.);c+=k*uSunCol*tr*.45*sunSh(vW,-N);}
 // the cat's own soft shadow, so its paws always meet the ground
 vec3 q=vW-uCat.xyz;float cs=1.-uCat.w*smoothstep(.30,.03,length(q.xz*vec2(1.,1.)))*smoothstep(.45,.0,abs(q.y));c*=mix(1.,cs,step(.2,N.y));
 gl_FragColor=vec4(fog2(c,vW),al);}` });
/** Depth-only twin for shadow maps. */
export const townDepth = () => new THREE.ShaderMaterial({ uniforms: { uLeaf: U.uLeaf, uPC: U.uPC, uTime: U.uTime, uWind: U.uWind, uO: { value: 0 } }, side: THREE.DoubleSide, colorWrite: false, vertexShader: `precision highp float;${VSW}attribute vec4 aC,aE;varying vec2 vU;flat varying float vM,vT;void main(){float t=floor(aE.g*255.+.5);mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=M*instanceMatrix;
#endif
vec3 w=sway((M*vec4(position,1.)).xyz,aE.b,t);vU=uv;vM=aC.a;vT=t;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, fragmentShader: 'precision highp float;precision highp sampler2DArray;uniform sampler2D uLeaf;uniform sampler2DArray uPC;varying vec2 vU;flat varying float vM,vT;void main(){if(vT>1.5&&vT<2.5){vec2 u=(vec2(mod(vM,2.),floor(vM*.5))+vec2(vU.x,1.-vU.y)*.98+.01)*.5;if(texture2D(uLeaf,u).a<.4)discard;}else if(vM>31.5&&texture(uPC,vec3(vU,vM-32.)).a<.5)discard;gl_FragColor=vec4(1.);}' });
export const seaMat = () => mat({ vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', fragmentShader: `varying vec3 vW;float wv(vec2 p){return vn(p+uTime*vec2(.35,.2))*.55+vn(p*2.3-uTime*vec2(.3,.5))*.28+vn(p*5.1+uTime*vec2(.6,-.4))*.15;}
void main(){vec3 V=normalize(cameraPosition-vW);float d=length(cameraPosition-vW);vec2 p=vW.xz*.55;float e=.09,h=wv(p),a=1./(1.+d*.03);vec3 n=normalize(vec3((h-wv(p+vec2(e,0.)))*a*1.2/e*.35,1.,(h-wv(p+vec2(0.,e)))*a*1.2/e*.35));vec3 R=reflect(-V,n);R.y=abs(R.y);float f=.03+.85*pow(1.-max(dot(n,V),0.),5.);float sh=vW.x>-26.?smoothstep(-9.,0.,vW.x):0.;
 vec3 b=mix(vec3(.008,.075,.10),vec3(.035,.21,.20),sh+.16*h)*(uSunCol*.42*max(uSun.y+.1,0.)+uAmb*1.1);vec3 c=mix(b,skyTex(R,2.),f);float g=pow(max(dot(normalize(uSun+V),n),0.),340.);c+=uSunCol*g*4.*sunSh(vW,vec3(0.,1.,0.));
 float fo=smoothstep(-1.1,-.1,vW.x+(h-.5)*1.2)*smoothstep(.35,.6,vn(vW.zx*3.+uTime*.6));c=mix(c,vec3(.75)*(uSunCol*.3+uAmb),fo*.65);for(int i=0;i<6;i++){vec3 q=uL[i].xyz-vW;c+=uLc[i]*pow(max(dot(normalize(q),normalize(R)),0.),60.)*1.2*step(length(q),uL[i].w*2.);}gl_FragColor=vec4(fog2(c,vW),1.);}` });
