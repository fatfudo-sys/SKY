// 99-zv-pool-soak.js — 洗靈池：流動的水面、龍首落水、靈霧水花；付靈石下池浸泡（打坐姿勢，水到胸口）。
// 池體模型在 47-route-build（本地座標：+z 朝入口，-z 朝假山）。收費與修練規則在 62-realm。
const XX = window.XX, W = XX && XX.water;
if (!XX || !XX.realm) return;
const PX = 35, PZ = 20.5, YAW = -1.92, CS = Math.cos(YAW), SN = Math.sin(YAW), WY = .58;
const gy = () => XX.groundY(PX, PZ);
const at = (lx, lz) => [PX + lx * CS + lz * SN, PZ - lx * SN + lz * CS];
const loc = (x, z) => { const dx = x - PX, dz = z - PZ; return [dx * CS - dz * SN, dx * SN + dz * CS]; };
const tryq = f => { try { return f(); } catch (e) { return null; } };
const toast = t => tryq(() => XX.ui.toast(t));
const PL = () => XX.player;
const SEATS = [[0, -1.35], [-1.45, -1.05], [1.45, -1.05]];

// ── 下池／起身 ──────────────────────────────────────────────────────────────
const SK = XX.soak = { on: false, lift: -.04, at: 0, seat: null };
// 用 XX.teleport：直接改座標會被碰撞當成「走進去」而擋在池外
function put(lx, lz) { const w = at(lx, lz), c = S.cam, cy = c.yaw; XX.teleport(w[0], w[1], YAW, gy() + .1); c.yaw = cy; }
SK.enter = function () {
  if (SK.on || XX.state !== 'play') return false;
  if (!XX.realm.payPool()) { toast('靈石不足（下池每 10 秒 1 靈石）'); return false; }
  const others = tryq(() => [...XX.mp.live().values()].filter(p => p.state === 'soak').map(p => loc(p.x, p.z))) || [];
  SK.seat = SEATS.find(s => !others.some(o => Math.hypot(o[0] - s[0], o[1] - s[1]) < .8)) || SEATS[0];
  put(SK.seat[0], SK.seat[1]); SK.on = true; SK.at = XX.time;
  if (!XX.playerFx.meditate(true)) { SK.on = false; put(0, 2.6); return false; }
  S.cam.yaw = YAW + Math.PI - .35; S.cam.pitch = -.42; S.cam.dist = Math.max(4.6, Math.min(S.cam.dist, 5.6)); tryq(() => XX.cam.snap());
  tryq(() => XX.ui.banner('入池浸靈', '靈泉漫過胸口，移動即起身'));
  return true;
};
SK.leave = function (stay) {
  if (!SK.on) return; SK.on = false; SK.at = XX.time;
  if (!stay) put(0, 2.6);
  if (XX.playerFx.isMeditating()) XX.playerFx.meditate(false);
};
/** 62-realm 的〔F〕：選單（走到池邊、已是雲夢弟子） */
SK.menu = function (qi, note) {
  if (SK.on) return SK.leave(); if (XX.time - SK.at < .4) return;
  const can = (PL().stones | 0) >= 1, ch = (label, act, o) => Object.assign({ label, act }, o || {});
  const list = [ch('下池浸泡（每 10 秒 1 靈石）', () => { setTimeout(() => SK.enter(), 60); return null; }, { pri: true, disabled: !can, reason: can ? '' : '靈石不足' })];
  if (qi) list.push(ch('引氣入體（角色面板）', () => { setTimeout(() => tryq(() => XX.ui.open('sheet')), 60); return null; }));
  list.push(ch('罷了', () => null));
  tryq(() => XX.ui.talk({ id: 'pool', seal: '泉', name: '洗靈池', title: '大殿東側・靈泉', text: '龍首吐靈泉，池上白氣氤氳。\n浸泡其中，靈氣吐納三倍，氣血內力回復加快。' + (note ? '\n' + note : ''), choices: list }));
};
XX.on('meditate', on => { if (!on && SK.on) SK.leave(); });
XX.on('interiorEnter', () => SK.leave(true));
XX.reg('lateTick', function poolSoak(dt, raw) {
  const P = S.player; if (!P || XX.state !== 'play') return; dt = raw || dt || 0;
  const q = loc(P.x, P.z), inside = Math.abs(q[0]) < 3.05 && q[1] > -3.35 && q[1] < .5 && !(XX.interior && XX.interior.active);
  if (SK.on) {
    if (!inside || PL().dead) return SK.leave(true);                      // 回府、傳送走了：不把人拉回池邊
    const p = PL(); p.hp = Math.min(p.hpMax, p.hp + p.hpMax * .02 * dt); p.mp = Math.min(p.mpMax, p.mp + p.mpMax * .02 * dt);
  } else if (inside && !P.air && !P.fly && P.y < gy() + .5) put(0, 2.6);   // 沒付錢跳進來、或存檔停在池裡：回到池前
}, 'poolSoak');

// ── 水面、落水、靈霧 ────────────────────────────────────────────────────────
if (!W || !W.LIGHT) return;
const VS = `layout(location=0) in vec2 aUV;uniform vec4 uO;uniform vec4 uAx;out vec3 vPos;out vec2 vL;
vec2 wp(vec2 l){return uO.xz+vec2(l.x*uAx.x+l.y*uAx.y,-l.x*uAx.y+l.y*uAx.x);}
void main(){vec2 l=vec2(mix(-3.07,3.07,aUV.x),mix(-3.42,.52,aUV.y));vL=l;vec2 w=wp(l);
 float edge=smoothstep(.0,.3,min(min(aUV.x,1.-aUV.x),min(aUV.y,1.-aUV.y)));
 float y=uO.y+edge*(.012*sin(l.x*3.1+uTime*1.7)+.010*sin(l.y*4.3-uTime*2.1)+.008*sin((l.x+l.y)*6.+uTime*3.));
 vPos=vec3(w.x,y,w.y);gl_Position=uVP*vec4(vPos,1.);}`;
const FS = `in vec3 vPos;in vec2 vL;out vec4 o;uniform vec4 uB;uniform vec4 uAx;
${W.LIGHT}
uniform highp sampler2D uSceneD;
#define OCC if(gl_FragCoord.z>texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)discard;   // 最後一層沒有深度緩衝：自己跟場景比，頭、蓮花、池沿才會蓋住水
float poolH(vec2 p){float h=.5*sin(p.x*5.1+uTime*1.9+sin(p.y*2.3))+.4*sin(p.y*6.7-uTime*2.4+sin(p.x*3.1))+.3*sin((p.x-p.y)*9.3+uTime*3.3);
 float r=length(p-uB.xy);h+=uB.z*1.6*sin(r*19.-uTime*6.)*exp(-r*1.5);
 float s=length(p-vec2(0.,-2.45));h+=2.2*sin(s*22.-uTime*9.)*exp(-s*2.2);
 for(float k=-1.;k<2.;k+=2.){float t=length(p-vec2(k*1.55,-2.95));h+=1.1*sin(t*26.-uTime*10.)*exp(-t*3.4);}return h;}
void main(){OCC const float E=.03;float h=poolH(vL);vec2 g=vec2(poolH(vL+vec2(E,0.))-h,poolH(vL+vec2(0.,E))-h)/E;
 vec2 wg=vec2(g.x*uAx.x+g.y*uAx.y,-g.x*uAx.y+g.y*uAx.x);vec3 N=normalize(vec3(-wg.x*.018,1.,-wg.y*.018)),V=normalize(uCam-vPos);
 float fr=pow(1.-clamp(dot(N,V),0.,1.),3.);vec3 R=reflect(-V,N);
 float rim=min(min(vL.x+3.07,3.07-vL.x),min(vL.y+3.42,.52-vL.y));
 vec3 deep=vec3(.010,.105,.120),shal=vec3(.040,.215,.210);vec3 body=mix(shal,deep,smoothstep(.0,.75,rim));
 vec2 cp=vL*3.1;float cs=1.;for(int i=0;i<4;i++){float t=uTime*.55*(1.-.21*float(i));cp+=vec2(cos(t-cp.x)+sin(t+cp.y),sin(t-cp.y)+cos(t+cp.x))*.55;cs=min(cs,abs(sin(cp.x*1.1)+cos(cp.y*1.3))*.5);}
 float caus=pow(1.-cs,9.)*(.55+.45*sin(vL.x*1.3+vL.y*1.9+uTime*.4));   // 池底晃動的光網：幾層扭曲疊起來，不成格
 vec3 lt=wSun()*.75+wAmb(1.);vec3 col=body*lt+vec3(.20,.55,.50)*caus*.34*lt;
 vec3 sky=wAmb(clamp(R.y,0.,1.))*1.5+vec3(.05,.08,.10);col=mix(col,sky,.10+.62*fr);
 col+=wSun()*pow(max(dot(R,uL),0.),140.)*1.6;
 float s=length(vL-vec2(0.,-2.45)),n=.5+.5*sin(vL.x*17.+uTime*5.+sin(vL.y*13.-uTime*4.)*2.);
 float foam=smoothstep(.62,.08,s)*(.45+.55*n)+smoothstep(.07,.0,rim)*(.2+.35*n)+uB.z*smoothstep(.07,.0,abs(length(vL-uB.xy)-.36-.02*sin(uTime*2.)))*(.12+.35*n);
 col=mix(col,vec3(.78,.90,.90)*(lt*.8+.15),clamp(foam,0.,1.)*.85);
 col+=vec3(.16,.30,.34)*(.5+.5*sin(uTime*1.3))*.12;
 o=vec4(fog(sqrt(col),vPos),clamp(.60+.32*fr+foam*.35,0.,.95));}`;
// 落水：拋物線水帶
const FVS = `layout(location=0) in vec2 aUV;uniform vec3 uP0[3];uniform vec3 uP1[3];uniform vec3 uW;out vec3 vPos;out vec3 vU;
void main(){int i=gl_InstanceID;vec3 a=uP0[i],b=uP1[i];float v=aUV.y,w=i==0?uW.x:uW.y;vec3 c=vec3(mix(a.x,b.x,v),a.y+(b.y-a.y)*(.18*v+.82*v*v),mix(a.z,b.z,v));
 vec3 side=normalize(cross(vec3(0,1,0),normalize(uCam-c)));vPos=c+side*(aUV.x-.5)*w*(1.+v*.7);vU=vec3(aUV,float(i));gl_Position=uVP*vec4(vPos,1.);}`;
const FFS = `in vec3 vPos;in vec3 vU;out vec4 o;
${W.LIGHT}
uniform highp sampler2D uSceneD;
#define OCC if(gl_FragCoord.z>texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)discard;   // 最後一層沒有深度緩衝：自己跟場景比，頭、蓮花、池沿才會蓋住水
void main(){OCC float x=vU.x*2.-1.,v=vU.y;float s=sin(x*9.+vU.z*3.+sin(v*7.-uTime*9.))*.5+sin(x*17.-uTime*3.+v*23.-uTime*14.)*.3+sin(v*31.-uTime*21.+x*4.)*.35;
 float a=(1.-smoothstep(.55,1.,abs(x)))*clamp(.55+s*.45,0.,1.)*smoothstep(0.,.06,v)*.9;if(a<.02)discard;
 vec3 lt=wSun()*.8+wAmb(1.);vec3 col=mix(vec3(.30,.58,.62),vec3(.90,.97,.98),clamp(s*.8+v*.5,0.,1.))*(lt*.8+.12);o=vec4(fog(sqrt(col),vPos),a);}`;
// 靈霧（慢慢升起的薄霧）、濺起的水珠、浸泡時身邊的靈光
const MVS = `uniform vec4 uO;uniform vec4 uAx;uniform vec4 uB;out vec3 vPos;out vec2 vQ;flat out vec2 vK;
vec3 wp(vec3 l){return vec3(uO.x+l.x*uAx.x+l.z*uAx.y,uO.y+l.y,uO.z-l.x*uAx.y+l.z*uAx.x);}
void main(){const vec2 Q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));vQ=Q[gl_VertexID];float i=float(gl_InstanceID);
 vec2 h=hash22(vec2(i*1.7+4.,i*.37+3.)),h2=hash22(vec2(i*2.9+1.,7.));vec3 l;float sz,al,kind;
 if(i<28.){float k=fract(uTime*(.07+.05*h2.x)+h.x);l=vec3(mix(-2.8,2.8,h.y)+sin(uTime*.4+i)*.25,.02+k*(.55+h2.y*.6),mix(-3.1,.3,h2.x));sz=.22+.42*k;al=sin(3.1416*k)*.17;kind=0.;}
 else if(i<76.){float k=fract(uTime*(1.5+h.x)+h2.x),a=h.y*6.283,r=(.10+.34*h2.y)*k;float m=mod(i,3.);vec2 c=m<1.?vec2(0.,-2.45):vec2(m<2.?-1.55:1.55,-2.95);
   l=vec3(c.x+cos(a)*r,(.20+.26*h.x)*4.*k*(1.-k)*(m<1.?1.:.55),c.y+sin(a)*r);sz=.016+.014*h2.x;al=(1.-k)*.95;kind=1.;}
 else{float k=fract(uTime*(.22+.2*h2.x)+h.x),a=h.y*6.283+uTime*.6;float r=.35+.45*h2.y;l=vec3(uB.x+cos(a)*r,-.05+k*1.15,uB.y+sin(a)*r);sz=.022+.02*h2.x;al=sin(3.1416*k)*uB.z;kind=2.;}
 vec3 c=wp(l);vec3 tc=normalize(uCam-c),rt=normalize(cross(vec3(0,1,0),tc)),up=cross(tc,rt);vPos=c+(rt*vQ.x+up*vQ.y*(kind<.5?.7:1.))*sz;vK=vec2(al,kind);gl_Position=uVP*vec4(vPos,1.);}`;
const MFS = `in vec3 vPos;in vec2 vQ;flat in vec2 vK;out vec4 o;
${W.LIGHT}
uniform highp sampler2D uSceneD;
#define OCC if(gl_FragCoord.z>texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)discard;   // 最後一層沒有深度緩衝：自己跟場景比，頭、蓮花、池沿才會蓋住水
void main(){OCC float r=dot(vQ,vQ);if(r>1.)discard;float a=(1.-r)*(vK.y<.5?(1.-r):1.)*vK.x;if(a<.005)discard;
 vec3 lt=wSun()*.6+wAmb(1.);vec3 col=vK.y<.5?vec3(.75,.85,.88)*(lt*.7+.1):vK.y<1.5?vec3(.85,.95,.98)*(lt*.8+.15):vec3(.75,.62,1.0)*1.2+vec3(.2,.3,.3);
 o=vec4(fog(sqrt(col),vPos),a);}`;
let G = null;
XX.onReady(function poolWater() {
  G = { w: program(VS, FS, 'poolWater'), f: program(FVS, FFS, 'poolFall'), m: program(MVS, MFS, 'poolMist') };
  const grid = (nx, ny) => { const v = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(i / nx, j / ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); attr(0, buf(new Float32Array(v)), 2); buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { vao, n: ix.length }; };
  G.wg = grid(48, 32); G.fg = grid(4, 14);
}, 'poolWater');
const P0 = new Float32Array(9), P1 = new Float32Array(9);
XX.drawFxLate.push(function poolDraw() {
  if (!G || !G.w || (XX.interior && XX.interior.active)) return;
  const c = S.cam.pos, y = gy(); if (Math.hypot(c[0] - PX, c[2] - PZ) > 130 || !XX.sphereVisible(PX, y + 1, PZ, 6)) return;
  const q = SK.on ? loc(S.player.x, S.player.z) : [0, 0], bz = SK.on ? 1 : 0;
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE);
  let p = G.w; gl.useProgram(p); setCommon(p); W.bind(p); gl.uniform4f(p.u('uO'), PX, y + WY, PZ, 0); gl.uniform4f(p.u('uAx'), CS, SN, 0, 0); gl.uniform4f(p.u('uB'), q[0], q[1], bz, 0);
  gl.bindVertexArray(G.wg.vao); gl.drawElements(gl.TRIANGLES, G.wg.n, gl.UNSIGNED_SHORT, 0);
  const set = (A, i, lx, ly, lz) => { const w = at(lx, lz); A[i * 3] = w[0]; A[i * 3 + 1] = y + ly; A[i * 3 + 2] = w[1]; };
  set(P0, 0, 0, 1.56, -3.06); set(P1, 0, 0, WY, -2.45); set(P0, 1, -1.55, 1.19, -3.38); set(P1, 1, -1.55, WY, -2.95); set(P0, 2, 1.55, 1.19, -3.38); set(P1, 2, 1.55, WY, -2.95);
  p = G.f; gl.useProgram(p); setCommon(p); W.bind(p); gl.uniform3fv(p.u('uP0'), P0); gl.uniform3fv(p.u('uP1'), P1); gl.uniform3f(p.u('uW'), .26, .13, 0);
  gl.bindVertexArray(G.fg.vao); gl.drawElementsInstanced(gl.TRIANGLES, G.fg.n, gl.UNSIGNED_SHORT, 0, 3);
  if (!WO.low) { p = G.m; gl.useProgram(p); setCommon(p); W.bind(p); gl.uniform4f(p.u('uO'), PX, y + WY, PZ, 0); gl.uniform4f(p.u('uAx'), CS, SN, 0, 0); gl.uniform4f(p.u('uB'), q[0], q[1], bz, 0);
    gl.bindVertexArray(emptyVAO); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, SK.on ? 104 : 76); }
  gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
});
