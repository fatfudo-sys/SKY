// 99-r-cottage-2-room.js — 小鎮木屋：沈家後院，入宗前的家。一間草頂木屋（床、灶、工作台、妝台……）、一個小院（四塊田、井、瓜棚、雞舍、曬衣竿、老花樹）。
//   外面的小院照舊（白牆瓦房是正屋）；從正屋門口穿到後院，她的小木屋就在那裡，進出都在後院的柴門，出來站在外面的院門內。第一回先與沈嬸說過話，門才開。
//   床的歇息就是沈嬸給的那一個（XX.townLife.rest），沒有另外的好處；鏡子就是院門口的「對鏡梳妝」。
//   四塊田目前只有外觀；作物、佈置之後由種田與佈置模組接手。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, Kt = IN && IN.kit; if (!Kt || !Kt.farm || !IN.kinds.c_stove) return;
const PI = Math.PI, hyp = Math.hypot, P = S.player, say = Kt.say, rnd = Math.random, lerp = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const ID = 'shen-home', hour = () => S.tod, between = (a, b) => { const t = hour(); return a <= b ? t >= a && t < b : t >= a || t < b; };
const TL = () => XX.townLife, started = () => { const s = TL() && TL().state; return !s || !!s.sect || (s.main | 0) >= 1; };
IN.treeKind('c_plum', 'blossom', { s: .62 });

// ---- 可用的東西 ---------------------------------------------------------------------------------------------------------------
function rest(text) {
  const c = TL() && TL().rest && TL().rest(t => rest(t), '躺下歇一會兒'); if (!c) return null;
  return { name: '自己的床', seal: '憩', title: '', text: text || (between(5, 17) ? '被褥剛曬過，有日頭的味道。' : '沈嬸把被角都掖好了。窗外有蟲聲。'), choices: [c] };
}
function mirror() {
  const CR = XX.creator; if (!CR || !CR.open) return; if (CR.canMirror && !CR.canMirror()) { say('此刻不宜易容'); return; }
  const [x, z] = IN.toWorld(13.35, 3.35); P.x = x; P.z = z; P.vx = P.vz = 0; P.yaw = IN.YAW + PI;      // 站到妝台前、面向畫面這一側：鏡頭正對著她，背後是床與窗
  CR.open({ mode: 'mirror' });
}
const catLine = ['團子瞇起眼，咕嚕咕嚕地響。', '團子翻了個身，把肚皮露給妳。', '團子用頭蹭了蹭妳的手心。', '團子打了個呵欠，又把臉埋回去。'];

// ---- 雞：啄食、散步、見人就讓；天黑回舍 ------------------------------------------------------------------------------------------
const pose = (o, v) => { if (o.opt.v !== v) { o.opt.v = v; o.m = null; } };
const open_ = (x, z) => { if (x < 1 || z < 3.4 || x > 9.6 || z > 14.6 || IN.houseAt(x, z) >= 0) return false; const o = IN.objectAt(x, z); return !(o && o.layer === 1 && !o.kind.walk && o.kind.solid !== false); };
const clear = (x0, z0, x1, z1) => { const n = Math.ceil(hyp(x1 - x0, z1 - z0) / .25); for (let i = 1; i <= n; i++) if (!open_(lerp(x0, x1, i / n), lerp(z0, z1, i / n))) return false; return true; };
const turn = (o, a, k) => { const y = (o.opt.yaw || 0) + (o.r || 0) * PI / 2; o.opt.yaw = y + wrap(a - y) * Math.min(1, k) - (o.r || 0) * PI / 2; };
IN.kinds.c_hen.tick = function (o, dt) {
  const q = o.ai || (o.ai = { t: rnd() * 3, gx: o.x, gz: o.z, n: 0, step: 0, v: 0 }), ck = o.opt.c === 'chick', night = !between(5.2, 19.3); o.opt.s = ck ? .46 : o.opt.c === 'white' ? 1.12 : 1;
  if (o.hide) { if (!night && (q.t -= dt) < 0) { o.hide = false; q.t = 1; } return; }
  const [px, pz] = IN.toRoom(P.x, P.z), dx = o.x - px, dz = o.z - pz, d = hyp(dx, dz); let sp = 0;
  if (d < 1.15) { const a = Math.atan2(dx, dz) + (q.side || (q.side = rnd() < .5 ? -.5 : .5)), x = o.x + Math.sin(a) * .5, z = o.z + Math.cos(a) * .5; if (open_(x, z)) { q.gx = x; q.gz = z; } else q.side = -q.side; q.t = .8; q.run = .7; }
  if (q.run > 0) q.run -= dt; const gx = q.gx - o.x, gz = q.gz - o.z, l = hyp(gx, gz);
  if (l > .06) { sp = (q.run > 0 ? 1.9 : ck ? .75 : .42); const s = Math.min(l, sp * dt); o.x += gx / l * s; o.z += gz / l * s; turn(o, Math.atan2(gx, gz), dt * 9); q.step += dt * (q.run > 0 ? 13 : ck ? 9 : 5); pose(o, 2 + (q.step | 0) % 2); }
  else if (night) { if (hyp(o.x - 2.5, o.z - 7) < .5 || rnd() < .3) { o.hide = true; q.t = 2 + rnd() * 6; } else { q.gx = 2.5; q.gz = 7; if (!clear(o.x, o.z, 2.5, 7)) o.hide = true; } }
  else if ((q.t -= dt) < 0) {
    if (q.n > 0) { q.n--; const pk = o.opt.v === 1; pose(o, pk ? 0 : 1); q.t = pk ? .25 + rnd() * .7 : .16 + rnd() * .2; return; }
    pose(o, 0); q.t = .5 + rnd() * 1.6; const m = ck && IN.objs.find(e => e.opt.mom); for (let i = 0; i < 6; i++) { const a = rnd() * PI * 2, r = ck ? .25 + rnd() * .35 : .5 + rnd() * 1.6, x = (m ? m.x : o.x) + Math.sin(a) * r, z = (m ? m.z : o.z) + Math.cos(a) * r; if (clear(o.x, o.z, x, z)) { q.gx = x; q.gz = z; break; } } q.n = 2 + rnd() * 8 | 0;
  }
  o.y = IN.heightAt(o.x, o.z);
};

// ---- 貓「團子」：跟著日頭換地方睡，走路會繞開東西 ------------------------------------------------------------------------------------
const SPOT = [
  { x: 11.12, z: 7.42, y: 0, yaw: -.5, v: 0, h: [7, 17] },                                 // 門前的石階，曬太陽
  { x: 11.5, z: 1.25, y: .56, fx: 11.5, fz: 2.25, yaw: .5, v: 1, h: [6, 20] },           // 窗下的箱子上
  { x: 13.05, z: 1.7, y: .56, fx: 13.0, fz: 3.0, yaw: -.5, v: 0, h: [18, 8] },           // 床尾
  { x: 9.25, z: 2.75, y: 0, yaw: PI * .9, v: 0, h: [16, 9] },                             // 灶口前，暖的
  { x: 3.25, z: 5.5, y: 0, yaw: 1.2, v: 1, h: [7, 18] }                                  // 花樹下看雞
];
IN.kinds.c_cat.use = { label: '摸摸團子', r: 1.25, prio: .15, fn(o) { const q = o.ai; if (q && !q.path) q.t = Math.max(q.t, 6); say(catLine); try { HERO.expr.smile = 1.8; } catch (e) { /* not ready */ } } };
IN.kinds.c_cat.tick = function (o, dt) {
  const fit = SPOT.filter(s => between(s.h[0], s.h[1])), q = o.ai || (o.ai = { s: null, t: 0, path: null, i: 0, step: 0, hop: 0 });
  if (!q.s) { const s = q.s = o.opt.at0 != null ? SPOT[o.opt.at0] : fit[rnd() * fit.length | 0]; o.x = s.x; o.z = s.z; o.y = IN.heightAt(s.x, s.z) + s.y; o.opt.yaw = s.yaw; pose(o, s.v); q.t = 25 + rnd() * 40; }
  const at = o.off && o.off.it; if (at) { const w = IN.toWorld(o.x, o.z); at.x = w[0]; at.z = w[1]; at.y = IN.O[1] + o.y; }
  if (q.path) {
    const g = q.path[q.i]; if (g) { const dx = g[0] - o.x, dz = g[1] - o.z, l = hyp(dx, dz), s = .85 * dt; if (l <= s) { o.x = g[0]; o.z = g[1]; q.i++; } else { o.x += dx / l * s; o.z += dz / l * s; turn(o, Math.atan2(dx, dz), dt * 7); } q.step += dt * 6; pose(o, 2 + (q.step | 0) % 2); const h = IN.heightAt(o.x, o.z); o.y += (h - o.y) * Math.min(1, dt * 10); return; }
    const s = q.s; if (s.y && q.hop < 1) { q.hop = Math.min(1, q.hop + dt * 2.6); if (!q.from) q.from = [o.x, o.z, o.y]; const t = q.hop; o.x = lerp(q.from[0], s.x, t); o.z = lerp(q.from[1], s.z, t); o.y = lerp(q.from[2], IN.heightAt(s.x, s.z) + s.y, t) + Math.sin(t * PI) * .22; turn(o, Math.atan2(s.x - q.from[0], s.z - q.from[1]), dt * 14); return; }
    q.path = null; o.x = s.x; o.z = s.z; o.y = IN.heightAt(s.x, s.z) + s.y; o.opt.yaw = s.yaw; pose(o, 1); q.settle = 2; q.t = 30 + rnd() * 50; return;
  }
  if (q.settle > 0 && (q.settle -= dt) <= 0) pose(o, q.s.v); if (o.opt.v === 0) o.opt.s = 1 + .012 * Math.sin(time * 1.9);
  if ((q.t -= dt) < 0) { const L = fit.filter(s => s !== q.s), s = L[rnd() * L.length | 0]; if (!s) { q.t = 20; return; } const a = q.s, x0 = a.fx || o.x, z0 = a.fz || o.z, p = IN.path(x0, z0, s.fx || s.x, s.fz || s.z); if (!p) { q.t = 15; return; } if (a.fx) p.unshift([a.fx, a.fz]); o.opt.s = 1; q.s = s; q.path = p; q.i = 0; q.hop = 0; q.from = null; }
};
// ---- 粉蝶：白天在花間飛 ----------------------------------------------------------------------------------------------------------------
IN.kinds.c_fly.tick = function (o, dt) { const day = between(6.5, 17.6) && qName !== 'low'; o.hide = !day; if (!day) return; const q = o.ai || (o.ai = { x: o.x, z: o.z, p: rnd() * 9 }), t = time * .55 + q.p, x = q.x + Math.sin(t) * 1.3 + Math.sin(t * 2.7) * .4, z = q.z + Math.cos(t * .83) * 1.2 + Math.sin(t * 3.1) * .3; turn(o, Math.atan2(x - o.x, z - o.z), dt * 6); o.x = x; o.z = z; o.y = .75 + .30 * Math.sin(t * 1.9) + .07 * Math.sin(t * 13); o.opt.s = .9; pose(o, (time * 9 + q.p) % 1 < .5 ? 0 : 1); };

// ---- 房間 ------------------------------------------------------------------------------------------------------------------------------
// 從屋門彎到柴門的踏腳石
const path = []; { const A = [10.5, 8.15], B = [9.9, 10.6], C = [6.2, 10.9], E = [5, 15.0]; for (let i = 0; i < 12; i++) { const t = i / 11, u = 1 - t, f = k => u * u * u * A[k] + 3 * u * u * t * B[k] + 3 * u * t * t * C[k] + t * t * t * E[k], s = .80 + .12 * Math.sin(i * 2.3); path.push({ x: +(f(0) - s / 2).toFixed(2), z: +(f(1) - s / 2).toFixed(2), w: s, d: s * .95, y: .02, mat: 'pave' }); } }
const vines = []; for (const [x, z, r] of [[.5, 9.5, 1], [.5, 10.5, 1], [.5, 14.6, 1], [2.2, 15.5, 0], [7.4, 15.5, 0], [8.4, 15.5, 0], [12.6, 15.5, 0], [15.5, 9.2, 3], [15.5, 12.8, 3], [3.6, .5, 0]]) vines.push({ k: 'c_vine', at: [x, z], r, v: vines.length % 3, free: true });
IN.define({
  id: ID, name: '沈家小木屋', sub: '煙雨鎮 · 沈家後院', size: [16, 16], ground: { mat: 'grass', tufts: .8 }, surround: { kind: 'town' }, outside: [{ x: -49.5, z: -308, r: 1.5, person: 'shenShen' }], spawn: { x: 5, z: 13.4, yaw: PI }, cam: { h: 11 },
  houses: [{ x: 7, z: 1, w: 8, d: 6, y: .15, h: 2.75, style: 'cabin', floor: 'plank', fill: .46, roof: { kind: 'gable', thatch: 1, rh: 2.3, ov: .72, ovx: .5, tint: [.84, .84, .82] }, walls: {
    n: { win: [{ at: 4.4, w: 1.35, y: 1.0, h: 1.0, pat: 0 }, { at: 6.75, w: 1.25, y: 1.22, h: .85, pat: 1 }] }, e: { win: [{ at: 3.75, w: 1.5, y: 1.0, h: 1.05, pat: 0 }] },
    s: { door: [{ at: 3.5, w: 1.35, style: 'open' }], win: [{ at: 6.3, w: 1.3, y: .95, h: 1.05, pat: 0 }] }, w: { win: [{ at: 4.1, w: 1.3, y: .95, h: 1.05, pat: 0 }] } } }],
  walls: [{ style: 'fence', x0: .5, z0: .5, x1: 7, z1: .5, h: .95, t: .1 }, { style: 'fence', x0: .5, z0: .5, x1: .5, z1: 15.5, h: .95, t: .1 }, { style: 'fence', x0: .5, z0: 15.5, x1: 15.5, z1: 15.5, h: .95, t: .1, door: [{ at: 4.5, w: 1.6, style: 'none' }] }, { style: 'fence', x0: 15.5, z0: 15.5, x1: 15.5, z1: 7.3, h: .95, t: .1 }],
  floors: [{ x: 9.55, z: 7.14, w: 1.9, d: .62, y: .08, mat: 'stone', plinth: false }].concat(path),
  doors: [{ id: 'gate', x: 5, z: 15.05, yaw: PI, r: 1.4, to: 'exit', label: '回前院' }],
  objects: [
    // 屋裡：灶邊
    { k: 'c_stove', at: [8.5, 1.5], use: { label: '看看灶火', fn: () => say(between(5, 10) ? '鍋裡的粥咕嘟咕嘟，米香滿屋。' : between(10, 16) ? '灶裡埋著火種，鍋邊還是溫的。' : '柴火劈啪一聲，映得臉上暖烘烘的。') } }, { k: 'c_chimney', at: [9.12, 1.25], free: true }, { k: 'c_hang', at: [7.85, 1.25], v: 1, free: true }, { k: 'c_vat', at: [7.25, 2.25] }, { k: 'c_firewood', at: [7.25, 3.25], r: 1 }, { k: 'c_cupboard', at: [10, 1.25] }, { k: 'c_hang', at: [10.0, 1.25], free: true },
    // 飯桌
    { k: 'c_rug', at: [10.25, 4.25], size: [2.5, 2] }, { k: 'table', at: [10.25, 4.25] }, { k: 'c_meal', at: [10, 4.25] }, { k: 'c_oil', at: [10.75, 4] }, { k: 'stool', at: [10.25, 5.25] }, { k: 'stool', at: [9.25, 4.25] }, { k: 'stool', at: [10.75, 3.25] },
    // 床與妝台
    { k: 'c_bed', at: [13.75, 1.75], r: 3, use: { label: '歇一會兒', r: 1.9, prio: .3, fn: () => { const d = rest(); if (d) XX.ui.talk(d); } } }, { k: 'chest', at: [11.5, 1.25] }, { k: 'c_shelf', at: [12.52, 1.25], free: true }, { k: 'c_kite', at: [14.75, 1.80], r: 3, free: true },
    { k: 'c_dresser', at: [14.75, 3], r: 3, use: { label: '對鏡梳妝', prio: .3, when: started, fn: mirror } }, { k: 'c_fu', at: [14.75, 3.0], r: 3, h: 2.05, free: true }, { k: 'c_notch', at: [14.75, 3.72], r: 3, free: true, use: { label: '看看刻痕', r: 1.2, fn: () => say('一年一道刻痕。最高的那道，是去年除夕沈嬸替妳量的。') } },
    // 工作台、盆架、農具
    { k: 'c_bench', at: [14.5, 4.75], r: 3 }, { k: 'c_wash', at: [14.75, 5.75], r: 3 }, { k: 'c_tools', at: [14.75, 6.42], r: 3, free: true }, { k: 'lowtable', at: [13, 6.25] }, { k: 'scrolls', at: [13.25, 6.25] }, { k: 'candle', at: [12.75, 6.25] }, { k: 'cushion', at: [12.25, 6.25], c: 'indigo' }, { k: 'mat', at: [12.75, 6.25], size: [2, 1] },
    // 床邊與空處
    { k: 'c_rug', at: [13.0, 3.0], size: [1.5, 1] }, { k: 'c_kettle', at: [12.5, 4.75] }, { k: 'c_chair', at: [13.25, 4.75], r: 1 }, { k: 'cushion', at: [11.75, 5.0], c: 'ochre' }, { k: 'c_rack', at: [11.75, 6.75], r: 2 }, { k: 'c_yarn', at: [8.25, 5.75] },
    // 門邊
    { k: 'c_wheel', at: [7.75, 5.25], r: 1 }, { k: 'stool', at: [8.75, 5.25] }, { k: 'c_sacks', at: [7.75, 6.5], r: 2 }, { k: 'c_broom', at: [9.25, 6.75], r: 2 }, { k: 'jar', at: [7.25, 4.25], v: 1 },
    // 院子
    { k: 'lantern', at: [9.25, 7.25] }, { k: 'c_plum', at: [2.5, 2.5] }, { k: 'lowtable', at: [4.5, 4] }, { k: 'teaset', at: [4.5, 4] }, { k: 'stool', at: [4.75, 5] }, { k: 'stool', at: [3.5, 4] }, { k: 'bamboo', at: [6, 1.25], s: .8 }, { k: 'bamboo', at: [5.0, 1.25], s: .7 }, { k: 'rock', at: [1.5, 1.5], v: 1 },
    { k: 'c_coop', at: [1.5, 7], r: 1 }, { k: 'c_laundry', at: [4.5, 7.25] }, { k: 'c_well', at: [2.75, 9.75] }, { k: 'c_trellis', at: [1.75, 12.75] }, { k: 'c_block', at: [5.5, 5.75], r: 1 }, { k: 'woodpile', at: [6.75, 4.5], r: 3 }, { k: 'woodpile', at: [6.75, 3.5], r: 3 }, { k: 'c_stack', at: [8.25, 14.25] }, { k: 'c_mill', at: [8.5, 11.5] }, { k: 'c_trays', at: [13, 8.25] }, { k: 'jar', at: [8.25, 7.25], v: 0 }, { k: 'jar', at: [7.75, 7.25], v: 2 }, { k: 'planter', at: [12.5, 7.25], v: 1 },
    { k: 'c_gate', at: [5, 15.5], free: true }, { k: 'crate', at: [15.0, 7.75] },
    { k: 'field', at: [11.5, 11] }, { k: 'field', at: [14, 11] }, { k: 'field', at: [11.5, 13.5] }, { k: 'field', at: [14, 13.5] }, { k: 'c_crop', at: [11.5, 11], v: 0 }, { k: 'c_crop', at: [14, 11], v: 1 }, { k: 'c_crop', at: [11.5, 13.5], v: 2 }, { k: 'c_crop', at: [14, 13.5], v: 3 },
    { k: 'c_flowers', at: [3.25, 15], v: 0 }, { k: 'c_flowers', at: [6.75, 15], v: 1 }, { k: 'c_flowers', at: [6.25, 14.75], v: 2 }, { k: 'c_flowers', at: [1, 8.75], v: 1 }, { k: 'c_flowers', at: [6.75, 6.75], v: 2 }, { k: 'c_flowers', at: [6.25, 7], v: 0 }, { k: 'c_flowers', at: [15, 9], v: 0 }, { k: 'c_flowers', at: [14.75, 9.5], v: 1 }, { k: 'c_flowers', at: [9.75, 14.75], v: 1 }, { k: 'c_flowers', at: [1.25, 4], v: 2 }, { k: 'c_flowers', at: [3.5, 1.25], v: 1 },
    { k: 'c_hen', at: [4.25, 9], c: 'red', mom: 1 }, { k: 'c_hen', at: [5.75, 9.25], c: 'white' }, { k: 'c_hen', at: [4.75, 12.25], c: 'black' }, { k: 'c_hen', at: [4.25, 9.75], c: 'chick' }, { k: 'c_hen', at: [4.75, 9.25], c: 'chick' }, { k: 'c_hen', at: [3.75, 8.5], c: 'chick' },
    { k: 'c_cat', at: [11.12, 7.42], free: true }, { k: 'c_fly', at: [6.4, 7.4], c: 'w' }, { k: 'c_fly', at: [12.6, 11.5], c: 'y' }, { k: 'c_fly', at: [2.8, 12.6], c: 'w' }
  ].concat(vines).map(o => Object.assign({ fixed: true }, o)),
  people: [{ id: 'shenShen', name: '沈嬸', seal: '沈', look: 'woman,indigo,apron,bun', x: 8.3, z: 2.75, yaw: PI, hours: [5, 22.5], speed: .85,
    path: [[8.3, 2.7, 18, PI], [10.6, 8.7, 4, .4], [4.4, 8.05, 14, PI], [3.0, 12.7, 14, -PI / 2], [12.75, 9.45, 10, 0], [8.9, 5.9, 8, -PI * .6]],
    talk: () => { const t = TL(); if (t && t.talk) { t.talk('shenShen'); return null; } return '「回來啦？灶上有熱粥。」'; } }],
  allow: { jump: true }
});

// ---- 院子的小動靜：花瓣、螢火 ------------------------------------------------------------------------------------------------------------
let tp = 0, tf = 0;
IN._on.push({ tick(dt) {
  if (!IN.room || IN.room.id !== ID || !IN.view || parts.length > 1200) return; const low = qName === 'low', O = IN.O;
  if ((tp -= dt) < 0) { tp = low ? 1.1 : .42; const a = rnd() * PI * 2, r = Math.sqrt(rnd()) * 1.7, c = rnd(); spawnPart(O[0] + 2.5 + Math.sin(a) * r, O[1] + 2.4 + rnd() * 1.4, O[2] + 2.5 + Math.cos(a) * r, .1, -.1, .05, c < .5 ? [.98, .86, .86] : [.95, .74, .78], .030, .8, 7 + rnd() * 4, 1); }
  if (!between(5, 19) && (tf -= dt) < 0) { tf = low ? 1.3 : .5; const x = 1 + rnd() * 14, z = 8 + rnd() * 7.5, a = rnd() * PI * 2; spawnPart(O[0] + x, O[1] + .3 + rnd() * 1.1, O[2] + z, Math.sin(a) * .16, .05 + rnd() * .10, Math.cos(a) * .16, [.62, .95, .30], .020, 1, 2.2 + rnd() * 2, 5); const p = parts[parts.length - 1]; if (p) p.g = 0; }
} });

// ---- 外面的門：正屋的門口；出來站在院門內 ---------------------------------------------------------------------------------------------------
XX.onReady(() => {
  const T = XX.world && XX.world.town, L = T && (T.lots || []).find(q => q.id === 'home'); if (!L) return; const c = Math.cos(L.yaw), s = Math.sin(L.yaw), at = (lx, lz) => [L.x + c * lx + s * lz, L.z - s * lx + c * lz], a = at(0, 1.05), b = at(0, 5.7);
  IN.door({ id: 'shen-home', x: a[0], z: a[1], r: 1.7, prio: .2, room: ID, at: { x: 5, z: 13.4, yaw: PI }, label: '往後院小木屋', when: started, outX: b[0], outZ: b[1], yaw: L.yaw, cy: L.yaw });
}, 'cottage:door');
IN.cottage = ID;
if (/[#&]cottage\b/.test(location.hash)) XX.on('state', s => { if (s === 'play' && !IN.active) setTimeout(() => IN.enter(ID, { at: { x: 10.5, z: 6.2, yaw: PI } }), 1500); });
})();
