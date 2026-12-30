// 〈鎮西關・獸潮〉的獸群（src/xx/99-sx-sc-1*.js）自己的試驗場：不需要地圖那一份。
//   node tools/herd-lab.mjs [--file built.html] [--only strip,wall,gate,tumble,near,freeze,perf,rules] [--q high] [--shots DIR] [--w 1280 --h 720]
//   strip 四種獸奔跑的一步（八格）；trot 小跑、roll 翻滾、idle 停住抬頭、mill 擠著、ram 撞門、climb 爬牆，也是連續圖　close 四種獸五公尺   wall 牆上看下去   gate 擠在門口   tumble 被打退   near 從地上近看   freeze 停住抬頭   climbs 猿爬牆   night 血月下、眼睛紅
//   perf 每個畫質：幾隻、幾次繪製、幾個三角、每幀幾毫秒   rules 接口的規矩（數量、打退、嚇退、撞門、爬牆、收拾乾淨、腳不滑）　leave 離開副本自己收掉（要用 --only leave 點名）
//   --dun shouchao  不用假的谷，進真的那一層（打底那一份在的時候），關城、谷、天都是真的
//   --keep 9333  開著不關（給 --attach 用）　--attach 9333  接到開著的那一頁，重新載入這幾個模組再拍（改一次只要幾秒）
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = {}; for (let v = process.argv.slice(2), i = 0; i < v.length; i += 2) A[v[i].replace(/^--/, '')] = v[i + 1];
const { chromium } = createRequire(import.meta.url)('playwright'), sleep = ms => new Promise(r => setTimeout(r, ms)), t0 = Date.now(), log = s => console.log(`[herd ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`), errs = [];
const W = +(A.w || 1280), H = +(A.h || 720), Q = A.q || 'high', want = n => !A.only || A.only.split(',').includes(n), D = path.resolve(A.shots || path.join(os.tmpdir(), 'herd-lab')); fs.mkdirSync(D, { recursive: true });

// ---- 頁面這一邊 ----
export function labSide(DUN) {
  const T = window.HL = window.HL || {}, MD = XX.modi, SC = XX.shouchao = XX.shouchao || {};
  if (T.on) return; T.on = true; window.autoQuality = function () { }; __PERF.armClock();
  // 一層空的：一片谷，照 SC.valley（沒有就用獸群自己的）
  T.mood = { amb: [.62, .60, .74], sun: [1.15, .74, .46], dir: [-.55, .42, -.72], hor: [.30, .20, .17], fog: .55, dark: .9 };
  if (!MD.duns.herdlab) { MD.dungeon('herdlab', { name: '試驗場', save: 'herdlab', minP: 1, doors: { a: { x: -37, y: hAt(-37, -3), z: -3, yaw: 0 } } });
    MD.floor('herdlab', 1, { name: '谷', minP: 1, base: 10, halls: [{ x: 0, z: 0, r: 50, h: 0, H: 40, w: 1 }], ways: [], shell: null, mood: T.mood, start: { x: 0, z: -30, yaw: 0 }, exit: { x: 0, z: -48 }, groups: [], lamps: [] }); }
  // 地：格網一片，用遊戲自己的光
  const VS = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;uniform vec3 uO;out vec3 vP;out vec3 vN;void main(){vP=aP+uO;vN=aN;gl_Position=uVP*vec4(vP,1.);}`;
  const FS = `${window.XM_GLSL}\nin vec3 vP;in vec3 vN;out vec4 o;void main(){vec3 N=normalize(vN),V=normalize(uCam-vP);float n=fbm(vP.xz*.35),m=vnoise(vP.xz*5.),k=vnoise(vP.xz*23.);vec3 a=mix(vec3(.40,.34,.27),vec3(.47,.42,.33),n)*(.82+.2*m+.12*k);a=mix(a,vec3(.36,.33,.30),smoothstep(.85,.6,N.y));o=vec4(fog(xmLight(a,N,V,vP,.95,0.,1.,treeSh1(vP,N)),vP),1.);}`;
  let g = null; T.regrid = () => { g = null; };
  const mk = () => { const h = SC.valley || SC.herd.valley, nx = 97, nz = 200, P = new Float32Array(nx * nz * 6), I = new Uint32Array((nx - 1) * (nz - 1) * 6); let o = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i - 48) * 1.1, z = -30 + j, e = .4, a = h(x - e, z) - h(x + e, z), b = h(x, z - e) - h(x, z + e), l = Math.hypot(a, 2 * e, b); P.set([x, h(x, z), z, a / l, 2 * e / l, b / l], o); o += 6; } o = 0; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; I.set([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], o); o += 6; }
    const v = gl.createVertexArray(); gl.bindVertexArray(v); buf(P); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); buf(I, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
    // 牆：一面平的石牆，中間一道門
    const wp = [], q = (x0, x1, y0, y1, z, n) => { for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]]) wp.push(x, y, z, 0, 0, n); }; q(-46, -12.4, -2, 12, -8.5, 1); q(12.4, 46, -2, 12, -8.5, 1); q(-12.4, -3.7, -2, 12, -6.4, 1); q(3.7, 12.4, -2, 12, -6.4, 1); q(-3.7, 3.7, 7, 12, -6.4, 1); q(-3.7, 3.7, -1, 7, -10.4, 1); const sd = (x, a, b, y, n) => { for (const [z, h] of [[a, -2], [b, -2], [b, y], [a, -2], [b, y], [a, y]]) wp.push(x, h, z, n, 0, 0); }; sd(-3.7, -10.4, -6.4, 7, 1); sd(3.7, -10.4, -6.4, 7, -1); sd(-12.4, -8.5, -6.4, 12, -1); sd(12.4, -8.5, -6.4, 12, 1); for (const [a, b] of [[-46, -8.5], [-12.4, -6.4]]) for (const [x, z] of [[a, b], [-a, b], [-a, -23], [a, b], [-a, -23], [a, -23]]) wp.push(x, 12, z, 0, 1, 0); const w = gl.createVertexArray(); gl.bindVertexArray(w); buf(new Float32Array(wp)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindVertexArray(null); return { v, n: I.length, w, wn: wp.length / 6 }; };
  let pr = null; const draw = () => { const s = MD.live; if (!s || s.fl.dun.id !== 'herdlab') return; if (!pr) pr = program(VS, FS, 'herdLab'); if (!g) g = mk(); gl.useProgram(pr); setCommon(pr); gl.uniform3f(pr.u('uO'), s.x, s.y, s.z); gl.disable(gl.CULL_FACE); gl.bindVertexArray(g.v); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0); if (T.wall !== false) { gl.bindVertexArray(g.w); gl.drawArrays(gl.TRIANGLES, 0, g.wn); } gl.bindVertexArray(null); };
  draw.modi = true; draw.label = 'herdlab'; XX.draw.unshift(draw);
  // 鏡頭
  T.real = !!DUN; window.LOOK = null; const la = M4.lookAt; M4.lookAt = function (e, a, u) { if (LOOK && e === S.cam.pos) return la(LOOK.eye, LOOK.at, u); return la(e, a, u); }; XX.lateTick.push(() => { if (LOOK) for (let k = 0; k < 3; k++) S.cam.pos[k] = LOOK.eye[k]; }); XX.lateTick[XX.lateTick.length - 1].label = 'herdlab:cam';
  const hd = window.heroDraw; window.heroDraw = function () { if (!LOOK) return hd.apply(this, arguments); };
  document.head.insertAdjacentHTML('beforeend', '<style id=hlHide>body>*:not(canvas):not(script){opacity:0!important}canvas.xhud,#xxHud{opacity:0!important}</style>'); if (XX.drawUI) XX.drawUI.length = 0;
  T.cam = (e, a) => { const s = MD.live; LOOK = { eye: [e[0] + s.x, e[1] + s.y, e[2] + s.z], at: [a[0] + s.x, a[1] + s.y, a[2] + s.z] }; S.cam.yaw = Math.atan2(a[0] - e[0], a[2] - e[2]); };
  T.enter = async () => { for (const e of XX.enemySys.list.slice()) XX.enemySys.remove(e); XX.enemySys.tune.spawner = false; if (!MD.enter(DUN || 'herdlab', 1, { dif: 0, force: true })) return 'no'; for (let i = 0; i < 3000; i++) { XX.debug.step(1, 1 / 60); if (MD.run && !XX.move.locks.modi) { if (DUN) { for (const g of MD.run.G) { g.st = 'done'; g.foes = []; g.left = []; } for (const e of XX.enemySys.list.slice()) XX.enemySys.remove(e); } return ''; } if (i % 20 === 0) await new Promise(r => setTimeout(r, 1)); } return 'timeout'; };
  T.step = n => { for (let i = 0; i < n; i++) XX.debug.step(1, 1 / 60); };
  T.frame = n => { for (let i = 0; i < (n || 2); i++) __PERF.frame(16.7); __PERF.syncCanvas(); };
}

// 在頁面裡重新載入這幾個模組
const files = fs.readdirSync(path.join(ROOT, 'src/xx')).filter(f => /^99-sx-sc-1/.test(f)).sort(), modules = () => files.map(f => `try{(function(){'use strict';${fs.readFileSync(path.join(ROOT, 'src/xx', f), 'utf8')}\n})()}catch(e){console.error('[XX load] ${f}',e);window.HLERR=(window.HLERR||'')+'${f} '+(e.stack||e)}`).join('\n');
let br, page, tmp;
const watch = p => { p.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning' && /GL|shader/i.test(m.text())) && !/Failed to load|fonts\.g|net::ERR_|GPU stall/.test(m.text())) errs.push('console: ' + m.text().slice(0, 1200)); }); p.on('pageerror', e => errs.push('pageerror: ' + String(e.stack || e).slice(0, 600))); };
export async function open() {
  if (A.attach) { br = await chromium.connectOverCDP('http://127.0.0.1:' + A.attach); page = br.contexts()[0].pages()[0]; watch(page); page.setDefaultTimeout(0); await page.evaluate(() => { XX.errors.length = 0; window.HLERR = ''; if (XX.shouchao && XX.shouchao.herd) XX.shouchao.herd.dispose(); }); await page.addScriptTag({ content: modules() }); const e = await page.evaluate(() => window.HLERR); if (e) errs.push(e); return page; }
  let file = A.file && path.resolve(A.file); if (!file) { file = tmp = path.join(os.tmpdir(), `herd-lab-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
  br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', ...(A.keep ? ['--remote-debugging-port=' + A.keep] : [])] }); page = await br.newPage({ viewport: { width: W, height: H } }); page.setDefaultTimeout(0); watch(page);
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f).catch(() => false)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return (!l || getComputedStyle(l).display === 'none') && !!document.querySelector('[data-a=new]'); }, 400000, '開不起來'); await page.evaluate(() => document.querySelector('[data-a=new]').click()); await sleep(700); await page.evaluate(() => { const b = document.querySelector('[data-a=skip]'); if (b) b.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 400000, '進不去'); await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, '迴圈'); await until(() => { XX.debug.step(1, 1 / 60); return XX.qzKit.on; }, 200000, '建築'); return page;
}
export const shot = async (n, o) => { const f = path.join(D, n + '.jpg'); await page.screenshot(Object.assign({ path: f, type: 'jpeg', quality: 88 }, o)); log('圖 ' + f); return f; };
export const ev = (f, a) => page.evaluate(f, a);
export const close = async () => { if (A.keep) { console.log('開著：--attach ' + A.keep); await new Promise(() => { }); } if (A.attach) await br.close().catch(() => { }); else { await br.close(); if (tmp) fs.unlinkSync(tmp); } };
export { A, D, Q, W, H, want, log, errs, sleep, page };
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const { main } = await import('./herd-lab-shots.mjs').catch(e => { if (e.code === 'ERR_MODULE_NOT_FOUND') return {}; throw e; }); if (main) await main({ A, D, Q, W, H, want, log, errs, open, shot, ev, close, labSide }); }
