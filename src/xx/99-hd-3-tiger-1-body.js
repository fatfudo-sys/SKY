// 99-hd-3-tiger-1-body.js — 山君尋子：霜脊山君（借 72 的虎身，另上一身毛色、舊疤、缺耳、厚頸毛）與小虎崽的身體、叫聲
//   兩副都走 XX.beasts：霜脊山君在 e.be 時用 2-kit 的平和姿勢（坐、臥、低頭蹭），當妖獸時用獵手的姿勢，同一個模型
// 靈獸的零件（99-rs-*）載入得比這裡晚，所以整檔等全部就緒才跑
window.XX.onReady(function hdTigerBody() {
const XX = window.XX, KIT = XX && XX.mobKit, BE = XX && XX.beasts, K = BE && BE.kit; if (!K || !KIT.defs || !KIT.defs.tiger) return;
const HT = XX.hdTiger = XX.hdTiger || {};
const { sst, clamp, stripe } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, hyp = Math.hypot;
const lerp = (a, b, t) => a + (b - a) * t, gs = (x, w) => Math.exp(-x * x / (w * w)), T0 = [0, 0, 0], TS = 1.42, TG = KIT.defs.tiger;
const st2 = stripe || ((q, w, s) => { const d = abs(q - Math.floor(q) - .5) * 2; return .5 + (w - (1 - d)) / (s || .5); });
const off = id => { const i = BE.kinds.indexOf(id); if (i >= 0) BE.kinds.splice(i, 1); };      // 不進靈獸冊
// 一道爪疤：從 a 到 b（y, z），回傳 0..1
const slash = (y, z, a, b, w) => { const dy = b[0] - a[0], dz = b[1] - a[1], l = dy * dy + dz * dz, t = clamp(((y - a[0]) * dy + (z - a[1]) * dz) / l, 0, 1), d = hyp(y - a[0] - dy * t, z - a[1] - dz * t); return sst(w * (1.25 - abs(t - .45) * 1.2), w * .35, d); };

// ===============================================================================================================
// 霜脊山君 — 灰褐的底、焦褐的紋，背脊一路霜白；右肩三道舊爪疤，左耳缺一角，頸毛又厚又亂
// ===============================================================================================================
{
  const COL = { base: [.625, .425, .245], deep: [.430, .285, .170], pale: [.720, .575, .400], white: [.820, .785, .725], black: [.115, .076, .056], wild: 1.15 };
  const body = b => {
    TG.body(b); b.xf(T0, TS, null, () => {
      b.with({ res: .017, k: .06, tag: 'neck' }, () => { b.ell('neck', [0, .79, .545], [.195, .190, .135], { rot: [-.35, 0, 0], tag: 'ruff' }); b.ell('chest', [0, .985, .30], [.070, .050, .17], { tag: 'mane' }); });
      b.mirror(() => { b.with({ res: .012, k: .035 }, () => { b.cap('head', [.108, .905, .775], [.136, .815, .730], .050, .026, { tag: 'cheek' }); b.cap('head', [.100, .960, .760], [.150, .905, .715], .036, .016, { tag: 'cheek' }); }); for (let i = 0; i < 4; i++) b.rod('head', [[.044, .992 + i * .004, .915], [.070 + i * .008, 1.020 + i * .006, .950], [.105 + i * .014, 1.034 + i * .012, .955]], [.0009, .0006, 0], { mode: 'hair', col: [.9, .88, .84], sides: 3, seg: 5, lod: 0, ao: false }); });
      b.ell('earL', [.150, 1.090, .790], [.026, .022, .040], { cut: true, k: .004, res: .007, rot: [0, 0, .5] });      // 左耳的缺口
    });
  };
  const coat = (v, V) => {
    TG.coat(v, Object.assign({}, COL, V)); v.local(T0, TS);
    const x = v.lx, y = v.ly, z = v.lz, s = v.side, hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('jaw') + v.w('muzzle') + v.w('lid') + v.w('ear') + v.w('earIn')), leg = v.w('leg'), n = v.fbm(17, 6), n1 = v.fbm(4, 9), tail = v.w('tail');
    if (v.w('nose') > .35 || v.mouth() > .3 || v.w('nostril') > .3) { if (v.w('nose') > .35) v.base([.36, .22, .20]); return; }
    // 霜：背脊一條，往兩脅散成一根一根的白尖
    const sp = .965 + (z > .45 ? (z - .45) * .25 : 0), up = y - sp, fr = sst(-.20, .02, up + (n - .5) * .16 + (n1 - .5) * .06) * (1 - leg) * (1 - hd), tl = tail > .3 ? sst(.2, .9, v.ny) * .7 : 0;
    v.mix([.760, .765, .760], max(fr * .50, tl * .50)); v.pat *= 1 - .38 * fr; v.tip = max(v.tip, fr * .66);
    v.mix([.70, .69, .67], (v.w('ruff') * .30 + v.w('mane') * .45) * (.4 + n)); v.fur += v.w('ruff') * .034 + v.w('mane') * .030 + fr * .010; v.lean = lerp(v.lean, .55, max(v.w('ruff'), v.w('mane')) * .7);
    v.mul(lerp(1, .82, sst(.60, .30, y) * (1 - hd) * n));      // 肚腹和腿上一路的泥塵
    if (hd > .3) { v.mix([.80, .80, .79], sst(1.0, 1.04, y) * n * .35 * hd); v.mix([.80, .79, .77], v.w('cheek') * sst(.10, .14, x) * .4); }
    // 後幾回添的新傷：左脅兩道、後腿一道，痂還沒掉
    if (V && V.wound && s > 0) { let k = 0; if (v.w('ribs') + v.w('trunk') + v.w('belly') + v.w('shoulder') > .2 && x > .09) for (let i = 0; i < 2; i++) k = max(k, slash(y, z, [.90 - i * .05, .10 - i * .11], [.70 - i * .03, -.06 - i * .11], .0125)); if (leg > .2 && z < -.2) k = max(k, slash(y, z, [.62, -.42], [.50, -.36], .010)); if (k > .02) { v.mix([.40, .075, .050], k * .9); v.pat *= 1 - k; v.fur *= 1 - k * .8; v.tip *= 1 - k; v.rough = lerp(v.rough || .7, .4, k); } }
    // 舊疤：右肩三道，右眼下一道，都不長毛
    if (s < 0) {
      let k = 0; if (v.w('shoulder') + v.w('ribs') + v.w('neck') > .2 && x > .10) for (let i = 0; i < 3; i++) k = max(k, slash(y, z, [.90 - i * .030, .46 - i * .085], [.615 - i * .010, .33 - i * .080], .0115)); if (hd > .4 && z > .86) k = max(k, slash(y, x, [.990, .078], [.905, .034], .0055) * .9);
      if (k > .02) { v.mix([.56, .41, .33], k * .85); v.pat *= 1 - k; v.fur *= 1 - k * .97; v.tip *= 1 - k; v.rough = lerp(v.rough || .7, .45, k); }
    }
  };
  // 跛：左前腳一著地，肩就往下一沉，頭跟著點一下；越後面的場次越明顯
  const limp = (r, e) => { const q = e.hdLimp || 0, u = r.st.run || 0; if (!q || u < .02) return; const w = max(0, sin(r.st.ph * PI * 2)), d = w * w * q * u; r.mov(r.B.body, 0, -.055 * d, 0); r.rot(r.B.body, .055 * d, 0, .06 * d); r.rot(r.B.neck, -.16 * d, 0, 0); r.rot(r.B.head, -.10 * d, 0, 0); };
  // 平和的姿勢
  const G = { gait: 'walk', walk: 1.5, trot: 3.6, stride: .98, lift: .62, bounce: .7, sway: 1.4, hd: [.10, .34, .30, .12], drop: .70, rump: .40, sitZ: .30, sitX: .10, sideR: .30, tails: ['tail#'], tailUp: -.05, look: .8, ear: { x: .5, z: .2, y: .15 }, lieF: .55, lieF1: .7, lieH: .25, curl: .7, curlTail: .8, sitTail: 1.05, lieTail: -.38, lieTail1: -.02, wagK: .7, chin: .6, jaw: .75 };
  BE.define('hd_frost_tiger', { name: '霜脊山君', el: '木', food: '', works: '', r: .62, h: 1.45, len: 2.6, walk: 1.5, run: 5, scale: { young: 1, grown: 1, spirit: 1 }, build: () => ({
    tris: [24000, 9000, 1400], near: 16, furMax: .13, body, coat, tipCol: [.92, .93, .94], tipAmt: .34, b: { wound: 1 }, variantOf: e => e.hdHurt ? 'b' : '', sheen: .75, strand: 1.25, wet: .25, aoR: .12, thinR: .03, resK: 1.5, keep: TG.keep,
    pose(r, A, e) { if (e.be) { r.rot(r.B.neck, .16, 0, 0); r.rot(r.B.head, -.10, 0, 0); K.quad(r, A, e, G); } else TG.pose(r, A, e); limp(r, e); }
  }),
  act: { nuzzle: { fn(b, g, t) { g.bow = .40; g.hd = 1.0; g.hy = .22 * sin(t * 1.3); g.hr = .30 * sin(t * 1.05); g.eye = .6; g.ear = .3; g.reach = .5 + .4 * sin(t * 1.3); g.tu = .25; } }, watch: { fn(b, g, t) { g.sit = 1; g.hy = .25 * sin(t * .5); g.ear = .4; } }, recline: { fn(b, g, t) { g.lie = 1; g.hy = .3 * sin(t * .4); g.ear = .2; g.tw = .15; } }, call: { fn(b, g, t) { const u = sst(0, .7, t) * sst(3.4, 2.6, t); g.hp = -.45 * u; g.jaw = .75 * u; g.ear = -.4 * u; } }, fall: { fn(b, g, t) { g.lie = 1; g.hp = .25; g.ear = -.5; g.hy = .1 * sin(t); g.puff = .5 + .5 * sin(t * 4); } } },
  idle: [['glance', 3, 3], ['sniff', 2, 3], ['yawn', .6, 1.8]], frame: { size: 3, y: .9 } });
  off('hd_frost_tiger');
}

// ===============================================================================================================
// 小虎崽 — 兩個月大：大頭圓耳，腳掌大得不相稱，肚皮圓滾，走兩步絆一步
// ===============================================================================================================
{
  const h = { p: [0, .372, .232], s: .108 }, J = K.joints({ f: [.066, .235, .115], h: [.068, .235, -.135], by: .252, hock: .85, neck: [.292, .140], neck1: [.318, .166], head: [.340, .188], jaw: [.330, .262], pf: .028 });
  const T = [[0, .285, -.200], [0, .290, -.265], [0, .315, -.330], [0, .365, -.375], [0, .425, -.385]], er = .168, cy = J.body[1];
  const mk = () => ({
    furMax: .042, tris: [18000, 6000, 1100], near: 8, resK: 1, relief: .20, tipCol: [.98, .90, .76], tipAmt: .36, sheen: .7, strand: .9, furFreq: 30, wet: .25, aoR: .05, thinR: .012, keep: (x, y, z) => (y > h.p[1] - h.s && z > .16 ? 2.2 : 0),
    body(b) {
      KIT.quadBones(b, J); K.chain(b, 'tl', 'hips', T, 4); b.mirror(() => K.head(b, h, () => b.bone('ear', 'head', [.60, .60, -.05], { flow: [.35, 1, 0] })));
      b.with({ res: .0145, k: .045 }, () => {
        b.ell(['hips', 'body'], [0, cy - .010, -.020], [.095, .098, .165], { tag: 'trunk' }); b.ell('body', [0, cy - .045, -.030], [.080, .072, .125], { tag: 'belly' }); b.ell('chest', [0, cy + .004, .085], [.092, .102, .092], { tag: 'trunk' }); b.ell('hips', [0, cy + .006, -.115], [.092, .092, .080], { tag: 'trunk' });
        b.cap(['neck', 'head'], J.neck, [0, h.p[1] - h.s * .25, h.p[2] - .03], .082, .078, { tag: 'neck' }); b.ell('chest', [0, cy + .030, .145], [.066, .072, .050], { tag: 'bib' }); b.mirror(() => b.ell('chest', [.052, cy + .022, .105], [.045, .080, .062], { tag: 'trunk', k: .05 }));
      });
      b.tube('tl', T, [.030, .027, .025, .024, .014], { res: .0115, k: .016, tag: 'tail', uv: [1, 1], seg: 10 });
      K.legs(b, J, { f: .0325, h: .0330, thigh: 1.95, paw: .0445, pawH: .96, hind: 1.1, beans: [.40, .24, .22] });
      K.face(b, h, { sk: [1.00, .92, .96], chk: [[.50, -.30, .20], [.50, .44, .46]], blush: [.80, -.40, .40], muz: [[[0, -.20, .74], [.36, .30, .38], .26], [[0, -.52, .80], [.24, .15, .24], .12, .07]], muz2: [[[.150, -.300, 1.030], [.185, .165, .170], .10]],
        eye: { c: [.405, .070, .700], r: er, dir: [.34, .06, .94], o: { iris: [.46, .60, .66], irisR: .84, sclera: [.30, .26, .23], lid: [.60, .42, .25], lash: [.07, .045, .035], ld: .16, k: .9, tilt: -.12, open: [1.02, .86] } },
        nose: [[0, -.130, 1.175], [.120, .078, .066], [.60, .33, .30]], phil: [-.215, -.360], mouth: [[0, -.370], [.075, -.425], [.170, -.420], [.270, -.340]], mz: .5, mw: .015, mc: [.17, .08, .07], mth: [0, -.46, 1.02, .15],
        side() {
          b.group(.10, () => b.with({ res: .065, tag: 'ear' }, () => { const f = [.10, .05, .98]; b.ell('ear', [.690, .800, -.07], [.310, .300, .120], { rot: [0, 0, -.35], k: .2 }); b.cap('ear', [.52, .50, -.02], [.64, .70, -.06], .28, .27, { flat: [f, .42], k: .2 }); b.ell('ear', [.680, .790, .045], [.205, .205, .075], { rot: [0, 0, -.35], cut: true, k: .06, tag: 'earIn' }); }));
          b.group(.08, () => { b.cap('head', [.70, -.26, .12], [.98, -.52, .02], .24, .10, { tag: 'cheek', k: .22, res: .08 }); });
          for (let i = 0; i < 5; i++) b.rod('head', [[.20, -.26 - (i % 3) * .06, 1.10 - (i > 2 ? .05 : 0)], [.70, -.22 - i * .07, 1.02], [1.22, -.30 - i * .11, .78]], [.0075, .005, 0], { mode: 'hair', col: [.93, .91, .86], sides: 3, seg: 5, lod: 0, ao: false });
          for (let i = 0; i < 2; i++) b.rod('head', [[.36, .36, .82], [.50, .66 + i * .06, .96], [.72 + i * .1, .86 + i * .06, .92]], [.006, .004, 0], { mode: 'hair', col: [.93, .91, .86], sides: 3, seg: 4, lod: 0, ao: false });
        } });
    },
    coat(v, V) {
      K.loc(v, h); const O = [.760, .490, .235], D = [.600, .360, .160], W = [.940, .905, .840], B = [.090, .062, .050], hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('muzzle')), leg = max(v.w('leg'), v.w('paw')), n = v.fbm(11, 3), n2 = v.fbm(26, 8), tl = v.w('tail'), ear = max(v.w('ear'), v.w('earIn')), ax = abs(v.x), up = sst(-.09, .07, v.y - cy + (n - .5) * .05);
      v.base(O).mix(D, sst(.6, 1, up) * .6 * (1 - hd)).mix(W, (1 - up) * .85 * (1 - leg) * (1 - tl)).mix(W, v.w('bib') * .9).mix(W, v.w('belly') * sst(.2, -.4, v.ny)); v.mix(W, sst(-.1, -.6, v.nx * v.side) * leg * .7); v.mix(W, v.w('paw') * .55);
      v.fur = .024 + .010 * (1 - up); v.fur = lerp(v.fur, .013, leg); if (v.w('paw') > .5) v.fur = .008; v.lean = .55; v.tip = .5;
      if (hd < .8 && tl < .4 && ear < .3) {
        const wp = (v.fbm(9, 1.7, 2) - .5) * 1.4 + (n2 - .5) * .5, q = v.z * 27 + (v.y - cy) * 3 + wp, id = sin(Math.floor(q) * 12.99 + v.side * 2.1) * .5 + .5; v.mark(B, st2(q, (.24 + (id - .5) * .14) * sst(.02, .40, up) * (1 - leg) * (.7 + .7 * v.n(20, 21)), .5));
        v.mark(B, st2(v.y * 32 + wp * .8, (v.z < 0 ? .30 : .20) * leg * (1 - sst(0, -.5, v.nx * v.side)) * sst(.05, .09, v.y), .55));
      }
      if (tl > .3) { const dn = sst(.2, -.8, v.ny); v.base(O).mix(W, dn * .7); const t = clamp(v.u / .29, 0, 1); v.mark(B, max(st2(t * 6 + .2, .30 + .15 * t, .5), sst(.86, .94, t))); v.fur = .014; v.lean = .6; }
      if (hd > .02) {
        const x = v.lx, y = v.ly, z = v.lz; v.mix(O, hd * .5); v.fur = lerp(v.fur, .013 + .018 * v.w('cheek') * sst(.6, 1, x), hd);
        v.mix(W, hd * max(sst(-.18, -.36, y + .12 * sst(.4, .9, x) + (n - .5) * .1), v.w('muzzle') * sst(.02, -.22, y) * .95, v.w('cheek') * sst(.60, .80, x) * .8)); v.mix(W, hd * gs(x - .36, .13) * gs(y - .37, .075) * .95); v.mix(W, hd * gs(x - .40, .13) * gs(y + .19, .06) * .8);
        // 額上的紋還沒長成「王」：三道淺橫、兩道斜，頰邊兩彎
        const br = (c, w, l, cv) => .5 + min((w - abs(y - c - x * cv)) / .05, (l - x) / .10); let p = max(br(.44, .035, .15, -.4), br(.60, .040, .30, -.2), br(.78, .045, .42, -.1), .5 + min((.022 - x) / .03, (y - .38) / .06, (.82 - y) / .06)); p = min(p, .5 + (z + .55) / .1);
        const da = hyp(x * .6, y + .05, z - 1.3), si = sst(.55, .70, x) * sst(.30, .10, y) * sst(-.72, -.55, y); p = max(p, st2(da * 2.9 + (n2 - .5) * .4 + .1, .34 * si, .5) * sst(.05, .3, si)); v.mark(B, p * hd);
        v.fur = lerp(v.fur, .0045, v.w('muzzle') * .85); K.eyes(v, h, er, B, .85); for (const u of [0]) void u;
      }
      if (ear > .05) { const inn = v.w('earIn'); v.mix(B, ear * (1 - inn) * sst(.30, -.1, v.nz) * .95); v.mix(W, ear * sst(.2, -.2, v.nz) * gs(hyp(v.lx - .74, v.ly - .84), .13)); v.mix(W, inn * .75); v.fur = lerp(v.fur, lerp(.008, .018, inn), ear); v.trans = .5 * v.thin; v.ao = max(v.ao, .6); }
      if (v.w('paw') > .5 && v.ny < -.6) { v.base([.34, .22, .20]); v.fur = 0; v.pat = 0; }
    },
    pose(r, A, e) {
      const s = r.st, c = e.be.c; K.quad(r, A, e, G); const w = sin(s.ph * PI * 2) * (s.run || 0); r.rot(r.B.body, 0, w * .05, w * .075); r.rot(r.B.hips, 0, -w * .09, -w * .06); void c;      // 屁股左右甩
    }
  });
  const G = { gait: 'walk', walk: .55, trot: 1.6, stride: .74, lift: 1.25, bounce: 1.5, sway: 1.6, hd: [.16, .55, .40, .10], drop: .125, rump: .090, sit: .80, sitZ: .22, sideR: .095, tails: ['tl#'], tailUp: .20, look: .95, ear: { x: .45, z: .25, y: .15, f: .5 }, lieF: .45, lieH: .22, curl: 1, curlTail: 1.1, sitTail: .75, lieTail: .85, wagK: 1.2, jaw: .35 };
  BE.define('hd_tiger_cub', { name: '小虎崽', el: '木', food: '小魚', works: '', r: .20, h: .50, len: .74, walk: .8, run: 2.6, scale: { young: 1, grown: 1, spirit: 1 }, build: mk,
    act: {
      shy: { fn(b, g, t) { g.lie = .8; g.sq = .5; g.ear = -.9; g.hp = .1; g.hy = .12 * sin(t * 1.1); g.tw = .1; g.neck = -.6; } },
      mew: { once: true, dur: 1.3, fn(b, g, t) { const u = sst(0, .2, t) * sst(1.2, .8, t); g.hp = -.35 * u; g.jaw = .9 * u; g.ear = .4; g.sit = b.rest === 'shy' ? 0 : .0; } },
      stumble: { once: true, dur: .9, fn(b, g, t) { const u = sst(0, .15, t) * sst(.9, .5, t); g.bow = u; g.lean = .22 * u; g.ear = -.3; g.eye = .7 * u; } },
      cling: { fn(b, g, t) { g.lie = .95; g.curl = 0; g.eye = .55 + .3 * sin(t * .7); g.ear = -.1; g.smile = .7; g.hy = .15 * sin(t * .8); g.tw = .2; } },
      rub: { fn(b, g, t) { g.hr = .35 * sin(t * 2.1); g.hp = -.30; g.lean = .16 * sin(t * 2.1); g.eye = .85; g.smile = 1; g.tu = .7; g.tw = .4; g.neck = .5; } }
    }, idle: [['glance', 2, 2.2], ['tilt', 2, 1.6], ['sniff', 2, 2.4], ['play', 1.4, 5], ['groom', 1, 3], ['rest', 2, 5], ['yawn', 1, 1.7], ['shake', .8, 1.2]], frame: { size: 1.2, y: .3 } });
  off('hd_tiger_cub');
}

// ===============================================================================================================
// 叫聲（都聽 S.sfx）：roar 吼、call 長長的喚子、chuff 噴鼻的低呼（虎與虎打招呼）、mew 小虎叫
// ===============================================================================================================
let NB = null, last = 0;
HT.voice = function (kind, gain, pan) {
  if (!S.sfx || !(gain > .01)) return; const tm = performance.now(); if (tm - last < 60) return; last = tm;
  try {
    AC = AC || new AudioContext(); if (AC.state === 'suspended') return; const t = AC.currentTime + .01, sr = AC.sampleRate, out = AC.createGain(); out.gain.value = min(1, gain); if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = clamp(pan || 0, -.8, .8); out.connect(p); p.connect(AC.destination); } else out.connect(AC.destination);
    if (!NB || NB.sampleRate !== sr) { NB = AC.createBuffer(1, sr * 2, sr); const d = NB.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .96 + (Math.random() * 2 - 1) * .22; d[i] = b; } }
    const env = (g, L) => { g.gain.setValueAtTime(.0001, t); for (const [a, v] of L) g.gain.linearRampToValueAtTime(max(.0001, v), t + a); };
    const noise = (f0, f1, q, L, d) => { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, L); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d + .1); return g; };
    const tone = (ty, F, L, d, lp, am) => { const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = ty; o.frequency.setValueAtTime(F[0][1], t); for (const [a, v] of F) o.frequency.linearRampToValueAtTime(v, t + a); f.type = 'lowpass'; f.frequency.value = lp; env(g, L); if (am) { const m = AC.createOscillator(), mg = AC.createGain(), mu = AC.createGain(); m.type = 'sawtooth'; m.frequency.value = am; mg.gain.value = .45; mu.gain.value = .55; m.connect(mg); mg.connect(mu.gain); o.connect(f); f.connect(mu); mu.connect(g); m.start(t); m.stop(t + d + .1); } else { o.connect(f); f.connect(g); } g.connect(out); o.start(t); o.stop(t + d + .1); };
    if (kind === 'roar') { tone('sawtooth', [[0, 72], [.25, 118], [.9, 96], [1.9, 48]], [[.12, .5], [.5, .62], [1.2, .4], [1.9, 0]], 1.9, 620, 27); tone('square', [[0, 58], [.3, 92], [1.8, 40]], [[.15, .22], [.9, .2], [1.8, 0]], 1.8, 380, 33); noise(420, 190, .8, [[.1, 1.1], [.5, 1.3], [1.2, .7], [2.0, 0]], 2.0); }
    else if (kind === 'growl') { tone('sawtooth', [[0, 62], [.5, 70], [1.1, 50]], [[.12, .28], [.7, .24], [1.1, 0]], 1.1, 340, 22); noise(230, 160, 1, [[.1, .5], [.8, .4], [1.1, 0]], 1.1); }
    else if (kind === 'call') { tone('sawtooth', [[0, 118], [.5, 168], [1.4, 150], [2.6, 92]], [[.3, .20], [1.2, .26], [2.0, .16], [2.6, 0]], 2.6, 520, 0); tone('triangle', [[0, 119], [.5, 170], [1.4, 151], [2.6, 93]], [[.3, .26], [1.4, .26], [2.6, 0]], 2.6, 900, 0); noise(360, 240, 1.2, [[.3, .30], [1.6, .28], [2.6, 0]], 2.6); }
    else if (kind === 'chuff') { const L = []; for (let i = 0; i < 6; i++) L.push([.02 + i * .11, .9 - i * .09], [.085 + i * .11, .03]); noise(300, 240, 1.1, L, .75); }
    else if (kind === 'mew') { const f = 560 + Math.random() * 120; tone('triangle', [[0, f], [.12, f * 1.42], [.34, f * 1.2], [.52, f * .8]], [[.05, .34], [.3, .26], [.52, 0]], .52, 2600, 0); tone('sawtooth', [[0, f * 1.01], [.12, f * 1.43], [.52, f * .8]], [[.05, .07], [.3, .06], [.52, 0]], .52, 1900, 38); }
  } catch (e) { /* 沒有聲音也照常 */ }
};
// 依遠近放聲
HT.voiceAt = (kind, x, z, k, far) => { const c = S.cam.pos, d = hyp(x - c[0], z - c[2]), F = far || 60; if (d > F) return; const yw = Math.atan2(x - c[0], z - c[2]) - (S.player.camYaw == null ? S.cam.yaw || 0 : S.player.camYaw); HT.voice(kind, (k || 1) * (1 - d / F) ** 1.3, sin(yw) * .5 * min(1, d / 8)); };
});
