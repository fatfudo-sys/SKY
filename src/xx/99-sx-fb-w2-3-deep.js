// 99-sx-fb-w2-3-deep.js — 深處的規矩：十七個籠子與鈴、破布兔、水室裡睡著的蛛。
//   籠：左九右八，一共關過四十一個孩子。每個籠門上都有一根紅線，連著一只黑鈴。按一下：先按住鈴，站著不動就接著開鎖；中途走開或挨打，手一鬆，鈴就響，地上的骨頭會站起來兩具（最多三次，之後鈴就啞了）。還有人追著你的時候不能開。
//   有五個籠子不一樣（SPEC）：怕黑的、牽著手不放的、鋪稻草的、刻著十三的、空的。
//   孩子只有影子：從籠子裡站起來，走到石階口，在亮的地方回頭看一眼，然後往外走。打不到，也不會受傷。籠子不開也能走完；洞暖起來的時候，剩下的門會自己開。
const XX = window.XX, W = XX && XX.wangu, MD = XX && XX.modi, K = XX && XX.qzKit; if (!W || !W.walk) return;
const P = S.player, FI = MD.fires, M = K.M, { clamp, lerp, sst, hyp } = W.math, sin = Math.sin, cos = Math.cos, PI = Math.PI, on = W.on, N = 17, C = [-27, -26], OUT = [-19.6, -32.6];
W.CAGES = N; W.KIDS = 41; const many = i => i === 14 ? 0 : [1, 2, 4, 5, 7, 9, 11, 13, 15].includes(i) ? 3 : 2;      // 一個空的、七個籠子兩個、九個籠子三個 = 四十一
const SPEC = { 6: '兩個人牽著手，\n怎麼也不肯放開。', 9: '最大的那個先把稻草鋪平，\n才肯走出來。', 12: '門柱上刻著十三。\n日子劃到第十三天，就停了。', 14: '這個籠子是空的。\n門柱上歪歪刻著兩個字：阿滿。' };
const h1 = i => { const v = sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

// 籠子的位置：靠著牆排一圈，讓開兩條路與一盞燈。cv 是這一層的洞
let POS = null;
W.cages = () => POS; function place(o) {
  const L = []; for (let i = 0; i < 18; i++) { if (i === 11) continue; const a = (151 + i * 12.75) * PI / 180; let r = 9.5; for (; r < 14.5; r += .1) if (o.d(C[0] + sin(a) * (r + .1), C[1] + cos(a) * (r + .1)) > -1.35) break; const x = C[0] + sin(a) * r, z = C[1] + cos(a) * r; L.push({ i: L.length, x, z, yaw: a + PI, y: o.h(x, z), fx: x - sin(a) * 1.55, fz: z - cos(a) * 1.55 }); } return POS = L;
}
const CW = 1.95, CD = 1.55, CH = 1.62, BAR = [.47, .37, .29];
function cage(b, lod, c) {
  if (lod === 3) { b.box(0, -.2, 0, CW, CH + .2, CD, { skip: 4 }); return; } b.mat(M.ROCK, [.50, .48, .47], .85).aux(0); b.box(0, -.22, 0, CW + .22, .28, CD + .22, { skip: 4 }); b.mat(M.STRAW, [.62, .54, .38], .8); b.box(0, .055, -.05, CW - .2, .05, CD - .25, { skip: 4 }); b.mat(M.WOOD, BAR, .92).aux(0); const x = CW / 2, z = CD / 2, q = i => (h1(c.i * 31 + i) - .5) * .05;
  for (const [i, s, t] of [[0, -1, -1], [1, 1, -1], [2, -1, 1], [3, 1, 1]]) b.beam([s * x, 0, t * z], [s * x + q(i), CH + .10, t * z], .12, .12); for (const t of [-1, 1]) { b.beam([-x - .1, CH, t * z], [x + .1, CH + q(5 + t), t * z], .11, .11); b.beam([t * x, CH - .02, -z - .08], [t * x, CH - .02 + q(8 + t), z + .08], .10, .10); }
  const bars = lod === 2 ? 3 : 5; for (let i = 1; i < bars; i++) { const u = i / bars * 2 - 1; b.beam([u * x, .05, -z], [u * x + q(i + 12), CH, -z], .07, .07); for (const s of [-1, 1]) b.beam([s * x, .05, u * z], [s * x, CH, u * z + q(i + 20)], .07, .07); b.beam([u * x, CH + .05, -z], [u * x, CH + .05, z], .07, .06); }
  for (const s of [-1, 1]) for (const u of [.52, .74]) b.beam([s * u * x, .05, z], [s * u * x, CH, z], .065, .065); b.mat(M.CLOTH, [.52, .42, .31], .9); for (const s of [-1, 1]) b.box(s * x, CH - .12, z, .17, .10, .17, { skip: 0 });
}
// 門與鈴（全部一件）：門往外開；鈴掛在門楣上，紅線牽到鎖頭
const DK = new Float32Array(N), BL = Array.from({ length: N }, () => ({ s: 0, t: 0 }));
function door(b, c) {
  const k = DK[c.i], w = .92, z = CD / 2, B = BL[c.i], held = HB && HB.i === c.i; b.push(c.x, c.y, c.z, c.yaw); b.push(-w / 2, 0, z + .02, -1.9 * sst(0, 1, k)); b.mat(M.WOOD, [.52, .41, .31], .95).aux(0); for (const y of [.12, .80, 1.42]) b.beam([0, y, 0], [w, y, 0], .085, .07); for (let i = 0; i < 4; i++) b.beam([.05 + i * (w - .1) / 3, .08, .02], [.05 + i * (w - .1) / 3, 1.50, .02], .06, .06);
  b.mat(M.IRON, [.50, .42, .36], .95); b.box(w - .06, .68, .06, .17, .19, .08, { ch: .015, skip: 0 }); b.pop();
  if (k < .5) { b.mat(M.CLOTH, [.72, .13, .09], 1); b.beam([w / 2 - .08, .84, z + .10], [.16, CH + .02, z + .16], .016, .016); }
  const a = held ? 0 : B.s * sin(B.t * 13) * .75; b.push(.16, CH + .04, z + .16, 0, 0, a); b.mat(M.CLOTH, [.72, .13, .09], 1); b.beam([0, 0, 0], [0, .16, -.06], .02, .02); b.mat(M.IRON, [.30, .30, .34], 1); b.lathe(0, -.23, 0, [[.105, 0], [.110, .03], [.080, .10], [.060, .17], [.030, .22], [0, .23]], 8); b.mat(M.GLOW, held ? [1, .56, .22] : k > .5 ? [.02, .02, .03] : [.26, .44, .78], 1).aux(0); b.lathe(0, -.265, 0, [[0, 0], [.028, .015], [.028, .04], [0, .055]], 6); b.pop(); b.pop();
}
// 破布兔：灰白，一隻耳朵縫過
const rabbit = b => { b.mat(M.CLOTH, [.80, .74, .66], 1).aux(0); b.lathe(0, 0, 0, [[0, 0], [.075, .02], [.085, .08], [.060, .15], [0, .17]], 8); b.lathe(0, .15, .01, [[0, 0], [.055, .02], [.062, .06], [.04, .11], [0, .12]], 8); for (const s of [-1, 1]) { b.push(s * .028, .25, 0, 0, s > 0 ? .5 : -.1, -s * .22); b.box(0, 0, 0, .036, .15, .018, { ch: .006 }); b.pop(); b.box(s * .05, .01, .07, .045, .035, .09, { ch: .01 }); } b.mat(M.CLOTH, [.62, .14, .11], 1); b.box(.012, .33, .03, .03, .012, .012, {}); b.mat(M.GLOW, [.10, .08, .07], 1); for (const s of [-1, 1]) b.box(s * .024, .215, .066, .012, .012, .008, {}); };

let DM = null, RB = null, HB = null, dirty = 0, KD = [];
MD.floor('wangu', 2, {
  groups: [{ id: 'b2x', hall: 1, r: 8, when: 'call', up: 1.5, away: 7, list: [['qz_bone_puppet', 2]] }, { id: 'b3', asleep: true }],
  build(o) {
    place(o); for (const c of POS) { o.at(c.x, c.z, c.yaw, (b, lod) => (W.look.cage || cage)(b, lod, c), { r: 1.6 }); o.block(c.x, c.z, [CW + .1, CD + .1, c.yaw]); }
    DM = W.batch(o, { x: C[0], z: C[1], y: o.h(C[0], C[1]), r: 15, far: 60, build(b) { for (const c of POS) (W.look.door || door)(b, c, { k: DK[c.i], held: HB && HB.i === c.i, bell: BL[c.i] }); } });
    const x = -4.9, z = -49.6; o.at(x, z, .6, (b, lod) => { if (lod === 3) return; b.mat(M.ROCK, [.62, .60, .58], .9).aux(0); b.lathe(0, 0, 0, [[.42, -.2], [.40, .12], [.30, .24], [0, .26]], 8); }, { r: 1 }); RB = o.mover({ x, z, y: o.h(x, z) + .25, yaw: .9, r: 1, far: 26, solid: false, build: rabbit });
  },
  unload() { DM = RB = null; POS = null; }, enter, tick,
  clear(G) { if (G.id === 'b2') W.say('', '沒有人守著了。\n籠子裡，還有人。'); if (G.id === 'b3') W.say('', '水聲又聽得見了。'); }
});

// ================= 進來 =================
function kidsOf(c) { const n = many(c.i), L = []; for (let j = 0; j < n; j++) { const u = n === 2 ? (j - .5) * .78 : (j - 1) * .56, v = -.12 + (h1(c.i * 7 + j) - .5) * .34 - (n === 3 && j === 1 ? .16 : 0), s = sin(c.yaw), q = cos(c.yaw), x = c.x + u * q + v * s, z = c.z - u * s + v * q, w = W.L(x, z); L.push({ x: w[0], z: w[1], y: MD.live.y + c.y + .07, h: .74 + .36 * h1(c.i * 13 + j * 5), pose: 0, seed: h1(c.i * 19 + j * 3), a: .96, hair: Math.floor(h1(c.i * 3 + j * 11) * 4), ph: h1(j + c.i) * 6, cage: c.i, home: true }); } return L; }
function enter(run) {
  const g = W.bag(); HB = null; DARK = null; freeQ.length = 0; W.kids.length = 0; KD = []; if (run.won) for (let i = 0; i < N; i++) if (!g.cage.includes(i)) g.cage.push(i);
  for (const c of POS) { const o = g.cage.includes(c.i); DK[c.i] = o ? 1 : 0; BL[c.i].s = 0; if (!o) { const L = kidsOf(c); KD[c.i] = L; W.kids.push(...L); }
    MD.act({ id: 'wg_cage' + c.i, x: c.fx, z: c.fz, r: 1.75, prio: .66, label: () => chased() ? '先把守著的人引開' : HB && HB.i === c.i ? '開鎖' : '開籠子', when: () => DK[c.i] === 0 && !W.busy() && !W.has('cage', c.i), onInteract: () => { if (chased()) { FB_tell('還有人追著你。先把守著的人引開。'); return; } if (HB && HB.i === c.i || mute()) unlock(c); else grab(c); } }); }
  if (DM) DM.redo(); if (RB) RB.hide = !!g.rabbit; MD.act({ id: 'wg_rabbit', x: -4.9, z: -49.3, r: 1.9, prio: .6, label: '撿起破布兔', when: () => !W.bag().rabbit, onInteract() { W.bag().rabbit = 1; RB.hide = true; MD.note(); W.say('', '一隻破布兔，耳朵縫過兩次。\n你把牠帶在身上。'); } });
}

// ================= 按鈴、開鎖 =================
const FB_tell = t => XX.fuben && XX.fuben.tell ? XX.fuben.tell(t) : W.toast(t);
/** 還有人在追你（十六公尺內）：籠子先不開，走著的孩子先停下來 */
const chased = W.chased = r => { for (const e of XX.enemies) if (e.alive && e.md && (e.aggro || e.upT > 0) && hyp(e.x - P.x, e.z - P.z) < (r || 16)) return true; return false; };
const mute = () => (W.bag().bell | 0) >= 3, wpos = c => { const w = W.L(c.x + sin(c.yaw) * .8, c.z + cos(c.yaw) * .8); return { x: w[0], z: w[1], y: MD.live.y + c.y + 1.35 }; };
function grab(c) { let_go(); W.hold(Object.assign(wpos(c), { sec: .5, done() { HB = { i: c.i, x: P.x, z: P.z, t: 0, hp: XX.player.hp }; dirty = 1; W.sfx.hush(); W.once('bell', '', '鈴被你按住了。站著別動。'); }, cancel() { ring(c); } })); }
function unlock(c) { if (HB) HB.busy = 1; W.hold(Object.assign(wpos(c), { sec: mute() ? .7 : 1.1, done() { HB = null; open(c, true); }, cancel() { if (HB) { HB = null; ring(c); } } })); }
function let_go() { if (!HB) return; const c = POS[HB.i]; HB = null; ring(c); }
function ring(c) {      // 手鬆了：鈴響，地上一圈紅光走出去
  const g = W.bag(); dirty = 1; BL[c.i].s = 1; BL[c.i].t = 0; const w = wpos(c); if (mute()) return; W.sfx.bell(w.x, w.z); W.ripple = { x: w.x, z: w.z, t: 0 }; g.bell = (g.bell | 0) + 1; MD.note(); if (W.call('b2x')) { W.sfx.bones(); W.say('', mute() ? '鈴響了。……線斷了，鈴啞了。' : '鈴響了。地上的骨頭聽見了。'); }
}
function route(k) { const a = W.L(OUT[0], OUT[1]), b = W.L(-7.2, -44.2), p = W.path(k.x, k.z, a[0], a[1], 99, 1), q = W.path(a[0], a[1], b[0], b[1], 99, 1); return [p.concat([a], q, [b]), p.length + 1]; }
let DARK = null; const DARK_NOW = c => !!(DARK && DARK.c === c);      // 怕黑的那一籠：等旁邊的燈亮
const lampBy = c => { let b = null, bd = 1e9; const w = W.L(c.x, c.z); for (const q of FI.list()) if (!q.d.temp) { const d = hyp(q.x - w[0], q.z - w[1]); if (d < bd) { bd = d; b = q.id; } } return bd < 12 ? b : null; };
const stop = () => chased(18);      // 還在打：孩子先蹲在路邊等
function send(c, L, f, seen) {
  const g = W.bag(), hand = c.i === 6 || c.i % 5 === 1 && L.length > 1; let wait = c.i === 9 ? 2.6 : .9; L.forEach((k, j) => { if (hand && j === 1) return;
    const [p, i] = route({ x: f[0], z: f[1] }), gift = g.rabbit === 1 && seen && !hand && j === L.length - 1; if (gift) {      // 破布兔：最小的那個走到你身邊，停下來，才伸手
      g.rabbit = 2; g.rab = c.i; MD.note(); k.h = .76; const dx = P.x - f[0], dz = P.z - f[1], l = hyp(dx, dz) || 1, q = l > 1.5 ? [P.x - dx / l * .95 + dz / l * .25, P.z - dz / l * .95 - dx / l * .25] : f; W.walk(k, [f, q, ...p], { look: 2, wait: .5, wave: false, sp: 1.25, hold: stop, seen: () => W.say('', '最小的那個走過來，伸出手，\n把破布兔抱了過去。') }); return; }
    W.walk(k, [f, ...p], { look: i + 1, wait, wave: j === 0 || h1(c.i + j) > .5, sp: 1.4 + h1(c.i * 5 + j) * .45, hold: stop, mate: hand && j === 0 ? L[1] : null }); wait += .9 + h1(c.i * 9 + j) * .8; });
}
function open(c, seen) {
  if (!W.put('cage', c.i)) return false; DK[c.i] = .01; dirty = 1; const g = W.bag(), L = KD[c.i] || []; KD[c.i] = null; W.sfx.lock(); if (!MD.live || MD.run.F.f !== 2) return true;
  const f = W.L(c.fx, c.fz), dark = c.i === 3 && seen ? lampBy(c) : null; if (dark && !FI.is(dark)) { DARK = { L, f, id: dark, c, t: 0 }; for (const k of L) k.home = false; W.say('', '外面太黑，他們不敢出來。\n點亮旁邊那盞燈。'); } else send(c, L, f, seen);
  if (seen && !DARK_NOW(c)) { if (SPEC[c.i]) W.say('', SPEC[c.i]); else W.once('cage', '', '小小的影子站了起來，\n往有光的地方走。'); W.sfx.steps(); if (g.cage.length === N) W.say('', '十七個籠子都空了。'); if (W.tell) W.tell('cage'); } return true;
}
/** 還關著的門一扇一扇自己開（結局、或別的檔案要用）；回傳還有幾扇 */
W.freeAll = () => { const L = []; for (let i = 0; i < N; i++) if (!W.has('cage', i)) L.push(i); if (POS && MD.run && MD.run.F.f === 2) L.forEach((i, n) => freeQ.push([POS[i], n * .35])); return L.length; };
const freeQ = []; W.freed = () => W.bag().cage.reduce((n, i) => n + many(i), 0); W.openCage = i => open(POS[i], true);

// ================= 每幀 =================
let slow = 0;
function tick(dt, run) {
  if (!POS) return; const lx = P.x - run.s.x, lz = P.z - run.s.z, near = hyp(lx - C[0], lz - C[1]) < 17;
  if (HB && !HB.busy && HB.t > .25 && HB.t < 6 && hyp(P.x - HB.x, P.z - HB.z) < .3 && !W.busy() && !P.air) unlock(POS[HB.i]);      // 站著不動，就接著開鎖
  if (DARK) { DARK.t += dt; for (const k of DARK.L) k.pose = Math.min(1, (k.pose || 0) + dt * .8); if (FI.is(DARK.id) || FI.warm > .4) { const d = DARK; DARK = null; send(d.c, d.L, d.f, true); W.say('', '有光了。\n他們一個跟著一個，走了出來。'); W.sfx.steps(); } }
  if (HB && !HB.busy) { HB.t += dt; if (hyp(P.x - HB.x, P.z - HB.z) > 1.1 || HB.t > 7 || XX.player.hp < HB.hp - XX.player.hpMax * .04) let_go(); }
  let mv = false; for (const c of POS) { const i = c.i, g = DK[i] > 0 ? 1 : 0; if (DK[i] !== g) { DK[i] = Math.min(1, DK[i] + dt * .9); mv = true; } const B = BL[i]; if (B.s > 0) { B.t += dt; B.s = Math.max(0, B.s - dt * .7); mv = true; } } if ((mv || dirty) && near) { dirty = 0; DM.redo(); } else if (mv) dirty = 1;
  if (W.ripple) { const q = W.ripple; q.t += dt; const k = q.t / 1.2; if (k >= 1) W.ripple = null; else for (const s of [0, .22]) { const u = k - s; if (u > 0) W.fx.ring(q.x, q.z, .5 + 9 * u, .4, [1.15, .28, .14], 1 - k); } }
  if (HB) { const c = POS[HB.i], w = W.L(c.fx, c.fz); W.fx.ring(w[0], w[1], .85, .14, [1.1, .62, .24], .8 * (1 - HB.t / 7)); }
  for (let i = freeQ.length - 1; i >= 0; i--) if ((freeQ[i][1] -= dt) <= 0) open(freeQ.splice(i, 1)[0][0], false);
  if ((slow -= dt) > 0) return; slow = .25;
  const g3 = MD.group('b3'); if (g3 && g3.st === 'up') for (const e of g3.foes) if (e.alive && hyp(e.x - P.x, e.z - P.z) < 3.4) { MD.wake('b3'); break; }      // 水聲蓋過腳步：走到眼前才會醒
  if ((FI.warm > .5 || run.won) && !freeQ.length && W.bag().cage.length < N) W.freeAll();
  if (hyp(lx - 17, lz + 34) < 4 && !run.done.has('b3')) W.once('b3', '', '水聲很大，蓋過了腳步。\n牠們睡著，離遠一點走。'); if (near && hyp(lx - C[0], lz - C[1]) < 14) W.once('b2', '', run.past ? '籠子還在。影子也還在。' : '籠子。左邊九個，右邊八個。\n每扇門上都有一只鈴。');
}
W.deep = { DK, BL, get held() { return HB; }, grab: i => grab(POS[i]), unlock: i => unlock(POS[i]) };
