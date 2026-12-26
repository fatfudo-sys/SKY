// 遇妖的身段（場上人物用；行為在 src/xx/99-zq-react-1-core.js，對照在 src/xx/49-fine-people.js 的 POSES）：
//   startle 驚退 · panic 舉手狂奔、不時回頭 · huddle 抱頭蹲下 · peek 探頭張望 · relax 按心口、抹汗 · guard 戒備（<類別>_guard 是兵器在手的版本）· palm 推掌 · calm 負手舉掌 · half 拇指推鍔、半露鋒芒
//   各人自己的版本叫 p_<誰>_<名稱>，在 forms/people.js 的 clips 登記。守勢的腳都用同一組 STEP，空手、拔出、收回之間腳不動。
import { addClips, add, drift, sm } from './clips.js';
import { hilt, SLOTS } from './ik.js';
import { MSTAND, BACK, foot, fingers } from './clips_men.js';
import './stance.js';
const { sin, cos, PI, max } = Math, TAU = PI * 2, S = MSTAND.L;
/** 手 [外, 高, 前]、手肘、指向、掌心、手勢、鎖骨 */
const H = (t, e, h, p, fin = 'soft', clav = [0, 0.05]) => ({ ...S, ik: 1, t, e, h, p, fin, clav }), F = (x, y, z, a = 0, yaw = 0.12, knee = [0.12, 0, 1], toe = 0) => ({ foot: [x, y, z], fr: [a, yaw, 0], toe, knee });
const B = (hip, hipR, spine, chest, neck, head) => ({ hip, hipR, spine, chest, neck, head });
const both = (P, k, x, y, z) => { add(P, 'L.' + k, x, y, z); add(P, 'R.' + k, x, y, z); };

/* ── 驚：往後一縮、退半步，兩掌擋在臉前；然後僵住微微發抖 ── */
const REC = B([0, -0.060, -0.120], [-0.15, 0.12, 0], [-0.14, 0.05, 0], [-0.13, 0.06, 0], [0.20, -0.06, 0], [0.16, -0.08, 0.05]), GASP = { surprised: 0.75, sad: 0.25 };
const startle = (L, R, o) => ({ dur: 6, out: 0.4, look: 0.6, breathe: 0.3, lag: 0.4, expr: GASP, keys: [{ t: 0, ...MSTAND, L: { ...L, ...F(0.006, 0, 0.03) }, R: { ...R, ...F(0.008, 0, -0.02) } }, { t: 0.08, R: { foot: [0.010, 0.055, -0.10], fr: [0.30, 0.2, 0] } }, { t: 0.17, ...REC, R: { ...F(0.014, 0, -0.215, 0, 0.42, [0.26, 0, 1]) } }, { t: 0.60, ...REC, hip: [0, -0.048, -0.110], spine: [-0.11, 0.05, 0] }],
  extra(P, t) { const k = sm(0.15, 0.5, t) * (0.6 + 0.4 * sin(t * 2.3)), q = 0.0035 * k * sin(t * 37); both(P, 't', q, q * 0.7, 0); add(P, 'head', q, 0, 0); }, ...o });
const SHY = H([0.190, 1.400, 0.310], [0.84, -0.54, 0], [-0.06, 0.96, 0.10], [-0.20, 0.06, 0.97], 'palm', [0.12, 0.05]);

/* ── 逃：步子碎而急，手舉過頭亂揮，不時回頭看 ── */
const UPARM = { ...S, ik: 1, t: [0.225, 1.600, 0.080], e: [0.96, 0.10, -0.20], h: [0.10, 0.95, 0.15], p: [-0.10, -0.12, 0.96], fin: 'open', clav: [0.16, 0] };
const run = (L, R, body, wave, o = {}) => ({ loop: true, dur: 1, gait: { speed: 3, step: o.step || 0.86, pow: 0.15 }, breathe: 0.2, look: 0, minFade: 0.22, expr: { surprised: 0.45, sad: 0.35 }, ...o, keys: [{ t: 0, ...MSTAND, ...body, L: { ...L }, R: { ...R } }],
  extra(P, t, { phase: f, stride: D, k }) {
    const st = 0.34, c = f * TAU, g = { D: D * st, st, lift: 0.085, kick: 0.13, heel: 0.80, strike: 0.02, yaw: 0.04, x: -0.020, z0: -0.02 }; foot(P, 'L', f, g); foot(P, 'R', (f + 0.5) % 1, g); P[0] = 0;
    const p = c - st * PI, n = cos(c), b = cos(2 * p), s = cos(p), q = sin(t * 1.85 - 0.75), bk = sm(0.30, 0.80, Math.abs(q)) * (q > 0 ? 1 : -1); // bk：回頭（一次左、一次右）
    add(P, 'hip', s * 0.010, -0.050 - 0.030 * b, 0.02); add(P, 'hipR', 0.10, -n * 0.13 * k, s * 0.03); add(P, 'spine', 0.02 * b, n * 0.08 + bk * 0.26, 0); add(P, 'chest', 0.02 * cos(2 * p - 0.6), n * 0.10 + bk * 0.36, 0); add(P, 'neck', -0.03 * b, bk * 0.46, 0); add(P, 'head', 0.04 * Math.abs(bk), bk * 0.62, bk * 0.05);
    wave(P, c); for (const s of ['L', 'R']) { P[KN[s]] = 0.03; fingers(P, t * 7, s, 2.5); } } });
const KN = { L: SLOTS['L.knee'][0], R: SLOTS['R.knee'][0] };
const wave = (P, c, ss = [['L', 0], ['R', PI]]) => { for (const [s, o] of ss) { const w = sin(c + o), v = cos(c + o), l = sin(c + o - 0.7); add(P, `${s}.t`, 0.045 * v, 0.055 * w, 0.075 * v); add(P, `${s}.h`, 0.30 * l, 0, 0.35 * cos(c + o - 0.7)); } };
const LEAN = B([0, 0, 0], [0.06, 0, 0], [0.13, 0, 0], [0.03, 0, 0], [-0.02, 0, 0], [-0.14, 0, 0]);

/* ── 伏：蹲低縮成一團，兩手抱頭；探：抬起臉左右張望，一手還護著頭 ── */
const DUCK = B([0, -0.500, -0.110], [0.20, 0, 0], [0.42, 0, 0], [0.26, 0, 0], [0.20, 0, 0], [0.24, 0, 0]), OUT = B([0, -0.480, -0.115], [0.12, 0, 0], [0.24, 0, 0], [0.10, 0, 0], [-0.04, 0, 0], [-0.12, 0, 0]);
const LEGL = F(-0.004, 0, 0.150, 0, 0.10, [0.10, 0, 1]), LEGR = F(-0.002, 0.052, -0.120, 0.62, 0.06, [0.10, -0.1, 1], -0.55);
const low = (body, L, R, o) => ({ loop: true, dur: 8, breathe: 1.6, look: 0, minFade: 0.34, ground: -0.03, expr: { sad: 0.5, surprised: 0.2 }, keys: [{ t: 0, ...MSTAND, ...body, L: { ...L, ...(o.kn ? o.kn[0] : LEGL) }, R: { ...R, ...(o.kn ? o.kn[1] : LEGR) } }], extra(P, t) { const q = 0.004 * (0.6 + 0.4 * sin(t * 1.9)) * sin(t * 33); add(P, 'chest', q, 0, 0); both(P, 't', 0, q, 0); add(P, 'head', q, 0, 0); if (o.scan) { const y = max(-1, Math.min(1, sin(t * 1.15) * 1.3)); add(P, 'neck', 0, y * 0.20, 0); add(P, 'head', 0, y * 0.38, -y * 0.05); add(P, 'chest', 0, y * 0.08, 0); } }, ...o });
const CROWN = H([0.075, 1.640, 0.045], [0.94, 0.05, 0.34], [-0.80, 0.02, -0.60], [-0.34, -0.90, 0.26], 'cup', [0.12, 0.10]), CHIN = H([0.040, 1.285, 0.205], [0.80, -0.62, -0.05], [-0.50, 0.80, 0.20], [-0.40, -0.10, -0.90], 'soft');

/* ── 鬆一口氣 ── */
const HEART = H([0.028, 1.225, 0.178], [0.86, -0.46, -0.10], [-0.92, 0.34, 0.10], [-0.10, -0.12, -0.98], 'flat'), BROW = H([0.070, 1.520, 0.150], [0.88, -0.42, 0.10], [-0.86, 0.36, 0.10], [-0.10, 0.30, 0.94], 'soft', [0.08, 0.10]), HANG = { ...S };
const relax = (o) => ({ dur: 3.6, out: 0.7, look: 0.2, breathe: 1.8, expr: { smile: 0.25, sad: 0.15 }, keys: [
  { t: 0, ...MSTAND, ...B([0, -0.030, -0.010], [0.04, 0, 0], [0.10, 0, 0], [0.06, 0, 0], [0.14, 0, 0], [0.12, 0, 0]), L: { ...HEART, ...F(0.01, 0, 0.03) }, R: { ...HANG, ...F(0.01, 0, -0.03) } }, { t: 0.55, R: { ...BROW } }, { t: 1.05, neck: [0.10, 0.06, 0], head: [0.04, 0.10, 0.03], R: { ...BROW, t: [0.120, 1.525, 0.125] } }, { t: 1.7, spine: [0.03, 0, 0], chest: [-0.05, 0, 0], neck: [0.10, 0, 0], head: [-0.06, 0, 0], L: { ...HEART }, R: { ...HANG } }, { t: 2.6, ...MSTAND, L: { ...HEART, t: [0.06, 1.12, 0.19] }, R: { ...HANG } }, { t: 3.6, L: { ...HANG, ...F(0.01, 0, 0.03) } }], ...o });

/* ── 守勢：前腳開步、重心下沉，身體側對，臉朝來敵 ── */
const SIDEON = B([-0.006, -0.078, -0.004], [0.04, -0.26, 0], [0.03, -0.08, 0], [-0.01, -0.08, 0], [0.04, 0.16, 0], [0.00, 0.22, 0]), STEP = [F(0.014, 0, 0.165, 0, 0.14, [0.14, 0, 1]), F(0.030, 0, -0.165, 0, 0.66, [0.46, 0, 1])], SKIRT = [F(0.006, 0, 0.105, 0, 0.12, [0.10, 0, 1]), F(0.020, 0, -0.115, 0, 0.60, [0.40, 0, 1])]; // 穿裙的人步子小一點；near：哪一隻腳在前
const ward = (L, R, o = {}, body = SIDEON, [a, b] = o.near ? SKIRT : STEP) => ({ loop: true, dur: 10, breathe: 1, look: 0.9, minFade: 0.3, expr: { angry: 0.32 }, ...o, keys: [{ t: 0, ...MSTAND, ...body, ...(o.near && { hip: [0, -0.045, -0.004] }), hold: o.hold || [0, 0, 0, 0], L: { ...L, ...(o.near === 'R' ? b : a) }, R: { ...R, ...(o.near === 'R' ? a : b) } }],
  extra(P, t) { const w = drift(t * 0.9), b = sin(t * 1.7); add(P, 'hip', w * 0.006, 0.004 * b, 0.010 * w); add(P, 'L.t', 0, 0.005 * b, 0.004 * w); add(P, 'R.t', 0, 0.004 * sin(t * 1.7 - 0.5), 0); add(P, 'head', 0, 0.02 * w, 0); } });
const PUSH = H([0.045, 1.330, 0.400], [0.72, -0.68, 0], [-0.10, 0.90, 0.30], [-0.10, -0.30, 0.95], 'palm', [0.02, 0.14]), RIB = H([0.120, 1.110, 0.150], [0.70, -0.20, -0.68], [-0.20, 0.55, 0.80], [-0.72, -0.10, 0.45], 'palm'), SEAL = H([0.030, 1.250, 0.245], [0.86, -0.50, 0], [-0.16, 0.96, 0.10], [-0.92, -0.14, -0.20], 'sword', [0, 0.08]);
const W = (t, e, a, x, clav = [0, 0.08]) => ({ ...S, ik: 1, t, e, clav, ...hilt(a, x), fin: 'fist' });
const TALL = B([0, -0.012, 0], [0, -0.06, 0], [-0.015, 0, 0], [-0.045, -0.03, 0], [0.08, 0.04, 0], [-0.01, 0.05, 0]);

/** 給各人自己的版本用（people/clips_fear.js） */
export const K = { H, W, F, B, startle, run, low, relax, ward, wave, S, LEAN, DUCK, OUT, UPARM, CROWN, HEART, PUSH, RIB, SEAL, SIDEON, TALL };
addClips({
  startle: startle(SHY, { ...SHY, t: [0.170, 1.290, 0.350] }), panic: run(UPARM, UPARM, LEAN, wave), huddle: low(DUCK, CROWN, { ...CROWN, t: [0.090, 1.610, 0.000] }, {}), peek: low(OUT, CROWN, CHIN, { scan: 1, look: 0.35 }), relax: relax(),
  guard: ward(PUSH, RIB), palm: ward(PUSH, RIB), calm: { ...ward({ ...BACK }, H([0.080, 1.330, 0.360], [0.76, -0.64, -0.05], [-0.06, 0.95, 0.20], [-0.10, -0.20, 0.97], 'palm', [0, 0.12]), { expr: {} }, TALL) },
  half: ward({ ...RIB, t: [0.170, 1.010, 0.110] }, W([-0.020, 1.090, 0.200], [0.86, -0.46, 0.10], [0.26, -0.34, -0.90], [0.15, -0.90, 0.40], [0, 0.22]), { half: 1, scab: true, expr: { angry: 0.2 } }, { ...SIDEON, hipR: [0.02, 0.06, 0], chest: [0, 0.10, 0], spine: [0.02, 0.06, 0], neck: [0.04, -0.06, 0], head: [0, -0.10, 0] }),
  sword_guard: ward(SEAL, W([0.150, 1.170, 0.290], [0.85, -0.50, -0.15], [-0.06, 0.34, 0.94], [0, -0.94, 0.34])), saber_guard: ward({ ...PUSH, t: [0.050, 1.250, 0.330] }, W([0.215, 1.215, 0.190], [0.88, -0.30, -0.35], [0.10, 0.62, 0.78], [0.05, -0.78, 0.62])),
  long_guard: ward({ ...S, ik: 1, t: [-0.02, 1.02, 0.18], e: [0.80, -0.55, -0.10], fin: 'cup', clav: [0, 0.10] }, W([0.090, 1.120, 0.270], [0.86, -0.48, -0.12], [0.34, 0.80, 0.50], [-0.10, -0.50, 0.86], [0, 0.12]), { hold: [1, 0, 0, 0] }),
});
