// 葉驚鴻的劍「掃葉」：劍插在掃帚柄裡。柄是半截竹竿，鞘是另外半截，合起來就是一把掃帚，尾端一把竹枝。
// 橫揹在背後（CARRY.cross），由右肩上拔出來；鞘身是圓的（style.round），帚頭由 style.extra 接在鞘尾。只在人物表裡用，不列進玩家的目錄。
import * as kit from '../core/kit.js';
import * as K from '../sword/craft.js';
import { shell } from '../sword/craft_jian.js';
const { smooth, clamp } = kit, { sin, cos, PI, exp } = Math, J = K.fin, BOO = J('bamboo', { c: '#b99a55' }), ROPE = J('hemp', { c: '#8a6a3a' });
/** 竹節：每 step 一道微凸 */
const node = (y, step, o = 0) => .0017 * exp(-((((((y + o) / step) % 1 + 1) % 1 - .5) * step / .0042) ** 2)) - .0008 * exp(-((((((y + o) / step) % 1 + 1) % 1 - .5) * step / .0022) ** 2));

function design() {
  const s = shell('#8a6a3a', '#8f9296'), L = s.len = .80, tl = .070; s.half = (y) => [-w(y), w(y)]; const w = (y) => .0122 * (1 - .16 * y / L) * (y > L - tl ? sin(clamp((L - y) / tl) * PI / 2) ** .9 : 1);
  s.add('blade', K.blade({ y0: -.004, y1: L, w, th: (y) => .0036 * (1 - .4 * y / L), sec: 'lens', tip: tl * 1.2, tipRows: 12, rows: 28, hone: .0009, ricasso: .02, fin: J('steel', { c: '#d3dfd9', r: .18, p: .45 }), zone: () => 0 }));
  const yb = -.330, H = K.handle({ y0: yb, y1: -.0015, rx: .0162, rz: .0162, n: 2 }); s.put(K.core(H, { fin: BOO, seg: 16, rows: 40, bump: (y) => node(y, .118, .02) }));
  s.put(K.loft({ prof: [[0, yb - .004], [.0120, yb - .0036], [.0160, yb - .001], [.0162, yb + .002]], seg: 16, fin: BOO })); s.put(K.spiral(H, { w: .0050, t: .0016, y0: -.150, y1: -.040, seg: 14, prof: 3, fin: ROPE }));
  s.style = { skin: [['bamboo', '#b99a55']], metal: [null], n: 2, round: 1, wrap: ['hemp', '#8a6a3a'], deco: '', extra(out, { len, A }) {
    const at = (t) => A.at(t), r = kit.rng(5); for (const t of [.19, .335, .48, .625]) { const c = at(t); out.push(K.xf(K.loft({ prof: [[.0168, -.006], [.0186, -.002], [.0178, 0], [.0186, .002], [.0168, .006]], seg: 18, fin: BOO }), { p: [c[0], c[1], 0] })); }
    const o = at(len - .110), y0 = o[1], TW = [J('bamboo', { c: '#8f7038' }), J('bamboo', { c: '#a5854a' }), J('bamboo', { c: '#77592c' })];
    for (let i = 0; i < 30; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / 30), f = .105 * q * (.85 + .3 * r()), z = .046 * q, l = .47 + .05 * r() - .06 * q, x = cos(a), n = sin(a); out.push(K.sweep([[o[0] + x * .0185, y0 + .004 * i / 30, n * .0185], [o[0] + x * (.018 + .010 * q), y0 + .115, n * (.018 + .008 * q)], [o[0] + x * f * .55 + .010 * (r() - .5), y0 + .28, n * z * .75], [o[0] + x * f, y0 + l, n * z + .012 * (r() - .5)]], (t) => .0056 * (1 - .62 * t), { seg: 5, rad: 3, fin: TW[i % 3] })); }
    for (const [t, R] of [[.035, .0238], [.080, .0262], [.128, .0300]]) for (const d of [0, .0072]) out.push(K.xf(K.loft({ prof: [[R - .003, -.0036], [R, -.0018], [R, .0018], [R - .003, .0036]], seg: 20, fin: ROPE }), { p: [o[0], y0 + t + d, 0] })); } };
  return s;
}
export const SAOYE = { name: '掃葉', cat: 'jian', kind: '掃帚藏劍', steps: ['竹帚為鞘', '', '', '', ''], hold: { carry: 'cross' }, own: 'ye', design };
void smooth;
