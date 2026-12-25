import * as THREE from 'three'; import { SCENES } from './data.js';
/** Movement names to shader numbers. */
export const MOVES = ['still', 'breathe', 'hop', 'run', 'walk', 'gallop', 'swim', 'bob', 'sway', 'fly', 'flutter', 'float', 'pulse', 'crawl', 'tick', 'rock', 'dance', 'leap', 'spin', 'train', 'rise'];
const col = (h) => new THREE.Color(h), V4 = () => new THREE.Vector4();
/** The plaster wall: candle light, the live shadow of the tangle, and the paper theatre that grows out of it. */
export function wallMaterial() {
  const u = { tC: { value: null }, tN: { value: null }, tS: { value: null }, tA: { value: null }, uS: { value: new THREE.Vector4(0, 1.5, 1.5, 1.35) }, uFlame: { value: new THREE.Vector3() }, uWarm: { value: col('#ffb469') }, uPow: { value: 1 }, uTime: { value: 0 }, uFocus: { value: 0 }, uMix: { value: 0 }, uLive: { value: 0 }, uShade: { value: 1 }, uK: { value: 0 }, uG: { value: -0.9 }, uN: { value: 0 }, uAc: { value: Array.from({ length: 6 }, V4) }, uAm: { value: Array.from({ length: 6 }, V4) }, uC: { value: Array.from({ length: 5 }, () => new THREE.Color()) }, uGhost: { value: 0 }, uRod: { value: 0 } };
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `
varying vec3 vW;uniform sampler2D tC,tN,tS,tA;uniform vec4 uS;uniform vec3 uFlame,uWarm;uniform float uPow,uTime,uFocus,uMix,uLive,uShade,uG,uGhost,uRod;uniform int uK,uN;uniform vec4 uAc[6],uAm[6];uniform vec3 uC[5];
float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
// how each shadow moves: bends the page it is printed on
vec2 warp(int m,vec2 p,float t){float b=(p.y+1.)*.5;
 if(m==1){p.y=(p.y+1.)/(1.+.028*sin(t*2.1))-1.;p.x-=.02*sin(t*1.3)*b;}
 else if(m==2){float h=abs(sin(t*3.1)),s=1.+.13*(h-.4);p.y-=h*.17;p.y=(p.y+1.)/s-1.;p.x*=s;p=rot(-.10*cos(t*6.2)*h)*p;}
 else if(m==3){float s=sin(t*9.);p.y-=abs(s)*.06;p.x-=.07*p.y;p.x+=sin(t*9.+p.x*5.)*.09*smoothstep(-.1,-1.,p.y);}
 else if(m==4){p.y-=abs(sin(t*2.6))*.03;p=rot(sin(t*2.6)*.02)*p;p.x+=sin(t*2.6+p.x*5.)*.06*smoothstep(-.15,-1.,p.y);}
 else if(m==5){p=rot(sin(t*6.)*.09)*p;p.y-=sin(t*6.+1.2)*.06;p.x+=sin(t*6.+p.x*4.)*.07*smoothstep(0.,-1.,p.y);}
 else if(m==6){p.y+=sin(p.x*3.-t*3.2)*.055;p.x+=sin(p.y*4.+t*2.6)*.03;p.y-=sin(t*1.1)*.05;}
 else if(m==7){p=rot(sin(t*1.25)*.07)*p;p.y-=sin(t*1.7)*.045;}
 else if(m==8){p.x-=sin(t*1.5)*.09*b*b+sin(t*3.7+p.y*2.)*.012*b;}
 else if(m==9){float f=sin(t*7.);p.y+=f*.2*pow(abs(p.x),1.5);p.y-=f*.05+sin(t*1.3)*.05;}
 else if(m==10){float f=.62+.38*cos(t*8.);p.x/=f;p.y-=sin(t*8.)*.03+sin(t*1.7)*.07;}
 else if(m==11){p=rot(sin(t*.9)*.06)*p;p.y-=sin(t*1.2)*.08;p.x-=sin(t*.6)*.06;}
 else if(m==12){float k=sin(t*2.5);p.x/=1.+.1*k*(p.y+.2);p.y-=k*.07;p.x+=sin(p.y*5.+t*3.)*.04*smoothstep(.2,-1.,p.y);}
 else if(m==13){p.x+=sin(t*1.6)*.05+sin(p.x*7.-t*5.)*.014;p.y+=sin(p.x*6.-t*5.)*.012;}
 else if(m==14){float a=smoothstep(-.25,.25,sin(t*3.14159))*2.-1.;p=rot(a*.05)*p;}
 else if(m==15){p.y+=1.;p=rot(sin(t*2.2)*.12)*p;p.y-=1.;}
 else if(m==16){float s=sin(t*3.9);p.x-=s*.09*b;p.y=(p.y+1.)/(1.+.05*abs(s))-1.;p=rot(s*.03)*p;}
 else if(m==17){float w=fract(t*.42)*3.14159;p.y-=sin(w)*.34-.2;p=rot(-cos(w)*.42)*p;}
 else if(m==18){p=rot(t*1.7)*p;}
 else if(m==19){p.y-=.012*step(0.,sin(t*16.));p.x-=sin(t*.8)*.05;}
 else if(m==20){p.y-=.05*sin(t*1.5)+.006*sin(t*47.);}
 return p;}
float actor(int i,vec2 p,float t,float lod){vec4 a=uAc[i],m=uAm[i];vec2 q=(p-a.xy)/a.z;q=warp(int(m.x),q,t+m.y);q.x*=a.w;if(abs(q.x)>1.06||abs(q.y)>1.06)return 0.;
 vec2 c=vec2(mod(m.w,3.),floor(m.w/3.)),u=(c+vec2(q.x,-q.y)*.4545+.5)/vec2(3.,2.);return textureLod(tA,vec2(u.x,1.-u.y),lod).r*m.z;}
float pine(vec2 p,float w,float s,float top){float c=floor(p.x/w),f=fract(p.x/w)-.5+(h1(c+s)-.5)*.35,h=top*(.55+.45*h1(c*3.1+s));float y=p.y/h;if(y<0.)return 1.;if(y>1.)return 0.;float e=(1.-y)*(.70+.30*fract(y*5.))*h*.40+.004,z=abs(f)*2.1*w;return smoothstep(e+.012,e-.004,z)*smoothstep(1.,.985,y);}
float sy(float y,float h){float w=max(fwidth(y),.0015);return smoothstep(h+w,h-w,y);}
float ridge(float x,float s){return abs(fract(x+s)-.5)*2.;}
// scenery layer i: 0 is furthest
float land(int i,vec2 p,float t){float s=float(i)*17.3+3.,n=float(i),y=p.y-uG+.02;
 if(uK==0){float b=.12-.09*n+.05*sin(p.x*1.7+s);return i<2?pine(p-vec2(0.,uG+b+.16-.16*n),.46+.2*n,s,1.25-.05*n):sy(y,-.02+.03*sin(p.x*2.)+.05*step(.55,fract(p.x*9.+sin(p.x*31.)*.2))*fract(p.x*9.));}
 if(uK==1){return sy(y,.2-.13*n+.035*sin(p.x*(3.+n)+t*(.9+.5*n)+s)+.016*sin(p.x*(8.+3.*n)-t*1.6+s));}
 if(uK==2){float b=.3-.17*n+.09*sin(p.x*(1.1+.5*n)+s);float g=i==2?.16*pow(ridge(p.x*13.+.35*sin(t*1.3+p.x*2.)*max(y,0.)*4.,.0),2.6)*(.35+.65*h1(floor(p.x*13.))):0.;return sy(y,b+g);}
 if(uK==3){float w=.34+.1*n,c=floor(p.x/w+s),f=fract(p.x/w+s),h=(.35+.75*h1(c+s))*(1.-.33*n)+.05;float r=h+max(0.,.16-abs(f-.5)*.42)*step(.45,h1(c*7.+s));return i<2?sy(y,r):sy(y,-.02+.012*step(.5,fract(p.x*6.)));}
 if(uK==4){float b=(1.05-.38*n)*(ridge(p.x*(.42+.22*n),s*.13)*.75+ridge(p.x*(1.3+.5*n),s*.31)*.2+ridge(p.x*3.7,s)*.07)-.1*n;return sy(y,b);}
 if(uK==5){float a=0.;for(int k=0;k<2;k++){float w=.62-.12*n,x=p.x+t*(.03+.03*n)+float(k)*.31+s,c=floor(x/w);vec2 q=vec2((fract(x/w)-.5)*w,p.y-uG+.42-.10*n-.18*h1(c+s)-(2.-n)*.10);a=max(a,step(length(q),.3+.14*h1(c*5.+s)));}return a;}
 if(uK==6){if(i==0)return step(abs(p.x),1.5)*sy(y,.05)+step(1.02+.02*sin(p.x*60.),abs(p.x))*.0;if(i==1){float e=1.02+.14*pow(clamp((1.5-p.y)*.3,0.,1.),2.)+.03*sin(t*.7+p.y*3.);return step(e,abs(p.x));}return max(sy(y,-.02),step(1.62-.10*abs(sin(p.x*3.6)),p.y));}
 if(uK==7){float b=.16-.1*n+.06*sin(p.x*(1.3+n)+s);if(i==0)b=max(b,1.05-abs(p.x-.62)*1.15-.0*n)-.18*smoothstep(.12,0.,abs(p.x-.62));float g=i==2?.22*pow(ridge(p.x*3.1,.2),3.)*(.6+.4*sin(t+floor(p.x*3.1)))*.6:0.;return sy(y,b+g);}
 if(uK==8){float b=.22-.12*n+.08*sin(p.x*(1.2+.4*n)+s);return max(sy(y,b),i==1?pine(p-vec2(0.,uG+.1),.62,s,.7)*step(.45,h1(floor(p.x/.62)+s)):0.);}
 float b=.24-.13*n+.07*sin(p.x*(1.4+.5*n)+s);float ho=i==1?step(abs(fract(p.x*.8+.3)-.5),.13)*sy(y,.42-abs(fract(p.x*.8+.3)-.5)*1.1):0.;return max(sy(y,b),ho);}
vec3 theatre(vec2 p,float t){float y=(p.y-uG)/2.2;vec3 c=mix(uC[0],uC[1],smoothstep(0.,1.,y));bool nt=uK==9;
 vec2 sp=uK==4?vec2(-.55,.95):uK==9?vec2(.5,1.0):uK==6?vec2(0.,.1):vec2(.42,.55);float sd=length(p-sp),R=nt?.34:uK==6?0.:.3;c+=uC[4]*(exp(-sd*2.2)*(nt?.35:.55));c=mix(c,uC[4]*1.35,smoothstep(R+.012,R-.012,sd)*(uK==6?0.:1.)*(nt?.95-.25*vn(p*7.):1.));
 if(nt||uK==1&&false){vec2 g=floor(p*13.);float r=h2(g);c+=step(.93,r)*smoothstep(.10,0.,length(fract(p*13.)-.5))*(.6+.6*sin(t*2.+r*90.))*step(R,sd);}
 if(uK==6){float cone=smoothstep(.42,.0,abs(p.x)-(1.7-p.y)*.32);c+=uC[4]*cone*.35;}
 for(int i=0;i<3;i++){vec2 q=p+vec2(t*.012*float(i),0.);float a=land(i,uK==6?p:q,t);vec3 l=i==0?mix(uC[2],uC[0],.35):i==1?uC[2]:mix(uC[2],uC[3],.7);l*=1.-.25*clamp(-(p.y-uG)*.6,0.,1.);
  // each paper layer drops a soft shadow on the one behind
  c*=1.-.28*land(i,(uK==6?p:q)-vec2(.02,.035),t)*(1.-a);if(uK==3&&i<2){vec2 w=vec2(p.x*(17.-4.*float(i)),p.y*13.);float on=step(.62,h2(floor(w)+float(i)*9.))*step(.28,fract(w.x))*step(.35,fract(w.y));l+=on*vec3(1.,.72,.3)*.75;}if(uK==9&&i==1){vec2 w=vec2(fract(p.x*.8+.3)-.5,p.y-uG-.27);l+=step(abs(w.x),.035)*step(abs(w.y),.035)*vec3(1.,.7,.25);}c=mix(c,l,clamp(a,0.,1.));}
 if(uK==8){for(int k=0;k<3;k++){float s=5.+3.*float(k);vec2 q=p*s+vec2(sin(t*.7+p.y*2.+float(k))*.4,t*(1.1+.4*float(k)));vec2 g=floor(q);vec2 o=vec2(h2(g),h2(g+7.))*.6+.2;c=mix(c,vec3(1.),smoothstep(.10,.03,length(fract(q)-o))*.8*step(.5,h2(g+3.)));}}
 return mix(c,uC[3]*.45,smoothstep(-.12,-.75,p.y-uG));}
void main(){vec2 p=(vW.xy-uS.xy)/uS.z;vec3 tex=texture2D(tC,vW.xy*.19).rgb,n=texture2D(tN,vW.xy*.19).xyz*2.-1.;tex=pow(tex,vec3(.62))*vec3(1.22,1.12,.98);
 vec3 L=uFlame-vW;float d=length(L);L/=d;float df=max(dot(normalize(vec3(n.xy*1.5,n.z)),L),0.);float pool=exp(-dot(p,p)*.17)*.8+.16;vec3 warm=uWarm*uPow*pool*df*1.5;
 vec2 u=p*uS.z/uS.z/uS.w*.5+.5;float lod=mix(3.1,.7,uFocus);float s=0.;if(all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))){vec2 e=vec2(exp2(lod)*.8/1024.,0.);s=.2*(textureLod(tS,u,lod).r+textureLod(tS,u+e,lod).r+textureLod(tS,u-e,lod).r+textureLod(tS,u+e.yx,lod).r+textureLod(tS,u-e.yx,lod).r);s=mix(s,textureLod(tS,u,5.).r,.2);}
 float a=0.,g=0.;float t=uTime;if(uN>0){for(int i=0;i<6;i++){if(i>=uN)break;a=max(a,actor(i,p,t*step(.001,uLive),.6));if(uRod>0.)a=max(a,smoothstep(.011,.006,abs(p.x-uAc[i].x))*step(p.y,uAc[i].y)*uRod*.8);}if(uGhost>.001)g=actor(0,p,0.,4.2)-actor(0,p,0.,1.2)*.75;}
 float sh=mix(s,a,uMix)*uShade;vec3 room=vec3(.030,.040,.075)*(.6+.4*n.y);vec3 c=tex*(room+warm*(1.-sh*.93));
 c+=uWarm*uGhost*max(g,0.)*.9;
 if(uLive>.001){float r=length(p*vec2(1.,.9))+.22*vn(p*3.+4.)+.10*vn(p*9.);float R=uLive*3.6,k=smoothstep(R,R-.35,r);vec3 th=theatre(p,t);th=mix(th,uC[3]*.10,min(a*1.02,1.));float lum=.6+.4*exp(-dot(p,p)*.3);th*=th*.55+.5;th*=lum*(.82+.18*uPow)*(.72+tex*.5)*(.86+.22*df);c=mix(c,th,k);c+=uWarm*1.6*exp(-pow((r-R+.15)*7.,2.))*step(uLive,.995);}
 vec2 vg=p*vec2(.42,.30);c*=1.-.55*smoothstep(.35,1.25,length(vg));gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
}
export function setScene(u, id) { const s = SCENES[id] || SCENES.wood; u.uK.value = s.k; s.c.forEach((h, i) => u.uC.value[i].set(h)); }
/** Table top, lit by the candle, with soft shadows under whatever floats above it. */
export function tableMaterial() {
  return new THREE.ShaderMaterial({ uniforms: { tC: { value: null }, tN: { value: null }, uFlame: { value: new THREE.Vector3() }, uWarm: { value: col('#ffb469') }, uPow: { value: 1 }, uBlob: { value: new THREE.Vector4(0, 0, 1, 1) }, uDim: { value: 0 } }, vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 vW;uniform sampler2D tC,tN;uniform vec3 uFlame,uWarm;uniform float uPow,uDim;uniform vec4 uBlob;
void main(){vec2 u=vW.xz*.21+.13;vec3 t=texture2D(tC,u).rgb;t=pow(t,vec3(1.1))*2.;t=mix(t,vec3(dot(t,vec3(.3,.59,.11))),.38);vec3 m=texture2D(tN,u).xyz*2.-1.,n=normalize(vec3(m.x,m.z*1.3,-m.y)),L=uFlame-vW;float d=length(L);L/=d;vec3 V=normalize(cameraPosition-vW),H=normalize(L+V);float at=3.8/(1.+d*d*.3);
 float b=1.-uBlob.w*.6*exp(-dot(vW.xz-uBlob.xy,vW.xz-uBlob.xy)/(uBlob.z*uBlob.z));vec3 c=t*(vec3(.03,.038,.065)+uWarm*uPow*max(dot(n,L),0.)*at*b)+uWarm*uPow*pow(max(dot(n,H),0.),42.)*at*.35*b;
 c+=t*uWarm*uPow*.05*smoothstep(4.,-3.,vW.z);c*=1.-uDim*.55;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
}
