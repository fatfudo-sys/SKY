// 兵器閣：分類選兵器、升階、注入五行。只透過 weapon.set() / weapon.upgrade() 溝通，可整組搬進你的遊戲。
import { SWORDS, CATS, TIERS, ELEMENTS, VOID, affinity, cleanSword } from '../sword/index.js';
import { createWeapon } from '../sword/arsenal.js';
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; }, KEY = 'xianzi.sword';
const PIC = { taisu: 'M20 4l3 5v41h-6V9zM10 50q5-5 10 0 5-5 10 0-4 5-10 4-6 1-10-4zM20 54v15M17.500 71h5', liyue: 'M13 14l7-9 7 9v35H13zM13 26l5 3 4-4 5 3M8 57l3-9 5 5 4-4 4 4 5-5 3 9zM20 57v12M16.500 69h7v5h-7z', huangyu: 'M28 4C16 18 15 34 17 51h5C21 36 22 20 28 4zM25 18l5-7M24 28l7-7M23 38l8-6M20 52c-4-6-10-7-14-5 4 1 5 5 14 8 9-3 10-7 14-8-4-2-10-1-14 5zM20 55c-1 5-1 9 0 14M16 74l4-5 4 5', panlong: 'M20 4c4 7-1 10 2 17s-2 10 1 16-1 9 0 13h-6c2-5-2-7 0-13s-3-9-1-16S16 11 20 4zM20 58c-5 0-8-4-7-8-5 0-6-4-5-8M20 58c5 0 8-4 7-8 5 0 6-4 5-8M20 58v9M17 71a3 3 0 1 0 6 0 3 3 0 1 0-6 0', xingque: 'M17 6c-3 12-1 24-3 32-2 4 0 8 3 12zM23 3c3 13 1 26 3 35 2 4 0 8-3 12zM18 40a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 40c0 10 6 15 13 15s13-5 13-15c-2 7-7 10-13 10S9 47 7 40zM20 55v13M17 71a3 3 0 1 0 6 0 3 3 0 1 0-6 0' };
export function loadSword() { try { return cleanSword(JSON.parse(localStorage.getItem(KEY))); } catch { return cleanSword(); } }
const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 沙盒環境可能禁用儲存 */ } };

const KEEP = 'xianzi.stance', STANCE = { sheathed: ['收鞘', '揹在身後或佩在腰側'], drawn: ['手持', '握在手中，隨時出招'], float: ['御器', '浮在身旁，隨心念而動'] };
export function loadStance() { try { const s = localStorage.getItem(KEEP); return Object.hasOwn(STANCE, s) ? s : 'drawn'; } catch { return 'drawn'; } }
const keep = (s) => { try { localStorage.setItem(KEEP, s); } catch { /* 沙盒環境可能禁用儲存 */ } };

/** host: { scene, sword, stance: { get(), set(s) }, onMode(open, wide), onSwap() }；沒給 stance 就不顯示持法選擇 */
export function makeArmory({ scene, sword, stance, onMode, onSwap }) {
  let open = false, wide = false, line = null; const last = {}, slimMQ = matchMedia('(max-width:760px) and (orientation:portrait)');
  const box = el(`<aside id="arm" aria-label="兵器閣：挑選與升階兵器" hidden><div id="abody"></div><div id="afoot"><button data-do="wide" aria-pressed="false">五階並列</button><button data-do="up" class="main"></button><button data-do="close">完成</button></div></aside>`); document.body.append(box);
  const body = box.querySelector('#abody'), $ = (s) => box.querySelector(s), st = () => sword.state;
  function draw() {
    const s = st(), S = SWORDS[s.id], af = affinity(s.elements); last[S.cat] = s.id; const foc = document.activeElement?.closest?.('#abody') && document.activeElement.dataset.f;
    body.innerHTML = `<div class="cats" role="group" aria-label="兵器類別">${Object.entries(CATS).map(([c, n]) => `<button data-cat="${c}" data-f="c${c}" aria-pressed="${c === S.cat}">${n}<i>${Object.values(SWORDS).filter((v) => v.cat === c).length}</i></button>`).join('')}</div>
      <div class="swords" role="radiogroup" aria-label="${CATS[S.cat]}">${Object.entries(SWORDS).filter(([, v]) => v.cat === S.cat).map(([k, v]) => `<button role="radio" aria-checked="${k === s.id}" data-id="${k}" data-f="i${k}"><svg viewBox="0 0 40 78" aria-hidden="true"><path d="${v.pic || PIC[k]}"/></svg><span>${v.name}</span></button>`).join('')}</div>
      <div class="who"><p class="sname"><b>${S.name}</b>${S.kind}，${TIERS[s.tier]}階</p>
      ${stance ? hold(S.cat) : ''}</div>
      <ol class="tiers" aria-label="升階路線">${TIERS.map((t, i) => `<li class="${i <= s.tier ? 'got' : ''}"><button data-tier="${i}" data-f="t${i}" aria-pressed="${i === s.tier}" aria-label="${t}階：${S.steps[i]}"><i>${t}</i><span>${S.steps[i]}</span></button></li>`).join('')}</ol>
      <div class="els" role="group" aria-label="兵刃屬性，最多兩種"><button data-el="" data-f="e" aria-pressed="${!s.elements.length}"><i></i>無</button>${Object.entries(ELEMENTS).map(([k, e]) => `<button data-el="${k}" data-f="e${k}" aria-pressed="${s.elements.includes(k)}"><i></i>${e.name}</button>`).join('')}</div>
      <p class="aff" role="status"><b>${af.name}</b>${af.kind}${s.elements.length === 1 ? '。再選一種可成雙屬性' : ''}</p>`;
    body.querySelectorAll('[data-el]').forEach((b) => b.style.setProperty('--c', (ELEMENTS[b.dataset.el] || VOID).ui)); $('[data-do=up]').textContent = s.tier < 4 ? `突破至${TIERS[s.tier + 1]}階` : '由凡階重煉'; $('[data-do=wide]').setAttribute('aria-pressed', wide); if (foc) $(`[data-f="${foc}"]`)?.focus({ preventScroll: true });
  }
  /** 三種持法。拳套一直戴著，不用選 */
  function hold(cat) { if (cat === 'quan') return '<p class="how">拳套一直戴在手上</p>'; const now = stance.get(); return `<div class="hold" role="radiogroup" aria-label="持法">${Object.entries(STANCE).map(([k, [n, t]]) => `<button role="radio" aria-checked="${k === now}" data-hold="${k}" data-f="h${k}" title="${t}">${n}</button>`).join('')}</div>`; }
  const change = (p) => { sword.set(p); save(st()); if (wide) lineup(); draw(); };
  /** 五階並列：另建其餘四階，與本尊排成一列 */
  function lineup() { const s = st(); if (!line) line = TIERS.map((_, i) => createWeapon({ ...s, tier: i })); line.forEach((q, i) => { q.set({ id: s.id, elements: s.elements, tier: i }); Object.assign(q.fx.vis, { ghosts: false }); q.fx.place(); scene.add(q.object); }); sword.object.visible = false; }
  function setWide(w) { wide = w; if (w) lineup(); else { line?.forEach((q) => q.dispose()); line = null; } if (open) onMode(true, w); draw(); }
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, s = st(); if (sword.busy && d.do !== 'close' && !d.hold) return;
    if (d.cat) { if (d.cat !== SWORDS[s.id].cat) change({ id: last[d.cat] || Object.keys(SWORDS).find((k) => SWORDS[k].cat === d.cat) || s.id }); return; }
    if (d.hold) { stance.set(d.hold); keep(d.hold); return draw(); } if (d.id) return change({ id: d.id }); if (d.tier) { if (wide) setWide(false); return change({ tier: +d.tier }); }
    if (d.el === '') return change({ elements: [] }); if (d.el) { const has = s.elements.includes(d.el); return change({ elements: has ? s.elements.filter((x) => x !== d.el) : [...s.elements.slice(-1), d.el] }); }
    if (d.do === 'close') return toggle(false); if (d.do === 'wide') return setWide(!wide);
    if (d.do === 'up') { if (wide) setWide(false); if (s.tier > 3) return change({ tier: 0 }); box.setAttribute('aria-busy', 'true'); await sword.upgrade(undefined, { onSwap: () => { save(st()); draw(); onSwap?.(); } }); box.removeAttribute('aria-busy'); }
  });
  function toggle(v = !open, focus = false) { if (v === open) return; open = v; box.hidden = !v; document.body.classList.toggle('dressing', v); document.body.classList.toggle('arming', v); if (!v && sword.busy) { sword.set({ tier: Math.min(4, st().tier) }); box.removeAttribute('aria-busy'); } if (!v && wide) setWide(false); draw(); onMode(v, false); if (focus) (v ? $('[aria-checked=true]') : document.querySelector('#armbtn'))?.focus(); }
  draw();
  return { toggle, keep, get open() { return open; }, get wide() { return wide; }, get line() { return line; }, update(dt, p) { if (!line) return; sword.object.visible = false; const q = sword.object.quaternion, slim = slimMQ.matches; // 直式手機畫面只容約 2.1 寬：縮小靠攏，各自置中在面板上方
    line.forEach((s, i) => { const k = (s.pair ? 1.9 : Math.min(1, 1.45 / (s.max - Math.min(s.min, -.2)))) * (slim ? .7 : 1); s.object.quaternion.copy(q); s.object.scale.setScalar(k); s.object.position.set((i - 2) * (slim ? .4 : .56), 0, 0).applyQuaternion(q).add(p); if (slim) s.object.position.y = 1.22 - (s.max + s.min) / 2 * k; if (s.pair) s.object.children.forEach((h, j) => { h.position.x = j ? .055 : -.055; }); s.update(dt); }); } };
}
