#!/usr/bin/env node
// 人物測試頁：不跑遊戲，只把 src/lianyue 打包起來，在乾淨的背景前拍人物。給捏臉、體型、髮、衣的施工者看圖用。
//
//   node tools/cast.mjs OUT.png --who mYouth,lianyue --view face,q34,side,back,half,full
//   node tools/cast.mjs OUT.png --who mYouth --clips walk@1.35,run@4.4,bow --times 0.1,0.3,0.5 --view fullq   動作連續圖（--weapon 可持械，--idle idle:m_idle_fold 換架式；=drawn、=sheathed 是真的拔與收，attack 接著出下一式）
//   視角：face q34 side up down back half full turn8 game hands lineup（lineup：同一鏡頭、腳底對齊、同比例並列）
//   選項：--cell 420x520（每格大小） --level low|med|high（預設 med） --clip idle（預設 portrait） --t 1.5（動作播到第幾秒） --v 1.35（移動速度，走跑用）
//         --expr smile[:1],joy…（一種表情一格） --gaze x,y --look '{"hair":"m_half"}'（套到每一位有 form 的人） --looks '[{…},{…}]'（依 --who 的順序，一人一份） --herlook '{…}'（漣月） --hide hair,outfit,hands,head
//         --bg '#d9d2c3'（底色）
//         --mode normal|clay|black --yaw 45（覆寫方位角） --weapon id（持劍；--stance sheathed 揹在身上） --light dx,dy,dz --aim 高,倍率[,前後[,左右]]（公尺；把任何視角改對準這個高度，倍率小於 1 是拉近，看靴、髻、腰用） --dump（印出每格像素的雜湊） --tris（逐件列出面數） --keep（失敗也留圖） --timeout 110
//   --who 可寫 lianyue 或 forms/ 裡的任何一個 id。一次只開一個瀏覽器（自帶檔案鎖）。頁面有錯誤時結束碼 1。
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createHash } from 'node:crypto'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { bundle } from './bundle-esm.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), A = { who: 'mYouth,lianyue', view: 'face,q34,side', cell: '420x520', level: 'med', clip: 'portrait', t: '0.6', v: '0', mode: 'normal', timeout: '110' }; let out = 'cast.png';
{ const v = process.argv.slice(2), flag = new Set(['dump', 'keep', 'tris']); for (let i = 0; i < v.length; i++) { if (!v[i].startsWith('--')) { out = v[i]; continue; } const k = v[i].slice(2); A[k] = flag.has(k) ? true : v[++i]; } }
out = path.resolve(out); fs.mkdirSync(path.dirname(out), { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright');
/* 檔案鎖：擁有者已經不在就接手 */
const LOCK = path.join(os.tmpdir(), 'xx-cast-browser.lock'); const alive = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
for (;;) { try { fs.writeFileSync(LOCK, String(process.pid), { flag: 'wx' }); break; } catch { let p = 0; try { p = +fs.readFileSync(LOCK, 'utf8'); } catch {} if (!p || !alive(p)) { try { fs.unlinkSync(LOCK); } catch {} } else await new Promise((r) => setTimeout(r, 400)); } }
const unlock = () => { try { if (+fs.readFileSync(LOCK, 'utf8') === process.pid) fs.unlinkSync(LOCK); } catch {} }; process.on('exit', unlock); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));

const code = bundle(path.join(ROOT, 'src/lianyue/index.js'), { strip: (s) => s }).code, html = path.join(os.tmpdir(), `xx-cast-${process.pid}.html`);
fs.writeFileSync(html, `<!doctype html><meta charset=utf-8><body style="margin:0;background:#8f979d"><canvas id=c></canvas><script>window.LY_=(${code.replace(/<\/script/g, '<\\/script')});</script>`); process.on('exit', () => { try { fs.unlinkSync(html); } catch {} });
const errs = [], br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const kill = setTimeout(() => { console.log('逾時'); br.close(); process.exit(1); }, +A.timeout * 1000);
try {
  const p = await br.newPage({ viewport: { width: 800, height: 600 } }); p.on('pageerror', (e) => errs.push(e.message.slice(0, 400))); p.on('console', (m) => { const t = m.text(); if (m.type() === 'error') errs.push(t.slice(0, 900)); else if (!/GPU stall/.test(t)) console.log(t.slice(0, 500)); });
  await p.goto('file://' + html);
  const res = await p.evaluate(async (A) => {
    const LY = window.LY_(), GX = LY.GX, G = LY.G, [cw, ch] = A.cell.split('x').map(Number), SS = 2; LY.setDetail(A.level);
    const cv = document.getElementById('c'), R = new GX.WebGLRenderer({ canvas: cv, preserveDrawingBuffer: true }); R.setSize(cw * SS, ch * SS, false); R.shadowMap.enabled = true;
    const S = new GX.Scene(); S.background = new GX.Color(A.bg || (A.mode === 'black' ? '#ffffff' : '#8f979d')); if (A.light) G.uLightDir.value.set(...A.light.split(',').map(Number)).normalize(); if (A.mode === 'clay') G.uMode.value = 1;
    const sun = new GX.DirectionalLight('#ffffff'); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.004; sun.shadow.bias = -0.0006; S.add(sun); S.add(sun.target);
    const L = [], who = A.who.split(','), hide = new Set((A.hide || '').split(',').filter(Boolean)), notes = [];
    const views = A.view.split(','), exprs = (A.expr || '').split(',').filter(Boolean);
    for (const id of who) {
      const her = id === 'lianyue', extra = { ...JSON.parse((her ? A.herlook : A.look) || '{}'), ...(A.looks ? JSON.parse(A.looks)[L.length] : {}) }, look = her ? (A.herlook || A.looks ? extra : undefined) : { form: id, ...extra }, t0 = performance.now();
      if (!her && !(LY.FORMS && LY.FORMS[id])) throw new Error('沒有這個體格：' + id);
      const a = await LY.createAvatar({ look, weapon: A.weapon ? { id: A.weapon } : null, stance: A.weapon ? A.stance || 'drawn' : 'sheathed' }), ms = performance.now() - t0, F = her ? null : LY.FORMS[id];
      a.object.traverse((o) => { if (o.geometry && LY.meshRole(o) === 'outline') o.layers.set(1); }); S.add(a.object);
      const rig = a.fairy.rig, H = F ? F.H : 1.69, eye = F ? F.anat.HEAD.eyeY : 1.525, chin = F ? F.anat.HEAD.chin[1] : 1.4362;
      for (const n of hide) a.object.traverse((o) => { const s = o.userData.slot || '', pt = (o.userData.part || '') + '|' + o.name; if (s.startsWith(n) || (n === 'head' && /head_/.test(pt)) || (n === 'hands' && /arms|hands/.test(pt))) o.userData.off = true; });
      if (!A.weapon || A.clip !== 'portrait') { a.play(A.clip); if (a.fairy.anim.clip !== undefined && a.fairy.anim) a.fairy.anim.snap = true; }
      if (A.mode === 'black') a.object.traverse((o) => { if (o.material && o.material.uniforms) o.userData.blk = 1; });
      L.push({ id, a, ms, H, eye, chin, head: H - chin, x: 0, F });
    }
    // 播到指定時間（固定 1/60 秒一步，結果可重現）
    const vel = +A.v || 0, N = Math.max(1, Math.round(+A.t * 60)); for (const c of L) for (let i = 0; i < N; i++) c.a.update(1 / 60, { velocity: [0, 0, vel], wind: [0, 0, 0] });
    for (const c of L) { const a = c.a, rig = a.fairy.rig; // 擺好姿勢（揹著或拿著）之後才數，數的是真的會畫的
      const seen = (o) => { for (let q = o; q && q !== a.object.parent; q = q.parent) if (!q.visible) return false; return true; }, tris = { d: 0, t: 0 }; /* 祖先藏起來的不算（手上與背上各有一套兵器，只畫一套） */ a.object.traverse((o) => { if (!o.geometry || !seen(o) || o.userData.isProxy) return; tris.d++; tris.t += (o.geometry.userData.lod?.[0] ?? o.geometry.index?.count ?? 0) / 3; });
      notes.push(`${c.id} [${A.level}] 建立 ${c.ms.toFixed(0)} ms，繪製 ${tris.d}，三角面 ${Math.round(tris.t)}，骨 ${rig.bones.length}，鏈 ${rig.chains.length}`);
      if (A.tris) { const m = []; a.object.traverse((o) => { if (o.geometry && seen(o) && !o.userData.isProxy) m.push([Math.round((o.geometry.userData.lod?.[0] ?? o.geometry.index?.count ?? 0) / 3), o.name || o.userData.part || '?', LY.meshRole(o) || '', o.userData.slot || '']); }); notes.push(m.sort((p, q) => q[0] - p[0]).map((r) => '  ' + r.join(' ')).join('\n')); }
    }
    if (A.gaze) { const [x, y] = A.gaze.split(',').map(Number); for (const c of L) c.a.fairy.api.head.setGaze(x, y); }
    const V = { face: [0, 0, 'h'], q34: [35, 0, 'h'], side: [90, 0, 'h'], up: [25, -18, 'h'], down: [25, 20, 'h'], back: [180, 0, 'h', 1.15], half: [20, 0, 'b'], full: [0, 0, 'f'], fullq: [35, 0, 'f'], fullside: [90, 0, 'f'], fullback: [180, 0, 'f'], game: [160, 12, 'g'], hands: [60, 10, 'n'] };
    const cam = new GX.PerspectiveCamera(24, cw / ch, 0.05, 50); cam.layers.enable(1); G.uView.value.set(cw * SS, ch * SS); G.uRes.value.set(cw * SS, ch * SS); G.uLinePx.value = 1.35;
    const cells = [], sheet = document.createElement('canvas'), g = sheet.getContext('2d');
    const shot = (list, at, dist, fov, yaw, pitch, name, cwK = 1) => {
      const w = Math.round(cw * cwK); if (cv.width !== w * SS || cv.height !== ch * SS) R.setSize(w * SS, ch * SS, false); G.uView.value.set(w * SS, ch * SS); G.uRes.value.set(w * SS, ch * SS); cam.aspect = w / ch; cam.fov = fov; cam.updateProjectionMatrix();
      const y = yaw * Math.PI / 180, q = pitch * Math.PI / 180; cam.position.set(at[0] + Math.sin(y) * Math.cos(q) * dist, at[1] + Math.sin(q) * dist, at[2] + Math.cos(y) * Math.cos(q) * dist); cam.lookAt(new GX.Vector3(...at)); cam.updateMatrixWorld(true);
      const d = G.uLightDir.value; sun.position.set(at[0] + d.x * 5, at[1] + d.y * 5, at[2] + d.z * 5); sun.target.position.set(...at);
      for (const c of L) { c.a.object.visible = list.includes(c); c.a.object.traverse((o) => { if (o.userData.off) o.visible = false; }); c.a.distance?.(dist * Math.tan(fov * Math.PI / 360) / Math.tan(12 * Math.PI / 180)); }
      S.updateMatrixWorld(true); R.render(S, cam); const k = document.createElement('canvas'); k.width = w; k.height = ch; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, w, ch);
      if (A.mode === 'black') { const im = x.getImageData(0, 0, w, ch), D = im.data; for (let i = 0; i < D.length; i += 4) { const v = D[i] > 253 && D[i + 1] > 253 && D[i + 2] > 253 ? 255 : 20; D[i] = D[i + 1] = D[i + 2] = v; } x.putImageData(im, 0, 0); }
      let raw = null; if (A.dump) { const gl = R.gl, b = new Uint8Array(cv.width * cv.height * 4); gl.readPixels(0, 0, cv.width, cv.height, gl.RGBA, gl.UNSIGNED_BYTE, b); let h1 = 0x811c9dc5, h2 = 5381; for (let i = 0; i < b.length; i++) { h1 = Math.imul(h1 ^ b[i], 16777619) >>> 0; h2 = (Math.imul(h2, 33) + b[i]) >>> 0; } raw = h1.toString(16) + h2.toString(16); }
      x.font = '12px sans-serif'; x.fillStyle = A.mode === 'black' ? '#000' : '#fff'; x.fillText(name, 6, 15); return { k, name, raw };
    };
    let rows = [];
    const one = (c, v, tag = '') => {
      const aim = A.aim && A.aim.split(',').map(Number); if (aim) { const [yw, pt] = V[v]; return shot([c], [aim[3] || 0, aim[0], aim[2] || 0], 2.1 * (aim[1] || 1), 24, A.yaw !== undefined ? +A.yaw : yw, pt, c.id + ' ' + v + tag); }
      const [yaw0, pitch, kind, m = 1] = V[v], yaw = A.yaw !== undefined ? +A.yaw : yaw0, n = c.id + ' ' + v + tag, y = c.a.object.position.y;
      const o = c.a.fairy.rig.map.head.getWorldPosition(new GX.Vector3()), hd = c.F ? c.F.joints.head : [0, 1.462, -0.010];
      if (kind === 'h') return shot([c], [o.x, o.y + (c.eye - hd[1]) - .015, o.z + 0.02], .95 * m * c.head / .253, 24, yaw, pitch, n);
      if (kind === 'b') return shot([c], [0, .78 * c.H, 0], 2.1 * c.H / 1.69, 24, yaw, pitch, n);
      if (kind === 'g') return shot([c], [0, .60 * c.H, 0], 4.2, 50, yaw, pitch, n);
      if (kind === 'n') { const w = c.a.fairy.rig.map.L_middle1.getWorldPosition(new GX.Vector3()); return shot([c], [w.x, w.y, w.z], .75, 24, yaw, pitch, n); }
      return shot([c], [0, .50 * c.H, 0], 4.3 * c.H / 1.69, 24, yaw, pitch, n);
    };
    /* 連續動作：--clips 一列一個動作（可寫 名稱@速度），--times 一欄一個時間點（秒） */
    if (A.clips || A.times) { const T = (A.times || A.t).split(',').map(Number); for (const c of L) for (const cl of (A.clips || A.clip).split(',')) { const [n, sp] = cl.split('@'), kv = sp !== undefined ? +sp : vel, m = (A.idle || '').split(',').filter(Boolean); c.a.setMoves?.(Object.fromEntries(m.map((q) => q.split(':')))); c.a.teleport?.([0, 0, 0], 0); c.a.play('idle'); for (let i = 0; i < 40; i++) c.a.update(1 / 60, { velocity: [0, 0, 0], wind: [0, 0, 0] }); n[0] === '=' ? c.a.setStance(n.slice(1)) : n === 'attack' ? c.a.attack({ speed: 1 }) : c.a.play(n, { fade: 0.12 }); let k = 0; const r = []; for (const t of T) { for (; k < Math.round(t * 60); k++) c.a.update(1 / 60, { velocity: [0, 0, kv], wind: [0, 0, 0] }); r.push(one(c, views[0], ' ' + n + ' ' + t)); } rows.push(r); } }
    else for (const v of views) {
      if (v === 'lineup') { const W = .62, x0 = -(L.length - 1) / 2 * W; L.forEach((c, i) => { c.a.object.position.x = x0 + i * W; c.a.object.updateMatrixWorld(true); c.a.teleport?.([x0 + i * W, 0, 0], 0); for (let k = 0; k < N; k++) c.a.update(1 / 60, { velocity: [0, 0, vel], wind: [0, 0, 0] }); }); rows.push([shot(L, [0, .92, 0], 9.8, 11.6, +(A.yaw || 0), 0, 'lineup', L.length * .62 * (ch / 520) * (520 / cw) * .62 + .25)]); L.forEach((c) => { c.a.teleport?.([0, 0, 0], 0); for (let k = 0; k < N; k++) c.a.update(1 / 60, { velocity: [0, 0, vel], wind: [0, 0, 0] }); }); continue; }
      if (v === 'turn8') { for (const c of L) rows.push([0, 45, 90, 135, 180, 225, 270, 315].map((y) => { V._t = [y, 0, 'f']; const k = A.yaw; A.yaw = undefined; const r = one(c, '_t', y + '°'); A.yaw = k; return r; })); continue; }
      if (!V[v]) throw new Error('沒有這個視角：' + v);
      if (exprs.length) { for (const c of L) { const r = []; for (const e of exprs) { const H = c.a.fairy.api.head; for (const n of H.names) H.setExpression(n, 0); for (const q of e.split('+')) { const [n, w = 1] = q.split(':'); if (n !== 'rest') H.setExpression(n, +w); } r.push(one(c, v, ' ' + e)); } rows.push(r); } continue; }
      rows.push(L.map((c) => one(c, v)));
    }
    // 排版：每位一欄、每個視角一列（人少視角多時改成橫排）
    let grid = rows; if (!A.clips && !A.times && !exprs.length && !views.some((v) => /lineup|turn8/.test(v)) && L.length < views.length) grid = L.map((_, i) => rows.map((r) => r[i]));
    const wOf = (r) => r.reduce((s, c) => s + c.k.width, 0); sheet.width = Math.max(...grid.map(wOf)); sheet.height = grid.length * ch; grid.forEach((r, j) => { let x = 0; for (const c of r) { g.drawImage(c.k, x, j * ch); x += c.k.width; } });
    return { png: sheet.toDataURL('image/png'), notes, raw: grid.flat().map((c) => [c.name, c.raw]) };
  }, A);
  fs.writeFileSync(out, Buffer.from(res.png.split(',')[1], 'base64')); for (const n of res.notes) console.log(n); if (A.dump) for (const [n, h] of res.raw) console.log('像素', n, h);
} catch (e) { errs.push(String(e.message).slice(0, 1200)); }
clearTimeout(kill); await br.close(); for (const e of [...new Set(errs)].slice(0, 6)) console.log('錯誤：' + e); console.log(errs.length ? `有 ${errs.length} 個錯誤` : '沒有錯誤', out); process.exit(errs.length ? 1 : 0);
