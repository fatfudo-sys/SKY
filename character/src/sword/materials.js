// 仙劍材質：劍身（鍛鋼＋五行紋）、金屬配件、靈晶、纏柄、流光。全部共用一組 uniform，換屬性只改數值、不重編。
import * as GX from '../gl/index.js';
import { G } from '../core/toon.js';
import { NOISE, PATTERN } from './elements.js';
const C = (h) => new GX.Color(h);
export const swordUniforms = () => ({ uC1: { value: C('#fff') }, uC2: { value: C('#fff') }, uD1: { value: C('#888') }, uD2: { value: C('#888') }, uK1: { value: 0 }, uK2: { value: 0 }, uDual: { value: 0 }, uClash: { value: 0 }, uTier: { value: 0 }, uPow: { value: 1 }, uWhite: { value: 0 }, uRev: { value: 99 }, uLen: { value: 1 }, uSurf: { value: 0 },
  uTime: G.uTime, uMode: G.uMode, uLightDir: G.uLightDir, uSun: G.uSun });
/** 雙屬性分界：傳回屬二的比重；相生以正弦交纏，相剋以鋸齒對峙並迸電光（.y） */
export const SPLIT = /* glsl */`
uniform vec3 uC1,uC2,uD1,uD2; uniform float uK1,uK2,uDual,uClash,uTier,uPow,uWhite,uRev,uLen,uTime,uMode; uniform vec3 uLightDir,uSun;
vec2 split(float u, float y){ if(uDual<.5) return vec2(0.); float a=.62*sin(y*13.-uTime*.9), z=(ns(vec2(y*34.,floor(uTime*9.)))-.5)*1.1+(ns(vec2(y*9.,uTime*.6))-.5)*.8; float b=mix(a,z,uClash); float w=smoothstep(-mix(.30,.05,uClash),mix(.30,.05,uClash),u-b); float s=uClash*exp(-pow((u-b)*9.,2.))*(.45+.55*step(.35,ns(vec2(y*22.,floor(uTime*14.))))); return vec2(w,s); }
vec3 hot(vec3 E){ return mix(vec3(1.),vec3(1.,.70,.20),smoothstep(.12,.03,E.b)); }`;
const V = /* glsl */`attribute vec3 color; attribute vec2 aB; varying vec3 vN,vW,vC,vL; varying vec2 vUv,vB;
#use <bone_decl>
void main(){ vUv=uv; vB=aB; vC=color; vL=position; vec3 nLocal=normal, pLocal=position;
  #use <bone_matrix>
  #use <normal_bone>
  #use <pos_bone>
  vec4 w=modelMatrix*vec4(pLocal,1.); vW=w.xyz; vN=mat3(modelMatrix)*nLocal; gl_Position=projectionMatrix*viewMatrix*w; }`;
const HEAD = `varying vec3 vN,vW,vC,vL; varying vec2 vUv,vB; uniform vec3 uBase,uDark; ${NOISE}${SPLIT}
#ifdef HOST_SHADOW
#define CAST mix(vec3(.62,.64,.74),vec3(1.),smoothstep(.25,.75,hostShadow(vW,normalize(vN))))
#else
#define CAST 1. // 展示場景的兵器不吃影；放進宿主場景才接它的陰影，發光的紋路與靈晶不受影響
#endif
`;
const END = /* glsl */`
  c=mix(c, mix(uC1,uC2,uDual*step(0.,vL.x))*1.5+.9, uWhite);
  if(uMode>.5){ vec3 q=normalize((viewMatrix*vec4(N,0.)).xyz); float k=.5+.5*dot(q,normalize(vec3(-.35,.55,.75))); c=vec3(mix(.10,.62,k*k)); }
  gl_FragColor=vec4(c,al);
  #use <color_out>
}`;
const BLADE = /* glsl */`${HEAD}${PATTERN}
uniform float uRough,uSurf;
void main(){ float al=1.; vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.), Vv=normalize(cameraPosition-vW), H=normalize(uLightDir+Vv); float u=vUv.x, y=vUv.y;
  if(uRev<90.){ float r=y+ns(vec2(u*5.,y*40.))*.05; if(r>uRev) discard; }
  vec3 n=(viewMatrix*vec4(N,0.)).xyz; float steel=fb(vec2(u*5.+fb(vec2(u*3.,y*14.))*5.,y*30.)); // 鍛打紋
  float h=n.y*.55+n.x*-.75+n.z*.10+(steel-.5)*(.16+uRough*.5)+sin(y*7.+n.x*4.)*.10;
  float a=smoothstep(-.42,-.30,h), b=smoothstep(.02,.16,h), d=smoothstep(.42,.54,h); vec3 c=mix(mix(uDark,uBase*.72,a),uBase,b); c=mix(c,min(uBase*1.18+.16,vec3(1.08)),d*(1.-uRough*.7));
  if(uSurf>.5&&uSurf<1.5){ float g=fb(vec2(u*4.+fb(vec2(u*2.,y*3.))*4.,y*5.)); c=mix(uDark,uBase,smoothstep(-.35,.45,h))*(.80+.40*smoothstep(.30,.75,g))*(.86+.14*sin(g*46.)); } // 木紋
  if(uSurf>1.5&&uSurf<2.5){ float g=fb(vec2(u*4.+3.,y*15.)); c=mix(c,vec3(.17,.40,.34)*(.7+.6*steel),smoothstep(.52,.72,g)*max(0.,.75-.14*uTier)); } // 青銅銅綠
  c*=mix(1.,.62+.5*steel,uRough); c=mix(c,vec3(.23,.16,.12),uRough*smoothstep(.62,.80,fb(vec2(u*3.+9.,y*22.)))*.55); // 凡鐵的鏽跡
  float edge=smoothstep(.80,.90,abs(u)); c=mix(c,min(uBase*1.15+.22,vec3(1.1)),edge*(1.-uRough*.55)*(1.-.12*uTier)); c+=smoothstep(.55,.75,pow(max(dot(N,H),0.),30.))*.5*uSun; c*=CAST;
  vec2 sp=split(u,y); vec3 E=mix(uC1,uC2,sp.x), D=mix(uD1,uD2,sp.x); float t=uTime;
  float w=max(vB.x,.008); w=max(w,.022); vec2 p=vec2(u*w,y); float m=pat(uK1,p,u,w,t)*(1.-sp.x); if(uDual>.5) m+=pat(uK2,p,u,w,t)*sp.x;
  float T=uTier, gain=(T<.5?.42:T<1.5?.85:T<2.5?1.25:T<3.5?1.35:1.45)*uPow; float cover=T<.5?smoothstep(.62,.30,y/uLen):1.; // 凡階只有劍根有淡紋，往上漸次刻滿
  float wave=exp(-pow((fract(y/uLen*.8-t*.22)-.5)*9.,2.)); m*=cover; float br=.80+.20*sin(t*1.7+y*5.);
  float ch=smoothstep(.80,.70,abs(u))*step(.5,T); c=mix(c,(D*.50+uDark*.35)*(.45+.75*dot(c,vec3(.33))),ch*(.70+.055*T)); // 紋槽：深色嵌底，讓紋路浮出
  c+=E*m*gain*(br+wave*.9*step(.5,T))+hot(E)*pow(min(m,1.),3.)*gain*.24*(T>1.5?1.:.4);
  c+=E*edge*(T<1.5?0.:.08*(T-1.))*(.6+wave); c+=(vec3(.85,.9,1.)*1.4+E)*sp.y*(.05+.24*T);
  float fr=pow(max(0.,1.-abs(dot(N,Vv))),3.); c+=E*fr*.10*T; if(T>3.5) c+=(.5+.5*cos(6.283*(vec3(0.,.33,.67)+dot(N,Vv)*1.3+y*.9)))*.05; // 天階虹彩
  if(uRev<90.) c+=(E*2.5+1.)*smoothstep(uRev-.09,uRev,y);
${END}`;
const FIT = /* glsl */`${HEAD}
void main(){ float al=1.; vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.), Vv=normalize(cameraPosition-vW), H=normalize(uLightDir+Vv); vec3 n=(viewMatrix*vec4(N,0.)).xyz; float side=uDual*smoothstep(-.012,.012,vL.x); vec3 E=mix(uC1,uC2,side), D=mix(uD1,uD2,side); vec3 c; float T=uTier, ndv=abs(dot(N,Vv));
#if KIND==0
  float h=n.y*.62+n.x*-.30+n.z*.14; float a=smoothstep(-.42,-.30,h),b=smoothstep(.08,.18,h),d=smoothstep(.50,.58,h); c=mix(mix(uDark,uBase*vec3(.76,.68,.62),a),uBase,b); c=mix(c,min(uBase*1.22+vec3(.20,.18,.12),vec3(1.12)),d*.85); c+=smoothstep(.62,.70,pow(max(dot(N,H),0.),40.))*vec3(1.,.95,.8)*.6; c*=CAST; c+=E*smoothstep(.55,.85,1.-ndv)*.10*T; c*=vC;
#elif KIND==1
  float f=pow(max(0.,1.-ndv),2.); c=mix(D*.9,E*1.05,smoothstep(.1,.9,ndv*.7+.3*fb(vL.xy*60.+uTime*.2))); c+=E*f*.5+smoothstep(.55,.66,pow(max(dot(N,H),0.),50.)); c*=(.55+.22*T)*(.9+.1*sin(uTime*2.2)); if(T<.5) c=mix(vec3(dot(c,vec3(.33))),c,.6);
#elif KIND==2
  float a1=vUv.x*3.+vL.y*34., a2=-vUv.x*3.+vL.y*34.; float s1=abs(fract(a1)-.5), s2=abs(fract(a2)-.5); float k=max(smoothstep(.20,.27,s1),smoothstep(.20,.27,s2)); float rib=.86+.14*sin((s1>.235?a1:a2)*44.); float gp=smoothstep(.03,.0,abs(min(s1,s2)-.235))*.35; float hl=smoothstep(.40,.52,dot(N,uLightDir)*.5+.5); c=mix(uDark*.7,uBase*rib,k)*(1.-gp)*mix(.62,1.,hl)*CAST;
#elif KIND==5
  float th=.80+.20*sin(vUv.x*75.); float hl=smoothstep(.36,.52,dot(N,uLightDir)*.5+.5); c=mix(uBase,uDark,smoothstep(.35,1.,vUv.y)*.7)*th*mix(.60,1.,hl)*CAST; c=mix(c,E*.9,.12*T*smoothstep(.5,1.,vUv.y)); 
#elif KIND==3
  float f=pow(max(0.,1.-ndv),1.6); float fl=fb(vec2(vL.x*30.,vL.y*9.-uTime*.8)); c=E*(.35+f*1.3+fl*.7)+pow(max(dot(N,H),0.),30.)*.9; al=clamp(.26+f*.7+fl*.22,0.,1.)*uPow;
#else
  float fl=ns(vec2(vL.y*22.-uTime*2.,vL.x*9.)); c=mix(E,vec3(1.),.15+.25*fl)*(.95+.10*T)*(.75+.4*fl)*uPow;
#endif
${END}`;
const KIND = { metal: 0, dark: 0, gem: 1, grip: 2, crystal: 3, glow: 4, thread: 5 };
/** kind：blade 劍身｜metal/dark 配件金屬｜gem 靈晶｜grip 纏柄｜crystal 半透明靈刃｜glow 流光 */
export function swordMaterial(kind, U, base = '#ffffff', dark = '#333333', line = '#2a3350', rough = 0) {
  const m = new GX.ShaderMaterial({ name: 'sword_' + kind, uniforms: { ...U, uBase: { value: C(base) }, uDark: { value: C(dark) }, uRough: { value: rough } }, vertexShader: V, fragmentShader: kind === 'blade' ? BLADE : FIT, defines: kind === 'blade' ? {} : { KIND: KIND[kind] }, side: GX.DoubleSide });
  m.glow = kind === 'gem' || kind === 'crystal' || kind === 'glow';
  if (kind === 'crystal') { m.transparent = true; m.depthWrite = false; m.isEffect = false; }
  m.userData = { outlineColor: line, outlineWidth: kind === 'crystal' || kind === 'glow' ? 0 : 0.85 }; return m;
}
