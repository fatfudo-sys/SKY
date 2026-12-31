// 38-perfmodel.js — 一鍵測效能: the decisions, without page, GL or storage (tools/test-perfpick.mjs runs this file in Node). The test itself and the panels: 80-p-perfpick.js.
// Which device this is, what a preset costs on it, which preset a weight gets. docs/modules/perfpick.md
const XX = window.XX; if (!XX) return;
// ---- presets: complete values of the six picture settings. A row that is not named follows 畫質; the governor is always on. 極 itself is never here: nothing would catch a mistake
const U = 'ultra', P = {
  X2: { n: '高＋極細節', q: 'high', f: 'off', g: { grass: U, leaf: U, water: U } }, X1: { n: '高＋極細節・升頻品質', q: 'high', f: 'quality', g: { leaf: U, water: U } },
  H3: { n: '高', q: 'high', f: 'off' }, H2: { n: '高・解析度 85%', q: 'high', f: 'off', r: .85 }, H1: { n: '高・升頻品質', q: 'high', f: 'quality' }, H0: { n: '高・升頻平衡', q: 'high', f: 'balanced' },
  M3: { n: '中', q: 'med', f: 'off' }, M2: { n: '中・升頻品質', q: 'med', f: 'quality' }, M1: { n: '中・升頻平衡', q: 'med', f: 'balanced' }, M0: { n: '中・材質從簡・升頻平衡', q: 'med', f: 'balanced', g: { leaf: 'low', mat: 'low' } },
  L3: { n: '低', q: 'low', f: 'off' }, L2: { n: '低・升頻品質', q: 'low', f: 'quality' }, L1: { n: '低・升頻平衡', q: 'low', f: 'balanced' }, L0: { n: '低・升頻效能', q: 'low', f: 'perf' }
}, ORD = ['X2', 'H3', 'H2', 'X1', 'H1', 'H0', 'M3', 'M2', 'M1', 'M0', 'L3', 'L2', 'L1', 'L0'];      // the best picture first
// small devices: 高 with the textures of 中 (about 140 MB less)
const SMALL = { H1: { leaf: 'med', mat: 'med' }, H0: { leaf: 'med', mat: 'med' } };
const preset = (k, caps) => { const p = P[k]; return caps && caps.small && SMALL[k] ? Object.assign({}, p, { g: SMALL[k] }) : p; };
// what goes into the save: absent = default, exactly as if the player had never touched it
function values(k, caps, fpsT) { const p = preset(k, caps), o = { quality: p.q, dynRes: true }; if (p.f !== 'off') o.fsr = p.f; if (p.r) o.rscale = p.r; if (p.g) o.gq = Object.assign({}, p.g); if (fpsT && fpsT !== 60) o.fpsT = fpsT; return o; }

// ---- rendered size: the same sums as resize() and fsrResize() in engine.html (the test compares the two)
const QD = { low: .75, med: 1, high: 1.25 }, PB = { low: 1, med: 2.6, high: 3.7 }, FK = { off: 1, quality: .77, balanced: .67, perf: .5 };
function size(w, h, D, touch, q, f, rs) {
  const css = Math.max(1, w * h), B = PB[q] * 1e6, Qd = QD[q], dpr = Math.min(D || 1, touch ? 1.5 : 2), sc = Math.min(1, rs || 1), k = FK[f || 'off']; let d = dpr * Qd;
  if (css * d * d > B) d = Math.max(Math.min(d, Qd), Math.sqrt(B / css));
  if (k < 1) {
    let dO = Math.min(dpr, Math.sqrt(8.7e6 / css)), di = dO * k; if (css * di * di > B) di = Math.sqrt(B / css); di = Math.min(di, d); dO = Math.min(dO, di / .4); dO = Math.round(dO * 32) / 32; di = Math.min(di, dO * k);
    di *= sc; di = Math.max(di, dO * Math.min(.45, k * .7)); di = Math.round(di * 64) / 64;
    const ow = Math.max(320, Math.floor(w * dO)), oh = Math.max(200, Math.floor(h * dO)), rw = Math.min(ow, Math.max(256, Math.floor(w * di))); return { w: rw, h: Math.min(oh, Math.max(1, Math.round(rw * oh / ow))), ow, oh };
  }
  d = Math.round(d * 32) / 32; d = Math.max(d * sc, Math.min(1, 256 / w), Math.min(1, 160 / h)); const rw = Math.max(1, Math.floor(w * d)), rh = Math.max(1, Math.floor(h * d)); return { w: rw, h: rh, ow: rw, oh: rh };
}

// ---- cost. A = fixed ms (geometry), B = ms per million pixels, both at 中 in the title view. HEAVY: 青州街市 and night fights against that view; the ordinary place is 1.3 times lighter
const QA = { low: .55, med: 1, high: 1.35 }, QB = { low: .38, med: 1, high: 1.22 }, HEAVY = 1.5, EASY = 1.3, JS_HEAVY = 1.7;
function cost(p, m, scr) {
  const s = size(scr.w, scr.h, scr.dpr, scr.touch, p.q, p.f, p.r), px = s.w * s.h / 1e6, g = p.g || {}; let a = QA[p.q], b = QB[p.q];
  if (g.mat === 'low') { b = .5; a -= .05; } if (g.leaf === 'low') a -= .05; if (g.leaf === U) a += .15; if (g.water === U) { a += .1; b += .05; } if (g.grass === U) a += .6;
  return { ms: a * m.A + b * m.B * px + (p.f && p.f !== 'off' ? .04 * m.B * s.ow * s.oh / 1e6 / HEAVY : 0), px, s };      // ms: in the title view
}
// two sizes measured at one level → A and B at 中
function fit(q, small, big) {
  let B = big.px > small.px * 1.05 ? (big.ms - small.ms) / (big.px - small.px) : 0; const lo = .25 * big.ms / big.px; if (!(B > lo)) B = lo; if (B * big.px > big.ms) B = big.ms / big.px;
  return { A: Math.max(0, big.ms - B * big.px) / QA[q], B: B / QB[q] };
}

// ---- which device
const RE = { soft: /swiftshader|llvmpipe|software|basic render/i, arcDis: /Arc(\(TM\))?\s+[AB]\d{3}/i, igVega: /Vega (3|6|7|8|9|10|11)\b/i, disc: /NVIDIA|GeForce|\bRTX\b|\bGTX\b|Quadro|Radeon(\(TM\))? (RX|Pro|HD) /i, strong: /80[56]0S|8[89]0M|7[68]0M|Apple M\d/i,
  integ: /Vega|Radeon(\(TM\))? (Graphics|\d{3}M)|Iris|UHD|HD Graphics|Intel.*Arc|Intel/i, mobile: /Adreno|Mali|Xclipse|PowerVR|Immortalis/i };
const cleanGpu = s => String(s || '').replace(/^ANGLE \((.*)\).*$/, '$1').replace(/^([^,]+), \1/, '$1').replace(/^[^,]+, ANGLE Metal Renderer: /, '').replace(/\s*(Direct3D\w*|vs_\d_\d|ps_\d_\d|OpenGL.*|, Unspecified Version|\(0x[0-9a-f]+\)|, or similar|D3D11|\(TM\)|\(R\))/gi, '').replace(/[,\s]+$/, '').trim();
function gpuKind(name) { const s = String(name || ''); if (RE.soft.test(s)) return 'soft'; if (!s || /or similar/i.test(s) || /^Apple GPU$|Apple GPU/i.test(s)) return 'unknown'; if (RE.igVega.test(s)) return 'integrated'; return RE.arcDis.test(s) || RE.disc.test(s) ? 'discrete' : RE.strong.test(s) ? 'strong' : RE.mobile.test(s) ? 'mobile' : RE.integ.test(s) ? 'integrated' : 'unknown'; }
const deskScr = w => w <= 1600 ? '720' : w <= 2100 ? '1080' : w <= 3500 ? '2K' : '4K';
// e = { ua, platform, touch (maxTouchPoints), sw, sh (screen, CSS px), dpr, mem, gpu, tex } → kind, the profile without a measurement, what may be used
function classify(e) {
  const ua = e.ua || '', sh = Math.min(e.sw, e.sh), lg = Math.max(e.sw, e.sh), gk = gpuKind(e.gpu), fakeMac = /Mac/.test(e.platform || '') && e.touch > 1, d = { gpuKind: gk, gpu: gk === 'unknown' ? '' : cleanGpu(e.gpu), mem: e.mem || 0 };
  if (/iPhone|iPod/.test(ua) || fakeMac && sh < 500) d.kind = 'iphone';
  else if (/iPad/.test(ua) || fakeMac) d.kind = sh <= 750 ? 'ipadMini' : sh < 1000 ? 'ipad' : 'ipadPro';
  else if (/Android/.test(ua)) d.kind = sh < 600 ? 'android' : 'androidTab';
  else if (/Mac/.test(e.platform || '') || /Macintosh/.test(ua)) d.kind = 'mac'; else d.kind = 'pc';
  const px = Math.round(lg * (e.dpr || 1)); d.scr = deskScr(px); d.px = [px, Math.round(sh * (e.dpr || 1))]; d.touch = d.kind !== 'pc' && d.kind !== 'mac'; if (d.kind === 'pc' && gk === 'mobile') d.gpuKind = 'integrated'; d.small = d.kind === 'pc' && e.touch > 0 && lg <= 1400;      // a hand-held PC has a small touch screen
  d.caps = caps(d, e); d.id = profileOf(d); d.name = nameOf(d); return d;
}
// memory and safety: which presets may be offered at all
function caps(d, e) {
  const weak = (d.kind === 'android' || d.kind === 'androidTab') && d.mem > 0 && d.mem <= 4, small = d.touch && d.kind !== 'ipadPro', X = d.gpuKind === 'discrete' && (!d.mem || d.mem >= 8) && (!e.tex || e.tex >= 8192);
  const no = weak ? /^[XH]|M3/ : d.kind === 'pc' || d.kind === 'mac' ? X ? /^$/ : /^X/ : d.kind === 'ipadPro' ? /^X|H3/ : /^X|H[23]/;
  return { small, weak, no, ok: k => !no.test(k) };
}
// ---- profiles: B = assumed speed, s = an ordinary screen of that kind. The table of the page comes from solve() with these numbers
const PR = [
  { id: 'dt4k', g: '桌機', n: '高配獨顯 4K', B: 1.4, hz: 120, s: [2560, 1440, 1.5], c: 'all' }, { id: 'dt2k', g: '桌機', n: '高配獨顯 2K', B: 1.4, hz: 144, s: [2560, 1440, 1], c: 'all' },
  { id: 'dt1080', g: '桌機', n: '低配獨顯 1080', B: 8, hz: 60, s: [1920, 1080, 1] }, { id: 'ig2k', g: '桌機', n: '強內顯', B: 3.3, hz: 60, s: [2560, 1440, 1] }, { id: 'mac', g: '桌機', n: 'Mac', B: 6, hz: 60, s: [3440, 1440, 1] },
  { id: 'nb1080', g: '筆電', n: '筆電內顯 1080', B: 16, hz: 60, s: [1536, 864, 1.25] }, { id: 'nb720', g: '筆電', n: '筆電內顯 720', B: 20, hz: 60, s: [1280, 720, 1] }, { id: 'hand', g: '筆電', n: '掌機', B: 7, hz: 120, s: [1280, 720, 1.5] },
  { id: 'ipadMini', g: '平板', n: 'iPad mini', B: 12, hz: 60, s: [1133, 744, 2], t: 1, c: 'mini' }, { id: 'ipad', g: '平板', n: 'iPad 9–11 吋', B: 10, hz: 60, s: [1180, 820, 2], t: 1, c: 'tab' }, { id: 'ipadPro', g: '平板', n: 'iPad 12–13 吋', B: 6.5, hz: 120, s: [1366, 1024, 2], t: 1, c: 'pro' }, { id: 'andTab', g: '平板', n: 'Android 平板', B: 14, hz: 60, s: [1280, 800, 2], t: 1, c: 'tab' },
  { id: 'iphone', g: '手機', n: 'iPhone', B: 11, hz: 60, s: [844, 390, 3], t: 1, c: 'mini' }, { id: 'andHi', g: '手機', n: 'Android 高階', B: 9, hz: 120, s: [915, 412, 3.5], t: 1, c: 'mini' }, { id: 'andMid', g: '手機', n: 'Android 中階', B: 18, hz: 90, s: [892, 412, 2.6], t: 1, c: 'mini' }, { id: 'andLo', g: '手機', n: 'Android 入門', B: 40, hz: 60, s: [800, 360, 2], t: 1, c: 'weak' }
], PID = {}; for (const p of PR) PID[p.id] = p;
const CP = { all: { no: /^$/ }, noX: { no: /^X/ }, pro: { no: /^X|H3/ }, tab: { no: /^X|H[23]/, small: true }, mini: { no: /^X|H[23]/, small: true }, weak: { no: /^[XH]|M3/, small: true, weak: true } }; for (const k in CP) { const c = CP[k]; c.ok = p => !c.no.test(p); }
const FAST = /RTX (20[78]0|[3-9]0[6-9]0|A[4-6]\d{3}|[4-6]000)|GTX 1080|RX (6[6-9]|7[6-9]|9\d)\d{2}|Arc\s+(A7|B)\d+/i;      // by name alone, until there is a measurement
// d = classify(); B = measured, or nothing. The measurement decides 高配 or 低配, 高階 or 入門; the name only says what kind of chip it is
function profileOf(d, B) {
  const k = d.kind, big = d.scr === '4K' ? 'dt4k' : 'dt2k';
  if (k === 'iphone' || k === 'ipadMini' || k === 'ipad' || k === 'ipadPro' || k === 'mac') return k; if (k === 'androidTab') return 'andTab';
  if (k === 'android') return B ? B <= 12 ? 'andHi' : B <= 27 ? 'andMid' : 'andLo' : d.mem && d.mem <= 4 ? 'andLo' : 'andMid';
  if (d.small && (d.gpuKind === 'strong' || d.gpuKind === 'integrated' && B && B <= 12)) return 'hand'; const nb = d.scr === '720' ? 'nb720' : 'nb1080';
  if (d.gpuKind === 'discrete') return B ? B <= 2.6 ? big : 'dt1080' : FAST.test(d.gpu) ? big : 'dt1080';
  if (d.gpuKind === 'strong') return 'ig2k'; if (d.gpuKind === 'integrated') return nb;
  return B ? B <= 2.6 ? big : B <= 5 ? 'ig2k' : B <= 12 ? 'dt1080' : nb : nb;      // no name: speed alone; without a measurement the careful end
}
function nameOf(d, B) {
  const id = profileOf(d, B); if (d.kind !== 'pc') return d.kind === 'mac' ? 'Mac ' + d.scr : PID[id].n; if (id === 'hand') return '掌機';
  const g = d.gpuKind; return (g === 'discrete' ? id === 'dt1080' ? '低配獨顯' : '高配獨顯' : g === 'strong' ? '強內顯' : g === 'integrated' ? '筆電內顯' : !B ? '未知顯示卡' : B <= 2.6 ? '高速顯示卡' : B <= 12 ? '中階顯示卡' : '入門顯示卡') + ' ' + d.scr;
}

// ---- the choice. m = { A, B, js }, scr = { w, h, dpr, touch }, hz = screen. A weight allows so many ms per frame in a heavy place; the first preset that fits is taken
const WT = { pic: '畫質', bal: '平衡', fast: '順暢' }, HZ = [30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 180, 240];
const snapHz = ms => { const f = 1000 / ms; let b = 60, bd = 9; for (const h of HZ) { const d = Math.abs(Math.log(f / h)); if (d < bd) { bd = d; b = h; } } return b; };
const PASS = { pic: [[28, 'X2', 'L2', 30], [33, 'L3', 'L1', 30]], bal: [[16, 'X2', 'L2', 60], [22, 'L3', 'L1', 60]], fast: [[7.5, 'H1', 'L2', 120], [10, 'H1', 'L2', 90], [12.5, 'H1', 'L2', 60], [16, 'L3', 'L1', 60]] };
// ROOM: at so few ms in a heavy place a lighter picture would bring nothing. Power saving on a phone (30 Hz) passes: 60 is saved, only the rate shown is held at 30
const ROOM = 10, target = (f, hz, touch) => touch && hz <= 31 ? f : Math.min(f, hz);
const heavyJs = js => js ? js * JS_HEAVY + 2 : 0, budget = (T, js) => Math.max(T, Math.min(heavyJs(js), 28));
function frames(ms, js, hz) { const f = (g, j) => 1000 / Math.max(g, j, 1000 / hz); return { easy: Math.round(f(ms * HEAVY / EASY, js ? js + 1 : 0)), heavy: Math.round(f(ms * HEAVY, heavyJs(js))) }; }
function solve(w, m, scr, hz, cp) {
  const c = pick(w, m, scr, hz, cp); if (w !== 'fast' || c.cpu || c.ms * HEAVY <= ROOM) return c; const b = pick('bal', m, scr, hz, cp); if (b.fpsT !== c.fpsT || c.ms <= b.ms * .95) return c;
  // 順暢 would be (nearly) the same as 平衡: one step lighter, where there is one
  for (let i = ORD.indexOf(c.k) + 1; i < ORD.length; i++) { const k = ORD[i]; if (!cp.ok(k)) continue; const x = cost(preset(k, cp), m, scr); if (x.ms <= b.ms * .95) return Object.assign({}, c, { k, ms: x.ms, px: x.px, s: x.s, fps: frames(x.ms, m.js || 0, hz) }); } return c;
}
function pick(w, m, scr, hz, cp) {
  const js = m.js || 0, jsH = heavyJs(js), at = k => cost(preset(k, cp), m, scr), L3 = at('L3').px;
  const out = (k, c, T, f, lim) => ({ k, w, ms: c.ms, px: c.px, s: c.s, T, fpsT: target(f, hz, scr.touch), cpu: jsH > Math.max(T, c.ms * HEAVY), lim, fps: frames(c.ms, js, hz) });
  for (const [T, a, b, f] of PASS[w]) {
    if (f > 60 && (hz < f * .96 || jsH > T * 1.15)) continue; const lim = budget(T, js);      // when the script is slower than that, a poorer picture would not help
    for (let i = ORD.indexOf(a); i <= ORD.indexOf(b); i++) {
      const k = ORD[i]; if (!cp.ok(k)) continue; const c = at(k); if (k === 'L2' && c.px > .8 * L3 || c.ms * HEAVY > lim) continue;
      return out(k, c, T, f, lim);
    }
  }
  // nothing fits: the cheapest of all; on a tie (small screens: 升頻 costs what it saves) the better picture
  const L = ORD.filter(k => k[0] === 'L' && cp.ok(k)).map(k => [k, at(k)]), mn = Math.min(...L.map(a => a[1].ms)), [k, c] = L.find(a => a[1].ms <= mn * 1.01); return out(k, c, 1e9, w === 'pic' ? 30 : 60, 1e9);
}
const profile = (id, w, cp) => { const p = PID[id], own = CP[p.c || 'noX'], both = cp ? { ok: k => own.ok(k) && cp.ok(k), small: own.small || cp.small } : own; return solve(w, { A: p.B * .35, B: p.B, js: 0 }, { w: p.s[0], h: p.s[1], dpr: p.s[2], touch: !!p.t }, p.hz, both); };
// are these saved values the ones of a preset?
const same = (o, v) => { const n = x => JSON.stringify([x.quality || null, !x.fsr || x.fsr === 'off' ? null : x.fsr, x.rscale == null ? null : +x.rscale, ['grass', 'leaf', 'water', 'mat'].map(g => x.gq && x.gq[g] || null), x.dynRes !== false, x.fpsT || 60]); return n(o || {}) === n(v || {}); };
XX.perfModel = { presets: P, order: ORD, profiles: PR, byId: PID, weights: WT, ROOM, target, HEAVY, EASY, preset, values, size, cost, fit, classify, gpuKind, cleanGpu, profileOf, nameOf, snapHz, solve, budget, frames, profile, same };
