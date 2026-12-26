// 左手劍「霜枝」：林岫的佩劍。窄而直的長劍，兩面各一道細槽，劍格是一截壓彎的銀梅枝，正中一朵小梅；白綾纏柄、朱穗。
// 鞘是霜白漆，灰藍的護環與鞘尾。佩在右腰（carry: 'hip'，左撇子由 avatar.js 換邊），由腰間拔出（draw: 'swordhip'）。
import * as kit from '../core/kit.js';
import * as K from '../sword/craft.js';
import { shell, facer, inlay, blossom, bough, faces, move } from '../sword/craft_jian.js';
const { smooth, clamp } = kit, { sin, PI } = Math, J = K.fin;

function design() {
  const s = shell('#a93a2c', '#ccd3da'), L = s.len = .86, tl = .085, silver = J('silver', { c: '#ccd3da', r: .28 }), blue = J('steel', { c: '#8195ab', r: .30 }), red = J('lacquer', { c: '#b5382c', r: .34 });
  const w = (y) => .0158 * (1 - .24 * smooth(0, .8, y / L)) * (y > L - tl ? sin(clamp((L - y) / tl) * PI / 2) ** .9 : 1), th = (y) => .0038 * (1 - .42 * clamp(y / L)); s.half = (y) => [-w(y), w(y)];
  const base = { w, th, sec: 'fuller', tip: tl * 1.2, hone: .0009, fuller: { w: .0022, d: .42, y0: .034, y1: L * .62 } }, on = facer({ ...base, y1: L });
  s.add('blade', K.blade({ ...base, y0: -.004, y1: L, tipRows: 14, rows: 34, ricasso: .028, fin: J('steel', { c: '#cfd9e1', r: .18, p: .5 }), zone: () => 0 }));
  s.put(faces([[[-.0050, .046], [.0030, .064], [-.0010, .084], [.0046, .104]], [[.0012, .070], [.0072, .078]], [[-.0002, .090], [-.0066, .099]]].map((P) => inlay(on, P, .0006, blue, { seg: 6 }))).map((g) => K.boxed(g))); // 刃根錯一小枝梅
  /* 劍格：一截銀梅枝，兩端往刃尖微微翹起；正中一朵梅、兩個花苞 */
  s.put(K.boxed(bough([[-.052, .013, 0], [-.034, .002, .001], [-.012, -.0060, 0], [.012, -.0070, 0], [.034, .000, -.001], [.050, .009, 0], [.056, .016, 0]], .0062, { seg: 26, rad: 9, fin: silver, tip: .5, knots: 6 }), -.014));
  s.put(K.boxed(K.loft({ prof: [[.0060, -.0165], [.0170, -.0155], [.0190, -.0080], [.0182, .0010], [.0168, .0060]], rz: .58, n: 2.4, seg: 24, bevel: .0006, fin: silver }), -.0165));
  for (const z of [1, -1]) s.put(K.boxed(K.xf(blossom(.0105, { fin: red, core: '#6a1a18', gold: silver }), { r: [z > 0 ? 0 : PI, 0, .3], p: [0, -.0060, z * .0100] }), -.0165)); for (const [x, y] of [[-.030, .0065], [.026, .0050]]) s.put(K.boxed(K.loft({ prof: [[0, 0], [.0030, .0014], [.0034, .0040], [0, .0078]], seg: 8, fin: red }).translate(x, y, 0), -.014));
  /* 柄：灰藍絹底、白綾交纏 */
  const yb = -.205, yt = -.017, H = K.handle({ y0: yb, y1: yt, rx: (v) => .0116 * (1 + .07 * sin(PI * v)), rz: (v) => .0096 * (1 + .07 * sin(PI * v)), n: 2.2 });
  s.put(K.core(H, { fin: J('silk', { c: '#6f859c' }), seg: 16, rows: 6 })).put(K.crossWrap(H, { y0: yb + .005, y1: yt - .001, s: .0180, w: .0082, t: .0011, pinch: .58, fin: J('ito', { c: '#e6e8ea' }), seg: 14, prof: 3 }));
  for (const y of [yt - .006, yb - .004]) s.put(K.loft({ prof: [[.0112, y], [.0134, y + .001], [.0134, y + .009], [.0112, y + .010]], rz: .84, n: 2.2, seg: 18, bevel: .0005, fin: silver }));
  s.put(K.loft({ prof: [[0, yb - .029], [.0070, yb - .0285], [.0125, yb - .0220], [.0142, yb - .0140], [.0116, yb - .0050], [.0110, yb - .0020]], rz: .82, n: 2.2, seg: 22, bevel: .0005, flute: [5, .14], fin: silver })).put(move(K.ring(.0042, .0011, { seg: 14, rad: 6, fin: silver }), [0, yb - .0325, 0]));
  s.tassel = [0, yb - .037, 0]; s.cord = '#a93a2c'; s.style = { skin: [['lacquer', '#dfe5ea']], metal: ['silver'], n: 2.4, deco: 'cloud', wrap: ['silk', '#6f859c'] }; return s;
}
export const SHUANGZHI = { name: '霜枝', cat: 'jian', kind: '左手劍', steps: ['銀枝為格、朱穗', '', '', '', ''], hold: { carry: 'hip', draw: 'swordhip' }, own: 'lin', design };
