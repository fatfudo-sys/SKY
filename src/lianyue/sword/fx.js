// 仙劍特效：劍氣輪廓、五行粒子、螺旋靈流、法輪、劍影、突破光柱。強度由階數決定，形態由屬性決定。
// 光效一律讓位給兵器本體：貼著刃緣的薄薄氣韻、少量小粒子、在刃後的淡影；不用橫向光條與大星芒，任何一階都看得清是鋼是銅。
import * as GX from '../gl/index.js';
import * as kit from '../core/kit.js';
import { G } from '../core/toon.js';
import { NOISE, KM } from './elements.js';
import { SPLIT } from './materials.js';
// 預乘混合：發光為主、略遮背景，亮天空前也不會洗白、火色不會偏粉
const ADD = { transparent: true, depthWrite: false, blending: GX.CustomBlending, blendSrc: GX.OneFactor, blendDst: GX.OneMinusSrcAlphaFactor, side: GX.DoubleSide };
const OUT = 'a*=step(uMode,.5); gl_FragColor=vec4(max(c,vec3(0.))*a,min(a,1.)*COV);\n#use <color_out>\n';
const PROF = 128;
/** 劍身左右輪廓 → 1D 貼圖（劍氣與靈流貼著真實劍形走，彎刃、波刃也合） */
export function profileTex(half, len) { const d = new Float32Array(PROF * 4); for (let i = 0; i < PROF; i++) { const [l, r] = half(i / (PROF - 1) * len); d.set([(l + r) / 2, Math.max(0, (r - l) / 2), 0, 1], i * 4); } const t = new GX.DataTexture(d, PROF, 1, GX.RGBAFormat, GX.FloatType); t.minFilter = t.magFilter = GX.NearestFilter; t.needsUpdate = true; return t; }
const PF = /* glsl */`uniform sampler2D uProf; vec2 prof(float y){ float f=clamp(y/uLen,0.,1.)*${PROF - 1}.; float i=floor(f); vec2 a=texture2D(uProf,vec2((i+.5)/${PROF}.,.5)).xy, b=texture2D(uProf,vec2((min(i+1.,${PROF - 1}.)+.5)/${PROF}.,.5)).xy; return mix(a,b,f-i); }`;

export function makeSwordFX(U) {
  const g = new GX.Group(); g.name = 'sword_fx'; const prof = { value: null }, fxLen = { value: 1 }, S = (name, o, v, f) => new GX.ShaderMaterial({ ...ADD, name, uniforms: { ...U, uLen: fxLen, uProf: prof, uK: { value: 1 }, uP: { value: 0 }, uIn: { value: 0 }, uRes: G.uView, ...o }, vertexShader: v, fragmentShader: `#define COV ${name === 'sword_aura' ? '.35' : '.30'}\nuniform float uK,uP,uIn; ${NOISE}${SPLIT}${PF}${f}` });
  const mesh = (geo, mat, order) => { const m = new GX.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.userData.fx = true; g.add(m); return m; };

  /* 劍氣：沿劍軸的面向鏡頭薄片，在片元裡重建劍形距離場 */
  const aura = mesh(kit.grid((u, v) => [u * 2 - 1, v, 0], 1, 1), S('sword_aura', {}, `uniform float uLen; varying vec2 q; varying float vF; void main(){ vec3 A=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz); float s=length((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz); float y=-.16+position.y*(uLen+.62); vec3 P=(modelViewMatrix*vec4(0.,y,0.,1.)).xyz; vec3 X=cross(A,projectionMatrix[3][3]>.5?vec3(0.,0.,1.):normalize(-P)); float l=length(X); X/=max(l,1e-3); vF=dot(X,normalize((modelViewMatrix*vec4(1.,0.,0.,0.)).xyz)); float x=position.x*.32; q=vec2(x,y); P+=X*x*s; P.z-=.035*s; gl_Position=projectionMatrix*vec4(P,1.); }`, /* glsl */`
    varying vec2 q; varying float vF; ${KM}
    float kin(float k, vec2 p, float d, float y){ float t=uTime; float R=.0045+.0022*uTier; if(d<0.) d=0.; if(k>7.5&&k<8.5){ float s=floor(t*13.); return exp(-d/(R*1.15))*(.22+1.5*smoothstep(.62,.80,ns(vec2(y*24.+s*5.3,d*90.+s)))); } k=km(k); // 雷：一段一段地閃
      if(k<.5) return exp(-d/R)*(.55+.35*fb(vec2(p.x*12.,y*5.-t*.3)));
      if(k<1.5)return exp(-d/(R*.62))*(.55+.35*ns(vec2(y*26.-t*.8,d*40.)));
      if(k<2.5) return exp(-d/R)*(.35+.75*smoothstep(.35,.8,fb(vec2(d*50.-t*.25,y*11.+d*30.))));
      if(k<3.5){ float w=.5+.5*sin(d*520./(1.+uTier*.35)-t*2.6+y*8.+4.*fb(vec2(d*16.,y*6.-t*.5))); return exp(-d/(R*.95))*(.28+.95*smoothstep(.55,.95,w)); }
      if(k<4.5){ float n=fb(vec2(p.x*22.+3.*ns(vec2(y*6.,t)),y*9.-t*2.0)); float H=R*(.7+4.2*n*n); float f=smoothstep(H,H*.25,d); return f*(.35+.9*smoothstep(.25,.75,n)); }
      vec2 g=vec2(p.x*40.,(y-t*.09)*30.), ic=floor(g), fc=fract(g); float bd=9., id=0.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o=vec2(i,j), r=o+h2(ic+o)*.8+.1-fc; float a=dot(r,r); if(a<bd){ bd=a; id=h1(ic+o+3.); } } float c=smoothstep(.34,.16,sqrt(bd))*step(.76,id); return exp(-d/R)*(.42+.25*fb(vec2(p.x*20.,y*8.-t*.4)))+exp(-d/(R*1.9))*c*.8; }
    void main(){ float y=q.y; vec2 f=prof(y); float af=abs(vF); float d=abs(q.x-f.x*vF)-(f.y*af+.004*(1.-af)); if(y>uLen) d=length(vec2(max(d,0.),(y-uLen)*(uTier>2.5?.42:.8))); if(y<0.) d=length(vec2(max(d,0.),y*.9));
      float side=clamp((q.x*sign(vF)-f.x+max(0.,y-uLen)*.18*sin(y*11.-uTime*1.4))/(max(f.y,.022)+max(0.,y-uLen)*.10),-1.4,1.4); vec2 sp=split(side*.7,y); float k=kin(uK1,q,d,y)*(1.-sp.x); if(uDual>.5) k+=kin(uK2,q,d,y)*sp.x; vec3 E=mix(uC1,uC2,sp.x), D=mix(uD1,uD2,sp.x);
      vec3 c=mix(D*1.2,E,clamp(k*1.15,0.,1.)); if(uK1>3.5&&uK1<4.5||uK2>3.5&&uK2<4.5) c+=vec3(.9,.42,.05)*smoothstep(.55,1.15,k)*step(.5,c.r); float a=k*uK*uPow*smoothstep(-.16,-.02,y)*smoothstep(.31,.20,abs(q.x))*smoothstep(uLen+.46,uLen+.2,y)*exp(min(d,0.)*90.); vec3 ex=vec3(0.);
      if(uClash>.5&&uTier>1.5){ float b=0.; for(int i=0;i<2;i++){ float s=floor(uTime*(11.+float(i)*5.)); float bx=(fb(vec2(y*17.,s*1.7+float(i)*9.))-.5)*(.16+.05*uTier); float w=abs(q.x-bx); b+=(smoothstep(.0035,.0,w)+.18*exp(-w*120.))*step(.45,ns(vec2(s,y*3.+float(i)))); } ex+=vec3(.85,.88,1.)*b*.9*step(0.,y)*step(y,uLen); }
            a*=step(uMode,.5); gl_FragColor=vec4(max(c,vec3(0.))*a+ex*uK*uPow*step(uMode,.5),min(a,1.)*COV);
#use <color_out>
 }`), 14);

  /* 五行粒子 */
  const N = 220, r = kit.rng(9), sd = new Float32Array(N * 4), pg = new GX.BufferGeometry(); for (let i = 0; i < N; i++) sd.set([r(), r(), r(), r()], i * 4); pg.setAttribute('position', new GX.BufferAttribute(new Float32Array(N * 3), 3)); pg.setAttribute('aS', new GX.BufferAttribute(sd, 4));
  const pts = new GX.Points(pg, S('sword_motes', { uN: { value: 0 } }, `attribute vec4 aS; uniform float uLen,uTime,uTier,uK1,uK2,uDual,uP; uniform vec2 uRes; uniform float uIn; varying vec4 vS; varying float vK,vA,vR; ${PF} ${KM}
    void main(){ vS=aS; float e=uDual*step(.5,aS.w); float k=mix(uK1,uK2,e); vK=k; k=km(k); float t=uTime, life, sz=.013; vec3 p, up=vec3(0.); float a0=aS.x*6.2832, y=aS.y*uLen; float wd=prof(y).y, cx=prof(y).x; float R=.03+.018*uTier;
      if(k<.5){ life=fract(t*.10+aS.z); float a=a0+t*.25; p=vec3(cx+cos(a)*(wd+R*(.3+aS.x)),y+.10*life,sin(a)*(R*(.4+aS.x))); sz=.009; }
      else if(k<1.5){ life=fract(t*(.5+aS.z*.5)+aS.x*7.); float c=floor(t*(.5+aS.z*.5)+aS.x*7.); y=fract(aS.y+c*.618)*uLen; float s=aS.x>.5?1.:-1.; p=vec3(prof(y).x+s*(prof(y).y+.004+aS.z*R*.9),y,(aS.z-.5)*.03); sz=.011*(.4+aS.w); }
      else if(k<2.5){ life=fract(t*.13+aS.z); float a=a0+life*5.; float q=wd+R*(.3+1.9*life); p=vec3(cx+cos(a)*q,y+.10*sin(life*9.+a0)*.3,sin(a)*q); up.y=-.10*life+.04; sz=.014; }
      else if(k<3.5){ life=fract(t*.22+aS.z); y=life*uLen*1.05; float a=a0+life*11.; float q=prof(y).y+R*(.35+.5*aS.x); p=vec3(prof(y).x+cos(a)*q,y,sin(a)*q); sz=.0075*(.6+aS.w); }
      else if(k<4.5){ life=fract(t*(.45+aS.x*.35)+aS.z); p=vec3(cx+(aS.w*2.-1.)*wd*1.3+sin(t*5.+a0)*.012*life,y,(aS.x-.5)*.05); up.y=(.10+.05*uTier)*life; up.x=.03*sin(a0+life*6.); sz=.010*(1.-life*.6); }
      else { life=fract(t*.07+aS.z); float a=a0+t*.45; float q=wd+R*(.8+.9*aS.x); p=vec3(cx+cos(a)*q,y+.02*sin(t*1.3+a0),sin(a)*q); sz=.011*(.5+aS.w); }
      vA=smoothstep(0.,.15,life)*smoothstep(1.,.6,life); vR=a0+t*(.6+aS.x*1.4); vec4 w=modelMatrix*vec4(p,1.); float sc=length(modelMatrix[1].xyz); w.xyz+=up*sc;
      if(uIn>0.){ float q=fract(uIn*1.6+aS.x*.5); vec3 d=vec3(cos(a0+q*4.),(aS.y-.4)*1.8,sin(a0+q*4.))*(1.-q)*1.1; w=modelMatrix*vec4(d+vec3(0.,uLen*.4,0.),1.); vA=smoothstep(0.,.3,q)*step(.001,uIn); sz=.018; }
      vec4 mv=viewMatrix*w; gl_Position=projectionMatrix*mv; gl_PointSize=min(90.,sz*sc*2.*uRes.y*projectionMatrix[1][1]*.5/(projectionMatrix[3][3]>.5?1.:-mv.z)); }`, /* glsl */`
    varying vec4 vS; varying float vK,vA,vR; mat2 rt(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
    void main(){ vec2 p=gl_PointCoord*2.-1.; float e=uDual*step(.5,vS.w); vec3 E=mix(uC1,uC2,e), D=mix(uD1,uD2,e), c=E; float a=0., l=length(p);
      if(vK>5.5&&vK<6.5){ vec2 q=abs(rt(vR*.5)*p); float d=min(min(q.x,abs(q.x*.5-q.y*.866)),abs(q.x*.5+q.y*.866)); a=smoothstep(.09,.02,d)*smoothstep(.85,.2,l)+exp(-l*l*20.)*.6; c=E+.12; } // 冰：六出霜花
      else if(vK>6.5&&vK<7.5) a=smoothstep(.16,.02,abs(p.y+.25*p.x*p.x))*smoothstep(.95,.1,abs(p.x))*.8; // 風：短絲
      else if(vK<.5||vK>8.5&&vK<9.5) a=exp(-l*l*5.)*.8; else if(vK<1.5||vK>7.5&&vK<8.5){ a=smoothstep(.75,.35,abs(p.x)+abs(p.y))*.8+exp(-l*l*14.)*.4; c=E+.15; }
      else if(vK<2.5){ vec2 q=rt(vR)*p; q.x/=.35+.65*abs(cos(vR*.8)); float w=.42*sin(3.1416*clamp(q.y*.5+.5,0.,1.)); float d=abs(q.x)-w; a=smoothstep(.06,-.06,d)*(.65-.4*smoothstep(.05,.0,abs(q.x)))+smoothstep(.12,.0,abs(d))*.5; c=mix(D*1.4,E,.6+.4*q.y); }
      else if(vK<3.5||vK>9.5){ a=smoothstep(.62,.50,l)*.28+smoothstep(.10,.02,abs(l-.52))*.7+smoothstep(.22,.05,length(p-vec2(-.18,-.2))); }
      else if(vK<4.5){ a=exp(-l*l*6.)*1.3; c=mix(vec3(1.,.75,.3),E,smoothstep(0.,.5,l)); }
      else { vec2 q=rt(vR*.6)*p; float d=max(max(abs(q.x)*.9+abs(q.y)*.55,abs(q.y)*1.0),abs(q.x+q.y*.4)*.95); a=smoothstep(.62,.54,d)*(.35+.5*step(0.,q.x+q.y*.3))+smoothstep(.10,.0,abs(d-.58))*.8; c=mix(D*1.6,E,.55); }
      if(l>1.) discard; a*=vA*uK*uPow; ${OUT} }`)); pts.frustumCulled = false; pts.renderOrder = 15; pts.userData.fx = true; g.add(pts);

  /* 螺旋靈流：1~4 股，雙屬性各佔一半 */
  const HS = 90, hp = [], hu = [], ht = [], hi = []; for (let k = 0; k < 4; k++) for (let i = 0; i <= HS; i++) { for (const s of [-1, 1]) { hp.push(0, 0, 0); hu.push(i / HS, s); ht.push(k, 0); } if (i < HS) { const o = (k * (HS + 1) + i) * 2; hi.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } const hg = new GX.BufferGeometry(); for (const [k, a, n] of [['position', hp, 3], ['uv', hu, 2], ['aK', ht, 2]]) hg.setAttribute(k, new GX.BufferAttribute(new Float32Array(a), n)); hg.setIndex(hi);
  const helix = mesh(hg, S('sword_helix', { uN: { value: 0 } }, `attribute vec2 aK; uniform float uLen,uTime,uTier,uN; varying vec2 q; varying float vI,vZ; ${PF} vec3 P(float v){ float y=mix(-.02,uLen*1.02,v); vec2 f=prof(y); float a=v*(7.+uTier)*1.0+aK.x*6.2832/max(uN,1.)-uTime*.8; float R=f.y+.018+.010*uTier*(.5+.5*sin(v*5.+aK.x)); R*=mix(1.,.25,smoothstep(.8,1.,v)); return vec3(f.x+cos(a)*R,y,sin(a)*R); }
    void main(){ q=uv; vI=aK.x; vec3 p=P(uv.x), t=P(uv.x+.01)-p; vec4 m=modelViewMatrix*vec4(p,1.); vec3 T=(modelViewMatrix*vec4(t,0.)).xyz; vec3 s=normalize(cross(normalize(T),normalize(-m.xyz))+vec3(1e-4)); m.xyz+=s*uv.y*(.0026+.0008*uTier)*length(modelViewMatrix[1].xyz); gl_Position=projectionMatrix*m; if(aK.x>uN-.5) gl_Position=vec4(2.,2.,2.,1.); }`, /* glsl */`
    varying vec2 q; varying float vI; void main(){ float e=uDual*mod(vI,2.); vec3 E=mix(uC1,uC2,e); float w=1.-abs(q.y); float h=fract(q.x*1.3-uTime*.42+vI*.37); float a=(smoothstep(.0,1.,w)*.4+smoothstep(.55,1.,w))*pow(h,2.2)*smoothstep(0.,.06,q.x)*smoothstep(1.,.86,q.x); vec3 c=E+pow(w,3.)*.5; a*=uK*uPow*.45; ${OUT} }`), 16);

  /* 法輪：八卦、刻度與五行節點。雙屬性時兩色各據半輪 */
  const DISC = /* glsl */`varying vec2 q; varying float vG; float rg(float r,float R,float w){ return smoothstep(w+fwidth(r),w*.3,abs(r-R)); }
    void main(){ float r=length(q); if(r>1.) discard; float t=uTime*.16, a=atan(q.y,q.x), a1=a+t, a2=a-t*1.7; float m=rg(r,.965,.008)+rg(r,.925,.004)*.8+rg(r,.68,.006)+rg(r,.36,.006)*.9+rg(r,.33,.003)*.6;
      float tk=fract(a1/6.2832*72.); m+=smoothstep(.12,.05,abs(tk-.5))*step(.93,r)*step(r,.96)*.7; float o=a1/6.2832*8., oi=floor(o), of=(fract(o)-.5)*r*.785; for(int i=0;i<3;i++){ float R=.74+float(i)*.058; float bit=step(.5,fract((mod(oi,8.)+.5)*pow(.5,float(i)+1.))); float bar=smoothstep(.012,.007,abs(r-R))*step(abs(of),.15); m+=bar*(1.-(1.-bit)*step(abs(of),.022)); }
      float s=a2/6.2832*5., sf=(fract(s)-.5)*6.2832/5.; vec2 n=r*vec2(cos(sf),sin(sf))-vec2(.515,0.); float d=length(n); m+=smoothstep(.012,.004,abs(d-.095))+smoothstep(.055,.03,d)*(.6+.4*sin(uTime*2.+floor(s)))+smoothstep(.008,.003,abs(d-.12))*.4; for(int i=0;i<5;i++){ float b=float(i)*1.25664+uTime*.272+.6283; float l=q.x*cos(b)+q.y*sin(b); float w2=abs(-q.x*sin(b)+q.y*cos(b)); m+=smoothstep(.007,.003,abs(l-.159))*step(w2,.40)*.5; }
      float e=uDual*smoothstep(-.04,.04,sin(a+uTime*.10)*r+.22*sin(r*5.)*r); vec3 E=mix(uC1,uC2,e); float op=smoothstep(uP*1.05,uP*1.05-.15,r); vec3 c=E+.15*m; float al=(m*.75+.05*smoothstep(1.,.3,r))*op*uK*uPow*vG; a=al; ${OUT} }`;
  const DV = 'varying vec2 q; varying float vG; void main(){ q=uv*2.-1.; vec4 m=modelViewMatrix*vec4(position,1.); vG=smoothstep(.03,.22,abs(dot(normalize(normalMatrix*normal),projectionMatrix[3][3]>.5?vec3(0.,0.,1.):normalize(-m.xyz)))); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', plane = new GX.PlaneGeometry(2, 2);
  const ring = mesh(plane, S('sword_ring', {}, DV, DISC), 12), wheel = mesh(plane, S('sword_wheel', {}, DV, DISC), 11); ring.rotation.x = -Math.PI / 2;

  /* 劍影：以真實劍身幾何複製，天階成輪、地階成扇 */
  const gh = S('sword_ghost', { uN: { value: 0 }, uFan: { value: 1 }, uR: { value: .2 }, uS: { value: .5 } }, `attribute float aI; uniform float uN,uFan,uR,uS,uTime,uLen; varying vec3 N,Vv; varying vec2 vU; varying float vI; void main(){ vU=vec2(uv.x,uv.y/uLen); vI=aI; float a=uFan>.5?(aI+.5)/uN*6.2832+uTime*.10:(aI-(uN-1.)*.5)*.30; vec3 p=position*uS; float br=.02*sin(uTime*1.4+aI*2.1); p.y+=uR+br; float c=cos(a),s=sin(a); mat3 M=mat3(c,-s,0.,s,c,0.,0.,0.,1.); p=M*p; vec4 m=modelViewMatrix*vec4(p,1.); N=normalize(normalMatrix*(M*normal)); Vv=normalize(-m.xyz); gl_Position=projectionMatrix*m; if(aI>uN-.5) gl_Position=vec4(2.,2.,2.,1.); }`, /* glsl */`
    varying vec3 N,Vv; varying vec2 vU; varying float vI; void main(){ float e=uDual*mod(vI,2.); vec3 E=mix(uC1,uC2,e); float f=pow(max(0.,1.-abs(dot(normalize(N),Vv))),1.5), ed=smoothstep(.55,1.,abs(vU.x)); float fl=.6+.4*sin(vU.y*14.-uTime*3.+vI); float a=(.10+f*.35+ed*.40)*fl*smoothstep(-.02,.12,vU.y)*uK*uPow; vec3 c=E+.2*ed; ${OUT} }`), ghost = mesh(new GX.BufferGeometry(), gh, 13); const NG = 12;

  /* 突破：光柱與震波 */
  const beam = mesh(new GX.CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, .5, 0), S('sword_beam', {}, 'varying vec2 q; varying vec3 N,Vv; void main(){ q=uv; vec4 m=modelViewMatrix*vec4(position,1.); N=normalize(normalMatrix*normal); Vv=normalize(-m.xyz); gl_Position=projectionMatrix*m; }', 'varying vec2 q; varying vec3 N,Vv; void main(){ float f=pow(abs(dot(N,Vv)),2.2); vec3 E=mix(uC1,uC2,uDual*step(.5,fract(q.x*2.+q.y*2.-uTime))); float a=f*(.5+.8*smoothstep(.45,.8,ns(vec2(q.x*30.,q.y*5.-uTime*4.))))*pow(max(0.,1.-q.y),1.2)*uK; vec3 c=E+.35; ' + OUT + '}'), 17);
  const shock = mesh(plane, S('sword_shock', {}, DV, 'varying vec2 q; void main(){ float r=length(q); if(r>1.) discard; float a0=atan(q.y,q.x); float w=(r-uP)/.10; float n=.6+.6*ns(vec2(a0*9.,r*6.-uTime*2.)); float a=(exp(-w*w*8.)+.35*smoothstep(uP,uP-.4,r)*step(r,uP))*n*pow(1.-uP,1.3)*uK; vec3 E=mix(uC1,uC2,uDual*step(0.,sin(a0*4.+r*5.))); vec3 c=E+.4*exp(-w*w*20.); ' + OUT + '}'), 17); shock.rotation.x = -Math.PI / 2; beam.visible = shock.visible = false;

  let T = 0, len = 1, small = false; const vis = { ghosts: true, wheel: true, rings: true };
  function place() { const n = [0, 8, 22, 40, 60][T]; pts.geometry.setDrawRange(0, vis.calm ? n >> 2 : n); aura.visible = T > 0 && !vis.calm; aura.material.uniforms.uK.value = [0, .16, .28, .42, .52][T]; helix.visible = T > 1 && !vis.calm; helix.material.uniforms.uN.value = Math.max(U.uDual.value ? 2 : 1, [0, 0, 1, 1, 2][T]); ring.visible = vis.rings && T > 2; ring.scale.setScalar(T > 3 ? .30 : .23); ring.position.y = -.03; ring.material.uniforms.uK.value = .22; wheel.visible = vis.wheel && T > 3; wheel.position.set(0, len * .30, -.10); wheel.scale.setScalar(.46); wheel.material.uniforms.uK.value = .09; ghost.visible = vis.ghosts && T > 2 && !small; gh.uniforms.uN.value = T > 3 ? NG : 4; gh.uniforms.uFan.value = T > 3 ? 1 : 0; gh.uniforms.uS.value = T > 3 ? .46 : .72; gh.uniforms.uR.value = T > 3 ? .30 : .10; ghost.position.set(0, T > 3 ? len * .30 : 0, T > 3 ? -.12 : -.07); }
  return { group: g, beam, shock, pts, vis,
    set(tier, L, tex, ghostGeo, k = 1) { T = tier; len = L / k; fxLen.value = len; small = k !== 1; g.scale.setScalar(k); prof.value = tex; ghost.geometry = ghostGeo || ghost.geometry; place(); }, place,
    open(k) { for (const m of [ring, wheel]) m.material.uniforms.uP.value = k; gh.uniforms.uK.value = k * (T > 3 ? .09 : .10); helix.material.uniforms.uK.value = k; }, gather(k) { pts.material.uniforms.uIn.value = k; if (k > 0) pts.geometry.setDrawRange(0, N); },
    dispose() { g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); } };
}
/** 劍影用幾何：依劍形輪廓做一把極簡的菱形薄片，重複 n 份並標上序號（虛影看不出研磨面，不必複製整把） */
export function ghostGeometry(half, len, n = 12, R = 22) {
  const c = (R + 1) * 6, P = new Float32Array(c * n * 3), N = new Float32Array(c * n * 3), U = new Float32Array(c * n * 2), I = new Float32Array(c * n), idx = []; for (let k = 0; k < n; k++) { for (let j = 0; j <= R; j++) { const y = (1 - Math.pow(1 - j / R, 1.3)) * len, [l, r] = half(y), m = (l + r) / 2, t = Math.min(.004, (r - l) * .2); [[l, 0, -1, -.4], [m, t, 0, 1], [r, 0, 1, .4], [r, 0, 1, -.4], [m, -t, 0, -1], [l, 0, -1, .4]].forEach(([x, z, u, nz], i) => { const o = k * c + j * 6 + i; P.set([x, y, z], o * 3); N.set([u * .5, 0, i < 3 ? 1 : -1], o * 3); U.set([u, y], o * 2); I[o] = k; }); if (j < R) for (const i of [0, 1, 3, 4]) { const a = k * c + j * 6 + i; idx.push(a, a + 1, a + 7, a, a + 7, a + 6); } } }
  const g = new GX.BufferGeometry(); g.setAttribute('position', new GX.BufferAttribute(P, 3)); g.setAttribute('normal', new GX.BufferAttribute(N, 3)); g.setAttribute('uv', new GX.BufferAttribute(U, 2)); g.setAttribute('aI', new GX.BufferAttribute(I, 1)); g.setIndex(idx); return g;
}
