// 99-rsite-4-lake.js — 鏡月湖・鐘乳水府的外觀：石坊、長堤、半沉水榭、鐘乳岩山、月洞門與水幕；並提供水府內外共用的水（R.aqua）。
//   版面取自 XX.rsite.L.lake；水府內部在 99-rsite-6-in-shui.js。說明見 docs/modules/realmsites.md 第 11 節。
const XX = window.XX, R = XX && XX.rsite, K = XX && XX.qzKit; if (!R || !K || !K.parts || !R.entrance) return;
const { L: LY, W, O, n3, vn } = R, M = K.M, P = K.parts, F = P.floor, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const txt = (b, s, x, y, z, h, o) => { const t = XX.interior && XX.interior.kit && XX.interior.kit.text; if (t) t(b, s, x, y, z, h, o); };

// ================= 水 =================
// 一支程式畫六樣：0 水面（折射、倒影、往內收的漣漪） 1 月門水幕 2 往上流的水 3 往上落的水滴 4 月輪 5 月光柱。都在 drawFxLate，自己比深度。
//   R.aqua.add({ m 種類, a: [x, y, z, 大小], b: [4], c: [r, g, b, 強度], n 個數, far, on(e) → 0/1 })；欄位可隨時改
const VS = `layout(location=0) in vec2 aQ;uniform vec4 uA;uniform vec4 uB;uniform vec4 uC;uniform vec4 uF;out vec3 vP;out vec4 vU;
void main(){int m=int(uF.x+.5);vec2 q=aQ*2.-1.;vec3 p=uA.xyz,r=vec3(cos(uB.x),0.,-sin(uB.x)),f=vec3(sin(uB.x),0.,cos(uB.x));vU=vec4(q,0.,0.);
 if(m==0){p.xz+=q*uB.xy;}
 else if(m==1||m==4){p+=(r*q.x+vec3(0.,1.,0.)*q.y)*uA.w;}
 else if(m==2){float w=uA.w*(1.+.45*(1.-aQ.y)*(1.-aQ.y)+.3*aQ.y*aQ.y);p+=r*(q.x*w+.22*sin(uTime*.8+aQ.y*5.+uB.w)*aQ.y)+vec3(0.,aQ.y*uB.y,0.)+f*(uB.z*aQ.y*aQ.y+.35*(1.-q.x*q.x)*uA.w);vU=vec4(q.x,aQ.y,q.x*uA.w,aQ.y*uB.y);}
 else if(m==3){float i=float(gl_InstanceID);vec2 h=hash22(vec2(i*1.37+uB.w,i*.71)),g=hash22(vec2(i*.93,uB.w+i*2.3));float a=h.x*6.2832,d=sqrt(mix(uB.x*uB.x,1.,h.y))*uA.w,t=fract(uTime*(.035+.05*g.x)/max(uB.y*.08,.4)+g.y);
  float e=t*t*(.35+.65*t);p+=vec3(cos(a)*d,e*uB.y,sin(a)*d);vec3 V=normalize(uCam-p),s=normalize(cross(vec3(0.,1.,0.),V));float z=uB.z*(.55+.9*g.x);p+=s*q.x*z+vec3(0.,1.,0.)*q.y*z*(1.3+5.*t);vU=vec4(q,smoothstep(0.,.06,t)*(1.-smoothstep(.86,1.,t)),g.y);}
 else{float i=float(gl_InstanceID),u=(hash12(vec2(i,uB.w))-.5)*2.;p+=r*(u*uA.w+q.x*uA.w*.22*(1.+aQ.y*.6))+vec3(0.,(hash12(vec2(i*3.1,uB.w))-.4)*uA.w*.9,0.)+(f*uB.y+vec3(0.,-uB.z,0.))*aQ.y;vU=vec4(q.x,aQ.y,i,0.);}
 vP=p;gl_Position=uVP*vec4(p,1.);}`;
const FS = `in vec3 vP;in vec4 vU;out vec4 o;uniform vec4 uA;uniform vec4 uB;uniform vec4 uC;uniform vec4 uF;uniform vec4 uS;uniform vec3 uPlayer;uniform sampler2D uSceneC;uniform highp sampler2D uSceneD;uniform sampler2D uRefl;
float lz(float d){float z=d*2.-1.;return 800./(5000.08-z*4999.92);}
void main(){int m=int(uF.x+.5);vec2 sc=gl_FragCoord.xy*uS.xy;float zw=lz(gl_FragCoord.z),D=distance(uCam,vP);vec3 V=(uCam-vP)/D;float gap=9.;
 if(uF.y<.5){gap=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)-zw;if(gap<0.)discard;}
 float t=uTime;
 if(m==0){
  float Lw=gap*D/zw;vec2 p=vP.xz,n=vec2(0.);float far=1./(1.+D*.05);
  {vec2 a=p*.55+vec2(t*.05,-t*.04),b=p*1.7+vec2(-t*.09,t*.07);float e=.12,a0=vnoise(a),b0=vnoise(b);n+=vec2(vnoise(a+vec2(e,0.))-a0,vnoise(a+vec2(0.,e))-a0)*.55+vec2(vnoise(b+vec2(e,0.))-b0,vnoise(b+vec2(0.,e))-b0)*.42*far;}
  for(int k=0;k<2;k++){vec2 c=p/3.1+float(k)*vec2(.47,.61),i=floor(c),f=fract(c)-.5;vec2 h=hash22(i+float(k)*17.);float s=fract(t*.16+h.x),r=length(f-(h-.5)*.3)*3.1,w=mix(1.15,.0,s);   // 水滴離水往上：漣漪往內收
   n+=normalize(f-(h-.5)*.3+1e-4)*sin((r-w)*16.)*exp(-(r-w)*(r-w)*22.)*.085*s*step(.45,h.y)*far;}
  {vec2 q=p-uPlayer.xz;float r=length(q);if(uPlayer.y<vP.y+.3&&r<3.)n+=q/max(r,.1)*sin(r*9.-t*7.)*exp(-r*1.3)*.11;}
  vec3 N=normalize(vec3(-n.x,1.,-n.y));vec2 off=n*clamp(Lw,0.,1.)*.32/max(D*.12,1.);vec2 uv=clamp(sc+off,vec2(.002),vec2(.998));
  float g2=lz(texture(uSceneD,uv).r)-zw;if(g2<.02)uv=sc,g2=gap;float L=max(g2,0.)*D/zw;
  vec3 b=texture(uSceneC,uv).rgb;b*=b;float net=pow(1.-abs(vnoise(p*1.5+n*5.+t*.13)*2.-1.),5.);b*=1.+net*1.6*exp(-L*.9);
  vec3 T=exp(-L*vec3(.62,.26,.17)*uC.w),col=b*T+uC.rgb*uC.rgb*(1.-T)*.55;
  float nv=clamp(dot(N,V),0.,1.),Fr=.07+.80*pow(1.-nv,3.2);vec3 rf=uHor*uHor*1.3;
  if(uF.z>.5){vec4 q=texture(uRefl,clamp(sc+n*vec2(.42,.62)*mix(1.,.35,far),vec2(.002),vec2(.998)));rf=mix(rf,q.rgb*q.rgb,smoothstep(.1,.8,q.a));}
  vec3 H=normalize(V+uL);float sp=pow(max(dot(N,H),0.),260.);col=mix(col,rf*1.15,Fr)+uSunC*uSunC*sp*2.2;
  float al=smoothstep(0.,.16,Lw);o=vec4(fog(sqrt(max(col,0.)),vP),al);return;}
 if(m==1){float r=length(vU.xy);if(r>1.)discard;float k=uF.w,x=abs(vU.x),ed=k*1.35-.02+.05*sin(vU.y*9.+t*2.)*k;if(x<ed&&k>.004)discard;
  float s=vnoise(vec2(vU.x*13.,vU.y*2.2-t*1.05))*.6+vnoise(vec2(vU.x*31.,vU.y*4.5-t*2.1))*.4,e=smoothstep(.13,.0,x-ed)*step(.004,k),rim=smoothstep(.72,1.,r);
  vec2 uv=clamp(sc+vec2(s-.5,.3*(s-.5))*.055,vec2(.002),vec2(.998));vec3 b=texture(uSceneC,lz(texture(uSceneD,uv).r)>zw?uv:sc).rgb;float lt=smoothstep(.46,.86,s);
  vec3 c=b*mix(vec3(1.),vec3(.55,.92,1.05),.55)+uC.rgb*uC.w*(.12+.62*lt*lt+.5*rim*rim+.9*e);o=vec4(fog(c,vP),.94);return;}
 if(m==2){float e=vU.w-t*2.6,A=vnoise(vec2(vU.z*2.1+uB.w,e*.32)),B=vnoise(vec2(vU.z*6.5+7.,e*.95)),x=abs(vU.x);
  float a=smoothstep(.30,.86,A*.62+B*.46-x*x*.42+.08)*(1.-smoothstep(.62,1.,x))*smoothstep(0.,.03,vU.y)*(1.-smoothstep(.82,1.,vU.y));
  vec3 c=(uAmb*.55+uSunC*.35)*(.75+.5*B)+uC.rgb*uC.w*(.25+.5*B);o=vec4(fog(c,vP),a*.72*clamp(gap*2.,0.,1.));return;}
 if(m==3){float r=dot(vU.xy*vec2(1.,1.),vU.xy);if(r>1.)discard;float a=(1.-r)*vU.z*clamp((D-.7)*.8,0.,1.);float g=pow(1.-r,3.);o=vec4(uC.rgb*uC.w*(.45+1.3*g),a*(.35+.6*g));return;}
 if(m==4){float r=length(vU.xy)*1.55;float d=1.-smoothstep(.985,1.,r),h=exp(-max(r-1.,0.)*5.)*(1.-smoothstep(1.25,1.55,r));vec2 q=vU.xy*1.55;
  float s=vnoise(q*1.7+3.)*.6+vnoise(q*4.1+9.)*.28+vnoise(q*11.)*.12,mr=smoothstep(.40,.66,s),lm=sqrt(max(1.-r*r,0.));
  float ph=uB.y>.01?smoothstep(.0,.10,length(q-vec2(uB.y,uB.y*.35))-1.02):1.;
  vec3 c=uC.rgb*uC.w*(1.-.34*mr)*(.72+.28*lm)*mix(.10,1.,ph);float al=max(d,h*.55*mix(.75,1.,ph));o=vec4(mix(uC.rgb*uC.w*.62,c,d),al);return;}
 {float s=vnoise(vec2(vU.z*7.+t*.05,vU.y*2.-t*.03)),a=(1.-vU.x*vU.x);a*=a*smoothstep(0.,.12,vU.y)*pow(1.-vU.y,1.4)*(.35+.9*s)*clamp(gap/2.5,0.,1.)*clamp((D-1.)/5.,0.,1.);o=vec4(uC.rgb,a*uC.w);}}`;
const A = R.aqua = { list: [], add(o) { A.list.push(Object.assign({ far: 90, n: 1, b: [0, 0, 0, 0], k: 0 }, o)); return A.list[A.list.length - 1]; }, mirror: null };
{ let p = null, vao = null, mir = false; const S4 = new Float32Array(4), MV = new Float32Array(16);
  XX.onReady(() => { p = program(VS, FS, 'rsAqua'); vao = gl.createVertexArray(); gl.bindVertexArray(vao); const v = [], N = 14; for (let j = 0; j < N; j++) for (const q of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) v.push(q[0], (j + q[1]) / N); attr(0, buf(new Float32Array(v)), 2); gl.bindVertexArray(null); }, 'rsAqua');
  const one = (o, fl) => { gl.uniform4fv(p.u('uA'), o.a); gl.uniform4fv(p.u('uB'), o.b); gl.uniform4fv(p.u('uC'), o.c); gl.uniform4f(p.u('uF'), o.m, fl ? 1 : 0, mir ? 1 : 0, o.k); const n = Math.max(1, Math.round(o.n * (o.m === 3 && qName === 'low' ? .5 : 1))); gl.drawArraysInstanced(gl.TRIANGLES, 0, o.m === 2 || o.m === 5 ? 84 : 6, n); stats.draws++; };
  const vis = o => { const e = S.cam.pos; return hyp(o.a[0] - e[0], o.a[1] - e[1], o.a[2] - e[2]) < o.far && (!o.on || o.on(e)); };
  const use = () => { gl.useProgram(p); setCommon(p); gl.bindVertexArray(vao); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.depthMask(false); S4[0] = 1 / rndW(); S4[1] = 1 / rndH(); gl.uniform4fv(p.u('uS'), S4); };
  // 水府的倒影：只畫祕境建材的遠級，縮小的一張圖；沒有水面就不畫
  XX.resolved.push(function rsAquaMirror() {
    mir = false; const w = A.list.find(o => o.m === 0 && vis(o)), rd = AQ.on && !AQ.reflDiv ? 0 : qName === 'low' ? 3.4 : qName === 'med' ? 2.6 : 2; if (!p || !w || !rd || S.refl === false || S.cam.pos[1] < w.a[1] + .05) return;
    ensureReflFB(Math.max(2, rndW() / rd | 0), Math.max(2, rndH() / rd | 0)); if (!RFL.ok) return; const v0 = VP, e0 = S.cam.pos, wl = w.a[1]; MV.set(VP); for (let k = 4; k < 8; k++) { MV[k + 8] += 2 * wl * MV[k]; MV[k] = -MV[k]; }
    try { VP = MV; S.cam.pos = [e0[0], 2 * wl - e0[1], e0[2]]; CLIPY = wl; extractPlanes(VP); gl.bindFramebuffer(gl.FRAMEBUFFER, RFL.fb); gl.viewport(0, 0, RFL.w, RFL.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.frontFace(gl.CW); stats.draws += K.draw(S.cam.pos, 140, true); use(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); for (const o of A.list) if (o.m === 4 && vis(o)) one(o, 1); mir = true; }
    finally { gl.frontFace(gl.CCW); gl.depthMask(true); gl.disable(gl.BLEND); VP = v0; S.cam.pos = e0; CLIPY = -1e9; extractPlanes(VP); gl.clearColor(0, 0, 0, 1); }
  });
  XX.drawFxLate.push(function rsAqua() {
    if (!p) return; let on = false; for (const o of A.list) { if (!vis(o)) continue; if (!on) { on = true; use(); if (mir) XX.bindTex(RFL.ct, 10); } gl.blendFuncSeparate(gl.SRC_ALPHA, o.m === 3 || o.m === 5 ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); one(o, 0); }
    if (on) { gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(null); } }); }

// ================= 共用零件 =================
// 八角（或 n 角）收分的牆／屋面：pr = [[r, y], …]；uv 貼瓦用 row
const T = R.lakeParts = {};
T.ngon = (b, n, pr, uw) => { for (let j = 0; j < pr.length - 1; j++) for (let i = 0; i < n; i++) { const a = (i - .5) / n * TAU, c = (i + .5) / n * TAU, q = (t, p) => [sin(t) * p[0], p[1], cos(t) * p[0]], [A0, B0, C0, D0] = [q(a, pr[j]), q(c, pr[j]), q(c, pr[j + 1]), q(a, pr[j + 1])]; if (uw) { const k = b.nv; b.face(A0, B0, C0, D0, 0, j * .7, 0, .8, 1); for (let v = k; v < b.nv; v++) b.i16[v * 14 + 8] /= uw; } else b.face(A0, B0, C0, D0, i * 1.7, pr[j][1], 0, .8, 1); } };
// 鐘乳石（或石筍）：從 (x, y, z) 沿 dir（−1 向下、+1 向上）長 h，根部半徑 r
T.stal = (b, lod, x, y, z, r, h, dir, sd, c) => { const n = lod >= 2 ? 5 : lod ? 8 : 12, m = lod >= 2 ? 3 : lod ? 6 : 11; b.mat(M.ROCK, c || [.92, 1.02, 1.06]); P.surf(b, (s, t) => { const a = s * TAU, q = Math.pow(1 - t, .62) * (1 - .16 * sin(t * 17 + sd) * (1 - t)) * (1 + .13 * sin(a * 3 + sd) + .08 * sin(a * 7 + sd * 3)), k = r * (t < .12 ? 1 + (.12 - t) * 4 : 1) * q + .02; return [x + cos(a) * k + t * t * .25 * sin(sd), y + dir * t * h, z + sin(a) * k + t * t * .25 * cos(sd * 1.7), a * r, t * h]; }, n, m, dir > 0, (s, t) => .55 + .45 * t); };
// 石燈：幢身、燈室、蓮蓋；col = 冷火
T.lantern = (b, lod, x, y, z, s, col) => { b.push(x, y, z); const n = lod ? 6 : 8, st = [.86, .92, .94]; if (lod === 3) { b.mat(M.STONE); b.box(0, 0, 0, .5 * s, 1.75 * s, .5 * s); b.pop(); return; }
  b.mat(M.STONE, st); if (lod >= 2) { b.box(0, 0, 0, .26 * s, 1.0 * s, .26 * s); b.tbox(0, 1.42 * s, 0, .62 * s, .62 * s, .1, .1, .42 * s, {}); b.mat(M.GLOW, col); b.box(0, 1 * s, 0, .34 * s, .42 * s, .34 * s); b.pop(); return; }
  b.lathe(0, 0, 0, [[.36, 0], [.36, .12], [.28, .16], [.30, .22], [.17, .30], [.13, .55], [.17, .84], [.31, .94], [.33, 1.02], [.0, 1.02]].map(q => [q[0] * s, q[1] * s]), n); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.box(cos(a) * .25 * s, 1.0 * s, sin(a) * .25 * s, .07 * s, .42 * s, .07 * s); }
  b.lathe(0, 1.40 * s, 0, [[.20, 0], [.46, .02], [.47, .07], [.30, .16], [.13, .28], [.08, .34], [.12, .40], [.06, .49], [0, .52]].map(q => [q[0] * s, q[1] * s]), n); b.mat(M.GLOW, col); b.lathe(0, 1.05 * s, 0, [[.05, 0], [.14, .07], [.12, .18], [.04, .30], [0, .33]].map(q => [q[0] * s, q[1] * s]), 6); b.pop(); };
T.BLUE = [.42, 1.15, 1.98];

// ================= 位置 =================
const I = LY.lake.isle, CX = O.x - I.u, CZ = O.z + I.v, Y = O.y, GX = .9, GH = 2.72, GR = 2.5;             // GX 月門平面、GH 圓心離水、GR 門洞半徑（以小島圓心為原點，+x 往湖心）
const at = (b, lod, f, yaw) => { b.push(CX, Y, CZ, yaw || 0); f(b, lod); b.pop(); }, add = (x, z, k, fn, o) => K.add(Object.assign({ x: CX + x, z: CZ + z, k: 'lk_' + k, fn: (b, l) => at(b, l, fn) }, o));
const GREEN = [.40, .52, .30], ST = [.90, .94, .92], OLD = [.72, .78, .74];

// ================= 鐘乳岩山 =================
const PK = [[8.6, -.6, 7.4, 23], [6.2, -8.4, 4.4, 13.5], [7.4, 7.6, 5.0, 17], [13.2, 4.4, 5.2, 11.5], [12.4, -6.4, 4.6, 9], [2.4, -13.4, 2.3, 6.4], [3.2, 13.4, 2.2, 5.2], [15.8, -1.5, 3.4, 6]];
const rock = (x, h, z) => {                                                                     // > 0 為石
  let e = 0; for (const p of PK) { const u = clamp(h / p[3], 0, 1.4), r = p[2] * (1 - .58 * u * u - .24 * Math.pow(u, 7)), v = Math.min(r - hyp(x - p[0], (z - p[1]) * .92), (p[3] - h) * .8); e += Math.exp(v * 1.5); }
  let v = Math.log(e + 1e-9) / 1.5; v += (vn(x * .85 + 3, z * .85 + 8) - .5) * 2.3 + n3(x * .33, h * .42, z * .33) * 2.5 + n3(x * .9, h * 1.1, z * .9) * .9 - 1.0 * Math.exp(-(h - .3) * (h - .3) * 1.4);
  if (x < 2.2) v = Math.min(v, x - .55 + Math.max(0, Math.abs(z) - 5.4) * .75 + Math.max(0, h - 7.6) * .55);          // 門面：石匠修平過
  const t = x < 7 ? hyp(z, Math.max(h - GH, GH - 1.6 - h, 0) || h - GH) - GR - .35 : 9, a = hyp((x - 8.2) / 4.9, z / 4.3, (h - 1.4) / 5.2); return Math.min(v, t + n3(x, h, z) * .5, (a - 1) * 4 + n3(x * .7, h * .7, z * .7) * 1.2);
};
const topY = (x, z) => { for (let h = 24; h > -3; h -= .3) if (rock(x, h, z) > 0) return h; return -9; };
const CL = [R.lamp({ x: CX + 6.2, y: Y + 1.2, z: CZ + 2.6, R: 8, k: 1.5, h: .3, c: [.35, .85, 1], cool: true, ck: 0 }), R.lamp({ x: CX + 9.8, y: Y + 2.6, z: CZ - 1.6, R: 9, k: 1.8, h: .5, c: [.35, .85, 1], cool: true, ck: 0 })];
R.skin({ name: 'lk_rock', open: true, cell: .84, x0: CX - 3, x1: CX + 21, z0: CZ - 17, z1: CZ + 17, y0: Y - 4.5, y1: Y + 24.5, seed: 71, lamps: CL,
  col: (x, z) => (hyp(x - CX - 8, z - CZ) < 19 && x > CX - 1.5 ? {} : null), f: (x, y, z) => rock(x - CX, y - Y, z - CZ),
  tint: (x, y, z, nx, ny, nz) => { const h = y - Y, s = .98 + (vn(x * 1.1 + z * .4, z * 1.1) - .5) * .5 + n3(x * .4, y * .2, z * .4) * .3, wet = 1 - sst(.1, 1.3, h + n3(x, y, z) * .8), m = sst(.25, .75, ny + n3(x * .5, y * .5, z * .5) * .7) * sst(.8, 2.4, h), c = [.98, 1.0, .96].map(v => v * s * (1 - .5 * wet)); return [lerp(c[0], .46 * s, m * .85), lerp(c[1], .66 * s, m * .85), lerp(c[2], .32 * s, m * .85)]; },
  ao: (x, y, z, nx, ny, nz) => clamp(.80 + n3(x * .6, y * .6, z * .6) * .75 - (ny < -.35 ? .3 : 0), .2, 1) });
// 山上的松與藤、門楣的鐘乳、洞裡的石筍
add(7, 0, 'stal', (b, lod) => { const r = P.rng(.317); if (lod === 3) return;
  for (let i = 0; i < 26; i++) { const z = (r() - .5) * 21, x = .2 + r() * 2.6, h0 = 6 + r() * 7; if (Math.abs(z) < 4.6 && h0 < 9.2) continue; let h = h0; while (h > 2 && rock(x, h, z) > 0) h -= .25; if (h < h0 - 5 || h < 2) continue; let g = h; while (g < h + 3 && rock(x, g, z) <= 0) g += .2; if (g > h + 2.8) continue; T.stal(b, lod, x + .25, g + .5, z, .22 + r() * .22, 1.2 + r() * 2.1, -1, i * 2.1); }
  for (let i = 0; i < 15; i++) { const a = r() * TAU, d = 1.6 + r() * 2.2, x = 8.4 + cos(a) * d * 1.05, z = sin(a) * d; T.stal(b, lod, x, 6.6 - d * .5, z, .20 + r() * .16, 1 + r() * 2.0, -1, i * 1.7, [.86, 1.06, 1.16]); }
  for (const [x, z, h, q] of [[8.3, 3.0, 2.2, .5], [10.2, 2.4, 3.4, .6], [10.8, -.6, 2.6, .55], [9.6, -2.9, 2.9, .5], [6.9, -3.2, 1.3, .36], [6.6, 3.3, 1.0, .3]]) T.stal(b, lod, x, .1, z, q, h, 1, h * 3, [.80, 1.05, 1.16]);
  b.mat(M.GLOW, T.BLUE, .8); for (const [x, z, h] of [[8.9, 1.1, .75], [9.3, -.5, 1.05], [8.4, -1.6, .55], [9.7, .7, 1.35]]) b.tbox(x, .35, z, .26, .26, .02, .02, h, { skip: 0 }); }, { solid: false });
add(9, 0, 'stalCol', (b, lod) => { if (lod < 3) return; b.mat(M.ROCK); for (const [x, z, h, q] of [[8.3, 3.0, 2.2, .5], [10.2, 2.4, 3.4, .6], [10.8, -.6, 2.6, .55], [9.6, -2.9, 2.9, .5], [9.2, .2, 1, .6]]) b.box(x, 0, z, q * 1.3, h * .7, q * 1.3); });
{ const spots = [[6.6, -8.8, 1.1], [4.2, 6.6, 1.0], [10.5, 9.0, .9], [13.4, 2.2, .95], [3.4, -13.2, .6], [12.4, -6.2, .8], [7.2, 2.8, .85], [9.5, -3.5, .9]];
  for (const [i, [x, z, s]] of spots.entries()) add(x, z, 'pine', (b, lod) => { if (lod === 3) return; const y = topY(x, z) - .3, r = P.rng(.1 + i * .117), dx = (x - 8) * .10 + (r() - .5) * .6, dz = z * .09 + (r() - .5) * .5; let p = [x, y, z]; b.mat(M.BARK, [.8, .74, .68]); const pts = [p]; for (let k = 1; k <= 4; k++) { const q = [x + dx * k * .62 * s + sin(k * 2 + i) * .22, y + k * .82 * s, z + dz * k * .62 * s + cos(k * 1.7 + i) * .22]; b.pole(p, q, .17 * s * (1.2 - k * .2), .17 * s * (1 - k * .2), lod ? 5 : 7, 0); pts.push(p = q); }
    for (let k = 0; k < (lod >= 2 ? 3 : 6); k++) { const q = pts[1 + k % 4] || p, a = r() * TAU, d = (.5 + r() * .8) * s, c = [q[0] + cos(a) * d, q[1] + .25 + r() * .3, q[2] + sin(a) * d]; if (lod < 2) { b.mat(M.BARK, [.8, .74, .68]); b.pole(q, c, .06 * s, .03 * s, 4, 0); } P.foliage(b, lod, [c[0], c[1] + .1, c[2], .95 * s, .30 * s, .85 * s], [.17 + r() * .05, .27 + r() * .06, .13]); } }, { solid: false });
  add(5, 0, 'vines', (b, lod) => { if (lod >= 2) return; const r = P.rng(.773); for (let i = 0; i < (lod ? 16 : 30); i++) { const z = (r() - .5) * 20, x0 = 3.4 + r() * 3, h = topY(x0, z); if (h < 7) continue; let x = x0, y = h; const l = 2 + r() * 4, c = [.20 + r() * .08, .32 + r() * .1, .13]; let p = null; for (let k = 0; k < 9; k++) { y -= l / 9; while (x > -.2 && rock(x, y, z) > -.05) x -= .12; const q = [x - .06, y, z + sin(k * 1.3 + i) * .12]; if (Math.abs(z) < 4 && y < 7.9) break; if (p) { b.mat(M.BARK, [.5, .6, .35]); b.pole(p, q, .018, .015, 3, 0); for (let j = 0; j < 3; j++) { const a = r() * TAU, s = .10 + r() * .08; b.mat(M.LEAF, c).aux(30); b.face([q[0] - s, q[1], q[2] - s * cos(a)], [q[0], q[1] - s * .8, q[2]], [q[0] + s * .2, q[1] - s * .2, q[2] + s * cos(a)], [q[0], q[1] + s * .6, q[2]]); } } p = q; } } }, { solid: false }); }

// ================= 月洞門 =================
add(GX, 0, 'gate', (b, lod) => {
  b.push(GX, GH, 0, -PI / 2, PI / 2); const n = lod === 0 ? 56 : lod === 1 ? 32 : 18; b.mat(M.STONE, ST).seed(9);
  b.lathe(0, 0, 0, lod >= 2 ? [[GR, -.9], [GR, .42], [3.4, .42], [3.4, -.9]] : [[GR, -.9], [GR, .34], [GR + .10, .48], [GR + .42, .50], [GR + .46, .42], [GR + .68, .42], [GR + .74, .50], [GR + .90, .46], [GR + .94, .30], [GR + .94, -.9]], n);
  if (lod < 2) { b.mat(M.STONE, [1.06, 1.12, 1.12]); F.scroll(b, GR + .26, .49, 13, .095, .05, .032, lod ? 6 : 10); b.mat(M.BRONZE, [.55, .95, .88]); F.bead(b, GR + .57, .42, .08, .04, n); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.lathe(sin(a) * (GR + .82), .46, cos(a) * (GR + .82), [[.09, 0], [.08, .04], [0, .06]], 8); } }
  b.pop();
  b.push(0, 0, 0, -PI / 2); b.mat(M.STONE, OLD); b.box(0, -.1, -GX + .72, 8.6, .52, 1.5, { ch: .05 }); b.box(0, -.1, -GX + 1.7, 7.4, .36, .7, { ch: .04 });                // 門前石階（門面朝岸）
  for (const s of [-1, 1]) { const x = s * 4.05, z = .55; b.mat(M.STONE, ST); b.box(x, 0, z, .95, .82, .95, { ch: .05 }); b.mat(M.STONE, [.80, .86, .85]); if (lod >= 2) b.box(x, .8, z, .5, 6.1, .5); else { b.pole([x, .8, z], [x, 6.95, z], .30, .26, lod ? 8 : 14, 0); b.mat(M.STONE, [1, 1.05, 1.04]); for (let k = 0; k < (lod ? 16 : 34); k++) { const t = k / (lod ? 16 : 34), a = t * TAU * 1.9 + (s > 0 ? 0 : PI), u = t + 1 / (lod ? 16 : 34), c = u * TAU * 1.9 + (s > 0 ? 0 : PI); b.pole([x + sin(a) * .31, 1.1 + t * 5.2, z + cos(a) * .31], [x + sin(c) * .31, 1.1 + u * 5.2, z + cos(c) * .31], .085 * (1 - t * .5), .085 * (1 - u * .5), 5, 0); }
      b.lathe(x, 6.75, z, [[.27, 0], [.40, .10], [.42, .22], [0, .22]], lod ? 8 : 12); } }
  b.mat(M.STONE, ST); b.box(0, 6.95, .55, 9.5, .44, .52, { ch: .04, skip: 0 }); if (lod < 2) for (let i = 0; i < 5; i++) P.dougong(b, lod, (i - 2) * 1.85, 7.38, .55, .95, [.62, .72, .70]);
  P.roof(b, lod, { kind: 'xie', hw: 4.5, hd: .95, ov: 1.0, ovx: .85, cy: 7.95, rh: 1.75, up: .62, rich: 1, sd: 7, tint: [.52, .86, .84], rtint: [.60, .80, .80], wood: [.62, .60, .56] });
  b.push(0, 6.52, 1.02, 0, -.16); b.mat(M.PLANK, [.36, .46, .50]); b.box(0, -.48, 0, 3.7, .98, .10, { ch: .02, skip: 0 }); b.mat(M.BRONZE, [1.0, .95, .78]); for (const s of [-1, 1]) { b.box(0, s * .49 - .045, .02, 3.86, .09, .14, { skip: 0 }); b.box(s * 1.86, -.5, .02, .09, 1.0, .14, { skip: 0 }); } if (lod < 2) { b.mat(M.BRONZE, [1.5, 1.35, .95]); b.lamp(.25); txt(b, '鐘乳水府', 0, 0, .062, .74, { n: lod ? 24 : 40, gap: 1.14 }); b.lamp(0); } b.pop(); b.pop();
});
const curtain = A.add({ m: 1, a: [CX + GX + .05, Y + GH, CZ, GR + .05], b: [-PI / 2, 0, 0, 0], c: [.45, .85, 1, .8], far: 130, on: e => e[0] < CX + 12 });
A.add({ m: 3, a: [CX + 5, Y + .05, CZ, 21], b: [.62, 13, .032, 3], c: [.72, .92, 1, .55], n: 150, far: 75 });                         // 岩山四周，水滴慢慢往上
A.add({ m: 2, a: [CX + .7, Y - .05, CZ - 7.6, .75], b: [-PI / 2, 9.5, .6, 2], c: [.5, .8, .95, .10], far: 120 }); A.add({ m: 2, a: [CX + .9, Y - .05, CZ + 7.9, .6], b: [-PI / 2, 11, 1.0, 5], c: [.5, .8, .95, .10], far: 120 });

// ================= 小島：石坪、馱碑的贔屭、逆滴泉 =================
add(-5, 0, 'court', (b, lod) => { if (lod === 3) return; const y = I.h + .02, c = [.80, .86, .84]; b.push(-5.2, 0, 0); const n = lod === 0 ? 48 : lod === 1 ? 32 : 18; for (const [r0, r1, k] of [[1.5, 2.6, .98], [2.6, 3.8, 1.04], [3.8, 5.0, .95]]) { b.mat(M.FLAG, c.map(v => v * k)).aux(0).seed(r0 * 20); F.ring(b, r0, r1, y, n); } b.mat(M.STONE, [.55, .64, .68]); F.ring(b, 1.3, 1.5, y + .004, n); F.ring(b, 5.0, 5.3, y + .004, n); b.mat(M.STONE, [.98, 1.04, 1.04]); F.ring(b, 0, 1.3, y, n); if (lod < 2) { F.petals(b, .25, 1.28, y, 10, .05, .024, lod ? 6 : 11); F.scroll(b, 5.15, y, 22, .09, .04, .022, lod ? 5 : 9); } b.pop();
  if (lod === 0) { const r = P.rng(.51); for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 1.6 + r() * 5.5, x = -5.2 + cos(a) * d, z = sin(a) * d; if (Math.abs(z) < 1.6) continue; for (let k = 0; k < 4; k++) { const g = r() * TAU, s = .05 + r() * .06; b.mat(M.LEAF, [.22, .32 + r() * .08, .14]).aux(26); b.tri([x + cos(g) * .02, y - .02, z + sin(g) * .02], [x - cos(g) * .02, y - .02, z - sin(g) * .02], [x + sin(g) * s, y + .09 + r() * .14, z + cos(g) * s]); } } } }, { solid: false });
// 雕像：平滑併起來的球，格子細
const blob = (list, k) => (x, y, z) => { let e = 0; for (const p of list) { const rx = p[3], d = hyp((x - p[0]) / rx, (y - p[1]) / (p[4] || rx), (z - p[2]) / (p[5] || rx)); e += Math.exp(-(d - 1) * Math.min(rx, p[4] || rx) * k); } return Math.log(e + 1e-12) / k; };
const statue = (px, pz, r, h, list, cell, det) => { const f0 = blob(list, 11), x0 = CX + px, z0 = CZ + pz, y0 = Y + I.h; R.skin({ name: 'lk_beast', open: true, cell, x0: x0 - r, x1: x0 + r, z0: z0 - r, z1: z0 + r, y0: y0 - .4, y1: y0 + h, mat: M.STONE, seed: 5, col: (x, z) => (Math.abs(x - x0) < r && Math.abs(z - z0) < r ? {} : null), f: (x, y, z) => f0(x - x0, y - y0, z - z0) + (det ? det(x - x0, y - y0, z - z0) : 0), tint: (x, y, z, nx, ny) => { const m = sst(.3, .8, ny + n3(x * 2, y * 2, z * 2) * .8) * .6, s = .9 + n3(x * 1.7, y * 1.7, z * 1.7) * .5; return [lerp(.92, .50, m) * s, lerp(.98, .68, m) * s, lerp(.95, .42, m) * s]; }, ao: (x, y, z, nx, ny) => clamp(.62 + .3 * ny + sst(0, .8, y - y0) * .2, .25, 1) }); };
{ const S1 = [0, 6.6]; S1[0] = -6.2;                                                                                        // 贔屭：頭朝岸
  statue(S1[0], S1[1], 2.7, 2.6, [[.1, .62, 0, 1.35, .52, .98], [.1, .92, 0, 1.0, .42, .74], [-1.35, .85, 0, .42, .36, .36], [-1.75, 1.15, 0, .36, .34, .30], [-2.08, 1.28, 0, .40, .27, .27], [-2.34, 1.18, 0, .24, .17, .22], [-1.86, 1.52, .2, .10], [-1.86, 1.52, -.2, .10], [-1.6, 1.62, .27, .10], [-1.6, 1.62, -.27, .10], [-.75, .28, .95, .38, .34, .32], [-.75, .28, -.95, .38, .34, .32], [.95, .26, .9, .36, .32, .32], [.95, .26, -.9, .36, .32, .32], [1.5, .55, 0, .28, .2, .2], [1.85, .42, .12, .2, .14, .14]], .2, (x, y, z) => (y > .75 && x > -1 ? .035 * Math.sign(sin(x * 7.4) * sin(z * 7.4)) : 0));
  add(S1[0], S1[1], 'stele', (b, lod) => { b.push(S1[0] + .15, I.h + 1.18, S1[1], -PI / 2); b.mat(M.STONE, [.74, .82, .84]); b.box(0, 0, 0, 1.25, 2.55, .34, { ch: .03 }); b.mat(M.STONE, ST); b.tbox(0, 2.52, 0, 1.45, .5, 1.05, .40, .62, { skip: 0 }); if (lod < 2) { b.lathe(0, 3.1, 0, [[.34, 0], [.28, .10], [.10, .16], [0, .18]], 10); b.mat(M.STONE, [.55, .62, .64]); for (const s of [-1, 1]) { b.box(s * .52, .15, .175, .04, 2.25, .02, { skip: 0 }); b.box(0, s > 0 ? 2.38 : .13, .175, 1.08, .04, .02, { skip: 0 }); } b.mat(M.STONE, [.22, .30, .34]); txt(b, '水往高處', .25, 1.27, .178, .40, { v: 1, n: 28, gap: 1.22 }); txt(b, '心歸止處', -.25, 1.27, .178, .40, { v: 1, n: 28, gap: 1.22 }); } b.pop(); });
  // 盤柱小蛟：守另一邊，口銜水珠
  const S2 = [-6.2, -6.6], C = []; for (let i = 0; i < 44; i++) { const t = i / 43, a = t * TAU * 2.35 + .6, r = lerp(1.15, .52, sst(0, .9, t)); C.push([cos(a) * r, .16 + t * 2.15, sin(a) * r, lerp(.10, .30, sst(0, .35, t)) * (t > .85 ? .92 : 1)]); }
  const hd = C[43]; C.push([-.75, 2.62, 0, .34, .30, .27], [-1.08, 2.66, 0, .32, .20, .22], [-1.38, 2.58, 0, .20, .13, .17], [(hd[0] - .6) / 2, 2.5, hd[2] / 2, .30], [-.62, 2.95, .17, .09, .22, .08], [-.62, 2.95, -.17, .09, .22, .08], [-.40, 3.12, .22, .10, .10, .07], [-.40, 3.12, -.22, .10, .10, .07], [0, .1, 0, 1.55, .26, 1.55], [0, 1.0, 0, .5, 1.3, .5]);
  statue(S2[0], S2[1], 1.8, 3.6, C, .17); add(S2[0], S2[1], 'pearl', (b, lod) => { if (lod === 3) return; b.mat(M.GLOW, T.BLUE); b.lathe(S2[0] - 1.72, I.h + 2.32, S2[1], [[0, 0], [.11, .04], [.16, .16], [.11, .28], [0, .32]], 10); }, { solid: false });
  R.lamp({ x: CX + S2[0] - 1.72, y: Y + I.h + 2.5, z: CZ + S2[1], R: 4, k: .8, h: .16, c: [.4, .85, 1] }); }

// ================= 長堤：石板、望柱、石燈 =================
const PTS = LY.lake.way.p.map(q => [O.x - q[0] - CX, q[1] - I.v]).concat([[-11.4, 0]]), wy = LY.lake.way.h;
{ const seg = (i, fn) => { const a = PTS[i], c = PTS[i + 1], l = hyp(c[0] - a[0], c[1] - a[1]); return [a, l, Math.atan2(c[0] - a[0], c[1] - a[1])]; };
  for (let i = 0; i < PTS.length - 1; i++) { const [a, l, yaw] = seg(i), n = Math.round(l / 1.15), mx = (a[0] + PTS[i + 1][0]) / 2, mz = (a[1] + PTS[i + 1][1]) / 2;
    add(mx, mz, 'way', (b, lod) => { b.push(a[0], 0, a[1], yaw); const r = P.rng(.2 + i * .13); if (lod >= 2) { b.mat(M.ASHLAR, OLD).aux(2); b.box(0, -1.6, l / 2, 4.7, 1.6 + wy + .03, l + .4, { skip: 4 }); }
      else { b.mat(M.ASHLAR, OLD).aux(2); b.box(0, -1.6, l / 2, 4.5, 1.5 + wy, l + .5); for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const w = 1.1 + r() * .35, z = (k + .5) * l / n, t = .82 + r() * .3, dy = (r() - .5) * .035; b.mat(M.STONE, [.86 * t, .91 * t, .88 * t]).seed(r() * 255); b.push(s * (w + (2.24 - w) / 2 - w / 2 + .1) - s * .1 + s * .0, wy - .1 + dy, z, (r() - .5) * .04, (r() - .5) * .02, (r() - .5) * .02); b.box(0, 0, 0, 2.2 - .03 - r() * .05, .16, l / n - .035, { ch: .025 }); b.pop(); } b.mat(M.STONE, [.66, .74, .72]); for (const s of [-1, 1]) for (let k = 0; k < n / 2; k++) if (r() > .12) b.box(s * 2.3, wy - .5, (k * 2 + 1) * l / n, .34, .62 + r() * .05, 2 * l / n - .05, { ch: .04 }); }
      b.pop(); });
    add(mx, mz, 'posts', (b, lod) => { b.push(a[0], 0, a[1], yaw); const r = P.rng(.61 + i * .17), m = Math.floor(l / 2.3); for (const s of [-1, 1]) { let pv = null; for (let k = 0; k <= m; k++) { const z = .35 + k * (l - .7) / m, no = r() < .2 || i === 1 && s > 0 && z > 1.2 && z < 9, lean = no ? 0 : (r() - .5) * .12; const lampy = k % 3 === 1 && !no; if (no) { if (lod < 2 && i !== 1) { b.mat(M.STONE, OLD); b.box(s * 2.3, wy, z, .26, .16 + r() * .2, .26, { ch: .03 }); } pv = null; continue; } b.push(s * 2.3, wy, z, 0, 0, lean); if (lampy) T.lantern(b, lod, 0, .02, 0, .82, T.BLUE); else { b.mat(M.STONE, ST); b.box(0, 0, 0, .24, .86, .24, { ch: .025 }); if (lod < 2) b.lathe(0, .86, 0, [[.09, 0], [.15, .05], [.16, .12], [.08, .22], [.02, .30], [0, .31]], lod ? 6 : 9); } b.pop(); if (pv !== null && r() > .3) { const L0 = z - pv - .24; b.mat(M.STONE, [.80, .87, .85]); b.box(s * 2.3, wy + .52, (z + pv) / 2, .13, .14, L0, { ch: .02, skip: 0 }); if (lod < 2) { b.box(s * 2.3, wy + .06, (z + pv) / 2, .10, .34, L0, { ch: .02 }); } } pv = z; } } b.pop(); });
    const m = Math.floor(l / 2.3), r = P.rng(.61 + i * .17), c = cos(yaw), s0 = sin(yaw); for (const s of [-1, 1]) for (let k = 0; k <= m; k++) if (k % 3 === 1) { const z = .35 + k * (l - .7) / m; if (i === 1 && s > 0 && z > 1.2 && z < 9) continue; R.lamp({ x: CX + a[0] + c * s * 2.3 + s0 * z, y: Y + wy + 1.0, z: CZ + a[1] - s0 * s * 2.3 + c * z, R: 4.5, k: .7, h: .15, c: [.42, .82, 1] }); } } }
// 岸邊的石坊：三柱還立著，一根斷在水裡
{ const u = LY.lake.shore[0] + 4.5, gx = O.x - u - CX; add(gx, 0, 'arch', (b, lod) => { const g = Math.min(hAt(CX + gx, CZ - 3), hAt(CX + gx, CZ + 3)) - Y - .25; b.push(gx, g, 0, -PI / 2); for (const x of [-4.6, -2.7, 2.7]) { const h = Math.abs(x) > 4 ? 3.9 : 5.2; b.mat(M.STONE, OLD); b.box(x, 0, 0, .92, .85, 1.3, { ch: .06 }); b.mat(M.STONE, ST); b.box(x, .8, 0, .52, h, .52, { ch: .05 }); if (lod < 2) { for (const s of [-1, 1]) b.tbox(x, .8, s * .52, .34, .5, .30, .12, 1.0, {}); b.lathe(x, .8 + h, 0, [[.30, 0], [.34, .10], [.20, .22], [.24, .34], [.08, .56], [0, .60]], lod ? 6 : 10); } }
    b.mat(M.STONE, OLD); b.box(4.6, 0, 0, .92, .85, 1.3, { ch: .06 }); b.push(4.6, .8, 0, .2, .05, -.04); b.mat(M.STONE, ST); b.tbox(0, 0, 0, .52, .52, .5, .5, 1.05, {}); b.tbox(.08, 1.05, .05, .5, .5, .2, .3, .35, {}); b.pop();
    b.mat(M.STONE, ST); b.box(0, 5.15, 0, 6.6, .52, .42, { ch: .04, skip: 0 }); b.box(0, 4.1, 0, 5.2, .36, .34, { ch: .04, skip: 0 }); b.box(-3.65, 3.65, 0, 2.3, .36, .32, { ch: .04, skip: 0 }); b.mat(M.STONE, [.58, .66, .68]); b.box(0, 4.44, 0, 2.6, .74, .22, { skip: 0 }); if (lod < 2) { b.mat(M.STONE, [1.25, 1.3, 1.25]); for (const s of [0, PI]) { b.push(0, 0, 0, s); txt(b, '鏡月止心', 0, 4.81, .115, .54, { n: lod ? 20 : 32, gap: 1.1 }); b.pop(); } b.mat(M.STONE, OLD); for (const s of [-1, 1]) for (const x of [-1.75, 1.75]) b.box(x, 4.5, s * .1, .55, .55, .1, { ch: .03, skip: 0 }); }
    b.push(0, 5.65, 0); P.roof(b, lod, { kind: 'gable', hw: 3.2, hd: .32, ov: .42, ovx: .35, cy: 0, rh: .5, sd: 4, tint: [.55, .86, .84] }); b.pop(); b.pop(); }); 
  add(gx + 6, 5.4, 'fallen', (b, lod) => { const y = Math.max(hAt(CX + gx + 6, CZ + 5.4) - Y, -.5); b.push(gx + 6, y - .05, 5.4, 1.1, .10, .05); b.mat(M.STONE, OLD); b.beam([0, .22, -1.9], [0, .30, 1.9], .5, .5, { ch: .05 }); if (lod < 2) b.lathe(0, .1, 2.35, [[.05, 0], [.30, .08], [.32, .25], [.12, .44], [0, .46]], 8); b.pop(); }); }

// ================= 半沉的水榭 =================
{ const px = -19.4, pz = 7.7, H = 3.3; add(px, pz, 'pav', (b, lod) => {
    b.push(px, .16, pz, .10, .165, -.055); const S0 = 3.2; b.mat(M.ASHLAR, OLD).aux(2); b.box(0, -4.6, 0, S0 * 2, 4.45, S0 * 2); b.mat(M.STONE, ST); b.box(0, -.2, 0, S0 * 2 + .3, .28, S0 * 2 + .3, { ch: .05 }); if (lod < 2) { b.mat(M.FLAG, [.72, .80, .77]).aux(1); b.face([-S0, .086, S0], [S0, .086, S0], [S0, .086, -S0], [-S0, .086, -S0]); }
    const q = 2.55, RD = [1.0, .62, .52]; for (const x of [-q, q]) for (const z of [-q, q]) if (!(x > 0 && z > 0)) P.column(b, lod, x, .08, z, H, .19, RD, { m: M.LACQ });
    b.mat(M.STONE, ST); b.box(q, .08, q, .62, .16, .62); b.mat(M.LACQ, RD); b.pole([q, .2, q], [q + .06, 1.15, q + .04], .19, .17, 8, 2);                          // 斷柱
    b.mat(M.WOOD, [.62, .52, .44]); for (const s of [-q, q]) { b.box(0, .08 + H - .34, s, q * 2 + .5, .32, .20, { ch: .02, skip: 0 }); b.box(s, .08 + H - .34, 0, .20, .32, q * 2 + .5, { ch: .02, skip: 0 }); }
    if (lod < 2) { for (const [x, z] of [[-q, -q], [q, -q], [-q, q], [0, -q], [-q, 0]]) P.dougong(b, lod, x, .08 + H, z, .62, [.42, 1.5, 1.4]); b.push(-q, .1, -q + .2, -PI / 2); P.rail(b, lod, q * 2 - .5, 0, .62, [.95, .60, .50], { m: M.LACQ }); b.pop(); b.push(q, .1, -q + .2, -PI / 2); P.rail(b, lod, 2.2, 0, .62, [.95, .60, .50], { m: M.LACQ }); b.pop(); }
    P.roof(b, lod, { kind: 'skirt', hw: q, hd: q, iw: 1.75, id: 1.75, ov: 1.05, cy: .08 + H + .36, rh: .95, up: .42, sd: 11, tint: [.50, .84, .80], rtint: [.6, .8, .78], wood: [.6, .54, .48] });
    b.mat(M.LACQ, RD); b.box(0, H + 1.3, 0, 3.4, .75, 3.4, { skip: 12 }); if (lod < 2) for (let i = 0; i < 4; i++) { b.push(0, H + 1.38, 0, i * PI / 2); P.lattice(b, lod, -1.5, 0, 1.71, 3.0, .55, 1, [.62, .56, .48], .1); b.pop(); }
    P.roof(b, lod, { kind: 'xie', hw: 1.7, hd: 1.7, ov: .95, cy: H + 2.05, rh: 1.75, up: .5, sd: 12, tint: [.50, .84, .80], rtint: [.6, .8, .78], wood: [.6, .54, .48] });
    if (lod < 2) { b.mat(M.STONE, [.86, .94, .94]); b.lathe(-.5, .08, -.7, [[.34, 0], [.30, .08], [.15, .16], [.14, .5], [.30, .62], [.62, .66], [.62, .74], [0, .75]], lod ? 8 : 14); b.lathe(.55, .08, -1.2, [[.18, 0], [.24, .12], [.24, .28], [.18, .40], [0, .40]], 8); b.push(.7, .22, .3, .4, 1.45); b.lathe(0, 0, 0, [[.18, 0], [.24, .12], [.24, .28], [.18, .40], [0, .40]], 8); b.pop(); P.vase(b, -.4, .83, -.75, .8, P.CER.green); P.lantern(b, lod, 0, H - .55, 0, .24, T.BLUE, { cord: .5 }); } else b.box(-.5, .08, -.7, .8, .7, .8);
    b.pop(); });
  R.lamp({ x: CX + px - .1, y: Y + H - .4, z: CZ + pz - .5, R: 6, k: .9, h: .2, c: [.42, .82, 1] });
  add(px + 1, pz - 4.35, 'step', (b, lod) => { b.push(px + .6, 0, pz - 4.2, .1); b.mat(M.STONE, OLD); b.box(0, -1.2, 0, 2.2, 1.78, 1.5, { ch: .05 }); b.pop(); });
  // 蘆葦、水草、落在水裡的瓦樑
  for (const [k, cx, cz, rx, rz, n] of [[0, px + 1.5, pz + 4.6, 4.2, 1.5, 1], [1, px - 5, pz + 1, 1.4, 3, .7], [2, 4, -12.5, 3.2, 2, .8], [3, -9, 9.5, 3, 1.6, .8], [4, -30, -4.8, 4, 1.4, .8], [5, -9.4, -9.6, 2.4, 1.6, .7]]) add(cx, cz, 'reed', (b, lod) => { if (lod === 3) return; const r = P.rng(.09 + k * .13), m = Math.round(n * (lod === 0 ? 150 : lod === 1 ? 70 : 22)); for (let i = 0; i < m; i++) { const a = r() * TAU, d = Math.sqrt(r()), x = cx + cos(a) * d * rx, z = cz + sin(a) * d * rz, g = hAt(CX + x, CZ + z) - Y; if (g > .5 || g < -2.6) continue; const h = 1.0 + r() * 1.1, w = .025 * (lod >= 2 ? 3 : lod ? 1.6 : 1), t = r() * TAU, l = .15 + r() * .4, c = .75 + r() * .5; b.mat(M.LEAF, [.30 * c, .36 * c, .15 * c]).aux(40); const X = cos(t), Z = sin(t); b.face([x - Z * w, g, z + X * w], [x + Z * w, g, z - X * w], [x + X * l * .35 + Z * w, h * .6, z + Z * l * .35 - X * w], [x + X * l * .35 - Z * w, h * .6, z + Z * l * .35 + X * w]); b.tri([x + X * l * .35 - Z * w, h * .6, z + Z * l * .35 + X * w], [x + X * l * .35 + Z * w, h * .6, z + Z * l * .35 - X * w], [x + X * l, h, z + Z * l]); if (i % 5 === 0 && lod < 2) { b.mat(M.CLOTH, [.42, .27, .16]).aux(0); b.pole([x, h * .75, z], [x + X * .05, h * .75 + .22, z + Z * .05], .028, .024, 5, 3); } } }, { solid: false });
  add(px + 4, pz + 3.6, 'wreck', (b, lod) => { if (lod >= 2) return; b.mat(M.LACQ, [.8, .5, .42]); b.pole([px + 3.6, -.25, pz + 2.6], [px + 5.8, .18, pz + 4.4], .17, .15, 8, 3); b.mat(M.WOOD, [.5, .45, .40]); b.beam([px + 2.8, -.2, pz + 4.6], [px + 4.9, .10, pz + 3.8], .14, .20); }, { solid: false }); }

// ================= 入境 =================
R.entrance('shui', { r: 4.2, label: '月門・鐘乳水府', dur: 3.2, fade: '#bfe6f2', walk: [CX + 5.5, CZ], sound: 'swing', yaw: -PI / 2, quiet: true, open(k) { curtain.k = sst(.02, .55, k); curtain.c[3] = .8 + 1.1 * sst(0, .5, k); for (const l of CL) l.k = 1.6 + 1.5 * k; } });
R.route('lakeGate', [[172, 215.2], [160, 215.3], [153, 214], [147, 213], [144, 214], [139, 214], [136.5, 214.5]]);
R.route('lakePav', [[163, 216], [161.8, 218], [161.8, 220.4], [160.8, 222]]);
