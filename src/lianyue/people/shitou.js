// 重劍「石頭」：方遠的劍。一整塊黑鐵，比門板還寬，沒有尖，頭是斜著斷的；近護手處自己刻了一個歪歪的「石」字。
// 劍穗是他自己編的：三股編得鬆緊不一，結打歪了，鬚長短不齊，還混進一股灰的。
import * as kit from '../core/kit.js';
import * as K from '../sword/craft.js';
import { shell, move, inlay, facer, faces } from '../sword/craft_jian.js';
const { lerp, smooth, clamp } = kit, { sin, cos, PI } = Math, J = K.fin;
const SLAB = { m: [{}, { arc: -.04, sub: 2 }, {}, {}, { sub: 2 }, { sub: 2 }, {}, {}, { arc: -.04, sub: 2 }, {}], at: (q) => [[-1, q.e], [-1 + q.h, q.eh()], [-.80, .90], [-.56, 1], [-.52, .80], [0, .78], [.52, .80], [.56, 1], [.80, .90], [1 - q.h, q.eh()], [1, q.e]] };

function design() {
  const s = shell('#4a3428', '#7d7a76'), L = s.len = 1.22, W = .158, ph = [.4, 2.1], th = (y) => .0125 * (1 - .22 * clamp(y / L));
  const w = (y) => W * (.90 + .10 * smooth(0, L * .7, y)) * (.80 + .20 * smooth(-.01, .055, y)) - .0022 * Math.max(0, sin(y * 31 + ph[0])) ** 6 - .0026 * Math.max(0, sin(y * 17 + ph[1])) ** 14; // 刃口磕掉的幾處
  s.half = (y) => { const k = w(y), c = clamp((L + .035 - y) / .07); return [-k, lerp(-k, k, y > L - .035 ? c : 1)]; };
  const ore = J('steel', { c: '#6c6a68', p: .75, r: .46 }), iron = J('iron', { c: '#5f5c59', p: .7 }), cut1 = (u) => -.034 * u + .005 * sin(u * 7) + .003 * sin(u * 17), base = { w, th, sec: SLAB, hone: .0042, fin: ore, keep: .4 }, on = facer({ ...base, y1: L, tip: .003 });
  s.add('blade', K.boxed(K.blade({ ...base, y0: -.004, y1: L, tip: .003, tipRows: 1, rows: 30, cut1, cap: true, zone: () => 0 })));
  const m = .044, o = [.004, .345], q = (P) => P.map(([x, y]) => [o[0] - x * m, o[1] - y * m]); // 「石」：橫、撇、口，刻得歪；揹著（尖朝下）時看是正的
  s.put(faces([q([[-1.1, 1.5], [1.25, 1.75]]), q([[-.05, 1.6], [-.45, .5], [-1.4, -.6]]), q([[-.45, .40], [-.38, -1.3]]), q([[-.45, .42], [1.1, .62], [.98, -1.2]]), q([[-.40, -1.05], [1.02, -.95]])].map((p) => inlay(on, p, .0030, J('steel', { c: '#b5b1ab', r: .4 })))).map((g) => K.boxed(g)));
  /* 護手：一根壓扁的鐵條；柄：生皮條一圈圈纏，長得夠兩手握 */
  const yb = -.335, yt = -.034, P = K.outline([[[0, .020], [.080, .022]], [[.080, .022], [.108, .024], [.114, .008], [.110, -.012]], [[.110, -.012], [.070, -.016], [0, -.022]]], { mirror: true });
  s.put(K.boxed(K.plate(P, { d: .040, bevel: .0040, fin: iron }), -.024)); for (const x of [-.070, .070]) for (const z of [1, -1]) s.put(K.rivet([x, .002, z * .020], [0, 0, z], .0070, { fin: 'rusty', seg: 9 }));
  const H = K.handle({ y0: yb, y1: yt, rx: (v) => .0172 * (1 + .05 * sin(PI * v)), rz: (v) => .0150 * (1 + .05 * sin(PI * v)), n: 2.4 });
  s.put(K.core(H, { fin: 'darkwood', seg: 14, rows: 4 })).put(K.spiral(H, { w: .0190, t: .0016, pitch: .0162, lap: .30, seg: 12, prof: 4, y0: yb - .003, y1: yt + .003, fin: J('leather', { c: '#5b4434' }) }));
  for (const y of [yt + .004, yb]) s.put(K.loft({ prof: [[.017, y - .010], [.0215, y - .008], [.0215, y + .008], [.017, y + .010]], rz: .88, n: 2.5, seg: 16, bevel: .0012, fin: iron }));
  s.put(K.loft({ prof: [[0, yb - .046], [.022, yb - .046], [.027, yb - .038], [.027, yb - .018], [.018, yb - .008]], rz: .80, n: 5, seg: 20, bevel: .0022, fin: iron })).put(move(K.ring(.0095, .0026, { seg: 16, rad: 6, fin: iron }), [0, yb - .053, 0]));
  s.tassel = [0, yb - .061, 0]; s.knot = knot; return s;
}

/** 他自己編的劍穗：原點在上端，往 -Y 垂 */
function knot() {
  const rust = J('floss', { c: '#b45a2c' }), rust2 = J('floss', { c: '#96461f' }), grey = J('floss', { c: '#8d8b86' }), out = [], C = [rust, rust2, grey], N = 26, len = .115;
  for (let k = 0; k < 3; k++) out.push(K.sweep(Array.from({ length: N }, (_, i) => { const t = i / (N - 1), a = t * 15 * (1 + .25 * sin(t * 5)) + k * 2 * PI / 3, r = .0062 * (1 + .45 * sin(t * 11 + 1)) * smooth(-.05, .10, t); return [r * cos(a) + .006 * sin(t * 6), -len * t, r * .7 * sin(a * 2)]; }), (t) => .0042 * (1 + .25 * sin(t * 13 + k)), { seg: 40, rad: 5, fin: C[k] })); // 三股辮，一段鬆一段緊
  const lump = (x, y, r, c, a) => { for (let i = 0; i < 3; i++) out.push(K.xf(K.ring(r * (.62 - .08 * i), r * .42, { seg: 12, rad: 5, fin: c }), { r: [a + i * 1.1, i * .9, .3 * i], p: [x, y, 0] })); };
  lump(.001, -.006, .0105, rust, 1.2); lump(.008, -len * .52, .0090, rust2, .7); lump(-.003, -len - .004, .0160, rust, 1.5); // 三個結，沒有一個在正中
  for (let i = 0; i < 15; i++) { const a = i * 2.4, r = .0045 + .006 * ((i * 7) % 5) / 5, l = .060 + .042 * ((i * 11) % 7) / 7 + (i === 4 ? .030 : 0), sp = 1 + .9 * ((i * 5) % 6) / 6; out.push(K.sweep([[r * cos(a) - .003, -len - .010, r * sin(a)], [r * cos(a) * sp * 1.7 - .002, -len - .012 - l * .5, r * sin(a) * sp * 1.6], [r * cos(a) * sp * 2.1 + .004 * sin(i * 3), -len - .012 - l, r * sin(a) * sp * 1.8]], (t) => .0030 * (1 - .45 * t), { seg: 5, rad: 4, fin: C[i % 7 === 3 ? 2 : i % 2] })); }
  return out;
}
export const SHITOU = { name: '石頭', cat: 'jian', kind: '重劍', steps: ['黑鐵一整塊', '', '', '', ''], hold: { S: 1, off: -.200, reach: [-.25, -.14], carry: 'slab' }, own: 'fang', design };
