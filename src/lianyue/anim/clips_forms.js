// 其他體格的動作庫：把漣月名下的動作改成男性（m_）與幼年（c_）的版本，再加上待機架式與一組不帶舞袖的徒手三式。
//   MOVES_M／MOVES_C：對外動作名 → 自己的片段，直接放進 forms/*.js 的 clips
//   IDLES：可以換的站姿（avatar.setMoves({ idle: 'm_idle_fold' })）；道侶、NPC 用來拉開彼此的氣質
// 持械動作：手與兵器的位置照原設計（stance.js），下半身換成自己的站、走、跑，不沾她的三七步與擺髖。
import { CLIPS, BASE, addClips, add, set, drift, sm, hash, tip } from './clips.js';
import { hilt, HANDS } from './ik.js';
import { MSTAND, BACK, fingers } from './clips_men.js';
import { CSTAND } from './clips_child.js';
import { WSTAND } from './clips_women.js';
import { ESTAND, CANE, bend } from './clips_elder.js';
import './stance.js';
const { sin, cos, PI, abs, floor } = Math, TAU = PI * 2, KINDS = ['sword', 'saber', 'long', 'glaive', 'staff', 'cane', 'fist'], ARM = ['clav', 'u', 'f', 'h', 'p', 'ik', 't', 'e', 'fin'], out = {};
export const MOVES_M = { idle: 'm_idle', walk: 'm_walk', run: 'm_run', brake: 'm_brake', portrait: 'm_portrait' }, MOVES_C = { idle: 'c_idle', walk: 'c_walk', run: 'c_run', brake: 'c_brake', portrait: 'c_portrait' }, MOVES_W = { idle: 'w_idle', walk: 'w_walk', run: 'w_run', brake: 'w_brake', portrait: 'w_portrait' }, MOVES_E = { idle: 'e_idle', walk: 'e_walk', run: 'e_run', portrait: 'e_portrait' };
const arm = (s = {}) => Object.fromEntries(ARM.filter((k) => s[k] !== undefined).map((k) => [k, s[k]]));
const calm = (c) => (c?.form?.stage === 'adult' ? 0.8 : 1);

/* ── 持械：站 ── 雙手長兵與拳用開步架，其餘雙腳平行 */
const OPEN = { hip: [0, -0.045, 0.005], hipR: [0.03, -0.20, 0], spine: [0.02, -0.06, 0], chest: [-0.03, -0.08, 0], neck: [0.03, 0.12, 0], head: [0.01, 0.18, 0] };
const LEG_L = { foot: [0.034, 0, 0.135], fr: [0, 0.14, 0], toe: 0, knee: [0.16, 0, 1] }, LEG_R = { foot: [0.040, 0, -0.115], fr: [0, 0.62, 0], toe: 0, knee: [0.46, 0, 1] };
/** 站著的呼吸與重心：骨盆幾乎不動，偶爾看向一旁 */
const settle = (P, t, k, kid) => { const w = drift(t * (kid ? 1 : 0.62)) * (kid ? 1.2 : 0.7) * k, n = floor(t / 9), u = t / 9 - n, g = (hash(n + 3) - 0.5) * 2 * sm(0.45, 0.58, u) * (1 - sm(0.82, 0.96, u)); add(P, 'hip', w * 0.010, -0.003 * abs(w), 0); add(P, 'spine', 0, 0, -w * 0.010); add(P, 'chest', 0.004 * drift(t, 1), 0, 0); add(P, 'neck', 0, g * 0.09, 0); add(P, 'head', 0.010 * drift(t, 4) - 0.02 * abs(g), g * 0.15, 0); };
const still = (as, stand, keys, { open = false, kid = false, live, expr = { smile: 0.04 } } = {}) => ({ as, loop: true, dur: 24, expr, breathe: 1, look: 1, keys: [{ t: 0, ...stand, ...(open ? OPEN : {}), ...(keys.body || {}), hold: keys.hold || [0, 0, 0, 0], L: { ...stand.L, ...(open ? LEG_L : {}), ...keys.L }, R: { ...stand.R, ...(open ? LEG_R : {}), ...keys.R } }], extra(P, t, c) { settle(P, t, calm(c), kid); live?.(P, t, c); } });
/** 走、跑：手的目標已經釘在身側，拿掉步態加在手掌上的擺動，只留單手兵器的前後擺 */
const move = (as, base, src, kind) => { const k0 = src.keys[0], b = CLIPS[base + '_held'], swing = /walk/.test(as) && (kind === 'sword' || kind === 'saber'), ik = ['L', 'R'].filter((S) => k0[S]?.ik); return { ...b, as, keys: [{ ...b.keys[0], hold: k0.hold || [0, 0, 0, 0], L: { ...b.keys[0].L, ...(kind === 'fist' && /run/.test(as) ? { fin: 'fist' } : k0.L?.ik || kind === 'fist' ? arm(k0.L) : {}) }, R: { ...b.keys[0].R, ...(kind === 'fist' && /run/.test(as) ? { fin: 'fist' } : arm(k0.R)) } }], extra(P, t, c) { b.extra(P, t, c); for (const S of ik) set(P, `${S}.h`, 0, 0, 0); if (swing) { const w = sin(c.phase * TAU + PI - 1.75) * c.k; add(P, 'R.t', 0, 0.010 * w * w, 0.060 * w); } } }; };

/* ── 單次動作：把她的站姿（BASE）換成自己的，腳距放寬，蘭花指改成自然手 ── */
const FINGER = { orchid: 'rest', open: 'rest', relaxed: 'rest', soft: 'rest' }, BODY = ['hip', 'hipR', 'spine', 'chest', 'neck', 'head'];
const recast = (as, src, stand, wide, sway = 0.6) => ({ ...src, as, name: undefined, tracks: undefined, keys: src.keys.map(({ L, R, B, ...body }, i) => {
  const o = {}; for (const k in body) o[k] = BODY.includes(k) && body[k] === BASE[k] ? stand[k] : k === 'hipR' || k === 'chest' || k === 'spine' ? [body[k][0], body[k][1], body[k][2] * sway] : body[k];
  const side = (S, v) => { const r = {}; for (const k in v) r[k] = v[k] === BASE[S][k] && i === 0 ? stand[S][k] : k === 'foot' ? [v[k][0] + wide, v[k][1], v[k][2]] : k === 'fin' ? FINGER[v[k]] || v[k] : v[k]; if (i === 0 && v.h === BASE[S].h) { r.h = stand[S].h; r.p = stand[S].p; } return r; };
  const first = i === 0 ? { ...stand, ...o } : o; if (B || L || R || i === 0) for (const S of ['L', 'R']) first[S] = { ...(i === 0 ? stand[S] : {}), ...side(S, B || {}), ...side(S, (S === 'L' ? L : R) || {}) }; return first;
}) });

/* ── 徒手三式：右掌直推 → 左掌橫切 → 沉身弓步右拳。時間與命中點同原本三式 ── */
const G_L = { clav: [0, 0.08], ik: 1, t: [0.060, 1.240, 0.265], e: [0.88, -0.45, 0], h: [-0.30, 0.90, 0.32], p: [-0.35, -0.35, 0.86], fin: 'palm' }, CH = { clav: [0, -0.05], ik: 1, t: [0.165, 1.110, 0.030], e: [0.55, -0.10, -0.83], h: [-0.02, 0.10, 0.99], p: [-0.55, 0.80, 0.20], fin: 'fist' };
const F = (x, y, z, yaw = 0.1, a = 0, knee = [0.12, 0, 1]) => ({ foot: [x, y, z], fr: [a, yaw, 0], toe: 0, knee }), B0 = (hip, hy, sy, cy, lean = 0) => ({ hip, hipR: [0.04 + lean, hy, 0], spine: [0.03 + lean, sy, 0], chest: [-0.02, cy, 0], neck: [-0.03 - lean * 0.6, -(sy + cy) * 0.5, 0], head: [-lean * 0.9, -hy - (sy + cy) * 0.5, 0] });
const palms = (stand) => ({
  attack1: { as: 'attack1', dur: 0.92, out: 0.42, flair: 0.4, expr: { angry: 0.25 }, look: 0.1, breathe: 0, lag: 0.55, events: [[0.30, 'attack:hit']], keys: [
    { t: 0, ...stand },
    { t: 0.17, ...B0([0.010, -0.070, -0.030], -0.36, -0.14, -0.18), L: { ...G_L, ...F(0.030, 0.045, 0.150) }, R: { ...CH, ...F(0.036, 0, -0.050, 0.50, 0, [0.35, 0, 1]) } },
    { t: 0.31, ...B0([0.000, -0.125, 0.105], 0.26, 0.14, 0.22, 0.03), L: { ...CH, ...F(0.030, 0, 0.330, 0.06) }, R: { clav: [0.02, 0.26], ik: 0, u: [0.12, 0.02, 0.99], f: [-0.04, 0.12, 0.99], h: [-0.06, 0.94, 0.33], p: [-0.10, -0.32, 0.94], fin: 'palm', ...tip(0.036, -0.150, 0.34, 0.45), knee: [0.20, 0, 1] } },
    { t: 0.52, ...B0([0.000, -0.128, 0.112], 0.30, 0.15, 0.24, 0.03), L: F(0.030, 0, 0.330, 0.06), R: { u: [0.12, 0.05, 0.99], f: [-0.04, 0.14, 0.98], ...tip(0.036, -0.150, 0.36, 0.45) } },
    { t: 0.92, ...B0([0.000, -0.045, 0.050], 0.06, 0.03, 0.04), L: { ...G_L, ...F(0.026, 0, 0.150) }, R: { ...CH, clav: [0, 0], ik: 0, u: [0.30, -0.85, 0.42], f: [0.02, -0.10, 0.99], h: [0, 0.10, 0.99], p: [-0.80, 0.50, 0], fin: 'rest', ...F(0.036, 0, -0.050, 0.40) } }] },
  attack2: { as: 'attack2', dur: 0.98, out: 0.42, flair: 0.4, expr: { angry: 0.2 }, look: 0.1, breathe: 0, lag: 0.6, events: [[0.33, 'attack:hit']], keys: [
    { t: 0, ...stand, ...B0([0.000, -0.045, 0.050], 0.06, 0.03, 0.04), L: { ...stand.L, ...G_L, ...F(0.026, 0, 0.150) }, R: { ...stand.R, ...CH, ...F(0.036, 0, -0.050, 0.40) } },
    { t: 0.19, ...B0([-0.012, -0.095, 0.030], -0.34, -0.20, -0.26, 0.02), L: { clav: [0.02, 0.24], ik: 1, t: [-0.070, 1.250, 0.215], e: [0.80, 0.05, 0.60], h: [-0.72, 0.62, 0.20], p: [0.10, -0.20, -0.95], fin: 'palm', ...F(0.026, 0, 0.150) }, R: { ...CH, ...F(0.036, 0, -0.050, 0.45, 0, [0.35, 0, 1]) } },
    { t: 0.35, ...B0([0.012, -0.115, 0.095], 0.16, 0.12, 0.18, 0.02), L: { clav: [0.02, 0.14], ik: 0, u: [0.42, -0.02, 0.90], f: [0.34, 0.06, 0.94], h: [0.24, 0.10, 0.96], p: [0.05, -0.99, 0.10], fin: 'flat', ...F(0.026, 0, 0.280, 0.08) }, R: { ...CH, ...tip(0.036, -0.110, 0.24, 0.45) } },
    { t: 0.58, ...B0([0.014, -0.112, 0.100], 0.34, 0.18, 0.26, 0.01), L: { u: [0.84, 0.02, 0.54], f: [0.80, 0.08, 0.60], h: [0.76, 0.10, 0.64], p: [0.05, -0.99, 0.08], ...F(0.026, 0, 0.280, 0.08) }, R: { ...CH, ...tip(0.036, -0.110, 0.28, 0.45) } },
    { t: 0.98, ...B0([0.000, -0.045, 0.050], 0.08, 0.04, 0.04), L: { u: [0.34, -0.72, 0.60], f: [0.02, 0.10, 0.99], h: [-0.02, 0.30, 0.95], p: [-0.85, -0.30, 0.10], fin: 'rest', ...F(0.026, 0, 0.130) }, R: { ...CH, ...F(0.036, 0, -0.050, 0.40) } }] },
  attack3: { as: 'attack3', dur: 1.25, out: 0.5, flair: 0.5, expr: { angry: 0.35 }, look: 0.1, breathe: 0, lag: 0.6, events: [[0.46, 'attack:hit']], keys: [
    { t: 0, ...stand, ...B0([0.000, -0.045, 0.050], 0.08, 0.04, 0.04), L: { ...stand.L, ...G_L, ...F(0.026, 0, 0.130) }, R: { ...stand.R, ...CH, ...F(0.036, 0, -0.050, 0.40) } },
    { t: 0.28, ...B0([0.000, -0.165, -0.060], -0.46, -0.18, -0.24, 0.04), L: { ...G_L, t: [0.050, 1.210, 0.300], ...F(0.034, 0.045, 0.130) }, R: { ...CH, t: [0.190, 1.090, -0.060], ...F(0.044, 0, -0.090, 0.55, 0, [0.42, 0, 1]) } },
    { t: 0.47, ...B0([0.000, -0.150, 0.165], 0.34, 0.20, 0.28, 0.06), L: { ...CH, t: [0.175, 1.120, 0.010], ...F(0.034, 0, 0.400, 0.05) }, R: { clav: [0.03, 0.30], ik: 0, u: [0.06, 0.04, 0.99], f: [-0.10, 0.03, 0.99], h: [-0.10, 0.02, 0.99], p: [-0.10, -0.99, 0], fin: 'fist', ...tip(0.044, -0.200, 0.44, 0.40), knee: [0.16, 0, 1] } },
    { t: 0.78, ...B0([0.000, -0.150, 0.172], 0.36, 0.20, 0.29, 0.06), L: F(0.034, 0, 0.400, 0.05), R: { u: [0.06, 0.05, 0.99], f: [-0.10, 0.04, 0.99], ...tip(0.044, -0.200, 0.46, 0.40) } },
    { t: 1.25, ...B0([0.000, -0.040, 0.045], 0.04, 0.02, 0.03), L: { ...arm(stand.L), ik: 0, ...F(0.026, 0, 0.120) }, R: { ...arm(stand.R), clav: [0, 0], ik: 0, u: [0.26, -0.93, 0.16], f: [0.10, -0.70, 0.70], h: [0.04, -0.60, 0.78], p: [-0.95, -0.20, 0], ...F(0.030, 0, -0.030, 0.25) } }] },
});

for (const [pre, stand, T, wide, kid] of [['m', MSTAND, MOVES_M, 0.022, false], ['c', CSTAND, MOVES_C, 0.012, true], ['w', WSTAND, MOVES_W, 0.004, false], ['e', ESTAND, MOVES_E, 0.020, false]]) {
  const put = (name, c) => { out[`${pre}_${name}`] = c; T[name] = `${pre}_${name}`; };
  for (const k of KINDS) {
    const s = CLIPS[`${k}_idle`].keys[0], two = !!s.hold?.[0]; put(`${k}_idle`, still(`${k}_idle`, stand, { hold: s.hold, L: arm(s.L), R: arm(s.R) }, { open: two || k === 'fist', kid, live: pre === 'e' ? (P, t, c) => bend(P, c) : undefined }));
    for (const g of ['walk', 'run']) put(`${k}_${g}`, move(`${k}_${g}`, `${pre}_${g}`, CLIPS[`${k}_${g}`], k));
    for (const g of ['jump', 'spin']) if (CLIPS[`${k}_${g}`]) put(`${k}_${g}`, recast(`${k}_${g}`, CLIPS[`${k}_${g}`], stand, wide));
  }
  for (const n of ['bow', 'cast', 'wave', 'jump', 'spin']) put(n, recast(n, CLIPS[n], stand, wide)); for (const [n, c] of Object.entries(palms(stand))) put(n, c);
}

{ // 長者拄杖
  const R = { ...arm(CLIPS.cane_idle.keys[0].R), ...CANE.R }, w = move('cane_walk', 'e_walk', { keys: [{ hold: CANE.hold, L: {}, R }] }, 'cane'); out.e_cane_idle = still('cane_idle', ESTAND, { hold: CANE.hold, L: CANE.L, R }, { live: (P, t, c) => bend(P, c) });
  out.e_cane_walk = { ...w, extra(P, t, c) { w.extra(P, t, c); add(P, 'R.t', 0, 0, 0.085 * cos((c.phase - 0.02) * TAU) * c.k); } };
}

/* ── 待機架式 ── */
const S = MSTAND.L, tap = (P, t) => fingers(P, t, 'L', 1.4);
const m_sword = { body: { chest: [-0.045, 0, 0] }, L: BACK, R: { clav: [-0.03, 0], ik: 1, t: [0.232, 1.000, 0.070], e: [0.85, -0.10, -0.50], ...hilt([-0.30, -0.66, 0.69], [-0.12, -0.72, -0.68]), fin: 'fist' } };
out.m_sword_idle = still('sword_idle', MSTAND, m_sword); // 靜：左手負後，劍尖斜指地面
const idles = {
  m_idle_fold: ['idle', { body: { chest: [-0.050, 0.03, 0], hipR: [0, 0.05, 0.012] }, L: { ...S, clav: [0.02, 0.10], ik: 1, t: [-0.030, 1.150, 0.222], e: [0.96, -0.24, 0.10], h: [-0.94, 0.20, -0.18], p: [-0.12, -0.10, -0.98], fin: 'rest', foot: [0.036, 0, 0.030], fr: [0, 0.26, 0] }, R: { ...S, clav: [0.02, 0.10], ik: 1, t: [-0.005, 1.200, 0.178], e: [0.96, -0.26, 0.05], h: [-0.93, 0.10, -0.30], p: [-0.25, -0.15, -0.95], fin: 'rest', foot: [0.026, 0, -0.030] } }], // 抱臂
  m_idle_hip: ['idle', { body: { hip: [0.012, -0.010, 0], hipR: [0, -0.05, 0.028], spine: [0.005, 0, -0.024], chest: [-0.045, 0.04, -0.012], head: [0, 0.03, 0.012] }, L: { ...S, foot: [0.030, 0, -0.010], fr: [0, 0.22, 0] }, R: { ...S, clav: [0.02, 0.02], ik: 1, t: [0.172, 1.046, 0.030], e: [0.90, 0.10, -0.42], h: [-0.50, -0.52, 0.70], p: [-0.84, 0.30, -0.42], fin: [[0.10, 0.10, -0.2], [0.35, 0.55, 0], [0.45, 0.65, 0], [0.50, 0.70, 0], [0.55, 0.70, 0]].flat(), foot: [0.034, 0, 0.055], fr: [0, 0.34, 0], knee: [0.28, 0, 1] } }], // 一手扶腰，重心在左
  m_idle_sleeve: ['idle', { body: { chest: [-0.02, 0, 0], neck: [0.04, 0, 0], head: [0.03, 0, 0] }, L: { ...S, clav: [0.01, 0.08], ik: 1, t: [0.040, 1.075, 0.205], e: [0.92, -0.38, -0.10], h: [-0.98, -0.10, 0.08], p: [-0.10, -0.22, -0.97], fin: 'rest', foot: [0.008, 0, 0] }, R: { ...S, clav: [0.01, 0.08], ik: 1, t: [0.040, 1.055, 0.180], e: [0.92, -0.38, -0.10], h: [-0.98, -0.02, 0.10], p: [-0.10, -0.22, -0.97], fin: 'rest', foot: [0.008, 0, 0] } }], // 兩手交疊於腹前
  m_idle_book: ['idle', { body: { neck: [0.05, 0, 0], head: [0.04, 0.02, 0] }, L: BACK, R: { ...S, clav: [0.01, 0.08], ik: 1, t: [0.100, 1.140, 0.215], e: [0.90, -0.42, -0.10], h: [-0.72, 0.26, 0.60], p: [-0.40, 0.42, -0.80], fin: 'rest' } }], // 一手負後、一手在腹前半握（文士）
  m_sword_guard: ['sword_idle', { ...{ body: {} }, L: { clav: [0, 0.10], ik: 1, t: [0.055, 1.190, 0.255], e: [0.92, -0.38, 0], h: [-0.52, 0.72, 0.45], p: [-0.40, -0.45, -0.80], fin: 'sword' }, R: { clav: [0, 0.06], ik: 1, t: [0.190, 1.120, 0.215], e: [0.85, -0.45, -0.25], ...hilt([-0.10, 0.62, 0.78], [-0.05, -0.78, 0.62]), fin: 'fist' } }, { open: true }], // 起手式：劍在身前，左手劍訣
  m_sword_trail: ['sword_idle', { L: { ...S, foot: [0.036, 0, 0.060] }, R: { clav: [-0.03, -0.08], ik: 1, t: [0.300, 1.020, -0.050], e: [0.80, 0.05, -0.60], ...hilt([-0.45, -0.52, -0.73], [-0.20, -0.75, 0.62]), fin: 'fist', foot: [0.036, 0, -0.050], fr: [0, 0.45, 0], knee: [0.30, 0, 1] } }], // 拖劍：劍斜在身後
};
for (const n in idles) { const [as, k, o] = idles[n]; out[n] = still(as, MSTAND, k, { ...o, live: n === 'm_idle_hip' ? tap : o?.live }); }
void HANDS; addClips(out);
/** 可以換的架式與它的名稱；第一個是預設 */
export const IDLES = { idle: { m_idle: '負手', m_idle_lord: '雙手負後', m_idle_fold: '抱臂', m_idle_hip: '扶腰', m_idle_sleeve: '疊手', m_idle_book: '文士' }, sword_idle: { m_sword_idle: '垂劍', m_sword_guard: '起手', m_sword_trail: '拖劍' } };
