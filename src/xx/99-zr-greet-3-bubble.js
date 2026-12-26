// 99-zr-greet-3-bubble.js — 頭頂的一小張紙：誰在說話、說了什麼（只有畫面；誰說、什麼時候說由 99-zr-greet-2-core.js 決定）
//   XX.greetBubble { say(o) → b, clear(), list, rects }　o = { name, text, at(q) 把人的位置寫進 q、h 頭頂高度、love、lift }；b.done 為真時已經收好
//   純 DOM：最多兩張、重複使用；沒有人說話時每幀只看一個數字。說明見 docs/modules/greet.md
const XX = window.XX; if (!XX || !XX.reg || typeof document === 'undefined') return;
const { min, max, abs, hypot, exp, round } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const P = S.player, CFG = { max: 2, base: 2.5, per: .12, cps: 24, far: 17, near: 5, pad: 8, stray: 150 };
const css = document.createElement('style');
css.textContent = `#xrGreet{position:fixed;inset:0;z-index:11;pointer-events:none;overflow:hidden;display:none;contain:strict}
#xrGreet .g{position:absolute;left:0;top:0;width:max-content;max-width:min(15.6em,72vw);padding:.36em .82em .5em .8em;color:#2a211a;font:500 16px/1.5 "Noto Serif TC","Songti TC","PMingLiU",serif;opacity:0;visibility:hidden;will-change:transform,opacity;transform-origin:50% 100%;
 background:radial-gradient(120% 90% at 18% 8%,#fdf8ea 0,#f7eed8 62%,#eadcbc 100%);border-radius:13px 9px 15px 10px/10px 14px 9px 13px;border:1.5px solid #3a2f25;border-width:1.2px 2px 2.3px 1.4px;box-shadow:0 2px 7px rgba(20,14,8,.34),inset 0 0 12px rgba(150,112,58,.18)}
#xrGreet .g b{display:block;margin:0 0 .02em;font:700 .76em/1.35 "Noto Serif TC","Songti TC",serif;letter-spacing:.09em;color:#93402c;white-space:nowrap}
#xrGreet .g p{margin:0;letter-spacing:.02em;line-break:strict;text-wrap:pretty}#xrGreet .g p i{font-style:normal;color:transparent}
#xrGreet .g svg{position:absolute;left:0;top:100%;width:20px;height:15px;margin:-2.3px 0 0 -10px;overflow:visible}
#xrGreet .g.v b{color:#a8324a}#xrGreet .g.v{background:radial-gradient(120% 90% at 18% 8%,#fffaf2 0,#fbeee4 62%,#efd9cb 100%)}
body.xh-modal #xrGreet,body:not([data-xs=play]) #xrGreet{display:none!important}
body.touch #xrGreet .g{font-size:15px}@media (max-width:480px){body.touch #xrGreet .g{font-size:14px;max-width:14em}}@media (max-height:420px){body.touch #xrGreet .g{font-size:14.5px;max-width:min(17em,44vw)}}`;
document.head.appendChild(css);
const box = document.createElement('div'); box.id = 'xrGreet'; box.setAttribute('aria-hidden', 'true');
const mk = () => {
  const el = document.createElement('div'); el.className = 'g'; el.innerHTML = '<b></b><p><span></span><i></i></p><svg viewBox="0 0 20 15"><path d="M2.4 0C5 5.4 7.6 9.6 9.4 13.6 10.6 9.2 13.6 4.6 17.6 0Z" fill="#f0e4c8"/><path d="M2.2 .6C5 5.6 7.4 9.4 9.4 13.8 10.7 9.4 13.6 4.8 17.8 .6" fill="none" stroke="#3a2f25" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'; box.appendChild(el);
  return { el, nm: el.children[0], a: el.children[1].children[0], z: el.children[1].children[1], tail: el.children[2], on: false, done: true, t: 0, life: 0, k: 0, n: -1, text: '', o: null, x: 0, y: 0, w: 0, h: 0, set: false, tl: 0, blind: 0, seen: true, hid: true, bt: 0, lift: 0, cls: '', tx: '', op: '' };
};
const L = [mk(), mk()], OB = [], Q = { x: 0, y: 0, z: 0, yaw: 0 }, B = XX.greetBubble = { cfg: CFG, list: L, rects: OB, live: 0, box };
let rectT = 0;
// 不可以蓋住的東西：任務列、搖桿、招式、首領血條、提示……每半秒量一次（只在有人說話時）
const KEEP = '#xhPF,#xhBuffs,#xhQuest,#xhMapW,#xhClock,#xhZone,#xhStone,#xhCoin,#xhBtns,#xhSB,#xhBoss,#xhTg,#xpPrompt,#xhPrompt,#xhHint,#xhBanner,#xhStep,#xtStack>*,#xhToasts>*,.mmoChat,#mmoChat', KEEPT = '#xt button,#xt .b,#vjZone .ring,#vj,#vpad button,#vpad .vb,#xtBar>*';
function measure() {
  OB.length = 0; const W = innerWidth, H = innerHeight;
  for (const e of document.querySelectorAll(document.body.classList.contains('touch') ? KEEP + ',' + KEEPT : KEEP)) {
    const r = e.getBoundingClientRect(); if (r.width < 6 || r.height < 6 || r.width * r.height > W * H * .45 || r.right < 0 || r.bottom < 0 || r.left > W || r.top > H) continue;
    if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; OB.push([r.left, r.top, r.right, r.bottom]);
  }
  // 說話的人自己的名牌先藏起來（紙條上有名字）；有任務記號的留著，紙條浮在記號上面
  show(); for (const t of document.querySelectorAll('#sagaTags div')) { if (t.style.display === 'none' || !t.firstChild) continue; const m = t.firstChild.tagName === 'B', n = m ? t.childNodes[1] : t.firstChild; for (const b of L) if (b.on && n && n.nodeValue === b.o.name) { if (m) b.lift = t.offsetHeight + 1; else { t.style.visibility = 'hidden'; HID.push(t); } } }
}
B.measure = measure; const HID = [], show = () => { for (const b of L) b.lift = 0; while (HID.length) HID.pop().style.visibility = ''; };
/** 從鏡頭看得到頭嗎（牆、屋頂擋住就先收起來） */
function blind(x, y, z) {
  const s = XX.solid; if (!s || !s.blocked || XX.interior && XX.interior.active) return false; const c = S.cam.pos, dx = c[0] - x, dy = c[1] - y, dz = c[2] - z, d = hypot(dx, dz); let n = 0;
  for (let l = .7; l < d && l < 14; l += .8) { const k = l / d; if (s.blocked(x + dx * k, z + dz * k, y + dy * k - .5, .12) && ++n > 1) return true; } return false;
}
B.say = o => {
  let b = null; for (const q of L) if (!q.on) { b = q; break; } if (!b) return null; if (!box.parentNode) document.body.appendChild(box);
  b.o = o; b.on = true; b.done = false; b.t = 0; b.k = 0; b.text = String(o.text); b.life = CFG.base + CFG.per * b.text.length; b.n = -1; b.set = false; b.seen = true; b.blind = 0; b.bt = 0; b.nm.textContent = o.name || ''; b.nm.style.display = o.name ? '' : 'none'; b.a.textContent = ''; b.z.textContent = b.text;
  const c = o.love ? 'g v' : 'g'; if (c !== b.cls) b.el.className = b.cls = c; box.style.display = 'block'; b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; B.live++; rectT = 0; cue(); return b;
};
const shut = b => { if (!b.on) return; b.on = false; b.done = true; b.o = null; b.hid = true; b.el.style.visibility = 'hidden'; b.op = '0'; b.el.style.opacity = '0'; if (--B.live <= 0) { B.live = 0; box.style.display = 'none'; show(); } };
B.end = b => { if (b && b.on && b.t < b.life) b.t = b.life; };      // 早一點淡出
B.clear = () => { for (const b of L) shut(b); };
B.tick = dt => { if (!B.live) return; for (const b of L) if (b.on) { b.t += dt; if (b.t > b.life + .4) shut(b); } };
// 一聲很輕的紙響
let cueT = -9;
function cue() {
  if (!S.sfx || typeof AC === 'undefined' || !AC || AC.state !== 'running' || AC.currentTime - cueT < 3) return; try { const t = cueT = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(810, t + .09); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.011, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + .24); } catch (e) { /* 沒有聲音 */ }
}
let hx = 0, hy = 0, over = 0; const hits = (x, y, w, h, r) => x < r[2] + 5 && x + w > r[0] - 5 && y < r[3] + 5 && y + h > r[1] - 5;
function clash(x, y, w, h, me) { over = 0; for (const r of OB) if (hits(x, y, w, h, r)) { over = r; return true; } for (const b of L) if (b !== me && b.on && !b.hid && b.set && b.bx < x + w + 4 && b.bx + b.bw > x - 4 && b.by < y + h + 4 && b.by + b.bh > y - 4) { TMP[0] = b.bx; TMP[1] = b.by; TMP[2] = b.bx + b.bw; TMP[3] = b.by + b.bh; over = TMP; return true; } return false; }
const TMP = [0, 0, 0, 0];
/** 把紙條放在 (hx, hy) 旁：夾在畫面裡，碰到不可遮的東西就往最近的空處挪；真的沒有地方就回傳 false */
function fit(w, h, W, H, me) {
  const p = CFG.pad; hx = clamp(hx, p, max(p, W - w - p)); hy = clamp(hy, p, max(p, H - h - p)); if (!clash(hx, hy, w, h, me)) return true; const x0 = hx, y0 = hy; let bx = 0, by = 0, bd = 1e9;
  for (let k = 0; k < 4; k++) {      // 四個方向各讓一次，再不行沿那個方向讓第二次
    let x = x0, y = y0; for (let n = 0; n < 5; n++) { if (!clash(x, y, w, h, me)) { const d = abs(x - x0) + abs(y - y0) * 1.15 + (y > y0 ? 40 : 0); if (d < bd) { bd = d; bx = x; by = y; } break; } const r = over; if (k === 0) y = r[1] - h - 6; else if (k === 1) x = r[0] - w - 6; else if (k === 2) x = r[2] + 6; else y = r[3] + 6; if (x < p || y < p || x + w > W - p || y + h > H - p) break; }
  }
  if (bd > CFG.stray) return false; hx = bx; hy = by; return true;
}
XX.reg('drawUI', function greetBubble() {
  if (!B.live) return; const M = typeof VP !== 'undefined' ? VP : null, dt = min(.1, XX.rawDt || .016); if (!M || XX.state !== 'play') return; if ((rectT -= dt) <= 0) { rectT = .5; measure(); }
  const r = XX.canvasRect(), W = innerWidth, H = innerHeight, cp = S.cam.pos;
  for (const b of L) {
    if (!b.on) continue; const o = b.o; o.at(Q); const x = Q.x, y = Q.y + (typeof o.h === 'function' ? o.h() : o.h || 1.8), z = Q.z, w = M[3] * x + M[7] * y + M[11] * z + M[15]; let ok = w > .3;
    if ((b.bt -= dt) <= 0) { b.bt = .3; b.blind = blind(x, y - .15, z) ? b.blind + 1 : 0; b.seen = b.blind < 2; } if (!b.seen) ok = false;
    if (ok) {
      const nx = (M[0] * x + M[4] * y + M[8] * z + M[12]) / w, ny = (M[1] * x + M[5] * y + M[9] * z + M[13]) / w, sx = r.left + (nx * .5 + .5) * r.width, sy = r.top + (.5 - ny * .5) * r.height; if (abs(nx) > 1.12 || ny < -1.05 || ny > 1.35) ok = false;
      else {
        const d = hypot(cp[0] - x, cp[1] - y, cp[2] - z) / (XX.lensK || 1), sc = 1.04 - .20 * clamp((d - CFG.near) / (CFG.far - CFG.near), 0, 1), bw = b.w * sc, bh = b.h * sc; hx = sx - bw * .5; hy = sy - bh - 14 - b.lift; const ty = hy;
        if (!fit(bw, bh, W, H, b)) ok = false; else {
          const k = b.set ? 1 - exp(-dt * (abs(hx - b.bx) + abs(hy - b.by) > 60 ? 9 : 22)) : 1; b.bx = b.set ? b.bx + (hx - b.bx) * k : hx; b.by = b.set ? b.by + (hy - b.by) * k : hy; b.bw = bw; b.bh = bh; b.set = true; b.gap = abs(hy - ty);
          const tx = 'translate3d(' + (round(b.bx * 2) / 2) + 'px,' + (round((b.by - (1 - b.k) * -6) * 2) / 2) + 'px,0) scale(' + sc.toFixed(2) + ')'; if (tx !== b.tx) { b.tx = tx; b.el.style.transformOrigin = '0 0'; b.el.style.transform = tx; }
          const tl = clamp(round((sx - b.bx) / sc), 17, b.w - 17), tv = b.by + bh < sy + 2 ? 1 : 0; if (tl !== b.tl) { b.tl = tl; b.tail.style.left = tl + 'px'; } if (tv !== b.tv) { b.tv = tv; b.tail.style.display = tv ? '' : 'none'; } b.sx = sx; b.sy = sy;
        }
      }
    }
    const want = ok && b.t < b.life ? 1 : 0; b.k += clamp(want - b.k, -dt * 3.6, dt * 4.5); const op = b.k <= .01 ? '0' : b.k.toFixed(2); if (op !== b.op) { b.op = op; b.el.style.opacity = op; } const hid = op === '0'; if (hid !== b.hid) { b.hid = hid; b.el.style.visibility = hid ? 'hidden' : 'visible'; }
    const n = min(b.text.length, (max(0, b.t - .12) * CFG.cps) | 0); if (n !== b.n) { b.n = n; b.a.textContent = b.text.slice(0, n); b.z.textContent = b.text.slice(n); }
  }
}, 'greetBubble');
