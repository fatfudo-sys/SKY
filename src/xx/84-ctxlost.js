// 84-ctxlost.js — The browser or driver can take the picture away for good (driver update, sleep, too little graphics memory, a hang): every texture, buffer and
// shader is then gone. The game does not rebuild them. Before play starts it reloads by itself, once in ten minutes; otherwise it saves and shows what to do,
// and after a second loss (at 極 at once: nothing lowers that level by itself) offers a lighter picture. The small grey line tells us what was going on when someone sends a screenshot.
(() => {
const XX = window.XX; if (!XX) return; let shown = false; const KEY = 'yunmeng.gpulost', T0 = performance.now(), GPU = (() => { try { return String(gpuName).slice(0, 80); } catch (e) { return ''; } })();
const past = () => { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a.filter(o => o && Date.now() - o.t < 6e5) : []; } catch (e) { return []; } };
const LOWER = { ultra: 'high', high: 'med', med: 'low' };
gl.canvas.addEventListener('webglcontextlost', () => {
  if (shown) return; shown = true; try { XX.save.flush(); } catch (e) { /* no storage */ }
  const before = past(), playing = !!XX.frame && XX.state !== 'title', up = Math.round((performance.now() - T0) / 1000); let kept = false;
  try { localStorage.setItem(KEY, JSON.stringify(before.concat({ t: Date.now(), up, st: XX.state, q: qName }).slice(-5))); kept = past().length > before.length; } catch (e) { /* no storage: never reload by itself */ }
  // 一鍵測效能 draws at levels of its own: then the player's own level and rows count, not what the test was drawing
  const own = XX.perfPick && XX.perfPick.held ? XX.perfPick.held() : null, q = own ? own.q : typeof qName === 'string' ? qName : '', g = own ? own.g : window.GQ ? GQ.get() : {}, rows = Object.keys(g).length > 0, heavy = Object.values(g).includes('ultra'), ult = own ? q === 'ultra' : !!(XX.ultra && XX.ultra());
  const auto = kept && !before.length && !playing, hard = !auto && (ult || heavy);
  const d = document.createElement('div'); d.id = 'xxLost'; d.setAttribute('role', 'alertdialog');
  d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;background:rgba(10,14,16,.86);color:#eef3ea;font:17px/1.7 "Noto Serif TC","Songti TC","PMingLiU",serif';
  const t = document.createElement('div'); t.textContent = auto ? '顯示卡中斷了畫面，正在自動重新載入…' : before.length ? '顯示卡又中斷了畫面，遊戲進度已儲存。可以降低畫質再試。' : hard ? '顯示卡中斷了畫面，遊戲進度已儲存。「極」不會自動降低，若再發生可改用「高」。' : '顯示卡中斷了畫面，遊戲進度已儲存。重新載入即可繼續。';
  d.append(t);
  const btn = (label, act) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = 'font:inherit;min-height:44px;padding:8px 28px;color:#eef3ea;background:#2f4a42;border:1px solid rgba(220,205,160,.6);border-radius:6px;cursor:pointer'; b.onclick = act; d.append(b); return b; };
  const b = btn('重新載入', () => location.reload());
  if ((before.length || hard) && (LOWER[q] || rows && !own)) btn('降低畫質並重新載入', () => { try { const s = Object.assign({}, XX.save.get('settings', null)); if (own) s.quality = LOWER[q]; else { if (LOWER[q] && !(heavy && !ult)) s.quality = LOWER[q]; delete s.gq; delete s.fpsT; } XX.save.set('settings', s); XX.save.flush(); } catch (e) { /* no storage */ } location.reload(); });
  const i = document.createElement('div'); i.style.cssText = 'font-size:12px;opacity:.55'; i.textContent = [XX.frame ? (playing ? '遊戲中' : '標題') : '載入中', up + ' 秒', '畫質 ' + q + (rows ? ' ' + JSON.stringify(g) : '') + (own ? '（測效能中：' + qName + '）' : ''), '第 ' + (before.length + 1) + ' 次', GPU].join('・'); d.append(i);
  document.body.appendChild(d); try { document.exitPointerLock && document.exitPointerLock(); b.focus(); } catch (e) { /* focus is a comfort only */ }
  if (auto) setTimeout(() => location.reload(), 1500);
});
})();
