// Every surface shares one light: a low sun, a near and bright moon, and a night that is never quite black.
export const LIGHT = /* glsl */ `
uniform vec3 uSun,uMoon,uSunC,uAir;uniform float uPull,uEcl,uTime;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float day(vec3 p){return smoothstep(-.42,.5,dot(normalize(p),uSun))*(1.-.86*uEcl);}
vec3 lit(vec3 alb,vec3 n,vec3 p){float d=day(p);vec3 g=normalize(p);float s=max(0.,dot(n,uSun)*.8+.2)*d;vec3 m=uMoon-p;float ml=length(m);float md=max(0.,dot(n,m/ml)*.75+.25)/(.75+ml*ml*3.2);
vec3 amb=mix(vec3(.13,.17,.4),mix(vec3(.3,.37,.55),uAir,.2),d)*(.62+.38*dot(n,g));return alb*(amb+uSunC*s*1.18+vec3(.72,.82,1.)*md*(.3+.62*min(uPull,1.4))+uEcl*vec3(.22,.1,.34));}
vec3 tone(vec3 c){c=max(c,0.);c=c*(2.51*c*.62+.03)/(c*.62*(2.43*c*.62+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 rim(vec3 c,vec3 p,vec3 cam){vec3 v=normalize(cam-p),g=normalize(p);float f=pow(1.-max(0.,dot(v,g)),3.2);return mix(c,uAir*(.12+.75*day(p))+uEcl*vec3(.3,.12,.5),f*.62);}
`;
export const landV = /* glsl */ `attribute float aB;attribute vec3 aN;attribute vec4 aW;varying vec3 vP,vN;varying float vB,vH;void main(){vP=position*(1.+aB);vN=aN;vB=aB;vH=aW.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const landF = LIGHT + /* glsl */ `
varying vec3 vP,vN;varying float vB,vH;uniform vec3 cSand,cLow,cHigh,cRock,cTop,cShal;uniform vec4 uFire[4];
void main(){vec3 g=normalize(vP);float a=noise(g*38.),b=noise(g*95.),c=noise(g*14.);vec3 n=normalize(vN+(vec3(noise(g*70.),noise(g*70.+9.),noise(g*70.+21.))-.5)*.34);
float up=dot(n,g),h=vB+(a-.5)*.016+(b-.5)*.006;vec3 col=mix(cSand,cLow,smoothstep(.012,.02,h));col=mix(col,cHigh,smoothstep(.034,.062,h+(c-.5)*.03));col=mix(col,cRock,smoothstep(.93,.8,up)*smoothstep(.012,.04,h));col=mix(col,cTop,smoothstep(.1,.114,h));col*=.86+.28*b;
vec3 under=mix(cSand*.92,cShal*.55,smoothstep(-.01,-.075,vB));under*=.8+.35*a;col=mix(under,col,smoothstep(-.004,.004,vB));
float wet=max(smoothstep(.0,.003,vH),smoothstep(.006,-.004,vB));col*=mix(1.,.72,wet);
float q=0.;for(int i=0;i<4;i++){float d=distance(g,uFire[i].xyz);q+=uFire[i].w*smoothstep(.085,.02,d+(a-.5)*.03);}col=mix(col,vec3(.05,.03,.03),min(q,1.)*.85);
vec3 o=lit(col*col,n,vP);float ca=pow(1.-abs(noise(vP*34.+vec3(0,uTime*.5,0))-noise(vP*34.+vec3(7.,-uTime*.4,3.)))*1.,9.);o+=ca*wet*smoothstep(-.09,-.01,vB)*vec3(.3,.5,.45)*.42*(day(vP)+.35);
for(int i=0;i<4;i++){float d=distance(g,uFire[i].xyz);o+=vec3(1.,.32,.06)*uFire[i].w*exp(-d*d*130.)*(.8+.3*sin(uTime*13.+float(i)));}
gl_FragColor=vec4(tone(rim(o,vP,cameraPosition)),1.);}`;
export const seaV = /* glsl */ `attribute vec4 aW;attribute vec3 aG;varying vec3 vP,vN;varying vec3 vW;void main(){vP=position*(1.+aW.x);vN=normalize(position-aG);vW=aW.yzw;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const seaF = LIGHT + /* glsl */ `
varying vec3 vP,vN,vW;uniform vec3 cDeep,cMid,cShal,uSpot;uniform float uReady,uRing,uNight;
void main(){float dep=vW.x,foam=vW.y;vec3 g=normalize(vP),V=normalize(cameraPosition-vP);float t=uTime;
vec3 q=g*30.;float n1=noise(q+vec3(t*.5,0,-t*.3)),n2=noise(q*2.3+vec3(-t*.7,t*.5,0)),n3=noise(q*2.3+vec3(9.,-t*.6,t*.5)),n4=noise(q*5.1+vec3(t*.9,0,t));
vec3 n=normalize(vN+(vec3(n1,n2,n3)-.5)*.17+(n4-.5)*.05);
float dl=smoothstep(.0,.055,dep),dd=smoothstep(.04,.16,dep);vec3 col=mix(cShal,cMid,dl);col=mix(col,cDeep,dd);
float swell=clamp((length(vP)-1.)*9.,-.4,1.);col=mix(col,cShal*1.05,max(0.,swell)*.5);col*=1.+min(0.,swell)*.5;
vec3 o=lit(col*col*1.15,n,vP);float d=day(vP);
float F=pow(1.-max(0.,dot(n,V)),4.);o+=mix(vec3(.05,.07,.2),uAir*.5,d)*F*.8;
vec3 ns=normalize(vN+(vec3(n1,n2,n3)-.5)*.075);vec3 H=normalize(uSun+V);o+=uSunC*(pow(max(0.,dot(ns,H)),260.)*.75+pow(max(0.,dot(ns,H)),40.)*.1)*d;vec3 M=normalize(uMoon-vP);H=normalize(M+V);float ml=distance(uMoon,vP);o+=vec3(.85,.93,1.)*pow(max(0.,dot(ns,H)),220.)*(.3+.3*uPull)/(1.+ml*ml*1.6);
float a=acos(clamp(dot(g,uSpot),-1.,1.));o+=cShal*cShal*exp(-a*a*34.)*uPull*.1;
vec3 wq=g*24.+vec3(n2,n3,n1)*1.7;float w1=noise(g*17.+vec3(t*.25,0,t*.2)),lace=smoothstep(.15,.0,abs(noise(wq+vec3(t*.3,0,0))-.5))*smoothstep(.3,.7,w1);float edge=smoothstep(.0125,.001,dep+(n1-.5)*.007);float band=smoothstep(.55,1.,sin(dep*330.+t*1.7+n1*5.))*smoothstep(.024,.006,dep);
float fm=clamp(edge*.85+band*.4+foam*lace*.6,0.,1.);o=mix(o,lit(vec3(.86,.94,.96),n,vP)*1.05,fm);
float ring=smoothstep(.13,.0,abs(a-.86))*uRing*uPull;o=mix(o,o*.42,ring*.6);o+=vec3(.5,.8,1.)*smoothstep(.012,.0,abs(a-.86)+(n1-.5)*.01)*uRing*.55*uPull*step(.35,fract(atan(dot(g,vec3(.3,.8,.5)),dot(g,vec3(.8,-.3,.1)))*7.));
float s=acos(clamp(dot(g,uSun),-1.,1.));float pul=.5+.5*sin(t*4.);o+=vec3(1.,.74,.26)*uReady*(smoothstep(.016,.0,abs(s-.17))*1.1+exp(-s*s*70.)*.5+smoothstep(.013,.0,abs(s-.17*(1.-fract(t*.6))))*.6)*(.7+.3*pul);
float al=mix(.42,.97,smoothstep(.002,.075,dep));al=max(al,fm);al=max(al,F*.8);al*=smoothstep(.0002,.0022,dep);
gl_FragColor=vec4(tone(rim(o,vP,cameraPosition)),al);}`;
/** Solid things: vertex colour, with glow in its alpha. */
export const toyV = /* glsl */ `attribute vec4 aC;varying vec3 vP,vN;varying vec4 vC;uniform vec3 uTint;uniform float uGrey;
#ifdef USE_INSTANCING
attribute vec4 aI;
#endif
void main(){vC=aC;if(aC.r<-.5)vC.rgb=uTint;mat4 m=modelMatrix;vec3 q=position;
#ifdef USE_INSTANCING
m=modelMatrix*instanceMatrix;if(aC.r>=-.5&&aC.a<.01)vC.rgb=mix(aC.rgb,aI.rgb,step(aC.r+aC.g+aC.b,.001));vC.a*=aI.a;
#endif
vC.rgb=mix(vC.rgb,vec3(.42,.42,.47),uGrey);vC.a*=1.-uGrey;vec4 w=m*vec4(q,1.);vP=w.xyz;vN=normalize(mat3(m)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
export const toyF = LIGHT + /* glsl */ `varying vec3 vP,vN;varying vec4 vC;uniform float uHot;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=vC.rgb*vC.rgb;vec3 o=lit(c,n,vP)*1.12;o+=c*vC.a*(1.5+1.5*(1.-day(vP)));o+=uHot*vec3(1.,.15,.1)*.6;gl_FragColor=vec4(tone(o),1.);}`;
export const airF = /* glsl */ `varying vec3 vN,vP;uniform vec3 uAir,uSun;uniform float uEcl;void main(){vec3 v=normalize(cameraPosition-vP);float f=abs(dot(normalize(vN),v));float d=smoothstep(-.7,.6,dot(normalize(vP),uSun));float k=pow(smoothstep(.0,.62,f),2.6);gl_FragColor=vec4((uAir*(.16+.8*d)*(1.-.6*uEcl)+uEcl*vec3(.5,.2,.8)*.6)*k*.85,1.);}`;
export const airV = `varying vec3 vN,vP;void main(){vN=normal;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const skyV = `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`;
export const skyF = LIGHT + /* glsl */ `varying vec3 vD;uniform vec3 cSky,cSky2;
float star(vec3 d,float s,float k){vec3 p=d*s,i=floor(p),f=fract(p)-.5;float h=hash(i);vec3 o=(vec3(hash(i+3.),hash(i+7.),hash(i+11.))-.5)*.6;float r=length(f-o);return step(k,h)*smoothstep(.09,.0,r)*(.62+.38*sin(uTime*(1.+h*3.)+h*60.))*fract(h*77.);}
void main(){vec3 d=normalize(vD);float n=noise(d*2.2)*.6+noise(d*5.)*.3+noise(d*11.)*.1;vec3 c=mix(cSky*cSky*.55,cSky2*cSky2*.8,smoothstep(.35,.78,n));c+=vec3(.9,.95,1.)*(star(d,42.,.86)*1.4+star(d,85.,.82)*.7);
float s=max(0.,dot(d,uSun));vec3 su=uSunC*(pow(s,900.)*8.+pow(s,60.)*.35+pow(s,8.)*.12)*(1.-uEcl)+uEcl*(vec3(1.,.85,1.)*pow(s,300.)*2.*step(s,.9993)+vec3(.5,.2,.8)*pow(s,6.)*.22);gl_FragColor=vec4(tone(c+su),1.);}`;
export const moonV = `varying vec3 vN,vO;void main(){vO=position;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const moonF = LIGHT + /* glsl */ `varying vec3 vN,vO;uniform vec3 uFace;float cr(vec3 p,float s){vec3 i=floor(p*s),f=fract(p*s)-.5;float h=hash(i);float r=length(f)/(.18+.27*h);return h>.45?smoothstep(1.,.75,r)*.5-smoothstep(.2,.0,abs(r-1.))*.4:0.;}
void main(){vec3 o=normalize(vO),n=normalize(vN);float k=noise(o*2.6)*.55+noise(o*6.)*.3+noise(o*16.)*.15;float c=cr(o,3.)+cr(o+3.,5.5)*.7;vec3 a=mix(vec3(.86,.78,.6),vec3(.42,.42,.52),smoothstep(.4,.66,k));a*=1.-c*.36;float l=.62+.5*max(0.,dot(n,uFace));vec3 e=mix(a*l*.95,vec3(.05,.02,.1)+vec3(1.,.8,1.)*pow(1.-max(0.,dot(n,uFace)),3.)*1.4,uEcl);gl_FragColor=vec4(tone(e*(1.+.12*uPull)),1.);}`;
/** Soft round glows that always face you. */
export const glowV = `uniform float uSize;varying vec2 vU;void main(){vU=uv*2.-1.;vec4 p=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*uSize;gl_Position=projectionMatrix*p;}`;
export const glowF = `varying vec2 vU;uniform vec3 uCol;uniform float uAmt;void main(){float r=length(vU);float a=exp(-r*r*7.)*.5+exp(-r*3.2)*.55;gl_FragColor=vec4(uCol*a*uAmt*smoothstep(1.,.5,r),1.);}`;
/** The timer ring around a boat, or the water ring around a village. */
export const ringF = `varying vec2 vU;uniform vec3 uCol;uniform float uAmt,uFill;void main(){float r=length(vU);float w=fwidth(r)*1.2;float a=atan(vU.x,vU.y)/6.2831853;a=a<0.?a+1.:a;float b=smoothstep(.72-w,.72,r)*smoothstep(.94+w,.94,r);float on=step(a,uFill);gl_FragColor=vec4(mix(vec3(.03,.05,.14),uCol,on),b*uAmt*mix(.5,1.,on));}`;
/** A ripple ring that lies on the water by a harbour. */
export const padF = `varying vec2 vU;uniform vec3 uCol;uniform float uAmt,uTime;void main(){float r=length(vU);float a=smoothstep(.08,.0,abs(r-.86))*.9+smoothstep(.1,.0,abs(r-.86*fract(uTime*.35)))*.7*(1.-fract(uTime*.35))+smoothstep(1.,.0,r)*.28;gl_FragColor=vec4(uCol,min(1.,a*uAmt*1.25)*step(r,1.));}`;
export const padV = `varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const beamF = `varying vec2 vU;varying float vF;uniform float uAmt,uTime;void main(){gl_FragColor=vec4(vec3(.62,.8,1.)*uAmt*pow(vF,1.5)*mix(.1,.42,vU.y)*(.85+.15*sin(vU.y*24.+uTime*5.)),1.);}`;
export const beamV = `varying vec2 vU;varying float vF;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);vF=abs(dot(n,normalize(cameraPosition-w.xyz)));gl_Position=projectionMatrix*viewMatrix*w;}`;
export const dotV = `attribute vec4 aC;attribute float aS;varying vec4 vC;uniform float uPx;void main(){vC=aC;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=aS*uPx/-p.z;}`;
export const dotF = `varying vec4 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.15,r)*vC.a;gl_FragColor=vec4(vC.rgb*a,a*step(0.,vC.r-.0)*.0+a*.35);}`;
