// 持械架勢：各類別的待機、走、跑，以及拔出與收回（只動上半身的疊加層）。
// 右手以 hilt(尖端朝向, 刃口朝向) 指定兵器方向（角色座標，+X 為角色左側）；t、e 仍是「該側向外 = +X」。
import { CLIPS, addClips, sway, add } from './clips.js';
import { hilt } from './ik.js';
const { sin, cos, PI } = Math, TAU = PI * 2;
const { walk_held: walk, run_held: run, jump, spin } = CLIPS; // 腳步用持械專用的那一份

/** 走、跑：腳步沿用原動作，只換上半身。B（左右相同）先攤開，同一欄位在同一時刻才不會出現兩個關鍵值 */
const gait = (base, keys, extra) => ({ ...base, keys: [(({ B = {}, L = {}, R = {}, ...body }) => ({ ...body, ...keys, L: { ...B, ...L, ...keys.L }, R: { ...B, ...R, ...keys.R } }))(base.keys[0])], extra(P, t, c) { base.extra(P, t, c); extra?.(P, t, c); } });
const idle = (keys, extra, o = {}) => ({ loop: true, dur: 12, expr: { smile: 0.3 }, breathe: 1, look: 1, keys: [{ t: 0, ...keys }], extra(P, t) { sway(P, t, { free: false, heel: o.heel ?? true }); extra?.(P, t); }, ...o });
const GUARD = { ik: 1, t: [0.080, 1.165, 0.245], e: [0.95, -0.30, -0.05], h: [-0.62, 0.62, 0.45], p: [-0.40, -0.50, -0.76], fin: 'sword' }; // 副手劍訣護胸

/* ── 劍：劍尖斜垂身側，左手劍訣 ── */
const sword_idle = idle({ R: { clav: [-0.04, 0.02], ik: 1, t: [0.225, 1.030, 0.120], e: [0.80, -0.30, -0.55], ...hilt([-0.70, -0.35, 0.62], [-0.20, -0.93, -0.30]), fin: 'fist' }, L: GUARD }, (P, t) => { add(P, 'R.t', 0.004 * sin(t * 0.7), 0.004 * cos(t * 0.9), 0); });
const sword_walk = gait(walk, { R: { clav: [-0.03, 0], ik: 1, t: [0.240, 1.020, 0.060], e: [0.70, -0.20, -0.70], ...hilt([-0.45, -0.45, 0.77], [-0.05, -0.85, -0.50]), fin: 'fist' } }, (P, t, { phase: f, k }) => { const w = sin(f * TAU + PI - 1.75) * k; add(P, 'R.t', 0, 0.010 * w * w, 0.075 * w); });
const sword_run = gait(run, { R: { clav: [0.02, -0.15], ik: 1, t: [0.300, 1.110, -0.130], e: [0.70, 0.10, -0.70], ...hilt([-0.45, -0.30, -0.84], [-0.40, -0.80, 0.45]), fin: 'fist' } });

/* ── 刀：刀身斜豎右前，左掌護胸 ── */
const saber_idle = idle({ R: { clav: [-0.02, 0.05], ik: 1, t: [0.215, 1.085, 0.185], e: [0.80, -0.55, -0.20], ...hilt([-0.30, 0.78, 0.55], [-0.15, -0.50, 0.85]), fin: 'fist' }, L: { ...GUARD, t: [0.075, 1.130, 0.250], h: [-0.72, 0.55, 0.42], p: [-0.30, -0.45, -0.84], fin: 'palm' } }, (P, t) => { add(P, 'R.h', 0, 0.03 * sin(t * 0.8), 0); });
const saber_walk = gait(walk, { R: { clav: [-0.03, 0], ik: 1, t: [0.245, 1.030, 0.080], e: [0.75, -0.25, -0.60], ...hilt([-0.35, -0.10, 0.93], [-0.10, -0.95, -0.15]), fin: 'fist' } }, (P, t, { phase: f, k }) => { const w = sin(f * TAU + PI - 1.75) * k; add(P, 'R.t', 0, 0.010 * w * w, 0.070 * w); });
const saber_run = gait(run, { R: { clav: [0.02, -0.15], ik: 1, t: [0.300, 1.090, -0.130], e: [0.70, 0.10, -0.70], ...hilt([-0.60, -0.10, -0.79], [-0.40, -0.85, 0.35]), fin: 'fist' } });

/* ── 長柄刀：雙手中段 ── */
const TWO = { L: { clav: [0, 0.10], ik: 1, t: [-0.02, 1.02, 0.18], e: [0.80, -0.55, -0.10], fin: 'cup' }, hold: [1, 0, 0, 0] };
const FEET = { hip: [-0.010, -0.040, 0.010], hipR: [0.03, -0.18, 0], spine: [0.01, -0.06, 0.01], chest: [-0.02, -0.08, 0.01], neck: [0.02, 0.10, 0], head: [0.03, 0.16, 0] };
const WIDE = { L: { foot: [0.010, 0, 0.130], fr: [0, 0.16, 0], toe: 0, knee: [0.14, 0, 1] }, R: { foot: [0.020, 0, -0.110], fr: [0, 0.60, 0], toe: 0, knee: [0.42, 0, 1] } };
const mix = (...a) => a.reduce((o, x) => { for (const k in x) o[k] = 'LRB'.includes(k) ? { ...o[k], ...x[k] } : x[k]; return o; }, {});
const long_idle = idle(mix(FEET, WIDE, TWO, { R: { clav: [0, 0.12], ik: 1, t: [0.050, 1.130, 0.285], e: [0.85, -0.50, -0.10], ...hilt([-0.12, 0.87, 0.48], [0, -0.48, 0.87]), fin: 'fist' } }), (P, t) => { add(P, 'R.t', 0.003 * sin(t * 0.6), 0.005 * sin(t * 0.9), 0); }, { heel: false });
const long_walk = gait(walk, mix(TWO, { R: { clav: [-0.02, 0.05], ik: 1, t: [0.165, 1.060, 0.185], e: [0.85, -0.45, -0.25], ...hilt([-0.50, -0.35, 0.79], [-0.10, -0.92, -0.38]), fin: 'fist' } }));
const long_run = gait(run, mix(TWO, { R: { clav: [0, 0], ik: 1, t: [0.165, 1.070, 0.130], e: [0.80, -0.25, -0.50], ...hilt([-0.80, 0.10, -0.58], [-0.10, -0.98, 0.10]), fin: 'fist' } }));

/* ── 大刀：刀頭斜揚，前後手橫於身前；跑時拖刀 ── */
const glaive_idle = idle(mix(FEET, WIDE, TWO, { R: { clav: [0, 0.05], ik: 1, t: [0.215, 1.160, 0.170], e: [0.85, -0.45, -0.25], ...hilt([-0.76, 0.60, 0.25], [-0.50, -0.70, 0.50]), fin: 'fist' } }), (P, t) => { add(P, 'R.t', 0, 0.005 * sin(t * 0.8), 0); }, { heel: false });
const glaive_walk = gait(walk, mix(TWO, { R: { clav: [0, 0.02], ik: 1, t: [0.215, 1.120, 0.160], e: [0.85, -0.45, -0.25], ...hilt([-0.80, 0.55, 0.20], [-0.45, -0.75, 0.48]), fin: 'fist' } }));
const glaive_run = gait(run, mix(TWO, { R: { clav: [0, 0], ik: 1, t: [0.215, 1.070, 0.060], e: [0.80, -0.15, -0.55], ...hilt([-0.74, -0.10, -0.66], [-0.10, -0.98, 0.10]), fin: 'fist' } }));

/* ── 棍：直立斜抱 ── */
const staff_idle = idle(mix(FEET, WIDE, TWO, { R: { clav: [0.02, 0.05], ik: 1, t: [0.185, 1.225, 0.190], e: [0.90, -0.40, -0.10], ...hilt([-0.52, 0.84, 0.12], [0.10, 0.05, 0.99]), fin: 'fist' } }), null, { heel: false });
const staff_walk = gait(walk, mix(TWO, { R: { clav: [0, 0.03], ik: 1, t: [0.200, 1.150, 0.180], e: [0.88, -0.45, -0.15], ...hilt([-0.72, 0.66, 0.20], [0.10, -0.20, 0.97]), fin: 'fist' } }));
const staff_run = gait(run, mix(TWO, { R: { clav: [0, 0], ik: 1, t: [0.215, 1.075, 0.060], e: [0.80, -0.15, -0.55], ...hilt([-0.74, 0.10, -0.66], [-0.10, -0.98, 0.10]), fin: 'fist' } }));

/* ── 杖：單手拄地而立；行走時斜提，跑時同棍 ── */
const cane_idle = idle({ hold: [0, 0, 0, 1], R: { clav: [0, 0.03], ik: 1, t: [0.300, 1.110, 0.180], e: [0.80, -0.60, -0.10], ...hilt([-0.06, 1, 0], [-0.10, 0, 1]), fin: 'fist' }, L: { ...GUARD, fin: 'orchid', h: [-0.74, 0.40, 0.52], p: [-0.40, -0.55, -0.72] } });
const cane_walk = gait(walk, mix(TWO, { R: { clav: [0, 0.03], ik: 1, t: [0.205, 1.150, 0.180], e: [0.88, -0.45, -0.15], ...hilt([-0.66, 0.72, 0.18], [0.10, -0.20, 0.97]), fin: 'fist' } }));

/* ── 拳：左掌前引、右拳收腰 ── */
const fist_idle = idle(mix(FEET, WIDE, { R: { clav: [0, 0], ik: 1, t: [0.190, 1.120, 0.110], e: [0.75, -0.20, -0.65], h: [-0.10, 0.10, 0.99], p: [-0.60, 0.70, 0.30], fin: 'fist' }, L: { clav: [0.02, 0.10], ik: 1, t: [0.165, 1.270, 0.270], e: [0.85, -0.52, 0], h: [-0.10, 0.88, 0.44], p: [-0.35, -0.45, 0.82], fin: 'palm' } }), (P, t) => { add(P, 'L.t', 0, 0.006 * sin(t * 1.1), 0.004 * sin(t * 0.8)); }, { heel: false });
const fist_walk = gait(walk, { R: { clav: [0, 0], ik: 1, t: [0.140, 1.110, 0.130], e: [0.75, -0.20, -0.65], h: [-0.05, 0.10, 0.99], p: [-0.60, 0.70, 0.30], fin: 'fist' }, L: { clav: [0, 0], ik: 1, t: [0.150, 1.090, 0.170], e: [0.80, -0.30, -0.50], h: [-0.10, 0.20, 0.97], p: [-0.80, 0.50, 0.10], fin: 'fist' } });
const fist_run = gait(run, { L: { fin: 'fist' }, R: { fin: 'fist' } });

/* ── 躍起、旋舞：腳步與身法照舊，右臂改為持械；雙手兵器連左臂也交給柄 ── */
const LEG = ['foot', 'fr', 'toe', 'knee'], legs = (x = {}) => Object.fromEntries(Object.entries(x).filter(([k]) => LEG.includes(k)));
const wield = (base, R, two) => ({ ...base, keys: base.keys.map(({ L, R: r, B, ...body }, i) => ({ ...body, L: { ...(i || !two ? {} : TWO.L), ...(two ? legs(B) : B), ...(two ? legs(L) : L) }, R: { ...(i ? {} : { fin: 'fist', ...R }), ...legs(B), ...legs(r) }, ...(i ? {} : { hold: [two ? 1 : 0, 0, 0, 0] }) })) });
const sword_jump = wield(jump, { clav: [0, 0], ik: 1, t: [0.330, 1.130, 0.060], e: [0.75, -0.10, -0.65], ...hilt([-0.62, -0.25, 0.74], [-0.20, -0.90, -0.30]) });
const saber_jump = wield(jump, { clav: [0, 0], ik: 1, t: [0.330, 1.120, 0.020], e: [0.75, -0.10, -0.65], ...hilt([-0.74, 0.10, -0.66], [-0.30, -0.90, 0.30]) });
const long_jump = wield(jump, long_walk.keys[0].R, true), glaive_jump = wield(jump, glaive_idle.keys[0].R, true), staff_jump = wield(jump, staff_walk.keys[0].R, true);
const sword_spin = wield(spin, { clav: [0.06, 0], ik: 1, t: [0.420, 1.290, 0.090], e: [0.80, -0.50, -0.30], ...hilt([-0.90, 0.16, 0.40], [0, -0.95, 0.30]) });
const long_spin = wield(spin, { clav: [0, 0.05], ik: 1, t: [0.230, 1.170, 0.190], e: [0.85, -0.45, -0.25], ...hilt([-0.93, 0.22, 0.30], [0.30, 0.10, 0.95]) }, true), staff_spin = wield(spin, { clav: [0, 0.03], ik: 1, t: [0.235, 1.180, 0.180], e: [0.88, -0.45, -0.15], ...hilt([-0.90, 0.40, 0.18], [0.10, -0.20, 0.97]) }, true);

/* ── 拔出、收回：接近柄的那段手由 IK 帶到真正的握點（avatar.js），這裡只給路徑與出手後的弧線。
      take：手碰到柄的時刻；meet：[開始靠近, 完全貼合] ── */
const SH = [0.125, 1.338, -0.020], UP = 0.210, LO = 0.165, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, mad = (a, b, k) => a.map((x, i) => x + b[i] * k);
/** 依手腕位置 t 與手肘朝向 e 估出前臂方向，讓手指順著前臂繞上柄：手腕全程自然，不會翻轉。a：兵器尖端朝向（角色座標） */
function grab(t, e, a) {
  const D = mad(t, SH, -1), l = Math.min(Math.hypot(...D), (UP + LO) * 0.99), d = norm(D), c = (UP * UP + l * l - LO * LO) / (2 * UP * l), p = norm(mad(e, d, -dot(e, d))), el = mad(d.map((x) => x * UP * c), p, UP * Math.sqrt(Math.max(0, 1 - c * c))), f = norm(mad(d.map((x) => x * l), el, -1));
  return { ik: 1, t, e, ...hilt(a, [-f[0], f[1], f[2]]) };
}
const draw = (dur, take, path) => ({ dur, take, lag: 0, fin: 0.14, fout: 0.24, events: [[take, 'draw:take']], keys: path });
// 最後一個關鍵影格就是該類別的待機手勢（end），收尾淡出時才不會再翻一次手
// pull：[開始抽, 抽到底]。這段時間兵器只順著鞘走（avatar.js 的 along），手由 IK 帶著，這裡的手勢只管手肘、鎖骨與身體；
// 抽到手臂盡頭後，還留在鞘裡的那一截刃散成靈光，離鞘後再由護手往尖端凝回來。
const draw_back = (end) => ({ ...draw(1.32, 0.34, [
  { t: 0.00, hold: [0, 0, 0, 0], R: { clav: [0.05, 0], ...grab([0.280, 1.270, 0.130], [0.85, -0.40, 0.10], [0.25, -0.60, 0.75]), fin: 'cup' } },
  { t: 0.18, chest: [-0.05, -0.16, 0.02], head: [0.04, 0.10, 0.04], R: { clav: [0.12, 0], ...grab([0.260, 1.480, 0.060], [0.90, 0.15, 0.35], [0.40, -0.90, 0.10]) } },
  { t: 0.34, chest: [-0.06, -0.20, 0.02], head: [0.05, 0.12, 0.05], R: { clav: [0.16, -0.05], ...grab([0.160, 1.500, -0.050], [0.80, 0.40, 0.45], [0.38, -0.91, -0.17]), fin: 'fist' } },
  { t: 0.50, chest: [-0.05, -0.12, 0.05], R: { clav: [0.24, 0], ...grab([0.240, 1.620, -0.020], [0.90, 0.10, 0.40], [0.46, -0.87, -0.16]) } },
  { t: 0.64, chest: [-0.05, -0.06, 0.09], spine: [0, 0, 0.04], head: [0.03, 0.04, 0.06], R: { clav: [0.28, 0], ...grab([0.340, 1.660, -0.010], [0.90, -0.10, 0.25], [0.50, -0.85, -0.15]) } },
  { t: 0.79, R: { clav: [0.22, 0.02], ...grab([0.360, 1.600, 0.020], [0.80, -0.40, 0.50], [0.02, -0.38, -0.92]) } },
  { t: 0.92, chest: [-0.03, 0.04, 0.02], spine: [0, 0, 0.01], head: [0.02, -0.02, 0], R: { clav: [0.12, 0.05], ...grab([0.380, 1.500, 0.160], [0.90, -0.50, 0.00], [-0.25, 0.80, -0.55]) } },
  { t: 1.04, chest: [-0.02, 0.06, 0], R: { clav: [0.05, 0.08], ...grab([0.340, 1.320, 0.260], [0.88, -0.45, -0.20], [-0.40, 0.86, 0.30]) } },
  { t: 1.14, R: { clav: [0.01, 0.05], ...grab([0.270, 1.150, 0.220], [0.84, -0.40, -0.40], [-0.52, 0.48, 0.70]) } },
  { t: 1.26, chest: [0, 0, 0], spine: [0, 0, 0], R: end }]), // 離鞘後手肘先沉，刃由肩後翻過頭側、往前落下：始終在右肩外側，前臂也一路順著轉
  pull: [0.34, 0.64] });
const draw_hip = (end) => ({ ...draw(1.16, 0.34, [
  { t: 0.00, hold: [0, 0, 0, 0], R: { clav: [0, 0.10], ...grab([0.130, 1.120, 0.240], [0.85, -0.45, 0.10], [0.60, -0.10, -0.80]), fin: 'cup' } },
  { t: 0.18, chest: [0.04, 0.24, 0], spine: [0.05, 0.12, 0], head: [0.06, 0.04, 0], R: { clav: [0, 0.28], ...grab([-0.010, 1.090, 0.250], [0.85, -0.50, 0.15], [0.35, -0.30, -0.90]) } },
  { t: 0.34, chest: [0.05, 0.34, -0.03], spine: [0.07, 0.18, -0.02], head: [0.08, 0.00, 0], R: { clav: [-0.03, 0.34], ...grab([-0.060, 1.060, 0.210], [0.85, -0.45, 0.20], [0.26, -0.34, -0.90]), fin: 'fist' } },
  { t: 0.50, chest: [0.04, 0.26, -0.02], spine: [0.05, 0.14, -0.01], head: [0.06, 0.04, 0], R: { clav: [0.00, 0.32], ...grab([0.010, 1.120, 0.310], [0.88, -0.45, 0.10], [0.50, -0.32, -0.80]) } },
  { t: 0.63, chest: [0.02, 0.10, 0], spine: [0.03, 0.06, 0], head: [0.04, 0.02, 0], R: { clav: [0.02, 0.28], ...grab([0.070, 1.180, 0.400], [0.88, -0.45, 0.00], [0.70, -0.28, -0.66]) } },
  { t: 0.76, chest: [-0.02, -0.06, 0], spine: [0, -0.02, 0], head: [0, 0, 0], R: { clav: [0.03, 0.16], ...grab([0.190, 1.230, 0.340], [0.88, -0.45, -0.05], [0.98, 0.05, 0.15]) } },
  { t: 0.88, chest: [-0.03, -0.12, 0], spine: [0, -0.05, 0], R: { clav: [0.02, 0.10], ...grab([0.240, 1.230, 0.260], [0.88, -0.45, -0.15], [0.35, 0.40, 0.85]) } },
  { t: 1.05, chest: [-0.02, -0.06, 0], spine: [0, 0, 0], R: end }]), pull: [0.34, 0.63] });
const draw_pole = (end) => draw(1.14, 0.38, [ // 長柄：反手過肩握住柄身，提起、順勢滑到握把
  { t: 0.00, hold: [0, 0, 0.10, 0], R: { clav: [0, 0], ...grab([0.300, 1.250, 0.110], [0.88, -0.40, 0.05], [-0.20, 0.95, 0.10]), fin: 'cup' } },
  { t: 0.20, chest: [-0.04, -0.16, 0.02], head: [0.03, 0.10, 0.04], R: { clav: [0.10, 0], ...grab([0.310, 1.440, 0.050], [0.90, 0.05, 0.35], [-0.35, 0.92, 0.18]) } },
  { t: 0.38, chest: [-0.05, -0.20, 0.02], head: [0.04, 0.13, 0.05], hold: [0, 0, 0.10, 0], R: { clav: [0.14, -0.05], ...grab([0.215, 1.470, -0.050], [0.85, 0.35, 0.42], [-0.38, 0.90, 0.22]), fin: 'fist' } },
  { t: 0.55, R: { clav: [0.12, 0], ...grab([0.350, 1.475, -0.050], [0.50, -0.60, -0.10], [-0.16, 0.97, 0.16]) } }, // 前臂朝外再轉向前：柄從身側繞過來，不掃過頭與背
  { t: 0.70, chest: [-0.02, -0.02, 0], head: [0.02, 0.04, 0], hold: [0, 0, 0.05, 0], R: { clav: [0.08, 0.02], ...grab([0.395, 1.390, 0.050], [0.45, -0.80, -0.30], [-0.14, 0.98, 0.06]) } },
  { t: 0.86, chest: [-0.02, 0.04, 0], hold: [0, 0, 0, 0], R: { clav: [0.03, 0.04], ...grab([0.310, 1.240, 0.180], [0.85, -0.50, -0.18], [-0.62, 0.78, 0.05]) } },
  { t: 1.02, R: end }]);
/** 收回＝拔出倒著走：關鍵影格的時間對調，手在貼合後才放開 */
const back = (c, dur) => { const D = c.dur, k = dur / D, full = []; let acc = {}; for (const { t, ...p } of c.keys) { acc = mix(acc, p); full.push([t, acc]); acc = mix(acc, {}); } return { dur, take: dur - c.take * k, lag: 0, fin: 0.22, fout: 0.26, events: [[dur - c.take * k, 'stow:give']], ...(c.pull && { pull: [dur - c.pull[1] * k, dur - c.pull[0] * k] }), keys: full.reverse().map(([t, p]) => ({ t: (D - t) * k, ...p })) }; };
const S = { sword_idle, sword_walk, sword_run, saber_idle, saber_walk, saber_run, long_idle, long_walk, long_run, glaive_idle, glaive_walk, glaive_run, staff_idle, staff_walk, staff_run, cane_idle, cane_walk, cane_run: { ...staff_run }, fist_idle, fist_walk, fist_run,
  sword_jump, saber_jump, long_jump, glaive_jump, staff_jump, cane_jump: { ...staff_jump }, sword_spin, saber_spin: { ...sword_spin }, long_spin, glaive_spin: { ...staff_spin }, staff_spin, cane_spin: { ...staff_spin } };
for (const [k, make, src] of [['sword', draw_back, sword_idle], ['long', draw_back, long_idle], ['saber', draw_hip, saber_idle], ['glaive', draw_pole, glaive_idle], ['staff', draw_pole, staff_idle], ['cane', draw_pole, staff_walk]]) { const d = make(src.keys[0].R); S[`draw_${k}`] = d; S[`stow_${k}`] = back(d, d.dur); }
{ const d = draw_hip(sword_idle.keys[0].R); S.draw_swordhip = d; S.stow_swordhip = back(d, d.dur); } // 佩在腰間的劍（人物自己的兵器：hold.draw）
addClips(S);
/** 這個類別有自己的版本（待機、走、跑、躍起、旋舞）就用，沒有就用原動作 */
export const armed = (kind, name) => (CLIPS[`${kind}_${name}`] ? `${kind}_${name}` : name);
