// 99-sw-wei-7-under.js — 塔底暗道（wei-under）與茶鋪底下的窖（wei-cellar）兩間室內；stealth：三道從石縫照進來的光，一道一道過；塔後的獸欄、坊市外巷那塊會動的板子；左肩的繃帶。
//   stealth 不會失敗：被照到，外頭的人停一下，記一筆（wei.r4.lit，之後多一個巡山的），人站在原地不動。整段彎著腰走，跑不起來。
//   屋裡站著誰由手邊那一步決定：步驟的 o.who 或 o.folk 有他的名字、o.room 是這一間，他才在。站的位置寫在下面 PEOPLE。
(() => {
'use strict';
const XX = window.XX, W = XX && XX.wei, IN = XX && XX.interior, Kt = IN && IN.kit, SITE = XX && XX.weiSite, BK = XX && XX.qzKit; if (!W || !Kt || !SITE || !BK) return;
const G = XX.saga, I = G._int, P = S.player, { C, M, parts: Q } = Kt, CER = Q.CER, PI = Math.PI, rng = Q.rng, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, arr = t => (Array.isArray(t) ? t : [t]), toast = m => { try { XX.ui.toast(G.t(m)); } catch (e) { /* hud */ } };
const K = (id, o) => IN.kind('wei_' + id, o), cloth = (b, c, k) => b.mat(M.CLOTH, c, k).aux(1), WALL = -.15;

// =====================================================================================================
// 1. 物件
// =====================================================================================================
// 牆上一道石縫：外面的紅光從縫裡透進來
K('slit', { size: [2, .5], h: 2.3, layer: 'wall', contact: 0, noFade: 1, build(b, o, lod) {
  const r = rng(.31 + (o.v || 0) * .2), z = WALL + .16; b.mat(M.DARK, [.05, .03, .03]); b.box(0, 1.18, z - .02, 1.5, .62, .03, { skip: 0 }); b.mat(M.GLOW, [.95, .20, .08]).aux(0); b.sheet((u, v) => { const x = (u - .5) * 1.44, h = .10 + .06 * sin(u * 9 + (o.v || 0)) + .05 * sin(u * 21); return [x, 1.48 + .10 * sin(u * 5 + (o.v || 0) * 2) + (v - .5) * h * (1 - Math.pow(Math.abs(u - .5) * 2, 4)), z + .004]; }, 16, 1, .4, .1);
  b.mat(M.ROCK, [1.06, .98, .92]); const n = lod ? 5 : 9; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 1.6 - .8, w = .13 + r() * .07; b.lump(x, 1.48 + .10 * sin((x / 1.44 + .5) * 5 + (o.v || 0) * 2) + s * (.20 + r() * .05), z + .03, w, .13 + r() * .04, .10 + r() * .05, lod ? 5 : 8, lod ? 4 : 5, .45, r); }
} });
// 垂在出口的枯藤；縫裡有星光
K('vines', { size: [3, .5], h: 2.6, layer: 'wall', contact: 0, noFade: 1, build(b, o, lod) {
  const z = WALL + .10, r = rng(.52); b.mat(M.GLOW, [.10, .14, .24]).aux(0); b.sheet((u, v) => { const w = 1.02 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, v - .45) / .55, 2))); return [(u - .5) * 2 * w + .06 * sin(v * 9 + u), .02 + v * 2.05, z]; }, 6, 10, 1, 1);
  if (!lod) { b.mat(M.GLOW, [.86, .92, 1]).aux(0); for (let i = 0; i < 13; i++) b.lump((r() - .5) * 1.5, .7 + r() * 1.1, z + .006, .009 + r() * .008, .009 + r() * .008, .003, 5, 3, 0, r); }
  b.mat(M.ROCK, [1.04, .98, .92]); for (let i = 0; i < (lod ? 9 : 15); i++) { const a = -.15 + i / (lod ? 8 : 14) * (PI + .3), x = cos(a) * 1.20, y = Math.max(.1, .95 + sin(a) * 1.22); b.lump(x, y, z + .10, .26 + r() * .1, .24 + r() * .1, .20, 8, 5, .4, r); }
  for (let i = 0; i < (lod ? 12 : 26); i++) { const x = (i / (lod ? 11 : 25) - .5) * 2.1 + (r() - .5) * .1, L = 1.0 + r() * 1.1, y0 = 2.16 - Math.abs(x) * .35; let p = null; for (let k = 0; k <= 5; k++) { const q = [x + sin(k * 1.3 + i) * .05, y0 - L * k / 5, z + .16 + sin(k + i * 2) * .04]; if (p) { b.mat(M.WOOD, [.42, .33, .22], .8 + r() * .4); b.pole(p, q, .012 - k * .0014, .011 - k * .0014, lod ? 3 : 4); } p = q; if (!lod && k && r() < .6) { b.mat(M.LEAF, [.42, .34, .17]).aux(1); b.lump(q[0] + (r() - .5) * .08, q[1], q[2] + .02, .05, .025, .035, 5, 3, .3, r); } } }
} });
// 紙燈：一根竹竿插在石縫裡，挑著一盞
K('paperlamp', { size: [.5, .5], h: 1.9, round: 1, contact: .5, noFade: 1, lamp: { x: .1, y: 1.42, z: .1, r: 7.5, k: 1.15, col: [1, .66, .34], always: 1, halo: .5 }, build(b, o, lod) { b.mat(M.ROCK, [1, .95, .9]); b.lump(0, .06, 0, .22, .10, .20, 8, 5, .4, rng(.4)); b.mat(M.BAMBOO); b.pole([-.05, .05, 0], [.10, 1.86, .06], .017, .013, 7); Q.lantern(b, lod, .11, 1.30, .08, .14, [1, .74, .42], { cord: .30 }); } });
// 牆上的鬼臉：五張，一張空鉤
K('masks', { size: [2, .5], h: 2, layer: 'wall', contact: 0, noFade: 1, lod: 1, build(b, o, lod) {
  const z = WALL + .06; b.mat(M.PLANK, C.dark); b.box(0, 1.60, z, 1.9, .09, .05, { ch: .01, skip: 0 }); const col = [[.62, .14, .10], [.86, .82, .72], [.16, .28, .24], [.70, .52, .20], [.18, .15, .16]], r = rng(.8);
  for (let i = 0; i < 6; i++) { const x = -.80 + i * .32; b.mat(M.IRON); b.beam([x, 1.60, z + .02], [x, 1.63, z + .07], .012, .012); if (i === 3) continue; const c = col[i % 5]; b.push(x, 1.42, z + .06, 0, 0, (r() - .5) * .10); b.mat(M.LACQ, c); b.sheet((u, v) => { const a = (u - .5) * 2.5, y = (.5 - v) * .30, w = .112 * Math.sqrt(Math.max(.05, 1 - Math.pow((v - .42) * 1.75, 2))); return [sin(a) * w, y, cos(a) * w * .62 + .018 * Math.exp(-Math.pow((u - .5) * 9, 2)) * (v > .3 && v < .68 ? 1 : .2)]; }, lod ? 6 : 12, lod ? 5 : 10, .3, .3);
    b.mat(M.DARK, [.03, .02, .02]); for (const s of [-1, 1]) b.lump(s * .040, .032, .062, .021, .012, .010, 7, 4, 0, r); b.box(0, -.082, .052, .070, .015, .010); b.mat(M.CLOTH, i % 2 ? [.70, .16, .12] : [.92, .86, .70]).aux(1); for (const s of [-1, 1]) { b.beam([s * .018, .062, .068], [s * .072, .080, .048], .014, .006); b.lump(s * .062, -.030, .046, .016, .016, .006, 6, 3, 0, r); } if (i % 5 === 0 || i === 4) { b.mat(M.CERAMIC, [.92, .88, .76]); for (const s of [-1, 1]) b.pole([s * .052, .128, .030], [s * .084, .205, .028], .014, .002, 5); } b.pop(); }
} });
// 一排醋缸：粗陶，紅布封口，一缸敞著
K('vats', { size: [2.5, 1], h: 1, contact: .3, lod: 1, build(b, o, lod) { const r = rng(.27 + (o.v || 0)); for (let i = 0; i < 3; i++) { const x = -.80 + i * .80, s = .92 + r() * .16, n = lod ? 9 : 16; b.mat(CER, [.34, .22, .15], .9 + r() * .2).aux(1); b.push(x, 0, (r() - .5) * .10); b.lathe(0, 0, 0, [[.22 * s, 0], [.34 * s, .16], [.385 * s, .40], [.34 * s, .64], [.25 * s, .76], [.27 * s, .80]], n); if (i === 1) { b.mat(M.DARK, [.10, .045, .03]); b.lathe(0, .73 * s, 0, [[.24 * s, 0], [0, .001]], n); b.mat(M.WOOD, C.mid); b.pole([-.10, .6, .05], [.24, 1.06, -.12], .016, .016, 5); } else { cloth(b, [.58, .12, .09]); b.lump(0, .81 * s, 0, .27 * s, .055, .27 * s, n, 5, .06, r); b.mat(M.CLOTH, [.80, .68, .42]).aux(1); b.lathe(0, .74 * s, 0, [[.262 * s, 0], [.27 * s, .02], [.262 * s, .04]], n); } b.pop(); } if (!lod) { b.mat(M.PLANK, C.pale); b.push(.80, .42, .375, 0, .1); b.box(0, 0, 0, .15, .17, .012); cloth(b, [.12, .1, .1]); Kt.text(b, '醋', 0, .085, .012, .12, { n: 18 }); b.pop(); } } });
// 長板凳上鋪著一條舊褥，一卷布、一只碎掉的紫罐
K('cot', { size: [2, 1], h: .5, contact: .3, build(b, o, lod) { b.mat(M.WOOD, C.dark); for (const x of [-.8, .8]) for (const z of [-.26, .26]) b.beam([x, 0, z * 1.2], [x * .97, .40, z], .06, .06, { ch: .01 }); b.mat(M.PLANK, C.mid); b.box(0, .40, 0, 1.86, .06, .66, { ch: .014 }); cloth(b, [.44, .46, .50]); b.box(0, .455, 0, 1.70, .05, .60, { ch: .02 }); cloth(b, [.88, .84, .74]); b.pole([.52, .54, .10], [.74, .54, .10], .045, .045, lod ? 6 : 10); b.sheet((u, v) => [.52 - u * .34, .509 + .004 * sin(u * 12), .14 - v * .09], 4, 1, .3, .1); if (!lod) { b.mat(M.CERAMIC, [.44, .22, .52]); const r = rng(.6); for (let i = 0; i < 7; i++) b.lump(-.5 + (r() - .5) * .34, .515, .1 + (r() - .5) * .3, .03 + r() * .02, .008, .022, 5, 3, .4, r); } } });
// 往上的木梯與頭頂那塊板
K('ladder', { size: [1, 1], h: 2.6, contact: .4, noFade: 1, build(b, o, lod) { b.mat(M.WOOD, C.mid); for (const x of [-.28, .28]) b.beam([x, 0, .34], [x * .92, 2.62, -.34], .07, .05, { ch: .012 }); for (let i = 1; i < 9; i++) { const t = i / 9; b.pole([-.30, t * 2.6, .34 - t * .68], [.30, t * 2.6, .34 - t * .68], .022, .022, lod ? 4 : 6); } b.mat(M.PLANK, C.dark); b.box(0, 2.56, -.30, 1.0, .06, .9, { ch: .012, skip: 0 }); b.mat(M.GLOW, [.30, .36, .50]).aux(0); b.box(0, 2.552, .16, .92, .008, .02, { skip: 0 }); } });
K('rubble', { size: [1, 1], h: .5, contact: .3, round: 1, build(b, o, lod) { const r = rng(.13 + (o.v || 0) * .17); b.mat(M.ROCK, [1.04, .98, .90]); for (let i = 0; i < (lod ? 4 : 7); i++) { const s = .28 - i * .025; b.lump((r() - .5) * .55, s * .45, (r() - .5) * .55, s, s * .72, s * .9, lod ? 6 : 9, lod ? 4 : 6, .45, r); } } });
K('bones', { size: [1, .5], h: .2, contact: .5, solid: false, walk: 1, build(b, o, lod) { cloth(b, [.40, .33, .24]); b.sheet((u, v) => [(u - .5) * .8, .012 + .05 * Math.abs(sin(u * 7 + v * 5)), (v - .5) * .44], 8, 5, .6, .3); b.mat(M.IRON, [.44, .36, .30]); b.pole([-.2, .06, .1], [.42, .05, -.14], .016, .012, 5); b.box(.44, .02, -.15, .16, .05, .05); if (!lod) { b.mat(M.PAPER || M.CLOTH, [.86, .80, .66]); b.lump(-.24, .06, -.05, .05, .045, .05, 7, 4, .1, rng(.4)); } } });

// =====================================================================================================
// 2. 兩間室內與門
// =====================================================================================================
// 暗道：八乘三十四。三面隔牆，開口一左一右；每兩面牆之間，東牆有一道縫
const BEND = [[29.5, 1.6], [22, 6.4], [14, 1.6], [6.5, 6.4]];      // [z, 開口在屋裡的 x]
IN.define({ id: 'wei-under', name: '藏經塔底・暗道', sub: '雲夢宗 · 地下', ground: null, size: [9, 35], spawn: { x: 4.5, z: 32, yaw: PI }, cam: { h: 11, min: 8, max: 15 }, allow: { combat: false, jump: false },
  houses: [{ x: .5, z: .5, w: 8, d: 34, y: 0, h: 2.7, roof: null, dim: 1, style: 'rock', floor: 'flag', walls: { n: {}, e: {}, s: { door: [{ at: 4, w: 1.6, style: 'closed' }] }, w: {} } }],
  walls: BEND.map(([z, x]) => ({ house: 0, style: 'rock', x0: .5, z0: z, x1: 8.5, z1: z, t: .34, door: [{ at: x, w: 2.2, style: 'none' }] })),
  doors: [{ id: 'out', x: 4.5, z: 33.6, yaw: PI, r: 1.3, to: 'exit', label: '回塔上' }],
  objects: [{ k: 'wei_paperlamp', at: [6.75, 32.75] }, { k: 'wei_paperlamp', at: [1.25, 31.25] }, { k: 'wei_slit', at: [8.25, 26], r: 3, free: 1, v: 0 }, { k: 'wei_slit', at: [8.25, 18], r: 3, free: 1, v: 1 }, { k: 'wei_slit', at: [8.25, 10], r: 3, free: 1, v: 2 }, { k: 'wei_vines', at: [4.5, .75], r: 0, free: 1 },
    { k: 'wei_rubble', at: [7.5, 28.5], v: 1 }, { k: 'wei_rubble', at: [1.5, 23.5], v: 2 }, { k: 'wei_rubble', at: [1.5, 20.5], v: 3 }, { k: 'wei_rubble', at: [7.5, 12.5], v: 4 }, { k: 'wei_rubble', at: [7.5, 15.5], v: 5 }, { k: 'wei_rubble', at: [1.5, 5.5], v: 6 }, { k: 'wei_bones', at: [4, 20.25] }, { k: 'jar', at: [2, 33] }, { k: 'crate', at: [1.25, 33.25] }],
  lights: [{ x: 7.2, y: 1.5, z: 26, r: 5, k: .55, col: [1, .26, .14], always: true }, { x: 7.2, y: 1.5, z: 18, r: 5, k: .55, col: [1, .26, .14], always: true }, { x: 7.2, y: 1.5, z: 10, r: 5, k: .55, col: [1, .26, .14], always: true }, { x: 4.5, y: 1.4, z: 2, r: 5, k: .5, col: [.42, .56, .90], always: true }] });
IN.define({ id: 'wei-cellar', name: '茶鋪底下', sub: '青州坊市 · 窖', ground: null, size: [8, 7], spawn: { x: 5.8, z: 4.2, yaw: PI }, cam: { h: 8.6 },
  houses: [{ x: .5, z: .5, w: 7, d: 6, y: 0, h: 2.6, roof: null, dim: 1, style: 'wood', floor: 'plank', walls: { n: {}, e: {}, s: {}, w: {} } }],
  doors: [{ id: 'out', x: 6.5, z: 4.6, yaw: PI, r: 1.4, to: 'exit', label: '爬上去' }],
  objects: [{ k: 'wei_masks', at: [3, .75], r: 0, free: 1 }, { k: 'wei_vats', at: [5.75, 1.25], r: 0 }, { k: 'wei_vats', at: [1.25, 4.5], r: 1, v: 1 }, { k: 'wei_cot', at: [3.5, 4.25], r: 0 }, { k: 'wei_ladder', at: [6.75, 5.75], r: 2 }, { k: 'lampstand', at: [1.25, 1.25] }, { k: 'table', at: [3, 2], size: [1, 1] }, { k: 'candle', at: [3, 2] }, { k: 'stool', at: [4.25, 2.25] }, { k: 'crate', at: [1, 2.25] }, { k: 'crate', at: [1.25, 5.75] }, { k: 'jar', at: [5, 6] }] });
const lib = SITE.doors['wei-library'], DP = { x: 829, z: 431 }, CE = { x: 776, z: 455 };
SITE.doors['wei-under'] = { x: lib.x, z: lib.z, y: lib.y, ox: lib.ox, oz: lib.oz, id: 'wei-under', label: '下到塔底' };
SITE.doors['wei-cellar'] = { x: DP.x, z: DP.z, y: -172.4, ox: DP.x + 1.4, oz: DP.z - 1, id: 'wei-cellar', label: '往下看' };
XX.onReady(() => { SITE.doors['wei-cellar'].y = XX.groundY(DP.x, DP.z, -168); }, 'wei:cellar');
// 誰在屋裡：看手邊那一步
const onStage = (n, room) => { for (const id of G.actives()) { const s = G.raw(id), o = s && s.o; if (o && o.room === room && (G.t(o.who || '') === n || (o.folk || []).indexOf(n) >= 0)) return true; } return false; };
const PEOPLE = { 'wei-under': [['墨長老', 3.4, 31.6, .4], ['白衣女子', 5.6, 31.3, -.4]], 'wei-cellar': [['白玉衡', 4.6, 1.95, .3], ['沈百味', 3.5, 5.3, PI]] };
for (const r in PEOPLE) { const d = IN.defs[r]; d.people = (d.people || []).concat(PEOPLE[r].map(([n, x, z, yaw], i) => { const l = I.lookOf(n); return { id: 'wei_p' + r.slice(4) + i, who: n, name: n, x, z, yaw, look: l.look, title: l.title, when: () => onStage(n, r) }; })); }

// =====================================================================================================
// 3. 彎著腰走。片段照舊，只在走與站的姿勢後面再壓低一點（HERO 的身體才有；替身照常）
// =====================================================================================================
const LOW = { k: 0, to: 0, in: false };
function lowIn() {
  if (LOW.in) return true; if (!window.XX_LIANYUE || HERO.kind !== 'lianyue') return false; const L = window.XX_LIANYUE(), add = L.poseAdd; if (!add || !L.CLIPS) return false;
  for (const n in L.CLIPS) { const c = L.CLIPS[n]; if (!/(^|_)(walk|idle|portrait|brake)(_|$)/.test(n) || /^p_/.test(n) || c._low) continue; c._low = 1; const f = c.extra; c.extra = (P0, t, x) => { if (f) f(P0, t, x); const k = LOW.k; if (k > .001) { add(P0, 'hip', 0, -.15 * k, -.07 * k); add(P0, 'spine', .30 * k, 0, 0); add(P0, 'chest', .20 * k, 0, 0); add(P0, 'neck', -.16 * k, 0, 0); add(P0, 'head', -.20 * k, 0, 0); } }; }
  return LOW.in = true;
}
W.low = v => { LOW.to = v ? 1 : 0; if (v) { try { lowIn(); } catch (e) { XX.logErr('wei.low', e); } XX.move.mods.weiLow = .42; } else delete XX.move.mods.weiLow; };

// =====================================================================================================
// 4. stealth。o { room, lights:[{ z, x0, x1, w, per, ph }], out:'w:x,z', outYaw, lines:[開始, 過第一道, …], suit, end }；a.x { n: 過了幾道 }
// =====================================================================================================
const ST = { on: false, L: [], sec: 0, idle: 0, slow: 1, said: -1, note: 0, vao: null };
const cx = a => (a.x && typeof a.x.n === 'number' ? a.x : (a.x = { n: 0 })), LD = [{ z: 26, x0: 1.4, x1: 7.0, w: 1.25, per: 5.4, ph: 0 }, { z: 18, x0: 1.4, x1: 7.0, w: 1.25, per: 5.0, ph: .4 }, { z: 10, x0: 1.4, x1: 7.0, w: 1.4, per: 4.8, ph: .7 }];
const at = (o, x, z) => SITE.at(o.room, x, z);
let sayT = 0; const line = (t, sec) => { if (!t) return; XX.weiSay(G.t(t)); sayT = sec || 4.5; };
function stBegin(st) { if (ST.on) return; ST.on = true; ST.L = (st.o.lights || LD).map(q => ({ q, x: lerp(q.x0, q.x1, q.ph || 0), dir: 1, hold: 0, lit: 0, hot: 0, cool: 0 })); ST.idle = 0; ST.slow = 1; ST.said = -1; W.low(true); }
function stEnd() { if (!ST.on) return; ST.on = false; ST.L = []; W.low(false); XX.weiSay(''); sayT = 0; }
G.kind('stealth', {
  nodes(id, st, a) {
    const o = st.o; if (!SITE.inside(o.room)) return [{ key: 'door', p: at(o, 0, 0), r: 2.6, label: o.label || '下到塔底', act: () => { SITE.enter(o.room); return null; } }];
    return [{ key: 'end', p: at(o, o.ex || 4.5, o.ez || 1.5), r: 1.7, label: o.end || '撥開枯藤', act: () => { leaveBy(id, st, a); return null; } }];
  },
  tick(dt, id, st, a) {
    const o = st.o; if (!SITE.inside(o.room)) { stEnd(); return; } stBegin(st); const x = cx(a), r = XX.interior.toRoom(P.x, P.z), v = hyp(P.vx || 0, P.vz || 0), T = o.lines || []; if (sayT > 0 && (sayT -= dt) <= 0) XX.weiSay('');
    if (ST.said < 0) { ST.said = 0; if (!x.n) line(T[0], 5); } ST.idle = v > .4 ? 0 : ST.idle + dt; if (ST.idle > 40) ST.slow = .5; else if (v > .4 && ST.slow < 1) ST.slow = Math.min(1, ST.slow + dt * .05);
    const dn = ST.L.filter(l => r[1] < l.q.z - 2.4).length; if (dn > x.n) { x.n = dn; ST.slow = 1; ST.idle = 0; G.save(); line(T[dn]); }
    for (const l of ST.L) { const q = l.q; if (l.cool > 0) l.cool -= dt; if (l.hot > 0) { l.hot -= dt; continue; } if (l.hold > 0) l.hold -= dt; else { const sp = (q.x1 - q.x0) / Math.max(.8, (q.per - 2) / 2) * ST.slow; l.x += l.dir * sp * dt; if (l.dir > 0 ? l.x >= q.x1 : l.x <= q.x0) { l.x = clamp(l.x, q.x0, q.x1); l.dir = -l.dir; l.hold = 1; } }
      const d = hyp(r[0] - l.x, (r[1] - q.z) * .9); l.lit = d < q.w ? l.lit + dt : Math.max(0, l.lit - dt * 2); if (l.lit > .45 && l.cool <= 0) { l.hot = 1.5; l.cool = 4; l.lit = 0; const w = W.r4(); w.lit = Math.min(2, (w.lit | 0) + 1); G.save(); W.snd('low'); line(o.seen || '外頭的腳步停了一下。', 2.6); } }
  },
  stop() { stEnd(); }, busy: () => ST.on, line: (id, st, a) => (ST.on ? '（' + cx(a).n + '/' + (st.o.lights || LD).length + '）' : ''), target: undefined,
  win(id, st) { stEnd(); const o = st.o; if (IN.active) { IN.drop(false); } W.own(() => W.tp(o.out, { pitch: false })); W.mark(o.out); }, rt: ST
});
function leaveBy(id, st) { const o = st.o; stEnd(); IN.leave({ after: () => { W.own(() => { const p = G.place(o.out); XX.teleport(p.x, p.z, o.outYaw || 0, p.y + .2); S.cam.yaw = o.outYaw || 0; if (XX.cam.snap) XX.cam.snap(); }); W.mark(Object.assign({}, G.place(o.out), { yaw: o.outYaw || 0 })); G.finish(id, st); } }); }

// ---- 光：地上一塊亮斑（邊上有一圈，照到人時整圈變粗），加一道從縫裡斜下來的光。三道一次畫完 ----
const BV = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;out vec4 vC;out vec2 vQ;out vec3 vW;void main(){vC=aC;vQ=vec2(aP.w<2.?aP.w:aP.w-4.,aC.w);vW=aP.xyz;gl_Position=uVP*vec4(aP.xyz,1.);}`;
const BF = `in vec4 vC;in vec2 vQ;in vec3 vW;out vec4 o;uniform highp sampler2D uSceneD;
float lz(float d){return 800./(5000.08-(d*2.-1.)*4999.92);}
void main(){float sd=texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r;float hot=vC.z;vec3 c=mix(vec3(1.,.34,.15),vec3(1.,.72,.42),hot);
 if(vC.w>1.5){vec2 q=vC.xy;float r=length(q);if(r>1.||gl_FragCoord.z>sd+.00002)discard;float n=vnoise(vW.xz*3.1+uTime*.6);float body=(1.-smoothstep(.55,1.,r))*(.34+.10*n),rim=smoothstep(.80-.10*hot,.90,r)*(1.-smoothstep(.93,1.,r))*(.55+.5*hot*(.6+.4*sin(uTime*14.)));o=vec4(c*(body*(1.+.9*hot)+rim),0.);return;}
 if(gl_FragCoord.z>sd)discard;float u=vC.x,v=vC.y;float e=1.-abs(u*2.-1.);float n=vnoise(vec2(u*5.+uTime*.15,v*4.-uTime*.25));float soft=clamp((lz(sd)-lz(gl_FragCoord.z))/.8,0.,1.);o=vec4(c*pow(e,.8)*(.10+.12*n)*(1.-v*.55)*(1.+.7*hot)*soft,0.);}`;
const BD = { p: null, b: null, d: new Float32Array(3 * 12 * 8) };
function beams() {
  if (!ST.on || !IN.active) return; if (!BD.p) { BD.p = program(BV, BF, 'weiBeam'); BD.vao = gl.createVertexArray(); gl.bindVertexArray(BD.vao); BD.b = buf(BD.d, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); attr(0, BD.b, 4, 32, 0); attr(1, BD.b, 4, 32, 16); gl.bindVertexArray(null); }
  let n = 0; const d = BD.d, O = IN.O, put = (x, y, z, a, b, h, w) => { d.set([O[0] + x, O[1] + y, O[2] + z, 0, a, b, h, w], n * 8); n++; };
  for (const l of ST.L) { const q = l.q, w = q.w, h = l.hot > 0 ? 1 : clamp(l.lit * 1.5, 0, .5), V = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (const [a, b] of V) put(l.x + a * w, .035, q.z + b * w * 1.1, a, b, h, 2);
    const A = [[8.35, 1.55, q.z - .42, 0, 0], [8.35, 1.55, q.z + .42, 1, 0], [l.x, .05, q.z + w, 1, 1], [l.x, .05, q.z - w, 0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { const p = A[i]; put(p[0], p[1], p[2], p[3], p[4], h, 0); } }
  gl.useProgram(BD.p); setCommon(BD.p); gl.bindVertexArray(BD.vao); gl.bindBuffer(gl.ARRAY_BUFFER, BD.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, n); stats.draws++; gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindVertexArray(null);
}
XX.onReady(() => XX.drawFxLate.push(Object.assign(beams, { label: 'wei:beam', interior: true })), 'wei:beam');

// =====================================================================================================
// 5. 山上與坊市的兩樣東西：塔後的獸欄（欄、石井、一隻睡著的鶴），巷子裡那塊會動的板子
// =====================================================================================================
const outside = (x, z, y0, yaw, r, fn) => { const y = XX.groundY(x, z, y0); BK.add({ x, z, r, k: 'home', fn(b, lod) { b.push(x, y, z, yaw); try { fn(b, lod); } finally { b.pop(); } } }); return { x, z, y }; };
const PEN = outside(-72.5, 96.5, 166, 0, 4.2, (b, lod) => {
  const r = rng(.41); b.mat(M.WOOD, [.40, .29, .19]); if (lod === 3) { b.box(-1.4, 0, 0, .1, 1.0, 6); return; }
  // 欄：靠山那邊一圈，朝著塔的一面開著
  const post = (x, z, h) => { b.mat(M.WOOD, [.40, .29, .19], .85 + r() * .3); b.pole([x, -.3, z], [x + (r() - .5) * .05, h, z + (r() - .5) * .05], .058, .048, lod ? 5 : 7); }, rail = (a, c, y) => { b.mat(M.WOOD, [.46, .34, .23], .85 + r() * .3); b.pole([a[0], y + (r() - .5) * .06, a[1]], [c[0], y + (r() - .5) * .06, c[1]], .036, .030, lod ? 4 : 6); };
  const L = [[1.6, -3.4], [-.4, -3.5], [-2.3, -3.2], [-2.8, -1.3], [-2.8, .8], [-2.4, 2.8], [-.5, 3.4], [1.4, 3.4]]; L.forEach(([x, z], i) => { post(x, z, 1.12); if (i) for (const y of [.42, .84]) rail(L[i - 1], L[i], y); });
  // 石井：八塊井欄石，一圈舊繩痕，井口黑著，橫著一根轆轤
  b.mat(M.STONE, C.stone, .9); const n = lod ? 7 : 12; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; b.push(cos(a) * .64, 0, sin(a) * .64, -a + PI / 2); b.seed(i * 31); b.box(0, -.2, 0, 1.28 * PI / n * 1.02, .78 + (i % 3) * .012, .22, { ch: lod ? 0 : .022 }); b.pop(); } b.mat(M.DARK, [.02, .02, .025]); b.lathe(0, .40, 0, [[.55, 0], [0, .001]], n);
  if (lod < 2) { b.mat(M.WOOD, [.36, .26, .17]); for (const s of [-1, 1]) b.beam([0, .2, s * .74], [0, 1.42, s * .70], .09, .07, { ch: .012 }); b.pole([0, 1.34, -.86], [0, 1.34, .86], .055, .055, 8); b.mat(M.CLOTH, [.68, .56, .36]).aux(1); for (let i = 0; i < 5; i++) b.pole([0, 1.34, -.10 + i * .045], [0, 1.34, -.065 + i * .045], .072, .072, 8); b.pole([.07, 1.34, .02], [.07, .42, .02], .012, .012, 4); b.mat(M.PLANK, C.mid); b.lathe(.92, 0, .55, [[.13, 0], [.16, .24], [.145, .24], [.12, .03], [0, .03]], 10); }
  // 睡著的鶴：頭埋在翅膀底下
  b.push(-1.5, .06, 1.7, .7); b.mat(M.CLOTH, [.68, .56, .34]).aux(1); b.lump(0, -.01, 0, .78, .10, .64, 12, 4, .3, r); if (lod < 2) for (let i = 0; i < 22; i++) { const a = r() * 6.28, q = .45 + r() * .4; b.pole([cos(a) * q, .05, sin(a) * q], [cos(a + .5) * (q + .1), .07 + r() * .04, sin(a + .5) * (q + .1)], .010, .006, 3); } b.mat(M.CLOTH, [.93, .93, .91]).aux(1); b.lump(0, .30, 0, .30, .25, .47, lod ? 9 : 16, lod ? 6 : 10, .04, r); b.lump(0, .43, .24, .13, .13, .17, 10, 6, .04, r); b.mat(M.CLOTH, [.12, .12, .14]).aux(1); for (const s of [-1, 1]) b.lump(s * .17, .30, -.34, .11, .10, .26, 8, 5, .08, r); if (lod < 2) { b.mat(M.CLOTH, [.93, .93, .91]).aux(1); for (const s of [-1, 1]) b.lump(s * .25, .33, .02, .07, .17, .36, 10, 6, .05, r); let p = null; for (let i = 0; i <= 7; i++) { const t = i / 7, q = [.02 + sin(t * PI) * .15, .46 + sin(t * PI) * .17, .33 - t * .30]; if (p) b.pole(p, q, .045 - i * .002, .043 - i * .002, 8); p = q; } b.mat(M.CLOTH, [.76, .12, .08]).aux(1); b.lump(.07, .555, .06, .035, .018, .04, 7, 4, 0, r); } b.pop();
  if (lod < 2) { b.mat(M.WOOD, C.mid); b.push(-1.9, 0, -1.9, .3); b.box(0, .10, 0, 1.2, .07, .36, { ch: .012 }); for (const s of [-1, 1]) { b.box(0, .10, s * .18, 1.2, .22, .045, { ch: .01 }); b.box(s * .6, .10, 0, .045, .22, .36, { ch: .01 }); b.box(s * .45, 0, 0, .10, .10, .40); } b.pop(); }
});
const lid = { o: null, t: 0 }; const board = () => { if (lid.o || !XX.rsite || !XX.rsite.mover) return; const y = XX.groundY(DP.x, DP.z, -168); lid.y = y; lid.o = XX.rsite.mover({ x: DP.x, y: y + .012, z: DP.z, yaw: .35, r: 1, far: 60, solid: false, build(b) { const r = rng(.7); b.mat(M.DARK, [.03, .025, .02]); b.box(0, -.02, 0, .98, .02, .78); for (let i = 0; i < 5; i++) { b.mat(M.PLANK, [.44, .33, .23], .8 + r() * .4); b.seed(i * 40); b.box(-.41 + i * .205, 0, (r() - .5) * .04, .198, .045, .90, { ch: .008 }); } b.mat(M.WOOD, C.dark); for (const z of [-.30, .30]) b.box(0, .045, z, 1.0, .03, .10, { ch: .008 }); b.mat(M.IRON, [.5, .42, .36]); let p = null; for (let i = 0; i <= 8; i++) { const a = i / 8 * PI, q = [cos(a) * .07, .075 + sin(a) * .06, 0]; if (p) b.pole(p, q, .008, .008, 5); p = q; } } }); };
XX.onReady(board, 'wei:board');
const lidLive = () => { for (const id of G.actives()) { const s = G.step(id); if (s && s.o && s.o.room === 'wei-cellar') return true; } return false; };

// =====================================================================================================
// 6. 左肩的繃帶（z.fl.shoulder，到 4.13 做完為止）
// =====================================================================================================
const BA = { vao: null, p: null, n: 0, bad: false, m: new Float32Array(16) };
const BVS = 'layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aK;uniform mat4 xM;out vec3 vN;out vec3 vW;out float vK;out vec3 vL;void main(){vec4 w=xM*vec4(aP,1.);vW=w.xyz;vN=mat3(xM)*aN;vK=aK;vL=aP;gl_Position=uVP*w;}';
const BFS = (window.XM_GLSL || '') + '\nin vec3 vN;in vec3 vW;in float vK;in vec3 vL;out vec4 o;void main(){if(vW.y<uClipY)discard;vec3 N=normalize(vN),V=normalize(uCam-vW);float w=.90+.10*vnoise(vL.xy*160.)+.05*sin(vL.x*420.);vec3 c=mix(vec3(.86,.81,.71),vec3(.55,.20,.15),smoothstep(.45,.95,vK))*w;o=vec4(fog(xmLight(c,N,V,vW,.9,0.,1.,treeSh(vW,N)),vW),1.);}';
function bandMesh() {      // 手臂沿 +x（左臂靜止時往外）：四圈斜繞，一個結
  const v = [], ring_ = (x0, x1, r0, r1, sl, k) => { const N = 14, p = (x, a, r) => [x + sl * cos(a) * .012, cos(a) * r, sin(a) * r * .96]; for (let i = 0; i < N; i++) { const a = i / N * PI * 2, b = (i + 1) / N * PI * 2, A = p(x0, a, r0), B = p(x0, b, r0), Cc = p(x1, b, r1), D = p(x1, a, r1), na = [0, cos(a), sin(a)], nb = [0, cos(b), sin(b)], s = q => (k && cos(q) < -.1 && cos(q) > -.99 ? 0 : k * Math.max(0, sin(q) * .9)); for (const [q, n, t] of [[A, na, a], [B, nb, b], [Cc, nb, b], [A, na, a], [Cc, nb, b], [D, na, a]]) v.push(...q, ...n, s(t)); } };
  for (let i = 0; i < 5; i++) { const x = .008 + i * .024, r = .0605 - i * .0022; ring_(x, x + .013, r, r + .0024, i & 1 ? 1 : -1, i === 2 || i === 1 ? .8 : 0); ring_(x + .013, x + .027, r + .0024, r - .0008, i & 1 ? 1 : -1, i === 2 ? .8 : 0); } return new Float32Array(v);
}
function band() {
  if (BA.bad || !HERO.bone || XX.state === 'title' || PLhide()) return; const z = G.state; if (!(z && z.fl && z.fl.shoulder) || z.done && z.done.c4_13) return; const m = HERO.bone('L_upperArm'); if (!m) return; const c = S.cam.pos; if (hyp(c[0] - m[12], c[1] - m[13], c[2] - m[14]) > 26) return;
  try { if (!BA.p) { BA.p = program(BVS, BFS, 'weiBand'); const d = bandMesh(); BA.n = d.length / 7; BA.vao = gl.createVertexArray(); gl.bindVertexArray(BA.vao); const b = buf(d); attr(0, b, 3, 28, 0); attr(1, b, 3, 28, 12); attr(2, b, 1, 28, 24); gl.bindVertexArray(null); } } catch (e) { BA.bad = true; XX.logErr('wei.band', e); return; }
  BA.m.set(m); gl.useProgram(BA.p); setCommon(BA.p); gl.uniformMatrix4fv(BA.p.u('xM'), false, BA.m); gl.bindVertexArray(BA.vao); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, BA.n); gl.enable(gl.CULL_FACE); gl.bindVertexArray(null); stats.draws++;
}
const PLhide = () => S.cam.dist < 1.2;
XX.onReady(() => XX.draw.push(Object.assign(band, { label: 'wei:band', interior: true })), 'wei:band');

XX.reg('tick', Object.assign(function weiUnder(dt) {
  if (LOW.k !== LOW.to) LOW.k = LOW.to > LOW.k ? Math.min(1, LOW.k + dt * 3) : Math.max(0, LOW.k - dt * 3);
  if (lid.o && Math.abs(P.x - DP.x) < 60 && Math.abs(P.z - DP.z) < 60) { lid.t += dt; const on = lidLive(), u = lid.t % 3.4, j = on && u < .7 ? Math.abs(sin(u * 14)) * (1 - u / .7) : 0; lid.o.roll = j * .10; lid.o.y = lid.y + .012 + j * .05; }
}, { label: 'weiUnder' })); if (IN.keep) IN.keep('weiUnder');
XX.weiUnder = { ST, LOW, pen: PEN, board: lid, cellarOut: CE };
})();
