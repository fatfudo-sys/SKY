// 75-p-mob-pest-2.js — 田間變異蟲獸的身體（二）：赤目禾雀 'pestfinch'、掘根田鼠 'pestmole'、裂畦泥豬 'pestboar'（XX.mobKit；打法在 99-s-pest-1-kinds.js）
// 禾雀 uses KIT.bigBird with its own table (short neck, seed-cracking bill, crest and tail of straw plumes) · 田鼠 is a quadBones digger with shovel hands,
// a crust of field mud and rootlets on its back · 泥豬 wears the skeleton and gait of KIT.defs.boar under its own coat, slabs of cracked mud and a fringe of reeds.
const XX = window.XX, KIT = XX.mobKit; if (!KIT || !KIT.anim || !KIT.bigBird || !KIT.defs.boar) return;
const { sst, clamp, norm3, cross3, spl } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, as = Object.assign, AN = KIT.anim;
const lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), hash = i => fr(sin(i * 91.7 + 3.1) * 437.5), gs = (x, w) => Math.exp(-x * x / (w * w)), mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const MUD = [.300, .225, .150], MUD2 = [.420, .335, .235], WET = [.120, .088, .062], STRAW = [.720, .590, .320], HUSK = [.560, .420, .220];

// a slab of dried mud on the skin at o (looked for along d): rim follows the body, top is lifted, edges broken
function slab(b, hit, bone, o, d, R, H, seed, col, col2) {
  const c = hit(o, d), n = c.n, X = norm3(cross3(abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0], n)), Y = cross3(n, X), m = 6 + Math.floor(hash(seed) * 3), P = [], N = [], I = [], T = [], ring = (k, h, dn) => { const a = []; for (let i = 0; i < m; i++) { const an = (i + .35 * hash(seed + i)) / m * TAU, r = R * k * (.78 + .34 * hash(seed * 3 + i)), q = [c.p[0] + (X[0] * cos(an) + Y[0] * sin(an)) * r, c.p[1] + (X[1] * cos(an) + Y[1] * sin(an)) * r, c.p[2] + (X[2] * cos(an) + Y[2] * sin(an)) * r], g = hit([q[0] - n[0] * .5 * R, q[1] - n[1] * .5 * R, q[2] - n[2] * .5 * R], n), f = Math.hypot(g.p[0] - q[0], g.p[1] - q[1], g.p[2] - q[2]) < R * 1.2 ? g.p : q; a.push([f[0] + n[0] * (h + dn * hash(seed + i * 5)), f[1] + n[1] * (h + dn * hash(seed + i * 5)), f[2] + n[2] * (h + dn * hash(seed + i * 5))]); } return a; };
  const A = ring(1.04, -.012, 0), B = ring(1, H * .55, H * .2), C = ring(R > .07 ? .84 : .74, H, H * .22), top = [c.p[0] + n[0] * H * 1.1, c.p[1] + n[1] * H * 1.1, c.p[2] + n[2] * H * 1.1];
  const tri = (p, q, r, tp, tq, tr) => { let u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], k = norm3(cross3(u, v)); const w = [(p[0] + q[0] + r[0]) / 3 - c.p[0] + n[0] * H, (p[1] + q[1] + r[1]) / 3 - c.p[1] + n[1] * H, (p[2] + q[2] + r[2]) / 3 - c.p[2] + n[2] * H]; if (k[0] * w[0] + k[1] * w[1] + k[2] * w[2] < 0) { [q, r] = [r, q]; [tq, tr] = [tr, tq]; k = [-k[0], -k[1], -k[2]]; } for (const [z, t] of [[p, tp], [q, tq], [r, tr]]) { P.push(...z); N.push(...k); T.push(t); I.push(I.length); } };
  for (let i = 0; i < m; i++) { const j = (i + 1) % m; tri(A[i], A[j], B[j], 0, 0, .3); tri(A[i], B[j], B[i], 0, .3, .3); tri(B[i], B[j], C[j], .4, .4, .9); tri(B[i], C[j], C[i], .4, .9, .9); tri(C[i], C[j], top, .9, .9, 1); }
  b.mesh(bone, P, N, I, { mode: 'stone', col, col2, rough: .92, lod: 2, t: T, ao: false }); return c;
}
// a bunch of rootlets or grass blades from one point
function tuft(b, bone, p, n, k, L, w, seed, o) { for (let i = 0; i < k; i++) { const a = hash(seed + i) * TAU, s = .25 + .55 * hash(seed + i * 3), x = cos(a) * s, z = sin(a) * s, l = L * (.6 + .6 * hash(seed + i * 7)), D = norm3([n[0] + x, n[1] + .25, n[2] + z - (o.back || 0)]), dr = o.droop == null ? .5 : o.droop; b.strip(bone, [[p[0] - n[0] * .01, p[1] - n[1] * .01, p[2] - n[2] * .01], [p[0] + D[0] * l * .5, p[1] + D[1] * l * .5, p[2] + D[2] * l * .5], [p[0] + D[0] * l * .8 + x * l * dr * .3, p[1] + D[1] * l * (.8 - dr * .25), p[2] + D[2] * l * .8 + z * l * dr * .3], [p[0] + D[0] * l + x * l * dr * .6, p[1] + D[1] * l * (1 - dr * .7), p[2] + D[2] * l + z * l * dr * .6]], [w * .8, w, w * .7, w * .1], cross3(D, [x + .01, .1, z]), as({ mode: 'leaf', rough: .75, seg: 5, cup: .3, lod: i % 2 ? 1 : 2, ao: false }, o.look)); } }

// ===============================================================================================================
// 赤目禾雀 — .52 m tall, 1.15 m across the wings: a rice finch grown to the size of a goose
// ===============================================================================================================
const Rw = [.345, .225, .130], RwD = [.190, .125, .080], CRM = [.800, .720, .560], BLK = [.060, .050, .048], CHES = [.470, .230, .110];
const NK = [[0, .335, .100], [0, .378, .142], [0, .416, .160], [0, .440, .168]];
const FN = {
  airHz: 3.4,
  at: [0, .275, 0], rr: .105, walk: .9, beat: 3.1, amp: .82, step: .24, flyPitch: .10,
  neck: { n: 3, pts: NK, r: [.092, .076, .066, .058], res: .0125, feed: true, pose: { alert: [.95, 1.15, 1.10], fly: [.35, .22, .10], feed: [-.35, -.85, -1.10], back: [1.35, 1.75, 1.20], stab: [.20, -.10, -.30], call: [1.25, 1.45, 1.40], dive: [.10, .02, -.02], dead: [.1, .4, -.1] } },
  head: { at: [0, .440, .168], jaw: [0, .432, .214] },
  tail: { at: [0, .268, -.165], n: 7, fan: .62, l: .270, w: .024 },
  leg: { hip: [.046, .235, .000], knee: [.064, .175, .050], hock: [.056, .098, -.022], foot: [.056, .018, .012], r: [.044, .026, .0120, .0085], sock: .45, res: .0085, toe: .070, claw: .26, col: [.460, .270, .190], col2: [.560, .360, .260] },
  wing: { q: .52, at: [.070, .318, .080], l: [.115, .140, .085], sw: [.26, -.24, .10], fsw: [1.46, -1.06, 1.38], foldEl: -1.40, out: .010, toe: .20, tuck: -.05, roof: [.30, .10, .05], up: .008, cov: .085,
    ter: { n: 3, l: .20, w: .021, sp: [1.56, 1.50], fo: [1.44, 1.30] }, sec: { g: 4, l: .165, w: .021, sp: [1.48, 1.30], fo: [1.44, 1.56] }, pri: { g: 4, l: .300, w: .0195, sp: [1.16, .16], fo: [1.52, 1.62] } },
  trunk(b) { b.with({ res: .0145, k: .045 }, () => { b.ell('body', [0, .268, -.015], [.098, .100, .150], { rot: [-.22, 0, 0], tag: 'trunk' }); b.ell('body', [0, .262, .068], [.086, .092, .080], { rot: [-.4, 0, 0], tag: 'trunk' }); b.cap(['body', 'tail'], [0, .268, -.110], [0, .272, -.195], .062, .022, { tag: 'rump', flat: [[0, 1, 0], .78] }); b.cap(['body', 'n0'], [0, .305, .070], [0, .365, .128], .084, .072, { tag: 'trunk' }); }); },
  skull(b) {
    b.with({ res: .0070, k: .014, tag: 'head' }, () => { b.ell('head', [0, .462, .172], [.060, .058, .064], { k: .022 }); b.ell('head', [0, .484, .165], [.042, .034, .050], { tag: 'crown', k: .014 }); b.mirror(() => b.ell('head', [.034, .442, .190], [.026, .026, .030], { tag: 'cheek', k: .014 })); b.cap('head', [0, .452, .205], [0, .446, .240], .034, .022, { flat: [[1, 0, 0], .95], tag: 'lore' }); });
    // a seed-cracking bill: deep at the base, ridged, the cutting edges a little apart
    const BK = { mode: 'bone', col: [.115, .080, .070], col2: [.430, .300, .200], rough: .30, lod: 2, seg: 8, sides: 10 };
    b.spike('head', [0, .4570, .2220], [0, .4260, .3160], .0290, as({}, BK, { bend: [0, .0100, .006], flat: [[1, 0, 0], .84], pow: .75 })); b.spike('beak', [0, .4320, .2160], [0, .4180, .2940], .0215, as({}, BK, { bend: [0, -.0065, .004], flat: [[1, 0, 0], .86], pow: .75 }));
    b.mirror(() => { b.eye('head', [.0480, .4660, .1980], .0135, [.90, .12, .42], { iris: [.780, .060, .030], irisR: .96, sclera: [.12, .02, .02], pupil: 0, glow: .75, seg: 10 }); b.point('eye', [.0560, .4660, .2020]); b.ell('head', [.0465, .4790, .2000], [.012, .007, .018], { tag: 'crown', k: .006, res: .0060, rot: [.25, 0, -.4] }); b.spike('head', [.0105, .4560, .2520], [.0090, .4530, .2640], .0030, { mode: 'bone', col: [.03, .02, .02], pow: .4, seg: 3, sides: 4, lod: 0 }); });
    // crest of straw plumes, standing back from the brow
    for (let i = 0; i < 11; i++) { const u = i / 10, x = ((i * 4) % 11 / 10 - .5) * .044, l = .085 + .060 * sin(PI * (.25 + .6 * u)), z = .205 - .070 * u, y = .505 + .010 * sin(PI * u); b.strip('head', [[x * .7, y - .010, z], [x * 1.3, y + l * .55, z - l * .30], [x * 2.1, y + l * .92, z - l * .85], [x * 2.7, y + l * .86, z - l * 1.35]], [.0068, .0086, .0062, .0008], [1, .1 * (i % 3 - 1), .3], { mode: 'feather', fc: 'crest', cup: .3, seg: 6, rough: .65, trans: .5, lod: i % 2 ? 1 : 2, ao: false }); }
  },
  extra(b) {
    // long, bare-shafted tail plumes with a grain-like tip
    for (const s of [-1, 0, 1]) { const x = s * .020, l = s ? .40 : .50; b.strip('tail', [[x, .284, -.185], [x * 2.2, .292, -.185 - l * .45], [x * 3.6, .270, -.185 - l * .82], [x * 4.4, .245, -.185 - l]], [.0055, .0062, .0135, .0015], [1, 0, 0], { mode: 'feather', fc: 'plume', cup: .25, seg: 9, rough: .55, trans: .4, lod: 2 }); }
    let i = 0; const row = (r, z, k, l0, am, w) => { const n = Math.round(am * k * .10 / w * 1.25); for (let c = 0; c < n; c++, i++) { const a = ((c + .5 + (r & 1) * .5 - .25) / n - .5) * 2 * am, l = l0 * (.92 + .2 * hash(i)), P = (t, u) => { const zz = z - l * t, q = k - .9 * max(0, -.06 - zz) * 2; return [sin(a) * (.100 * q + u), .280 + cos(a) * (.096 * q + u) - .10 * max(0, -zz) * t, zz]; }; b.strip('body', [P(0, -.010), P(.45, .006), P(.85, .008), P(1, .003)], [w * .6, w, w * .9, w * .12], [cos(a), -sin(a), 0], { mode: 'feather', fc: r < 3 ? 'les' : 'scap', cup: .22, seg: 3, lod: 1, rough: .62, trans: .2, ao: false }); } };
    row(0, .125, 1.00, .060, 1.75, .018); row(1, .085, 1.02, .066, 1.55, .019); row(2, .045, 1.03, .072, 1.35, .020); row(3, .005, 1.03, .080, 1.15, .021); row(4, -.035, 1.0, .085, 1.00, .022); row(5, -.075, .94, .085, .90, .022);
  },
  def: {
    tris: [6800, 2100, 620], resK: 1, variants: { '': {} }, scale: 1, furMax: .020, tipCol: [.85, .76, .58], tipAmt: .4, furFreq: 36, aoR: .05, keep: (x, y, z) => y > .41 ? 2.5 : 0,
    hardPaint(o) { switch (o.fc) { case 'pri': return { col: RwD, col2: [.110, .080, .065] }; case 'sec': return { col: [.260, .165, .095], col2: HUSK }; case 'ter': return { col: BLK, col2: [.520, .360, .190] }; case 'cov': return { col: Rw, col2: [.600, .460, .270] }; case 'les': return { col: CHES, col2: [.560, .330, .170] }; case 'scap': return { col: [.230, .150, .095], col2: [.640, .500, .310] }; case 'und': return { col: [.560, .480, .370], col2: CRM }; case 'tail': return { col: RwD, col2: [.380, .260, .150] }; case 'crest': return { col: HUSK, col2: [.880, .740, .420] }; case 'plume': return { col: HUSK, col2: [.860, .700, .360] }; } return null; },
    coat(v) {
      const n = v.fbm(34, 3), up = sst(-.4, .5, v.ny), hd = v.w('head') + v.w('crown') + v.w('cheek') + v.w('lore'); v.base(CRM).mix(Rw, up).mix(RwD, (n - .4) * .6 * up); v.fur = .011; v.lean = .88; v.tip = .35; v.rough = .6;
      // breast: scalloped like overlapping husks
      if (hd < .4) { const c = fr(v.y * 34 + abs(fr(v.x * 22 + (Math.floor(v.y * 34) & 1) * .5) - .5) * 1.3); v.mark(CHES, sst(.72, .90, c) * sst(.35, -.1, v.ny) * sst(-.02, .10, v.z) * .85); }
      if (hd > .3) { v.base(CHES).mix(Rw, sst(.2, .9, v.ny) * .5); v.fur = .008; const ey = v.near('eye', .016, .034); v.mix(BLK, max(ey * .95, v.w('lore') * .8, gs(v.x, .024) * sst(.440, .415, v.y))); v.mix(CRM, gs(v.y - .438, .010) * sst(.02, .045, abs(v.x)) * sst(.225, .19, v.z) * .85); if (v.near('eye', .012, .017) > .5) { v.base([.42, .07, .05]); v.fur = 0; v.mode = 'skin'; } }
      if (v.w('leg') > .55) { v.base([.480, .280, .200]).mix([.33, .19, .14], v.n(60, 2) * .5); v.pat = 0; v.fur = 0; v.mode = 'pebble'; v.rough = .5; }
      if (v.w('arm') > .4) v.fur = .007;
    }
  }
};
KIT.register('pestfinch', KIT.bigBird(FN));

// ===============================================================================================================
// 掘根田鼠 — .85 m long, .40 m high: shovel hands, tiny eyes, yellow incisors, a garden of mud and roots on its back
// ===============================================================================================================
const ML = {
  body: [0, .235, -.020], hips: [0, .230, -.175], chest: [0, .225, .110], neck: [0, .235, .205], neck1: [0, .235, .250], head: [0, .230, .295], jaw: [0, .190, .310], ear: [.066, .300, .290],
  scap: [.048, .270, .150], hum: [.088, .185, .190], rad: [.125, .165, .120], mc: [.120, .070, .165], pawF: [.122, .030, .185],
  fem: [.058, .215, -.190], tib: [.098, .150, -.110], mt: [.085, .062, -.220], pawH: [.085, .022, -.180], tail: [[0, .215, -.320], [0, .195, -.400], [0, .150, -.470], [0, .110, -.545]], tails: 3
};
function moleBody(b) {
  KIT.quadBones(b, ML);
  b.with({ res: .0175, k: .055 }, () => {
    b.ell('chest', [0, .235, .100], [.142, .138, .175], { tag: 'trunk' }); b.cap(['body', 'hips'], [0, .225, .0], [0, .220, -.200], .145, .132, { tag: 'trunk', flat: [[0, 1, 0], .95] }); b.ell('hips', [0, .205, -.230], [.120, .118, .110], { tag: 'rump' }); b.ell('body', [0, .325, .030], [.085, .055, .170], { tag: 'hump' });
    b.cap(['chest', 'head'], [0, .240, .170], [0, .232, .310], .120, .092, { tag: 'neck' }); b.tube('tail', ML.tail, [.028, .020, .014, .006], { k: .02, tag: 'tail', res: .0105, seg: 9 });
  });
  b.with({ res: .0095, k: .024, tag: 'head' }, () => { b.ell('head', [0, .240, .335], [.086, .078, .085], { k: .04 }); b.cap('head', [0, .225, .370], [0, .200, .470], .062, .034, { tag: 'snout', k: .03 }); b.ell('head', [0, .204, .492], [.030, .026, .020], { tag: 'nose', k: .008, res: .0070 }); b.cap('jaw', [0, .180, .330], [0, .160, .420], .040, .022, { tag: 'jaw', k: .010 }); });
  b.mirror(() => {
    b.with({ res: .0095, k: .022 }, () => {
      b.ell('head', [.052, .212, .355], [.040, .042, .050], { tag: 'cheek', k: .030 }); b.ell('ear', [.068, .306, .288], [.018, .022, .010], { tag: 'ear', k: .008, res: .0070 });
      // digging arm: a mass of shoulder on a short wrist
      b.ell('scap', [.098, .225, .150], [.055, .080, .078], { tag: 'arm', k: .035 }); b.cap(['hum', 'rad'], [.100, .195, .180], [.128, .160, .125], .052, .042, { tag: 'arm' }); b.cap('rad', [.126, .160, .125], [.120, .078, .165], .040, .030, { tag: 'arm' }); b.ell(['mc', 'pawF'], [.122, .042, .188], [.046, .026, .042], { tag: 'hand', k: .014, rot: [.1, .2, 0] });
      b.ell('fem', [.078, .185, -.175], [.050, .078, .078], { tag: 'leg', k: .035 }); b.cap(['fem', 'tib'], [.085, .190, -.150], [.098, .145, -.112], .048, .030, { tag: 'leg' }); b.cap('tib', [.098, .148, -.114], [.086, .064, -.214], .030, .018, { tag: 'leg' }); b.cap('mt', [.085, .058, -.216], [.085, .026, -.165], .018, .017, { tag: 'foot', k: .012 }); b.ell('pawH', [.086, .020, -.150], [.026, .015, .036], { tag: 'foot', k: .010 });
    });
    b.ball('head', [.0600, .2600, .3930], .0098, { mode: 'chitin', col: [.045, .030, .025], col2: [.420, .170, .060], rough: .08, em: .32, seg: 7, lod: 1, ao: false }); b.point('eye', [.0600, .2600, .3930]);
    // four shovel claws, worn pale at the edge; small claws behind
    for (let i = 0; i < 4; i++) { const a = -.50 + .34 * i, s = sin(a), c = cos(a), l = .074 + .020 * sin(PI * (i + .6) / 4); b.spike('pawF', [.122 + s * .036, .040, .194 + c * .032], [.122 + s * (.040 + l), .004, .194 + c * (.034 + l)], .0155, { mode: 'bone', col: [.260, .185, .115], col2: [.860, .760, .580], rough: .35, flat: [[cos(a), 0, -sin(a)], 1.35], bend: [0, .020, 0], pow: .55, seg: 7, sides: 7, lod: 2 }); }
    for (let i = 0; i < 4; i++) b.spike('pawH', [.070 + i * .0115, .020, -.124], [.066 + i * .0135, .002, -.090], .0058, { mode: 'bone', col: [.30, .22, .15], col2: [.75, .65, .48], bend: [0, .007, 0], seg: 4, sides: 5, lod: 0 });
    b.spike('head', [.0095, .1900, .4620], [.0065, .1240, .4720], .0105, { mode: 'bone', col: [.760, .560, .220], col2: [.900, .780, .480], rough: .22, bend: [0, .004, .018], flat: [[0, 0, 1], .7], pow: .35, seg: 6, sides: 7, lod: 2 }); b.spike('jaw', [.0075, .1600, .4180], [.0055, .1960, .4520], .0080, { mode: 'bone', col: [.700, .500, .200], col2: [.880, .760, .460], rough: .22, flat: [[0, 0, 1], .7], pow: .4, seg: 5, sides: 6, lod: 1 });
    for (let i = 0; i < 8; i++) b.rod('head', [[.022 + (i % 2) * .006, .206 - (i % 4) * .006, .455 - (i >> 1) * .008], [.075 + i * .003, .212 - (i % 4) * .014, .465 - i * .004], [.125 + i * .003, .190 - (i % 4) * .022, .445 - i * .006]], [.0010, .0008, .0001], { mode: 'hair', col: [.72, .66, .54], col2: [.85, .80, .70], sides: 3, seg: 6, lod: 0, ao: false });
  });
  // mud crust and what still grows in it
  const hit = b.toSkin(); let i = 0; for (const [z, k, am, bn] of [[.150, 4, 1.05, 'chest'], [.075, 5, 1.20, 'chest'], [.000, 5, 1.20, 'body'], [-.080, 5, 1.10, 'body'], [-.165, 4, .95, 'hips'], [-.240, 3, .70, 'hips']]) for (let j = 0; j < k; j++, i++) { const a = ((j + .5) / k - .5) * 2 * am + (hash(i) - .5) * .12, c = slab(b, hit, bn, [0, .24, z + (hash(i + 9) - .5) * .02], [sin(a), cos(a), 0], .046 + .014 * hash(i + 3), .017 + .014 * hash(i + 7), i + 11, mix(WET, MUD, .5 + .4 * hash(i)), mix(MUD, MUD2, hash(i + 2)));
    if (hash(i + 21) > .42) tuft(b, bn, [c.p[0] + c.n[0] * .02, c.p[1] + c.n[1] * .02, c.p[2] + c.n[2] * .02], c.n, hash(i + 4) > .5 ? 5 : 4, .10 + .05 * hash(i + 6), .0042, i * 17, hash(i + 31) > .45 ? { back: .5, droop: .9, look: { col: [.480, .380, .240], col2: [.680, .580, .400] } } : { back: .35, droop: .45, look: { col: [.170, .270, .080], col2: [.420, .500, .170] } }); }
}
function moleCoat(v) {
  const n = v.fbm(11, 3), n2 = v.fbm(38, 5), up = sst(-.3, .5, v.ny), y = v.y; v.base([.330, .235, .160]).mix([.215, .150, .105], up * .7).mix([.560, .440, .310], sst(.1, -.6, v.ny) * .6).mix([.420, .310, .210], (n - .4) * .7); v.fur = .024 + .010 * n; v.lean = .72; v.tip = .45; v.rough = .75;
  v.mix(MUD, sst(.17, .05, y + (n2 - .5) * .10) * .75).mix(WET, v.w('hump') * .5);
  const hd = v.w('head') + v.w('snout') + v.w('cheek') + v.w('jaw'); if (hd > .3) { v.fur = lerp(.018, .006, v.w('snout')); v.mix([.480, .360, .250], v.w('cheek') * .6).mix([.13, .09, .07], v.near('eye', .012, .030) * .7); }
  if (v.w('nose') > .4) { v.base([.620, .330, .310]).mix([.42, .20, .19], n2 * .6); v.fur = 0; v.mode = 'skin'; v.rough = .35; } if (v.w('ear') > .4) { v.mix([.52, .32, .27], .7); v.fur = .004; }
  const h = v.w('hand') + v.w('foot'); if (h > .35) { v.base([.540, .340, .290]).mix(MUD, sst(.3, .7, n2) * .7); v.fur = .002; v.mode = h > .6 ? 'pebble' : 'fur'; v.rough = .6; } if (v.w('tail') > .5) { v.base([.500, .330, .280]).mix(MUD, n * .6); v.fur = .003; v.mode = 'pebble'; v.rough = .6; } if (v.w('arm') > .3) v.fur *= .6;
}
const MG = { walk: .9, trot: 2.2, h: .23, rr: .12, lift: .055, stride: .50, bounce: .7, flex: .5, sway: 1.1, look: .6, tail: 1, crouch: .20, jaw: .55, lunge: .8 };
function molePose(r, A, e) {
  const B = r.B, k = A.ak, pl = A.pull, ht = A.hit, d = A.die, t = A.t + (e.seed || 0) * 5, s = r.st, dig = clamp(e.burrow || 0, 0, 1), up = k === 'slam', di = k === 'burrow' || dig > .02;
  AN.quad(r, A, e, MG);
  if (di && !up) {      // nose down, hands throwing earth outwards in turn
    const w = max(pl, dig), q = sst(0, .4, w), ph = t * 15; r.rot(B.body, .50 * q, 0, .05 * sin(ph) * q); r.rot(B.neck, .20 * q, 0, 0); r.rot(B.head, .10 * q + .08 * sin(ph * 2) * q, 0, 0); r.mov(B.body, 0, .03 * q, 0); for (let i = 0; i < 4; i++) { const L = r.legs[i]; if (!L.front) continue; const c = sin(ph + (L.side > 0 ? 0 : PI)); L.tx += L.side * (.05 + .05 * c) * q; L.ty += (.05 + .055 * cos(ph + (L.side > 0 ? 0 : PI))) * q; L.tz += .07 * c * q; L.lp += .5 * c * q; L.fp += .8 * c * q; }
  } else if (up) {      // out of the ground: up on the hind legs, arms wide, then both hands slam down
    const P = r.spring(max(pl, 0), 5, .8), Q = r.spring(ht, 7, .7); r.rot(B.body, -.75 * P * (1 - Q) - .55 * Q + .55 * sst(.5, 1, Q), 0, 0); r.mov(B.body, 0, .10 * P + .05 * Q, 0); r.rot(B.head, .35 * P - .2 * Q, 0, 0); r.rot(B.jaw, .5 * max(P, Q), 0, 0); for (let i = 0; i < 4; i++) { const L = r.legs[i]; if (!L.front) continue; L.ty += .26 * P * (1 - .6 * Q); L.tx += L.side * .07 * P; L.tz += .10 * Q; L.lp += -.6 * P; L.fp += -.5 * P; }
  } else {
    AN.hunter(r, A, e, MG); const sn = e.aggro ? 0 : sst(.62, .7, fr(t / 7)) * sst(.98, .9, fr(t / 7)) * (1 - (s.run || 0)); r.rot(B.head, sn * (.25 + .08 * sin(t * 17)), sn * .3 * sin(t * 2), 0); r.rot(B.neck, sn * .3, 0, 0);
  }
  AN.hunterFeet(r, A, e, MG); r.scl(B.chest, 1 + .02 * A.br, 1 + .025 * A.br, 1); if (A.fl > 0) r.rot(B.body, 0, 0, A.fl * .2);
}
KIT.register('pestmole', { tris: [8600, 2500, 700], resK: 1, furMax: .036, tipCol: [.66, .54, .40], tipAmt: .5, sheen: .5, strand: 1.2, furFreq: 30, wet: .4, aoR: .07, thinR: .014, tailR: .02, lazy: true, lodK: 1.05, variants: { '': {} }, scale: 1, body: moleBody, coat: moleCoat, pose: molePose, keep: (x, y, z) => z > .36 ? 1.5 : 0 });

// ===============================================================================================================
// 裂畦泥豬 — the boar's skeleton and gait under slabs of cracked paddy mud, reeds and rice stubble on its back
// ===============================================================================================================
const BD = KIT.defs.boar;
function boarBody(b) {
  BD.body(b); const hit = b.toSkin(); let i = 0;
  const rows = [[.50, 5, .85, 'neck', .66], [.36, 7, 1.15, 'chest', .62], [.21, 8, 1.45, 'chest', .60], [.06, 8, 1.55, 'body', .56], [-.10, 8, 1.55, 'body', .54], [-.26, 7, 1.45, 'body', .55], [-.42, 7, 1.35, 'hips', .57], [-.55, 5, 1.05, 'hips', .58]];
  for (const [z, k, am, bn, y] of rows) for (let j = 0; j < k; j++, i++) { const a = ((j + .5) / k - .5) * 2 * am + (hash(i + 2) - .5) * .10, zz = z + (hash(i + 9) - .5) * .05, R = .086 + .020 * hash(i + 3), dry = hash(i + 5); if (hash(i + 77) < .10) continue; const c = slab(b, hit, bn, [0, y, zz], [sin(a), cos(a), 0], R, .021 + .016 * hash(i + 7), i + 131, mix(WET, MUD, .35 + .5 * dry), mix(MUD, MUD2, dry));
    if (abs(a) < .55 && hash(i + 41) > .35) reeds(b, bn, c, i); else if (hash(i + 43) > .62) tuft(b, bn, c.p, c.n, 5, .15, .0065, i * 13, { back: .4, droop: .5, look: { col: [.420, .350, .150], col2: STRAW } }); }
  // mud on brow and cheeks, rice straw caught on the tusks
  for (const [x, y, z, R] of [[.0, .78, .70, .055], [.05, .76, .64, .050], [-.05, .755, .65, .052], [.02, .70, .79, .040], [-.025, .665, .85, .034]]) slab(b, hit, 'head', [x, y - .12, z - .02], norm3([x * 1.5, 1, .25]), R * 1.15, .013, i++ + 300, MUD, MUD2);
  b.mirror(() => { for (let q = 0; q < 4; q++) { const a = hash(q + 60) - .5; b.strip('jaw', [[.082, .535 + q * .012, .860], [.110 + .02 * q, .500, .880 + .03 * a], [.120 + .03 * q, .420 - .02 * q, .885 + .05 * a]], [.0040, .0048, .0006], [.2, .3, 1], { mode: 'leaf', col: HUSK, col2: STRAW, seg: 5, cup: .3, lod: 1, ao: false }); } });
}
function reeds(b, bn, c, seed) {
  const p = c.p, n = 3 + Math.floor(hash(seed + 1) * 3); for (let i = 0; i < n; i++) { const h = .26 + .26 * hash(seed * 3 + i), a = (hash(seed + i * 5) - .5) * .9, bk = -.25 - .45 * hash(seed + i * 9), x0 = p[0] + (hash(seed + i) - .5) * .05, z0 = p[2] + (hash(seed + i * 2) - .5) * .05, y0 = p[1], P = [[x0, y0 - .02, z0], [x0 + a * h * .2, y0 + h * .45, z0 + bk * h * .22], [x0 + a * h * .5, y0 + h * .85, z0 + bk * h * .6], [x0 + a * h * .9, y0 + h, z0 + bk * h * 1.1]];
    if (i === 0) { const Q = P.slice(0, 3); b.rod(bn, Q, [.0052, .0042, .0030], { mode: 'bamboo', col: [.360, .330, .150], col2: STRAW, sides: 5, seg: 6, lod: 2, ao: false }); const t = Q[2]; b.spike(bn, [t[0], t[1] - .010, t[2]], [t[0] + a * .05, t[1] + .100, t[2] + bk * .07], .0125, { mode: 'hair', col: [.210, .120, .065], col2: [.480, .330, .190], pow: .28, seg: 6, sides: 7, lod: 2, ao: false }); }      // a cattail
    else b.strip(bn, P, [.0080, .0098, .0066, .0008], [cos(seed + i), 0, sin(seed + i)], { mode: 'leaf', col: [.250, .290, .100], col2: hash(seed + i) > .4 ? STRAW : [.420, .460, .180], cup: .35, seg: 7, rough: .7, lod: i < 3 ? 2 : 1, ao: false }); }
}
const PIG = { back: [.150, .108, .078], mid: [.255, .185, .130], tan: [.370, .280, .200], pale: [.460, .370, .280], skin: [.300, .195, .165] };
KIT.register('pestboar', as({}, BD, {
  tris: [12500, 3400, 850], resK: 1.8, lazy: true, lodK: 1.05, tipAmt: .35, body: boarBody, variants: { '': PIG }, scale: 1.2,
  coat(v, V) { BD.coat(v, V); const n = v.fbm(8, 9), n2 = v.fbm(26, 4), w = sst(.56, .30, v.y + (n - .5) * .22), top = sst(.0, .6, v.ny) * sst(.76, .62, v.z); v.mix(mix(MUD, MUD2, sst(.35, .7, n2) * .6), clamp(w * .9 + top * .7 + sst(.45, .65, n) * .5, 0, 1)).mix(WET, sst(.22, .06, v.y) * .75 + (n2 - .5) * .3); v.fur *= 1 - .55 * max(w, top * .8); v.tip *= 1 - .8 * max(w, top); v.rough = .8;
    const cr = sst(-.25, .20, v.ny + (n - .5) * .5) * sst(.68, .58, v.z) * sst(.42, .56, v.y); if (cr > .05) { const e = Math.abs(((v.fbm(5, 21) * 5) % 1) - .5); v.fur = lerp(v.fur, .004, cr); v.pat *= 1 - cr; v.mix(MUD, cr * .8).mix(WET, sst(.10, .02, e) * cr * .8); v.lean = .9; } },
  pose(r, A, e) {
    // slam: rears and drives both forefeet into the field; everything else as the wild boar
    if (A.ak === 'slam' && (A.pull > 0 || A.hit > 0) && !(A.die > 0)) { const q = A.pull, h = A.hit, a0 = A.pull, a1 = A.hit; A.pull = 0; A.hit = 0; BD.pose(r, A, e); A.pull = a0; A.hit = a1; const u = q * (1 - h), w = sst(0, .5, h) * (1 - sst(.75, 1, h) * .5); r.rot(r.B.body, -.42 * u + .10 * w, 0, 0); r.mov(r.B.body, 0, .16 * u - .05 * w, -.04 * u + .05 * w); r.rot(r.B.neck, -.15 * u + .35 * w, 0, 0); r.rot(r.B.head, .25 * u + .1 * w, 0, 0); r.rot(r.B.jaw, .3 * max(u, w), 0, 0); for (const L of r.legs) if (L.front) { L.ty += .36 * u; L.tz += .10 * u + .06 * w; L.lp += .7 * u; L.fp += .9 * u; } }
    else BD.pose(r, A, e);
  }
}));
