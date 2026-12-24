// 妝奩：紙娃娃介面。只透過 fairy.setLook() 與角色溝通，可整組搬進你的遊戲。
import * as GX from '../gl/index.js';
import { OUTFITS, HAIRS, DEFAULT_LOOK, mergeLook, cleanLook, RANGE } from '../custom/wardrobe.js';
import * as FACE from '../custom/faces.js';
import { HANDLES, BODY } from '../custom/shape.js';
import { SLOTS } from '../custom/tint.js';
import { dyesOf, SCHEMES, LOOKS } from '../custom/dyes.js';

const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; }, clamp = GX.MathUtils.clamp, KEY = 'xianzi.look';
const EYE_D = { // 眼型小圖：上瞼、下瞼、虹膜高低
  apricot: 'M6 19Q20 3 40 11L44 9M8 20Q22 29 40 13', phoenix: 'M5 21Q20 8 41 9L46 5M7 21Q24 26 41 10', peach: 'M5 21Q18 7 39 13L45 15M7 21Q26 29 40 15', deer: 'M8 18Q20 0 38 12L41 13M9 19Q22 32 38 14', willow: 'M4 20Q20 10 42 12L47 10M6 20Q24 25 42 13' };
const HAIR_D = {
  yunfeng: 'M24 6c6 0 9 3 9 6M15 12c0-4 4-6 9-6M12 40V22c0-8 5-11 12-11s12 3 12 11v18M12 24c5-2 9-5 12-11 3 6 7 9 12 11M8 9h8M33 9h7', moon: 'M24 4c5 0 7 2 7 5s-3 4-7 4-7-1-7-4 2-5 7-5zM11 42V23c0-7 5-10 13-10s13 3 13 10v19M14 24c5-1 8-5 10-10 2 5 5 9 10 10M8 5a4 4 0 1 0 3 6M31 8h9',
  tail: 'M24 9c-8 0-12 5-12 12 5-1 9-4 11-8 3 4 8 7 13 8 0-7-4-12-12-12zM20 8l4-5 4 5M27 7c10-1 14 7 12 17-1 7-4 11-3 18M31 8c5 3 6 10 4 17', loops: 'M22 14C14 14 5 13 5 8s9-6 13-1M26 14c8 0 17-1 17-6s-9-6-13-1M20 13c0-5 2-8 4-8s4 3 4 8M12 42V25c0-8 5-11 12-11s12 3 12 11v17M14 26c5-1 8-5 10-11 2 6 5 10 10 11' };
const FIT_D = { shuangyue: 'M18 6l6 5 6-5 5 4 7 20-8 4-4-12v8l4 14H14l4-14v-8l-4 12-8-4 7-20zM17 22h14M20 44v-8M28 44v-8', susha: 'M18 6l6 8 6-8 5 4 6 26-7 3-4-16 6 21H12l6-21-4 16-7-3 6-26zM17 21h14M22 22v14M27 22v12' };
const svg = (d, w = 48, h = 46) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}"/></svg>`;

export function saveLook(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* 沙盒環境可能禁用儲存 */ } }
export function loadLook() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } }

/** host: {cam, canvas, fairy, view(name), onMode(mode|null)}；mode：'outfit'|'hair'|'face'|'body' */
export function makeDressing(host) {
  const { fairy } = host; let tab = 'outfit', sub = 'eye', open = false, busy = false; const TABS = { outfit: '衣裳', hair: '髮型', face: '容顏', body: '身形' }, SUBS = { eye: '眼睛', mouth: '口鼻', face: '臉型' };
  const box = el(`<aside id="dress" aria-label="妝奩：更換造型" hidden><div id="dtabs" role="tablist" aria-label="造型分類">${Object.entries(TABS).map(([k, n]) => `<button role="tab" id="dt-${k}" data-tab="${k}" aria-controls="dbody">${n}</button>`).join('')}</div>
    <div id="dbody" role="tabpanel" tabindex="-1"></div>
    <div id="dfoot"><button data-do="random" title="隨機換衣服、髮型、眼型與配色；用拉點或滑桿捏過的臉和身形會保留">隨機</button><button data-do="undo">上一步</button><button data-do="reset">重設本頁</button><button data-do="code">造型碼</button><button data-do="close" class="main">完成</button></div></aside>`);
  const dots = el('<div id="dots" hidden></div>'), dlg = el('<dialog id="dcode" aria-labelledby="dct"><form method="dialog"><h2 id="dct">造型碼</h2><p>複製下方文字即可保存；貼上別的造型碼再按「套用」就會換上。</p><textarea rows="7" spellcheck="false" aria-label="造型碼"></textarea><p class="msg" role="status"></p><div><button value="close">關閉</button><button type="button" data-c="copy">複製</button><button type="button" data-c="apply" class="main">套用</button></div></form></dialog>');
  document.body.append(dots, box, dlg); const body = box.querySelector('#dbody'), $ = (s) => box.querySelector(s);
  const look = () => fairy.look, past = []; const undoBtn = () => { $('[data-do=undo]').disabled = !past.length; }, snap = () => { const j = JSON.stringify(look()); if (past.at(-1) !== j) past.push(j); if (past.length > 40) past.shift(); undoBtn(); };
  const same = (patch) => JSON.stringify(mergeLook(look(), patch)) === JSON.stringify(mergeLook(look(), {}));

  /* ── 套用（排隊，避免換裝時重入） ── */
  let queue = null, live = null, raf = 0;
  async function apply(patch, { record = true, redraw = true } = {}) {
    if (busy) { queue = [patch, { record, redraw }]; return; } if (record) { if (same(patch)) return; snap(); } busy = true; const swap = (patch.outfit && patch.outfit !== look().outfit) || (patch.hair && patch.hair !== look().hair); if (swap) { box.setAttribute('aria-busy', 'true'); await new Promise((r) => setTimeout(r, 40)); }
    try { await fairy.setLook(patch); saveLook(look()); } finally { busy = false; box.removeAttribute('aria-busy'); } if (redraw) draw(); if (queue) { const q = queue; queue = null; await apply(...q); }
  }
  /** 拖曳中：每幀最多一次，放手才重算表情與物理 */
  function applyLive(patch) { live = patch; if (!raf) raf = requestAnimationFrame(async () => { raf = 0; const p = live; live = null; if (p && !busy) { busy = true; try { await fairy.setLook(p, { live: true }); } finally { busy = false; } } }); }
  const full = (l) => ({ ...l, colors: { ...Object.fromEntries(Object.keys(SLOTS).map((k) => [k, null])), ...l.colors }, body: { ...Object.fromEntries(Object.keys(BODY).map((k) => [k, null])), ...l.body }, face: { eyeSize: null, eyeTilt: null, iris: null, mouthSize: null, shape: null, mouth: null, ...l.face, pts: { ...Object.fromEntries(Object.keys(HANDLES).map((k) => [k, null])), ...(l.face?.pts || {}) } } });

  /* ── 畫面 ── */
  const cards = (name, items, cur) => `<div class="cards" role="radiogroup" data-kind="${name}" aria-label="${{ outfit: '服裝', hair: '髮型', eye: '眼型' }[name]}">${items.map(([v, n, pic]) => `<button role="radio" aria-checked="${v === cur}" data-set="${name}" data-v="${v}">${pic}<span>${n}</span></button>`).join('')}</div>`;
  const dye = (slot) => { const cur = look().colors[slot] || SLOTS[slot].src, list = dyesOf(slot); return `<div class="dye" data-slot="${slot}"><b>${SLOTS[slot].name}</b><div role="radiogroup" aria-label="${SLOTS[slot].name}">${list.map(([n, h]) => `<button role="radio" aria-checked="${h.toLowerCase() === cur.toLowerCase()}" aria-label="${n}" title="${n}" data-hex="${h}"></button>`).join('')}<label class="own${list.some(([, h]) => h.toLowerCase() === cur.toLowerCase()) ? '' : ' on'}" title="自訂顏色" data-hex="${cur}"><input type="color" value="${cur}" aria-label="${SLOTS[slot].name}自訂顏色"></label></div></div>`; };
  const slide = (path, name, lo, hi, v, min = -1, max = 1) => `<label class="sl"><b>${name}</b><i>${lo}</i><input type="range" min="${min}" max="${max}" step="0.01" value="${v}" data-path="${path}" aria-label="${name}（${lo}到${hi}）"><i>${hi}</i></label>`;
  const texts = (kind, name, items) => `<div class="texts" role="group" aria-label="${name}"><b>${name}</b>${items.map(([n, , on], i) => `<button data-${kind}="${i}" ${on === undefined ? '' : `aria-pressed="${!!on}"`}>${n}</button>`).join('')}</div>`;
  const PAGES = {
    outfit: () => { const l = look(), o = OUTFITS[l.outfit], sl = [...new Set([...o.slots])]; return cards('outfit', Object.entries(OUTFITS).map(([k, v]) => [k, v.name, svg(FIT_D[k])]), l.outfit) + texts('scheme', '配色', SCHEMES[l.outfit].map(([n, c]) => [n, 0, o.slots.every((s) => (l.colors[s] || null) === (c[s] || null))])) + sl.map(dye).join('') + texts('look', '套裝', LOOKS.map(([n]) => [n])); },
    hair: () => cards('hair', Object.entries(HAIRS).map(([k, v]) => [k, v.name, svg(HAIR_D[k])]), look().hair) + ['hair', 'hairTip', ...HAIRS[look().hair].slots].map(dye).join(''),
    face: () => { const f = look().face, eye = FACE.EYES, seg = `<div class="segs" role="group" aria-label="部位">${Object.entries(SUBS).map(([k, n]) => `<button data-sub="${k}" aria-pressed="${k === sub}">${n}</button>`).join('')}</div><p class="tip">直接拖曳臉上的圓點，左右會一起動；把視角轉到側面可調前後。連按兩下還原該點。</p>`;
      if (sub === 'eye') return seg + cards('eye', Object.entries(eye).map(([k, v]) => [k, v.name, `<svg viewBox="0 0 50 34" aria-hidden="true"><path d="${EYE_D[k] || EYE_D.apricot}"/><circle cx="24" cy="${k === 'deer' ? 15 : 16}" r="${k === 'deer' ? 7.5 : k === 'willow' ? 4.6 : 6}"/></svg>`]), f.eye) + slide('face.eyeSize', '大小', '小', '大', f.eyeSize || 0, -RANGE.eyeSize, RANGE.eyeSize) + slide('face.eyeTilt', '眼尾', '垂', '揚', f.eyeTilt || 0, -RANGE.eyeTilt, RANGE.eyeTilt) + slide('face.iris', '瞳仁', '小', '大', f.iris || 0, -RANGE.iris, RANGE.iris) + dye('iris') + dye('shadow') + dye('brow');
      if (sub === 'mouth') return seg + (FACE.MOUTHS ? texts('mouth', '嘴型', Object.entries(FACE.MOUTHS).map(([k, v]) => [v.name, k, (f.mouth || Object.keys(FACE.MOUTHS)[0]) === k])) : '') + slide('face.mouthSize', '大小', '小', '大', f.mouthSize || 0, -RANGE.mouthSize, RANGE.mouthSize) + dye('lip');
      return seg + (FACE.FACES ? texts('shape', '臉型', Object.entries(FACE.FACES).map(([k, v]) => [v.name, k, (f.shape || Object.keys(FACE.FACES)[0]) === k])) : '') + dye('skin'); },
    body: () => Object.entries(BODY).map(([k, b]) => slide('body.' + k, b.name, b.lo, b.hi, look().body[k] || 0)).join('') + dye('skin'),
  };
  function draw() { const y = body.scrollTop, foc = document.activeElement?.closest?.('#dbody') && [...body.querySelectorAll('button,input')].indexOf(document.activeElement); box.querySelectorAll('[data-tab]').forEach((b) => { b.setAttribute('aria-selected', b.dataset.tab === tab); b.tabIndex = b.dataset.tab === tab ? 0 : -1; }); body.setAttribute('aria-labelledby', 'dt-' + tab); body.innerHTML = PAGES[tab](); for (const e of body.querySelectorAll('[data-hex]')) e.style.setProperty('--c', e.dataset.hex); body.scrollTop = y; if (foc >= 0) body.querySelectorAll('button,input')[foc]?.focus({ preventScroll: true }); undoBtn(); dots.hidden = !(open && tab === 'face'); if (!dots.hidden) buildDots(); }
  function go(t) { const ch = t !== tab; tab = t; if (ch) body.scrollTop = 0; draw(); host.onMode(open ? tab : null, sub); }

  /* ── 事件 ── */
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tab) return go(d.tab); if (d.sub) { sub = d.sub; return go('face'); }
    if (d.set === 'outfit' || d.set === 'hair') return apply({ [d.set]: d.v }); if (d.set === 'eye') { peek(); return apply({ face: { eye: d.v } }); }
    if (d.hex) { const s = b.closest('.dye').dataset.slot; return apply({ colors: { [s]: d.hex.toLowerCase() === SLOTS[s].src.toLowerCase() ? null : d.hex } }); }
    if (d.scheme) { const o = OUTFITS[look().outfit]; return apply({ colors: { ...Object.fromEntries(o.slots.map((s) => [s, null])), ...SCHEMES[look().outfit][d.scheme][1] } }); }
    if (d.look) { const L = LOOKS[d.look][1]; return apply(full({ ...L, body: look().body, face: keepFace(L.face) })); }
    if (d.shape || d.mouth) { peek(); const kind = d.shape ? 'shape' : 'mouth', T = d.shape ? FACE.FACES : FACE.MOUTHS, k = Object.keys(T)[d[kind]], ids = Object.entries(HANDLES).filter(([, h]) => h.tab === (d.shape ? 'face' : 'mouth')).map(([i]) => [i, null]); return apply({ face: { [kind]: k, pts: { ...Object.fromEntries(ids), ...T[k].pts } } }); }
    if (d.do === 'close') return toggle(false); if (d.do === 'undo') { const p = past.pop(); if (p) apply(full(JSON.parse(p)), { record: false }); return; }
    if (d.do === 'reset') return apply(resetPage());
    if (d.do === 'random') return apply(randomLook()); if (d.do === 'code') { dlg.querySelector('textarea').value = JSON.stringify(look()); dlg.querySelector('.msg').textContent = ''; dlg.showModal(); }
  });
  /** 只重設畫面上看得到的項目 */
  function resetPage() {
    const nil = (ks) => Object.fromEntries(ks.map((k) => [k, null])), ptsOf = (t) => nil(Object.keys(HANDLES).filter((k) => HANDLES[k].tab === t));
    if (tab === 'outfit') return { colors: nil(OUTFITS[look().outfit].slots) }; if (tab === 'hair') return { colors: nil(['hair', 'hairTip', ...HAIRS[look().hair].slots]) }; if (tab === 'body') return { body: null, colors: nil(['skin']) };
    return sub === 'eye' ? { face: { eye: 'apricot', ...nil(['eyeSize', 'eyeTilt', 'iris']), pts: ptsOf('eye') }, colors: nil(['iris', 'shadow', 'brow']) } : sub === 'mouth' ? { face: { ...nil(['mouth', 'mouthSize']), pts: ptsOf('mouth') }, colors: nil(['lip']) } : { face: { shape: null, pts: ptsOf('face') }, colors: nil(['skin']) };
  }
  /** 手動捏過的臉不會被整體造型或隨機蓋掉 */
  const keepFace = (f) => { const c = look().face; return Object.keys(c.pts || {}).length || c.eyeSize || c.eyeTilt || c.iris || c.mouthSize || c.shape || c.mouth ? c : f; };
  $('#dtabs').addEventListener('keydown', (e) => { const k = Object.keys(TABS), i = k.indexOf(tab), n = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!n) return; e.preventDefault(); e.stopPropagation(); go(k[(i + n + k.length) % k.length]); $(`#dt-${tab}`).focus(); });
  box.addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow') || (e.target.matches('input') && /^(Home|End|PageUp|PageDown| )$/.test(e.key))) e.stopPropagation(); });
  const pathPatch = (p, v) => { const [a, b] = p.split('.'); return { [a]: { [b]: v } }; }; let sliding = false;
  // 用滑鼠或手指拖到中間附近時吸附到 0；鍵盤微調不吸附
  let held = false; box.addEventListener('pointerdown', () => { held = true; }); box.addEventListener('keydown', () => { held = false; }); const center = (t) => (held && Math.abs(+t.value) < 0.02 * (+t.max) ? 0 : +t.value);
  box.addEventListener('input', (e) => { const t = e.target; if (!sliding) { snap(); sliding = true; } if (t.dataset.path) applyLive(pathPatch(t.dataset.path, center(t))); else if (t.type === 'color') { t.parentElement.style.setProperty('--c', t.value); applyLive({ colors: { [t.closest('.dye').dataset.slot]: t.value } }); } });
  box.addEventListener('change', (e) => { const t = e.target; sliding = false; live = null; if (t.dataset.path) apply(pathPatch(t.dataset.path, center(t)), { record: false }); else if (t.type === 'color') apply({ colors: { [t.closest('.dye').dataset.slot]: t.value } }, { record: false }); });
  dlg.addEventListener('click', async (e) => { const c = e.target.dataset?.c, ta = dlg.querySelector('textarea'), msg = dlg.querySelector('.msg'); if (c === 'copy') { ta.select(); try { await navigator.clipboard.writeText(ta.value); msg.textContent = '已複製'; } catch { msg.textContent = '請按 Ctrl+C（Mac 為 ⌘C）複製已選取的文字'; } } if (c === 'apply') { let o; try { o = JSON.parse(ta.value); } catch { msg.textContent = '這段文字不是完整的造型碼，請確認從第一個 { 複製到最後一個 }'; return; } const k = cleanLook(o); if (!Object.keys(k).length) { msg.textContent = '這不是造型碼。請貼上從「造型碼」視窗複製的整段文字'; return; } await apply(full({ ...DEFAULT_LOOK, ...k, colors: k.colors || {}, body: k.body || {}, face: { eye: 'apricot', ...k.face } })); dlg.close(); } });
  dlg.addEventListener('keydown', (e) => e.stopPropagation());
  function randomLook() { const p = (a) => a[Math.floor(Math.random() * a.length)], r = (k) => p(dyesOf(k))[1], o = p(Object.keys(OUTFITS)); return full({ outfit: o, hair: p(Object.keys(HAIRS)), colors: { ...p(SCHEMES[o])[1], hair: r('hair'), hairTip: r('hairTip'), iris: r('iris'), lip: r('lip'), hairband: r('hairband'), skin: p(dyesOf('skin').slice(0, 5))[1] }, body: look().body, face: keepFace({ eye: p(Object.keys(FACE.EYES)), pts: {} }) }); }

  /* ── 臉上拉點 ── */
  const wp = new GX.Vector3(), sp = new GX.Vector3(), nrm = new GX.Vector3(), q = new GX.Quaternion(); let items = [], drag = null, peekT = 0; const fingers = new Map(); let gap = 0;
  /** 換預設時先把圓點收起來，讓人看清楚臉 */
  function peek() { dots.classList.add('peek'); clearTimeout(peekT); peekT = setTimeout(() => dots.classList.remove('peek'), 1800); }
  function buildDots() { if (items.sub === sub) return; dots.replaceChildren(); items = []; items.sub = sub; for (const [id, h] of Object.entries(HANDLES)) if (h.tab === sub) for (const side of h.mid ? [1] : [1, -1]) { const b = el(`<button aria-label="${h.name}${h.mid ? '' : side > 0 ? '（左）' : '（右）'}，方向鍵微調"><i></i><span>${h.name}</span></button>`); dots.append(b); items.push({ id, h, side, b }); b.addEventListener('pointerdown', (e) => down(e, nearest(e))); b.addEventListener('keydown', (e) => nudge(e, items.find((i) => i.b === b))); b.addEventListener('dblclick', (e) => apply({ face: { pts: { [nearest(e).id]: null } } })); } }
  /** 觸控範圍會重疊：一律取圓心離指尖最近的點 */
  const nearest = (e) => { let best = null, m = 1e9; for (const it of items) { if (it.b.style.visibility === 'hidden') continue; const r = it.b.getBoundingClientRect(), d = Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY); if (d < m) { m = d; best = it; } } return best; };
  const offsetOf = (id) => (look().face.pts[id] || [0, 0, 0]).slice(), limit = (v, h) => { const l = Math.hypot(...v); return l > h.max ? v.map((x) => x * h.max / l) : v; }, R3 = (v) => v.map((x) => Math.round(x * 100) / 100);
  function shift(it, dx, dy, v0) { // 螢幕像素 → 頭部座標（公釐）
    const { cam } = host, H = innerHeight, px = 2 * wp.copy(it.w).sub(cam.position).dot(cam.getWorldDirection(nrm)) * Math.tan(cam.fov * Math.PI / 360) / H, r = new GX.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new GX.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), k = 1000 / (fairy.object.scale.x * fairy.rig.warp.headScale);
    const d = r.multiplyScalar(dx * px).addScaledVector(u, -dy * px).applyQuaternion(fairy.rig.map.head.getWorldQuaternion(q).invert()).multiplyScalar(k); const e = cam.position.clone().sub(it.w).normalize().applyQuaternion(q), m = [d.x * it.side, d.y, d.z], eye = [e.x * it.side, e.y, e.z];
    return R3(fairy.solveHandle(it.id, v0, m, eye, (v) => limit(v, it.h)));
  }
  function down(e, it) {
    e.preventDefault(); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) { drag?.cancel(); gap = 0; e.target.setPointerCapture?.(e.pointerId); return; } if (drag || !it) return;
    it.b.focus({ preventScroll: true }); it.b.setPointerCapture(e.pointerId); const el0 = it.b, before = JSON.stringify(look()), had = past.length; dots.classList.remove('peek'); dots.classList.add('on'); el0.classList.add('on');
    const g = drag = { it, id: e.pointerId, x: e.clientX, y: e.clientY, v0: offsetOf(it.id), v: null };
    const mv = (m) => { if (m.pointerId !== g.id) return; if (!g.v && Math.hypot(m.clientX - g.x, m.clientY - g.y) < 1.5) return; if (!g.v) snap(); g.v = shift(it, m.clientX - g.x, m.clientY - g.y, g.v0); const full = Math.hypot(...g.v) > it.h.max * 0.985; el0.classList.toggle('max', full); el0.lastElementChild.textContent = full ? it.h.name + '，已到極限' : it.h.name; applyLive({ face: { pts: { [it.id]: g.v } } }); };
    const stop = () => { el0.removeEventListener('pointermove', mv); el0.removeEventListener('pointerup', end); el0.removeEventListener('pointercancel', end); dots.classList.remove('on'); el0.classList.remove('on', 'max'); el0.lastElementChild.textContent = it.h.name; drag = null; live = null; }, end = (u) => { if (u.pointerId !== g.id) return; stop(); if (g.v) apply({ face: { pts: { [it.id]: g.v } } }, { record: false, redraw: false }); };
    g.cancel = () => { stop(); if (g.v) { past.length = had; undoBtn(); apply({ face: { pts: { [it.id]: JSON.parse(before).face.pts[it.id] || null } } }, { record: false, redraw: false }); } };
    el0.addEventListener('pointermove', mv); el0.addEventListener('pointerup', end); el0.addEventListener('pointercancel', end);
  }
  // 圓點上也能滾輪與雙指縮放
  dots.addEventListener('wheel', (e) => { e.preventDefault(); host.zoom?.(Math.exp(clamp(e.deltaY, -120, 120) * 0.0012)); }, { passive: false });
  dots.addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (!f) return; f[0] = e.clientX; f[1] = e.clientY; if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) host.zoom?.(gap / d); gap = d; } });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { fingers.delete(e.pointerId); gap = 0; });
  function nudge(e, it) { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); const v = offsetOf(it.id); v[0] += it.h.mid ? 0 : k[0] * it.side * 0.4; v[1] += k[1] * 0.4; const t = performance.now(), cont = nudge.id === it.id && t - nudge.t < 1000; nudge.id = it.id; nudge.t = t; apply({ face: { pts: { [it.id]: R3(limit(v, it.h)) } } }, { redraw: false, record: !cont }); }
  /** 每幀呼叫：把拉點釘在臉上；轉到背面的點隱藏 */
  function update() { if (dots.hidden) return; const { cam } = host, W = innerWidth, H = innerHeight, f = nrm.set(0, 0, 1).applyQuaternion(fairy.rig.map.head.getWorldQuaternion(q)), view = cam.position.clone().sub(fairy.rig.map.head.getWorldPosition(wp)).normalize(), rt = new GX.Vector3(1, 0, 0).applyQuaternion(q), front = view.dot(f), sideK = view.dot(rt);
    for (const it of items) { it.w = fairy.handlePos(it.h, it.side, it.w || new GX.Vector3()); sp.copy(it.w).project(cam); const vis = drag?.it === it || (it.h.mid ? front > -0.15 : front + sideK * it.side * 0.9 > 0.12); it.b.style.visibility = vis ? '' : 'hidden'; it.b.style.transform = `translate(${((sp.x + 1) / 2 * W).toFixed(1)}px,${((1 - sp.y) / 2 * H).toFixed(1)}px)`; } }
  function toggle(v = !open, focus = false) { open = v; box.hidden = !open; document.body.classList.toggle('dressing', open); if (open) { draw(); if (focus) $(`#dt-${tab}`).focus({ preventScroll: true }); } else { dots.hidden = true; if (focus) document.querySelector('#dressbtn')?.focus({ preventScroll: true }); } host.onMode(open ? tab : null, sub); }
  return { toggle, update, go: (t, s) => { if (s) sub = s; if (!open) toggle(true); go(t); }, apply, randomLook, full, get open() { return open; }, get dragging() { return !!drag; }, get mode() { return open ? tab : null; }, look };
}
