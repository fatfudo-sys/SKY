// 鏡湖：平面反射 + 細浪 + 可互動漣漪（每一步都推開一圈）
import * as GX from '../gl/index.js';
import { Reflector } from '../gl/index.js';
import { HORIZON } from './sky.js';
export const N_RIPPLE = 14;
export function makeWater(time, quality = 1) {
  const rip = Array.from({ length: N_RIPPLE }, () => new GX.Vector4(0, 0, -100, 0)); // x,z,起始時間,強度
  const shader = { name: 'water', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uR: { value: rip }, uHor: { value: HORIZON } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vP; varying vec3 vW; void main(){ vP=textureMatrix*vec4(position,1.); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform vec4 uR[${N_RIPPLE}]; uniform vec3 uHor; varying vec4 vP; varying vec3 vW;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float H(vec2 p){ return n(p*1.3+uTime*vec2(.12,.07))*.6+n(p*3.1-uTime*vec2(.10,.16))*.3+n(p*vec2(6.5,9.)+uTime*.25)*.1; }
    void main(){ vec3 V=cameraPosition-vW; float dist=length(V); V/=dist; vec2 p=vW.xz; float e=.05, k=H(p); vec2 g=vec2(H(p+vec2(e,0.))-k,H(p+vec2(0.,e))-k)/e*.045; float line=0.;
      for(int i=0;i<${N_RIPPLE};i++){ vec4 r=uR[i]; float t=uTime-r.z; if(t<0.||t>4.) continue; vec2 q=p-r.xy; float d=length(q)+1e-4, f=.15+t*.85, w=.07+t*.10; float x=(d-f)/w, x2=(d-f*.62)/(w*.8); float a=r.w*exp(-t*1.15)*smoothstep(0.,.08,t); float s=-x*exp(-x*x)*2.+-x2*exp(-x2*x2); g+=q/d*s*a*.16; line+=exp(-x*x*9.)*a+exp(-x2*x2*12.)*a*.6; }
      vec2 uv=vP.xy/vP.w; g*=smoothstep(60.,4.,dist)*.9+.1; vec2 ru=uv+g*vec2(.55,.9)*min(1.,2.2/(1.+dist*.12))*mix(1.,.45,smoothstep(5.,14.,dist)); float sp=mix(.0010,.0055,smoothstep(3.,14.,dist)); vec3 refl=(texture2D(tDiffuse,ru).rgb*2.+texture2D(tDiffuse,ru+vec2(0.,sp)).rgb*1.5+texture2D(tDiffuse,ru-vec2(0.,sp)).rgb*1.5+texture2D(tDiffuse,ru+vec2(sp*.5,sp*2.)).rgb+texture2D(tDiffuse,ru-vec2(sp*.5,sp*2.)).rgb)/7.;
      vec3 N=normalize(vec3(-g.x,1.,-g.y)); float fr=.30+.70*pow(1.-clamp(dot(N,V),0.,1.),2.6); vec3 deep=mix(vec3(.012,.060,.090),vec3(.030,.165,.190),smoothstep(-.02,.05,g.y+g.x)); vec3 c=mix(deep,refl,fr*.93);
      float gl=smoothstep(.735,.80,n(p*vec2(3.,11.)+uTime*vec2(.2,.5))*.6+n(p*vec2(7.,19.)-uTime*.4)*.4); c+=vec3(.75,.80,.68)*gl*.30*smoothstep(.12,.0,abs(p.x-cameraPosition.x)/(dist+2.))*smoothstep(2.,9.,dist)*step(p.y,cameraPosition.z);
      c+=vec3(.40,.80,.78)*min(line,1.2)*.26; c=mix(c,uHor*vec3(.82,.98,1.02),smoothstep(22.,110.,dist)*.72); gl_FragColor=vec4(c,1.);
      #use <color_out>
    }` };
  const s = quality > 0.6 ? 1024 : 512; const w = new Reflector(new GX.CircleGeometry(240, 64), { textureWidth: s, textureHeight: s, clipBias: 0.002, shader, multisample: quality > 0.6 ? 4 : 0 }); w.rotation.x = -Math.PI / 2; w.material.uniforms.uTime = time; w.material.uniforms.uR.value = rip; w.name = 'water'; let i = 0;
  w.ripple = (x, z, a = 1) => { rip[i].set(x, z, time.value, a); i = (i + 1) % N_RIPPLE; }; return w;
}
