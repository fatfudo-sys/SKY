// 音樂的離線試聽與量測：用遊戲自己的 src/xx/96-bgm-1..3，在空白頁的 OfflineAudioContext 上每 0.1 秒叫一次同一個 tick。      說明：docs/modules/bgm.md
//   node tools/bgm-render.mjs --out 資料夾 [--piece title,boss,…|all] [--sec 80] [--fight 1..3] [--fightAt 12] [--phases 0,40,80] [--tag 字]   每首一個 mp3＋頻譜圖＋音符記錄
//   node tools/bgm-render.mjs --out 資料夾 --walk      三分鐘的走一圈：宗門 → 野外遇敵 → 首領 → 勝 → 煙雨鎮夜
//   node tools/bgm-render.mjs --out 資料夾 --trim      量每首的響度，算出樂譜裡 TRIM 該填多少（--piece fight 量遭遇疊在每首底曲上：三隻時到 -24，夜裡的底曲輕就跟著輕）
//   node tools/bgm-render.mjs --out 資料夾 --stems --piece …   每件樂器單獨有多響（L: 主奏）
//   node tools/bgm-render.mjs --out 資料夾 --strips    每條音條：音準、峰值、循環接縫；殘響尾巴；壓縮器會不會變大聲
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) if (v[i].startsWith('--')) A[v[i].slice(2)] = v[i + 1] && !v[i + 1].startsWith('--') ? v[++i] : true; }
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.resolve(String(A.out || '.')); fs.mkdirSync(OUT, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright'), br = await chromium.launch(), page = await br.newPage(); page.setDefaultTimeout(0); page.on('pageerror', e => { console.log('頁面錯誤', String(e.stack || e).slice(0, 500)); process.exitCode = 1; });
await page.evaluate(() => { window.XX = { hud: {}, on() {}, reg() {} }; });
for (const f of ['05-snd-early.js', '96-bgm-1-voices.js', '96-bgm-2-score.js', '96-bgm-3-play.js']) await page.addScriptTag({ content: '(()=>{' + fs.readFileSync(path.join(ROOT, 'src/xx', f), 'utf8') + '\n})()' });
await page.evaluate(() => {
  // script: [[秒, 動作, …]]，動作是 player 的方法名
  window.go = async (sec, script, o) => {
    o = o || {}; const SR = 44100, c = new OfflineAudioContext(2, Math.ceil(SR * sec), SR), w = XX.snd.wire(c), K = XX.bgmKit; const st = window.ST || (window.ST = await K.store({ cap: 99 }).load()); st.q = [];
    const pl = K.player(c, w.mus, st, { keepLog: 1e5 }); pl.V.log = []; if (o.lite) pl.lite(true); if (o.solo) { const h = pl.V.hit, g = pl.V.sing; pl.V.hit = (to, q, k, m, t, v, x) => { const id = (x && x.ld ? 'L:' : '') + k; if (o.solo === '?') { (window.IDS = window.IDS || new Set()).add(id); return null; } return id === o.solo ? h(to, q, k, m, t, v, x) : null; }; pl.V.sing = (to, q, k, ...a) => { if (o.solo === '?') { (window.IDS = window.IDS || new Set()).add('L:' + k); return null; } return 'L:' + k === o.solo ? g(to, q, k, ...a) : null; }; } const S = script.slice(), D = [], node = []; let i = 0;
    const doit = now => { pl.now = now; while (i < S.length && S[i][0] <= now + 1e-6) { const [, f, ...a] = S[i++]; pl[f](...a); } pl.tick(now); node.push(pl.stats().nodes); };
    doit(0); const q = t => Math.round(t * SR / 128) * 128 / SR; for (let t = .1; t < sec - .05; t += .1) D.push(c.suspend(q(t)).then(() => { doit(q(t)); return c.resume(); }));
    const t0 = performance.now(), b = await c.startRendering(), ms = performance.now() - t0; const L = b.getChannelData(0), R = b.getChannelData(1), n = b.length, u = new Float32Array(n * 2); for (let k = 0; k < n; k++) { u[k * 2] = L[k]; u[k * 2 + 1] = R[k]; }
    const by = new Uint8Array(u.buffer); let s = ''; for (let k = 0; k < by.length; k += 32768) s += String.fromCharCode.apply(null, by.subarray(k, k + 32768)); return { b64: btoa(s), log: pl.log, notes: pl.V.log, stats: pl.stats(), cpu: +(ms / sec / 10).toFixed(2), nodeMax: Math.max(...node), node };
  };
});
const ff = (a, o) => execFileSync('ffmpeg', ['-hide_banner', '-nostats', '-y', ...a], Object.assign({ stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }, o));
function keep(r, name, o) {
  const raw = path.join(OUT, name + '.f32'); fs.writeFileSync(raw, Buffer.from(r.b64, 'base64')); const IN = ['-f', 'f32le', '-ar', '44100', '-ac', '2', '-i', raw]; let m = {};
  try { const e = execFileSync('bash', ['-c', `ffmpeg -hide_banner -nostats -f f32le -ar 44100 -ac 2 -i "$1" -af ebur128=peak=true -f null - 2>&1`, '_', raw], { encoding: 'utf8', maxBuffer: 1 << 28 }), g = x => { const l = [...e.matchAll(x)]; return l.length ? +l[l.length - 1][1] : NaN; }; m = { lufs: g(/I:\s+(-?[\d.]+|-?inf) LUFS/g), lra: g(/LRA:\s+(-?[\d.]+) LU/g), tp: g(/Peak:\s+(-?[\d.]+) dBFS/g) }; } catch (e) { m = { err: String(e).slice(0, 200) }; }
  if (!o || !o.quiet) {
    const G = o && o.gain ? ['-af', 'volume=' + o.gain + 'dB'] : []; let ext = 'mp3'; try { ff([...IN, ...G, '-b:a', '192k', path.join(OUT, name + '.mp3')]); } catch (e) { ext = 'wav'; ff([...IN, ...G, path.join(OUT, name + '.wav')]); } m.file = name + '.' + ext;
    try { ff([...IN, '-lavfi', 'showspectrumpic=s=1200x420:legend=0:fscale=log:scale=log:drange=90:limit=-15', '-frames:v', '1', path.join(OUT, name + '.png')]); } catch (e) { /* 沒有這個濾鏡 */ }
    fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify({ log: r.log, notes: r.notes }));
  }
  if (!A.raw) fs.unlinkSync(raw); return m;
}
const score = await page.evaluate(() => { const o = {}; for (const [k, p] of Object.entries(XX.bgmScore.P)) o[k] = { name: p.name, lufs: p.lufs, bpm: p.bpm }; for (const [k, p] of Object.entries(XX.bgmScore.J)) o['sting:' + k] = { name: p.name, lufs: p.lufs, len: p.len }; return o; });
const go = (sec, sc, o) => page.evaluate(([a, b, c]) => go(a, b, c), [sec, sc, o || null]);
const scriptOf = (k, sec) => { if (k.startsWith('sting:')) return [[0, 'sting', k.slice(6)]]; if (k === 'boss') { const l = String(A.phases || '0,34,68').split(',').map(Number); return l.map((t, i) => (i ? [t, 'phase', i + 1] : [0, 'boss', 1])); } const s = [[0, 'want', k, { fade: .5 }]]; if (A.fight) s.push([+(A.fightAt || 12), 'layer', +A.fight]); return s; };
if (A.strips) {
  const r = await page.evaluate(async () => {
    const K = XX.bgmKit, st = window.ST = await K.store({ cap: 99 }).load(), o = [];
    for (const [k, q] of Object.entries(st.bufs)) {
      const d = q.b.getChannelData(0), D = q.d, N = []; let worst = 0;
      q.L.forEach((a, i) => {
        const s = Math.round(a.at * q.sr), e = Math.min(d.length, s + Math.round(a.len * q.sr)); let p = 0, en = 0, w = 0, mx = 0; const win = Math.round(q.sr * .1); for (let j = s; j < e; j++) { const x = d[j]; p = Math.max(p, Math.abs(x)); w += x * x; if (j - s >= win) w -= d[j - win] ** 2; mx = Math.max(mx, w / win); } en = 10 * Math.log10(mx);
        const it = { k: D.keys[i], pk: +p.toFixed(2), rms: +en.toFixed(1) };
        if (D.list) { const f0 = K.hz(D.keys[i]), T0 = s + Math.round(q.sr * (D.loop ? .3 : .12)), M = Math.min(e - T0 - 10, Math.round(q.sr * (D.loop ? 2 : .8 * a.len))); const mag = f => { let re = 0, im = 0; const c2 = 2 * Math.cos(2 * Math.PI * f / q.sr); let s1 = 0, s2 = 0; for (let j = 0; j < M; j++) { const h = .5 - .5 * Math.cos(2 * Math.PI * j / M), s0 = d[T0 + j] * h + c2 * s1 - s2; s2 = s1; s1 = s0; } re = s1 - s2 * Math.cos(2 * Math.PI * f / q.sr); im = s2 * Math.sin(2 * Math.PI * f / q.sr); return re * re + im * im; }; let b = -99, bc = 0; for (const h of [1, 2]) for (let c2 = -40; c2 <= 40; c2 += 2) { const v = Math.log(mag(f0 * h * 2 ** (c2 / 1200)) + 1e-20) - (h - 1) * 1.5; if (v > b) { b = v; bc = c2; } } it.cent = bc; }
        if (D.loop) { const a0 = s + Math.round(.15 * q.sr), L = Math.round(D.loop * q.sr); let nm = 0, sm = 0; for (let j = 1; j < 4000; j++) nm = Math.max(nm, Math.abs(d[a0 + j] - d[a0 + j - 1])); sm = Math.abs(d[a0] - d[a0 + L - 1]); it.seam = +(sm / nm).toFixed(2); worst = Math.max(worst, it.seam); }
        N.push(it);
      }); o.push({ k, mb: +q.mb.toFixed(2), N });
    }
    // 殘響與壓縮器
    const c = new OfflineAudioContext(2, 44100 * 4, 44100), rv = K.reverb(c, c.destination), b = c.createBuffer(1, 1, 44100); rv.room(2.5, 3600, 0); b.copyToChannel(new Float32Array([1]), 0); const s = c.createBufferSource(); s.buffer = b; s.connect(rv.inp); s.start(1); const x = (await c.startRendering()).getChannelData(0), E = []; for (let t = 1; t < 4; t += .25) { let e = 0, n = 0; for (let j = t * 44100; j < (t + .25) * 44100; j++) { e += x[j] ** 2; if (Math.abs(x[j]) > 1e-5) n++; } E.push(+(10 * Math.log10(e + 1e-20)).toFixed(1)); }
    const c2 = new OfflineAudioContext(2, 44100 * 2, 44100), w = XX.snd.wire(c2), pl = K.player(c2, w.mus, st), os = c2.createOscillator(), g = c2.createGain(); void pl; g.gain.value = .05; os.frequency.value = 440; os.connect(g); const c3 = c2; void c3; g.connect(pl.inp); os.start(); const y = (await c2.startRendering()).getChannelData(0); let p = 0; for (let j = 44100; j < 88200; j++) p = Math.max(p, Math.abs(y[j])); return { o, E, comp: +(20 * Math.log10(p / .05)).toFixed(2), mb: st.mb, worst: st.worst };
  });
  for (const q of r.o) console.log(q.k.padEnd(6), q.mb + 'MB', q.N.map(n => n.k + ' pk' + n.pk + ' ' + n.rms + 'dB' + (n.cent != null ? ' ' + n.cent + 'c' : '') + (n.seam != null ? ' 縫' + n.seam : '')).join(' · ')); console.log('全部', r.mb.toFixed(1), 'MB；最長一步', r.worst.toFixed(1), 'ms；殘響每 0.25 秒', r.E.join(' '), '；壓縮器小訊號', r.comp, 'dB');
} else if (A.stems) {
  for (const k of A.piece.split(',')) { const sec = +(A.sec || 80); await page.evaluate(() => { window.IDS = new Set(); }); await go(sec, scriptOf(k, sec), { solo: '?' }); const ids = await page.evaluate(() => [...IDS]), o = []; for (const id of ids) o.push([id, keep(await go(sec, scriptOf(k, sec), { solo: id }), 'stem', { quiet: 1 }).lufs]); o.sort((a, b) => b[1] - a[1]); console.log(k.padEnd(12), o.map(([a, b]) => a + ' ' + b).join('  ')); }
} else if (A.walk) {
  const S = [[0, 'want', 'sectDay', { fade: 1 }], [40, 'want', 'wildYun', { fade: 3 }], [66, 'layer', 1], [78, 'layer', 2], [94, 'layer', 0], [101, 'boss', 1], [118, 'phase', 2], [136, 'phase', 3], [153, 'boss', 0, { why: 'win' }], [154, 'want', 'townNight', { fade: 3 }]], r = await go(+(A.sec || 195), S); const m = keep(r, String(A.tag || '走一圈-宗門到野外遇敵到首領到煙雨鎮夜'), { gain: A.gain }); console.log(JSON.stringify(Object.assign(m, { cpu: r.cpu, stats: r.stats }))); console.log(r.log.filter(l => l.w !== 'sec').map(l => l.t + ' ' + l.w + ' ' + l.k).join('\n'));
} else if (A.trim) {
  const T = {}, want = A.piece && A.piece !== true ? A.piece.split(',') : Object.keys(score).concat('fight'); for (const k of want) { const s = score[k], one = async (sc, sec, L) => { const m = keep(await go(sec, sc), 'trim', { quiet: 1 }); return +(L - m.lufs).toFixed(2); }; const cur = await page.evaluate(k => XX.bgmScore.TRIM[k] || 0, k); if (k === 'boss') { T.boss = []; for (let i = 1; i <= 3; i++) T.boss.push(+((cur[i - 1] || 0) + await one([[0, 'boss', i, { short: true }]], 46, s.lufs[i - 1])).toFixed(1)); } else if (k === 'fight') { T.fight = {}; const only = A.host && A.host.split(','); for (const h of Object.keys(score)) { if (/^(sting|title|duel|boss)/.test(h) || only && !only.includes(h)) continue; const L = Math.min(-24, score[h].lufs + 4), run = async lv => keep(await go(76, [[0, 'want', h, { fade: .5 }], [2, 'layer', lv]]), 'trim', { quiet: 1 }).lufs; let v = typeof cur === 'object' && cur[h] != null ? cur[h] : -10, m; for (let i = 0; i < 4; i++) { await page.evaluate(([h, v]) => { const Q = XX.bgmScore.TRIM; if (typeof Q.fight !== 'object') Q.fight = {}; Q.fight[h] = v; }, [h, v]); m = await run(2); if (Math.abs(m - L) < .2) break; v = +(v + (L - m) * 1.5).toFixed(1); } T.fight[h] = v; console.log('fight', h, v, '一隻 ' + await run(1), '三隻 ' + m, '守寨 ' + await run(3), '目標 ' + L); } } else T[k] = +(cur + await one(scriptOf(k), k.startsWith('sting') ? s.len - 3 : 100, s.lufs)).toFixed(1); console.log(k, JSON.stringify(T[k])); }
  console.log(JSON.stringify(T));
} else {
  const want = !A.piece || A.piece === 'all' ? Object.keys(score) : A.piece.split(','); for (const k of want) { const sec = k.startsWith('sting:') ? score[k].len : +(A.sec || 80), r = await go(sec, scriptOf(k, sec), { lite: !!A.lite }), m = keep(r, (A.tag ? A.tag + '-' : '') + score[k].name.replace(/[・]/g, '-') + (A.fight ? '-遭遇' + A.fight : ''), { gain: A.gain }); console.log(k.padEnd(14), JSON.stringify(Object.assign(m, { want: score[k].lufs, cpu: r.cpu, notes: r.notes.length, peakVoices: r.stats.peak, drop: r.stats.dropped, miss: r.stats.missed, late: r.stats.late, nodeMax: r.nodeMax, tickMax: r.stats.tickMax }))); }
}
await br.close();
