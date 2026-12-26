// 00-fullscreen.js — 重新載入頁面後回到全螢幕。
// 登入、換模式、重入仙途都要重新載入頁面，瀏覽器一定會退出全螢幕，而且要玩家再碰一下才准恢復。
// 離開前若在全螢幕就記一筆（一分鐘內有效）；載入時（載入畫面上就行）第一下點擊、觸控或按鍵恢復，成功才收手。
const XX = window.XX, D = document, DE = D.documentElement, KEY = 'xx_fs_back'; if (!XX) return;
const isFs = () => !!(D.fullscreenElement || D.webkitFullscreenElement), ask = DE.requestFullscreen || DE.webkitRequestFullscreen;
const keep = () => { try { if (isFs()) sessionStorage.setItem(KEY, String(Date.now())); } catch (e) { /* storage */ } };
window.addEventListener('beforeunload', keep); window.addEventListener('pagehide', keep);
let on = false, el = null, tm = 0;
const EV = ['click', 'pointerdown', 'pointerup', 'touchend', 'keydown'];
function off() { if (!on) return; on = false; clearTimeout(tm); for (const e of EV) window.removeEventListener(e, go, true); if (el) { el.remove(); el = null; } }
function go(e) {
  if (!on) return; if (isFs()) { off(); return; }
  if (e.type === 'keydown' && (e.key === 'Escape' || e.key === 'F11')) return;
  if (e.type === 'pointerdown' && e.pointerType !== 'mouse') return;      // 觸控要放開手指才算數
  try { const r = DE.requestFullscreen ? DE.requestFullscreen({ navigationUI: 'hide' }) : DE.webkitRequestFullscreen(); if (r && r.catch) r.catch(() => { /* 這一下不算數，等下一下 */ }); } catch (x) { /* fullscreen */ }
}
function start() {
  on = true; for (const e of EV) window.addEventListener(e, go, true);
  el = D.createElement('div'); el.id = 'xxFsBack'; el.setAttribute('role', 'status'); el.textContent = matchMedia('(pointer:coarse)').matches ? '點一下畫面，回到全螢幕' : '點一下畫面或按任意鍵，回到全螢幕';
  el.style.cssText = 'position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483000;pointer-events:none;white-space:nowrap;padding:9px 18px;border-radius:20px;border:1px solid rgba(230,205,134,.6);background:rgba(10,20,24,.86);color:#f6e7b8;font:15px/1.4 "Noto Serif TC","Songti TC","PMingLiU",serif';
  (D.body || DE).appendChild(el);
  const w = () => { if (!on) return; tm = setTimeout(XX.state === 'play' ? () => { if (el) el.style.display = 'none'; } : w, XX.state === 'play' ? 9000 : 1000); }; w();      // 開始玩九秒後提示收起，仍等著第一下
}
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, () => { if (isFs()) off(); });
XX.fsBack = { keep, off, get waiting() { return on; } };
let t = 0; try { t = +sessionStorage.getItem(KEY) || 0; sessionStorage.removeItem(KEY); } catch (e) { /* storage */ }
if (t && Date.now() - t < 60000 && ask && !isFs()) start();
