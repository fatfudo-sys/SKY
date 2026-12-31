// 80-p-perfpick.js — 一鍵測效能 on the title screen: measures this machine with the title view, proposes one complete set of picture settings for 畫質 / 平衡 / 順暢, writes nothing before
// 「套用」 and can always be taken back. Also 效能設定檔, the page that shows the detected profile and lets another one be picked by hand. Decisions: 38-perfmodel.js · docs/modules/perfpick.md
const XX = window.XX; if (!XX || !XX.hud || !XX.perfModel) return;
const D = document, PM = XX.perfModel, HUD = XX.hud, SET = HUD.settings, GFX = HUD.gfx, KEY = 'yunmeng.perf', RUNKEY = 'yunmeng.perfrun', SEEN = 'yunmeng.perfhint';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), now = () => performance.now(), wait = ms => new Promise(r => setTimeout(r, ms));
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked: only this visit */ } }, del(k) { try { localStorage.removeItem(k); } catch (e) { /* storage */ } } };
const FK = () => navigator.webdriver && window.XX_PERF_FAKE || null;      // invented machines, only for tools/test-perfpick.mjs
const QL = { auto: '自動', low: '低', med: '中', high: '高', ultra: '極' }, FL = { off: '關', quality: '品質', balanced: '平衡', perf: '效能' }, GL = { grass: '草地', leaf: '樹葉', water: '水面', mat: '材質' };
const WD = { pic: ['畫', '漂亮優先', '約 30 幀以上'], bal: ['衡', '好看也順', '盡量 60 幀'], fast: ['順', '越順越好', '畫面較簡單'] };

// ---------------------------------------------------------------- this device
function env() {
  const F = FK() || {}, sc = screen; let tex = 0; try { tex = gl.getParameter(gl.MAX_TEXTURE_SIZE); } catch (e) { /* lost */ }
  return { ua: F.ua || navigator.userAgent, platform: F.platform || navigator.platform || '', touch: F.touch != null ? F.touch : navigator.maxTouchPoints || 0, sw: (F.screen || [sc.width])[0], sh: (F.screen || [0, sc.height])[1], dpr: F.dpr || devicePixelRatio || 1, mem: F.mem != null ? F.mem : navigator.deviceMemory || 0, gpu: F.gpu != null ? F.gpu : String(gpuName || ''), tex: F.tex || tex };
}
const view = () => { const F = FK() || {}; return { w: (F.win || [innerWidth])[0], h: (F.win || [0, innerHeight])[1], dpr: F.dpr || devicePixelRatio || 1, touch: F.isTouch != null ? F.isTouch : IS_TOUCH }; };
let mem = null;      // the last measurement (kept in localStorage; here too when storage is blocked)
const idOf = e => [e.gpu, Math.min(e.sw, e.sh), Math.max(e.sw, e.sh), e.dpr].join('|');
function measured() { let r = mem; if (!r) try { r = JSON.parse(ls.get(KEY)); } catch (e) { r = null; } return r && r.v === 1 && r.m && r.m.B > 0 && r.B > 0 && isFinite(r.m.A) && r.id === idOf(env()) ? r : null; }
const capsOf = (dev, r) => { const c = dev.caps; return Object.assign({}, c, { ok: k => c.ok(k) && !(r && r.only && !r.only.includes(k[0])) && !(r && r.nofsr && PM.presets[k].f !== 'off') }); };
const choose = (w, r, dev) => PM.solve(w, r.m, view(), r.hz, capsOf(dev, r));

// ---------------------------------------------------------------- the test
let R = null;      // the running test: { w, step, p, stop (rejects on cancel, resize, lost), skip, skippable }
const STEPS = { prep: ['準備中，第一次會久一點', .04], screen: ['看螢幕的更新率', .08], warm: ['讓顯示卡熱身', .18], small: ['試畫小圖', .34], big: ['試畫大圖', .56], again: ['再試一次小圖', .66], raise: ['正在準備較高的畫質', .72], check: ['實際試畫選出的設定', .92] };
function step(id) { R.step = id; if (R.log) R.log.push(id); paintRun(); }
const race = p => Promise.race([p, R.stop]);
function arm() { R.stop = new Promise((_, no) => { R.no = no; }); R.stop.catch(() => {}); }
const raf = () => race(new Promise(r => requestAnimationFrame(r)));
const px = new Uint8Array(4);
const level = (q, o) => { XX.qualityAuto = false; if (qName !== q) XX.setQuality(q); for (const g of GQ.KEYS) GQ.set(g, o && o.g && o.g[g] || null); XX.fsr.set(o && o.f || 'off'); XX.setRenderScale(o && o.r || null); R.now = { q, f: 'off', r: null, g: null, ...o }; };
function rendered() { const F = FK(); if (!F || !F.ms) return { w: rndW(), h: rndH() }; const v = view(), n = R.now; return PM.size(v.w, v.h, v.dpr, v.touch, n.q, n.f, n.r); }
// k pictures in one go and a forced finish: no screen rate in it, and the card runs at full clock. Returns ms per picture
async function burst(k, set) {
  await raf(); const F = FK(); if (set) set();
  if (F && F.ms) { const s = rendered(); if (F.draw) draw(1); await race(wait(F.pace || 0)); const ms = F.ms(R.now, s.w, s.h, R); return { ms, wall: ms, js: F.js || 0 }; }
  return draw(k);
}
async function draw(k) {
  const m0 = GPM.mark, on0 = GPM.on, ext = timerExt; let q = null, js = 0, wall = 0; GPM.mark = () => {}; GPM.on = true;      // the engine's own timer queries stay shut
  try {
    XX.worldOff = false; if (ext && !gq.run) { q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); } const t = now();
    try { for (let i = 0; i < k; i++) render(0); } finally { if (q) gl.endQuery(ext.TIME_ELAPSED_EXT); } js = (now() - t) / k; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); wall = (now() - t) / k;
  } finally { XX.worldOff = true; GPM.on = on0; GPM.mark = m0; }
  let ms = wall;
  if (q) { try { for (let i = 0; i < 6 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); i++) await raf(); if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) && !gl.getParameter(ext.GPU_DISJOINT_EXT)) { const v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6 / k; if (v >= .5 * (wall - js)) ms = Math.min(v, wall); else ms = Math.max(v, wall - js); } } finally { gl.deleteQuery(q); } }      // a timer far below the finish time is wrong (some tile-based chips): the finish time counts
  return { ms, wall, js };
}
// a whole step: at least n pictures (shadow maps are drawn in turns, so fewer give a wrong mean); done again when the page was hidden meanwhile
async function measure(set, n) {
  for (;;) {
    const hid = R.hid, L = [], J = []; let c = 0, est = (await burst(1, set)).wall, first = true, t0 = now();
    while (c < n || now() - t0 < R.minMs && c < 480) { const k = Math.max(1, Math.min(R.coarse ? 60 : 12, Math.round(R.block / Math.max(est, .2)))); const b = await burst(k); if (first) { first = false; if (c === 0 && b.ms < est * .5) est = b.wall; } L.push([b.ms, k]); J.push(b.js); c += k; est = b.wall; if (FK() && FK().ms && c >= n) break; if (b.wall * c > 6000) break; }
    if (hid !== R.hid) continue; const s = L.map(a => a[0]).sort((a, b) => a - b), md = s[s.length >> 1]; let sum = 0, k = 0; for (const [ms, m] of L) if (ms <= md * 3) { sum += ms * m; k += m; }
    const z = rendered(); return { ms: sum / k, px: z.w * z.h / 1e6, js: Math.min(...J), w: z.w, h: z.h };
  }
}
async function warm(set) { let a = (await burst(1, set)).ms, t0 = now(); for (let i = 0; i < 12; i++) { const b = (await burst(1)).ms, ok = Math.abs(b - a) < .2 * Math.max(a, b); a = b; if (ok && i > 0 || now() - t0 > 1800) break; } return a; }
async function screenHz() {
  const F = FK(); if (F && F.hz) { await raf(); return PM.snapHz(1000 / F.hz); } for (;;) { const hid = R.hid, L = []; await raf(); let l = await raf(); for (let i = 0; i < 40; i++) { const t = await raf(); if (t > l) L.push(t - l); l = t; if (i > 14 && L.reduce((a, b) => a + b, 0) > 900) break; } if (hid !== R.hid) continue; L.sort((a, b) => a - b); return PM.snapHz(L[L.length >> 1] || 16.7); }
}
function clockStep() { const F = FK(); if (F && F.clock) return F.clock; let m = 1e9, l = now(), t0 = l; for (let i = 0, n = 0; n < 6 && now() - t0 < 60 && i < 4e6; i++) { const t = now(); if (t > l) { m = Math.min(m, t - l); l = t; n++; } } return m > 1e8 ? 60 : m; }
// programs and textures of a higher level come in the background; until then the old look is drawn, and its time would be a lie
const parExt = () => { try { return gl.getExtension('KHR_parallel_shader_compile'); } catch (e) { return null; } };
function pending() { const e = parExt(); if (e) for (const o of PWARM.values()) if (gl.getProgramParameter(o.p, e.COMPLETION_STATUS_KHR) === false) return true; const F = FK(); if (F && F.ms) return false; return GQ.q('mat') !== 'low' && !!(XX.cliff && XX.cliff.live && !XX.cliff.live()); }
async function raise(q, o, sec) {
  step('raise'); R.skippable = true; R.skip = false; paintRun(); const F = FK(), t0 = now(); let ok = false, calm = 0, a = 0;
  try { await burst(1, () => level(q, o)); while (!R.skip && now() - t0 < sec * 1000) { if (F && F.raise === 'never') { await race(wait(30)); if (now() - t0 > (F.raiseMs || 300)) break; continue; } const b = (await burst(1)).ms; calm = !pending() && Math.abs(b - a) < .25 * Math.max(a, b) ? calm + 1 : 0; a = b; if (calm >= 2) { ok = true; break; } await race(wait(F ? 0 : 60)); } }
  finally { R.skippable = false; } return ok;
}
let S0 = null, lost = false;      // S0: the player's own state while a test runs (84-ctxlost.js asks for it)
function snap() { const a = XX.autoState(); return { q: qName, auto: XX.qualityAuto, rs: a.override, f: XX.fsr.get(), mode: a.want ? 'auto' : a.mode === 'fixed' ? 'fixed' : 'off', rung: a.rung, g: GQ.get(), prof: XX.gpuProf ? XX.gpuProf.on() : false, ink: D.body.classList.contains('xh-ink'), off: !!XX.worldOff }; }
function back(s) {
  XX.worldOff = s.off; XX.titleStill = false; if (qName !== s.q) XX.setQuality(s.q); XX.qualityAuto = s.auto; for (const g of GQ.KEYS) GQ.set(g, s.g[g] || null); XX.setRenderScale(s.rs); XX.fsr.set(s.f);
  XX.setAuto(s.mode, s.mode === 'fixed' ? s.rung : undefined); D.body.classList.toggle('xh-ink', s.ink); if (s.prof && XX.gpuProf) XX.gpuProf.set(true);
}
const SOFT = () => PM.gpuKind(env().gpu) === 'soft';
async function run(w) {
  if (R || XX.state !== 'title' || SOFT()) return null; const F = FK(); R = { w, hid: 0, t0: now(), step: 'prep', log: F ? F.log = [] : null, resized: 0, block: 60, minMs: 0, now: {} }; arm(); S0 = snap(); const e = env(), dev = PM.classify(e), my = R;
  const onHide = () => { if (D.hidden) { R.hid++; R.hidT = now(); } else if (R.hidT && now() - R.hidT > 30000) R.no('hidden'); }, onLost = () => { lost = true; R.no('lost'); }, onSize = () => { R.szN = (R.szN || 0) + 1; clearTimeout(R.szT); if (!R.calm) R.szT = setTimeout(() => { if (R === my) R.no('resize'); }, 60); };
  D.addEventListener('visibilitychange', onHide); gl.canvas.addEventListener('webglcontextlost', onLost); addEventListener('resize', onSize); ls.set(RUNKEY, String(Date.now())); let out = null, why = '';
  paintRun(); const tick = setInterval(paintRun, 250);
  try {
    if (XX.gpuProf) XX.gpuProf.set(false); D.body.classList.remove('xh-ink');
    for (;;) try { out = await steps(dev, e); break; } catch (x) { if (x !== 'resize' || ++R.resized > 2) throw x; arm(); if (R.log) R.log.push('restart'); R.calm = true; let n, c = 0; do { n = R.szN; await race(wait(300)); if (++c > 20) throw 'resize'; } while (n !== R.szN); R.calm = false; }      /* a turned phone moves its address bar a little later: wait until it is quiet */
  } catch (x) { why = typeof x === 'string' ? x : 'error'; if (why === 'error') XX.logErr('perfPick', x); }
  finally { clearInterval(tick); D.removeEventListener('visibilitychange', onHide); gl.canvas.removeEventListener('webglcontextlost', onLost); removeEventListener('resize', onSize); clearTimeout(R.szT); R = null; if (why !== 'lost') { ls.del(RUNKEY); try { back(S0); } catch (x) { XX.logErr('perfPick.back', x); } } S0 = null; }
  if (out) { mem = out; ls.set(KEY, JSON.stringify(out)); T.w = w; T.r = out; T.dev = dev; T.kind = 'test'; T.hand = null; T.tried = true; go('card'); }
  else if (why !== 'cancel' && why !== 'lost') { T.note = why === 'hidden' ? '離開太久，測試先停了，設定沒有改動。' : why === 'clock' ? '這個瀏覽器的隱私模式把時鐘調粗了，量不準。可以用估計值。' : why === 'resize' ? '視窗大小一直在變，測試先停了，設定沒有改動。' : '測試沒有完成，設定沒有改動。'; T.guess = true; go('start'); }
  else if (T.v === 'run') go('start');
  return out;
}
async function steps(dev, e) {
  const F = FK(); step('prep'); XX.titleStill = true; const t0 = now(); while (!(F && F.ms) && now() - t0 < 15000) { const H = XX.heroBody; if ((!XX.qingming || XX.qingming.prepared !== false) && (!H || H.ready || H.stage === 'failed') && !pending()) break; await race(wait(120)); }
  const clk = clockStep(); if (clk >= 50) throw 'clock'; R.coarse = clk >= 8; if (R.coarse) { R.block = 200; R.minMs = 400; }
  const js0 = F && F.ms ? F.js || 0 : AQ.js || 0; XX.setAuto('fixed', 0); XX.worldOff = true; step('screen'); const hz = await screenHz();
  const base = qName === 'low' ? 'low' : 'med', half = { r: .5 }; let q = base, A, B, r = { v: 1, id: idOf(e), hz, w: R.w, at: Date.now(), q: base, slow30: dev.touch && hz <= 31 };
  const pair = async q => {
    step('warm'); const w = await warm(() => level(q, half)); if (w > 250) { const z = rendered(), p = z.w * z.h / 1e6; r.hopeless = true; return [{ ms: w, px: p * .5, js: 0 }, { ms: w, px: p, js: 0 }]; }
    step('small'); const s = await measure(null, 12); let rs = 1; const big = PM.size(view().w, view().h, view().dpr, view().touch, q, 'off', 1), full = big.w * big.h / 1e6; for (const c of [1, .85, .7]) { rs = c; if (s.ms * full * c * c / s.px < 80) break; }
    step('big'); const b = await measure(() => level(q, { r: rs }), 12); step('again'); const s2 = await measure(() => level(q, half), 12); if (s2.ms > s.ms * 1.15) { r.hot = true; b.ms *= s2.ms / s.ms; s.ms = s2.ms; } return [s, b];
  };
  const fit = async q => { [A, B] = await pair(q); r.q = q; r.m = PM.fit(q, A, B); r.B = +r.m.B.toFixed(3);      /* B: the plain speed of the chip; m may be made slower by the check below */ r.m.js = +(F && F.ms ? js0 : Math.min(js0 || 1e9, A.js ? A.js * 1.6 : 1e9)).toFixed(2); if (r.m.js > 1e6) r.m.js = 0; r.raw = [A, B].map(o => ({ ms: +o.ms.toFixed(3), px: +o.px.toFixed(3) })); };
  await fit(q); if (r.hopeless) { r.only = 'L'; r.k = choose(R.w, r, dev).k; return r; }
  let c = choose(R.w, r, dev);
  if (base === 'low' && c.k[0] !== 'L') { if (await raise('med', half, 25)) { q = 'med'; await fit(q); if (r.hopeless) { r.hopeless = false; r.only = 'L'; } } else { r.only = 'L'; r.late = true; } c = choose(R.w, r, dev); }
  // the chosen settings themselves
  for (let i = 0; i < 3; i++) {
    let p = PM.preset(c.k, dev.caps); if (p.q !== q || p.g) { if (!await raise(p.q, p, p.q === 'high' ? 15 : 10)) { r.late = true; r.only = p.q === 'high' ? 'ML' : 'L'; q = ''; if (i < 2 || p.q !== 'low') { c = choose(R.w, r, dev); p = PM.preset(c.k, dev.caps); if (p.q === 'high') break; await burst(1, () => level(p.q, p)); } } q = p.q; }
    step('check'); await burst(1, () => level(p.q, p)); if (p.f !== 'off' && XX.fsr.state().bad) { r.nofsr = true; c = choose(R.w, r, dev); continue; } const v = await measure(null, 12);
    const x = Math.max(1, Math.min(4, v.ms / c.ms)), slow = v.ms * PM.HEAVY > c.lim * 1.1; r.m.A *= x; r.m.B *= x; r.ver = { k: c.k, ms: v.ms }; r.k = c.k;
    if (!slow || i === 2) break; let n = choose(R.w, r, dev); if (n.k === c.k) break; c = n;
  }
  r.m.A = +r.m.A.toFixed(3); r.m.B = +r.m.B.toFixed(3); return r;
}
// no measurement possible or wanted: the assumed speed of the detected profile
function guess(w) { const dev = PM.classify(env()), p = PM.byId[dev.id]; T.r = { guess: true, m: { A: p.B * .35, B: p.B, js: 0 }, hz: 60 }; T.dev = dev; T.w = w; T.kind = 'guess'; T.hand = null; go('card'); }

// ---------------------------------------------------------------- settings: apply, undo, what is in use
function plan(w = T.w) {      // what the card on the screen would set
  const caps = capsOf(T.dev, T.r && !T.r.guess ? T.r : null); if (T.hand) { const c = PM.profile(T.hand, w, caps), r = measured(); let fps = null; if (r) { const x = PM.cost(PM.preset(c.k, caps), r.m, view()); fps = PM.frames(x.ms, r.m.js, r.hz); } return { k: c.k, fpsT: r ? PM.target(c.fpsT, r.hz, view().touch) : c.fpsT, ms: c.ms, fps, name: PM.byId[T.hand].n, sure: false }; }
  let c = choose(w, T.r, T.dev); const v = T.r.ver; if (v && T.r.w === w && v.k !== c.k) { const x = PM.cost(PM.preset(v.k, caps), T.r.m, view()); c = { ...c, k: v.k, ms: x.ms }; } const sure = !!v && v.k === c.k; return { k: c.k, ms: c.ms, fpsT: c.fpsT, fps: sure ? PM.frames(v.ms, T.r.m.js, T.r.hz) : c.fps, name: PM.nameOf(T.dev, T.r.guess ? 0 : T.r.B), sure, cpu: c.cpu };
}
const valuesOf = p => PM.values(p.k, T.dev.caps, p.fpsT);
const ours = () => { const p = SET.perf; return !!(p && p.set && PM.same(GFX.get(), p.set)); };      // still exactly what the test or a hand-picked profile wrote
function apply() {
  const p = plan(), v = valuesOf(p), old = SET.perf, prev = old && old.prev && ours() ? old.prev : GFX.get(); SET.perf = { v: 1, preset: p.k, weight: T.w, profile: p.name, by: T.hand ? 'hand' : T.kind, at: Date.now(), set: v, prev }; GFX.put(v);
  close(); toast('已套用：' + PM.weights[T.w] + '・' + PM.presets[p.k].n, true); syncRows(); return v;
}
// force: the player has seen what goes away. Settings changed by hand after 套用 are never thrown away without asking
function undo(force) {
  const p = SET.perf; if (!p || !p.prev) return false; if (!ours() && force !== true) { if (XX.state === 'title' || XX.state === 'paused') { T.dev = T.dev || PM.classify(env()); go('undo'); } return false; }
  delete SET.perf; GFX.put(p.prev); syncRows(); toast('已還原成測試前的設定'); if ((T.v === 'prof' || T.v === 'undo') && HUD.over.cur() === 'perf') go('prof'); return true;
}
let tel = null;
function toast(t, un) {
  if (tel) tel.remove(); const e = tel = D.createElement('div'); e.className = 'xh-toast xh-paper xh-un pp-toast'; e.setAttribute('role', 'status'); e.textContent = t; if (un) { const b = D.createElement('button'); b.type = 'button'; b.className = 'xh-btn'; b.textContent = '還原'; HUD.over.tap(b, () => { e.remove(); undo(); }, 'perfUndo'); e.appendChild(b); }
  D.body.appendChild(e); setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 450); }, un ? 12000 : 4000);
}
function changes(v) {      // [name, from, to, set by the player]
  const o = GFX.get(), L = [], q = x => QL[x] || '預設（' + QL[qName] + '）', add = (n, a, b, own) => { if (a !== b) L.push([n, a, b, own]); };
  add('畫質', o.quality ? q(o.quality) : v.quality && qName === v.quality ? q(qName) : v.quality ? q(null) : '預設', v.quality ? q(v.quality) : '預設', o.quality === 'ultra'); add('升頻', FL[o.fsr || 'off'], FL[v.fsr || 'off']); const rs = x => x == null ? '自動' : Math.round(x * 100) + '%'; add('算繪解析度', rs(o.rscale), rs(v.rscale), o.rscale != null && !ours());
  const g = x => { const k = GQ.KEYS.filter(k => x && x[k]); return k.length ? k.map(k => GL[k] + QL[x[k]]).join('、') : '跟隨畫質'; }; add('畫質細項', g(o.gq), g(v.gq), !!o.gq && !ours()); add('動態解析度', o.dynRes === false ? '關' : '開', v.dynRes === false ? '關' : '開', o.dynRes === false && !ours()); const f = x => x ? x + ' 幀' : '60 幀'; add('目標幀率', f(o.fpsT), f(v.fpsT)); return L;
}

// ---------------------------------------------------------------- panels: one panel, five pages (start, run, card, prof, undo)
const T = { v: '', lost: false, w: 'bal', r: null, dev: null, hand: null, kind: 'test', note: '', guess: false, tab: 'me', pick: '' };
const css = D.createElement('style'); css.textContent = `
#xhPerf{width:min(600px,94vw);padding-bottom:18px;color:var(--ink)}#xhPerf .pb{padding:12px 28px 4px;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:12px;font-size:14.5px;line-height:1.6}#xhPerf .pb p{margin:0}
#xhPerf .xh-ph .ttl{letter-spacing:.2em}
#xhPerf .pf{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;flex:none;padding:12px 28px 2px}#xhPerf .pf .xh-btn{min-width:112px;letter-spacing:.12em;text-indent:.12em}
#xhPerf .dim{color:rgba(60,50,40,.78);font-size:13px}#xhPerf .nt{padding:7px 12px;border-left:3px solid var(--cin);background:rgba(178,58,44,.08);font-size:13.5px}
.pp-w{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.pp-w button{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:14px 8px 12px;min-height:44px;font-family:inherit;color:var(--ink);background:rgba(255,255,255,.3);border:1px solid rgba(60,45,25,.45);border-radius:3px;cursor:pointer;transition:background .15s}
.pp-w button:hover{background:rgba(255,255,255,.6)}.pp-w b{font:900 27px/1 ${HUD.over.kai};letter-spacing:.14em;text-indent:.14em}.pp-w span{font:600 14px/1.3 inherit;font-family:inherit}.pp-w small{font-size:12.5px;line-height:1.4;color:rgba(60,50,40,.8);text-align:center}
.pp-w button.on{border-color:var(--cin);background:rgba(178,58,44,.09);box-shadow:inset 0 0 0 1px var(--cin)}.pp-w button.on b{color:var(--cin)}
.pp-w.sm button{padding:0 6px;min-height:44px;justify-content:center;flex-direction:row}.pp-w.sm b{font-size:19px}
.pp-run{display:flex;flex-direction:column;align-items:center;gap:14px;padding:20px 0 8px;text-align:center}.pp-run .st{font:900 22px/1.3 ${HUD.over.kai};letter-spacing:.12em}.pp-run .br{width:min(400px,100%);height:8px;background:rgba(60,45,25,.16);border-radius:4px;overflow:hidden}.pp-run .br i{display:block;height:100%;background:var(--cin);transform-origin:0 50%;transition:transform .45s ease-out}
.pp-c{display:grid;grid-template-columns:1fr 1fr;gap:6px 26px}.pp-c .l{display:flex;flex-direction:column;gap:7px}.pp-f{display:flex;align-items:baseline;gap:.35em;white-space:nowrap}.pp-f b{font:900 42px/1 ${HUD.over.kai};color:var(--cin);font-variant-numeric:tabular-nums}.pp-f span{font-size:15px;font-weight:600}
.pp-k{font:900 19px/1.35 ${HUD.over.kai};letter-spacing:.06em}.pp-t{width:100%;border-collapse:collapse;font-size:13.5px}.pp-t td{padding:4px 0;border-bottom:1px dashed rgba(90,70,40,.28);vertical-align:top}.pp-t td:first-child{white-space:nowrap;padding-right:14px;color:rgba(60,50,40,.82)}.pp-t td:last-child{text-align:right}.pp-t s{text-decoration:none;color:rgba(60,50,40,.7)}.pp-t em{font-style:normal;color:#9c2f22;font-size:12px;display:block}
.pp-tag{display:inline-block;padding:1px 7px;font:600 12px/1.5 inherit;font-family:inherit;color:#fff3da;background:#4a4036;border-radius:2px;vertical-align:.12em;letter-spacing:.04em}
.pp-tabs{display:flex;border-bottom:1px solid rgba(90,70,40,.35)}.pp-tabs button{min-height:44px;padding:0 20px;font:600 15px/1 inherit;font-family:inherit;color:var(--ink2);background:none;border:0;border-bottom:3px solid transparent;cursor:pointer}.pp-tabs button.on{color:var(--cin);border-color:var(--cin)}
.pp-g{display:grid;grid-template-columns:44px 1fr;gap:8px 10px;align-items:start}.pp-g>b{font:900 16px/40px ${HUD.over.kai}}.pp-g>div{display:flex;flex-wrap:wrap;gap:7px}.pp-g button{min-height:40px;padding:0 13px;font:600 14px/1 inherit;font-family:inherit;color:var(--ink);background:rgba(255,255,255,.3);border:1px solid rgba(60,45,25,.45);border-radius:2px;cursor:pointer}.pp-g button:hover{background:rgba(255,255,255,.65)}.pp-g button.on{border-color:var(--cin);color:var(--cin);box-shadow:inset 0 0 0 1px var(--cin)}
.pp-ln{margin:0 0 4px;padding:4px 0 4px 12px;border-left:3px solid var(--cin);display:grid;grid-template-columns:52px 1fr auto;gap:4px 12px;align-items:center}.pp-ln>b{font:900 17px/1 ${HUD.over.kai}}.pp-ln .xh-btn{min-height:40px;padding:4px 16px;letter-spacing:.1em;text-indent:.1em}
.pp-toast{pointer-events:auto!important;display:flex;align-items:center;gap:14px}.pp-toast .xh-btn{min-height:44px;padding:4px 16px;letter-spacing:.1em;text-indent:.1em;background:rgba(255,255,255,.5)}
.pp-b{min-height:30px;padding:0 9px;font:600 13px/1 ${HUD.over.serif};letter-spacing:.08em;white-space:nowrap;color:var(--ink2);background:rgba(255,255,255,.25);border:1px solid rgba(60,45,25,.55);border-radius:2px;cursor:pointer}.pp-b:hover{background:rgba(38,34,30,.12)}.pp-b.on{color:var(--cin);border-color:var(--cin)}
#xhTitle .q0{letter-spacing:.3em}#xhTitle .q0 .pp-b{letter-spacing:.08em;max-width:min(250px,46vw);overflow:hidden;text-overflow:ellipsis}#xhTitle .q0 .pp-p{background:rgba(250,244,230,.88)}#xhTitle .q0 .pp-p:hover{background:#fffaf0}#xhTitle .q0 .pp-go{color:#fff3da;background:linear-gradient(180deg,#c24634,#a02f22);border-color:#7a2217;padding:0 14px}#xhTitle .q0 .pp-go:hover{background:#b8402f}
#xhTitle .pp-h{margin:6px 0 0 34px;padding:2px 9px;font-size:12.5px;line-height:1.5;color:var(--ink);background:rgba(250,244,230,.82);border-radius:2px}
body.touch #xhTitle .q0 .pp-b,body.touch .pp-g button,body.touch .pp-ln .xh-btn,body.touch #xhPerf .pf .xh-btn{min-height:44px}
@media (min-width:2000px) and (min-height:1100px){#xhPerf{zoom:1.2}}
@media (pointer:coarse) and (min-width:700px) and (min-height:700px){#xhPerf{width:min(640px,94vw)}#xhPerf .pf .xh-btn{min-height:48px}}
@media (max-width:760px){#xhTitle .pp-h{margin-left:0;text-align:center}}
@media (max-width:560px){#xhPerf{width:100vw;max-width:100vw;border-radius:0;border-left:0;border-right:0}#xhPerf::before,#xhPerf::after{left:0;right:0}#xhPerf .pb{padding:10px 16px 4px}#xhPerf .pf{padding:12px 16px 2px;flex-direction:column}#xhPerf .pf .xh-btn{width:100%;min-height:48px}.pp-c{grid-template-columns:1fr;gap:12px}.pp-w{gap:7px}.pp-w button{padding:12px 4px 10px}.pp-w b{font-size:23px}.pp-w small{font-size:12px}.pp-g{grid-template-columns:1fr;gap:2px}.pp-g>b{line-height:26px}}
@media (max-height:520px){#xhPerf{width:min(760px,calc(100vw - 24px));max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);padding-bottom:10px}#xhPerf .xh-ph{padding-top:12px}#xhPerf .pb{padding:6px 20px 2px;gap:8px;line-height:1.45}#xhPerf .pf{padding:8px 20px 0;flex-wrap:nowrap}.pp-w button{padding:9px 6px;gap:3px}.pp-run{padding:6px 0;gap:10px}.pp-f b{font-size:32px}.pp-t td{padding:2px 0}#xhTitle .pp-h{display:none}#xhTitle .q0{padding-top:4px}#xhTitle:has(#xhMmoCfg.on) .q{padding-top:4px}}
@media (prefers-reduced-motion:reduce){.pp-run .br i{transition:none}}`; D.head.appendChild(css);
const el = HUD.over.panel('xhPerf', '<div class="xh-ph"><div class="ttl"><span class="xh-seal">測</span><span class="tt"></span></div></div><button type="button" class="xh-x" aria-label="關閉">✕</button><div class="xh-hr"></div><div class="pb"></div><div class="pf"></div>', D.getElementById('xhOver')), $ = (s, p) => (p || el).querySelector(s), pb = $('.pb'), pf = $('.pf');
el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '效能');
HUD.over.reg('perf', { el, open() { render_(); }, close() { cancel(); T.v = ''; T.note = ''; }, hold: () => !!R || T.v === 'card' }); HUD.over.tap($('.xh-x'), () => HUD.over.close(), 'perfX');
const close = () => { if (HUD.over.cur() === 'perf') HUD.over.close(); };
function go(v) { T.v = v; if (HUD.over.cur() !== 'perf') { HUD.over.open('perf'); return; } render_(); }
function open(v, w) { if (R) return; if (w && PM.weights[w]) T.w = w; else if (SET.perf && PM.weights[SET.perf.weight]) T.w = SET.perf.weight; T.v = v === 'prof' ? 'prof' : 'start'; T.tab = 'me'; T.dev = PM.classify(env()); T.guess = T.guess && !!T.note; if (T.v === 'start' && SOFT()) { T.note = '這個瀏覽器沒有用到顯示卡，測了也不準。請先在瀏覽器設定打開「硬體加速」；也可以先用估計值。'; T.guess = true; } HUD.over.open('perf'); }
const cancel = () => { if (R) R.no('cancel'); };
const btn = (p, t, c) => '<button type="button" class="xh-btn ' + (c || '') + '" data-p="' + p + '">' + t + '</button>', put = (t, b, f) => { $('.tt').textContent = t; pb.innerHTML = b; pf.innerHTML = f; pf.style.display = f ? '' : 'none'; pb.scrollTop = 0; };
const weights = sm => '<div class="pp-w' + (sm ? ' sm' : '') + '" role="group" aria-label="想要的重點">' + Object.keys(PM.weights).map(k => '<button type="button" data-p="w" data-w="' + k + '" class="' + (T.w === k ? 'on' : '') + '" aria-pressed="' + (T.w === k) + '"><b>' + PM.weights[k] + '</b>' + (sm ? '' : '<span>' + WD[k][1] + '</span><small>' + WD[k][2] + '</small>') + '</button>').join('') + '</div>';
const five = n => n >= 20 ? Math.round(n / 5) * 5 : Math.max(1, Math.round(n));
function paintRun() {
  if (!R || T.v !== 'run') return; const S = STEPS[R.step], b = $('.pp-run'); if (!b) return; $('.st', b).textContent = S[0]; $('.br i', b).style.transform = 'scaleX(' + S[1] + ')'; $('.sc', b).textContent = '已經 ' + Math.round((now() - R.t0) / 1000) + ' 秒'; const k = $('[data-p=skip]'); if (k) k.style.display = R.skippable ? '' : 'none';
}
function render_() {
  const v = T.v;
  if (v === 'start') { put('一鍵測效能', (T.note ? '<div class="nt" role="status">' + esc(T.note) + '</div>' : '') + '<p>選一個重點，按下去就會自動調好。約十秒；第一次玩或較慢的機器，可能要一分鐘。</p>' + weights() + '<p class="dim">按「套用」之前不會改你的設定；套用後也能還原。</p>', (SOFT() ? '' : btn('go', T.lost ? '再試一次' : '開始測試', T.lost ? '' : 'pri')) + (T.guess ? btn('guess', '用估計值', SOFT() || T.lost ? 'pri' : '') : '') + btn('prof', '效能設定檔')); return; }
  if (v === 'run') { put('一鍵測效能', '<div class="pp-run"><div class="st" role="status"></div><div class="br"><i></i></div><div class="dim"><span class="sc"></span>　畫面閃動是正常的，請先不要切換視窗</div></div>', btn('stop', '取消') + btn('skip', '略過較高畫質')); paintRun(); return; }
  if (v === 'undo') {
    const L = changes(SET.perf && SET.perf.prev || {}); put('還原', '<div class="nt">套用之後，你自己又調過設定。還原會連這些一起換回測試前的樣子：</div>' + (L.length ? '<table class="pp-t">' + L.map(c => '<tr><td>' + c[0] + '</td><td><s>' + c[1] + '</s> → <b>' + c[2] + '</b></td></tr>').join('') + '</table>' : '<p>和現在的設定一樣。</p>'), btn('no', '保留現在的', 'pri') + btn('undo2', '仍要還原')); return;
  }
  if (v === 'card') return card(); if (v === 'prof') return prof();
}
// weights that lead to the same picture say so, or the player thinks the buttons do nothing
function twins(p) {
  const L = Object.keys(PM.weights).filter(w => plan(w).k === p.k); if (L.length < 2) return ''; const f = L.includes('fast');
  return '<p class="dim pp-same">' + L.map(w => '「' + PM.weights[w] + '」').join('和') + '在這台是同一組畫面' + (f ? p.ms * PM.HEAVY > PM.ROOM ? '，沒有更省的了。' : '，已經夠順。' : '，已是適合的最好一組。') + '</p>';
}
function card() {
  const p = plan(), v = valuesOf(p), L = changes(v), P = PM.presets[p.k], r = T.r, ul = SET.quality === 'ultra', N = []; T.shown = p;
  if (ul) N.push('你選了「極」，它不會自動降低。要保留就按「維持極」。'); if (r && !T.hand) { if (r.guess) N.push('沒有實測，這是依裝置估計的。'); if (r.hot) N.push('測到後來變慢了，裝置可能在發熱，已照較慢的算。'); if (r.slow30) N.push('手機可能開著省電模式，現在最多 30 幀。關掉省電再測會更準。'); if (r.late) N.push('較高的畫質還沒準備好，這次沒有試。'); if (p.cpu) N.push('這台卡在處理器，畫質再低也不會更快。'); if (r.nofsr) N.push('這台不能用升頻，已避開。'); }
  if (T.hand && !p.fps) N.push('這台還沒測過，不知道會有幾幀。');
  const f = p.fps, tag = !T.hand && !(r && r.guess) && !p.sure ? ' <span class="pp-tag">推算</span>' : '';
  put(T.hand ? '套用設定檔' : '測試結果', N.map(t => '<div class="nt">' + t + '</div>').join('') + weights(true) + twins(p) + '<div class="pp-c"><div class="l">' + (f ? '<div class="pp-f"><span>約</span><b>' + five(f.easy) + '</b><span>幀</span>' + tag + '</div><p>青州城與夜戰約 ' + five(f.heavy) + ' 幀</p>' : '') + '<div class="pp-k">' + P.n + '</div><p class="dim">' + esc(p.name) + (T.dev.gpu && !T.hand ? '<br>' + esc(T.dev.gpu) : '') + '</p></div><div class="r">' +
    (L.length ? '<table class="pp-t">' + L.map(c => '<tr><td>' + c[0] + '</td><td><s>' + c[1] + '</s> → <b>' + c[2] + '</b>' + (c[3] ? '<em>你自己調過的</em>' : '') + '</td></tr>').join('') + '</table>' : '<p>和現在的設定一樣，不用改。</p>') + '</div></div>',
    ul ? btn('keep', '維持極', 'pri') + btn('apply', '改用這組') : btn('apply', L.length ? '套用' : '就用這組', 'pri') + btn('no', '不用了'));
}
const day = t => { const d = new Date(t); return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate(); };
function prof() {
  const e = env(), dev = T.dev = PM.classify(e), r = measured(), tabs = '<div class="pp-tabs" role="tablist"><button type="button" role="tab" data-p="tab" data-t="me" class="' + (T.tab === 'me' ? 'on' : '') + '">這台</button><button type="button" role="tab" data-p="tab" data-t="all" class="' + (T.tab === 'all' ? 'on' : '') + '">其他設定檔</button></div>'; let b = '';
  if (T.tab === 'me') {
    const row = (a, x) => '<tr><td>' + a + '</td><td>' + x + '</td></tr>', pe = SET.perf, st = !pe ? '還沒用過測試或設定檔' : !ours() ? '套用後你自己又調過' : (pe.by === 'hand' ? '手動選的設定檔' : pe.by === 'guess' ? '依裝置估計' : '由測試設定') + '（' + PM.weights[pe.weight] + '・' + esc(pe.profile) + '）', o = GFX.get(); let sz = ''; try { sz = rndW() + '×' + rndH(); } catch (x) { /* engine */ }
    b = '<div class="pp-k">' + esc(PM.nameOf(dev, r && r.B)) + '</div><table class="pp-t">' + row('顯示卡', dev.gpu ? esc(dev.gpu) : '瀏覽器沒有說明') + row('螢幕', dev.px[0] + '×' + dev.px[1] + (r ? '・每秒更新 ' + r.hz + ' 次' : '')) + (dev.mem ? row('記憶體', dev.mem >= 8 ? '8 GB 以上' : dev.mem + ' GB') : '') +
      row('測試結果', r ? '每秒可畫約 ' + Math.max(1, Math.round(1000 / r.B)) + ' 百萬點，程式 ' + (r.m.js || 0).toFixed(1) + ' 毫秒' + (r.hot ? '，會發熱' : '') + '（' + day(r.at) + '）' : '還沒測過') + row('現在的設定', '畫質 ' + (QL[o.quality] || QL[qName]) + '・升頻 ' + FL[o.fsr || 'off'] + (GQ.any() ? '・細項自訂' : '') + '<br>實際算繪 ' + sz + '・目標 ' + (o.fpsT || 60) + ' 幀') + row('來源', st) + '</table>' +
      (dev.kind === 'pc' && dev.gpuKind === 'integrated' && /Win/.test(e.platform) ? '<p class="dim">這台若另有獨立顯示卡：Windows 設定 → 顯示器 → 圖形 → 瀏覽器 → 高效能，再重新測試。</p>' : '');
  } else {
    const id = PM.profileOf(dev, r && r.B), mine = PM.byId[id].g, gs = [...new Set(PM.profiles.map(p => p.g))].sort((a, b) => (b === mine) - (a === mine)); if (!PM.byId[T.pick]) T.pick = id;      // this device's group first, the three choices right under the picked profile
    const line = '<div class="pp-ln">' + Object.keys(PM.weights).map(w => { const c = PM.profile(T.pick, w, capsOf(dev, null)); return '<b>' + PM.weights[w] + '</b><span>' + PM.presets[c.k].n + '</span>' + '<button type="button" class="xh-btn" data-p="hand" data-w="' + w + '" aria-label="看' + PM.weights[w] + '的設定">選這個</button>'; }).join('') + '</div>' + (['X1', 'X2'].includes(PM.profile(T.pick, 'pic').k) && !dev.caps.ok('X2') ? '<p class="dim">極細節需要獨立顯示卡，這台已改用較省的一組。</p>' : '');
    b = gs.map(g => '<div class="pp-g"><b>' + g + '</b><div>' + PM.profiles.filter(p => p.g === g).map(p => '<button type="button" data-p="pick" data-id="' + p.id + '" class="' + (p.id === T.pick ? 'on' : '') + '">' + p.n + (p.id === id ? '（像這台）' : '') + '</button>').join('') + '</div></div>' + (PM.byId[T.pick].g === g ? line : '')).join('') +
      '<p class="dim">自動認錯了，或想試別台的設定，可以自己選。有獨立顯示卡的筆電請看「桌機」。</p>';
  }
  put('效能設定檔', tabs + b, btn('test', r ? '重新測試' : '開始測試', T.tab === 'me' ? 'pri' : '') + (SET.perf && SET.perf.prev ? btn('undo', ours() ? '還原' : '還原…') : ''));
}
el.addEventListener('click', XX.safe(e => {
  const b = e.target.closest ? e.target.closest('[data-p]') : null; if (!b) return; const a = b.dataset.p;
  if (a === 'w') { T.w = b.dataset.w; render_(); } else if (a === 'go') { T.note = ''; T.guess = T.lost = false; const w = T.w; T.v = 'run'; render_(); run(w); } else if (a === 'guess') { T.note = ''; T.lost = false; guess(T.w); } else if (a === 'stop') cancel(); else if (a === 'skip') { if (R) R.skip = true; }
  else if (a === 'apply') apply(); else if (a === 'keep' || a === 'no') close(); else if (a === 'prof') { T.note = ''; T.lost = false; go('prof'); } else if (a === 'tab') { T.tab = b.dataset.t; render_(); } else if (a === 'pick') { T.pick = b.dataset.id; const y = pb.scrollTop; render_(); pb.scrollTop = y; $('.pp-ln').scrollIntoView({ block: 'nearest' }); } else if (a === 'hand') { T.hand = T.pick; T.w = b.dataset.w; T.r = null; T.kind = 'hand'; go('card'); } else if (a === 'undo') undo(); else if (a === 'undo2') undo(true); else if (a === 'test') retest();
}, 'perfPick.tap'));
// the test always runs in the title view of a fresh page: the player may stand anywhere, and moving him is not worth the risk
function retest() {
  if (XX.state === 'title' && !XX.save.used) { T.note = ''; go('start'); return; }
  XX.ui.confirm('測試要在標題畫面進行：會先存檔，再重新載入。' + (XX.save.mode === 'mmog' ? '之後要再登入一次。' : ''), '去測試', () => { HUD.over.saveNow(); XX.save.planReload({ mode: XX.save.mode, act: 'perf', w: T.w }); });
}

// ---------------------------------------------------------------- the rows: title screen and pause menu
const tEl = D.getElementById('xhTitle'), row = D.createElement('div'); row.className = 'q q0'; row.innerHTML = '<span>效能</span><button type="button" class="pp-b pp-go">一鍵測效能</button><button type="button" class="pp-b pp-p">設定檔</button>'; { const q = tEl.querySelector('.menu .q'); q.parentNode.insertBefore(row, q); }
HUD.over.tap(row.querySelector('.pp-go'), () => { if (XX.state !== 'title') return; if (XX.save.used) { T.dev = PM.classify(env()); retest(); } else open('start'); }, 'perfGo'); HUD.over.tap(row.querySelector('.pp-p'), () => { if (XX.state === 'title') open('prof'); }, 'perfProf');
const pr = D.createElement('div'); pr.className = 'xh-row'; pr.dataset.r = 'perf'; pr.innerHTML = '<span>效能設定檔</span><button type="button" class="pp-b"></button>'; { const q = D.querySelector('#xhPause [data-r=q]'); q.parentNode.insertBefore(pr, q); } HUD.over.tap(pr.lastChild, () => open('prof'), 'perfPause');
function syncRows() { if (tel && !ours()) { tel.remove(); tel = null; } const p = SET.perf, t = !p ? '' : ours() ? PM.weights[p.weight] + '・' + p.profile : '已自己調過', a = row.querySelector('.pp-p'); for (const [b, d] of [[a, '設定檔'], [pr.lastChild, '查看']]) { b.textContent = t || d; b.classList.toggle('on', !!t && t !== '已自己調過'); b.setAttribute('aria-label', '效能設定檔' + (t ? '：' + t : '')); } if (hintEl && (SET.quality || p)) { hintEl.remove(); hintEl = null; } }
let hintEl = null; if (!SET.perf && !SET.quality && XX.save.bootEmpty && (+ls.get(SEEN) || 0) < 3) { ls.set(SEEN, String((+ls.get(SEEN) || 0) + 1)); hintEl = D.createElement('div'); hintEl.className = 'pp-h'; hintEl.textContent = '第一次玩？按一下，自動調到適合這台'; row.after(hintEl); }
HUD.onSync(syncRows); syncRows();
addEventListener('pagehide', () => { if (!lost) ls.del(RUNKEY); });      // leaving is not a crash; the reload after a lost graphics card is
// the graphics card was lost during a test: the mark is still there. Nothing had been changed
XX.onReady(() => { if (!ls.get(RUNKEY)) return; ls.del(RUNKEY); setTimeout(() => { if (XX.state !== 'title' || HUD.over.cur()) return; T.note = '上次測試時顯示卡中斷了，沒有改動設定。可以先用估計值，或再試一次。'; T.guess = T.lost = true; T.w = 'fast'; T.dev = PM.classify(env()); T.v = 'start'; HUD.over.open('perf'); }, 300); }, 'perfLost');
XX.perfPick = { open, held: () => S0, run: w => { open('start', w); T.v = 'run'; render_(); return run(T.w); }, cancel, undo, apply, measured, state: () => ({ view: HUD.over.cur() === 'perf' ? T.v : '', running: !!R, step: R && R.step, w: T.w, plan: T.v === 'card' ? plan() : null, dev: T.dev, r: T.r }) };
