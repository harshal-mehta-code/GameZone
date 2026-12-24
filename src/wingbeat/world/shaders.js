import * as THREE from 'three';
const C = (h) => { const c = new THREE.Color(); c.setHex(h, THREE.LinearSRGBColorSpace); return c; };
/** One shared uniform set drives every material, so time of day and weather change the whole scene together. */
export const U = {
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0.3, 0.6, 0.4) }, uSunCol: { value: C(0xffffff) }, uAmb: { value: C(0x8899bb) },
  uZen: { value: C(0x2a66c8) }, uHor: { value: C(0xbcd8f0) }, uGlow: { value: C(0xffd9a0) }, uNight: { value: 0 }, uFar: { value: 3800 }, uFog: { value: 1 },
  uCloud: { value: 0.35 }, uWet: { value: 0 }, uFlash: { value: 0 }, uAur: { value: 0 }, uSnow: { value: 0 },
  uW0: { value: C(0xb8a58c) }, uW1: { value: C(0x8f8f96) }, uW2: { value: C(0xa3644c) }, uW3: { value: C(0x6f8ca3) }, uRoof: { value: C(0x77716a) }, uGround: { value: C(0x8b8880) }, uGreen: { value: C(0x4f7d3a) }, uWater: { value: C(0x1d5a78) }, uLit: { value: C(0xffc46b) },
};
export const ATMO = /* glsl */ `
precision highp float;
uniform float uTime,uNight,uFar,uFog,uCloud,uWet,uFlash,uAur,uSnow;
uniform vec3 uSun,uSunCol,uAmb,uZen,uHor,uGlow;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 skyBase(vec3 d){
  float y=max(d.y,0.);
  vec3 c=mix(uHor,uZen,1.-pow(1.-min(y*1.25,1.),2.6));
  float s=max(dot(d,uSun),0.);
  float low=1.-smoothstep(0.,.55,y);
  c+=uGlow*(pow(s,6.)*.35*low+pow(s,48.)*.45)*(1.-uCloud*.6);
  return c+uFlash*vec3(.5,.55,.7);
}
vec3 fogged(vec3 c,vec3 wp){
  vec3 v=wp-cameraPosition;float d=length(v);v/=d;
  float hz=1.-exp(-d*uFog*.00034*mix(1.25,.55,clamp(cameraPosition.y/500.,0.,1.)));
  float f=max(hz*.92,smoothstep(.72,.99,d/uFar));
  return mix(c,skyBase(normalize(vec3(v.x,max(v.y,.0)+.015,v.z))),f);
}
vec3 fin(vec3 c){c=max(c,0.);c=c*(1.+c*.12)/(1.+c*.55)*1.28;return pow(c,vec3(.9));}
`;
export const mat = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: 'precision highp float;\n' + o.vertexShader, fragmentShader: ATMO + o.fragmentShader });

export const buildingMat = () => mat({
  vertexShader: `attribute vec4 aPos;attribute vec4 aAux;attribute vec2 aHt;
varying vec3 vW;varying vec3 vN;varying vec4 vI;varying float vH;
void main(){vec4 w=modelMatrix*vec4(aPos.xyz*.1,1.);vW=w.xyz;
 vN=abs(aAux.w)>.5?vec3(0.,aAux.w,0.):vec3(aAux.x/127.,0.,aAux.y/127.);
 vI=vec4(aPos.w*.1,aHt.x*.1,aAux.z,aHt.y*.1);vH=abs(aAux.w);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform vec3 uW0,uW1,uW2,uW3,uRoof,uLit;varying vec3 vW;varying vec3 vN;varying vec4 vI;varying float vH;
void main(){
 vec3 n=normalize(vN);float sd=floor(vI.z+.5),H=vI.w,r=h11(sd*1.7+3.),r2=h11(sd*3.1+9.);
 float glass=smoothstep(55.,95.,H+r*40.)*step(.25,r2);
 vec3 base=r<.34?uW0:r<.62?uW1:r<.84?uW2:uW3;base*=.82+.36*r2;base=mix(base,mix(uW3,uW1,r)*.55,glass);
 vec3 V=normalize(cameraPosition-vW);float dl=max(dot(n,uSun),0.);
 vec3 col;vec3 em=vec3(0.);
 if(vH>.5){
  float g=vn(vW.xz*.35)*.5+vn(vW.xz*1.7)*.25;col=mix(uRoof,base,.35)*(.75+g*.5);col=mix(col,vec3(.92,.95,1.),uSnow*.85*step(0.,n.y));
  if(H>70.){float b=step(.985,h21(floor(vW.xz/9.)));em+=vec3(1.,.12,.08)*b*uNight*(.5+.5*sin(uTime*2.5+sd))*1.2;}
 }else{
  float ww=mix(2.6+r*1.6,1.7,glass),fh=mix(3.4,3.9,glass);vec2 p=vec2(vI.x/ww,vI.y/fh);vec2 id=floor(p),f=fract(p),fw=max(fwidth(p),1e-4);
  vec2 sz=mix(vec2(.27,.24),vec2(.05,.12),glass);
  vec2 a=smoothstep(sz-fw,sz+fw,f)*(1.-smoothstep(1.-sz-fw,1.-sz+fw,f));float win=a.x*a.y;
  float far=smoothstep(.35,1.1,max(fw.x,fw.y));float avg=(1.-2.*sz.x)*(1.-2.*sz.y);win=mix(win,avg,far);
  win*=smoothstep(2.6,4.2,vI.y)*smoothstep(0.,1.2,H-vI.y);
  float hh=h21(id+sd*17.);float lit=step(1.-(.2+.34*r),hh);lit=mix(lit,.2+.34*r,far);
  vec3 R=reflect(-V,n);vec3 sk=skyBase(normalize(vec3(R.x,abs(R.y)+.08,R.z)));
  float fr=.22+.6*pow(1.-max(dot(n,V),0.),3.);
  vec3 wc=mix(base*.32,sk,mix(fr,fr+.22,glass));
  col=mix(base,wc,win);
  float sp=pow(max(dot(R,uSun),0.),60.)*glass*win;em+=uSunCol*sp*1.4;
  vec3 lc=mix(uLit*vec3(1.,.93,.82),mix(vec3(.75,.88,1.),vec3(1.,.72,.42),h11(hh*91.)),.35+.35*glass);
  em+=lc*win*mix(lit*(.75+.65*h11(hh*57.)),(.12+1.5*pow(h21(floor(id/vec2(3.,4.))+sd*5.),3.))*(.5+r),far)*uNight;
  float shop=(1.-smoothstep(3.2,4.4,vI.y))*step(.3,r2);em+=mix(uLit,vec3(h11(sd+id.x*.2),.55,h11(sd*2.+id.x*.2)),.45)*shop*uNight*.6*step(.35,h21(vec2(floor(vI.x/7.),sd)));
  col*=mix(.5,1.,smoothstep(0.,22.,vI.y));
 }
 vec3 l=uAmb*(.72+.28*n.y+.12*n.x)+uSunCol*dl;
 col=col*l*(1.-uWet*.22)*mix(1.,.5,uNight)+em*1.3;
 col+=uNight*uLit*.1*(1.-smoothstep(0.,26.,vI.y))*base*(1.-vH);
 gl_FragColor=vec4(fin(fogged(col,vW)),1.);}`,
});

export const groundMat = (tex, size) => mat({
  uniforms: { uMask: { value: tex }, uSize: { value: size } },
  vertexShader: `uniform float uSize;varying vec3 vW;varying vec2 vU;varying vec3 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vU=position.xz/uSize;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform sampler2D uMask;uniform vec3 uGround,uGreen,uWater,uLit;varying vec3 vW;varying vec2 vU;varying vec3 vN;
void main(){
 vec3 m=texture2D(uMask,vU).rgb;vec3 V=normalize(cameraPosition-vW);float dist=length(cameraPosition-vW);vec3 n=normalize(vN);
 float road=smoothstep(.12,.34,m.b);float wat=smoothstep(.4,.6,m.r)*(1.-road);float gr=smoothstep(.35,.65,m.g)*(1.-road);
 float n1=vn(vW.xz*.05),n2=vn(vW.xz*.6);
 vec3 g=uGround*(.72+.25*n1+.2*n2);
 g=mix(g,uGreen*(.55+.5*n1+.35*n2),gr);
 g=mix(g,vec3(.2,.2,.215)*(.9+.25*n2)*mix(1.25,.95,m.b),road);
 g=mix(g,vec3(.9,.93,1.),uSnow*.8*(1.-road*.75));
 vec3 col=g*(uAmb*.95+uSunCol*max(dot(n,uSun),0.));
 float lamp=pow(vn(vW.xz*.085+7.),3.)*1.5+.35;
 col+=uNight*uLit*road*(.12+.5*m.b)*lamp*vec3(1.,.86,.72);col+=uNight*uLit*.035*(1.-gr)*(1.-wat);
 if(uWet>.01){vec3 R=reflect(-V,vec3(0.,1.,0.));col=mix(col,skyBase(normalize(R))*.9,uWet*.35*road);}
 if(wat>.01){
  float fade=1.-smoothstep(300.,2200.,dist);
  vec2 q=vW.xz*.11,t=vec2(uTime*.5,uTime*.35);
  float a=vn(q+t),b=vn(q*2.3-t*1.4),c=vn(q*.35+t*.3);
  vec3 wn=normalize(vec3((a-.5)*.34*fade+(b-.5)*.2*fade,1.,(b-.5)*.34*fade+(c-.5)*.2*fade));
  vec3 R=reflect(-V,wn);R.y=abs(R.y);float F=.06+.94*pow(1.-max(dot(wn,V),0.),4.5);
  vec3 w=uWater*(uAmb*.8+uSunCol*.35);w=mix(w,skyBase(normalize(R+vec3(0.,.02,0.))),clamp(F,0.,.92));
  float sp=pow(max(dot(R,uSun),0.),220.);w+=uSunCol*sp*2.2;w+=uSunCol*pow(max(dot(R,uSun),0.),14.)*.12;
  w+=uNight*uLit*.10*smoothstep(.62,.9,vn(vec2(vW.x*.06,vW.z*.06)+a*.8))*fade;
  col=mix(col,w,wat);
 }
 col*=1.-uNight*.25*(1.-road);gl_FragColor=vec4(fin(fogged(col,vW)),1.);}`,
});

export const treeMat = () => mat({
  vertexShader: `varying vec3 vW;varying vec3 vN;varying float vS;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vS=float(gl_InstanceID%7)/7.;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform vec3 uGreen;varying vec3 vW;varying vec3 vN;varying float vS;void main(){vec3 n=normalize(vN);vec3 c=mix(uGreen*.7,uGreen*vec3(1.25,1.12,.7),vS);c=mix(c,vec3(.9,.94,1.),uSnow*.7*max(n.y,0.));c*=uAmb*(.65+.4*n.y)+uSunCol*max(dot(n,uSun)*.7+.3,0.);gl_FragColor=vec4(fin(fogged(c,vW)),1.);}`,
});

export const carMat = () => mat({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uPx: { value: 1 } },
  vertexShader: `attribute vec4 aA;attribute vec4 aB;uniform float uTime,uPx,uNight;varying vec3 vC;varying float vA;
void main(){float t=fract(uTime*11./aB.w+aA.w);vec3 p=mix(aA.xyz,aB.xyz,t);vec4 w=modelMatrix*vec4(p,1.);vec3 d=normalize(aB.xyz-aA.xyz);
 float to=dot(d,normalize(cameraPosition-w.xyz));vC=to>0.?vec3(1.,.93,.75):vec3(1.,.13,.07);vec4 mv=viewMatrix*w;float ds=-mv.z;
 vA=smoothstep(0.,.06,t)*(1.-smoothstep(.94,1.,t))*(.18+uNight*.95)*(1.-smoothstep(900.,1900.,ds));gl_Position=projectionMatrix*mv;gl_PointSize=clamp(uPx*5.5/ds,1.5,40.);}`,
  fragmentShader: `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(vC*(a*a*1.4)*vA,1.);}`,
});

export const skyMat = () => mat({
  side: THREE.BackSide, depthWrite: false, depthTest: false,
  vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader: `varying vec3 vD;
float fbm(vec2 p){float a=0.,w=.5;for(int i=0;i<4;i++){a+=w*vn(p);p=p*2.07+3.1;w*=.5;}return a;}
void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);float s=max(dot(d,uSun),0.);
 float up=smoothstep(-.02,.06,d.y);
 c+=uSunCol*smoothstep(.99955,.9998,s)*5.*(1.-uCloud*.8)*up*(1.-uNight);
 if(uNight>.02&&d.y>0.){vec3 g=d*190.;vec3 i=floor(g);float h=h21(i.xy+i.z*37.);vec3 f=fract(g)-.5;float st=step(.9925,h)*smoothstep(.32,0.,length(f))*(.6+.4*sin(uTime*2.+h*900.));c+=st*uNight*(1.-uCloud*.9)*smoothstep(.02,.25,d.y)*1.3;
  vec3 md=normalize(vec3(-uSun.x,.55,-uSun.z));float mo=dot(d,md);c+=vec3(.95,.96,1.)*smoothstep(.9991,.99925,mo)*uNight*(.75+.25*vn(d.xy*90.))*1.2*(1.-uCloud*.7);c+=vec3(.35,.42,.6)*pow(max(mo,0.),90.)*.35*uNight;}
 if(uAur>.01&&d.y>.02){vec2 q=d.xz/(d.y+.25);float a=0.;for(int i=0;i<3;i++){float k=float(i);float l=q.y*1.6+sin(q.x*1.3+uTime*.12+k*2.)*.7+vn(q*1.5+uTime*.05+k*9.)*1.1-k*1.1;a+=exp(-l*l*7.)*(.6+.4*vn(vec2(q.x*9.+k,uTime*.4)));}c+=mix(vec3(.1,.95,.5),vec3(.55,.25,.95),smoothstep(.15,.7,d.y))*a*uAur*uNight*smoothstep(.02,.2,d.y);}
 if(d.y>.005){vec2 q=d.xz/(d.y+.09)*1.05+uTime*.006;float n=fbm(q)+.22*fbm(q*3.1+5.)-.11;float cv=smoothstep(.72-uCloud*.52,1.02-uCloud*.38,n);float lt=fbm(q+uSun.xz*.22);
  vec3 cc=mix(uHor*.55+uAmb*.35,uHor*.45+uSunCol*.62+uAmb*.35,clamp(.9-(lt-.35)*1.6,0.,1.));cc+=uGlow*pow(s,5.)*.4;cc=mix(cc,cc*.62,uCloud*uCloud*.7);c=mix(c,cc+uFlash*.5,cv*smoothstep(.005,.16,d.y)*.92);}
 gl_FragColor=vec4(fin(c),1.);}`,
});
