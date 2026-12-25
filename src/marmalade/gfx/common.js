import * as THREE from 'three';
import { U as W, ATMO } from '../../wingbeat/world/shaders.js';
const V4 = (n) => Array.from({ length: n }, () => new THREE.Vector4(0, -99, 0, 0));
export const LAMPS = 6;
/** Sky, sun and time come from the engine shared with Wingbeat; the rest is for a world seen from cat height. */
export const U = Object.assign(W, { uL: { value: V4(LAMPS) }, uLc: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3(1, 0.62, 0.28)) }, uWind: { value: new THREE.Vector2(1, 0.3) }, uCat: { value: new THREE.Vector4(0, -99, 0, 0) }, uSh2: { value: null }, uMs: { value: new THREE.Matrix4() }, uMf: { value: new THREE.Matrix4() }, uFogD: { value: 0.0033 }, uO: { value: 0 }, uMC: { value: null }, uMN: { value: null }, uPC: { value: null }, uWarm: { value: 0 } });
export const LIT = ATMO + /* glsl */ `
uniform vec4 uL[${LAMPS}];uniform vec3 uLc[${LAMPS}];uniform vec4 uCat;uniform mat4 uMs,uMf;uniform float uFogD;uniform sampler2DShadow uSh2;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
/** Soft sun shadow: crisp near the cat, wide for the town. */
float sunSh(vec3 p,vec3 n){
  vec3 q=(uMs*vec4(p+n*.022,1.)).xyz;vec2 e=abs(q.xy-.5);float m=max(e.x,e.y),k=smoothstep(.42,.48,m),s=1.;
  if(k>0.){vec3 w=(uMf*vec4(p+n*.16,1.)).xyz;vec2 g=abs(w.xy-.5);float o=max(g.x,g.y);if(o<.495)s=mix(sh4(uSh2,w-vec3(0.,0.,.0006),.0006),1.,smoothstep(.44,.49,o));}
  if(k<1.){float a=ign(gl_FragCoord.xy)*6.283,t=0.;vec2 r=vec2(cos(a),sin(a))*.00062;q.z-=.00026;for(int i=0;i<4;i++){t+=textureLod(uSh0,q+vec3(r*(.45+float(i)*.32),0.),0.);r=vec2(-r.y,r.x);}for(int i=0;i<4;i++){t+=textureLod(uSh0,q+vec3(r*1.9*(.45+float(i)*.32),0.),0.);r=vec2(-r.y,r.x);}s=mix(t*.125,s,k);}
  return s;}
vec3 lamps(vec3 p,vec3 n,float wrap){vec3 c=vec3(0.);for(int i=0;i<${LAMPS};i++){vec3 d=uL[i].xyz-p;float r=uL[i].w,l2=dot(d,d);if(l2<r*r){float l=sqrt(l2),f=1.-l2/(r*r);c+=uLc[i]*f*f*max((dot(n,d)/l+wrap)/(1.+wrap),0.)/(1.+l2*.32);}}return c;}
vec3 amb2(vec3 n){vec3 s=skyBase(normalize(n+vec3(0.,1.7,0.)));return mix(uAmb,s,.4)*(.72+.28*n.y)+(uSunCol*.13*max(uSun.y+.2,0.)+uAmb*.12)*(1.-n.y)*.62+uSunCol*.02;}
vec3 fog2(vec3 c,vec3 wp){vec3 v=wp-cameraPosition;float d=length(v);v/=d;float f=1.-exp(-pow(d*uFogD*uFog,1.35));vec3 dir=normalize(vec3(v.x,clamp(v.y,0.,.35)+.04,v.z));vec3 k=skyBase(dir);float l=dot(k,vec3(.3,.5,.2)),cap=dot(uAmb,vec3(.3,.5,.2))*2.1;k*=.82*cap/(cap+max(l-cap*.45,0.));return mix(c,k,f*.92);}
`;
export const mat = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: 'precision highp float;\n' + o.vertexShader, fragmentShader: LIT + o.fragmentShader });
