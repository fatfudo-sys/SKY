// 〈汴河水寨〉首領與河上趕水賊的測試。主角只用平常的近身攻擊（按 J），會走到該打的地方；氣血一直補滿（量的是規矩與時間，不是死活）。
//   node tools/test-shuizhai-boss.mjs [--file built.html] [--only er,tou,jiao,end,redo,river,save,look] [--p 20,30,44.5,60] [--shots DIR] [--patience 8]
//   er 兩次下水、缺口邊踉蹌   tou 刀卡住、酒罈、叫人、木板縫   jiao 三條鍊、尾巴、浪、各功力幾秒   end 三句話一句一句、橫幅、帶回來的、箱子
//   redo 倒下與重新整理從用掉的鍊接著打   river 分數、割纜、賞只補差額、收手、接回   look 高／低／手機的畫面與每幀的 draws、三角形
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { pageSide } from './test-modi.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..'), A = {}; for (let v = process.argv.slice(2), i = 0; i < v.length; i += 2) A[v[i].replace(/^--/, '')] = v[i + 1];

export function bossSide() {
  const T = window.MODIT, Z = window.SZT = {}, P = S.player, PL = XX.player, MD = XX.modi, ES = XX.enemySys, C = XX.combat, FB = XX.fuben, B = XX.szBoss, SZ = XX.shuizhai, hyp = Math.hypot, DT = 1 / 60, sleep = ms => new Promise(r => setTimeout(r, ms)); T.dun = 'shuizhai'; T.door = 'dock';
  const full = () => { PL.hp = PL.hpMax; PL.mp = PL.mpMax; };
  const key = (code, up) => window.dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { code, key: code.slice(-1).toLowerCase(), bubbles: true }));
  const run = async (n, f) => { for (let i = 0; i < n; i++) { XX.debug.step(1, DT); if (f && f(i)) return i; if (i % 90 === 0) await sleep(1); } return -1; }; Z.run = run;
  const lx = x => x + MD.live.x, lz = z => z + MD.live.z, put = (x, z, yaw) => { XX.teleport(lx(x), lz(z), yaw || 0); };
  const skip = ids => { for (const id of ids) { const g = MD.group(id); if (g) { g.st = 'done'; MD.run.done.add(id); for (const d of MD.run.F.doors) MD.openDoor(d.id); } } };
  // 走過去（直線；平台上都是開闊地）、面向、按 J
  let jt = 0, ft = 0;
  const walk = (x, z, stop) => { const d = hyp(x - P.x, z - P.z); S.cam.yaw = Math.atan2(x - P.x, z - P.z); if (d > stop) S.keys.add('KeyW'); else S.keys.delete('KeyW'); return d; };
  const swing = () => { if (++jt % 14 === 0) key('KeyJ'); if (jt % 14 === 5) key('KeyJ', true); };
  const melee = e => { const d = walk(e.x, e.z, (e.r || .5) + 1.2); if (d < (e.r || .5) + 2.4) { P.yaw = Math.atan2(e.x - P.x, e.z - P.z); swing(); } };
  Z.stop = () => { S.keys.delete('KeyW'); key('KeyJ', true); key('KeyF', true); };
  Z.realm = p => { let b = null, d = 1e9; const go = q => q[0] ? XX.debug.setRealm('i', q[1], q[2]) : XX.debug.setLevel(q[1]); for (const q of [...Array.from({ length: 50 }, (_, i) => [0, i + 1]), ...[6, 7, 8, 9, 10].flatMap(r => Array.from({ length: 10 }, (_, i) => [1, r, 1 + i * 6]))]) { let ok = false; try { ok = go(q); } catch (e) { ok = false; } if (ok === false) continue; const v = Math.abs(XX.realm.P() - p); if (v < d) { d = v; b = q; } } go(b); return +XX.realm.P().toFixed(1); };
  Z.enter = async o => { await run(2000, () => !MD.busy() && !XX.move.locks.modi && !MD.run); const r = await T.enter(2, Object.assign({ force: true }, o)); if (r) return r; full(); XX.setAuto('off'); return ''; };
  Z.only = id => { skip(['b2', 'b3w', 'b3e']); if (id !== 'er') skip(['er']); if (id === 'jiao') skip(['tou']); for (const e of ES.list.slice()) ES.remove(e); };
  const foe = t => XX.enemies.find(e => e.type === t && e.alive); Z.foe = foe;
  // 叫出首領並走到打得到的地方
  Z.up = async id => { Z.only(id); const at = { er: [23, -4, Math.PI / 2], tou: [0, 6, 0], jiao: [0, 36, 0] }[id]; put(...at); const k = await run(900, () => { full(); return MD.group(id).st === 'live' && !!foe('sz_' + id); }); return k >= 0; };
  // 打完一位首領。回傳秒數與發生過什麼
  Z.fight = async (id, o) => {
    o = o || {}; const e = foe('sz_' + id); if (!e) return { bad: ['沒有 ' + id] }; const s0 = Object.assign({}, B.stat), t0 = XX.time, r = { bad: [], said: [] }, n0 = B.said.length; let k = 0, lieN = 0, under = 0, low = 1;
    const dead = () => !e.alive; let marks = {};
    await run(60 * (o.max || 420), i => {
      full(); k = i; if (dead()) return true; if (o.until && o.until()) return true;
      if (id === 'er') { if (e.dive) { under++; const g = e.dive; if (g.st !== 'down' && o.go !== false) walk(g.x, g.z, 1.6); else Z.stop(); } else melee(e); }
      else if (id === 'tou') { const adds = XX.enemies.filter(q => q.md && q.alive && q !== e && hyp(q.x - P.x, q.z - P.z) < 3.2); melee(adds.length && !(e.stuckT > 0) ? adds[0] : e); }
      else {
        const J = e.J; if (!J) return false; const s = MD.live, posts = SZ.posts[2], tail = B.tailFoe(), W = J.wave;
        if (!marks.up && J.rise >= 3.6) marks.up = XX.time; if (J.lie > .5) lieN++;
        if (J.post != null && J.lie > .5 && !(J.bound > 0)) { const p = posts[J.post], d = walk(lx(p.x), lz(p.z), 2.0); if (d < 2.8) { S.keys.delete('KeyW'); if (++ft % 90 === 1) key('KeyF'); if (ft % 90 === 8) key('KeyF', true); } }
        else if (W && o.hide !== false) { const p = posts.reduce((a, q) => hyp(lx(q.x) - P.x, lz(q.z - 1.8) - P.z) < hyp(lx(a.x) - P.x, lz(a.z - 1.8) - P.z) ? q : a, posts[0]); walk(lx(p.x), lz(p.z - 1.7), .5); }
        else if (tail && o.tail !== false) melee(tail);
        else if (B.floating() && o.fish !== false) { const f = B.floating(), d = walk(lx(f.x), lz(51.4), 1.2); if (d < 1.6 && ++ft % 40 === 1) { key('KeyF'); key('KeyF', true); } }
        else if (J.lie > .5 || J.bound > 0) { const hx = e.x + Math.sin(e.yaw) * .9, hz = e.z + Math.cos(e.yaw) * .9, d = walk(hx, hz, 1.7); if (d < 3.2) { P.yaw = Math.atan2(hx - P.x, hz - P.z); swing(); } }
        else { walk(lx(3), lz(42), 1.0); if (hyp(e.x - P.x, e.z - P.z) < 4.5) { P.yaw = Math.atan2(e.x - P.x, e.z - P.z); swing(); } }
      }
      return false;
    });
    Z.stop(); r.sec = +(XX.time - t0).toFixed(1); r.dead = dead(); if (!dead() && !o.until) r.bad.push('打不倒 hp ' + Math.round(e.hp / e.hpMax * 100) + '%' + (e.J ? ' 鍊 ' + e.J.chain + ' 在水裡 ' + e.J.post : ''));
    for (const q in B.stat) if (B.stat[q] !== s0[q]) r[q] = B.stat[q] - (s0[q] | 0); r.said = B.said.slice(n0); if (under) r.under = +(under / 60).toFixed(1); if (lieN) r.lie = +(lieN / 60).toFixed(1); if (e.J) r.chain = e.J.chain; return r;
  };
  // 收尾：逐格記下同一時間畫面上有什麼
  Z.ending = async () => {
    const r = { bad: [], lines: [], banner: null, spoils: null, overlap: [] }; let last = ''; const t0 = XX.time, vis = el => { if (!el) return false; const c = getComputedStyle(el), b = el.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > .2 && b.width > 2 && b.height > 2; };
    await run(60 * 48, i => { full(); const W = XX.wangu, n = W && W.saying; const txt = n ? (n.text || n[1] || '') : ''; const lines = B.said; if (lines.length && lines[lines.length - 1] !== last) { last = lines[lines.length - 1]; r.lines.push([+(XX.time - t0).toFixed(1), last]); }
      if (!r.banner && MD.run.keep.said) r.banner = +(XX.time - t0).toFixed(1); const sp = document.querySelector('#fbGot'); if (!r.spoils && sp && sp.classList.contains('on')) r.spoils = { at: +(XX.time - t0).toFixed(1), text: sp.textContent.slice(0, 160) };
      return r.spoils && i % 60 === 0; });
    for (const w of ['眼裡的紅慢慢退了', '我娃也這麼大', '回來了']) if (!r.lines.some(q => q[1].includes(w))) r.bad.push('沒聽到：' + w);
    if (!r.banner) r.bad.push('沒有結尾橫幅'); else if (r.lines.length && r.banner < r.lines[r.lines.length - 1][0] + 3) r.bad.push('橫幅壓在最後一句上');
    if (!r.spoils) r.bad.push('沒有帶回來的'); else if (r.spoils.at < r.banner + 4) r.bad.push('清單太早');
    r.won = !!MD.run.won; r.chest = FB.chestOn(MD.run); r.pend = FB.pending(); if (!r.chest) r.bad.push('箱子沒出來'); return r;
  };
  Z.mark = () => ({ chain: SZ.bag().chain, f: MD.run && MD.run.F.f, won: !!(MD.run && MD.run.won), said: !!(MD.run && MD.run.keep.said), n: FB.count('shuizhai'), pend: FB.pending(), stones: PL.stones, cp: MD.run && MD.run.cp.id });
  Z.flush = () => { MD.note(); C.save(); XX.save.flush(); };
  // 倒下
  Z.fall = async () => { let n = 0; while (!PL.dead && n++ < 40) { PL.invuln = 0; C.damagePlayer(PL.hpMax * 9, { raw: true, noDodge: true }); XX.debug.step(2, DT); } const dead = PL.dead; XX.debug.step(40, DT); C.respawn(); await run(90, full); return dead; };
  // 河上：有纜就割、有人就打；回傳分數
  Z.river = async (sec, o) => {
    o = o || {}; const RV = B.river, st = () => RV.state(); const r = { bad: [], max: 0, first30: 0 }; let t = 0;
    await run(60 * sec, i => { full(); if (XX.player.dead) r.bad.push('倒下了'); const R = st(); if (!R || R.over) return true; if (o.god !== false) PL.hp = PL.hpMax; const L = XX.enemies.filter(e => e.md && e.alive), n = L.length; r.max = Math.max(r.max, n); if (i < 1800) r.first30 = Math.max(r.first30, n);
      const moor = R.boats.find(b => b.st === 'moor'), near = L.sort((a, b) => (a.szCarry ? -9 : 0) + hyp(a.x - P.x, a.z - P.z) - ((b.szCarry ? -9 : 0) + hyp(b.x - P.x, b.z - P.z)))[0];
      if (moor && o.cut !== false && (!near || hyp(near.x - P.x, near.z - P.z) > 4)) { const a = [.25, .75, -.75, -.25][moor.i] * Math.PI, x = lx(Math.sin(a) * 15.3), z = lz(Math.cos(a) * 15.3), d = walk(x, z, 1.0); if (d < 1.6) { S.keys.delete('KeyW'); if (++ft % 90 === 1) key('KeyF'); if (ft % 90 === 8) key('KeyF', true); } }
      else if (near && o.fight !== false) { melee(near); if (i % 50 === 0 && hyp(near.x - P.x, near.z - P.z) < 8) { const k = ['KeyQ', 'KeyE', 'KeyR'][(i / 50 | 0) % 3]; key(k); key(k, true); } } else walk(lx(0), lz(-4), 1);
      return false; });
    Z.stop(); const R = st(); r.left = R && +R.left.toFixed(0); r.score = R && R.score; r.stat = { off: MD.run.keep.off | 0, cut: MD.run.keep.cut | 0, lost: MD.run.keep.lost | 0 }; return r;
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { chromium } = createRequire(import.meta.url)('playwright'), sleep = ms => new Promise(r => setTimeout(r, ms)), PT = +(A.patience || process.env.LOOK_PATIENCE || 1), t0 = Date.now(), log = s => console.log(`[sz-boss ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`), errs = [];
  let file = A.file ? path.resolve(A.file) : null, tmp = null, bad = 0; if (!file) { tmp = file = path.join(os.tmpdir(), `sky-szboss-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
  const only = A.only ? A.only.split(',') : null, want = n => !only || only.includes(n), shots = A.shots ? path.resolve(A.shots) : null; if (shots) fs.mkdirSync(shots, { recursive: true });
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] }), end = async c => { await Promise.race([br.close().catch(() => { }), sleep(4000)]); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ } process.exit(c); };
  try {
    const page = await br.newPage({ viewport: { width: 640, height: 360 } }); page.setDefaultTimeout(0); page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errs.push(m.text().slice(0, 400)); });
    const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f).catch(() => false)) return; if (Date.now() - t > ms * PT) throw new Error('等不到 ' + m); await sleep(300); } }, click = q => page.evaluate(q => { const b = document.querySelector(q); b && b.click(); }, q);
    await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') });
    const boot = () => until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 180000, '開機'), play = () => until(() => { try { if (XX.creator && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 120000, '開始');
    const prep = async () => { await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, '迴圈'); await page.evaluate(() => { __PERF.armClock(); window.autoQuality = function () { }; XX.setAuto('off'); XX.setQuality('low'); XX.enemySys.tune.spawner = false; XX.enemySys.clear(); }); await page.evaluate(pageSide); await page.evaluate(bossSide); if (!await page.evaluate(() => MODIT.ready())) throw new Error('建築沒有好'); };
    const say = (n, r) => { const b = r && r.bad && r.bad.length; if (b) bad++; log((b ? '不過 ' : '過   ') + n + ' ' + JSON.stringify(r).slice(0, 1500)); }, Z = (n, ...a) => page.evaluate(([n, a]) => SZT[n](...a), [n, a]);
    const enter = async o => { const r = await Z('enter', o); if (r) throw new Error('進不去：' + r); }, leave = async () => { const r = await page.evaluate(() => MODIT.leave()); if (r) throw new Error('出不來：' + r); };
    const cont = async () => { await page.reload({ waitUntil: 'load', timeout: 0 }); await boot(); await click('[data-a=cont]'); await play(); await prep(); await page.evaluate(async () => { for (let i = 0; i < 9000 && !XX.modi.run; i++) { XX.debug.step(1, 1 / 60); if (i % 20 === 0) await new Promise(r => setTimeout(r, 2)); } XX.debug.step(60, 1 / 60); }); };
    const fresh = () => page.evaluate(() => { const v = XX.fuben.save(); v.c = {}; v.pick = []; v.d = {}; XX.fuben.put(v); });
    // 畫面：換成大圖、畫幾格、拍、換回小圖
    const shot = async (name, q, w, h, look) => { if (!shots) return; await page.setViewportSize({ width: w || 1280, height: h || 720 }); const c = await page.evaluate(async ([q, look]) => { XX.setQuality(q); if (look) { S.cam.yaw = look[0]; S.cam.pitch = look[1]; S.cam.dist = look[2]; XX.cam.snap && XX.cam.snap(); } XX.debug.step(3, 1 / 60); for (let i = 0; i < 60; i++) { XX.qzKit.stream(S.cam.pos, 60); if (!XX.qzKit.pending) break; } __PERF.frame(33); __PERF.countFrames(2); return __PERF.countFrames(3, null, true).perFrame.sort((a, b) => a[1] - b[1])[1]; }, [q, look || null]); await page.screenshot({ path: path.join(shots, name + '-' + q + '.jpg'), type: 'jpeg', quality: 86 }); log(`  畫面 ${name} ${q} ${c[0]} draws ${Math.round(c[1] / 1000)}k`); await page.setViewportSize({ width: 640, height: 360 }); await page.evaluate(() => XX.setQuality('low')); };
    await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 }); await boot(); await click('[data-a=new]'); await sleep(600); await click('[data-a=skip]'); await play(); await prep(); await page.evaluate(() => XX.debug.setLevel(40)); log('就緒');
    if (want('er')) { await enter(); await Z('up', 'er'); const r = await Z('fight', 'er'); if ((r.dive | 0) !== 2) r.bad.push('下水次數 ' + r.dive); if (!r.stagger) r.bad.push('沒有踉蹌過'); say('er 近身打完', r); await leave(); }
    if (want('tou')) { await enter(); await Z('up', 'tou'); const r = await Z('fight', 'tou'); for (const k of ['stuck', 'gap', 'roar']) if (!r[k]) r.bad.push('沒有發生 ' + k); const cp = await page.evaluate(() => XX.modi.run.cp.id); if (cp !== 'cp3') r.bad.push('打完沒有記在聚義台 ' + cp); say('tou 近身打完', r); await leave(); }
    if (want('jiao')) { for (const p of (A.p || '20,30,44.5,60').split(',').map(Number)) { await fresh(); const got = await Z('realm', p); await enter(); await Z('up', 'jiao'); const r = await Z('fight', 'jiao'); r.p = got; if (r.chain !== 3) r.bad.push('鍊 ' + r.chain); if (r.dead && r.sec < 148) r.bad.push('太快 ' + r.sec); say('jiao 功力 ' + p, r); if (want('end')) say('end 功力 ' + p, await Z('ending')); await leave(); if (!want('end')) continue; } await page.evaluate(() => XX.debug.setLevel(40)); }
    if (want('redo')) { await fresh(); await enter(); await Z('up', 'jiao'); const a = await page.evaluate(async () => { const e = SZT.foe('sz_jiao'); return SZT.fight('jiao', { until: () => e.J && e.J.chain >= 1 && !(e.J.bound > 0) }); }); const r = { bad: [], a: a.sec, chain: a.chain }; const dead = await Z('fall'); if (!dead) r.bad.push('倒不下'); await page.evaluate(async () => { XX.teleport(XX.modi.live.x, XX.modi.live.z + 36, 0); await SZT.run(900, () => { XX.player.hp = XX.player.hpMax; return !!SZT.foe('sz_jiao') && XX.modi.group('jiao').st === 'live'; }); }); r.after = await page.evaluate(() => { const e = SZT.foe('sz_jiao'); return e && e.J && { chain: e.J.chain, hp: +(e.hp / e.hpMax).toFixed(2), used: e.J.used }; }); if (!r.after || r.after.chain !== 1) r.bad.push('倒下後沒有從第二段開始'); say('倒下', r);
      await Z('flush'); await cont(); const q = await page.evaluate(async () => { XX.teleport(XX.modi.live.x, XX.modi.live.z + 36, 0); await SZT.run(900, () => { XX.player.hp = XX.player.hpMax; return !!SZT.foe('sz_jiao') && XX.modi.group('jiao').st === 'live'; }); const e = SZT.foe('sz_jiao'); return { m: SZT.mark(), J: e && e.J && { chain: e.J.chain, used: e.J.used } }; }); q.bad = q.J && q.J.chain === 1 ? [] : ['重新整理後鍊沒有記住']; say('重新整理', q);
      const f = await Z('fight', 'jiao'); say('接著打完', f); await page.evaluate(async () => SZT.run(60 * 4, () => { XX.player.hp = XX.player.hpMax; })); const m = await Z('mark'); await Z('flush'); await cont(); const e = await Z('ending'); const m2 = await Z('mark'); if (m2.n !== 1 || m2.pend !== m.pend || m2.stones !== m.stones) e.bad.push('賞發了兩次或不見 ' + JSON.stringify([m, m2])); say('收尾中重新整理', e); await leave(); }
    if (want('river')) {
      await fresh(); await page.evaluate(() => { const v = XX.fuben.save(); v.c = { shuizhai: 1 }; XX.fuben.put(v); XX.save.set('szRiver', null); });
      const panel = await page.evaluate(() => { XX.fuben.open('shuizhai'); const t = (document.querySelector('#xhTalk') || {}).innerText || ''; XX.ui.talkClose(); return t; }); say('面板', { bad: /河上趕水賊/.test(panel) ? [] : ['沒有河上的選項'] });
      const go = async () => { const ok = await page.evaluate(() => XX.szBoss.river.enter(0)); if (!ok) throw new Error('進不了河上'); await page.evaluate(async () => { for (let i = 0; i < 6000 && !(XX.modi.run && XX.modi.run.F.dun.id === 'bianhe'); i++) { XX.debug.step(1, 1 / 60); XX.player.hp = XX.player.hpMax; if (i % 20 === 0) await new Promise(r => setTimeout(r, 2)); } await SZT.run(90, () => { XX.player.hp = XX.player.hpMax; }); }); };
      await go(); const a = await Z('river', 40); if (a.first30 > 6) a.bad.push('前三十秒太擠 ' + a.first30); if (a.max > 10) a.bad.push('同時太多 ' + a.max); if (!(a.score > 0)) a.bad.push('沒有得分'); say('河上前四十秒', a); await shot('river', 'high'); await shot('river', 'low'); await shot('river-phone', 'low', 844, 390);
      const a1 = await page.evaluate(() => ({ left: XX.szBoss.river.state().left, score: XX.szBoss.river.state().score })); await Z('flush'); await cont(); const b = await page.evaluate(() => ({ d: XX.modi.run && XX.modi.run.F.dun.id, left: XX.szBoss.river.state() && XX.szBoss.river.state().left, score: XX.szBoss.river.state() && XX.szBoss.river.state().score })); b.bad = b.d === 'bianhe' && a1.left - b.left >= -1 && a1.left - b.left < 10 && b.score >= a1.score - 1 ? [] : ['沒有接回原來的時間與分數']; say('河上重新整理', b);
      const c = await Z('river', 200); c.result = await page.evaluate(() => XX.szBoss.river.state().result); c.save = await page.evaluate(() => XX.szBoss.river.save()); if (!c.result) c.bad.push('沒有結算'); else if (c.result.tier && !c.result.got.length) c.bad.push('沒有發賞'); say('河上一整回', c); await shot('river-end', 'low');
      const d = await page.evaluate(async () => { XX.ui.talkClose(); const s0 = XX.player.stones, v = XX.szBoss.river.save(); const T = XX.modi.run, RV = XX.szBoss.river; T.keep.t = .5; T.won = false; const R = RV.state(); R.over = false; R.left = .2; R.score = Math.max(R.score, 0); R.score = v.paid >= 3 ? 45 : 0; await SZT.run(90, () => RV.state().over); const got1 = RV.state().result.got.slice(); XX.ui.talkClose(); return { got1, paid: v.paid, d: XX.player.stones - s0 }; });
      d.bad = d.paid >= 3 && d.got1.length ? ['同一天領了兩次'] : []; say('同一天再結算', d);
      const e = await page.evaluate(async () => { XX.save.set('szRiver', { v: 1, day: XX.fuben.day(), paid: 0, best: {} }); const RV = XX.szBoss.river, end = async s => { const T = XX.modi.run; T.won = false; const R = RV.state(); R.over = false; R.left = .2; R.score = s; R.boats.length = 0; await SZT.run(90, () => RV.state().over); const g = RV.state().result.got.slice(); XX.ui.talkClose(); return g; }; return { bronze: await end(16), again: await end(20), gold: await end(41), after: await end(60) }; });
      e.bad = e.bronze.length === 1 && !e.again.length && e.gold.length >= 3 && !e.after.length ? [] : ['差額不對']; say('分級補差額', e);
      await page.evaluate(() => { const T = XX.modi.run; T.won = false; const R = XX.szBoss.river.state(); R.over = false; R.left = 100; }); const s0 = await page.evaluate(() => XX.player.stones); await click('#szRv button'); await page.evaluate(async () => SZT.run(400, () => !XX.modi.run)); const f = await page.evaluate(() => ({ inside: !!XX.modi.run, hud: !!document.querySelector('#szRv.on'), stones: XX.player.stones, at: (XX.save.get('fb_bianhe', {}) || {}).at || null })); f.bad = !f.inside && !f.hud && f.stones === s0 && !f.at ? [] : ['收手不乾淨']; say('收手', f);
      // 重新整理回到河上：欄杆跳不過去（朝外二段跳），然後收手要回到渡口、不掉到半空
      await page.evaluate(() => { XX.ui.talkClose(); }); await page.evaluate(() => XX.modi.run && XX.modi.leave()); await page.evaluate(async () => SZT.run(600, () => !XX.modi.run && !XX.modi.busy() && !XX.move.locks.modi)); await go();
      await Z('flush'); await cont();
      const j = await page.evaluate(async () => { const s = XX.modi.live, P = S.player, a = Math.PI * .5; for (const e of XX.enemies.slice()) if (e.md) XX.enemySys.remove(e); XX.teleport(s.x + Math.sin(a) * 14, s.z + Math.cos(a) * 14, a); await SZT.run(20); const p0 = [P.x, P.z], info = { locks: Object.keys(XX.move.locks).filter(k => XX.move.locks[k]), dead: XX.player.dead }; S.cam.yaw = a; S.keys.add('KeyW'); const key = up => dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { code: 'Space', key: ' ', bubbles: true })); let top = 0; await SZT.run(180, i => { XX.player.hp = XX.player.hpMax; if (i % 24 === 8) key(); if (i % 24 === 12) key(true); top = Math.max(top, P.y - s.y); return false; }); S.keys.delete('KeyW'); key(true); await SZT.run(90); const q = s.cv.at(P.x, P.z); return { top: +top.toFixed(1), d: +q.d.toFixed(2), y: +(P.y - q.h).toFixed(2), moved: +Math.hypot(P.x - p0[0], P.z - p0[1]).toFixed(1), info }; });
      j.bad = j.d <= .45 && j.y > -.6 ? [] : ['跳出欄杆了']; if (!(j.moved > 1 && j.top > 1)) j.bad.push('沒有真的走到欄杆跳'); say('欄杆跳不過去', j);
      await page.evaluate(() => XX.szBoss.river.stop()); const h = await page.evaluate(async () => { await SZT.run(900, () => !XX.modi.run && !XX.modi.busy() && !XX.move.locks.modi); await SZT.run(120); const P = S.player, d = XX.modi.duns.bianhe.doors, q = d && (typeof d.dock === 'function' ? d.dock() : d.dock); return { run: !!XX.modi.run, x: Math.round(P.x), z: Math.round(P.z), dy: q ? +(P.y - q.y).toFixed(2) : null, dock: q ? [Math.round(q.x), Math.round(q.z)] : null }; });
      h.bad = !h.run && h.dock && Math.hypot(h.x - h.dock[0], h.z - h.dock[1]) < 12 && Math.abs(h.dy) < 1.5 ? [] : ['沒有回到渡口']; say('重新整理後收手', h);
    }
    if (want('look') && shots) { await fresh(); await enter(); await Z('up', 'er'); await page.evaluate(async () => SZT.run(260, () => { XX.player.hp = XX.player.hpMax; })); await shot('er', 'high', 0, 0, [2.0, -.15, 6]); await shot('er', 'low', 0, 0, [2.0, -.15, 6]); await leave();
      await enter(); await Z('up', 'tou'); await page.evaluate(async () => SZT.run(260, () => { XX.player.hp = XX.player.hpMax; })); await shot('tou', 'high', 0, 0, [.7, -.15, 6.5]); await shot('tou', 'low', 0, 0, [.7, -.15, 6.5]); await shot('tou-phone', 'low', 844, 390); await leave();
      await enter(); await Z('up', 'jiao'); await page.evaluate(async () => SZT.run(150, () => { XX.player.hp = XX.player.hpMax; })); await shot('jiao-rise', 'high'); await page.evaluate(async () => { XX.szBoss.film.skip(); const e = SZT.foe('sz_jiao'); await SZT.run(60 * 30, () => { XX.player.hp = XX.player.hpMax; return e.J && e.J.lie > .95; }); }); await shot('jiao-lie', 'high', 0, 0, [0, -.2, 11]); await shot('jiao-lie', 'low', 0, 0, [0, -.2, 11]); await shot('jiao-phone', 'low', 844, 390);
      await page.evaluate(async () => { const e = SZT.foe('sz_jiao'); e.J.tailT = 0; await SZT.run(60 * 14, () => { XX.player.hp = XX.player.hpMax; return !!XX.szBoss.tailFoe(); }); await SZT.run(30); }); await shot('tail', 'high', 0, 0, [.5, -.2, 10]);
      await page.evaluate(async () => { const e = SZT.foe('sz_jiao'); e.J.pt = 99; e.hp = e.hpMax * .66; await SZT.fight('jiao', { until: () => e.J.bound > 0 }); await SZT.run(20); }); await shot('chain', 'high', 0, 0, [0, -.2, 11]);
      await page.evaluate(async () => { const e = SZT.foe('sz_jiao'); e.J.chain = 3; e.J.tot = 200; e.J.bound = 0; e.invuln = 0; XX.combat.damageEnemy(e, e.hpMax * 9, { raw: true }); await SZT.run(60 * 9, () => { XX.player.hp = XX.player.hpMax; }); }); await shot('ending', 'high'); await shot('ending', 'low'); await leave(); }
    errs.push(...await page.evaluate(() => (window.XX_loadErrors || []).map(e => e.file + ': ' + e.error).concat(XX.errors.slice(0, 20).map(e => e.label + ': ' + String(e.error && e.error.stack || e.error).slice(0, 400)))));
  } catch (e) { bad++; console.error(String(e.stack || e).slice(0, 1500)); }
  if (errs.length) { bad++; console.log('頁面錯誤：\n ' + [...new Set(errs)].slice(0, 14).join('\n ')); } log(bad ? '有 ' + bad + ' 項不過' : '全部過'); await end(bad ? 1 : 0);
}
