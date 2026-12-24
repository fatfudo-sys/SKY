// src/xx/51-hero-beat.js — 出招節奏：每一類兵器的揮擊長度、命中時刻、動作片段怎麼對上去。只有數字與純函式，不碰畫面。
//
// ★ 換節奏只要改下面這一行：'swift' 迅捷（接近原本的手感）｜'steady' 沉穩（較重、起手看得清楚）
//   遊戲中也能切換：XX.heroBeat.use('steady')（測試用；不存檔）
const MODE = 'swift';
//
// 時間：len＝按下後幾秒可以接下一招，hit＝按下後幾秒命中（傷害、刀光、頓幀都在這一刻）。單位秒，三個數字是連段第一、二、三式。
// 傷害：每一擊乘上 k＝（三式總長＋頓幀）÷（原本的三式總長＋頓幀），所以每秒傷害不隨節奏改變；內力回復同樣乘 k。trim＝實測（每秒 60 格）後的微調。
// 攻速：整個揮擊（起手、命中、收招）等比加快，加成幅度與原本相同（原本 100% 攻速＝0.34 秒縮成 0.221 秒＝65%）。
const XX = window.XX; if (!XX) return;
const PRESETS = {
  swift: { label: '迅捷', wind: .42, stop: [.045, .045, .085], kind: {
    sword: { len: [.36, .36, .46], hit: [.13, .13, .17] },
    saber: { len: [.38, .38, .48], hit: [.14, .14, .18] },
    pole:  { len: [.42, .42, .54], hit: [.16, .16, .21], trim: 1.03 },
    fist:  { len: [.36, .36, .44], hit: [.12, .12, .15] } } },
  steady: { label: '沉穩', wind: .52, stop: [.055, .055, .10], kind: {
    sword: { len: [.46, .46, .60], hit: [.18, .18, .23] },
    saber: { len: [.48, .48, .61], hit: [.19, .19, .24] },
    pole:  { len: [.52, .52, .62], hit: [.21, .21, .24], trim: 1.02 },
    fist:  { len: [.42, .42, .54], hit: [.15, .15, .20] } } }
};
const OLD = { len: .34, hit: .102, stop: [.045, .045, .085] }, sum = a => a[0] + a[1] + a[2];
const KIND = { sword: 'sword', saber: 'saber', sabre: 'saber', fist: 'fist', long: 'pole', glaive: 'pole', staff: 'pole', cane: 'pole', spear: 'pole', pole: 'pole' };

// 片段上的四個時刻（片段秒）：from 從哪裡切入、wind 起手到底、hit 兵器劃到正前方、follow 揮到底、rest 可以接招的停頓姿勢。
// steady 的 from／wind 較早＝起手較完整。量測方法：逐格記錄兵器尖端的方位與速度（docs/modules/hero-beat.md）。
const MARKS = {
  sword_attack1: { from: .09, wind: .16, hit: .30, follow: .40, rest: .52 },
  sword_attack2: { from: .10, wind: .19, hit: .345, follow: .46, rest: .56 },
  sword_attack3: { from: .56, wind: .625, hit: .81, follow: .93, rest: 1.04, steady: { from: .50, wind: .58 } },
  saber_attack1: { from: .09, wind: .19, hit: .355, follow: .45, rest: .54 },
  saber_attack2: { from: .09, wind: .20, hit: .345, follow: .46, rest: .56 },
  saber_attack3: { from: .17, wind: .27, hit: .495, follow: .58, rest: .80 },
  pole1: { from: .12, wind: .24, hit: .445, follow: .53, rest: .60 },
  pole2: { from: .12, wind: .25, hit: .405, follow: .49, rest: .62 },
  pole3: { from: .58, wind: .645, hit: .89, follow: .98, rest: 1.12, steady: { from: .50, wind: .60 } },
  fist_attack1: { from: .07, wind: .15, hit: .265, follow: .35, rest: .46 },
  fist_attack2: { from: .08, wind: .18, hit: .315, follow: .40, rest: .50 },
  fist_attack3: { from: .24, wind: .37, hit: .465, follow: .56, rest: .82 }
};
// 劍氣弧（60-combat 的 fxBasicSlash）：順著兵器真正的走向。tilt＞0 左側抬高（弧度），dir 1＝由右往左；line＝另加一道直刺的光
const ARC = {
  sword: [{ tilt: -.12, dir: 1, angle: 96, thick: .26, line: 1 }, { tilt: 1.22, dir: 1, angle: 150, thick: .5 }, { tilt: .06, dir: 1, angle: 170, thick: .62 }],
  saber: [{ tilt: -1.12, dir: 1, angle: 150, thick: .7 }, { tilt: -.8, dir: -1, angle: 150, thick: .7 }, { tilt: .08, dir: 1, angle: 175, thick: .85 }],
  pole:  [{ tilt: .08, dir: 1, angle: 170, thick: .45 }, { tilt: -1.45, dir: 1, angle: 150, thick: .5 }, { tilt: .05, dir: 1, angle: 210, thick: .6 }],
  fist:  [{ tilt: -.1, dir: 1, angle: 62, thick: .4 }, { tilt: 1.3, dir: 1, angle: 80, thick: .45 }, { tilt: 0, dir: 1, angle: 104, thick: .7 }]
};
const B = XX.heroBeat = {
  mode: PRESETS[MODE] ? MODE : 'swift', PRESETS, MARKS, ARC, OLD, LEGLOCK: OLD.len,      // LEGLOCK：揮擊動作最多佔住雙腳幾秒，其後移動就能打斷（與原本相同）
  use(m) { if (PRESETS[m]) B.mode = m; return B.mode; },
  get preset() { return PRESETS[B.mode]; },
  kindOf: k => KIND[k] || 'sword',
  /** 每擊的傷害倍率（這一類兵器） */
  k(kind) { const p = B.preset, w = p.kind[B.kindOf(kind)]; return (sum(w.len) + sum(p.stop)) / (OLD.len * 3 + sum(OLD.stop)) * (w.trim || 1); },
  /** 攻速（%）→ 整個揮擊加快幾倍 */
  rate: s => 1 / (.3 + .7 / (1 + Math.max(0, Math.min(100, +s || 0)) / 100)),
  /** 第 i 式（0..2）：{len, hit, k, kind, stop} */
  swing(i, kind) { const p = B.preset, g = B.kindOf(kind), w = p.kind[g]; return { len: w.len[i], hit: w.hit[i], k: B.k(g), kind: g, stop: p.stop[i], i }; },
  arc: (i, kind) => ARC[B.kindOf(kind)][i],
  /** 第一個已經有專屬動作的名稱（對照表裡沒有、或還是暫代的就跳過）；都沒有就用最後一個 */
  pick(...names) { const A = XX.heroActs || {}; for (let i = 0; i < names.length - 1; i++) { const a = A[names[i]]; if (a && a.fit !== 'near') return names[i]; } return names[names.length - 1]; },
  /** 片段 → 時刻表。act 是對照表那一列（可以自己寫 mark:{from,wind,hit,follow,rest}）；新片段沒寫的話從 events／swing／cancel 推算 */
  marks(name, c, act) {
    const m = /^(long|glaive|staff|cane)_attack([123])$/.exec(name), a = (act && act.mark) || MARKS[m ? 'pole' + m[2] : name], st = a && B.mode === 'steady' && a.steady; if (a) return st ? Object.assign({}, a, st) : a;
    const ev = (c.events || []).filter(e => e[0] > 0 && /hit|release/.test(e[1])), hit = ev.length ? ev[0][0] : c.dur * .4, sw = c.swing, t0 = (act && act.t0) || 0;
    const wind = Math.min(hit - .06, sw ? sw[0] : t0 + (hit - t0) * .5), from = Math.max(t0, wind - Math.max(.06, hit * .22)), end = (act && act.end) || c.dur;
    return { from: Math.min(from, wind), wind, hit, follow: Math.min(hit + .10, end), rest: Math.min(Math.max(c.cancel || 0, hit + .2), end), hits: ev.map(e => e[0]) };
  },
  /**
   * path(marks, {hit, len, tight, at}) → 時間對應：at(e) 按下後 e 秒，片段該播到第幾秒；trail(e) 要不要刀光；fade 過場秒數
   *   起手快、到底一頓、加速劃過命中點、再慢慢收住。tight：連續快斬，起手直接從 wind 開始
   *   at：[秒…] 多段命中時每一擊的時刻（片段裡有幾個命中事件就用幾個）
   */
  path(m, o) {
    const H = Math.max(.03, o.hit), F = Math.min(.11, Math.max(.06, H * .6)), L = Math.max(o.len || 0, H + F + .02), w = o.tight || H < .075 ? 0 : H * B.preset.wind, from = w ? m.from : m.wind, out = o.out || 1.35;
    const P = [[H, m.hit]]; if (o.at && m.hits) for (let i = 1; i < Math.min(o.at.length, m.hits.length); i++) P.push([o.at[i], m.hits[i]]);
    const E = P[P.length - 1], E1 = E[0] + F, L1 = Math.max(L, E1 + .02), fo = P.length > 1 ? E[1] + (m.follow - m.hit) : m.follow, rest = Math.max(fo, P.length > 1 ? fo + .06 : m.rest);
    return { hit: H, len: L1, fade: Math.max(.045, Math.min(.17, (w ? .92 : .8) * H)),
      at(e) {
        if (e <= 0) return from;
        if (e < w) { const x = e / w; return from + (m.wind - from) * (1 - (1 - x) * (1 - x)); }
        if (e < H) return m.wind + (m.hit - m.wind) * Math.pow((e - w) / (H - w), 1.5);
        for (let i = 1; i < P.length; i++) if (e < P[i][0]) { const x = (e - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * x; }
        if (e < E1) return E[1] + (fo - E[1]) * (1 - Math.pow(1 - (e - E[0]) / F, 1.6));
        if (e < L1) return fo + (rest - fo) * (e - E1) / (L1 - E1);
        return rest + (e - L1) * out;
      },
      trail: e => e > w * .7 && e < E1 + .02 };
  }
};
