// Shared shader code: one sky that also colours the haze, one shadow map, one way to light everything.
import * as THREE from 'three';
export const U = { uSun: { value: new THREE.Vector3(0, 0.2, -1) }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uNight: { value: 0 }, uTime: { value: 0 }, uGlare: { value: 1 }, uMap: { value: null }, uMat: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uDark: { value: 0 }, uMe: { value: new THREE.Vector3() } };
export const lin = (c) => new THREE.Color(c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2);
export const BEND = 0.00011;
export const HEAD = /* glsl */`
precision highp float; uniform vec3 uSun,uZen,uHor,uGlow,uShade,uSunC,uEye; uniform float uNight,uTime,uGlare,uDark;
vec3 sky(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uHor,uZen,1.-exp(-y*4.6)); float s=max(dot(d,uSun),0.); c+=uGlow*(pow(s,5.)*.22+pow(s,28.)*.4+pow(s,240.)*.7); return c; }
vec3 glare(vec3 d){ float s=max(dot(d,uSun),0.); return uGlow*uGlare*(pow(s,7.)*.11+pow(s,60.)*.16); }
vec3 done(vec3 c){ c=1.-exp(-c*1.55); c=pow(c,vec3(1./2.2)); return mix(c,c*c*(3.-2.*c),.28); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
`;
export const BENDV = /* glsl */`vec4 bend(vec4 w){ vec4 m=viewMatrix*w; float d=dot(w.xz-cameraPosition.xz,w.xz-cameraPosition.xz); m.xyz-=(viewMatrix*vec4(0,1,0,0)).xyz*d*${BEND}; return projectionMatrix*m; }`;
export const SHADOW = /* glsl */`
uniform highp sampler2DShadow uMap; uniform mat4 uMat;
float sunlit(vec3 p,vec3 n){ vec4 q=uMat*vec4(p+n*.1+uSun*.25,1.); vec3 c=q.xyz*.5+.5; vec2 e=abs(c.xy-.5); if(max(e.x,e.y)>.495||c.z>1.) return 1.; vec2 t=vec2(1./2048.)*1.2; float s=0.; s+=texture(uMap,vec3(c.xy+t*vec2(-.5,-1.),c.z)); s+=texture(uMap,vec3(c.xy+t*vec2(1.,-.5),c.z)); s+=texture(uMap,vec3(c.xy+t*vec2(.5,1.),c.z)); s+=texture(uMap,vec3(c.xy+t*vec2(-1.,.5),c.z)); return mix(s*.25,1.,smoothstep(.44,.495,max(e.x,e.y))); }
`;
const VERT = /* glsl */`
attribute vec4 aCol; varying vec4 vC; varying vec3 vP,vN; varying vec2 vU; ${BENDV}
void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
#ifdef USE_INSTANCING
 p=instanceMatrix*p; mat3 im=mat3(instanceMatrix); n=n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])); n=im*n;
#endif
 p=modelMatrix*p; n=mat3(modelMatrix)*n; vP=p.xyz; vN=normalize(n); vC=aCol;
#ifdef USE_INSTANCING_COLOR
 vC.rgb*=instanceColor;
#endif
 vU=uv; gl_Position=bend(p); }`;
const FRAG = /* glsl */`${HEAD}${SHADOW}
varying vec4 vC; varying vec3 vP,vN; varying vec2 vU; uniform vec3 uTint; uniform float uFill,uLit; uniform vec3 uMe;
void main(){ vec3 v=vP-uEye; float dist=length(v); v/=dist;
#if defined(ROCK)||defined(LEAF)
 { vec3 m=uMe-uEye; float L=length(m); m/=L; float a=dot(vP-uEye,m); if(a<L-1.){ float off=length(vP-uEye-m*a), see=max(smoothstep(2.2,5.,off),smoothstep(L-3.,L-1.,a)); ivec2 q=ivec2(gl_FragCoord.xy)&3; int b=(q.x^q.y)*4+q.y; b=((b&1)<<3)|((b&2)<<1)|((b&4)>>1)|((b&8)>>3); if(see*.86+.14<(float(b)+.5)/16.) discard; } }
#endif
 vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 al=vC.rgb; float wet=0.,near=exp(-dist*.02);
#ifdef GROUND
 wet=vC.a; float rp=vn(vP.xz*vec2(.35,.9)+vn(vP.xz*.21)*3.); float rip=sin((vP.z*1.7+vP.x*.5+rp*5.))*near*(1.-wet)*.12; n=normalize(n+vec3(rip*.4,0.,rip)); al*=.86+.28*vn(vP.xz*.06)+.1*(vn(vP.xz*2.3)-.5)*near;
#endif
#ifdef ROCK
 float str=vn(vec2(vP.y*.9+vn(vP.xz*.3)*2.,floor(vP.x*.05)))*.5+vn(vP.xy*1.7+vP.z)*.5; al*=.72+.5*str;
#endif
 float nl=dot(n,uSun),sh=sunlit(vP,n),lit=sh*smoothstep(-.03,.3,nl)*(1.-uDark);
 float up=.62+.38*n.y; vec3 c=al*uShade*up; c+=al*uSunC*lit*(.55+.75*clamp(nl,0.,1.));
 float rim=pow(1.-max(dot(-v,n),0.),3.),fwd=pow(max(dot(v,uSun),0.),3.);
#ifdef GROUND
 c+=uSunC*al*lit*fwd*rim*.5; vec2 g=mod(vP.xz*vec2(6.,6.5),vec2(389.,397.)); vec2 gi=floor(g); float gs=fract(sin(dot(gi,vec2(12.9898,78.233)))*43758.5453); float gl=step(.985,gs)*pow(.5+.5*sin(gs*900.+uTime*4.+dist*2.+v.x*60.),5.)*smoothstep(.5,.1,length(g-gi-.5)); c+=uSunC*gl*lit*near*(1.-wet)*2.2;
 if(wet>.01){ vec3 r=reflect(v,normalize(vec3(sin(vP.x*1.3+uTime)*.012+sin(vP.z*.7-uTime*1.3)*.016,1.,sin(vP.z*1.9+uTime*.7)*.012))); float fr=.42+.55*pow(1.-max(-v.y,0.),3.); vec3 sk=sky(r)*mix(.42,1.,sh); float sp=pow(max(dot(r,uSun),0.),500.)*sh*(1.-uDark); c=mix(c,sk,fr*wet)+uGlow*sp*2.*wet; }
#else
 c+=uSunC*rim*fwd*max(sh,.15)*(1.-uDark)*(.35+al)*.8;
#endif
#ifdef LEAF
 c+=vec3(.75,.8,.12)*uSunC*al*fwd*sh*(1.-uDark)*1.1;
#endif
#ifdef SAIL
 float e=min(min(vU.x,1.-vU.x)*3.,min(vU.y,1.-vU.y)*8.); vec2 k=abs(fract(vU*vec2(4.,14.))-.5); float cell=smoothstep(.5,.42,max(k.x,k.y)); float on=smoothstep(uFill+.02,uFill-.03,vU.y); vec3 t=uTint; float sh2=.7+.3*sin(vU.x*2.6+.4); c=t*uShade*.7+t*uSunC*.2*uLit*cell*sh2+t*on*cell*(.2+.3*uLit)*sh2+t*smoothstep(.12,.0,e)*.3; c+=t*step(abs(vU.y-uFill),.012)*1.1;
#endif
#ifdef GLOW
 c=al*uTint*2.;
#endif
 float f=1.-exp(-pow(dist/430.,1.7)); vec3 fd=normalize(vec3(v.x,max(v.y,.015),v.z)); c=mix(c,sky(fd),f); c+=glare(v); gl_FragColor=vec4(done(c),1.); }`;
/** A material for anything solid. kind: GROUND, ROCK, LEAF, SAIL, GLOW or nothing. */
export const solid = (kind = '', o = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: kind ? { [kind]: 1 } : {}, uniforms: { ...U, uTint: { value: new THREE.Color(1, 1, 1) }, uFill: { value: 0.5 }, uLit: { value: 1 } }, ...o });
export const depth = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `void main(){ vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
 p=instanceMatrix*p;
#endif
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*p; }`, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
export const skyMat = () => new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, side: THREE.BackSide, uniforms: U, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }', fragmentShader: `${HEAD} varying vec3 vD;
float ridge(float a,float s){ return vn(vec2(a*3.*s,s*7.))*.6+vn(vec2(a*9.*s,s*3.))*.28+vn(vec2(a*31.*s,s))*.1; }
void main(){ vec3 d=normalize(vD),o=d; d.y+=.035; d=normalize(d); vec3 c=sky(d); float a=atan(d.x,-d.z);
 float cl=smoothstep(.45,.85,vn(vec2(a*3.2+uTime*.004,d.y*26.))*.65+vn(vec2(a*9.,d.y*70.))*.35)*smoothstep(.0,.08,d.y)*smoothstep(.62,.2,d.y); float s=max(dot(d,uSun),0.); c=mix(c,uHor*1.15+uGlow*(pow(s,3.)*.5+pow(s,20.)*.8),cl*.5*(1.-uNight*.7));
 vec2 q=vec2(a*90.,d.y*95.); float st=h21(floor(q)),tw=.6+.4*sin(uTime*2.+st*90.); vec2 f=fract(q)-.5; c+=vec3(.9,.95,1.)*step(.955,st)*smoothstep(.24,.0,length(f))*tw*uNight*smoothstep(.02,.3,d.y)*1.6;
 float au=pow(vn(vec2(a*2.6+uTime*.05,1.))*vn(vec2(a*11.-uTime*.11,4.)),1.)*smoothstep(.06,.2,d.y)*smoothstep(.75,.2,d.y); c+=mix(vec3(.05,.7,.45),vec3(.35,.15,.7),smoothstep(.1,.5,d.y))*au*uNight*1.1;
 float disc=smoothstep(.99915,.99935,dot(d,uSun)); c=mix(c,vec3(2.6,1.9,.95)*(.4+uGlow),disc*(1.-uDark));
 for(int i=0;i<2;i++){ float k=float(i),h=.012+(.085-.03*k)*ridge(a+k*2.,1.+k*.7); vec3 m=mix(sky(vec3(d.x,.03,d.z)),uShade*uHor*.8,.32+.22*k); c=mix(c,m,smoothstep(h+.0015,h-.0015,d.y)); }
 c+=glare(o); gl_FragColor=vec4(done(c),1.); }` });
/** Soft round lights that add to the picture: drops of light, sparks, sand. */
export const dots = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, uH: { value: 800 } }, vertexShader: `attribute vec4 aCol; attribute vec2 aS; uniform float uH; varying vec4 vC; varying float vK; ${BENDV} void main(){ vC=aCol; vK=aS.y; gl_Position=bend(vec4(position,1.)); gl_PointSize=min(aS.x*uH/max(gl_Position.w,.5),uH*.3); }`, fragmentShader: 'varying vec4 vC; varying float vK; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float a=mix(pow(1.-r,2.),pow(1.-r,3.)*.9+smoothstep(.32,.2,r),vK); gl_FragColor=vec4(vC.rgb*a*vC.a,a*vC.a*(1.-vK)); }' });
export const glowMat = (o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTint: { value: new THREE.Color(1, 1, 1) }, uTime: U.uTime, uA: { value: 1 } }, vertexShader: `varying vec2 vU; ${BENDV} void main(){ vU=uv; gl_Position=bend(modelMatrix*vec4(position,1.)); }`, fragmentShader: 'uniform vec3 uTint; uniform float uTime,uA; varying vec2 vU; void main(){ float e=pow(abs(vU.x-.5)*2.,5.),b=pow(1.-vU.y,2.2); float w=.75+.25*sin(vU.y*26.-uTime*4.+sin(vU.x*9.)); gl_FragColor=vec4(uTint*uA*(b*.5*w+e*.55*(1.-vU.y)+pow(1.-vU.y,18.)*.6),1.); }', ...o });
