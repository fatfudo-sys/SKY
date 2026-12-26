#!/usr/bin/env node
// Automatic test of the people who greet the hero by themselves (src/xx/99-zr-greet-*.js).
//   node tools/test-greet.mjs [--file built.html] [--out DIR] [--only level,town,…] [--eval part.js] [--shots] [--v]      exit 1 when a check fails
// The clock is virtual and the simulation is stepped by hand. Parts: level · cond · lines · town · again · quiet · child · step · interior · two · set · cost
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].replace(/^--/, ''); if (k === 'shots' || k === 'v') A[k] = true; else A[k] = v[++i]; } }
const out = path.resolve(A.out || path.join(os.tmpdir(), 'sky-greet')); fs.mkdirSync(out, { recursive: true });
const only = A.only ? A.only.split(',') : null, want = p => !only || only.includes(p), sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-greet-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null;
const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < 2 && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* */ } } } if (!slot) await sleep(900); }
const free = () => { try { if (slot) fs.unlinkSync(slot); } catch (e) { /* */ } slot = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
let bad = 0, good = 0; const t0 = Date.now(), errs = [], log = s => console.log(`[greet ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const report = (part, L) => { log(part); for (const [n, ok, x] of L) { if (ok) good++; else bad++; console.log((ok ? '  ok   ' : '  FAIL ') + n + (ok && !A.v || x === undefined ? '' : '  → ' + JSON.stringify(x))); } };

function tools() {
  const G = XX.greet, P = S.player, T = window.RT = {}, hyp = Math.hypot; T.raw = false; T.max = 0;
  T.draw = n => { for (let i = 0; i < (n || 1); i++) { S.cam.pitch += i & 1 ? 1e-6 : -1e-6; __PERF.frame(16); } };
  T.pin = () => { if (XX.state !== 'play' && !T.raw) { if (XX.ui.talkOpen()) XX.ui.talkClose(); XX.setState('play'); } XX.player.hp = XX.player.hpMax; P.vx = T.vx || 0; P.vz = 0; };
  T.step = (sec, f) => { const n = Math.round(sec * 30); for (let i = 0; i < n; i++) { T.pin(); XX.debug.step(1, 1 / 30); T.max = Math.max(T.max, XX.greetBubble.list.filter(b => b.on).length); if (f && f(i / 30) === false) return i / 30; } return sec; };
  T.breath = () => new Promise(r => setTimeout(r, 5));
  T.go = async (x, z, y, n) => { XX.debug.clearEnemies(); XX.enemySys.tune.spawner = false; if (y != null) XX.teleport(x, z, 0, y); else XX.debug.tp(x, z, 0); XX.debug.setTod(10); if (XX.qzLife && XX.qzLife.flush) XX.qzLife.flush(); for (let i = 0; i < (n || 10); i++) { T.step(.4); T.draw(1); await T.breath(); } };
  T.L = []; T.near = r => { const R = XX.react, n = R.cfg.near; R.cfg.near = r || 40; R.gather(T.L); R.cfg.near = n; return T.L; };
  T.at = p => { const q = { x: 0, y: 0, z: 0, yaw: 0 }; p.A.pos(p, q); return q; };
  T.free = p => p.A.alive(p) && p.A.ready(p) && p.st === 'idle' && !p.gr;
  T.find = async (f, n, r) => { for (let i = 0; i < (n || 20); i++) { const p = T.near(r).find(p => T.free(p) && f(p)); if (p) return p; T.step(.4); T.draw(1); await T.breath(); } return null; };
  T.by = async id => { const r = XX.town.npcs.find(r => r.id === id); if (!r) return null; await T.go(r.x + 14, r.z + 6, null, 5); return T.find(p => p.o === r, 12); };
  // stand d metres from the person where he can see the hero
  T.stand = (p, d) => { const q = T.at(p); XX.react.treeCache(); let b = null; for (let k = 0; k < 16; k++) { const a = q.yaw + k * Math.PI / 8 * (k & 1 ? 1 : -1), x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d; if (Math.abs(XX.groundY(x, z, q.y + 1) - q.y) < 2.2 && !XX.solid.blocked(x, z, q.y, .4) && !(W.isWater && W.isWater(x, z))) { P.x = x; P.z = z; P.y = XX.groundY(x, z, q.y + 1); if (G.sees(q.x, q.y, q.z)) { b = [x, z]; break; } } } if (b) { XX.teleport(b[0], b[1], 0, P.y); P.yaw = Math.atan2(q.x - b[0], q.z - b[1]); S.cam.yaw = P.yaw; } return !!b; };
  const W = XX.world;
  T.hold = p => { G.reset(); const m = G.met; for (const q of T.near(30)) if (q !== p && q.name && q.name !== p.name) m.set(q.name, { t: G.clock + 1e6, left: false, nod: G.clock + 1e6, p: q }); };
  T.wait = (p, sec) => { let r = null; T.step(sec, () => { if (p.gr) { r = p.gr; return false; } }); return r; };
  T.sg = () => { XX.saga.bond('x'); return { state: XX.ch2World.state.flags.saga }; };      // the saga's own save object
}
const { chromium } = require('playwright');
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await br.newPage({ viewport: { width: +(A.w || 640), height: +(A.h || 360) } });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g|net::ERR_/.test(m.text())) errs.push('console: ' + m.text().slice(0, 700)); });
  page.on('pageerror', e => errs.push('pageerror: ' + String(e.stack || e).slice(0, 600)));
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') });
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 180000, 'boot: loading screen stuck');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 120000, 'did not reach play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, 'no frame callback');
  await page.evaluate(q => { __PERF.armClock(); __PERF.seed(7); window.autoQuality = function () { }; if (AQ.lvl) aqApply(0); XX.setQuality(q); XX.setState('play'); XX.debug.step(60, 1 / 30); XX.setTod && XX.setTod.hold && XX.setTod.hold(true); }, A.q || 'low');
  await page.evaluate(tools); log('in play');
  const part = async (n, f) => { if (n !== 'eval' && !want(n)) return; try { report(n, await page.evaluate(`(async()=>{const T=RT,G=XX.greet,P=S.player,O=[],ok=(n,c,x)=>O.push([n,!!c,x]);await (${f})(T,G,P,ok);return O;})()`)); } catch (e) { report(n, [['part ran', false, String(e.message).slice(0, 900)]]); } if (A.shots) { try { await page.evaluate(() => __PERF.syncCanvas && __PERF.syncCanvas()); await page.screenshot({ path: path.join(out, n + '.png'), timeout: 0 }); } catch (e) { /* */ } } };

  await part('level', async (T, G, P, ok) => {
    ok('模組都在', G && XX.greetBubble && G.levelOf && G.COND); const S2 = T.sg(), set = (n, v) => { const b = S2.state.bond; b[n] = v; return b; };
    const N = XX.town.npcs; ok('鎮上每個人都有名字', N.every(r => r.name), N.filter(r => !r.name).map(r => r.id)); const out = N.filter(r => !G.folk({ kind: 'town', name: r.name, o: r })).map(r => r.name); ok('新遊戲沒有任何交情時，煙雨鎮的人都算熟識', N.every(r => G.outside.has(r.id) || G.levelOf({ kind: 'town', name: r.name, o: r }) >= 1) && out.length === 3, out);
    ok('外來的人不算', G.levelOf('雲裳') === 0 && G.levelOf('程公子') === 0); const nm = XX.people.list.find(n => n.area === 'sect' && !G.cand(n.name) && n.crowd == null).name; ok('宗門的人沒有交情就不算', G.levelOf(nm) === 0, nm);
    if (set(nm, 0)) { const L = [19, 20, 44, 45, 74, 75].map(v => { set(nm, v); return G.levelOf(nm); }); ok('二十、四十五、七十五各升一級', L.join() === '0,1,1,2,2,3', L); delete S2.state.bond[nm]; const t = N.find(r => r.role === 'innkeeper' || r.id === 'wu').name, b0 = JSON.stringify(S2.state.bond); G.levelOf(t); ok('讀交情不會改交情', JSON.stringify(S2.state.bond) === b0); set(t, 80); ok('鎮民交情更高時照樣升級', G.levelOf(t) === 3); delete S2.state.bond[t]; } else ok('找得到交情存檔', false, Object.keys(S2));
    ok('青梅竹馬一開始就是熟人', G.levelOf(XX.bond.name()) >= 1); const c = XX.daolv.cands.find(c => c.id !== 'bond' && XX.romance.ok(c.id)); XX.daolv.state.c[c.id] = Object.assign(XX.daolv.state.c[c.id] || { ev: 0 }, { aff: 46 }); ok('情誼也算數', G.levelOf(c.name) === 2, [c.name, G.levelOf(c.name)]); ok('有心事時才說有事', (() => { const p = { name: c.name, kind: 'fig', o: {} }, a = G.thing(p); XX.daolv.state.c[c.id].aff = 0; const b = G.thing(p); return a === (c.sect ? '' : 'heart') || a === 'heart' ? b !== 'heart' : false; })());
  });
  await part('cond', (T, G, P, ok) => {
    const bad = []; for (const k in G.COND) { try { if (typeof G.COND[k]() !== 'boolean') bad.push(k); } catch (e) { bad.push(k + ':' + e.message); } } ok('每一個條件都答得出是或否', !bad.length, bad); XX.debug.setTod(23); ok('夜裡', G.holds('night') && G.holds('night&!noon') && !G.holds('dawn')); XX.debug.setTod(10); ok('白天', !G.holds('night') && G.holds('day,morning'));
    const L = XX.greetLines, un = new Set(); if (L) { const see = D => { for (const id in D) for (const m of D[id].more || []) if (typeof m.if === 'string') for (const w of m.if.split(/[&+,\s]+/)) { const k = w.replace(/^!/, ''); if (k && !(k in G.COND)) un.add(k); } }; see(L.of); see(L.kinds); } ok('台詞用到的條件這裡都認得', !un.size, [...un]); ok('不認得的條件當作不成立', G.holds('沒有這種條件') === false);
  });
  await part('lines', (T, G, P, ok) => {
    const real = XX.greetLines; XX.greetLines = { of: { 測試: { 1: ['甲', '乙', '丙', ['丁一', '丁二']], more: [{ if: 'win', t: '贏了' }] } }, kinds: {} }; const p = { name: '測試', kind: 'fig', o: {}, look0: '' }; G.used.clear(); let L = []; for (let i = 0; i < 4; i++) L.push(G.pickLine(p, 1).t.join('|')); ok('一輪之內不重複', new Set(L).size === 4, L); for (let i = 0; i < 12; i++) L.push(G.pickLine(p, 1).t.join('|')); ok('重來時也不連說兩次', L.every((l, i) => !i || l !== L[i - 1]), L); ok('條件不成立的不說', !L.includes('贏了')); G.news.win = G.clock || 0; L = []; for (let i = 0; i < 12; i++) L.push(G.pickLine(p, 1).t[0]); ok('條件成立時會說', L.includes('贏了')); G.news.win = -1e9; XX.greetLines = real;
    const N = XX.town.npcs, miss = [], brace = []; for (const r of N) { if (G.outside.has(r.id)) continue; const q = { kind: 'town', name: r.name, title: r.title || '', o: r, look0: r.look || '', child: r.role === 'kid', fem: /woman|girl/.test(r.look || '') }; for (let i = 0; i < 24; i++) { const l = G.pickLine(q, 1); if (!l) { miss.push(r.name); break; } if (/[{}]/.test(l.t.join(''))) brace.push(r.name + ':' + l.t.join('')); } } ok('鎮上每個人都有話說', !miss.length, miss); ok('稱呼都換好了，沒有漏下的括號', !brace.length, brace.slice(0, 5)); G.used.clear();
  });
  await part('town', async (T, G, P, ok) => {
    const p = await T.by('wu') || await T.find(p => p.kind === 'town'); if (!p) { ok('貨郎在', false); return; } const h = T.at(p), o = p.o, own = [o.x, o.y, o.z, o.yaw]; T.stand(p, 9.5); T.hold(p); ok('九公尺半外：熟識的人不出聲', !T.wait(p, 3)); T.stand(p, 4.5); T.hold(p); const a = T.wait(p, 6); ok('走近就自己打招呼', a, [G.why(), G.levelOf(p), T.free(p)]); if (!a) return; T.step(3, () => !a.b);
    ok('紙條有名字和話', a.b && a.b.o.name === p.name && a.b.text.length > 1, G.last); T.step(1.6); const w = Math.atan2(P.x - p.rx.x, P.z - p.rx.z), d = Math.abs(XX.react._.angd(w, p.rx.yaw + p.rx.head)); ok('臉朝著主角', d < .35, d); for (let i = 0; i < 8; i++) { T.step(.1); T.draw(1); } const b = a.b, r = b && b.el.getBoundingClientRect(); ok('紙條看得見、在畫面裡', b && +getComputedStyle(b.el).opacity > .3 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, r && [r.left, r.top, r.right, r.bottom, b.op]);
    ok('沒有打開對話框、沒有停住遊戲', XX.state === 'play' && !XX.ui.talkOpen()); ok('不改擁有者自己的位置', o.walker || own.every((v, i) => v === [o.x, o.y, o.z, o.yaw][i])); T.step(16, () => !!p.gr); T.step(4); T.draw(2); const e = T.at(p); ok('說完就放手，站回原處', !p.gr && !p.rx && !o.rx && (o.walker || Math.hypot(e.x - h.x, e.z - h.z) < .05), [Math.hypot(e.x - h.x, e.z - h.z)]); G.reset(); XX.debug.tp(P.x + 40, P.z, 0); T.step(4); { const u = T.at(p); ok('臉轉回原來的方向', o.walker || Math.abs(XX.react._.angd(u.yaw, h.yaw)) < .1, [e.yaw, u.yaw, h.yaw]); }
    ok('紙條收乾淨，容器不顯示', !XX.greetBubble.live && XX.greetBubble.box.style.display === 'none'); let n = 0; const kinds = []; for (const [id, name] of [['kid1', '孩子'], ['washer', '洗衣婦'], ['porter', '挑夫'], ['bunSeller', '包子攤'], ['stroll4', '過路的婦人'], ['washer2', '趙二嫂'], ['fisher', '釣客']]) { const q = await T.by(id); if (!q || ![3.5, 5, 6].some(d => T.stand(q, d))) continue; T.hold(q); const g = T.wait(q, 7); if (g) n++; ok(name + '：會招呼', g, [q.name, G.why(), T.free(q)]); T.step(12, () => !!q.gr); ok(name + '：放手', !q.gr && !q.rx, q.gr && q.gr.st); kinds.push(id); } ok('試了好幾種人', n >= 4 && kinds.some(k => k === 'washer' || k === 'fisher'), kinds);
  });
  await part('again', async (T, G, P, ok) => {
    const p = await T.by('wu') || await T.find(p => p.kind === 'town'); T.stand(p, 4); T.hold(p); ok('第一次會招呼', T.wait(p, 6)); T.step(14, () => !!p.gr); ok('站在旁邊不會再招呼', !T.wait(p, 30)); const x = P.x, z = P.z, y = P.y, m = G.met.get(p.name); XX.debug.tp(x + 40, z, 0); T.step(1.5); ok('走開二十五公尺算離開', m.left); XX.teleport(x, z, 0, y); G.ready(); ok('才過一會兒回來也不重複', !T.wait(p, 5)); m.t -= 240; const a = T.wait(p, 8); ok('四分鐘後再見面又會招呼', a); T.step(14, () => !!p.gr);
    G.reset(); const seen = []; T.step(60, () => { if (G.last && G.last !== seen[seen.length - 1]) { seen.push(G.last); G.last.at = G.clock; } }); const gap = seen.slice(1).map((s, i) => s.at - seen[i].at); ok('前後兩人至少隔十二秒', gap.slice(1).every(g => g >= 11.9), gap); ok('鎮上不吵：一分鐘最多五句', seen.length <= 6, seen.map(s => s.name));
  });
  await part('quiet', async (T, G, P, ok) => {
    const p = await T.by('wu') || await T.find(p => p.kind === 'town'); T.stand(p, 4); const none = (n, on, off, w) => { T.hold(p); on(); const y = G.why(), a = T.wait(p, 3); off(); ok(n + '：不打招呼', !a && (!w || y), y); T.step(.3, () => !!p.gr); G.clearAll(); };
    const prop = (o, k, v) => { const d = Object.getOwnPropertyDescriptor(o, k); return [() => Object.defineProperty(o, k, { configurable: true, get: () => v, set() { } }), () => { if (d) Object.defineProperty(o, k, d); else delete o[k]; }]; };
    none('打鬥中', ...prop(XX.fight, 'on', true), 1); none('演出中', ...prop(XX.lovers, 'scene', { a: 1 }), 1); none('劇情打鬥中', ...prop(XX.saga, 'fight', { fig: { name: 'x' } }), 1); none('打坐', ...prop(XX.playerFx, 'isMeditating', () => true), 1);
    { const vx = prop(P, 'vx', 7); none('全力奔跑', () => { vx[0](); }, () => { vx[1](); P.vx = 0; }); } none('對話、選單', () => { T.raw = true; XX.setState('menu'); }, () => { T.raw = false; XX.setState('play'); }, 1); none('關掉設定', () => G.set(false), () => G.set(true), 1);
    none('這個人正在受驚', () => { p.rx = { x: 1e4, y: 0, z: 0, yaw: 0 }; p.st = 'notice'; }, () => { p.st = 'idle'; p.rx = null; }); T.stand(p, 4); T.hold(p); ok('平時會', T.wait(p, 6)); T.raw = true; XX.setState('menu'); T.raw = false; ok('一開選單就放手，紙條收起', !p.rx && !p.o.rx && !p.gr && !XX.greetBubble.live); XX.setState('play');
    T.hold(p); const a = T.wait(p, 6); if (a) { const d = prop(XX.fight, 'on', true); d[0](); T.step(3.5); d[1](); } ok('半途打起來：停口並回到原位', a && !p.gr && !p.rx, p.gr && p.gr.st);
  });
  await part('child', (T, G, P, ok) => {
    const id = XX.daolv.cands.find(c => c.id !== 'bond' && XX.romance.ok(c.id)).id, n = XX.daolv.cands.find(c => c.id === id).name, st = XX.daolv.state, c0 = JSON.stringify(st.c[id] || null), p0 = st.partner; st.c[id] = Object.assign(st.c[id] || {}, { aff: 90, ev: 3 }); const p = { name: n, kind: 'fig', o: {}, look0: '' }, real = XX.greetLines; XX.greetLines = { of: { [n]: { 1: ['平常'], 2: ['關心'], 3: ['知己'], love: ['情話'], more: [{ if: 'day', lv: 1, love: 1, t: '情話二' }] } }, kinds: {} }; XX.debug.setTod(10);
    const say = () => { G.used.clear(); const s = new Set(); for (let i = 0; i < 40; i++) { const l = G.pickLine(p, G.levelOf(p)); if (l) s.add(l.t[0]); } return [...s]; }; const a = say(); ok('大人、情誼夠：會有情話', a.includes('情話'), a); XX.greet.used.clear(); const ok0 = XX.romance.ok, h0 = XX.romance.heroOk, sg = T.sg().state.bond; sg[n] = 90; XX.romance.ok = () => false; XX.romance.heroOk = () => false; const b = say(); ok('主角是孩子：沒有情話', b.length && !b.some(t => /情話/.test(t)), b); ok('主角是孩子：道侶人選最多算交心的長輩', G.levelOf(n) <= 2, G.levelOf(n)); ok('主角是孩子：不算戀人', !G.loving(p)); ok('主角是孩子：最多是交心的話', b.every(t => t === '平常' || t === '關心')); delete sg[n]; XX.romance.ok = ok0; XX.romance.heroOk = h0;
    ok('趙小安永遠不談情', !G.loving({ name: '趙小安', kind: 'fig', o: {} })); if (c0 === 'null') delete st.c[id]; else st.c[id] = JSON.parse(c0); st.partner = p0; XX.greetLines = real; G.used.clear();
  });
  await part('step', async (T, G, P, ok) => {
    await T.go(136, -104); const p = await T.find(p => p.kind === 'fig' && p.name && !p.sit); if (!p) { ok('宗門裡有人', false); return; } const h = T.at(p), b = T.sg().state.bond, v0 = b[p.name]; T.stand(p, 8.4); T.hold(p); b[p.name] = 50; ok(p.name + '：交心在八公尺外不出聲', !T.wait(p, 3)); b[p.name] = 80; T.hold(p); const a = T.wait(p, 6); ok('生死之交：八公尺外就認出主角', a, [G.levelOf(p), G.why()]); if (a) { let m = 0, bad = 0, ly = null, jump = 0; T.step(20, () => { const y = p.rx ? p.rx.yaw : p.o.yaw; if (ly != null) jump = Math.max(jump, Math.abs(XX.react._.angd(y, ly))); ly = y; if (p.rx) { m = Math.max(m, Math.hypot(p.rx.x - h.x, p.rx.z - h.z)); if (Math.abs(XX.groundY(p.rx.x, p.rx.z, p.rx.y + .7) - p.rx.y) > .5) bad++; } return !!p.gr; }); ok('走近幾步，不超過兩公尺半', m > .3 && m < 2.6, m); ok('腳踏實地', !bad, bad); T.step(1); const e = T.at(p); ok('走回原處、朝回原來的方向，沒有猛然一轉', !p.gr && !p.o.rx && Math.hypot(e.x - h.x, e.z - h.z) < .01 && jump < .25, [Math.hypot(e.x - h.x, e.z - h.z), jump, p.gr && p.gr.st]); } if (v0 == null) delete b[p.name]; else b[p.name] = v0;
    await T.go(0, -14); const c = await T.find(p => p.kind === 'crowd' && p.name && !p.sit); if (c) { b[c.name] = 50; T.stand(c, 5); T.hold(c); const f0 = T.at(c), g = T.wait(c, 6); ok('神道旁的 ' + c.name + '：會招呼', g, G.why()); T.step(16, () => !!c.gr); T.draw(1); const f1 = T.at(c); ok('放手後和原來一樣', !c.rx && Math.hypot(f1.x - f0.x, f1.z - f0.z) < .01 && Math.abs(XX.react._.angd(f1.yaw, f0.yaw)) < .05, [f0, f1]); delete b[c.name]; }
    const Q = XX.qingming; await T.go(Q.O.x + 222, 26 + Q.O.z, null, 14); const q = await T.find(p => p.name && p.kind === 'fig' && XX.people.of(p.name) && XX.people.of(p.name).area === 'city', 20, 50); if (q) { ok('青州的 ' + q.name + '：沒有交情就不理', G.levelOf(q) === 0 || G.cand(q.name)); b[q.name] = 50; T.stand(q, 5); T.hold(q); ok('青州的 ' + q.name + '：有交情會招呼', T.wait(q, 6), G.why()); T.step(16, () => !!q.gr); ok('放手', !q.o.rx); delete b[q.name]; } else ok('青州有名字的人就緒', false);
  });
  await part('interior', async (T, G, P, ok) => {
    const I = XX.interior, id = T.room || 'huichun'; await T.go(1, -262); I.enter(id, { instant: true }); T.step(1); T.draw(2); if (!I.active) { ok('進得了屋', false, id); return; } const L = XX.enemySys.figures.filter(f => f.interior && (f.name || f.who)); if (!L.length) { ok('屋裡沒有有名字的人（' + id + '）', true); I.leave({ instant: true }); return; } G.reset(); let g = null; T.step(3); const f = L.find(f => G.levelOf(XX.react.figOf(f)) > 0) || L[0], p = XX.react.figOf(f); const x = f.x, z = f.z; P.x = x + 1.8; P.z = z; g = p.gr || T.wait(p, 7) || L.some(f => XX.react.figOf(f).gr); ok('屋裡的 ' + p.name + '：會招呼', g && G.levelOf(p) > 0, [G.levelOf(p), G.why()]); T.step(16, () => G.acts.length > 0); ok('屋裡：放手', !f.rx && !p.gr, [G.acts.length, f.x - x, f.z - z, !!f.rx]); I.leave({ instant: true }); T.step(1);
  });
  await part('two', async (T, G, P, ok) => {
    await T.by('wu'); let L = []; for (const id of ['wu', 'fruitSeller', 'bunSeller', 'zhao', 'umbrella', 'kid1']) { await T.by(id); P.x -= 8; L = T.near(11).filter(p => T.free(p) && p.name).slice(0, 5); if (L.length > 2) break; } T.max = 0; G.reset(); for (const p of L) G.start(p, { lv: 1, lines: ['一二三四五六七八'], ges: '' }); T.step(2); T.draw(2); ok('五個人同時想說話，紙條最多兩張', L.length > 2 && XX.greetBubble.list.filter(b => b.on).length <= 2 && T.max === 2, [L.length, T.max]); const b = XX.greetBubble.list.filter(b => b.on && !b.hid).map(b => b.el.getBoundingClientRect()); ok('兩張不重疊', b.length < 2 || b[0].right <= b[1].left || b[1].right <= b[0].left || b[0].bottom <= b[1].top || b[1].bottom <= b[0].top, b); G.clearAll(); ok('全部放手', L.every(p => !p.rx && !p.gr));
    T.stand(L[0], 5); const m = { T: { model: 'human' }, name: '葉紅箋', mate: 1, x: P.x + 2, y: P.y, z: P.z, yaw: 0, look: 'woman,sect,sword', sc: 1 }, mates = XX.saga.mates; mates.push(m); G.reset(); G.remark(); G.met.set('x', { t: 0, left: true, nod: 0, p: L[0] }); for (let i = 0; i < 12 && !(G.last && G.last.tag === 'remark'); i++) { T.pin(); G.tick(.05); } ok('同行的人偶爾自己說一句，不停步', G.last && G.last.tag === 'remark' && !m.rx, G.last); mates.splice(mates.indexOf(m), 1); G.clearAll();
  });
  await part('set', (T, G, P, ok) => {
    const r = document.querySelector('#xhPause [data-r=gr]'); ok('設定裡有「熟人主動招呼」', r && /熟人主動招呼/.test(r.textContent)); if (!r) return; const [a, b] = r.querySelectorAll('button'); ok('預設開', G.on && a.classList.contains('on')); b.click(); ok('可以關，並記住', !G.on && b.classList.contains('on') && XX.save.get('settings').greet === false); a.click(); ok('可以再開', G.on && a.classList.contains('on')); const s = XX.save.get('greet', null); ok('存檔只有很小的一筆', !s || JSON.stringify(s).length < 120, s);
  });
  await part('cost', async (T, G, P, ok) => {
    const real = __PERF.realNow, M = (n, f) => { const t = []; for (let i = 0; i < n; i++) { T.pin(); const a = real(); f(); t.push(real() - a); } t.sort((a, b) => a - b); return { mean: +(t.reduce((a, b) => a + b) / n).toFixed(4), p95: +t[(n * .95) | 0].toFixed(3), max: +t[n - 1].toFixed(2) }; }; const rep = {}; const Q = XX.qingming; XX.debug.tp(60, 160, 0); T.step(1); G.clearAll(); rep.empty = M(1000, () => G.tick(1 / 60)); await T.go(Q.O.x + 222, 26 + Q.O.z, null, 14); G.reset(); T.step(3); G.clearAll(); rep.city = M(1200, () => { G.tick(1 / 60); }); rep.cityN = G.list.length; const u = XX.drawUI.find(f => f.label === 'greetBubble' || f.name === 'greetBubble'); G.clearAll(); rep.ui0 = M(1000, () => u(0));
    await T.by('wu'); const p = T.near(30).find(p => T.free(p)); T.stand(p, 4); G.reset(); G.start(p, { lv: 2, lines: ['今天風大，出門記得把領口繫好。'] }); T.step(.6); rep.talk = M(100, () => { G.tick(1 / 60); u(0); }); G.clearAll(); T.report = rep; ok('四下無人：平均不到 0.02 毫秒', rep.empty.mean < .02, rep.empty); ok('青州城裡：平均不到 0.1 毫秒', rep.city.mean < .1, rep.city); ok('沒有人說話時畫面端不花時間', rep.ui0.mean < .005, rep.ui0); ok('有人說話時平均不到 1 毫秒', rep.talk.mean < 1, rep.talk);
  });
  if (A.eval) await part('eval', fs.readFileSync(A.eval, 'utf8'));
  const xe = await page.evaluate(() => XX.errors.map(e => e.label + ': ' + e.error.slice(0, 400))); for (const e of xe) errs.push(e); if (want('cost')) console.log('  cost ' + JSON.stringify(await page.evaluate(() => RT.report || null)));
} catch (e) { bad++; console.log('FAIL ' + (e.stack || e)); }
await br.close().catch(() => { }); free(); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ }
for (const e of [...new Set(errs)].slice(0, 12)) { bad++; console.log('  ERROR ' + e); }
log(`${good} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
