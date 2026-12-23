// 天穹（漸層、巨月、星、雲）與水墨峰林剪影。全部以著色器運算。
import * as GX from '../gl/index.js';
export const MOON = new GX.Vector3(0.245, 0.178, -1).normalize();
export const HORIZON = new GX.Color('#c3bcc3');
const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }`;
const END = `
#use <color_out>`;
export function makeSky(time) {
  const m = new GX.ShaderMaterial({ name: 'sky', side: GX.BackSide, depthWrite: false, uniforms: { uTime: time, uMoon: { value: MOON }, uHor: { value: HORIZON } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform float uTime; uniform vec3 uMoon,uHor; ${NOISE}
    vec3 L(vec3 c){ return pow(c, vec3(2.2)); }
    void main(){ vec3 v=normalize(d); float h=max(v.y,0.);
      vec3 c=mix(uHor, L(vec3(.44,.64,.69)), smoothstep(0.,.085,h)); c=mix(c, L(vec3(.19,.42,.54)), smoothstep(.05,.24,h)); c=mix(c, L(vec3(.10,.22,.40)), smoothstep(.16,.48,h)); c=mix(c, L(vec3(.07,.12,.27)), smoothstep(.42,1.,h));
      vec2 sg=v.xz/(v.y+.35)*46.; vec2 id=floor(sg); float r=h21(id); vec2 o=fract(sg)-.5-(vec2(h21(id+3.1),h21(id+7.7))-.5)*.6; float tw=.6+.4*sin(uTime*(1.+r*2.)+r*40.);
      c+=vec3(.9,.95,1.)*smoothstep(.10,.0,length(o))*step(.90,r)*tw*smoothstep(.22,.5,h);
      float a=acos(clamp(dot(v,uMoon),-1.,1.)); float R=.118; vec3 rt=normalize(cross(vec3(0,1,0),uMoon)), up=cross(uMoon,rt); vec2 q=vec2(dot(v,rt),dot(v,up))/R;
      float disk=smoothstep(R,R-.0022,a); float mr=fbm(q*1.7+4.); vec3 mc=mix(L(vec3(1.,.985,.93)), L(vec3(.86,.90,.90)), smoothstep(.45,.62,mr)*.75); mc*=mix(.90,1.04,smoothstep(-1.,1.,q.y+q.x*.4));
      c+=L(vec3(.62,.74,.72))*exp(-max(a-R,0.)*6.5)*.42*(1.-disk)*(1.-c); c+=vec3(.42,.40,.32)*exp(-max(a-R,0.)*34.)*(1.-disk)*(1.-c); c=mix(c,mc,disk);
      vec2 p=v.xz/(v.y+.16)*vec2(.55,1.5)+vec2(uTime*.006,0.); float n=fbm(p*1.3+fbm(p*2.1)*.7); float dn=smoothstep(.50,.66,n)*smoothstep(.015,.10,h)*smoothstep(.75,.25,h); float e=smoothstep(.56,.60,fbm((p+vec2(.03,.10))*1.3+fbm(p*2.1)*.7));
      vec3 cc=mix(L(vec3(.80,.82,.80)),L(vec3(.36,.55,.63)),e*.85); cc=mix(cc,L(vec3(.20,.36,.50)),smoothstep(.18,.5,h)*.75); c=mix(c,cc,dn*mix(.62,.22,disk));
      gl_FragColor=vec4(c,1.); ${END} }` });
  const s = new GX.Mesh(new GX.SphereGeometry(1, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; s.name = 'sky'; return s;
}
/** 峰林：同心圓柱上的石峰剪影，越遠越淡 */
export function makePeaks(time) {
  const g = new GX.Group(); g.name = 'peaks'; const L = [[230, 74, 26, .82, 11.3], [165, 50, 21, .60, 4.1], [112, 32, 17, .34, 27.7], [74, 15, 15, .10, 53.2]];
  L.forEach(([r, hgt, cells, mist, seed], i) => {
    const m = new GX.ShaderMaterial({ name: 'peaks' + i, side: GX.BackSide, transparent: true, depthWrite: false, uniforms: { uTime: time, uH: { value: hgt }, uN: { value: cells }, uMist: { value: mist }, uSeed: { value: seed }, uHor: { value: HORIZON } },
      vertexShader: 'varying vec2 q; varying vec3 w; uniform float uH; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; q=vec2(atan(position.x,-position.z)/6.2831853, position.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: `varying vec2 q; varying vec3 w; uniform float uTime,uH,uN,uMist,uSeed; uniform vec3 uHor; ${NOISE}
      vec3 L(vec3 c){ return pow(c, vec3(2.2)); }
      vec2 pk(float x){ float best=-1.,sh=0.; float gx=q.x-.038; float gap=smoothstep(.012,.12,abs(gx)); for(int o=0;o<2;o++){ float N=uN*(o==0?1.:2.3); N=floor(N); float X=x*N+uSeed*float(o+1); for(int k=-2;k<=2;k++){ float id=floor(X)+float(k); float mid=mod(id-floor(uSeed*float(o+1)),N)+uSeed; float a=h21(vec2(mid,uSeed)),b=h21(vec2(mid,uSeed+5.)); float c=id+.5+(a-.5)*.6; float W=mix(.34,.72,b); float H=mix(.35,1.,a)*(o==0?1.:.55)*mix(.22,1.,gap); float t=(X-c)/W; t+=.10*(vn(vec2(q.y/uH*9.,mid*7.))-.5); float pr=H*(1.-pow(min(abs(t),1.),mix(2.2,4.,b))); pr+=.018*(vn(vec2(X*22.,mid))-.5); if(pr>best){best=pr;sh=t;} } } return vec2(best,sh); }
      void main(){ vec2 p=pk(q.x+.5); float y=q.y/uH; if(y>p.x) discard; float e=smoothstep(p.x,p.x-.012,y);
        float sw=smoothstep(.44,.5,q.x), q1=q.x-1.; float st=mix(vn(vec2(q.x*uN*26.+y*3.,y*7.+uSeed)),vn(vec2(q1*uN*26.+y*3.,y*7.+uSeed)),sw); float ink=smoothstep(.42,.72,st*.8+mix(vn(vec2(q.x*uN*70.,y*22.)),vn(vec2(q1*uN*70.,y*22.)),sw)*.35);
        vec3 dk=L(vec3(.07,.17,.27)), md=L(vec3(.15,.32,.41)); vec3 c=mix(md,dk,ink*.7+.25*smoothstep(-.2,.7,abs(p.y))); float side=smoothstep(.3,.95,clamp(-sin((q.x-.038)*6.2831853)*6.,-1.,1.)*p.y); c=mix(c,L(vec3(.60,.74,.74)),side*.40*smoothstep(.1,.6,y));
        float mist=smoothstep(.55,.0,y+(mix(fbm(vec2(q.x*uN*2.2+uTime*.008,y*2.5)),fbm(vec2(q1*uN*2.2+uTime*.008,y*2.5)),sw)-.5)*.40); vec3 far=mix(uHor*vec3(.80,.94,1.),L(vec3(.36,.55,.63)),smoothstep(0.,.45,y)); c=mix(c,far,clamp(max(uMist,mist),0.,1.));
        gl_FragColor=vec4(c,e*mix(1.,smoothstep(0.,.14,y),1.)); ${END} }` });
    const c = new GX.Mesh(new GX.CylinderGeometry(r, r, hgt, 160, 1, true).translate(0, hgt / 2 - 0.4, 0), m); c.renderOrder = -9 + i; g.add(c);
  }); return g;
}
