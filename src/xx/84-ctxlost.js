// 84-ctxlost.js — The driver can take the picture away for good (driver update, sleep, too little graphics memory, a hang elsewhere): every texture,
// buffer and shader is then gone and the canvas stays black. The game does not rebuild them; it saves and says what to do. Shown once, never reloads by itself.
(() => {
const XX = window.XX; if (!XX) return; let shown = false;
gl.canvas.addEventListener('webglcontextlost', () => {
  if (shown) return; shown = true; try { XX.save.flush(); } catch (e) { /* no storage */ }
  const d = document.createElement('div'); d.id = 'xxLost'; d.setAttribute('role', 'alertdialog');
  d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;background:rgba(10,14,16,.86);color:#eef3ea;font:17px/1.7 "Noto Serif TC","Songti TC","PMingLiU",serif';
  const t = document.createElement('div'); t.textContent = '顯示卡中斷了畫面，遊戲進度已儲存。重新載入即可繼續。';
  const b = document.createElement('button'); b.type = 'button'; b.textContent = '重新載入';
  b.style.cssText = 'font:inherit;padding:8px 28px;color:#eef3ea;background:#2f4a42;border:1px solid rgba(220,205,160,.6);border-radius:6px;cursor:pointer'; b.onclick = () => location.reload();
  d.append(t, b); document.body.appendChild(d); try { document.exitPointerLock && document.exitPointerLock(); b.focus(); } catch (e) { /* focus is a comfort only */ }
});
})();
