// 99-sx-sc-3c-small.js — 〈鎮西關・獸潮〉小的幾種：鐵羽鷂 'scHawk'、驅獸使 'scPiper'（黑斗篷、骨笛）、鼓手 'scDrummer'（獸皮、兩支骨槌），
//   以及「退走」的動作：任何一隻被打倒，先側翻在地，再爬起來跑掉（e.scGo 秒數，3e 給）。狼、豕、猿用獸群那幾副身子（1a）。
const XX = window.XX, KIT = XX && XX.mobKit, F = XX && XX.mz && XX.mz.folk; if (!KIT || !KIT.bigBird || !F || !F.register) return;
const { sst, clamp } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, as = Object.assign, lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), gs = (x, w) => Math.exp(-x * x / (w * w)), hash = i => fr(sin(i * 91.7 + 3.1) * 437.5);
const SC = XX.shouchao = XX.shouchao || {};

// ================= 鐵羽鷂：翅膀張開兩公尺半，飛羽像一片一片的刀 =================
const IR = [.205, .215, .240], IR2 = [.420, .435, .460], RUST = [.335, .190, .110], DK = [.085, .085, .095], CRM = [.640, .590, .500];
const NK = [[0, .345, .095], [0, .392, .130], [0, .430, .146], [0, .456, .156]];
const HK = {
  airHz: 2.6, at: [0, .285, 0], rr: .105, walk: .8, beat: 2.0, amp: .70, step: .20, flyPitch: .04,
  neck: { n: 3, pts: NK, r: [.094, .080, .070, .060], res: .0125, feed: true, pose: { alert: [.90, 1.05, 1.0], fly: [.25, .12, .02], feed: [-.35, -.85, -1.10], back: [1.35, 1.75, 1.20], stab: [.20, -.10, -.30], call: [1.25, 1.45, 1.40], dive: [.05, -.05, -.10], dead: [.1, .4, -.1] } },
  head: { at: [0, .456, .156], jaw: [0, .446, .206] }, tail: { at: [0, .278, -.175], n: 9, fan: .78, l: .330, w: .036 },
  leg: { hip: [.052, .240, -.005], knee: [.072, .182, .048], hock: [.064, .100, -.026], foot: [.064, .020, .014], r: [.056, .034, .0150, .0110], sock: .75, res: .0085, toe: .088, claw: .46, col: [.42, .33, .16], col2: [.60, .49, .26] },
  wing: { q: .62, at: [.074, .328, .070], l: [.165, .200, .125], sw: [.24, -.22, .12], fsw: [1.46, -1.06, 1.38], foldEl: -1.40, out: .010, toe: .20, tuck: -.05, roof: [.30, .10, .05], up: .008, cov: .110,
    ter: { n: 3, l: .23, w: .027, sp: [1.56, 1.50], fo: [1.44, 1.30] }, sec: { g: 4, l: .230, w: .028, sp: [1.50, 1.34], fo: [1.44, 1.56] }, pri: { g: 4, l: .420, w: .0235, sp: [1.20, .06], fo: [1.52, 1.62] } },
  trunk(b) { b.with({ res: .0145, k: .045 }, () => { b.ell('body', [0, .280, -.020], [.100, .098, .165], { rot: [-.20, 0, 0], tag: 'trunk' }); b.ell('body', [0, .275, .070], [.094, .094, .085], { rot: [-.4, 0, 0], tag: 'trunk' }); b.cap(['body', 'tail'], [0, .278, -.120], [0, .282, -.210], .062, .022, { tag: 'rump', flat: [[0, 1, 0], .78] }); b.cap(['body', 'n0'], [0, .318, .065], [0, .380, .120], .088, .076, { tag: 'trunk' }); }); },
  skull(b) {
    b.with({ res: .0070, k: .014, tag: 'head' }, () => { b.ell('head', [0, .478, .160], [.060, .050, .070], { k: .022 }); b.ell('head', [0, .494, .150], [.046, .032, .058], { tag: 'crown', k: .014 }); b.mirror(() => { b.ell('head', [.034, .462, .182], [.024, .026, .032], { tag: 'cheek', k: .014 }); b.cap('head', [.020, .502, .212], [.056, .490, .168], .0125, .0100, { tag: 'browk', k: .008, res: .0058 }); }); b.cap('head', [0, .470, .200], [0, .466, .226], .032, .022, { tag: 'lore' }); });
    const BK = { mode: 'metal', col: [.060, .060, .068], col2: [.36, .37, .40], rough: .30, metal: .5, lod: 2, seg: 10, sides: 9 };
    b.spike('head', [0, .4740, .2160], [0, .4200, .2960], .0270, as({}, BK, { bend: [0, .0320, .034], flat: [[1, 0, 0], .78], pow: .62 })); b.spike('beak', [0, .4460, .2100], [0, .4360, .2640], .0170, as({}, BK, { bend: [0, -.0065, .004], flat: [[1, 0, 0], .86], pow: .75 }));
    b.mirror(() => { b.eye('head', [.0420, .4800, .1960], .0125, [.80, .06, .58], { iris: [.98, .62, .10], irisR: .86, sclera: [.10, .07, .03], pupil: 0, glow: .60, seg: 10 }); b.point('eye', [.0480, .4800, .2000]); });
    for (let i = 0; i < 9; i++) { const u = i / 8, x = ((i * 4) % 9 / 8 - .5) * .06, l = .055 + .050 * u; b.strip('head', [[x, .508 - .010 * u, .150 - .060 * u], [x * 1.4, .520, .110 - .070 * u - l * .4], [x * 1.9, .512, .080 - .070 * u - l]], [.0090, .0105, .0010], [1, .1 * (i % 3 - 1), .3], { mode: 'feather', fc: 'crest', cup: .3, seg: 5, rough: .5, trans: .2, lod: i % 2 ? 1 : 2, ao: false }); }
  },
  extra(b) {
    let i = 0; const row = (r, z, k, l0, am, w) => { const n = Math.round(am * k * .10 / w * 1.25); for (let c = 0; c < n; c++, i++) { const a = ((c + .5 + (r & 1) * .5 - .25) / n - .5) * 2 * am, l = l0 * (.92 + .2 * hash(i)), P = (t, u) => { const zz = z - l * t, q = k - .9 * max(0, -.06 - zz) * 2; return [sin(a) * (.104 * q + u), .292 + cos(a) * (.096 * q + u) - .10 * max(0, -zz) * t, zz]; }; b.strip('body', [P(0, -.010), P(.45, .006), P(.85, .009), P(1, .004)], [w * .6, w, w * .9, w * .12], [cos(a), -sin(a), 0], { mode: 'feather', fc: r < 3 ? 'les' : 'scap', cup: .22, seg: 3, lod: 1, rough: .5, trans: .1, ao: false }); } };
    row(0, .125, 1.00, .070, 1.75, .022); row(1, .085, 1.02, .076, 1.55, .023); row(2, .045, 1.03, .082, 1.35, .024); row(3, .005, 1.03, .090, 1.15, .025); row(4, -.035, 1.0, .095, 1.00, .026); row(5, -.075, .94, .100, .90, .026);
  },
  def: {
    tris: [6400, 2000, 600], resK: 1.15, variants: { '': {} }, scale: 1, furMax: .020, tipCol: [.62, .60, .56], tipAmt: .4, furFreq: 34, aoR: .05, onCall: true, keep: (x, y, z) => y > .43 ? 2.2 : 0,
    hardPaint(o) { switch (o.fc) { case 'pri': return { col: DK, col2: IR2 }; case 'sec': return { col: IR, col2: [.300, .310, .335] }; case 'ter': return { col: DK, col2: IR }; case 'cov': return { col: IR, col2: RUST }; case 'les': return { col: IR, col2: [.440, .400, .350] }; case 'scap': return { col: DK, col2: RUST }; case 'und': return { col: [.44, .42, .40], col2: CRM }; case 'tail': return { col: IR, col2: DK }; case 'crest': return { col: DK, col2: IR2 }; } return null; },
    coat(v) {
      const n = v.fbm(34, 3), up = sst(-.4, .5, v.ny), hd = v.w('head') + v.w('crown') + v.w('cheek') + v.w('lore') + v.w('browk'); v.base(CRM).mix(IR, up).mix(DK, (n - .4) * .6 * up); v.fur = .012; v.lean = .88; v.tip = .35; v.rough = .55;
      if (hd < .4) { const c = fr(v.y * 40 + abs(fr(v.x * 14 + (Math.floor(v.y * 40) & 1) * .5) - .5) * 1.5); v.mark(RUST, sst(.62, .86, c) * sst(.35, -.1, v.ny) * sst(-.06, .06, v.z) * .85); }
      if (hd > .3) { v.base(IR).mix(DK, sst(.2, .9, v.ny) * .7); v.fur = .007; v.mix(CRM, sst(.470, .452, v.y) * .8); v.mix(DK, max(v.near('eye', .014, .034), v.w('lore') * .5)); if (v.near('eye', .011, .016) > .5) { v.base([.55, .42, .10]); v.fur = 0; v.mode = 'skin'; } }
      if (v.w('leg') > .75) { v.base([.44, .34, .17]).mix([.26, .20, .10], v.n(60, 2) * .5); v.pat = 0; v.fur = 0; v.mode = 'pebble'; v.rough = .5; } if (v.w('arm') > .4) v.fur = .007;
    }
  }
};
KIT.register('scHawk', KIT.bigBird(HK));

// ================= 兩種人的姿態（數字的排法照 99-rz-mz-a1-pose） =================
const N = 32, OF = { h: [0, 3], m: [3, 3], w: [6, 3], c: [9, 3], hd: [12, 3], R: [15, 3], D: [18, 3], L: [21, 3], E: [24, 3], f: [27, 4] }, mk = (base, k) => { const v = base ? Float32Array.from(base) : new Float32Array(N + 1); for (const n in k) if (OF[n]) for (let i = 0; i < OF[n][1]; i++) v[OF[n][0] + i] = k[n][i]; if (k.g != null) v[31] = k.g; if (k.u != null) v[32] = k.u; return v; };
{ // 吹笛：右手在下、左手在上，笛口對著嘴；出手的時候拿骨笛當短棍
  const i = mk(null, { R: [-.085, 1.235, .305], D: [.12, .80, -.58], L: [.05, 1.35, .25], E: [0, 1, 0], g: .13, c: [.05, .10, .02], hd: [.10, -.06, .03], f: [.03, .08, -.03, -.07] }), a = mk(i, { c: [.10, -.12, 0], w: [.05, -.05, 0], hd: [.02, .12, 0], m: [0, -.04, 0], f: [.06, .14, -.06, -.16] }), k = o => o.map(e => mk(a, e));
  const S = { i, a, r: mk(a, { R: [-.30, 1.02, .04], D: [-.05, -.2, -1], g: 0, L: [.22, 1.08, .16], c: [.26, 0, 0], w: [.08, 0, 0], hd: [-.2, 0, 0] }), k: {
    cast: k([{ c: [-.14, .18, .04], w: [-.06, .08, 0], hd: [-.10, -.1, .05], m: [0, .015, -.03] }, { c: [.05, 0, 0] }, { c: [.26, -.10, 0], w: [.12, 0, 0], hd: [.12, .08, 0], m: [0, -.09, .06], R: [-.085, 1.24, .33], L: [.05, 1.36, .28] }]),
    summon: k([{ R: [-.30, 1.70, .10], D: [-.2, .95, .2], g: 0, L: [.34, 1.20, .26], c: [-.16, .10, 0], w: [-.08, 0, 0], hd: [-.14, 0, 0], m: [0, .02, 0] }, { R: [-.26, 1.66, .34], g: 0, L: [.40, 1.30, .30] }, { R: [-.20, 1.42, .60], D: [0, .1, 1], g: 0, L: [.44, 1.42, .16], c: [.24, -.10, 0], w: [.10, 0, 0], hd: [-.16, .1, 0], m: [0, -.10, .10], f: [.02, .30, -.02, -.20] }]),
    sweep: k([{ R: [-.34, 1.46, -.10], D: [-.5, .6, -.6], g: 0, L: [.16, 1.16, .32], c: [.02, -.55, .04], w: [0, -.28, 0], hd: [0, .7, 0], m: [0, -.05, -.06] }, { R: [-.10, 1.34, .50], D: [-.1, .3, .95], g: 0 }, { R: [.10, 1.06, .42], D: [.86, -.30, .40], g: 0, L: [.32, 1.10, -.12], c: [.24, .60, 0], w: [.10, .28, 0], hd: [-.10, -.66, 0], m: [.03, -.12, .12], f: [.04, .30, -.03, -.20] }])
  } }; as(S.k, { slam: S.k.sweep, bite: S.k.sweep, dash: S.k.sweep, leap: S.k.sweep, roar: S.k.summon, breath: S.k.cast, rain: S.k.summon, whirl: S.k.sweep }); S.any = S.k.sweep; S.o = {}; F.styles.scFlute = S; }
{ // 擂鼓：兩支骨槌輪流舉起來（e.mime 給 beatL、beatR）
  const T = F.styles.twin, k = o => o.map(e => mk(T.a, e)), up = { c: [-.12, 0, 0], w: [-.06, 0, 0], hd: [.02, 0, 0], m: [0, .01, -.02], f: [.10, .12, -.10, -.12] };
  const b = s => { const hi = s < 0 ? { R: [-.34, 1.84, .05], D: [0, .75, -.65], L: [.24, 1.22, .42], E: [0, .1, 1] } : { L: [.34, 1.84, .05], E: [0, .75, -.65], R: [-.24, 1.22, .42], D: [0, .1, 1] }, lo = s < 0 ? { R: [-.16, 1.40, .52], D: [0, .15, 1], L: [.32, 1.52, .20], E: [0, .9, .3], c: [.10, .24, 0] } : { L: [.16, 1.40, .52], E: [0, .15, 1], R: [-.32, 1.52, .20], D: [0, .9, .3], c: [.10, -.24, 0] }; return k([as({}, up, hi), as({}, up, { R: [-.26, 1.60, .40], L: [.26, 1.60, .40], D: [0, .7, .7], E: [0, .7, .7] }), as({}, up, lo)]); };
  F.styles.scDrum = as({}, T, { k: as({}, T.k, { beatR: b(-1), beatL: b(1) }) }); }

// ================= 兩個人的身子 =================
const H = F.kit, M = H.M, C = H.C, BONE = { mode: 'bone', col: [.50, .43, .30], col2: [.82, .77, .64], rough: .45 };
const FUR = [.20, .145, .095], FUR2 = [.46, .35, .235];
F.bodies.scPiper = { P: { sex: 'm', face: 'm3', skin: 'pale', sh: .96, wd: .92, long: 1, skirt: .84, seed: 151, tip: [.40], eye: { em: .9, open: .74, iris: [.95, .10, .05] } }, style: 'scFlute', scale: 1.04, tris: [3400, 1000, 140], make: function* (b, P) {
  H.bones(b, P, { hair: 1, cape: 1, sash: 1 }); yield* H.legs(b, P, { c: C.black2, wrap: C.black }); H.hands(b, P, { glove: 1 }); yield* H.head(b, P); yield* H.hair(b, P, { k: [0, .7, -.7], fall: .46, gather: .5, wide: 1.5, lock: 1.8 });
  yield* H.hood(b, P, { c: C.black, c2: C.black2, trim: C.blood, deep: .052, cape: .24, peak: .09 }); yield* H.robe(b, P, { c: C.black, c2: C.black2, trim: C.blood, inner: C.black2, edge: C.blood }); yield* H.sleeve(b, P, 'tight', { c: C.black, c2: C.black2, brace: 'leather', k: 1.0 }); yield* H.skirt(b, P, { c: C.black, c2: C.black2, trim: C.blood, len: .84, tear: .22 }); yield* H.belt(b, P, { c: C.red2, rope: 1, sash: 1, trim: C.red2, buckle: 0 });
  // 斗篷：從肩披到腳跟，下襬撕成一條一條
  { const f = (u, v, o) => { const a = (u - .5) * 2, w = lerp(.205, .43, sst(0, 1, v)) * P.shk, z = -.105 - .10 * sst(0, .35, v) - .085 * v + .11 * a * a * (1 - .55 * v), fold = .020 * sin(a * 12 + v * 2.2) * sst(.1, 1, v), y = 1.485 - (1.40 + .09 * sin(a * 17 + 2) * sst(.8, 1, v)) * v - .04 * a * a * (1 - v); return [a * w, y, z - fold - (o || 0)]; }, bw = (u, v) => { const d = v * 3; return d < .4 ? ['chest', 'cp0', sst(0, .4, d)] : d < 1.5 ? ['cp0', 'cp1', sst(.7, 1.5, d)] : ['cp1', 'cp2', sst(1.6, 2.6, d)]; };
    b.surf(18, 18, (u, v) => f(u, v), M.cloth(C.black, [.030, .012, .014], { trans: .10, lod: 2, bw, uv: (u, v) => [u * .9, v * 1.3], t: (u, v) => .25 + .7 * sst(.86, 1, v) })); yield; b.surf(18, 14, (u, v) => f(u, v, -.010), M.cloth([.20, .025, .022], C.black, { flip: true, trans: .10, lod: 1, bw, uv: (u, v) => [u * .9, v * 1.3], t: (u, v) => .4 + .5 * v })); yield; }
  // 肩上一副獸頭骨、頸上一串獸牙、腰間三個小骨鈴
  b.sfx = 'L'; { const o = [P.J.arm[0] + .015, P.J.arm[1] + .085, .02]; b.ball('arm', o, [.066, .052, .072], as({ seg: 9 }, BONE)); b.spike('arm', [o[0] + .010, o[1] - .010, o[2] + .040], [o[0] + .035, o[1] - .045, o[2] + .165], .040, as({ pow: .45, flat: [[0, 1, 0], .75] }, BONE)); for (const q of [-1, 1]) { b.ball('arm', [o[0] + q * .032 + .012, o[1] + .010, o[2] + .052], [.016, .014, .012], { mode: 'skin', col: [.03, .02, .02], rough: .9, lod: 1 }); b.spike('arm', [o[0] + q * .040, o[1] + .030, o[2] - .02], [o[0] + q * .115, o[1] + .150, o[2] - .10], .016, as({ bend: [q * .03, .02, -.05], ridge: 6, pow: .7, seg: 9 }, BONE)); } } b.sfx = ''; yield;
  { const S2 = H.torso(P); for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 2.3, p = S2(a, 1.405 - .10 * cos(a * .72), .020), l = .036 + .022 * hash(i); b.spike('chest', p, [p[0] * 1.05, p[1] - l, p[2] + .012], .0085, as({ bend: [0, 0, .010], lod: 1, seg: 4 }, BONE)); } b.pole('chest', KIT.arm.arc(16, t => { const a = (t - .5) * 2.4; return S2(a, 1.412 - .10 * cos(a * .72), .016); }), [.0045, .0045], { mode: 'rope', col: [.25, .06, .05], sides: 5, seg: 16, lod: 1 }); yield;
    for (const x of [-.10, -.06, -.13]) b.lathe('ss0', [x, .93 - abs(x) * .3, .145], [[.004, .03], [.014, .024], [.020, .004], [.024, -.018], [.018, -.020]], as({ sides: 9, lod: 1 }, BONE)); yield; }
  // 骨笛：一根腿骨，兩頭粗，六個孔，尾端纏著紅線
  { const g = [-P.G[0], P.G[1], P.G[2]], z = t => [g[0], g[1] + .010 * sin(t * PI), g[2] - .10 + t * .46]; b.pole('wp', [z(0), z(.06), z(.2), z(.5), z(.8), z(.95), z(1)], [.026, .024, .0155, .0145, .0155, .0215, .019], as({ sides: 10, seg: 16, lod: 2, trans: 0 }, BONE)); for (let i = 0; i < 6; i++) { const p = z(.36 + i * .085); b.ball('wp', [p[0], p[1] + .0140, p[2]], [.0045, .0024, .0045], { mode: 'skin', col: [.03, .02, .015], lod: 0, seg: 5 }); } b.pole('wp', [z(.10), z(.17)], [.0185, .0175], { mode: 'rope', col: [.52, .06, .05], sides: 8, seg: 5, lod: 1, trans: 0 }); for (const q of [-1, 1]) b.strip('wp', [z(.12), [g[0] + q * .02, g[1] - .06, g[2] - .06], [g[0] + q * .03, g[1] - .15, g[2] - .07]], [.008, .009, .003], [1, 0, .3], { mode: 'cloth', col: [.55, .06, .05], seg: 4, lod: 1 }); yield; }
} };
F.bodies.scDrummer = { P: { sex: 'm', face: 'm2', skin: 'tan', sh: 1.20, wd: 1.16, skirt: .46, seed: 152, dual: 1, heavy: .6, neckK: 1.2, tip: [.50], eye: { open: .82 } }, style: 'scDrum', scale: 1.03, tris: [2600, 800, 120], make: function* (b, P) {
  H.bones(b, P, { hair: 1, sash: 1 }); yield* H.legs(b, P, { c: C.leather2, wrap: C.linen2 }); H.hands(b, P, {}); yield* H.head(b, P); yield* H.hair(b, P, { k: [0, .95, -.30], bun: .034, tie: C.red2, lock: 1.6, side: 1.0 }); yield* H.mask(b, P, 'band', { c: C.red2 });
  yield* H.robe(b, P, { c: FUR, c2: C.leather2, trim: C.black2, inner: C.linen2, tw: .05 }); yield* H.sleeve(b, P, 'none', { k: 1.16 }); yield* H.skirt(b, P, { c: C.leather2, c2: C.black2, trim: C.red2, len: .46, tear: .3 }); yield* H.belt(b, P, { c: C.leather2, rope: 1, sash: 1, trim: C.red2, buckle: 0 });
  // 獸皮肩披：毛一撮一撮；左肩掛三根骨片
  { const S2 = H.torso(P); for (let i = 0; i < 120; i++) { const q = fr(i * .618), r = fr(i * .7548), a = (i & 1 ? 1 : -1) * lerp(.10, PI, q), y = 1.36 + .12 * r, p = S2(a, y, .020), o = S2(a, y, .070 + .03 * fr(i * .31)); b.spike('chest', p, [o[0], o[1] - .035 - .03 * r, o[2]], .015, { mode: 'hair', col: i % 4 ? FUR : FUR2, col2: FUR2, rough: .85, seg: 3, sides: 4, lod: i % 3 ? 0 : 1 }); } yield; }
  b.mirror(s => { b.ball('arm', [P.J.arm[0] + .010, P.J.arm[1] + .028, P.J.arm[2]], [.092, .066, .088], M.cloth(FUR, FUR2, { seg: 8, rough: .95, trans: 0 })); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = (i + .5) / 26, J = P.J.arm, d = [sin(a) * Math.sqrt(q), 1 - q * .9, cos(a) * Math.sqrt(q)], p = [J[0] + .010 + d[0] * .088, J[1] + .028 + d[1] * .064, J[2] + d[2] * .084]; b.spike('arm', p, [p[0] + d[0] * .05 + .012, p[1] + d[1] * .02 - .035, p[2] + d[2] * .05], .014, { mode: 'hair', col: i % 4 ? FUR : FUR2, col2: FUR2, rough: .85, seg: 3, sides: 4, lod: i % 2 ? 0 : 1 }); } b.pole('fore', [[P.J.fore[0], P.J.fore[1] - .05, P.J.fore[2]], [P.J.fore[0], P.J.fore[1] - .15, P.J.fore[2]]], [.056, .046], { mode: 'rope', col: [.42, .06, .05], sides: 9, seg: 6, lod: 1, trans: 0 }); }); yield;
  // 臉上兩道紅
  // 骨槌：一截腿骨，槌頭包著紅皮
  for (const [n, s] of [['wp', -1], ['wq', 1]]) { const g = [s * P.G[0], P.G[1], P.G[2]]; b.pole(n, [[g[0], g[1], g[2] - .10], [g[0], g[1], g[2] + .10], [g[0], g[1] + .004, g[2] + .36]], [.018, .0135, .016], as({ sides: 8, seg: 8, lod: 2, trans: 0 }, BONE)); b.ball(n, [g[0], g[1] + .004, g[2] + .40], [.058, .058, .068], M.cloth([.44, .055, .045], [.20, .03, .025], { seg: 9, trans: 0, lod: 2 })); b.pole(n, [[g[0], g[1] + .004, g[2] + .335], [g[0], g[1] + .004, g[2] + .352]], [.030, .030], { mode: 'rope', col: [.55, .46, .30], sides: 9, seg: 2, lod: 1, trans: 0 }); yield; }
} };
for (const n of ['scPiper', 'scDrummer']) { F.register(n); KIT.defs[n].glow = [1, .10, .05, n === 'scPiper' ? 1 : 0]; KIT.defs[n].onCall = true; }

// ================= 退走：翻倒 → 爬起來 → 跑（3e 在真的倒下以後推 e.scGo，並且移動牠） =================
// 骨架、步子都用原來的；這裡只把「倒下」那條曲線改成倒下去又起來，跑的時候一切照活的走
SC.goT = { lie: .42, up: .95, run: 1.45 };
for (const n of ['scWolf', 'scBoar', 'scApe', 'scApeKing', 'scPiper', 'scDrummer', 'scKing']) { const D = KIT.defs[n]; if (!D) continue; const base = D.pose, man = n === 'scPiper' || n === 'scDrummer', big = n === 'scApeKing' ? 1.6 : 1; D.pose = function (r, A, e) {
  if (e.scGo == null) return base(r, A, e); const t = e.scGo / big, d = A.die, a = SC.goT, k = sst(0, a.lie, t) * (1 - sst(a.up - .30, a.run, t)); A.die = k > .004 ? (man ? .30 : .34) * k : 0; const al = e.alive; A.fl = 0; A.pull = A.hit = 0; r.lying = false; base(r, A, e); A.die = d; e.alive = al; }; }
// 鷂不落地：歪一下，掉頭飛走
{ const D = KIT.defs.scHawk, base = D.pose; D.pose = function (r, A, e) { const m = e.mime; if (m && !(A.die > 0)) { A.ak = m.ak || ''; A.pull = m.pull || 0; A.hit = m.hit || 0; A.wp = m.wp || 0; } if (e.scGo == null) return base(r, A, e); const d = A.die; A.die = 0; A.pull = A.hit = 0; A.fl = 1 - sst(.2, .8, e.scGo); base(r, A, e); A.die = d; }; }
