// 86-equip-ui.js — 行囊・裝備 panel (replaces the dialog-style bag)
// Layout: 戰力 on top; equipment slots left (頭 身 下 腳) and right (騎 武 飾 法器 令) around the hero figure;
// a detail strip for the selected item; tabbed item grid below (武防 / 丹 / 材 / 其他).
// Works on top of XX.townLife (items, bag counts, equip / useItem). Slots that have no item type yet show as 未得.
const XX = window.XX;
const TL = XX.townLife;
if (!TL || !TL.items) return;
const D = document, ITEMS = TL.items, PL = XX.player;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- slot model: key → { ch, label, gear (townLife gear slot or null) } ----
const LEFT = [['head', '頭', '頭冠'], ['body', '身', '衣袍'], ['legs', '下', '下裳'], ['feet', '腳', '鞋履']];
const RIGHT = [['mount', '騎', '坐騎'], ['weapon', '武', '兵器'], ['jewel', '飾', '佩飾'], ['artifact', '法器', '法器'], ['token', '令', '令牌']];
const GEAR_OF = { body: 'robe', weapon: 'blade', artifact: 'offhand' };
const TOKENS = ['token', 'letter'];               // carried 令 / 薦書 shown in the 令 slot (display only)
const TABS = [['gear', '武防'], ['pill', '丹'], ['mat', '材'], ['misc', '其他']];
const EL_COL = { physical: '#d9cfb8', metal: '#f0d27a', wood: '#7fd68f', water: '#6fb8f0', fire: '#f08a5a', earth: '#d8a868', lightning: '#b99cf2', ice: '#a8e4f4', poison_yin: '#9ed873', holy_zen: '#f4e3a0' };

function tabOf(it) {
  if (!it) return 'misc';
  if (TL.gearSlotOf(it)) return 'gear';
  if (it.kind === 'pill' || it.kind === 'brk' || it.kind === 'treasure') return 'pill';
  if (it.kind === 'mat') return 'mat';
  return 'misc';
}
function meta(id) { try { return XX.craft && XX.craft.gearMeta ? XX.craft.gearMeta(id) : null; } catch (e) { return null; } }
function nameOf(id) {
  const it = ITEMS[id]; if (!it) return id;
  const m = meta(id);
  return (m && m.qualLabel && m.qualTier > 0 ? '[' + m.qualLabel + ']' : '') + it.name + (m && m.up > 0 ? ' +' + m.up : '');
}
function statLines(it) {
  const o = [];
  if (it.atk) o.push('外功 +' + it.atk);
  if (it.spellAtk || it.spellAtkFlat) o.push('法攻 +' + (it.spellAtk || it.spellAtkFlat));
  if (it.hp) o.push('氣血 +' + it.hp);
  if (it.pdef) o.push('外防 +' + it.pdef);
  if (it.crit) o.push('暴擊 +' + it.crit + '%');
  if (it.cdr) o.push('冷卻 −' + it.cdr + '%');
  return o;
}
function power() {
  const p = PL || {};
  const crit = +p.crit || 0;
  return Math.round((p.atk || 0) * 2 + (p.matk || 0) * 2 + (p.def || 0) * 3 + (p.mdef || 0) * 3 + (p.hpMax || 0) * .3 + (p.mpMax || 0) * .2 + (crit > 1 ? crit : crit * 100) * 12 + (p.lv || 1) * 25);
}
function equippedId(slot) {
  const g = GEAR_OF[slot]; const gear = TL.gear ? TL.gear() : null;
  if (g) return gear && gear[g] ? gear[g].id : null;
  if (slot === 'token') { for (const t of TOKENS) if (TL.has(t)) return t; }
  return null;
}

// ---- DOM ----
let el = null, open = false, tab = 'gear', sel = null, msg = '', lastPow = -1;
const CSS = `
#xxEq{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(10,8,6,.55);backdrop-filter:blur(2px)}
#xxEq.on{display:flex}
#xxEq .eq{position:relative;width:min(780px,100vw);height:min(760px,100vh);height:min(760px,100dvh);display:flex;flex-direction:column;background:linear-gradient(170deg,#f6efde,#e6dbc2);color:#2a221a;border:1px solid #8a6a32;border-radius:6px;box-shadow:0 18px 60px rgba(0,0,0,.6);font-family:"Noto Serif TC","Songti TC",serif;overflow:hidden}
#xxEq .hd{display:flex;align-items:center;gap:12px;padding:12px 16px 6px}
#xxEq .seal{width:40px;height:40px;flex:none;display:flex;align-items:center;justify-content:center;background:#a8322a;color:#fbe9d0;font:700 24px/1 "Kaiti TC","STKaiti","KaiTi",serif;border-radius:4px;box-shadow:inset 0 0 0 2px rgba(255,230,200,.35)}
#xxEq .ttl{font:700 22px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.3em}
#xxEq .cur{margin-left:auto;font-size:13px;color:#7a5a2a;letter-spacing:.08em;white-space:nowrap}
#xxEq .x{width:36px;height:36px;border:0;background:none;font-size:24px;color:#5a4630;cursor:pointer}
#xxEq .pw{text-align:center;font:700 20px/1.2 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.2em;color:#a8322a;padding:2px 0 4px}
#xxEq .pw b{font-family:Georgia,serif;font-size:24px;letter-spacing:.04em;color:#7a2a20}
#xxEq .top{display:grid;grid-template-columns:auto 1fr auto;gap:10px;padding:4px 16px 8px;align-items:center}
#xxEq .col{display:flex;flex-direction:column;gap:8px}
#xxEq .sl{position:relative;width:64px;height:64px;border:1px solid #9a7a42;border-radius:6px;background:rgba(255,250,236,.65);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;box-shadow:inset 0 0 0 2px rgba(255,255,255,.4);padding:2px}
#xxEq .sl .c{font:700 22px/1 "Kaiti TC","STKaiti","KaiTi",serif;color:#5a4630}
#xxEq .sl .n{font-size:10px;line-height:1.15;margin-top:3px;text-align:center;color:#6a5234;max-width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#xxEq .sl.has{background:linear-gradient(160deg,#3a2c1c,#1d150d);border-color:var(--ec,#c9a352)}
#xxEq .sl.has .c{color:var(--ec,#ecd391);text-shadow:0 0 8px rgba(0,0,0,.6)}#xxEq .sl.has .n{color:#f3e7c9}
#xxEq .sl.na{opacity:.5;cursor:default}
#xxEq .sl.sel,#xxEq .it.sel{outline:2px solid #a8322a;outline-offset:2px}
#xxEq .fig{position:relative;height:100%;min-height:300px;display:flex;flex-direction:column;align-items:center;justify-content:center}
#xxEq .fig svg{height:250px;width:auto;filter:drop-shadow(0 6px 10px rgba(60,40,20,.35))}
#xxEq .fig .nm{font:700 17px/1.3 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.2em;margin-top:4px}
#xxEq .fig .rl{font-size:12px;color:#7a5a2a;letter-spacing:.12em}
#xxEq .dt{margin:0 16px;min-height:70px;padding:8px 12px;border-top:1px solid rgba(110,84,40,.35);border-bottom:1px solid rgba(110,84,40,.35);display:flex;gap:12px;align-items:center}
#xxEq .dt .tx{flex:1;font-size:13px;line-height:1.55}
#xxEq .dt .tx b{font-size:15px;color:#7a2a20}
#xxEq .dt .tx i{font-style:normal;color:#2f6a4a;margin-right:10px}
#xxEq .dt .tx .ms{color:#a8322a}
#xxEq .bt{flex:none;padding:8px 18px;border:1px solid #8a6a32;border-radius:4px;background:linear-gradient(#f8efd8,#e4d2a8);font:700 14px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.2em;color:#3a2a18;cursor:pointer}
#xxEq .bt.pri{background:linear-gradient(#c24a3a,#8e2c22);color:#fbe9d0;border-color:#6a1e16}
#xxEq .tabs{display:flex;gap:6px;padding:8px 16px 6px}
#xxEq .tab{flex:1;padding:7px 0;border:1px solid #9a7a42;border-radius:4px 4px 0 0;background:rgba(255,250,236,.5);font:700 15px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.2em;color:#6a5234;cursor:pointer}
#xxEq .tab.on{background:#a8322a;color:#fbe9d0;border-color:#6a1e16}
#xxEq .tab em{font-style:normal;font-size:11px;opacity:.75;margin-left:2px;letter-spacing:0}
#xxEq .grid{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:8px;align-content:start;padding:6px 16px 16px}
#xxEq .it{position:relative;aspect-ratio:1;border:1px solid #9a7a42;border-radius:6px;background:rgba(255,250,236,.7);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;padding:3px}
#xxEq .it .c{font:700 22px/1 "Kaiti TC","STKaiti","KaiTi",serif;color:var(--ec,#5a4630)}
#xxEq .it.g{background:linear-gradient(160deg,#3a2c1c,#1d150d)}#xxEq .it.g .n{color:#f3e7c9}
#xxEq .it .n{font-size:10px;line-height:1.15;margin-top:3px;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#4a3a28}
#xxEq .it .q{position:absolute;right:3px;bottom:2px;font:700 10px/1 Georgia,serif;color:#7a5a2a}
#xxEq .it.g .q{color:#ecd391}
#xxEq .it .eqd{position:absolute;left:2px;top:2px;padding:0 3px;font-size:9px;line-height:13px;background:#a8322a;color:#fff;border-radius:3px}
#xxEq .none{grid-column:1/-1;text-align:center;color:#8a7458;padding:20px 0}
@media (max-width:560px){
  #xxEq .eq{border-radius:0;border:0;height:100vh;height:100dvh}
  #xxEq .top{padding:2px 8px 6px;gap:4px}
  #xxEq .sl{width:54px;height:54px}#xxEq .sl .c{font-size:19px}#xxEq .sl .n{font-size:9px;max-width:50px}
  #xxEq .col{gap:6px}#xxEq .fig{min-height:250px}#xxEq .fig svg{height:190px}
  #xxEq .dt{margin:0 8px;padding:6px 6px}#xxEq .grid{padding:6px 8px 14px;grid-template-columns:repeat(auto-fill,minmax(58px,1fr))}
  #xxEq .tabs{padding:6px 8px 4px}
}
@media (max-height:520px){
  #xxEq .eq{height:100vh;height:100dvh;flex-direction:row;flex-wrap:wrap;overflow-y:auto}
  #xxEq .fig svg{height:150px}#xxEq .fig{min-height:0}
}`;
const FIG = (robe, weapon) => `<svg viewBox="0 0 120 260" aria-hidden="true">
  <defs><linearGradient id="xxEqRobe" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${robe}" stop-opacity=".95"/><stop offset="1" stop-color="${robe}" stop-opacity=".55"/></linearGradient></defs>
  <ellipse cx="60" cy="250" rx="42" ry="7" fill="rgba(60,40,20,.18)"/>
  <path d="M60 18c-11 0-18 8-18 19 0 9 5 16 11 19l-1 6h16l-1-6c6-3 11-10 11-19 0-11-7-19-18-19z" fill="#3a2a1c"/>
  <path d="M42 30c2-14 34-14 36 0-6-6-30-6-36 0z" fill="#1d150d"/>
  <path d="M38 70c6-6 38-6 44 0l12 70-8 4 4 100H30l4-100-8-4z" fill="url(#xxEqRobe)" stroke="#3a2a1c" stroke-width="1.2"/>
  <path d="M60 66l-10 40h20z" fill="rgba(255,250,236,.55)"/>
  <path d="M40 120h40" stroke="#7a2a20" stroke-width="5"/>
  <path d="M26 140c-8 20-10 40-6 60M94 140c8 20 10 40 6 60" stroke="${robe}" stroke-opacity=".5" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${weapon ? '<path d="M100 60l-6 150" stroke="#c9a352" stroke-width="3"/><path d="M92 200h12" stroke="#5a4630" stroke-width="5"/>' : ''}
</svg>`;

function ensure() {
  if (el) return el;
  const st = D.createElement('style'); st.textContent = CSS; D.head.appendChild(st);
  el = D.createElement('div'); el.id = 'xxEq';
  el.innerHTML = '<div class="eq" role="dialog" aria-label="行囊・裝備"><div class="hd"><span class="seal">囊</span><span class="ttl">行囊</span><span class="cur"></span><button class="x" type="button" aria-label="關閉">×</button></div>' +
    '<div class="pw"></div><div class="top"><div class="col L"></div><div class="fig"></div><div class="col R"></div></div>' +
    '<div class="dt"></div><div class="tabs"></div><div class="grid"></div></div>';
  D.body.appendChild(el);
  for (const t of ['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart'])
    el.addEventListener(t, e => { e.stopPropagation(); if (t === 'contextmenu') e.preventDefault(); }, { passive: t === 'wheel' || t === 'touchstart' });
  el.addEventListener('click', e => {
    const t = e.target.closest ? e.target.closest('[data-a]') : null;
    if (e.target === el) { close(); return; }
    if (!t) return;
    const a = t.dataset.a, v = t.dataset.v;
    if (a === 'close') close();
    else if (a === 'tab') { tab = v; render(); }
    else if (a === 'slot') { sel = { slot: v }; msg = ''; render(); }
    else if (a === 'item') { sel = { id: v }; msg = ''; render(); }
    else if (a === 'act') act(v);
  });
  el.querySelector('.x').dataset.a = 'close';
  return el;
}
function slotHTML([k, ch, label]) {
  const id = equippedId(k), it = id && ITEMS[id];
  const na = !GEAR_OF[k] && k !== 'token';
  const col = it && it.element ? EL_COL[it.element] : '';
  return '<div class="sl' + (it ? ' has' : '') + (na ? ' na' : '') + (sel && sel.slot === k ? ' sel' : '') + '" data-a="slot" data-v="' + k + '" title="' + esc(label) + '"' + (col ? ' style="--ec:' + col + '"' : '') + '>' +
    '<span class="c">' + esc(ch) + '</span><span class="n">' + esc(it ? nameOf(id) : na ? '未得' : label) + '</span></div>';
}
function detailHTML() {
  let h = '', btn = '';
  if (sel && sel.slot) {
    const all = LEFT.concat(RIGHT), row = all.find(r => r[0] === sel.slot), id = equippedId(sel.slot), it = id && ITEMS[id];
    if (it) {
      h = '<b>' + esc(nameOf(id)) + '</b>　<span>' + esc(row[2]) + '</span><br>' + statLines(it).map(s => '<i>' + esc(s) + '</i>').join('') + '<br>' + esc(it.desc || '');
      if (GEAR_OF[sel.slot]) btn = '<button class="bt" type="button" data-a="act" data-v="unequip">卸下</button>';
    } else if (!GEAR_OF[sel.slot] && sel.slot !== 'token') h = '<b>' + esc(row[2]) + '</b><br>此欄尚未開放——江湖中還沒有這類器物流傳。';
    else h = '<b>' + esc(row[2]) + '</b><br>尚未裝備。在下方「武防」中點選可裝備的器物。';
  } else if (sel && sel.id && ITEMS[sel.id] && TL.has(sel.id)) {
    const id = sel.id, it = ITEMS[id], gs = TL.gearSlotOf(it), gear = TL.gear ? TL.gear() : {};
    const eq = gs && gear[gs] && gear[gs].id === id;
    h = '<b>' + esc(nameOf(id)) + '</b>　×' + TL.has(id) + '<br>' + statLines(it).map(s => '<i>' + esc(s) + '</i>').join('') + (statLines(it).length ? '<br>' : '') + esc(it.desc || '');
    if (gs) btn = eq ? '<button class="bt" type="button" data-a="act" data-v="unequip">卸下</button>' : '<button class="bt pri" type="button" data-a="act" data-v="use">裝備</button>';
    else if (it.kind === 'pill' || it.kind === 'treasure') btn = '<button class="bt pri" type="button" data-a="act" data-v="use">服用</button>';
    else if (it.kind === 'use') btn = '<button class="bt pri" type="button" data-a="act" data-v="use">使用</button>';
  } else h = '點選裝備欄或物品查看詳情。';
  if (msg) h += '<br><span class="ms">' + esc(msg) + '</span>';
  return '<div class="tx">' + h + '</div>' + btn;
}
function act(v) {
  try {
    if (v === 'unequip') {
      let gs = sel && sel.slot ? GEAR_OF[sel.slot] : null;
      if (!gs && sel && sel.id) gs = TL.gearSlotOf(ITEMS[sel.id]);
      if (gs && TL.equip(gs, null)) msg = '已卸下。';
    } else if (v === 'use' && sel && sel.id) {
      const r = TL.useItem(sel.id);
      msg = typeof r === 'string' ? r : '';
      if (!msg) { const gs = TL.gearSlotOf(ITEMS[sel.id]); msg = gs ? '已裝備。' : '已使用。'; }
      if (!TL.has(sel.id)) sel = null;
    }
  } catch (e) { XX.logErr('equipUi.act', e); msg = '……'; }
  render();
}
function render() {
  if (!el || !open) return;
  const coins = TL.coins ? TL.coins() : 0, stones = PL ? PL.stones | 0 : 0;
  el.querySelector('.cur').textContent = '銅錢 ' + coins + ' 文　靈石 ' + stones;
  lastPow = power();
  el.querySelector('.pw').innerHTML = '戰力：<b>' + lastPow.toLocaleString() + '</b>';
  el.querySelector('.L').innerHTML = LEFT.map(slotHTML).join('');
  el.querySelector('.R').innerHTML = RIGHT.map(slotHTML).join('');
  const robe = equippedId('body'), robeCol = robe && ITEMS[robe] && ITEMS[robe].element ? EL_COL[ITEMS[robe].element] : '#e9e2d0';
  const realm = (PL.realm || '') + (PL.sub ? '・' + PL.sub : '');
  el.querySelector('.fig').innerHTML = FIG(robeCol, !!equippedId('weapon')) + '<div class="nm">' + esc(PL.name || '無名') + '</div><div class="rl">' + esc(realm) + (PL.lv ? '　' + PL.lv + ' 級' : '') + '</div>';
  el.querySelector('.dt').innerHTML = detailHTML();
  const bag = (TL.state && TL.state.bag) || {}, count = { gear: 0, pill: 0, mat: 0, misc: 0 }, list = [];
  const gear = TL.gear ? TL.gear() : {};
  for (const k in bag) { const it = ITEMS[k]; if (!it || !(bag[k] > 0)) continue; const t = tabOf(it); count[t]++; if (t === tab) list.push(k); }
  el.querySelector('.tabs').innerHTML = TABS.map(([k, n]) => '<button type="button" class="tab' + (k === tab ? ' on' : '') + '" data-a="tab" data-v="' + k + '">' + n + '<em>' + count[k] + '</em></button>').join('');
  el.querySelector('.grid').innerHTML = list.length ? list.map(k => {
    const it = ITEMS[k], g = !!TL.gearSlotOf(it), gs = g ? TL.gearSlotOf(it) : null, eq = gs && gear[gs] && gear[gs].id === k;
    const col = it.element ? EL_COL[it.element] : '';
    return '<div class="it' + (g ? ' g' : '') + (sel && sel.id === k ? ' sel' : '') + '" data-a="item" data-v="' + esc(k) + '" title="' + esc(nameOf(k)) + '"' + (col ? ' style="--ec:' + col + '"' : '') + '>' +
      (eq ? '<span class="eqd">裝</span>' : '') + '<span class="c">' + esc(Array.from(it.name)[0]) + '</span><span class="n">' + esc(it.name) + '</span><span class="q">' + bag[k] + '</span></div>';
  }).join('') : '<div class="none">此類物品空空如也</div>';
}
function openEq() {
  if (XX.state !== 'play' && XX.state !== 'paused') return false;
  ensure(); open = true; el.classList.add('on'); D.body.classList.add('xh-modal');
  try { if (D.pointerLockElement && D.exitPointerLock) D.exitPointerLock(); } catch (e) { /* lock */ }
  msg = ''; render(); return true;
}
function close() { open = false; if (el) el.classList.remove('on'); if (!D.querySelector('.xh-panel.on,#xhBook.on,#xhSheet.on')) D.body.classList.remove('xh-modal'); return true; }
function toggle(m) { if (open) return close(); if (m) msg = m; return openEq(); }

addEventListener('keydown', e => {
  if (!open) return;
  if (e.code === 'Escape' || (XX.keyMap.bag || []).includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); close(); }
}, true);
setInterval(() => { try { if (open && power() !== lastPow) render(); } catch (e) { /* ui */ } }, 500);
if (typeof XX.on === 'function') { XX.on('bagChanged', render); XX.on('equipChanged', render); XX.on('state', s => { if (open && s !== 'play' && s !== 'paused') close(); }); }

TL.openBagDialog = TL.openBag;            // the old dialog-style bag stays reachable
TL.openBag = toggle;                       // HUD / 囊 button / I key all route here
XX.equipUi = { open: openEq, close, toggle, power, isOpen: () => open };
