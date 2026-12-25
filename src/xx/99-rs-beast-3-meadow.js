// 99-rs-beast-3-meadow.js — 雲絨兔、露背蛙、夯土豚、炭尾貍
const XX = window.XX, KIT = XX && XX.mobKit, BE = XX && XX.beasts, K = BE && BE.kit; if (!K) return;
const { sst, clamp, norm3, mix3, spl, stripe } = KIT.math, AN = KIT.anim, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot;
const lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), gs = (x, w) => Math.exp(-x * x / (w * w)), as = Object.assign;

// ===============================================================================================================
// 雲絨兔 — 一團會跳的雲。毛一朵一朵捲起來，耳尖、項圈、尾巴都是雲朵；額上長一枝三葉小芽（木）
// ===============================================================================================================
{
  const mk = y => {
    const h = y ? { p: [0, .268, .105], s: .130 } : { p: [0, .345, .150], s: .124 }, s = y ? .84 : 1, EL = y ? .60 : 1;
    const J = y ? { body: [0, .150, -.02], hips: [0, .146, -.075], chest: [0, .158, .045], neck: [0, .185, .070], neck1: [0, .205, .080], head: [0, .222, .088], jaw: [0, .205, .160], scap: [.044, .175, .050], hum: [.062, .118, .084], rad: [.066, .084, .062], mc: [.064, .040, .084], pawF: [.064, .020, .092], fem: [.064, .128, -.066], tib: [.100, .100, .002], mt: [.092, .044, -.090], pawH: [.092, .020, -.020] }
      : { body: [0, .200, -.02], hips: [0, .194, -.100], chest: [0, .208, .062], neck: [0, .242, .100], neck1: [0, .268, .116], head: [0, .292, .126], jaw: [0, .280, .215], scap: [.056, .228, .068], hum: [.078, .152, .112], rad: [.084, .106, .082], mc: [.080, .048, .110], pawF: [.080, .024, .120], fem: [.080, .168, -.088], tib: [.126, .128, .002], mt: [.116, .052, -.116], pawH: [.116, .024, -.024] };
    const ear = [[.34, .74, -.06], [.50, 1.30, -.12], [.66, 1.88, -.26], [.84, 2.34, -.56]].map(p => [p[0], .74 + (p[1] - .74) * EL, p[2]]), tp = y ? [0, .168, -.160] : [0, .222, -.226], ts = y ? .046 : .068;
    const er = y ? .315 : .290, ec = y ? [.555, -.12, .595] : [.575, -.08, .600], IR = { iris: [.13, .42, .36], irisR: .97, lid: [.90, .87, .83], lash: [.26, .15, .14], open: [1.05, 1.06], ld: .09, k: .9 };
    return {
      furMax: y ? .036 : .046, tris: [16000, 3900, 1000], resK: 1, relief: .12, tipCol: [.97, .99, .98], tipAmt: .5, sheen: .55, strand: 1.1, furFreq: 34, wet: .35, aoR: .05, thinR: .012, keep: (x, Y, z) => (Y > h.p[1] - h.s && z > .12 ? 2.2 : 0),
      body(b) {
        KIT.quadBones(b, J); b.bone('tl0', 'hips', tp, { flow: [0, .3, -1] }); b.bone('sp', 'head', [h.p[0], h.p[1] + h.s * .88, h.p[2] + h.s * .10], { flow: [0, 1, 0] });
        b.mirror(() => K.head(b, h, () => { b.bone('ear', 'head', ear[0], { flow: [.1, 1, -.1] }); b.bone('ear1', 'ear', ear[1], { flow: [.1, 1, -.1] }); b.bone('ear2', 'ear1', ear[2], { flow: [.3, 1, -.5] }); }));
        b.with({ res: .015, k: .040 }, () => {
          b.ell('chest', [0, J.chest[1] - .010, J.chest[2] - .010], [.112 * s, .108 * s, .108 * s], { tag: 'trunk' }); b.ell(['body', 'hips'], [0, J.body[1] - .006, -.050 * s], [.130 * s, .118 * s, .130 * s], { tag: 'trunk' }); b.ell('hips', [0, J.hips[1] - .012, J.hips[2] - .030 * s], [.120 * s, .110 * s, .096 * s], { tag: 'trunk' });
          b.cap(['neck', 'head'], J.neck, [0, h.p[1] - h.s * .3, h.p[2] - .01], .084 * s, .080 * s, { tag: 'neck' });
        });
        const R0 = .064 * s; b.group(.020, () => b.with({ res: .012, k: .012, tag: 'cloud' }, () => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = sin(a), q = cos(a); b.ell(q > -.2 ? 'chest' : 'neck', [x * .090 * s, J.neck[1] - .014 - q * .044 * s, J.neck[2] + .002 + q * .052 * s], [R0 * (.62 + .16 * (i & 1)), R0 * (.60 + .14 * (i & 1)), R0 * .64]); } }));
        b.mirror(() => b.with({ res: .012, k: .010, tag: 'cloud' }, () => { b.ell('fem', [.088 * s, J.fem[1] - .030 * s, J.fem[2] + .004], [.050 * s, .074 * s, .080 * s], { k: .02, w: 1.4 }); b.ell('fem', [.106 * s, J.fem[1] + .006, J.fem[2] + .040 * s], [.034 * s, .038 * s, .040 * s]); b.ell('fem', [.106 * s, J.fem[1] - .010, J.fem[2] - .044 * s], [.034 * s, .036 * s, .036 * s]); b.ell('body', [.052 * s, J.body[1] + .092 * s, -.034 * s], [.050 * s, .034 * s, .052 * s]); b.ell('hips', [.050 * s, J.hips[1] + .076 * s, J.hips[2] - .022 * s], [.050 * s, .036 * s, .046 * s]); }));
        b.group(.010, () => b.with({ res: .010, k: .010, tag: 'tail' }, () => { b.ell('tl0', tp, [ts, ts, ts * .95]); for (const [x, Y, z, q] of [[.62, .15, -.1, .62], [-.62, .15, -.1, .62], [0, .72, -.05, .66], [.34, .55, -.55, .5], [-.34, .55, -.55, .5], [0, -.1, -.72, .6]]) b.ell('tl0', [tp[0] + x * ts, tp[1] + Y * ts, tp[2] + z * ts], ts * q); }));
        K.legs(b, J, { f: .0225 * s, h: .0225 * s, thigh: 1.9, paw: .0315 * s, pawH: 1.12, hind: 1.6, beans: [.90, .62, .60] });
        K.head(b, h, () => {
          b.with({ res: .115, k: .34, tag: 'head' }, () => { b.ell('head', [0, .04, -.06], [1.10, .84, .95], { tag: 'skull' }); b.ell('head', [0, -.36, .62], [.40, .26, .30], { tag: 'muzzle', k: .30 }); });
          b.mirror(sd => {
            b.ell('head', [.52, -.38, .30], [.56, .42, .52], { tag: 'cheek', k: .30, res: .10 }); b.ell('head', [.125, -.40, .88], [.175, .130, .115], { tag: 'muzzle', k: .10, res: .055 });
            K.eye(b, sd, ec, er, y ? [.54, .02, .84] : [.60, .04, .80], IR);
            b.group(.12, () => b.with({ res: .062, tag: 'ear' }, () => {
              const f = [.36, 0, .93]; b.cap(['ear', 'ear1'], [.34, .60, -.04], ear[1], .19, .285, { flat: [f, .40], k: .20 }); b.cap(['ear1', 'ear2'], ear[1], ear[2], .285, .265, { flat: [f, .36], k: .20 }); b.cap('ear2', ear[2], ear[3], .265, .15, { flat: [[.36, .4, .84], .44], k: .18 });
              const g0 = p => [p[0] + .070, p[1], p[2] + .165]; b.cap(['ear', 'ear1'], g0([.38, .94, -.07]), g0(ear[1]), .070, .185, { flat: [f, .46], cut: true, k: .06, tag: 'earIn' }); b.cap(['ear1', 'ear2'], g0(ear[1]), g0([ear[2][0], ear[2][1] - .06, ear[2][2]]), .185, .130, { flat: [f, .46], cut: true, k: .06, tag: 'earIn' });
            })); b.point('ei', [ear[1][0], ear[1][1] - .28 * EL, ear[1][2] + .1]); b.point('ei', [ear[1][0] + .04, ear[1][1], ear[1][2] + .1]); b.point('ei', [(ear[1][0] + ear[2][0]) / 2 + .02, (ear[1][1] + ear[2][1]) / 2, ear[2][2] + .16]);
            b.group(.06, () => b.with({ res: .080, k: .08, tag: 'earTip' }, () => { const q = ear[3], e = y ? .74 : 1; for (const [x, Y, z, w] of [[0, 0, 0, .22], [.16, -.09, .04, .16], [-.15, -.10, .02, .16], [.04, .15, -.06, .15], [.11, .04, -.15, .14]]) b.ell('ear2', [q[0] + x * e, q[1] + Y * e, q[2] + z * e], w * e); }));
            b.point('cheek', [.74, -.40, .62]); for (let i = 0; i < 3; i++) b.rod('head', [[.26, -.38 - i * .06, .86 - i * .02], [.72, -.32 - i * .12, .90 - i * .05], [1.10, -.36 - i * .18, .74 - i * .06]], [.0060, .0045, 0], { mode: 'hair', col: [.90, .92, .90], sides: 3, seg: 5, lod: 0, ao: false });
          });
          b.ell('jaw', [0, -.52, .70], [.18, .09, .18], { tag: 'muzzle', k: .10, res: .06 }); b.point('top', [0, 1.0, .05]); b.point('pat', [0, .90, .30]);
          K.noseBall(b, [0, -.255, .955], [.092, .062, .055], [.90, .50, .52]);
        });
        const hit = b.toSkin(), mc = [.40, .24, .23]; K.line(b, h, hit, [[0, -.31], [0, -.40]], .016, mc, { even: 1 }); for (const x of [1, -1]) K.line(b, h, hit, [[0, -.395], [.075 * x, -.455], [.165 * x, -.425], [.215 * x, -.365]], .017, mc);
        const T = [h.p[0], h.p[1] + h.s * .86, h.p[2] + h.s * .14], q = y ? .8 : 1.1, C1 = [.42, .70, .30], C2 = [.66, .86, .46]; b.rod('sp', [T, [T[0] + .004, T[1] + .030 * q, T[2] + .004], [T[0] - .002, T[1] + .054 * q, T[2] + .008]], [.0046, .0036, .0026], { mode: 'leaf', col: [.40, .62, .30], col2: [.52, .74, .38], sides: 5, seg: 4, lod: 1 });
        const t1 = [T[0] - .002, T[1] + .054 * q, T[2] + .008]; for (const sd of [1, -1]) K.leaf(b, 'sp', t1, [t1[0] + sd * .026 * q, t1[1] + .022 * q, t1[2] + .004], [t1[0] + sd * .062 * q, t1[1] + .012 * q, t1[2] + .012], .020 * q, [0, .25, 1], { col: C1, col2: C2, trans: .7 }); K.leaf(b, 'sp', t1, [t1[0], t1[1] + .016 * q, t1[2] + .004], [t1[0], t1[1] + .034 * q, t1[2] - .002], .007 * q, [1, 0, 0], { col: C2, col2: [.80, .93, .60] });
      },
      coat(v, V) {
        const W = V.base || [.885, .890, .870], S1 = V.shade || [.700, .830, .810], S2 = V.deep || [.450, .690, .680], pink = V.pink || [.905, .690, .670], hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('muzzle')), leg = max(v.w('leg'), v.w('paw')), cl = max(v.w('cloud'), v.w('tail'), v.w('earTip')), n = v.fbm(9, 3); K.loc(v, h);
        v.base(W).mix(S1, sst(.15, -.85, v.ny + (n - .5) * .3) * .70).mix(S1, sst(.90, .50, v.ao) * .75 * (1 - hd)).mix(S2, sst(.62, .25, v.ao) * .55 * (1 - hd));      // 雲朵之間是青色的影
        v.fur = .028 + .006 * n; v.lean = .34; v.tip = .5; v.fur = lerp(v.fur, .036, cl); if (leg > .3) { v.fur = lerp(v.fur, .009, leg); v.lean = .7; } if (v.w('paw') > .5) v.fur = .0055;
        if (V.curl) { const m = max(v.w('tail') * sst(.4, -.9, v.nz * -1 + v.ny * .4 - .2) * 0 + v.w('tail') * .75, v.w('paw') * .9 + v.w('leg') * sst(.09 * s, .04 * s, v.y) * .5, .55 * sst(.80, .45, v.ao) * v.w('cloud')) * (.75 + .25 * n); v.mix(V.curl, m); v.em = (V.em || 0) * m * .6; }
        const te = v.w('earTip'); if (te > .1) { v.mix(S1, te * sst(.4, -.6, v.ny) * .6); if (V.em) { v.mix(V.curl, te * .85); v.em = max(v.em, te * V.em * .7); } }
        if (hd > .02) { v.pat *= 1 - hd; v.fur = lerp(v.fur, .020 + .014 * v.w('cheek') + .008 * sst(.3, .8, v.ly), hd); v.fur = lerp(v.fur, .0040, v.w('muzzle') * .85); v.mix(W, v.w('muzzle') * .8); v.lean = .55; K.blush(v, 'cheek', .062, [.95, .70, .66], .42); K.eyes(v, h, er, [.62, .50, .48], .45); }
        const ear = v.w('ear'); if (ear > .05) { const inn = sst(.27 * h.s, .12 * h.s, v.dist('ei')) * sst(.35, .75, v.nz); v.mix(pink, inn * .85); v.fur = lerp(v.fur, lerp(.0095, .0022, inn), min(1, ear)); v.trans = .7 * v.thin; v.lean = .75; v.ao = max(v.ao, .6); v.comb(0, 1, -.1, .7); }
      },
      hardPaint(o, V) { return V.leaf && o.mode === 'leaf' ? { col: V.leaf, col2: V.leaf2 || V.leaf, em: V.leafEm || 0 } : null; },
      young: {}, a: { curl: [.90, .66, .34], shade: [.78, .82, .74], deep: [.66, .68, .52], em: .12, leaf: [.86, .62, .22], leaf2: [.98, .84, .44], leafEm: .25 }, b: { lid: [.82, .88, .92], base: [.80, .87, .90], shade: [.56, .74, .90], deep: [.40, .56, .86], curl: [.40, .86, .92], em: .30, leaf: [.30, .80, .78], leaf2: [.62, .98, .90], leafEm: .35, eye: { iris: [.16, .60, .72], glow: .25 } },
      pose(r, A, e) { K.quad(r, A, e, y ? GY : G); const c = e.be.c, B = r.B, s = r.st, n = sin(A.t * 24) * (1 - s.run) * (1 - c.eye); r.mov(B.head, 0, .0007 * n, 0); r.rot(B.sp, r.spring(-(s.up || 0) * 6 - c.hop * 1.2 + .06 * sin(A.t * 1.6), 3, .2), 0, r.spring(-(s.turn || 0) * .2 + .08 * sin(A.t * 1.1), 3, .2)); }
    };
  };
  const G = { gait: 'hop', walk: .7, trot: 2.4, stride: .30, lift: .62, hd: [.16, .62, .25, .28], drop: .088, rump: .118, sit: .52, sitZ: .10, sitX: .06, sideR: .095, tails: ['tl#'], tailUp: .1, look: .9, droop: .10, ear: { x: 1.15, z: .30, y: .1, z2: .10 }, lieF: .15, lieH: .10, breath: 1.3, curl: .55, curlTail: 0, sink: .036 }, GY = as({}, G, { stride: .22, drop: .066, rump: .090, sideR: .080, sink: .028 });
  BE.define('beast_cloud_hare', { name: '雲絨兔', el: '木', food: '翠玉時蔬', works: '拔草', r: .17, h: .52, len: .46, walk: .8, run: 2.6, scale: { young: .72, grown: 1.12, spirit: 1.18 }, build: mk,
    act: { sleep: { fn(b, g, t) { BE.acts.sleep.fn(b, g, t); g.curl *= .3; g.ear = -.85 * g.eye; g.hp = .10 * g.eye; } }, work: { fn(b, g, t) { const u = b.beat(2.4, .62); g.hd = u < .55 ? 1 : 1 - sst(.55, .68, u); g.jaw = u < .55 ? .3 * max(0, sin(t * 16)) : 0; g.hy = .12 * sin(t * 9) * (u < .55 ? 1 : 0); g.rear = u > .56 && u < .9 ? .55 * sst(.56, .66, u) * sst(.9, .8, u) : 0; g.sq = u > .45 && u < .55 ? 1 : 0; g.ear = u > .6 ? .8 : -.3; } } },
    idle: [['glance', 2, 2.6], ['tilt', 2, 1.6], ['sniff', 2.4, 3], ['groom', 2.4, 3.8], ['loaf', 1.6, 7], ['shake', .8, 1.1], ['binky', 1.6, 1.3], ['yawn', .6, 1.7]], frame: { size: 1.75, y: .66 } });
  BE.acts.binky = { fn(b, g, t) { g.hop = K.J(t, 1.3, .55) * .9; g.lean = .32 * sin(t * 9) * (t < .7 ? 1 : 0); g.hy = .5 * sin(t * 9 + 1) * (t < .7 ? 1 : 0); g.ear = .6; g.sq = t > .72 && t < .85 ? 1 : 0; } };
}

// ===============================================================================================================
// 露背蛙 — 一片荷葉蓋在背上的玉色小蛙，葉緣與葉心凝著露珠；肚皮像薄瓷（水）
// ===============================================================================================================
{
  const mk = y => {
    const s = y ? .80 : 1, h = { p: [0, .190 * s, .070 * s], s: .165 * s * (y ? 1.06 : 1) }, P = p => p.map(x => x * s);
    const J = { body: P([0, .130, -.03]), hips: P([0, .100, -.100]), chest: P([0, .140, .050]), neck: P([0, .165, .050]), neck1: P([0, .172, .060]), head: P([0, .180, .065]), jaw: P([0, .150, .12]), scap: P([.060, .150, .060]), hum: P([.105, .100, .095]), rad: P([.128, .066, .080]), mc: P([.122, .030, .105]), pawF: P([.120, .012, .118]), fem: P([.085, .095, -.075]), tib: P([.165, .110, .040]), mt: P([.150, .034, -.085]), pawH: P([.155, .012, -.015]) };
    const PC = P([0, .250, -.105]), PR = .190 * s, tilt = -.50, sN = sin(tilt), cN = cos(tilt);
    return {
      furMax: .01, noFur: true, mode: 'skin', tris: [13000, 3600, 950], resK: y ? 0.73 : 1, relief: .25, aoR: .06, thinR: .012, keep: (x, Y, z) => (Y > .15 * s && z > .10 ? 2 : 0),
      body(b) {
        KIT.quadBones(b, J); b.bone('pd', 'body', PC, { flow: [0, .5, -1] }); b.bone('gul', 'head', [0, h.p[1] - h.s * .5, h.p[2] + h.s * .5]);
        b.with({ res: .015, k: .05 }, () => { b.ell(['body', 'chest'], P([0, .128, .000]), P([.140, .112, .150]), { tag: 'trunk' }); b.ell('hips', P([0, .098, -.095]), P([.118, .088, .085]), { tag: 'trunk' }); b.ell('gul', [0, h.p[1] - h.s * .52, h.p[2] + h.s * .40], P([.105, .066, .080]), { tag: 'gul' }); });
        b.mirror(() => {
          b.with({ res: .011, k: .018, tag: 'leg' }, () => { b.cap(['hum', 'rad'], J.hum, J.rad, .030 * s, .022 * s); b.cap(['rad', 'mc'], J.rad, J.mc, .022 * s, .017 * s); b.ell('fem', P([.112, .085, -.030]), P([.052, .056, .082]), { rot: [0, .35, 0], k: .03, tag: 'thigh' }); b.cap(['fem', 'tib'], P([.110, .095, -.02]), J.tib, .040 * s, .030 * s, { tag: 'thigh' }); b.cap(['tib', 'mt'], J.tib, J.mt, .029 * s, .019 * s); });
          for (const [n, l, w] of [['pawF', .058, 3], ['pawH', .092, 4]]) b.group(.010, () => b.with({ res: .009, k: .008, tag: 'foot' }, () => { const p = J[n]; b.cap(n, [p[0], .014 * s, p[2] - .012 * s], [p[0] + .004, .013 * s, p[2] + l * .45 * s], .017 * s, .020 * s, { flat: [[0, 1, 0], .62] }); for (let i = 0; i < w; i++) { const a = (i / (w - 1) - .5) * 1.5 + .16, q = [p[0] + sin(a) * l * s, .012 * s, p[2] + cos(a) * l * s]; b.cap(n, [p[0], .012 * s, p[2] + .010 * s], q, .010 * s, .0085 * s, { flat: [[0, 1, 0], .7] }); b.ell(n, q, [.0150 * s, .0105 * s, .0150 * s]); } }));
        });
        // 荷葉：從葉心張開的一片，邊緣起伏，前面有葉缺
        const LF = (x, z) => { const q = hyp(x, z) / PR, a = Math.atan2(x, z), Y = PR * (.045 * cos(a * 5 + .5) * q * q * q - .30 * q * q * q + .05); return [PC[0] + x, PC[1] + Y * cN - z * sN, PC[2] + Y * sN + z * cN]; }, RG = (q, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = .16 + i / n * (TAU - .32), e = q * (1 + (q > .9 ? .03 * cos(a * 5) : 0)); p.push(LF(sin(a) * PR * e, cos(a) * PR * e)); } return p; }, LC = { mode: 'fin', ribs: 11, rough: .42, trans: .45, nu: 44, nv: 3, lod: 2, grp: 'pad' };
        b.web('pd', RG(.03, 24), 'pd', RG(.55, 24), as({}, LC, { col: [.74, .90, .60], col2: [.30, .64, .40] })); b.web('pd', RG(.55, 24), 'pd', RG(1.0, 24), as({}, LC, { col: [.30, .64, .40], col2: [.46, .74, .44] })); b.rod('pd', RG(1.0, 24), Array(25).fill(.0034 * s), { mode: 'leaf', col: [.62, .74, .40], sides: 5, seg: 48, lod: 1 });
        const E = [.30, .62, .44], er = .315;
        K.face(b, h, { sk: [1.02, .62, .80], sy: -.04, k: .30, chk: [[.56, -.18, .22], [.42, .36, .46]], blush: [.80, -.12, .52], top: [0, .92, .2], pat: [0, .62, .35], muz: [[[0, -.16, .46], [.62, .36, .38], .3]],
          eye: { c: [.56, .56, .34], r: er, dir: [.42, .10, .90], o: { iris: [.86, .62, .16], irisR: .94, lid: E, lash: [.10, .22, .18], open: [1.02, 1], ld: .17, k: .7, soft: .95 } }, mouth: [[0, -.215], [.24, -.245], [.50, -.195], [.68, -.06]], mw: .017, mc: [.13, .27, .20], mz: .05, mth: [0, -.36, .74, .26], mthR: .3,
          side() { b.ball('head', [.115, .04, .845], [.026, .018, .014], { mode: 'skin', col: [.12, .24, .18], rough: .4, lod: 0, seg: 5 }); } });
        // 露珠：葉緣一圈小的、葉心一顆大的，還有額頭一顆
        const dew = (bn, p, r, l) => b.ball(bn, p, [r, r * .86, r], { mode: 'skin', col: [.20, .46, .42], col2: [.46, .74, .72], rough: .03, trans: .8, grp: 'dew', lod: l, seg: 8, ao: false }), at = (x, z) => { const q = hyp(x, z) / PR, a = Math.atan2(x, z), top = PR * (.045 * cos(a * 5 + .5) * q * q * q - .30 * q * q * q + .05); return [PC[0] + x, PC[1] + top * cN - z * sN, PC[2] + top * sN + z * cN]; };
        for (const [x, z, r, l] of [[0, -.02, .021, 2], [.075, -.055, .011, 1], [-.090, .010, .012, 1], [-.040, -.095, .013, 1], [.112, .040, .009, 0], [.030, .070, .008, 0], [-.060, .080, .007, 0]]) { const p = at(x * s, z * s); dew('pd', [p[0], p[1] + r * s * .55, p[2]], r * s, l); } dew('head', [h.p[0] + .03 * h.s, h.p[1] + h.s * .56, h.p[2] + h.s * .42], .0105 * s, 1);
      },
      coat(v, V) {
        K.loc(v, h); const C = V.base || [.33, .68, .48], D = V.dark || [.20, .52, .38], B = V.belly || [.90, .93, .80], n = v.fbm(14, 2), pad = v.w('pad'); v.mode = 'skin'; v.fur = 0; v.rough = .34; v.trans = .35 * v.thin;
        v.base(C).mix(D, sst(.35, 1, v.ny) * .45 + n * .15); v.mix(B, sst(.10, -.55, v.ny + (n - .5) * .3) * .9); v.mix(B, v.w('gul') * sst(.35, -.1, v.ny)); v.mix(V.toe || [.62, .84, .60], v.w('foot') * .5);
        const sp = v.n(30, 7); v.mix(D, sst(.62, .74, sp) * sst(-.1, .3, v.ny) * .55 * (1 - v.w('foot'))); K.blush(v, 'cheek', .040 * s, [.96, .62, .50], .55); K.eyes(v, h, .315, D, .35);
        if (pad > .5) { const x = v.x, a = v.y - PC[1], c = v.z - PC[2], z = -a * sN + c * cN, an = Math.atan2(x, z), q = hyp(x, z) / PR, vein = max(sst(.80, .97, cos(an * 7)) * sst(1.05, .5, q) * sst(.03, .1, q), 0), up = sst(-.1, .3, v.ny * cN + v.nz * sN); v.base(mix3(V.leaf2 || [.52, .70, .50], V.leaf || [.16, .46, .32], up)); v.mix(V.vein || [.58, .80, .50], vein * .75); v.mix([.70, .72, .34], sst(.86, 1.02, q) * .45); v.rough = .5; v.trans = .5; v.ao = max(v.ao, .7); if (V.em) v.em = vein * V.em; }
      },
      hardPaint(o, V) { return o.grp === 'pad' && V.pad ? (o.col[0] > .5 ? { col: V.pad[0], col2: V.pad[1], em: V.em || 0 } : { col: V.pad[1], col2: V.pad[2], em: (V.em || 0) * .5 }) : null; },
      young: { base: [.46, .74, .44], dark: [.32, .60, .36] }, a: { base: [.24, .56, .56], dark: [.13, .38, .46], toe: [.90, .74, .40], pad: [[.96, .82, .44], [.14, .40, .46], [.84, .66, .30]], lid: [.24, .56, .56], em: .06, eye: { iris: [.95, .70, .20], glow: .15 } }, b: { base: [.46, .62, .86], dark: [.30, .42, .74], belly: [.93, .92, .98], toe: [.74, .84, .98], pad: [[.74, .98, 1], [.32, .42, .78], [.60, .84, .98]], lid: [.46, .62, .86], em: .20, eye: { iris: [.50, .92, .95], glow: .25 } },
      pose(r, A, e) { K.quad(r, A, e, G); const B = r.B, c = e.be.c, p = .5 + .5 * sin(A.t * 5.2); r.scl(B.gul, 1 + c.puff * .55 + .06 * p, 1 + c.puff * .55 + .09 * p, 1 + c.puff * .6 + .08 * p); r.rot(B.pd, r.spring((r.st.up || 0) * -1.6 - c.hop * .35, 3, .25) + .015 * sin(A.t * 1.3), 0, r.spring(c.lean * -.8, 3, .3)); }
    };
  };
  const G = { gait: 'hop', walk: .5, trot: 2, stride: .34, lift: .95, hd: [.22, .20, .10, .15], drop: .030, rump: .10, sit: .16, sitZ: 0, sitX: 0, sideR: .10, look: .45, breath: 1.6, curl: 0, lieF: .06, lieH: 0, lieLp: 0, sink: .004 };
  BE.define('beast_dew_frog', { name: '露背蛙', el: '水', food: '靈泉', works: '澆水', r: .19, h: .34, len: .42, walk: .6, run: 2.2, scale: { young: .74, grown: 1.12, spirit: 1.18 }, build: mk,
    act: { sleep: { fn(b, g, t) { g.lie = sst(0, 1, t); g.eye = sst(.4, 2, t); g.puff = .25 + .25 * sin(t * 1.7); g.smile = .3; } }, sleepy: { fn(b, g, t) { BE.acts.sleepy.fn(b, g, t); g.sit = 0; g.hp *= .5; } }, sit: { fn(b, g) { g.sit = .6; } }, eat: { once: true, dur: 4, fn(b, g, t) { const u = b.beat(1, .30, 'bite'); g.jaw = u > .22 && u < .42 ? 1 : 0; g.hd = u > .2 && u < .45 ? 1 : .2; g.eye = u > .45 && u < .7 ? 1 : 0; g.puff = u > .5 ? .5 : 0; g.smile = .5; } },
      work: { fn(b, g, t) { const u = b.beat(2.6, .55); g.puff = sst(.05, .5, u) * sst(.60, .55, u); g.hp = -.28 * g.puff + (u > .55 && u < .8 ? .14 : 0); g.jaw = u > .54 && u < .84 ? .75 : 0; g.reach = u > .55 && u < .8 ? .6 : 0; g.sq = u > .82 && u < .9 ? 1 : 0; g.eye = u > .9 ? .8 : 0; } } },
    idle: [['glance', 1.6, 2.6], ['croak', 3, 3.2], ['blinkb', 2, 1.0], ['hopup', 1.4, 1.1], ['tilt', 1, 1.6], ['yawn', .5, 1.7]], frame: { size: 1.75, y: .55 } });
  BE.acts.croak = { fn(b, g, t) { g.puff = max(0, sin(t * 5.4)) * 1.1; g.hp = -.12; g.smile = .3; } }; BE.acts.blinkb = { fn(b, g, t) { g.eye = t < .25 || (t > .45 && t < .7) ? 1 : 0; g.hr = .15; } }; BE.acts.hopup = { fn(b, g, t) { g.hop = K.J(t, 1.1, .5) * .7; g.sq = t > .56 && t < .72 ? 1 : 0; g.ear = .5; } };
}

// ===============================================================================================================
// 夯土豚 — 圓滾滾的小豬，身上是一層一層夯土的紋，背上長草，草裡還開兩朵小花（土）
// ===============================================================================================================
{
  const mk = y => {
    const s = y ? .80 : 1, h = y ? { p: [0, .240, .175], s: .128 } : { p: [0, .285, .225], s: .138 }, P = p => p.map(x => x * s);
    const J = y ? K.joints({ f: [.066, .150, .085], h: [.066, .150, -.095], by: .185, neck: [.205, .115], neck1: [.215, .130], head: [.220, .140], jaw: [.190, .235], pf: .020 }) : K.joints({ f: [.086, .180, .115], h: [.086, .180, -.130], by: .232, neck: [.250, .150], neck1: [.262, .170], head: [.268, .185], jaw: [.225, .300], pf: .024 });
    const bd = y ? [.128, .118, .160] : [.168, .152, .218], cy = J.body[1], tz = y ? -.150 : -.215, T = [0, 1, 2, 3, 4, 5].map(i => { const a = i * 1.35, r = .026 * s; return [sin(a) * r * (i ? 1 : 0), cy + .055 * s + (1 - cos(a)) * r, tz - i * .012 * s]; });
    return {
      furMax: .016, tris: [14000, 3700, 950], resK: y ? 1 : 1.15, relief: .20, tipCol: [.95, .86, .70], tipAmt: .35, sheen: .5, strand: 1.1, furFreq: 40, wet: .3, aoR: .06, thinR: .014, keep: (x, Y, z) => (Y > h.p[1] - h.s && z > h.p[2] ? 2.2 : 0),
      body(b) {
        KIT.quadBones(b, J); b.bone('gr', 'body', [0, cy + bd[1] * .9, -.03 * s], { flow: [0, 1, 0] }); K.chain(b, 'tl', 'hips', T, 2); b.mirror(() => K.head(b, h, () => { b.bone('ear', 'head', [.58, .62, -.02], { flow: [.6, -.2, .6] }); b.bone('ear1', 'ear', [.92, .70, .22], { flow: [.3, -1, .4] }); }));
        b.with({ res: .017, k: .06 }, () => { b.ell(['hips', 'body', 'chest'].slice(0, 2), [0, cy, -.020 * s], bd, { tag: 'trunk' }); b.ell('chest', [0, cy + .004, .070 * s], [bd[0] * .90, bd[1] * .94, bd[2] * .62], { tag: 'trunk' }); b.ell('hips', [0, cy + .006, -.095 * s], [bd[0] * .93, bd[1] * .94, bd[2] * .60], { tag: 'trunk' }); b.cap(['neck', 'head'], J.neck, h.p, .110 * s, .108 * s, { tag: 'neck' }); });
        K.legs(b, J, { f: .030 * s, h: .032 * s, thigh: 1.75, foot: 'hoof', hoof: [.30, .20, .15], hoof2: [.42, .30, .22] }); b.tube('tl', T, [.0115, .0105, .009, .0075, .006, .0045].map(x => x * s), { res: .006, k: .004, tag: 'tail', seg: 12 });
        const lid = [.80, .56, .42];
        K.face(b, h, { sk: [1.04, .92, .94], sy: .04, chk: [[.50, -.34, .32], [.56, .46, .52]], blush: [.78, -.22, .60], muz: [[[0, -.24, .80], [.44, .36, .42], .30]], top: [0, 1, 0],
          eye: { c: [.545, .10, .650], r: y ? .245 : .215, dir: [.56, .06, .83], o: { iris: [.42, .24, .12], irisR: .98, lid, lash: [.28, .14, .10], ld: .12, k: .9, lashes: true } }, mouth: [[0, -.575], [.16, -.60], [.34, -.55], [.46, -.44]], mw: .017, mz: .3, mth: [0, -.62, .90, .19], mthR: .5,
          side() { b.ball('head', [.125, -.215, 1.235], [.046, .074, .026], { mode: 'skin', col: [.38, .17, .16], rough: .5, lod: 1, seg: 6, rot: [-.1, .22, -.12] });
            b.group(.10, () => b.with({ res: .060, tag: 'ear' }, () => { const f = [.10, .62, .78]; b.cap(['ear', 'ear1'], [.50, .58, .02], [.90, .74, .22], .24, .27, { flat: [f, .34], k: .16 }); b.cap('ear1', [.90, .72, .22], [1.12, .30, .46], .27, .09, { flat: [[-.5, .2, .84], .38], k: .16 }); })); },
          mid() { b.ell('head', [0, -.225, 1.06], [.37, .30, .16], { k: .12, res: .07, tag: 'nose' }); b.ell('head', [0, -.225, 1.17], [.33, .26, .09], { k: .05, res: .055, tag: 'nose' }); } });
        // 背上的草與兩朵小花
        const hit = b.toSkin(), R = i => fr(sin(i * 127.1 + 3) * 4375.5); for (let i = 0; i < (y ? 18 : 38); i++) { const x = (R(i) - .5) * .15 * s, z = (R(i + 50) - .55) * .25 * s, q = hit([x, cy, z], [x * 2.2, 1, z * .3]), l = (.034 + .042 * R(i + 9)) * s * (1 - 1.6 * abs(x)), a = R(i + 20) * TAU, d = [q.n[0] * .5 + cos(a) * .35, 1, q.n[2] * .5 + sin(a) * .35 - .15]; const p = q.p, c = i % 3; b.strip('gr', [[p[0], p[1] - .006, p[2]], [p[0] + d[0] * l * .5, p[1] + l * .62, p[2] + d[2] * l * .5], [p[0] + d[0] * l * 1.25, p[1] + l * .96, p[2] + d[2] * l * 1.25]], [.0058 * s, .0072 * s, .0004], [cos(a + 1.57), 0, sin(a + 1.57)], { mode: 'leaf', col: [.30, .52, .20], col2: [[.62, .78, .30], [.50, .72, .28], [.74, .82, .38]][c], trans: .55, rough: .55, cup: .4, seg: 4, lod: i % 2 ? 1 : 2, grp: 'grass' }); }
        if (!y) for (const [x, z, k] of [[.050, .020, 0], [-.044, -.070, 1]]) { const p = hit([x, cy, z], [x * 2.2, 1, 0]).p, t = [p[0] * 1.1, p[1] + .060, p[2]]; b.rod('gr', [p, [p[0], p[1] + .03, p[2] + .004], t], [.0024, .002, .0018], { mode: 'leaf', col: [.42, .62, .28], sides: 4, seg: 3, lod: 0 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; K.leaf(b, 'gr', t, [t[0] + cos(a) * .013, t[1] + .007, t[2] + sin(a) * .013], [t[0] + cos(a) * .025, t[1] + .004, t[2] + sin(a) * .025], .0105, [-sin(a), 0, cos(a)], { col: k ? [.98, .80, .34] : [.96, .92, .90], col2: k ? [1, .90, .55] : [.96, .70, .74], grp: 'flower' }); } b.ball('gr', [t[0], t[1] + .004, t[2]], .0062, { mode: 'skin', col: [.95, .70, .20], lod: 1, seg: 4 }); }
      },
      coat(v, V) {
        K.loc(v, h); const S = V.st || [[.640, .400, .260], [.800, .590, .400], [.720, .470, .310], [.880, .730, .540], [.590, .360, .240], [.830, .620, .420]], sk = V.skin || [.900, .610, .520], hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('muzzle') + v.w('neck') * .5), n = v.fbm(7, 4), n2 = v.fbm(34, 9);
        const u = v.y / (.044 * s) + (n - .5) * 1.5 + .22 * sin(v.z * 16 + v.x * 9), i = Math.floor(u), f = u - i, A0 = S[((i % 6) + 6) % 6], A1 = S[(((i + 1) % 6) + 6) % 6]; v.base(mix3(A0, A1, sst(.80, .98, f))); v.mix([.42, .25, .17], (sst(.72, .90, f) - sst(.90, 1, f)) * .45); v.mul(.93 + .14 * n2); if (V.em) v.em = (sst(.74, .88, f) - sst(.90, 1, f)) * V.em * sst(.5, 0, hd);
        v.mix(V.head || [.86, .66, .49], hd * .78); v.mix(V.moss || [.44, .56, .28], v.near('__', 0, 1) * 0 + sst(.72, .96, v.ny) * v.w('trunk') * .55 * sst(.35, .6, v.fbm(18, 6)));
        v.mix(sk, sst(-.35, -.8, v.ny) * .6); v.fur = .010 * (1 - .4 * hd); v.lean = .72; v.tip = .4; v.fur *= 1 - .6 * v.w('leg'); if (v.w('tail') > .4) { v.fur = .002; v.mix(sk, .55); }
        const ear = v.w('ear'); if (ear > .05) { v.mix(sk, ear * sst(0, -.6, v.nz * -.8 + v.ny * .5) * .75); v.fur = lerp(v.fur, .004, ear); v.trans = .6 * v.thin; v.ao = max(v.ao, .6); }
        if (v.w('nose') > .35) { v.mix(sk, sst(.35, .6, v.w('nose'))); v.fur = 0; v.mode = 'skin'; v.rough = .38; v.em = 0; } if (v.w('nos') > .4) { v.base([.42, .20, .18]); v.fur = 0; v.mode = 'skin'; }
        if (hd > .3) { K.blush(v, 'cheek', .060, [.95, .56, .48], .50); K.eyes(v, h, y ? .245 : .215, [.55, .32, .24], .45); }
      },
      hardPaint(o, V) { return V.grass && o.grp === 'grass' ? { col: V.grass[0], col2: V.grass[1], em: V.gem || 0 } : null; },
      young: { head: [.90, .72, .56] }, a: { lid: [.62, .50, .43], st: [[.36, .28, .26], [.62, .50, .42], [.46, .35, .31], [.80, .66, .44], [.30, .24, .24], [.66, .52, .40]], head: [.62, .50, .43], em: .55, grass: [[.70, .50, .16], [.98, .82, .36]], gem: .1 }, b: { lid: [.72, .82, .76], st: [[.38, .52, .54], [.62, .76, .70], [.46, .62, .60], [.80, .88, .78], [.30, .44, .48], [.66, .80, .74]], head: [.72, .82, .76], skin: [.92, .68, .66], em: .35, grass: [[.24, .62, .60], [.66, .96, .86]], gem: .25 },
      pose(r, A, e) { K.quad(r, A, e, G); const c = e.be.c, B = r.B; r.rot(B.gr, r.spring(-c.hop * .5 + .05 * sin(A.t * 1.4), 3, .2), 0, r.spring(-(r.st.turn || 0) * .1 + .06 * sin(A.t * 1.1) - c.lean, 3, .2)); }
    };
  };
  const G = { gait: 'walk', walk: .6, trot: 1.6, stride: .8, lift: 1.2, bounce: 1.5, hd: [.20, .22, .10, .10], drop: .105, rump: .150, sit: .55, sideR: .155, tails: ['tl#'], look: .8, ear: { x: .55, z: .20, y: .1, z2: .1, f: 1.4 }, lieF: .5, lieH: .2, curl: .30, wagK: 2 };
  BE.define('beast_loam_pig', { name: '夯土豚', el: '土', food: '靈稻麥', works: '翻土', r: .20, h: .46, len: .62, walk: .6, run: 1.9, scale: { young: .72, grown: 1.08, spirit: 1.14 }, build: mk,
    act: { work: { fn(b, g, t) { const u = b.beat(1.5, .55); g.hd = 1; g.hp = .10 - .38 * sst(.45, .62, u) * sst(.95, .7, u); g.reach = .9 * sst(.1, .5, u) * sst(.9, .6, u); g.dig = u < .4 ? .7 : 0; g.tw = .8; g.lean = .05 * sin(t * 8); } } },
    idle: [['glance', 2, 2.6], ['sniff', 3.4, 3.2], ['tilt', 1.6, 1.6], ['shake', 1.2, 1.2], ['flop', 1.6, 7], ['rest', 1.2, 5], ['yawn', .7, 1.7]], frame: { size: 1.6, y: .52 } });
  BE.acts.flop = { fn(b, g, t) { g.lie = 1; g.side = .55; g.eye = .5 + .2 * sin(t); g.smile = .7; g.tw = .3; } };
}

// ===============================================================================================================
// 炭尾貍 — 黑眼罩的小貍，尾巴一圈一圈像炭，尾尖是一點不會熄的火；頭上頂一片紅葉（火）
// ===============================================================================================================
{
  const mk = y => {
    const s = y ? .80 : 1, h = y ? { p: [0, .270, .125], s: .132 } : { p: [0, .345, .180], s: .132 };
    const J = y ? K.joints({ f: [.058, .150, .070], h: [.060, .150, -.075], by: .165, neck: [.190, .085], neck1: [.210, .095], head: [.232, .108], jaw: [.205, .180], pf: .020 }) : K.joints({ f: [.074, .200, .095], h: [.078, .195, -.105], by: .222, neck: [.258, .125], neck1: [.282, .138], head: [.302, .150], jaw: [.270, .240], pf: .024 });
    const cy = J.body[1], T = (y ? [[0, .175, -.135], [0, .180, -.200], [0, .200, -.260], [0, .240, -.305]] : [[0, .235, -.185], [0, .235, -.275], [0, .255, -.360], [0, .310, -.425], [0, .375, -.445]]), er = y ? .270 : .240;
    return {
      furMax: y ? .034 : .046, tris: [15000, 3900, 1000], resK: 1, relief: .20, tipCol: [.95, .82, .66], tipAmt: .35, sheen: .7, strand: 1.1, furFreq: 32, wet: .3, aoR: .05, thinR: .012, keep: (x, Y, z) => (Y > h.p[1] - h.s && z > .10 ? 2.2 : 0),
      body(b) {
        KIT.quadBones(b, J); K.chain(b, 'tl', 'hips', T, 4); b.bone('sp', 'head', [h.p[0], h.p[1] + h.s * .86, h.p[2]], { flow: [0, 1, 0] }); b.mirror(() => K.head(b, h, () => b.bone('ear', 'head', [.60, .66, -.06], { flow: [.4, 1, 0] })));
        b.with({ res: .015, k: .045 }, () => { b.ell(['hips', 'body'], [0, cy - .006, -.025 * s], [.122 * s, .118 * s, .150 * s], { tag: 'trunk' }); b.ell('chest', [0, cy + .006, .065 * s], [.108 * s, .110 * s, .098 * s], { tag: 'trunk' }); b.ell('hips', [0, cy - .004, -.085 * s], [.116 * s, .110 * s, .098 * s], { tag: 'trunk' }); b.cap(['neck', 'head'], J.neck, [0, h.p[1] - h.s * .3, h.p[2] - .01], .088 * s, .082 * s, { tag: 'neck' }); b.ell('chest', [0, cy + .030 * s, .118 * s], [.066 * s, .062 * s, .052 * s], { tag: 'bib' }); });
        b.tube('tl', T, (y ? [.034, .058, .062, .022] : [.042, .072, .082, .068, .018]), { res: .013, k: .022, tag: 'tail', uv: [1, 1], seg: 10 });
        K.legs(b, J, { f: .0265 * s, h: .0275 * s, thigh: 1.95, paw: .034 * s, hind: 1.15, beans: [.62, .38, .34] });
        K.face(b, h, { sk: [1.08, .88, .92], chk: [[.60, -.30, .22], [.56, .40, .46]], blush: [.80, -.42, .56], muz: [[[0, -.32, .72], [.36, .27, .38], .26]], muz2: [[[.10, -.385, .98], [.155, .120, .120], .08]],
          eye: { c: [.520, -.04, .650], r: er, dir: [.50, .02, .86], o: { iris: [.86, .48, .12], irisR: .95, lid: [.27, .19, .16], lash: [.08, .05, .05], ld: .13, k: .9 } }, nose: [[0, -.255, 1.075], [.112, .080, .070], [.10, .08, .08]], phil: [-.34, -.415], mouth: [[0, -.41], [.08, -.46], [.17, -.425], [.22, -.36]], mz: .4, mw: .018, mc: [.16, .09, .08], mth: [0, -.50, .99, .15],
          side() { b.group(.10, () => b.with({ res: .065, tag: 'ear' }, () => { const f = [.30, .10, .94]; b.cap('ear', [.50, .50, -.04], [.74, .92, -.10], .27, .23, { flat: [f, .42], k: .2 }); b.ell('ear', [.74, .86, .06], [.155, .20, .10], { rot: [0, .25, -.35], cut: true, k: .05, tag: 'earIn' }); })); b.group(.08, () => { b.cap('head', [.70, -.26, .16], [1.10, -.44, .00], .27, .12, { tag: 'ruff', k: .2, res: .08 }); b.cap('head', [.62, -.44, .20], [.88, -.72, .06], .25, .12, { tag: 'ruff', k: .2, res: .08 }); }); for (let i = 0; i < 3; i++) b.rod('head', [[.24, -.38 - i * .05, .94], [.74, -.30 - i * .14, .92], [1.12, -.36 - i * .2, .74]], [.006, .0045, 0], { mode: 'hair', col: [.16, .11, .10], sides: 3, seg: 5, lod: 0, ao: false }); } });
        // 頭上的紅葉
        const c = [.012, h.p[1] + h.s * .985, h.p[2] + h.s * .10], q = y ? .85 : 1.05; for (const [a, l, w] of [[0, .062, .0150], [.95, .054, .0135], [-.95, .054, .0135], [1.85, .036, .0105], [-1.85, .036, .0105]]) { const d = [sin(a), cos(a)]; K.leaf(b, 'sp', [c[0], c[1] + .004, c[2] - .012], [c[0] + d[0] * l * .5 * q, c[1] + .013, c[2] - .012 + d[1] * l * .5 * q], [c[0] + d[0] * l * q, c[1] + .002, c[2] - .012 + d[1] * l * q], w * q, [d[1], 0, -d[0]], { col: [.72, .20, .10], col2: [.95, .50, .16], trans: .6, cup: .2, lod: 2 }); } b.rod('sp', [[c[0], c[1] + .004, c[2] - .010], [c[0] - .004, c[1] + .010, c[2] - .034], [c[0] - .010, c[1] + .022, c[2] - .050]], [.0022, .002, .0026], { mode: 'leaf', col: [.60, .22, .12], sides: 4, seg: 4, lod: 1 });
      },
      coat(v, V) {
        K.loc(v, h); const C = V.base || [.655, .475, .325], D = V.dark || [.205, .150, .135], W = V.pale || [.930, .860, .740], hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('muzzle') + v.w('ruff')), leg = max(v.w('leg'), v.w('paw')), n = v.fbm(11, 3), t = v.w('tail');
        v.base(C).mix(D, sst(.55, 1, v.ny + (n - .5) * .6) * .42 * (1 - hd)).mix(W, sst(-.30, -.75, v.ny) * .75).mix(W, v.w('bib') * .85); v.mix(D, leg * sst(.16 * s, .10 * s, v.y) + v.w('paw')); v.fur = .030 * (1 - .75 * leg); if (v.w('paw') > .5) v.fur = .006; v.lean = .5; v.tip = .5 * (1 - leg);
        if (t > .3) { const u = v.u != null ? v.u : 0, q = clamp((T[0][2] - v.z) / (T[0][2] - T[T.length - 1][2]) * .72 + (v.y - T[0][1]) * (y ? 3.4 : 2.0), 0, 1), ring = stripe(q * 4.2 + .05, .5, .16); v.mix(D, t * ring * sst(.88, .74, q)); const f = sst(.76, .95, q + (n - .5) * .08); v.mix(V.f1 || [.96, .46, .10], f); v.mix(V.f2 || [1, .82, .36], sst(.92, 1.02, q)); v.em = f * (.55 + .35 * sst(.9, 1, q)); v.ch = 1; v.fur = .044; v.lean = .35; v.tip = .3 * (1 - f); void u; }
        if (hd > .02) { v.fur = lerp(v.fur, .016 + .022 * v.w('ruff') + .010 * v.w('cheek'), hd); v.lean = .55; v.mix(C, hd * .5); const x = v.lx, Y = v.ly; v.mix(W, sst(.16, .05, abs(x)) * sst(-.2, .1, Y) * sst(.95, .4, Y) * .55 * hd); v.mix(W, hd * sst(.10, .34, Y) * sst(.62, .40, Y) * sst(.12, .3, x) * sst(1.02, .8, x) * .85); v.mix(W, max(v.w('muzzle') * .95, v.w('cheek') * sst(-.40, -.62, Y)));
          const ex = (x - .60) * .8 + (Y + .10) * .55, ey = (Y + .10) * .85 - (x - .60) * .5, m = sst(1, .72, hyp(ex / .50, ey / .345) + (n - .5) * .25) * sst(.05, .25, v.lz) * (1 - v.w('muzzle') * .9); v.mark(D, m); v.fur = lerp(v.fur, .006, max(v.w('muzzle') * .8, m * .6)); v.mix(W, v.w('ruff') * sst(.9, 1.15, x) * .8); K.eyes(v, h, er, D, .9); }
        const ear = max(v.w('ear'), v.w('earIn')); if (ear > .05) { v.mix(D, ear * .92); v.mix(W, v.w('earIn') * .75 + ear * sst(.98, 1.12, v.ly) * .8); v.fur = lerp(v.fur, .010, ear); v.ao = max(v.ao, .6); v.pat *= 1 - ear; }
      },
      hardPaint(o, V) { return V.leaf && o.mode === 'leaf' ? { col: V.leaf, col2: V.leaf2, em: V.lem || 0 } : null; },
      young: { base: [.71, .55, .40], dark: [.27, .20, .175] }, a: { lid: [.24, .14, .13], base: [.58, .33, .24], dark: [.17, .10, .10], pale: [.97, .84, .60], f1: [.98, .34, .08], f2: [1, .74, .28], leaf: [.86, .60, .16], leaf2: [1, .84, .40], lem: .15, eye: { iris: [1, .60, .12], glow: .25 } }, b: { lid: [.20, .20, .32], base: [.46, .47, .58], dark: [.14, .14, .24], pale: [.88, .90, .97], f1: [.22, .55, .98], f2: [.66, .95, 1], leaf: [.24, .40, .86], leaf2: [.56, .86, 1], lem: .25, eye: { iris: [.40, .80, 1], glow: .3 } },
      pose(r, A, e) { const c = e.be.c, t = A.t; K.quad(r, A, e, y ? GY : G); KIT.glow(r.st, .75 + .16 * sin(t * 7.3) + .10 * sin(t * 13.1) + c.glow * .9, 1, 1); r.rot(r.B.sp, r.spring(-c.hop * .5 - (r.st.run || 0) * .10, 3, .25) + .03 * sin(t * 1.5), 0, r.spring(-c.lean * 1.4, 3, .25)); }
    };
  };
  const G = { gait: 'walk', walk: .8, trot: 2.0, stride: .85, lift: 1.1, bounce: 1.3, hd: [.20, .45, .22, .15], drop: .115, rump: .110, sit: .78, sitZ: .35, sideR: .115, tails: ['tl#'], tailUp: .05, look: .9, ear: { x: .35, z: .25, y: .2, f: 1 }, lieF: .5, lieH: .2, curl: 1.05, curlTail: .60, sitTail: .95 }, GY = as({}, G, { drop: .085, rump: .088 });
  BE.define('beast_coal_tanuki', { name: '炭尾貍', el: '火', food: '紅玉果', works: '看火', r: .18, h: .48, len: .70, walk: .8, run: 2.4, scale: { young: .72, grown: 1.08, spirit: 1.14 }, build: mk,
    act: { work: { fn(b, g, t) { const u = b.beat(2.2, .5); g.sit = 1; g.hp = .12; g.spin = 0; g.tu = .6 + .5 * sin(t * 5.7); g.tw = 1; g.glow = .6 + .6 * sst(.4, .5, u) * sst(.9, .6, u); g.puff = sst(.1, .45, u) * sst(.55, .5, u); g.hp += u > .5 && u < .7 ? .15 : -.05; g.jaw = u > .5 && u < .68 ? .35 : 0; g.eye = .15; } } },
    idle: [['glance', 2, 2.6], ['tilt', 2.4, 1.6], ['sniff', 2, 2.6], ['groom', 2, 3.8], ['shake', 1, 1.2], ['rest', 2.4, 6], ['stretch', 1, 2.4], ['yawn', .8, 1.7]], frame: { size: 1.7, y: .54 } });
}
