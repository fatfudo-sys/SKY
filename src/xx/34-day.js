// 34-day.js — 雲夢仙途 the clock: one in-game day = 60 real minutes, sun / moon geometry of Shanghai in midsummer.
// Public API: XX.day (docs/modules/day.md). S.tod stays the clock (hours 0..24); everything that needs "is it night?" asks here.
//   · World axes (minimap, docs/modules/world.md): +z = north, −x = east. The sun rises ENE (≈ 04:51), culminates at 82° in the south
//     (≈ 11:57) and sets WNW (≈ 19:02).
//   · Online (a 仙門連線 save, or XX.mp.online()): the hour comes from the wall clock (server-corrected), identical for everybody: real minute m of the hour
//     → m·0.4 o'clock (xx:00 = 子時 00:00, xx:30 = 正午). set() is refused there, so nobody can desync the others.
//   · Offline: the clock runs from where it is; set() (sleep, story) moves it and it keeps running. The hour is kept in the save.
//   · hold(true) freezes it (debug.setTod, the fixed hours of the 畫面 settings, the creator's light preview).
const XX = window.XX;
if (!XX || XX.game === false) return;
const DEG = Math.PI / 180, H24 = 24, SEC = 3600;             // SEC = real seconds per in-game day
const LAT = 31.2 * DEG, DEC = 23.43 * DEG, NOON = 11.942;     // solar noon on the clock (longitude + equation of time)
const MDEC = -13 * DEG;                                      // the midsummer (near-)full moon runs low in the south
const mod = (x, m) => ((x % m) + m) % m;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const D = XX.day = {
  held: false, n: 0, SEC, NOON,
  // events in clock hours for a sun altitude (degrees): [morning, evening]
  cross(altDeg) { const c = (Math.sin(altDeg * DEG) - Math.sin(LAT) * Math.sin(DEC)) / (Math.cos(LAT) * Math.cos(DEC)), h = Math.acos(clamp(c, -1, 1)) / DEG / 15; return [NOON - h, NOON + h]; }
};
[D.rise, D.set_] = D.cross(-.833);                            // upper limb on the horizon, refraction included
[D.dawn, D.dusk] = D.cross(-6);                               // civil twilight
[D.dayFrom, D.nightFrom] = D.cross(-3.6);                     // gameplay night (≈ 19:18 – 04:35): street lamps on, night folk out
D.dayLen = D.set_ - D.rise;

// ---- sun and moon -----------------------------------------------------------------------------------
// out = unit vector towards the body, y = sin(altitude) with refraction near the horizon
function body(dec, ha, out) {
  const sd = Math.sin(dec), cd = Math.cos(dec), ch = Math.cos(ha), sh = Math.sin(ha), sl = Math.sin(LAT), cl = Math.cos(LAT);
  let up = sl * sd + cl * cd * ch; const north = cl * sd - sl * cd * ch, east = -cd * sh, h0 = Math.hypot(north, east) || 1e-6;
  const a = Math.asin(clamp(up, -1, 1)) / DEG;
  if (a > -2) { const r = .0167 / Math.tan((a + 7.31 / (a + 4.4)) * DEG) * sst(-2, -.9, a); up = Math.sin((a + r) * DEG); }
  const k = Math.sqrt(Math.max(1 - up * up, 0)) / h0;
  out[0] = -east * k; out[1] = up; out[2] = north * k; return out;
}
D.sunDir = (h, out) => body(DEC, (h - NOON) * 15 * DEG, out || [0, 0, 0]);
D.sunAlt = h => Math.asin(D.sunDir(h == null ? S.tod : h, TMP)[1]) / DEG;
const TMP = [0, 0, 0];
// 28 in-game days per lunation, counted continuously. The disc shows a crescent → full → crescent; the thin days around new moon are
// skipped so that every night has a moon, and it always stands roughly opposite the sun (± 1 h), so every night is lit.
D.lunar = () => mod((D.n + 9) + S.tod / 24 - .5, 28) / 28;    // 0 = young crescent, .5 = full, 1 = old crescent; ticks over at noon
D.moonDir = (h, out) => body(MDEC, (h - NOON - 12 - (D.lunar() - .5) * 2) * 15 * DEG, out || [0, 0, 0]);
D.moonPhase = () => (D.lunar() - .5) * 2 * 122 * DEG;              // phase angle: 0 = full, −/+ = waxing / waning, lit fraction (1 + cos) / 2 ≥ .23
D.isNight = h => { const t = h == null ? S.tod : mod(h, 24); return !(t >= D.dayFrom && t < D.nightFrom); };
D.nightK = h => { const a = D.sunAlt(h); return 1 - sst(-7.5, .5, a); };   // 0 day … 1 night (fireflies, glows)
D.dayK = h => sst(1, 11, D.sunAlt(h));                          // 0 … 1 with a usable sun (god rays …)

// ---- the clock --------------------------------------------------------------------------------------
let skew = 0, glide = null, saveT = 0, uiT = 0;
// a 仙門連線 character always lives on the shared clock, also while the connection is down
const online = () => { try { return !!((XX.save && XX.save.mode === 'mmog') || (XX.mp && XX.mp.online && XX.mp.online())); } catch (e) { return false; } };
D.online = online;
D.world = () => (Date.now() + skew) / 1000 / SEC;              // shared clock in days (integer part = shared day number)
const put = h => { h = mod(h, 24); S.tod = h; if ((uiT -= 1) < 0) { uiT = 30; const el = document.getElementById('tod'); if (el) el.value = h; } };
// move the clock. Returns false (and changes nothing) while the shared world clock rules.
D.set = function (h, force) {
  if (!isFinite(h)) return false;
  if (online() && !D.held && !force) return false;
  glide = null; put(+h); uiT = 0; XX.emit('todJump', S.tod); keep(true); return true;
};
D.hold = function (b) { D.held = b === undefined ? true : !!b; if (!D.held) glide = null; return D.held; };
D.snap = () => ({ h: S.tod, held: D.held, n: D.n });
D.restore = function (s) { if (!s) return; D.held = !!s.held; D.set(s.h, true); };
function keep(now) {     // the offline hour lives in the single-player save
  if (XX.state !== 'play' || online() || D.held || !XX.save || XX.save.mode !== 'single') return;
  if (now || saveT <= 0) { saveT = 45; try { XX.save.set('day', { h: +S.tod.toFixed(3), n: D.n }); } catch (e) { /* storage */ } }
}
function loadDay() { let d = null; try { d = XX.save && XX.save.get('day', null); } catch (e) { d = null; } if (d && isFinite(d.h)) { D.n = Math.max(0, d.n | 0); return +d.h; } return 7.2; }
D.newGame = () => { D.n = 0; };
D._step = function (raw) {
  if (D.held || !(raw > 0)) return;
  if (online()) {
    const w = D.world(), tgt = (w - Math.floor(w)) * 24, n = Math.floor(w); let d = mod(tgt - S.tod, 24);
    if (d > 23.7) d -= 24;                                     // a little ahead: ease back instead of running a whole day
    if (glide === null && Math.abs(d) < .05) { put(tgt); if (n !== D.n) { const step = n === D.n + 1; D.n = n; if (step) XX.emit('newDay', n); } return; }
    // joining (or waking a sleeping tab): the sky runs forward to the shared hour in about three seconds
    if (glide === null) glide = Math.max(Math.abs(d) / 3, .3);
    const s = Math.sign(d) * Math.min(Math.abs(d), glide * raw); put(S.tod + s); if (Math.abs(d - s) < 1e-3) { glide = null; D.n = n; }
    return;
  }
  glide = null;
  const h = S.tod + raw * 24 / SEC;
  if (h >= 24) { D.n++; put(h); XX.emit('newDay', D.n); } else put(h);
  saveT -= raw; keep(false);
};
let wasNight = null;
XX.tick.push(function dayTick(dt, raw) { if (!XX.paused) D._step(raw != null ? raw : dt); const n = D.isNight(); if (n !== wasNight) { const f = wasNight !== null; wasNight = n; if (f) XX.emit('nightChange', n); } });   // menus that pause the game freeze the clock too; online it catches up afterwards
XX.on('mpMessage', m => { if (m && m.t === 'welcome' && isFinite(m.serverTs)) { const k = m.serverTs - Date.now(); skew = Math.abs(k) > 1500 ? k : 0; } });
XX.on('saveModeChanged', () => { if (!D.held && !online()) D.set(loadDay(), true); });
S.todFlow = false; if (online()) { const w = D.world(); D.n = Math.floor(w); S.tod = (w - D.n) * 24; } else S.tod = loadDay();
{ // the engine's own day-flow stays off in game mode; debug.setTod sets the hour and holds the clock
  const dbg = XX.debug, old = dbg.setTod; dbg.setTod = function (h) { const r = old.call(dbg, h); D.held = true; XX.emit('todJump', r); return r; };
}
// ---- 時辰 --------------------------------------------------------------------------------------------
const SHI = '子丑寅卯辰巳午未申酉戌亥';
D.shi = h => SHI[Math.floor(mod((h == null ? S.tod : h) + 1, 24) / 2) % 12] + '時';
D.hhmm = h => { h = h == null ? S.tod : h; const m = Math.floor(mod(h, 24) * 60 + 1e-6); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
D.text = h => D.shi(h) + ' ' + D.hhmm(h);
