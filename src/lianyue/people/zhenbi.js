// 陣筆：墨長老的手杖，一支比人還高的大筆。筆頭朝下拄地（−Y），墨走到哪裡陣就佈到哪裡；黑漆竹節桿、銅綠筆斗與箍，桿上嵌八卦，頂端一枚活環。
import * as K from '../sword/craft.js';
import { shell, move } from '../sword/craft_jian.js';
const { sin, cos, PI } = Math, J = K.fin;
function design() {
  const s = shell('#2f6a5c', '#5f9a86'), B = -.40, L = s.len = .70, r = (y) => .0150 + .0022 * (.70 - y) / 1.3; s.half = () => [-.018, .018];
  const lac = J('blacklacquer', { c: '#23222a' }), cu = J('patina', { c: '#6f9a84', p: .7 }), hair = J('floss', { c: '#1b1c26' }), tip = J('floss', { c: '#2c3a5e' }), node = [-.06, .18, .40, .60];
  s.put(K.loft({ prof: [[0, B - .01], ...Array.from({ length: 60 }, (_, i) => { const y = B + (L - B) * i / 59, k = node.reduce((a, n) => a + .0016 * Math.exp(-(((y - n) / .006) ** 2)) - .0010 * Math.exp(-(((y - n) / .020) ** 2)), 0); return [r(y) + k, y]; }), [0, L + .002]], seg: 18, fin: lac }));
  /* 筆斗：喇叭口的銅件，一圈雲頭 */
  s.put(K.boxed(K.loft({ prof: [[.0165, B + .070], [.0215, B + .066], [.0200, B + .052], [.0225, B + .030], [.0310, B + .006], [.0390, B - .012], [.0415, B - .020], [.0390, B - .026], [.030, B - .026]], seg: 26, bevel: .0008, fin: cu })));
  s.put(K.boxed(K.join(Array.from({ length: 6 }, (_, i) => move(K.ring(.0085, .0020, { seg: 14, rad: 5, fin: cu }), [cos(i * PI / 3) * .0335, B + .008, sin(i * PI / 3) * .0335], [PI / 2 - .5, -i * PI / 3 + PI / 2, 0], [1, 1, 1])))));
  /* 筆頭：飽滿收尖，腹黑、鋒上帶靛；外層幾縷離了群 */
  const y0 = B - .020, H = .215, w = (t) => .0430 * Math.pow(sin(PI * Math.min(1, .30 + .70 * t)), .85) * (1 + .22 * sin(PI * Math.min(1, t * 1.7))) + .0004;
  s.put(K.boxed(K.loft({ prof: Array.from({ length: 22 }, (_, i) => { const t = 1 - i / 21; return [i ? w(t) : 0, y0 - H * t]; }), seg: 26, flute: null, fin: hair })));
  s.put(K.boxed(K.join(Array.from({ length: 22 }, (_, i) => { const a = i * 2.4, k = .90 + .10 * sin(i * 3.1), e = i % 5 === 0 ? 1.22 : 1.03; return K.sweep([0, .25, .5, .75, k].map((t, j) => { const q = w(t) * (j > 2 ? e : 1.02), b = a + t * .35; return [cos(b) * q, y0 - H * t * .985, sin(b) * q]; }), (t) => .0052 * Math.pow(1 - t, .6) + .0003, { seg: 9, rad: 4, fin: i % 3 ? hair : tip }); }))));
  /* 箍、卦、頂環 */
  for (const y of [.035, .235, .395, L - .010]) s.put(K.loft({ prof: [[r(y), y - .009], [r(y) + .0034, y - .008], [r(y) + .0034, y + .008], [r(y), y + .009]], seg: 20, bevel: .0008, fin: cu }));
  for (let g = 0; g < 4; g++) for (let i = 0; i < 3; i++) for (const a of [0, PI]) { const y = .440 + g * .020 + i * .0052 + (g > 1 ? .032 : 0), n = (g * 3 + i * 5) % 2, R = r(y) + .0004; for (const [u0, u1] of n ? [[-.50, .50]] : [[-.50, -.10], [.10, .50]]) s.put(K.sweep([0, .5, 1].map((t) => { const b = a + u0 + (u1 - u0) * t; return [cos(b) * R, y, sin(b) * R]; }), .0012, { seg: 3, rad: 4, fin: cu })); }
  s.put(K.boxed(K.loft({ prof: [[r(L), L], [.0205, L + .004], [.0210, L + .016], [.0120, L + .024], [.0070, L + .030], [0, L + .032]], seg: 20, bevel: .001, fin: cu }))); s.put(move(K.ring(.0190, .0028, { seg: 26, rad: 6, fin: cu }), [0, L + .046, 0]));
  s.tassel = [.019, L + .046, 0]; s.cord = '#2f6a5c'; return s;
}
/* 從不離手：身上不繫揹帶（這一行註解不能寫在匯出宣告裡：打包器會把它當成正規式，卡住不動） */
export const ZHENBI = { name: '陣筆', cat: 'gun', kind: '陣筆', steps: ['墨漆大筆', '', '', '', ''], hold: { noStrap: true }, own: 'mo', design };
