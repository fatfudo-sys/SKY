// 99-rt-beast-4-wild.js — 靈獸的日子（四）：野外的足跡（發現 → 循著走 → 蹲下來等牠靠近，或遞上牠愛吃的 → 結契），以及帶在身邊的那一隻。
//   在對的地方採集、打退妖物、走路，都可能看見足跡：一次一成多一點，最多八次一定出現。足跡一次只有一條；走遠了就淡掉，下一次更容易再遇見，沒有失敗。
//   隨行：踩著主角走過的路跟在後面，所以不會穿牆；打鬥時退到遠處；沒有碰撞、不佔任何提示。XX.home.beast：trail startTrail(種類) out
(() => {
'use strict';
const XX = window.XX, H = XX && XX.home, B = H && H.beast; if (!B || !B.body) return;
const P = S.player, PL = XX.player, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, rnd = Math.random, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v, say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } }, wrap = a => a - TAU * Math.round(a / TAU), hour = () => S.tod == null ? 12 : S.tod;
const inside = () => !!(XX.interior && XX.interior.active), zone = () => XX.zone && XX.zone.id || '', qz = () => { const q = XX.qingzhou, r = q && q.at && q.at(P.x, P.z); return r ? r.id || r.node || '' : ''; }, gy = (x, z, y) => XX.mz && XX.solid && x > 590 && x < 910 && z > -220 && z < 20 ? XX.solid.heroGround(x, z, y) : XX.groundY(x, z, y),   /* 魔宗城寨的階與臺只在實體網格裡，靈獸也要踩得到 */ nm = id => ((XX.townLife.items || {})[id] || {}).name || id, has = id => H.have(id);
const wet = (x, z, y) => { try { return waterH(x, z) > y - .12; } catch (e) { return false; } };

// ---- 在哪裡遇得到 ----------------------------------------------------------------------------------------------------------------------------------------------------
const FO = /^(forestEdge|forestW|forestDeep|shrineWood)$/, shore = () => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = P.x + sin(a) * 5, z = P.z + cos(a) * 5; if (wet(x, z, gy(x, z, P.y + 1.5))) return true; } return false; }, saga = id => !!(XX.saga && (XX.saga.done ? XX.saga.done(id) : (((XX.saga.state || {}).done || {})[id])));
const AT = {
  beast_cloud_hare: () => (B.data().harv | 0) >= 3 && hyp(P.x + 49.5, P.z + 308) < 26 ? 5 : 0, beast_dew_frog: () => zone() === 'lake' && hour() >= 4 && hour() < 9 && 1, beast_loam_pig: () => FO.test(zone()) && 1, beast_coal_tanuki: () => zone() === 'maple' && 1, beast_bronze_duck: () => zone() === 'town' && shore() && 1.4,
  beast_bell_deer: () => zone() === 'north' && saga('p_k3') && 1.6, beast_cloud_crane: () => zone() === 'coldPool' && 1, beast_wick_moth: () => zone() === 'swordRoad' && XX.day && XX.day.isNight() && 1.4
};
for (const k of B.OLD6) AT[k] = () => { const r = qz(), q = B.KIND[k].q; return (Array.isArray(q) ? q.includes(r) : r === q) && 1; };
B.whereNow = k => { try { return +AT[k]() || 0; } catch (e) { return 0; } };

// ---- 足跡 ------------------------------------------------------------------------------------------------------------------------------------------------------------------
const FOOT = { beast_cloud_hare: [1, .15, .34], beast_dew_frog: [3, .15, .42], beast_loam_pig: [2, .17, .44], beast_coal_tanuki: [0, .16, .42], beast_bronze_duck: [3, .16, .36], beast_bell_deer: [2, .18, .62], beast_cloud_crane: [4, .24, .66], beast_wick_moth: [5, .20, .80], beast_qingluan: [4, .18, .46], beast_rock_ape: [0, .27, .70], beast_flame_fox: [0, .17, .46], beast_jade_turtle: [0, .22, .46], beast_tide_jiao: [6, .34, .42], beast_thunder_qilin: [2, .22, .58] };      // [形狀, 大小, 步距]
const WORD = ['肉墊的印子', '一蹦一蹦的小腳印', '兩瓣的蹄印', '帶蹼的腳印', '三趾的爪印', '一點一點的燭光', '一道一道的水痕'];
let T = null, ST = 0, lastX = 0, lastZ = 0, acc = 0, cool = 20;
const clear = (x, z, y, r) => !(XX.solid && XX.solid.blocked && XX.solid.blocked(x, z, y, r || .4));
const town = (x, z) => { const W = XX.world && XX.world.town; return !!(W && W.isTown && W.isTown(x, z)); }; let home0 = false;      // 在野外開頭的足跡，不走進鎮上
function leg(x, z, y, a, L) { const R = [[x, z, y]]; let d = 0; while (d < L) { const nx = x + sin(a) * .5, nz = z + cos(a) * .5, ny = gy(nx, nz, y + 1); if (Math.abs(ny - y) > .42 || wet(nx, nz, ny) || !clear(nx, nz, ny, .45) || inBad(nx, nz) || !home0 && town(nx, nz)) break; x = nx; z = nz; y = ny; d += .5; R.push([x, z, y]); a += (rnd() - .5) * .16; } return R; }
const inBad = (x, z) => { const A = XX.arch, L = A && A.buildings; if (!L) return false; for (const b of L) if (hyp(x - b.x, z - b.z) < (b.r || 2) * .8 && (b.r || 2) < 14) return true; return false; };
function route(n, L) {
  home0 = town(P.x, P.z); let best = null; for (let k = 0; k < 14 && (!best || best.len < n * L * .8); k++) { let a = P.yaw + (rnd() - .5) * 2.4 + (k > 5 ? rnd() * TAU : 0), x = P.x + sin(a) * 3.2, z = P.z + cos(a) * 3.2, y = gy(x, z, P.y + 1.2), R = [], W = []; if (Math.abs(y - P.y) > 1.6 || wet(x, z, y) || !clear(x, z, y)) continue; for (let i = 0; i < n; i++) { let g = null; for (let j = 0; j < 9; j++) { const b = a + (j ? (j & 1 ? 1 : -1) * (.35 + j * .22) : (rnd() - .5) * .9), q = leg(x, z, y, b, L); if (!g || q.length > g.q.length) g = { q, b }; if (q.length >= L * 2) break; } if (g.q.length < 8) break; R = R.concat(i ? g.q.slice(1) : g.q); a = g.b; [x, z, y] = R[R.length - 1]; W.push(R.length - 1); } const len = R.length * .5; if (R.length > 14 && (!best || len > best.len)) best = { R, W, len }; } return best;
}
function startTrail(k, o) {
  if (T) drop(); const q = route(k === 'beast_cloud_hare' ? 3 : 4, k === 'beast_cloud_hare' ? 9 : 14); if (!q) return false; const f = FOOT[k] || FOOT.beast_flame_fox, PR = []; let d = 0, side = 1;
  for (let i = 0; i < q.R.length - 3; i++) { d += .5; if (d < f[2]) continue; d -= f[2]; const a = q.R[i], c = q.R[Math.min(q.R.length - 1, i + 1)], w = Math.atan2(c[0] - a[0], c[1] - a[1]); side = -side; const off = f[0] === 6 || f[0] === 1 ? 0 : side * f[1] * .55; PR.push({ x: a[0] + cos(w) * off, z: a[1] - sin(w) * off, y: 0, w: w + (rnd() - .5) * .16, a: 0, on: 0, i }); }
  for (const p of PR) p.y = gy(p.x, p.z, q.R[p.i][2] + .6); const e = q.R[q.R.length - 1]; T = B.trail = { k, f, R: q.R, W: q.W, P: PR, at: 0, end: e, st: 0, day: XX.day ? XX.day.n | 0 : 0, c: B.colOf({ k }), trust: 0, still: 0, cut: 0, o: null, off: [], t: 0, back: 0, debug: !!(o && o.debug) };
  T.off.push(XX.playerFx.addInteractable({ id: 'beast_trail', x: PR[0].x, y: PR[0].y, z: PR[0].z, r: 3.4, prio: .2, label: () => '細看' + WORD[f[0]], get off() { return !T || T.st !== 0; }, onInteract: () => { if (!T || T.st) return; T.st = 1; T.at = 1; for (const p of T.P) if (p.i <= T.W[0]) p.on = 1; P.yaw = PR[0].w; try { XX.fx.ring({ x: PR[0].x, y: PR[0].y + .06, z: PR[0].z, r: 1.6, element: 'holy_zen', dur: .9, a: .7 }); } catch (e) { /* fx */ } say(WORD[f[0]] + '，還是新的。順著走走看。'); XX.emit('beastTrail', k, 1); } })); try { B.want({ k, lv: 1, look: 'a' }); } catch (e) { /* 晚點 */ }
  say('地上有' + WORD[f[0]] + '……'); XX.emit('beastTrail', k, 0); return true;
}
function drop() { if (!T) return; for (const f of T.off) f(); if (T.o) try { T.o.dispose(); } catch (e) { /* 已收 */ } T = B.trail = null; cool = 25; }
B.startTrail = startTrail; B.dropTrail = drop;
function chance(w) {      // 每次採集、擊退、走一段路問一次
  if (T || cool > 0 || inside() || XX.state !== 'play' || PL.dead) return; const d = B.data(); for (const k of B.IDS) { if (B.of(k)) continue; const p = B.whereNow(k); if (!p || B.KIND[k].q && has('q2_beast_talisman') < 1) continue; d.pity[k] = (d.pity[k] | 0) + 1; H.save(); if (rnd() < .12 * w * p || d.pity[k] >= 8) { if (XX.fight && XX.fight.on) { ST = k; return; } if (startTrail(k)) { d.pity[k] = 5; return; } } }
}
XX.on('gatherXp', () => chance(1)); XX.on('enemyKilled', () => chance(1)); XX.on('farmHarvest', () => { const d = B.data(); d.harv = (d.harv | 0) + 1; H.save(); }); XX.on('interiorEnter', () => drop());

// ---- 走到了：牠在那裡 ---------------------------------------------------------------------------------------------------------------------------------------------------
const NEAR = { beast_cloud_hare: '一團白絨絨的東西停在草裡，兩隻耳朵同時轉向你。', beast_dew_frog: '「咕？」牠背上的露水晃了晃。', beast_loam_pig: '一顆圓滾滾的屁股從土裡退出來，嚇了一跳。', beast_coal_tanuki: '尾巴尖一亮，牠假裝自己是一塊石頭。', beast_bronze_duck: '「呱！」牠挺起胸，擋在路中間。', beast_bell_deer: '牠抬起頭。角上的鈴，還沒有響。', beast_cloud_crane: '牠單腳立著，歪著頭看你，好像在等信。', beast_wick_moth: '一小點燭火，停在風吹不到的地方。', beast_qingluan: '牠昂著頭，可是腿有一點抖。', beast_rock_ape: '牠握著一塊石頭，不知道該丟，還是該給你。', beast_flame_fox: '牠齜了齜牙，尾巴卻沒有豎起來。', beast_jade_turtle: '一塊青石動了動，睜開了眼睛。', beast_tide_jiao: '水氣繞成一圈，圈裡有一雙很亮的眼睛。', beast_thunder_qilin: '「啾！」一個小小的雷。牠自己先往後跳。' };
const STEP = ['你蹲下來，沒有伸手。牠也沒有跑。', '牠往前挪了一步，鼻子動了動。', '牠把頭，輕輕放進你的手心。'];
function appear() {
  const e = T.end, me = Math.atan2(P.x - e[0], P.z - e[1]); T.st = 2; T.bx = e[0]; T.bz = e[1]; T.by = e[2]; T.yaw = me + 1.4; T.o = B.body({ k: T.k, lv: 1, u: 3, look: 'a' }, e[0], e[2], e[1], T.yaw, 1); T.o.mood = .4; T.o.set('idle'); T.gr = 0;
  const it = { id: 'beast_calm', x: e[0], y: e[2], z: e[1], r: 4.2, prio: 4, mover: 1, get off() { return !T || T.st !== 2 || T.still > 0 || T.busy > 0; }, label: () => { const f = B.KIND[T.k].fav.find(i => has(i) > 0); return f ? '遞上' + nm(f) : '蹲下來，等牠靠近'; }, onInteract: calm }; T.it = it; T.off.push(XX.playerFx.addInteractable(it));
}
function calm() {
  if (!T || T.st !== 2) return; const f = B.KIND[T.k].fav.find(i => has(i) > 0); P.vx = P.vz = 0; P.yaw = Math.atan2(T.bx - P.x, T.bz - P.z); T.face = 1; if (f && H.pay({ [f]: 1 }).ok) { T.trust += 2; T.busy = 4.2; T.o.set('eat', { at: { x: T.bx + sin(T.yaw) * .4, y: T.by, z: T.bz + cos(T.yaw) * .4 } }); say('牠聞了聞' + nm(f) + '，吃得很小心，又很快。'); T.step = 1; return; }
  T.still = 3; T.px = P.x; T.pz = P.z; say(STEP[Math.min(T.trust, 1)]);
}
function won() {
  const k = T.k, q = B.KIND[k]; if (q.q) { if (has('q2_beast_talisman') < 1 || !H.pay({ q2_beast_talisman: 1 }).ok) { if (!T.told) { T.told = 1; say('青州的靈獸要一張「御獸靈符」才能結契。坊市的錢多多那裡有。'); } T.trust = 2; T.busy = 3; return; } }
  T.st = 3; T.busy = 3.2; T.o.set('pet', { at: { x: P.x, y: P.y + .6, z: P.z } }); try { HERO.expr.smile = 2.4; XX.fx.ring({ x: T.bx, y: T.by + .06, z: T.bz, r: 2.6, element: 'holy_zen', dur: 1.3, a: .8 }); } catch (e) { /* fx */ } say(STEP[2]);
}
function join() {
  const k = T.k, o = T.o, x = T.bx, z = T.bz, y = T.by; B.shine(o, T.c, 60, 1); const n = B.homeN(), b = B.add(k); delete B.data().pity[k]; const first = !B.comp; drop(); if (first) { B.setComp(b.u); place(b, x, z, y); } H.save();
  try { XX.ui.banner(B.KIND[k].name, '「' + b.n + '」願意跟你回家了'); } catch (e) { /* hud */ } setTimeout(() => say((first ? b.n + '跟在你身邊。' : b.h ? b.n + '先回家去了，在院子裡等你。' : '家裡住滿了，' + b.n + '先寄養在沈嬸那裡。') + '選單的「靈獸」可以看牠。'), 1800); void n;
}
function trailTick(dt) {
  const d0 = hyp(P.x - T.R[0][0], P.z - T.R[0][1]); T.t += dt; if (inside() || (XX.day && (XX.day.n | 0) !== T.day && T.st < 2)) { drop(); return; }
  let nearD = 1e9; for (const p of T.P) { const d = hyp(p.x - P.x, p.z - P.z); nearD = Math.min(nearD, d); if (T.st === 0) { if (p.i <= 7) p.on = 1; } else if (d < 9 && p.i <= T.W[Math.min(T.at, T.W.length - 1)]) p.on = 1; const g = p.on ? clamp(1.5 - d / 34, .25, 1) * clamp((d - .9) / 1.3, 0, 1) : 0; if (p.on === 1 && d < 16) { p.on = 2; if (++T.cut % 2) part(p.x, p.z, .75); } p.a += (g - p.a) * Math.min(1, dt * 2.2); }
  if (Math.min(nearD, d0, hyp(P.x - T.end[0], P.z - T.end[1])) > (T.st ? 85 : 46)) { const k = T.k; drop(); if (d0 < 400) say('足跡淡掉了。下回再來這裡，應該還找得到。'); B.data().pity[k] = 6; return; }
  if (T.st === 1) {      // 每走到一處轉彎，下一段自己亮起來
    const w = T.R[T.W[T.at - 1]]; if (hyp(P.x - w[0], P.z - w[1]) < 6.5) { if (T.at < T.W.length) { T.at++; for (const p of T.P) if (p.i > T.W[T.at - 2] && p.i < T.W[T.at - 2] + 8) p.on = 1; } } if (hyp(P.x - T.end[0], P.z - T.end[1]) < 24 && T.at >= T.W.length - 1 && !T.o) appear(), T.st = 2;
    if (rnd() < dt * 5) { const i = Math.min(T.R.length - 1, T.W[Math.min(T.at, T.W.length) - 1]), j = Math.max(0, i - (rnd() * 16 | 0)), a = T.R[j], c = T.R[Math.min(T.R.length - 1, j + 2)]; B.mote(a[0], a[2] + .12 + rnd() * .3, a[1], (c[0] - a[0]) * .9, .12, (c[1] - a[1]) * .9, T.c, .020, .9, 1.7, 0); }
  } else if (T.st === 0 && rnd() < dt * 3) { const p = T.P[rnd() * Math.min(5, T.P.length) | 0]; B.mote(p.x, p.y + .08, p.z, 0, .28, 0, T.c, .018, .9, 1.5, 0); }
  if (T.o) beastTick(dt);
}
function beastTick(dt) {
  if ((T.gr -= dt) <= 0) { T.gr = 6; part(T.bx, T.bz, 1.7); } const o = T.o, d = hyp(P.x - T.bx, P.z - T.bz), me = Math.atan2(P.x - T.bx, P.z - T.bz); if (T.st === 2 && !T.hi && d < 9) { T.hi = 1; T.face = 1; say(NEAR[T.k]); }
  if (T.busy > 0 && (T.busy -= dt) <= 0) { if (T.st === 3) return join(); if (T.step) { T.step = 0; T.want = 1.5; } if (T.trust >= 3) return won(); }
  if (T.still > 0) { const mv = hyp(P.x - T.px, P.z - T.pz); if (mv > .5) { T.still = 0; if (mv > .5 && !T.bk) { T.bk = 1; say('牠退了半步，沒有跑。再蹲下來等一等。'); } } else { T.still -= dt; if (rnd() < dt * 6) B.mote(T.bx + (rnd() - .5) * .8, T.by + .1 + rnd() * .5, T.bz + (rnd() - .5) * .8, 0, .25, 0, T.c, .018, .9, 1.4, 0); if (T.still <= 0) { T.trust++; T.bk = 0; T.want = 2.4 - T.trust * .5; T.busy = 1.1; if (T.trust < 3) say(STEP[1]); } } }
  if (T.want) { if (d > T.want) { const s = Math.min(d - T.want, dt * .9); T.bx += sin(me) * s; T.bz += cos(me) * s; } else T.want = 0; } if (T.face) T.yaw += clamp(wrap(me - T.yaw), -dt * 4, dt * 4); T.by = gy(T.bx, T.bz, T.by + .8); o.mood = .4 + T.trust * .2; o.x = T.bx; o.y = T.by; o.z = T.bz; o.yaw = T.yaw; o.tick(dt); T.it.x = T.bx; T.it.y = T.by; T.it.z = T.bz;
}

// ---- 地上的印子：一次畫完；這一層沒有深度，自己比：前面一公尺內的（長草）不擋，更前面的（人、樹、石頭）照擋 ---------------------------------------------------------------------------------------------------------------------------------------------------
const PVS = `layout(location=0) in vec3 aP;layout(location=1) in vec4 aU;out vec2 vQ;out float vA,vT;void main(){vQ=aU.xy;vA=aU.z;vT=aU.w;gl_Position=uVP*vec4(aP,1.);}`;
const PFS = `in vec2 vQ;in float vA,vT;uniform vec3 uC;uniform highp sampler2D uSceneD;out vec4 o;
float lz(float z){float n=.08,f=5000.;return 2.*n*f/(f+n-(z*2.-1.)*(f-n));}
float e(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return length(q)-1.;}
void main(){float cv=1.-smoothstep(.55,1.05,lz(gl_FragCoord.z)-lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r));if(cv<.01)discard;vec2 p=vQ,q=vec2(abs(p.x),p.y);float d=9.;
if(vT<.5){d=e(p,vec2(0.,-.22),vec2(.40,.33));d=min(d,e(q,vec2(.17,.40),vec2(.145,.21)));d=min(d,e(q,vec2(.47,.14),vec2(.135,.19)));}
else if(vT<1.5){d=min(e(q,vec2(.26,.30),vec2(.15,.40)),e(q,vec2(.12,-.52),vec2(.11,.17)));}
else if(vT<2.5){vec2 h=vec2(q.x-.19,p.y);h.x+=h.y*.16;d=e(h,vec2(0.),vec2(.17,.55));}
else if(vT<3.5){float a=atan(p.x,p.y+.62),r=length(p-vec2(0.,-.62));d=(r-(.95+.17*cos(a*8.5)))*1.6;d=max(d,(abs(a)-.62)*2.2);}
else if(vT<4.5){d=e(p,vec2(0.,.18),vec2(.075,.62));vec2 h=vec2(q.x*.80-p.y*.60-.0,q.x*.60+p.y*.80+.2);d=min(d,e(h,vec2(.0,.32),vec2(.075,.46)));d=min(d,e(p,vec2(0.,-.60),vec2(.055,.22)));}
else if(vT<5.5){d=e(p,vec2(0.),vec2(.20));}
else{d=abs(p.x-.42*sin(p.y*3.2))*4.6-.55;d=max(d,(abs(p.y)-.92)*4.);}
float w=max(fwidth(d),.02),k=1.-smoothstep(-w,w,d),g=exp(-max(d,0.)*(vT>4.5&&vT<5.5?1.9:3.4))*(1.-smoothstep(.72,1.,max(abs(p.x),abs(p.y))));
vec3 c=mix(uC*.95+vec3(.10),uC*uC*.35+vec3(.05,.04,.03),k*(vT>4.5?0.:.72));c+=uC*k*.42;o=vec4(c,clamp(k*.62+g*.34,0.,1.)*vA*cv);}`;
// 牠走過的地方，草是分開的（過一會兒自己長回來）
function part(x, z, R) {
  if (qz() || typeof cutData === 'undefined' || !cutData) return; const c = v => clamp(v, 0, 1023), x0 = c(Math.floor(x + HALF - R)), x1 = c(Math.ceil(x + HALF + R)), z0 = c(Math.floor(z + HALF - R)), z1 = c(Math.ceil(z + HALF + R)); let n = 0; for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const k = j * 1024 + i; if (hyp(i - HALF + .5 - x, j - HALF + .5 - z) > R || cutData[k] > time - 4) continue; cutData[k] = time; n++; }
  if (n) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, cutTex); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 1024); gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, z0, x1 - x0 + 1, z1 - z0 + 1, gl.RED, gl.FLOAT, cutData, z0 * 1024 + x0); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.activeTexture(gl.TEXTURE0); }
}
let G = null; const NP = 160, PD = new Float32Array(NP * 6 * 7), CQ = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
XX.reg('drawFxLate', function beastPrints() {
  if (!T || inside()) return; let n = 0; const c = S.cam.pos, s = T.f[1] * 1.6; for (const p of T.P) { if (p.a < .02 || n >= NP || hyp(p.x - c[0], p.z - c[2]) > 60) continue; if (!p.h) { p.h = [0, 1, 2, 5].map(i => { const q = CQ[i], x = p.x + (q[0] * cos(p.w) + q[1] * sin(p.w)) * s, z = p.z + (-q[0] * sin(p.w) + q[1] * cos(p.w)) * s; return [x, gy(x, z, p.y + .5) + .035, z]; }); } const m = [0, 1, 2, 0, 2, 3]; for (let i = 0; i < 6; i++) { const o = (n * 6 + i) * 7, v = p.h[m[i]]; PD[o] = v[0]; PD[o + 1] = v[1]; PD[o + 2] = v[2]; PD[o + 3] = CQ[i][0]; PD[o + 4] = CQ[i][1]; PD[o + 5] = p.a; PD[o + 6] = T.f[0]; } n++; }
  if (!n) return; if (!G) { G = { p: program(PVS, PFS, 'beastPrint'), v: gl.createVertexArray(), b: gl.createBuffer() }; G.c = gl.getUniformLocation(G.p, 'uC'); gl.bindVertexArray(G.v); gl.bindBuffer(gl.ARRAY_BUFFER, G.b); gl.bufferData(gl.ARRAY_BUFFER, PD.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); }
  gl.useProgram(G.p); setCommon(G.p); gl.uniform3fv(G.c, T.c); gl.bindVertexArray(G.v); gl.bindBuffer(gl.ARRAY_BUFFER, G.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, PD, 0, n * 42); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, n * 6); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindVertexArray(null);
}, 'beastPrints');

// ---- 隨行 ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
const O = B.out = { b: null, o: null, x: 0, y: 0, z: 0, yaw: 0, C: [], idle: 0, st: '' }; let help = [0, 0];
function place(b, x, z, y) { gone(); O.b = b; O.x = x; O.z = z; O.y = y; O.yaw = P.yaw; O.C = [[x, z, y], [P.x, P.z, P.y]]; O.I = B.info(b.k); O.o = B.body(b, x, y, z, O.yaw, 1); O.lv = B.stage(b) + b.look; }
function gone() { if (O.o) try { O.o.dispose(); } catch (e) { /* 已收 */ } O.o = null; O.b = null; O.C.length = 0; }
const behind = () => { for (const [a, d] of [[2.6, 2], [-2.6, 2], [PI, 1.8], [1.6, 1.6], [-1.6, 1.6], [0, 2.2]]) { const x = P.x + sin(P.yaw + a) * d, z = P.z + cos(P.yaw + a) * d, y = gy(x, z, P.y + 1); if (Math.abs(y - P.y) < 1.2 && clear(x, z, y, .3) && !wet(x, z, y)) return [x, z, y]; } return [P.x, P.z, P.y]; };
XX.playerFx.addInteractable(O.it = { id: 'beast_out', x: 0, y: 0, z: 0, r: 1.7, prio: -4, label: () => '摸摸' + (O.b ? O.b.n : ''), mover: 1, get off() { return !O.o || O.o.hide || O.idle < 1.4 || inside() || PL.meditating || !!(XX.fight && XX.fight.on) || P.air || P.fly || !!T; }, onInteract: () => { if (!O.o) return; O.hold = 4.5; O.yaw = Math.atan2(P.x - O.x, P.z - O.z); B.petBody(O.b, O.o); } });
function follow(dt) {
  const b = B.comp, off = !b || inside() || XX.state === 'title' || XX.state === 'boot'; if (off || O.b !== b) { if (O.o) gone(); if (off) return; } if (!O.o) { if (P.fly || P.air || P.swim) return; const q = behind(); place(b, q[0], q[1], q[2]); B.shine(O.o, B.colOf(b), 16); }
  if (O.lv !== B.stage(b) + b.look) { O.lv = B.stage(b) + b.look; try { O.o.setStage(B.stage(b), b.look); } catch (e) { XX.logErr('beast:look', e); } }
  const o = O.o, C = O.C, d = hyp(P.x - O.x, P.z - O.z), away = P.fly || P.swim || P.onRaft || S.horse && d > 40, fight = !!(XX.fight && XX.fight.on), sp = O.sp = (O.sp || 0) + (Math.min(12, hyp(P.x - (O.px == null ? P.x : O.px), P.z - (O.pz == null ? P.z : O.pz)) / Math.max(dt, .001)) - (O.sp || 0)) * Math.min(1, dt * 7); O.px = P.x; O.pz = P.z; O.idle = sp < .3 && !P.air ? O.idle + dt : 0; if (O.hold > 0) O.hold -= dt;
  if (away || d > 26 || Math.abs(P.y - O.y) > 9) { if (!o.hide) B.shine(o, B.colOf(b), 10); o.hide = true; O.C.length = 0; if (!away && !P.air) { const q = behind(); O.x = q[0]; O.z = q[1]; O.y = q[2]; C.push([q[0], q[1], q[2]]); o.hide = false; o.x = O.x; o.y = O.y; o.z = O.z; B.shine(o, B.colOf(b), 14); } return; }
  const l = C[C.length - 1]; if (!P.air && (!l || hyp(P.x - l[0], P.z - l[1]) > .45)) { C.push([P.x, P.z, P.y]); if (C.length > 90) C.shift(); }
  const gap = fight ? 6.5 : 1.7 + O.I.r * 1.5; let L = 0; for (let i = C.length - 1; i > 0; i--) L += hyp(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]); if (C[0]) L += hyp(C[0][0] - O.x, C[0][1] - O.z);
  const back = fight && d < 5.2 && retreat(dt, d); if (back) { C.length = 0; C.push([O.x, O.z, O.y], [P.x, P.z, P.y]); } else if (!(O.hold > 0) && L > gap && C[0]) { const v = clamp((L - gap) * 1.9, .5, Math.max(O.I.run * 1.15, sp * 1.12 + .6) + Math.max(0, L - gap - 2) * .5); O.v = O.v + (v - O.v) * Math.min(1, dt * 5) || v; let s = Math.min(O.v * dt, L - gap); while (s > 0 && C.length) { const q = C[0], e = hyp(q[0] - O.x, q[1] - O.z); if (e <= s || e < .02) { O.x = q[0]; O.z = q[1]; s -= e; if (C.length < 2) break; C.shift(); } else { O.x += (q[0] - O.x) / e * s; O.z += (q[1] - O.z) / e * s; s = 0; } } const q = C[Math.min(1, C.length - 1)], w = Math.atan2(q[0] - O.x, q[1] - O.z); if (hyp(q[0] - O.x, q[1] - O.z) > .05) O.yaw += clamp(wrap(w - O.yaw), -dt * 8, dt * 8); if (O.st) { O.st = ''; o.set('idle'); } } else { O.v = 0; if (!(O.hold > 0)) idle(dt, fight); }
  O.y += (gy(O.x, O.z, O.y + 1.1) - O.y) * Math.min(1, dt * 14); if (!fight && (hyp(O.x - (O.gx || 0), O.z - (O.gz || 0)) > .9 || (O.gt -= dt) <= 0)) { O.gx = O.x; O.gz = O.z; O.gt = 6; part(O.x, O.z, O.v > 0 ? .6 : 1); }      // 草讓牠撥開，看得見牠
  const c = S.cam.pos; o.hide = hyp(c[0] - O.x, c[1] - O.y - o.h * .5, c[2] - O.z) < .9 + o.r; o.x = O.x; o.y = O.y; o.z = O.z; o.yaw = O.yaw; o.mood = B.mood(b) / 100; o.sleepy = XX.day && XX.day.isNight() ? .35 : 0; O.it.x = O.x; O.it.y = O.y; O.it.z = O.z;
}
// 打起來了：自己退到旁邊去，不擋在人和妖物中間
function retreat(dt, d) {
  O.hold = 0; let ex = 0, ez = 0; for (const e of XX.enemies || []) if (e.alive && hyp(e.x - P.x, e.z - P.z) < 14) { const l = hyp(P.x - e.x, P.z - e.z) || 1; ex += (P.x - e.x) / l; ez += (P.z - e.z) / l; } const l = hyp(ex, ez) || 1, k = 1 / (d || 1), a = Math.atan2((O.x - P.x) * k + ex / l * 1.2, (O.z - P.z) * k + ez / l * 1.2), s = O.I.run * 1.3 * dt;
  for (const t of [0, .5, -.5, 1, -1, 1.5, -1.5]) { const w = a + t, x = O.x + sin(w) * s, z = O.z + cos(w) * s, fx = O.x + sin(w) * .6, fz = O.z + cos(w) * .6, y = gy(fx, fz, O.y + 1); if (Math.abs(y - O.y) > .6 || wet(fx, fz, y) || !clear(fx, fz, y, .3)) continue; O.x = x; O.z = z; O.v = O.I.run; O.yaw += clamp(wrap(w - O.yaw), -dt * 9, dt * 9); if (O.st) { O.st = ''; O.o.set('idle'); } return true; }
  return false;
}
function idle(dt, fight) {      // 主人停下來了：打坐就坐在旁邊，站久了自己玩一會
  const o = O.o; if (fight) { if (O.st !== 'far') { O.st = 'far'; o.set('sit'); } return; } if (PL.meditating) { if (O.st !== 'med') { O.st = 'med'; o.set('sit'); } O.yaw += clamp(wrap(Math.atan2(P.x - O.x, P.z - O.z) + .5 - O.yaw), -dt * 2, dt * 2); return; }
  if (O.st === 'far' || O.st === 'med') { O.st = ''; o.set('idle'); } if (O.idle > .6 && O.idle < 4) O.yaw += clamp(wrap(Math.atan2(P.x - O.x, P.z - O.z) - O.yaw), -dt * 3, dt * 3); if (O.idle > 7 && !o.busy && O.st !== 'sit' && rnd() < dt * .16) { if (rnd() < .5) { O.st = 'sit'; o.set('sit'); } else { O.st = 'p'; o.set('play'); } }
}
// 小幫手：採集時偶爾多銜來一株，一天最多五株
XX.on('gatherXp', () => { if (!O.o || O.o.hide || inside()) return; const d = XX.day ? XX.day.n | 0 : 0; if (help[0] !== d) help = [d, 0]; if (help[1] >= 5 || rnd() > .08) return; help[1]++; XX.townLife.give('herb', 1); say(O.b.n + '也銜來了一株' + nm('herb') + '。'); O.o.set('happy'); });
XX.on('beastFed', b => { if (O.b !== b || !O.o) return; O.hold = 5; O.o.set('eat', { at: { x: O.x + sin(O.yaw) * (.3 + O.o.r), y: O.y, z: O.z + cos(O.yaw) * (.3 + O.o.r) }, on: n => { if (n === 'end' && O.o) O.o.set('happy'); } }); });

XX.reg('tick', function beastWild(dt) {
  if (XX.state === 'title' || XX.state === 'boot' || !XX.ready) return; dt = Math.min(dt, .1); if (cool > 0) cool -= dt; try { follow(dt); if (O.o) O.o.tick(dt); } catch (e) { XX.logErr('beast:out', e); gone(); } if (T) try { trailTick(dt); } catch (e) { XX.logErr('beast:trail', e); drop(); }
  if (ST && !(XX.fight && XX.fight.on)) { const k = ST; ST = 0; if (!T && !B.of(k) && startTrail(k)) B.data().pity[k] = 5; } const s = hyp(P.x - lastX, P.z - lastZ); lastX = P.x; lastZ = P.z; if (s < 2 && !P.fly && !P.air && !S.horse) { acc += s; if (acc > 45) { acc = 0; chance(.8); } }
}, 'beastWild');
})();
