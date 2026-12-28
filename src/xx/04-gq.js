// 04-gq.js — 畫質細項: grass, leaf, water, mat (object materials) each on its own level, or following 畫質 (default). docs/modules/graphics-rows.md
// Every module asks here instead of qName / ultra() / AQ for what belongs to one of the four groups. While a row follows, each answer is exactly what qName, ultra()
// and the governor say. A row the player set ignores the governor's rungs R0–R6; from R7 (the emergency floor of weak chips) the governor counts again and the row is
// at most the main quality. Plain field reads: some of this runs per draw. Runs before the engine; nothing here may be called before it has started.
(() => {
const LV = { low: 0, med: 1, high: 2, ultra: 3 }, R = { grass: null, leaf: null, water: null, mat: null }, SOS = 7, touched = {}, okV = v => typeof v === 'string' && Object.hasOwn(LV, v);
const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
const GQ = window.GQ = {
  R, ver: 0, at: -1e9, KEYS: ['grass', 'leaf', 'water', 'mat'],
  own: g => R[g] !== null,                                                                   // set by the player
  soft: g => R[g] !== null || touched[g] === true,                                          // own now, or changed by its row since the start (also back to 跟隨): what is missing is prepared in the background, never in one frame
  sos: () => AQ.rung >= SOS,
  q: g => { const r = R[g]; return r === null || AQ.rung >= SOS && LV[qName] < LV[r] ? qName : r; },   // the level that counts now: low | med | high | ultra
  u: g => { const r = R[g]; return r === null ? ultra() : r === 'ultra' && AQ.rung < SOS; },           // everything on, as ultra() for the whole picture
  tex: g => R[g] === null ? qName : R[g],                                                    // the same two for textures: the emergency floor comes and goes, a new bake each time would cost more than it saves
  texU: g => R[g] === null ? ultra() : R[g] === 'ultra',
  big: g => GQ.texU(g) && GQ.bigHW(),
  l: g => R[g] === null || AQ.rung >= SOS ? AQ.lvl : 0,                                      // the governor's AQ.lvl and AQ.rung for this group
  r: g => R[g] === null || AQ.rung >= SOS ? AQ.rung : 0,
  k: (g, v) => R[g] === null || AQ.rung >= SOS ? v : 1,                                      // one of its factors (AQ.grass, AQ.lod)
  t: g => { const t = Math.min(2, LV[GQ.q(g)]); return AQ.on && GQ.l(g) >= 3 ? 0 : t; },     // the 0 … 2 of the building modules
  // room for the biggest textures: a desktop or laptop with 8 GB (where the browser says so) and large textures
  bigHW: () => !mobile && (navigator.deviceMemory || 8) >= 8 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 8192,
  heavy: () => R.grass === 'ultra' || R.leaf === 'ultra' || R.water === 'ultra' || R.mat === 'ultra',
  bootLow: (g, low) => R[g] === null ? low : R[g] === 'low',                                 // which programs to prepare behind the loading screen (XX.warm)
  any: () => R.grass !== null || R.leaf !== null || R.water !== null || R.mat !== null,
  get: () => { const o = {}; for (const g in R) if (R[g] !== null) o[g] = R[g]; return o; },
  set(g, v) {                                                                                // v: a level, or anything else = follow. Saving is the settings panel's business (80-hud.js)
    if (!Object.hasOwn(R, g)) return false; v = okV(v) ? v : null; if (R[g] === v) return false; const was = R[g]; R[g] = v; touched[g] = true; GQ.ver++; GQ.at = performance.now();
    if (g === 'leaf') try { SM.dirty = true; } catch (e) { /* the engine has not started */ }
    if (window.XX && XX.emit) XX.emit('gq', g, v, was); return true; },
  // the saved rows, before the first program or texture depends on them (engine bootWarm). A software renderer keeps its safe level, as it does for 畫質 (GQ_SOFT: tests)
  load() { if (GQ.loaded) return; GQ.loaded = true; try { if (!window.GQ_SOFT && /swiftshader|llvmpipe|software/i.test(gpuName)) return; const o = XX.save.get('settings', {}).gq; if (o && typeof o === 'object') for (const g in R) if (Object.hasOwn(o, g) && okV(o[g])) R[g] = o[g]; } catch (e) { /* no storage */ } }
};
})();
