// 92-z-craft-panel.js — 暫時的煉丹・煉器面板（L 鍵）。只夠用：兩座新介面（丹房、煉器坊）完成後由它們接手 XX.craft.open／close／toggle／isOpen／refresh，這個檔案就可以刪。
//   所有規則都在 92-b-craft-core.js；這裡只畫字。精修各頁由 93-gear-refine.js 畫進同一個面板。
const XX = window.XX, CR = XX && XX.craft; if (!CR) return;
const TL = XX.townLife, SR = XX.stars, D = XX.craftData, toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
const has = id => TL.has(id), iname = id => TL.iname(id), stones = () => XX.player.stones | 0, pct = v => (v * 100 >= 9.95 || v === 0 ? Math.round(v * 100) : (v * 100).toFixed(1)) + '%';
let panelEl = null, on = false, tab = 'alchemy', sel = 'alc_01', assist = 'none', auto = 'low', els = [], prot = false, cat = 'sword', g = 0;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TABS = [['alchemy', '煉丹'], ['forging', '煉器'], ['enhance', '淬鍊'], ['recast', '重鑄'], ['infuse', '注靈'], ['ascend', '升階'], ['spirit', '開光'], ['salvage', '拆解']];

function ensurePanel() {
  if (panelEl || typeof document === 'undefined' || !document.body) return panelEl;
  const st = document.createElement('style');
  st.textContent =
    '#xxCraft{position:fixed;inset:0;z-index:92;background:rgba(12,16,18,.82);display:none;align-items:center;justify-content:center;font-family:"Noto Serif TC","Songti TC",serif;color:#ebe6da}' +
    '#xxCraft.on{display:flex}' +
    '#xxCraft .cr-box{width:min(880px,94vw);max-height:86vh;background:linear-gradient(180deg,#1d2322,#141918);border:1px solid rgba(196,170,118,.45);border-radius:12px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 18px 48px rgba(0,0,0,.6)}' +
    '#xxCraft .cr-hdr{padding:11px 16px;background:rgba(196,170,118,.1);border-bottom:1px solid rgba(196,170,118,.28);display:flex;align-items:center;justify-content:space-between;gap:12px}' +
    '#xxCraft .cr-tabs{display:flex;gap:6px;flex-wrap:wrap}#xxCraft .cr-hdr>div:first-child{flex-wrap:wrap}' +
    '#xxCraft .cr-tab{padding:5px 14px;border-radius:6px;border:1px solid rgba(196,170,118,.32);background:transparent;color:#d6ccb8;cursor:pointer;font-family:inherit;font-size:13px}' +
    '#xxCraft .cr-tab.on{background:rgba(196,170,118,.26);color:#fff6dc;border-color:#e2c683;font-weight:600}' +
    '#xxCraft .cr-x{background:none;border:1px solid rgba(255,255,255,.22);color:#e2dcd0;border-radius:6px;padding:3px 10px;cursor:pointer;font-size:13px}' +
    '#xxCraft .cr-bar{padding:9px 16px;background:rgba(0,0,0,.22);border-bottom:1px solid rgba(255,255,255,.08);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-size:12px}' +
    '#xxCraft .cr-xpwrap{display:flex;align-items:center;gap:8px}' +
    '#xxCraft .cr-xpbar{width:110px;height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}' +
    '#xxCraft .cr-xpfill{height:100%;background:linear-gradient(90deg,#68c78a,#ffd86b)}' +
    '#xxCraft .cr-body{display:grid;grid-template-columns:280px 1fr;min-height:380px;max-height:66vh;overflow:hidden}' +
    '#xxCraft .cr-list{border-right:1px solid rgba(255,255,255,.1);overflow-y:auto;padding:8px}' +
    '#xxCraft .cr-item{padding:8px 10px;border-radius:7px;border:1px solid transparent;cursor:pointer;margin-bottom:5px;display:flex;justify-content:space-between;align-items:center;font-size:13px;background:rgba(255,255,255,.03)}' +
    '#xxCraft .cr-item:hover{background:rgba(255,255,255,.07)}' +
    '#xxCraft .cr-item.on{background:rgba(196,170,118,.18);border-color:rgba(226,198,131,.55)}' +
    '#xxCraft .cr-det{padding:14px 18px;overflow-y:auto;font-size:13px;line-height:1.65}' +
    '#xxCraft .cr-btn{padding:6px 14px;border-radius:6px;border:1px solid rgba(226,198,131,.55);background:rgba(196,170,118,.22);color:#fff6dc;cursor:pointer;font-family:inherit;font-size:13px}' +
    '#xxCraft .cr-btn:hover{background:rgba(196,170,118,.36)}' +
    '#xxCraft .cr-btn:disabled{opacity:.42;cursor:not-allowed}' +
    '#xxCraft .cr-tag{font-size:11px;padding:1px 6px;border-radius:4px;background:rgba(255,255,255,.08)}' +
    '#xxCraft .cr-mats{margin:10px 0;padding:10px;border-radius:8px;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.08)}' +
    '#xxCraft .cr-ok{color:#8fe0a8}#xxCraft .cr-no{color:#f08a8a}' +
    '#xxCraft .cr-x{white-space:nowrap}' +
    '#xxCraft .cr-item.ge{gap:10px;padding:5px 10px 5px 6px}#xxCraft .cr-item.ge .gn{flex:1;min-width:0}#xxCraft .cr-item .cr-tag{flex:none}' +
    'body.touch #xxCraft :is(.cr-tab,.cr-btn){min-height:44px;min-width:44px}body.touch #xxCraft .cr-item{min-height:44px;box-sizing:border-box}body.touch #xxCraft :is(.cr-tabs,.gr-flt){flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}body.touch #xxCraft :is(.cr-tabs,.gr-flt) .cr-tab{flex:none}body.touch #xxCraft .cr-hdr>div:first-child{min-width:0}body.touch #xxCraft .cr-tabs{max-width:100%}@media (max-width:640px){body.touch #xxCraft .cr-list{max-height:36vh}}' +
    // [equip v4] phones: list above details instead of two cramped columns
    '@media (max-width:640px){#xxCraft .cr-box{max-height:94vh;max-height:94dvh}#xxCraft .cr-hdr{padding:9px 10px}#xxCraft .cr-tab{padding:4px 10px}' +
    '#xxCraft .cr-body{grid-template-columns:1fr;grid-template-rows:auto 1fr;max-height:none;min-height:0;flex:1}' +
    '#xxCraft .cr-list{border-right:0;border-bottom:1px solid rgba(255,255,255,.1);max-height:24vh}#xxCraft .cr-det{padding:10px 12px}}';
  document.head.appendChild(st);

  panelEl = document.createElement('div'); panelEl.id = 'xxCraft';
  panelEl.innerHTML = '<div class="cr-box"><div class="cr-hdr"><div style="display:flex;align-items:center;gap:12px"><b style="font-size:15px;letter-spacing:.12em;color:#f3dfb0">煉丹・煉器</b><div class="cr-tabs">' + TABS.map(t => '<button class="cr-tab" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') +
    '</div></div><button class="cr-x" id="xxCraftClose">' + (document.body.classList.contains('touch') ? '關閉' : '關閉 (L)') + '</button></div><div class="cr-bar" id="xxCraftBar"></div><div class="cr-body"><div class="cr-list" id="xxCraftList"></div><div class="cr-det" id="xxCraftDet"></div></div></div>';
  document.body.appendChild(panelEl);
  panelEl.addEventListener('click', e => {
    const q = s => e.target.closest(s), t = tab === 'alchemy' ? 'alchemy' : 'forging', id = e.target.id; if (e.target === panelEl || id === 'xxCraftClose') { close(); return; } let b;
    if ((b = q('[data-tab]'))) { tab = b.dataset.tab; sel = null; els = []; } else if ((b = q('[data-sel]'))) { sel = b.dataset.sel; els = []; } else if ((b = q('[data-assist]'))) assist = b.dataset.assist; else if ((b = q('[data-auto]'))) auto = b.dataset.auto;
    else if ((b = q('[data-cat]'))) { cat = b.dataset.cat; sel = null; } else if ((b = q('[data-g]'))) { g = +b.dataset.g; sel = null; } else if ((b = q('[data-el]'))) { const i = els.indexOf(b.dataset.el); if (b.dataset.off) els.splice(i, 1); else if (els.length < CR.gear.EL_MAX) els.push(b.dataset.el); }
    else if ((b = q('[data-n]'))) { const m = CR.make(sel, choice(), +b.dataset.n); toast(m.ok ? m.results.map(say).join('　') + (m.stopped ? '　（' + m.stopped + '）' : '') : m.reason); }
    else if ((b = q('[data-refine]'))) { const m = CR.refine(+b.dataset.refine); toast(m.ok ? (m.success ? '精煉成了：' + say(m) : '精煉未成，還可試 ' + m.left + ' 次') : m.reason); } else if ((b = q('[data-recycle]'))) { const m = CR.recycle(+b.dataset.recycle); toast(m.got && m.got.length ? '回收 ' + m.got.map(x => iname(x[0]) + '×' + x[1]).join('、') : '什麼也沒剩下'); }
    else if (id === 'xxCraftUpFurnace') { const m = CR.upgradeFurnace(t); toast(m.ok ? '爐鼎進階：' + m.furnace.name : m.reason); } else if (id === 'xxCraftFire') { const m = CR.feedFire(t, 'stone', 5); toast(m.ok ? '靈火 +' + m.gain + (m.leveled ? '，升到 ' + m.lv + ' 級' : '') : m.reason); } else if (id === 'xxCraftStar') { const m = CR.raise(sel); toast(m.ok ? '升到 ' + m.s + ' 星' : m.reason); }
    else if (id === 'xxCraftDan') { close(); if (XX.dan) XX.dan.open(null, 'map'); return; } else if (id === 'xxCraftEnhProt') prot = !!e.target.checked; else if (id === 'xxCraftDoEnh') { if (sel) CR.enhanceGear(sel, { protect: prot }); }
    else if (id === 'xxCraftEquip') { const s = sel && TL.gearSlotOf(TL.items[sel]); if (s) { TL.equip(s, sel); toast('已換上 ' + iname(sel)); } } else return;
    render();
  });
  return panelEl;
}
const choice = () => ({ assist, auto, els: tab === 'forging' ? els : [] });
const say = r => (r.success ? (r.gear ? '成器：' + r.itemName + '（' + r.qualLabel + '）' : '得 ' + SR.label(r.outId, r.key) + ' ×' + r.qty) : r.type === 'alchemy' ? '廢丹一爐' : '廢器一件');
const pic = (id, px) => { const s = TL.gearSlotOf(TL.items[id]), h = XX.itemPage ? XX.itemPage.icon(id, s ? Math.max(px + 10, 36) : px) : ''; return h ? '<span class="xx-bi">' + h + '</span>' : ''; };
const gpic = (r, px) => (XX.itemPage && XX.itemPage.gearTag ? XX.itemPage.gearTag(r, px) : ''), gfill = n => { if (XX.itemPage && XX.itemPage.gearFill) XX.itemPage.gearFill(n); if (XX.gearRefine && XX.gearRefine.showOn) XX.gearRefine.showOn(n); };
function ownedGearIds() {
  const out = [];
  if (!TL || !TL.state || !TL.state.bag || !TL.items || !TL.gearSlotOf) return out;
  for (const id in TL.state.bag) {
    if (has(id) > 0 && TL.gearSlotOf(TL.items[id])) out.push(id);
  }
  return out;
}

function render() {
  const el = ensurePanel(); if (!el || !on) return;
  for (const b of el.querySelectorAll('.cr-tabs .cr-tab')) { const o = b.dataset.tab === tab, was = b.classList.contains('on'); b.classList.toggle('on', o); if (o && !was) { const r = b.parentElement; r.scrollLeft = b.offsetLeft - r.offsetLeft - (r.clientWidth - b.offsetWidth) / 2; } }
  const t = tab === 'alchemy' ? 'alchemy' : 'forging', st = CR.stats(t), f = st.fire, PH = CR.place(t), fi = CR.furnaceInfo(t);
  el.querySelector('#xxCraftBar').innerHTML = (t === 'alchemy' && PH && PH.barHTML ? PH.barHTML() : '') + '<div class="cr-xpwrap"><b>' + (t === 'alchemy' ? '煉丹師 ' : '煉器師 ') + st.lv + ' 級</b><span class="cr-tag" style="color:#ffd86b">' + esc(st.rank) + '</span><div class="cr-xpbar"><div class="cr-xpfill" style="width:' + (st.need ? Math.min(100, st.xp / st.need * 100) : 100) + '%"></div></div><span>' + (st.need ? st.xp + '/' + st.need : '滿級') + '</span><span style="color:#9ad6ff">靈石 ' + stones() + '</span></div>' +
    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span>靈火 <b style="color:' + f.color + '">' + f.lv + ' 級・' + f.name + '</b> ' + (f.max ? '' : f.xp + '/' + f.need) + '</span>' + (f.max ? '' : '<button class="cr-btn" id="xxCraftFire">溫養（' + 5 * D.FIRE_STONE + ' 靈石）</button>') + '<span>爐 <b>' + esc(st.furnace.name) + '</b></span>' + (fi.next ? '<button class="cr-btn" id="xxCraftUpFurnace" title="' + esc(fi.next.stones + ' 靈石、' + fi.next.mats.map(m => iname(m[0]) + '×' + m[1]).join('、')) + '">升爐</button>' : '') + '</div>';
  const listEl = el.querySelector('#xxCraftList'), detEl = el.querySelector('#xxCraftDet');
  if (XX.gearRefine && XX.gearRefine.tabs[tab]) { sel = XX.gearRefine.render(tab, sel, listEl, detEl); return; }
  if (tab === 'enhance') {
    const GRf = XX.gearRefine, allGears = ownedGearIds(), gears = GRf ? allGears.filter(GRf.rcatOk) : allGears;
    if (!sel || gears.indexOf(sel) < 0) sel = gears[0] || null;
    listEl.innerHTML = (GRf ? GRf.refineFilterHTML(allGears) : '') + (gears.length ? gears.map(id => {
      const m = CR.gearMeta(id);
      return '<div class="cr-item ge' + (id === sel ? ' on' : '') + '" data-sel="' + esc(id) + '">' + gpic(id, 40) +
        '<span class="gn">' + (m.gen ? '' : '<span style="color:' + m.qualColor + '">[' + m.qualLabel + ']</span> ') + esc(iname(id).replace(/ \+\d+$/, '')) + '</span>' +
        '<span class="cr-tag">+' + m.up + '</span></div>';
    }).join('') : '<div style="padding:16px;color:#9aa3a0">行囊中尚無可淬鍊的裝備，請先於「煉器」鍛造。</div>');
    gfill(listEl);

    if (!sel) { detEl.innerHTML = '<div style="color:#9aa3a0">選擇一件裝備以進行淬鍊強化（+1～+15）。</div>'; return; }
    const m = CR.gearMeta(sel);
    const info = CR.calcEnhance(sel, { protect: prot });
    const it = TL.items[sel];
    let html = '<div style="display:flex;gap:12px;align-items:center">' + (XX.itemPage ? XX.itemPage.icon(sel, 64) : '') +
      '<h3 style="margin:0;flex:1;color:' + m.qualColor + '">' + (m.gen ? '' : '[' + m.qualLabel + '] ') + esc(iname(sel).replace(/ \+\d+$/, '')) + ' +' + m.up + '</h3>' +
      '<button class="cr-btn" id="xxCraftEquip">穿戴裝備</button></div>' +
      '<div style="color:#bfc7c2;margin-top:4px">' + esc(it.desc || '') + '</div>' +
      '<div style="margin-top:6px">品質倍率：<b>' + m.qualMult.toFixed(2) + '×</b>　強化倍率：<b>' + (1 + m.up * 0.08).toFixed(2) + '×</b></div>';
    if (!info) {
      html += '<div class="cr-mats">此裝備已達最高強化等級 <b>+15</b>！</div>';
    } else {
      const matOk = has(info.row.mat) >= info.row.qty;
      const stOk = stones() >= info.row.stones;
      html += '<div class="cr-mats">' +
        '<div>下一階：<b>+' + info.nextUp + '</b>（成功率 <b style="color:#ffd86b">' + info.rate + '%</b>，含煉器師加成 +' + CR.stats('forging').enhBonus + '%）</div>' +
        '<div>消耗靈石：<span class="' + (stOk ? 'cr-ok' : 'cr-no') + '">' + stones() + ' / ' + info.row.stones + '</span></div>' +
        '<div>淬鍊材料：' + pic(info.row.mat, 26) + esc(iname(info.row.mat)) + ' <span class="' + (matOk ? 'cr-ok' : 'cr-no') + '">' + has(info.row.mat) + ' / ' + info.row.qty + '</span></div>' +
        (info.row.down ? '<div style="color:#f5b87a;margin-top:4px">⚠ +7 以上失敗會掉 1 級</div>' : '') +
        '<label style="display:inline-flex;align-items:center;gap:6px;margin-top:6px;cursor:pointer">' +
        '<input type="checkbox" id="xxCraftEnhProt"' + (prot ? ' checked' : '') + '> 使用護爐穩火符（' + has('it_27') + '/1，成功率 +6% 且防掉階）</label>' +
        '</div>' +
        '<button class="cr-btn" id="xxCraftDoEnh"' + (!(matOk && stOk && (!prot || has('it_27') > 0)) ? ' disabled' : '') + '>開始淬鍊 (+' + info.nextUp + ')</button>';
    }
    detEl.innerHTML = html;
    return;
  }

  const W = CR.waste(t), row = (id, a, b, c) => '<div class="cr-item' + (id === sel ? ' on' : '') + '" data-sel="' + esc(id) + '"><span>' + a + '</span><span class="cr-tag' + (c ? ' cr-ok' : '') + '">' + b + '</span></div>', L = CR.list(t); let h = '';
  if (t === 'forging') { const gr = CR.gear.rec(cat, g); if (!sel || !CR.rec(sel) || CR.rec(sel).type !== 'forging') sel = gr.id;
    h = '<div class="gr-flt">' + CR.gear.cats.map(c => '<button class="cr-tab' + (c.id === cat ? ' on' : '') + '" data-cat="' + c.id + '">' + c.name + '</button>').join('') + '</div><div class="gr-flt">' + CR.gear.grades.map(q => '<button class="cr-tab' + (q.g === g ? ' on' : '') + '" data-g="' + q.g + '">' + q.name + '</button>').join('') + '</div>' + row(gr.id, '<b style="color:' + CR.gear.grades[g].color + '">鍛造' + esc(gr.name) + '</b>', gr.reqLv + ' 級', 1) + '<div class="gr-sub">器材</div>'; }
  else if (!sel || !CR.rec(sel) || CR.rec(sel).type !== t) sel = L[0].id;
  listEl.innerHTML = h + L.map(r => row(r.id, pic(r.out, 26) + (t === 'alchemy' ? '<span style="color:' + D.PILL_COLS[r.tier] + '">[' + D.PILL_NAMES[r.tier].slice(0, 2) + ']</span> ' : '') + esc(r.name) + '★'.repeat(CR.recState(r.id).s), r.reqLv + ' 級', CR.preview(r.id, { auto }).ok)).join('') + (W.length ? '<div class="gr-sub">廢料架</div>' + W.map(w => '<div class="cr-item"><span>' + esc(w.name) + '<br><small>精煉 ' + w.rate + '%・' + w.stones + ' 靈石・餘 ' + w.tries + ' 次</small></span><span><button class="cr-tab" data-refine="' + w.i + '"' + (w.ok ? '' : ' disabled') + '>精煉</button> <button class="cr-tab" data-recycle="' + w.i + '">回收</button></span></div>').join('') : ''); gfill(listEl);
  const v = CR.preview(sel, choice()), r = v.rec, q = CR.recState(sel), nx = q.next, ps = a => a.map(x => x[0] + ' ' + (x[1] > 0 ? '+' : '') + x[1]).join('、'), mixT = m => Object.entries(m).map(k => SR.short('', k[0]).replace(' 星', '★') + '×' + k[1]).join(' ');
  detEl.innerHTML = '<h3 style="margin:0">' + (r.out ? pic(r.out, 48) : '') + esc(r.name) + ' ' + '★'.repeat(q.s) + '</h3><div style="color:#bfc7c2">' + esc(r.desc) + '</div>' + (nx ? '<div><button class="cr-tab" id="xxCraftStar"' + (nx.ok ? '' : ' disabled') + '>升到 ' + nx.s + ' 星</button> <small>' + iname(nx.item) + ' ' + nx.have + '/' + nx.pages + '、熟練 ' + q.p + '/' + nx.prof + '</small></div>' : '') +
    '<div class="cr-mats"><div style="display:flex;gap:6px;align-items:center"><b>材料</b><button class="cr-tab' + (auto === 'low' ? ' on' : '') + '" data-auto="low">先用低星</button><button class="cr-tab' + (auto === 'high' ? ' on' : '') + '" data-auto="high">先用高星</button></div>' + v.mats.map(m => '<div>' + pic(m.id, 26) + esc(m.name) + ' <span class="' + (m.ok ? 'cr-ok' : 'cr-no') + '">' + m.have + ' / ' + m.need + '</span>' + (m.starable && m.mix ? ' <small>' + mixT(m.mix) + '</small>' : '') + '</div>').join('') + '<div>靈石 <span class="' + (stones() >= v.stones.total ? 'cr-ok' : 'cr-no') + '">' + stones() + ' / ' + v.stones.total + '</span>' + (v.stones.fee ? '（含爐火錢 ' + v.stones.fee + '）' : '') + '</div></div>' +
    (v.gear ? '<div class="cr-mats"><b>五行材料</b>（至多 ' + CR.gear.EL_MAX + ' 份）<div style="display:flex;gap:6px;flex-wrap:wrap">' + els.map(id => '<button class="cr-tab on" data-el="' + id + '" data-off="1">' + esc(iname(id)) + ' ✕</button>').join('') + CR.gear.elMats().map(m => '<button class="cr-tab" data-el="' + m.id + '" style="border-color:' + m.color + '">' + esc(m.itemName) + ' ' + m.name + '+' + m.add + '%</button>').join('') + '</div><small>帶有五行的機會：' + Object.entries(v.gear.has).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => XX.gearGen.ELS[e[0]].n + ' ' + pct(e[1])).join('、') + '；雙屬性 ' + pct(v.gear.dual) + '<br>品質：' + v.gear.quals.map(k => k.name + ' ' + pct(k.p)).join('、') + '</small></div>' : '') +
    '<div class="cr-mats"><b>成功率 <span style="color:#ffd86b;font-size:15px">' + v.success.rate + '%</span></b><div><small>' + ps(v.success.parts) + '</small></div>' + (v.lines ? '<div>' + v.lines.map((p, i) => CR.lineNames[i] + ' ' + pct(p)).join('　') + '</div><div><small>品質分 ' + v.quality.score + '：' + (ps(v.quality.parts) || '無') + '<br>火候 ' + v.pity.v + '/' + v.pity.need + (v.pity.sure ? '：這一爐必成完美' : '，再 ' + v.pity.left + ' 爐必得完美') + '</small></div>' : '') +
    '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">' + [['none', '無輔材'], ['stones', '穩火靈石 +8%'], ['charm', '護爐穩火符 +12%（餘 ' + has('it_27') + '）']].map(a => '<button class="cr-tab' + (assist === a[0] ? ' on' : '') + '" data-assist="' + a[0] + '">' + a[1] + '</button>').join('') + '</div></div>' +
    '<button class="cr-btn" id="xxCraftDo" data-n="1"' + (v.ok ? '' : ' disabled') + '>' + (t === 'alchemy' ? '開爐煉丹' : '起火鍛造') + '</button>' + (v.max > 1 ? ' <button class="cr-btn" data-n="' + v.max + '">連開 ' + v.max + ' 爐</button>' : '') + (v.ok ? '' : ' <span class="cr-no" style="font-size:12px">' + esc(v.reason) + '</span>');
}
function open(t, s) { if (TABS.some(x => x[0] === t)) { if (t !== tab) { sel = null; els = []; } tab = t; } if (s) { sel = s; const m = /^frg_g_([a-z]+)_(\d)$/.exec(s); if (m) { cat = m[1]; g = +m[2]; } } if (!ensurePanel()) return false; on = true; panelEl.classList.add('on'); render(); return true; }
function close() { if (panelEl) panelEl.classList.remove('on'); on = false; }
function toggle(t) { if (on) close(); else open(t); return on; }

// ---- 常駐快捷按鈕（僅在遊玩狀態顯示，避免遮擋標題畫面） ----
let hudBtnEl = null;
function ensureHudBtn() {
  if (hudBtnEl || typeof document === 'undefined' || !document.body) return hudBtnEl;
  const st = document.createElement('style');
  st.textContent =
    '#xxCraftBtn{position:fixed;right:16px;bottom:24px;z-index:44;padding:6px 12px;border-radius:9px;' +
    'background:rgba(20,24,22,.84);border:1px solid rgba(226,198,131,.48);color:#f3dfb0;' +
    'font-family:"Noto Serif TC","Songti TC",sans-serif;font-size:12px;letter-spacing:.08em;cursor:pointer;' +
    'box-shadow:0 4px 14px rgba(0,0,0,.38);backdrop-filter:blur(4px);display:none;align-items:center;gap:6px;' +
    'transition:background .18s ease,border-color .18s ease,transform .15s ease}' +
    '#xxCraftBtn:hover{background:rgba(196,170,118,.26);border-color:#ffd86b;transform:translateY(-1px)}' +
    '#xxCraftBtn.on{display:inline-flex}' +
    '#xxCraftBtn .cb-k{font-size:10px;padding:1px 5px;border-radius:4px;background:rgba(255,255,255,.1);color:#e2dcd0}';
  document.head.appendChild(st);
  hudBtnEl = document.createElement('button');
  hudBtnEl.id = 'xxCraftBtn';
  hudBtnEl.type = 'button';
  hudBtnEl.title = '開啟煉丹・煉器閣 (L)';
  hudBtnEl.innerHTML = '<span>煉丹・煉器</span><span class="cb-k">L</span>';
  hudBtnEl.addEventListener('click', () => toggle());
  document.body.appendChild(hudBtnEl);
  return hudBtnEl;
}
function syncHudBtn() {
  const b = ensureHudBtn();
  if (!b) return;
  b.classList.toggle('on', XX.state === 'play');
}
if (typeof XX.on === 'function') XX.on('state', syncHudBtn);
if (typeof XX.onReady === 'function') XX.onReady(syncHudBtn, 'craftHudBtn');
setTimeout(syncHudBtn, 400);

if (typeof addEventListener === 'function') {
  addEventListener('keydown', e => {
    if (e.repeat) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'KeyL' && (XX.state === 'play' || on)) {
      e.preventDefault();
      toggle();
    } else if (e.code === 'Escape' && on) {
      close();
    }
  });
}


Object.assign(CR, { open, close, toggle, isOpen: () => on, refresh: () => { if (on) render(); } });
