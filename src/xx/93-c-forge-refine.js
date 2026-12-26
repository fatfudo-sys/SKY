// 93-c-forge-refine.js — 煉器畫面裡的「精修」：淬鍊、重鑄、注靈、升階、開光、拆解（連同熔煉鍛造與器魂兌換）。
//   規則在 93-gear-refine.js（XX.gearRefine）與 XX.craft.enhanceGear；這裡只畫，由 93-b-forge-ui.js 叫用 XX.forgeRefine。
const XX = window.XX, KIT = XX && XX.craftKit, CR = XX && XX.craft, GG = XX && XX.gearGen; if (!KIT || !CR || !GG) return;
const TL = XX.townLife, ITEMS = TL.items, { pic, raw, esc, num, btn, small } = KIT, GR = () => XX.gearRefine, H = () => XX.forgeUi.gearHTML, has = id => TL.has(id), iname = id => TL.iname(id), stones = () => XX.player.stones | 0;
const OPS = [['enhance', '淬鍊'], ['recast', '重鑄'], ['infuse', '注靈'], ['ascend', '升階'], ['spirit', '開光'], ['salvage', '拆解']];
const HINT = { enhance: '每一級全屬性再加 8%，最高 +15。', recast: '選一條詞綴重抽，其餘不動。', infuse: '玄品以上：換一個屬性，或添第二個。', ascend: '品階 +1，詞綴與屬性都留著，淬鍊退 3 級。', spirit: '淬鍊到 +10 就能喚醒器靈，跟著你殺敵成長。', salvage: '拆回洗煉砂、精魄與器魂；玄品以上另有好處。' };
const NONE = { enhance: '行囊裡沒有裝備。', recast: '沒有帶詞綴的裝備。', infuse: '沒有玄品以上的裝備。', ascend: '沒有還能升階的裝備。', spirit: '沒有未開光的裝備。', salvage: '沒有可拆的裝備。<br>穿著的與傳世器不能拆。' };
let op = 'enhance', sel = null, flt = 'all', prot = false, aff = 0, slot = 0, el = 'fire', fx = null;
const spec = id => GR().specOf(id), up = id => CR.gearMeta(id).up | 0, bare = id => iname(id).replace(/ \+\d+$/, ''), gcol = id => { const s = spec(id); return s ? H().GL[s.g] : CR.gearMeta(id).qualColor; };
const all = () => { if (op !== 'enhance') return GR().listFor(op); const o = []; for (const id in TL.state.bag) if (has(id) > 0 && ITEMS[id] && TL.gearSlotOf(ITEMS[id])) o.push(id); return o.sort((a, b) => !!TL.worn(b) - !!TL.worn(a) || (ITEMS[b].grade | 0) - (ITEMS[a].grade | 0) || (iname(a) < iname(b) ? -1 : 1)); };
const list = () => all().filter(id => flt === 'all' || GG.catOf(ITEMS[id]) === flt);
function pickSel() { const L = list(); if (!sel || !L.includes(sel)) { sel = L[0] || null; aff = slot = 0; } return L; }

// ---- 左欄：類別篩選與裝備 ----
const head = () => { const c = {}; for (const id of all()) { const k = GG.catOf(ITEMS[id]); c[k] = (c[k] | 0) + 1; } if (flt !== 'all' && !c[flt]) flt = 'all'; return '<div class="ck-ft">' + [['all', '全部']].concat(GG.UI_CATS.filter(x => c[x[0]])).map(x => btn('rflt', x[0], x[1] + (c[x[0]] ? ' ' + c[x[0]] : ''), { c: 'ck-c' + (flt === x[0] ? ' on' : '') })).join('') + '</div>'; };
function left() {
  const L = pickSel(); if (!L.length) return '<div class="ck-em">' + NONE[op] + '</div>';
  return L.map(id => { const s = spec(id), u = up(id), it = ITEMS[id]; return btn('rsel', id, '<span class="g">' + XX.itemPage.gearTag(id, 48) + '</span><span class="t"><b style="color:' + gcol(id) + '">' + esc(s ? H().pname(id) : bare(id)) + '</b><span>' + (s ? '<em>' + GG.GRADES[s.g].n + '</em>' + GG.QUALS[s.q].n + (s.els.length ? '・' + s.els.map(e => GG.ELS[e].n).join('') : '') : esc((it.desc || '').split('・')[0])) + '</span></span><span class="k">' + (u ? '<b>+' + u + '</b>' : '') + (TL.worn(id) ? '<br>穿著' : '') + '</span>', { c: 'ck-rx fr-it' + (id === sel ? ' on' : ''), x: ' style="--c:' + gcol(id) + '"' }); }).join('');
}

// ---- 這一項要花什麼 ----
function costNow() {
  if (!sel) return null; const s = spec(sel); if (op === 'enhance') { const c = CR.calcEnhance(sel, { protect: prot }); return c ? { mats: [[c.row.mat, c.row.qty]].concat(prot ? [['it_27', 1]] : []), stones: c.row.stones, c } : null; }
  if (!s || op === 'salvage') return null; return GR().cost[op === 'spirit' ? 'spirit' : op](s, el);
}
const need = () => { const o = {}, c = costNow(); if (c) for (const m of c.mats) o[m[0]] = m[1]; return o; };
// 注靈預選這件器物還沒有、又備得齊精魄的一行
const freeEl = () => { const s = sel && spec(sel); if (!s || !s.els.includes(el)) return; const L = GG.EL_IDS.filter(e => !s.els.includes(e)).sort((x, y) => has('mt_jp_' + y) - has('mt_jp_' + x)); if (L[0]) el = L[0]; };
const cost = c => '<div class="fr-cs">' + c.mats.map(m => btn('rmat', m[0], '<span class="q">' + raw(m[0], 50) + '<span class="n">' + (has(m[0]) > 999 ? '999+' : has(m[0])) + '/' + m[1] + '</span></span><span class="m">' + esc(iname(m[0])) + '</span>', { c: 'ck-sl' + (has(m[0]) >= m[1] ? '' : ' no'), l: iname(m[0]) + '，有 ' + has(m[0]) + '，要 ' + m[1] })).join('') + '<div class="w">' + (c.stones ? '<span class="ck-cs' + (stones() < c.stones ? ' no' : '') + '">靈石 <b>' + num(c.stones) + '</b></span>' : '') + (c.exp ? '<span class="ck-cs' + ((XX.player.exp | 0) < c.exp ? ' no' : '') + '">修為 <b>' + num(c.exp) + '</b>（有 ' + num(XX.player.exp) + '）</span>' : '') + '</div></div>';
const go = (t, why, c) => '<div class="fr-go">' + (c ? cost(c) : '') + btn('rgo', op, t, { c: 'ck-go', d: !!why }) + '</div>' + (why ? '<div class="ck-why">' + esc(why) + '</div>' : '');
const arrow = '<svg width="38" height="18" viewBox="0 0 34 16" aria-hidden="true"><path d="M2 8h26M22 2.500l7 5.500-7 5.500" fill="none" stroke="#a9682a" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const swap = b => { const s = spec(sel), I = XX.gearIcons; return '<div class="fr-sw">' + I.tag(s, 60, { plate: true }) + arrow + I.tag(Object.assign({}, s, b), 60, { plate: true }) + '</div>'; };
const chip = (a, v, on, t, c, d) => btn(a, v, t, { c: 'ck-b' + (on ? ' on' : ''), d, x: c ? ' style="border-color:' + c + '!important"' : '' });

const P = {
  enhance() {
    const u = up(sel), i = CR.calcEnhance(sel, { protect: prot }), pips = '<div class="fr-pp" aria-label="+' + u + '">' + Array.from({ length: 15 }, (_, k) => '<i class="' + (k < u ? 'y' : k === u ? 'n' : '') + (k === 6 || k === 9 ? ' m' : '') + '"></i>').join('') + '</div>'; if (!i) return pips + '<p>已淬鍊到最高的 +15。</p>';
    const c = costNow(), why = has(i.row.mat) < i.row.qty ? '缺少' + iname(i.row.mat) + '（' + has(i.row.mat) + '/' + i.row.qty + '）' : stones() < i.row.stones ? '靈石不足（需 ' + i.row.stones + '）' : '';
    return pips + '<div class="fr-rt"><span class="kt">+' + u + arrow + '+' + i.nextUp + '</span><span class="ra"><b>' + i.rate + '%</b> 成</span><span class="ck-nt">全屬性 ×' + (1 + u * .08).toFixed(2) + ' → ×' + (1 + i.nextUp * .08).toFixed(2) + '</span></div>' +
      '<div class="fr-l">' + chip('rprot', '', prot, (prot ? '✓ ' : '') + '護爐穩火符 +6%', '', !has('it_27') && !prot) + '<span class="ck-nt">餘 ' + has('it_27') + ' 張。' + (i.row.down ? (prot ? '有它在，沒成也不掉級。' : '<b style="color:#a02c1c">沒成會掉 1 級。</b>') : '沒成也不掉級。') + '</span></div>' + go('淬鍊', why, c);
  },
  recast(s) { if (aff >= s.af.length) aff = 0; const it = ITEMS[sel], ln = n => (it.lines || []).filter(l => !l.core && !l.px && l.n === n.replace(/的$/, '')).map(l => ((XX.equipUi.mods || {})[l.m] || l.m) + ' ' + (l.v >= 0 ? '+' : '') + l.v + (l.m === 'shield' ? '' : '%')).join('、'), c = GR().cost.recast(s);
    return '<div class="fr-l col">' + s.af.map((a, i) => btn('raff', i, '<span class="o"></span><b>' + esc(GG.AFFIXES[a][0]) + '</b><small>' + ln(GG.AFFIXES[a][0]) + (i === aff ? '　重抽這一條' : '　留著') + '</small>', { c: 'fr-af' + (i === aff ? ' on' : '') })).join('') + '</div>' + go('重鑄', GR().canPay(c), c); },
  infuse(s) {
    const n = s.els.length; if (slot > Math.min(n, 1)) slot = Math.min(n, 1); const c = GR().cost.infuse(s, el), same = s.els.includes(el) ? '已有此屬性' : '', els = s.els.slice(); els[slot] = el;
    return '<div class="fr-2 fr-in"><div><div class="fr-l">' + s.els.map((e, i) => chip('rslot', i, slot === i, '換掉「' + GG.ELS[e].n + '」')).join('') + (n < 2 ? chip('rslot', n, slot === n, n ? '添第二屬性' : '添屬性') : '') + '</div><div class="fr-l fr-es">' + GG.EL_IDS.map(e => btn('rel', e, '<i class="fg-dot" style="--c:' + GG.ELS[e].col + '"></i>' + GG.ELS[e].n + '<small> ' + has('mt_jp_' + e) + '</small>', { c: 'ck-b' + (el === e ? ' on' : ''), l: GG.ELS[e].n + '，精魄 ' + has('mt_jp_' + e) })).join('') + '</div></div>' + (same ? '' : swap({ els })) + '</div>' + go('注靈', same || GR().canPay(c), c);
  },
  ascend(s) { const c = GR().cost.ascend(s), a = GG.GRADES[s.g], b = GG.GRADES[s.g + 1]; return '<div class="fr-2"><div class="fr-tx"><p><b class="kt" style="font-size:19px">' + a.n + ' → ' + b.n + '</b></p><p>數值倍率 ×' + a.mult + ' → ×' + b.mult + '<br>淬鍊 +' + (s.up | 0) + ' → +' + Math.max(0, (s.up | 0) - 3) + '</p></div>' + swap({ g: s.g + 1 }) + '</div>' + go('升階', GR().canPay(c), c); },
  spirit(s) { const c = GR().cost.spirit(s), n = (s.up | 0) < 10 ? '要先淬鍊到 +10（現在 +' + (s.up | 0) + '）' : ''; return '<p>器靈有自己的名字與一項被動，是哪一項由這件器物的命數定。隨穿戴殺敵長到 10 級。</p><div class="fr-l">' + GG.SPIRITS.map(x => '<span class="fr-sp">' + x[0] + '</span>').join('') + '</div>' + go('開光', n || GR().canPay(c), c); },
  salvage(s) { return '<p class="ck-nt">拆開可得</p><div class="fr-cs">' + GR().salvageGain(s).map(m => btn('rmat', m[0], '<span class="q">' + raw(m[0], 50) + '<span class="n">+' + m[1] + '</span></span><span class="m">' + esc(iname(m[0])) + '</span>', { c: 'ck-sl', l: iname(m[0]) + ' 得 ' + m[1] })).join('') + '</div>' + go('拆解', ''); }
};
function dock() {
  pickSel(); const s = sel && spec(sel), soul = op === 'salvage' ? '<div class="fr-l fr-so"><span class="ck-nt">器魂 <b>' + has('mt_soul') + '</b></span>' + btn('dlg', 'soul', '熔煉鍛造・器魂兌換', { c: 'ck-b' }) + '</div>' : '';
  const tabs = '<div class="fr-tb" role="tablist">' + OPS.map(o => btn('rop', o[0], o[1], { c: o[0] === op ? 'on' : '' })).join('') + '</div>'; if (!sel) return tabs + '<p class="ck-nt" style="margin-top:10px">' + HINT[op] + '</p><p class="ck-em" style="color:#6b553d;padding:12px">' + NONE[op] + '</p>' + soul;
  return tabs + '<div class="ck-dt" style="margin-top:9px"><h3 style="flex:0 1 auto">' + esc(s ? H().pname(sel) : bare(sel)) + (up(sel) ? ' +' + up(sel) : '') + '</h3><span class="de fr-hi">' + HINT[op] + '</span>' + btn('gear', sel, '細看', { c: 'ck-b' }) + '</div><div class="fr-bd">' + P[op](s) + '</div>' + soul;
}
const belly = () => { pickSel(); const px = H().bpx(); return (sel ? btn('gear', sel, pic(sel, px) + (up(sel) ? '<span class="fr-up">+' + up(sel) + '</span>' : ''), { c: 'fr-gr' + (fx ? ' ' + fx.c : ''), l: bare(sel) }) : '') + (fx ? '<div class="fr-fx ' + fx.c + '">' + esc(fx.t) + '</div>' : ''); };

/** 器魂的兩個用處 */
function soul() {
  const c = GR().forgeCost(), w = GR().canPay(c), n = has('mt_soul'), X = GR().SOUL_EXCHANGE, cap = GG.capsFor('forge', { realm: XX.player.tier | 0, lv: XX.player.lv | 0 })[1], r = m => '<div class="ck-ls">' + pic(m[0], 40) + '<div class="e">' + esc(iname(m[0])) + '</div><b style="color:' + (has(m[0]) >= m[1] ? '#2f7a4a' : '#b02a18') + '">' + has(m[0]) + '／' + m[1] + '</b></div>';
  return { side: 1, t: '器魂的用處', b: '<h4>熔煉鍛造</h4><p>器魂與礦材熔成一件隨機的裝備。以你的境界，最高可到' + GG.GRADES[cap].n + '；煉器師等級越高，越容易出好品質。</p>' + c.mats.map(r).join('') + '<div class="ck-ls">' + raw('ui_stone', 40) + '<div class="e">靈石</div><b style="color:' + (stones() >= c.stones ? '#2f7a4a' : '#b02a18') + '">' + num(stones()) + '／' + c.stones + '</b></div><div class="ck-ac">' + btn('smelt', '', '熔煉鍛造', { c: 'ck-b rd', d: !!w }) + '<small class="ck-nt">' + esc(w) + '</small></div><h4 style="margin-top:20px">器魂兌換</h4><p>' + X + ' 份器魂凝成一件傳世器；傳世器已集齊的話，是一件地品以上的神兵。</p>' + r(['mt_soul', X]) + '<div class="ck-ac">' + btn('exch', '', '兌換', { c: 'ck-b rd', d: n < X }) + '</div>' };
}

// ---- 動作 ----
let ft = 0; function flash(ok, t, S) { fx = { c: ok ? 'ok' : 'no', t }; KIT.snd('hammer', 0); setTimeout(() => KIT.snd(ok ? 'burst' : 'crack', ok ? 1 : -1), 140); clearTimeout(ft); ft = setTimeout(() => { fx = null; S.refresh(); }, 1500); }
function act(a, v, b, S) {
  if (a === 'rop') { op = v; aff = slot = 0; pickSel(); freeEl(); return true; } if (a === 'rsel') { sel = v; aff = slot = 0; freeEl(); if (small()) S.drawer(''); return true; } if (a === 'rflt') { flt = v; return true; }
  if (a === 'rprot') { prot = !prot; return true; } if (a === 'raff') { aff = +v; return true; } if (a === 'rslot') { slot = +v; return true; } if (a === 'rel') { el = v; return true; }
  if (a === 'rmat') { const st = XX.forgeUi.bag; st.sel = v; st.k = null; st.cat = 'all'; st.star = ''; S.setPane('mat'); if (small()) S.drawer('r'); return true; }
  if (a === 'smelt' || a === 'exch') { const r = a === 'smelt' ? GR().smelt() : GR().exchange(); if (r.ok) S.show([{ ok: true, success: true, type: 'forging', refine: true, gear: true, outId: r.uid, qty: 1, lines: ITEMS[r.uid].ln | 0, perfect: false, xp: a === 'smelt' ? 25 : 0, itemName: iname(r.uid) }], { mats: ['mt_soul'], fast: true }); S.closeDlg(); return true; }
  if (a !== 'rgo' || !sel) return false;
  if (v === 'enhance') { const r = CR.enhanceGear(sel, { protect: prot }); if (prot && !has('it_27')) prot = false; if (r.ok) flash(r.success, r.success ? '成了・+' + r.up : r.dropped ? '沒成・降到 +' + r.up : '沒成', S); }
  else if (v === 'recast') { const r = GR().recast(sel, aff); if (r.ok) flash(1, '得「' + GG.AFFIXES[r.to][0].replace(/的$/, '') + '」', S); }
  else if (v === 'infuse') { const r = GR().infuse(sel, slot, el); if (r.ok) flash(1, '注入「' + GG.ELS[el].n + '」', S); }
  else if (v === 'ascend') { const r = GR().ascend(sel); if (r.ok) flash(1, '升為' + GG.GRADES[r.g].n, S); }
  else if (v === 'spirit') { const r = GR().awaken(sel); if (r.ok) S.dlg('gear', sel); }
  else if (v === 'salvage') { if (!H().sure(sel, b)) return true; const L = list(), i = L.indexOf(sel), r = GR().salvage(sel); if (r.ok) { sel = L[i + 1] || L[i - 1] || null; flash(0, '已拆解', S); } }
  return true;
}
function key(c, S) {
  if (c === 'ArrowLeft' || c === 'ArrowRight') { const i = OPS.findIndex(o => o[0] === op); return act('rop', OPS[(i + (c === 'ArrowRight' ? 1 : 5)) % 6][0], null, S); } const d = /^Digit([1-6])$/.exec(c); if (d) return act('rop', OPS[d[1] - 1][0], null, S);
  if (/Enter$/.test(c)) { const f = document.activeElement; if (f && f.tagName === 'BUTTON' && f.matches(':focus-visible')) return false; const b = S.$.dock.querySelector('[data-a=rgo]'); if (b && !b.disabled) act('rgo', op, b, S); return true; } return false;
}
const goTo = (t, id) => { if (OPS.some(o => o[0] === t)) op = t; flt = 'all'; aff = slot = 0; if (id && ITEMS[id]) sel = id; pickSel(); freeEl(); };

const CSS = `
.fr-it{gap:9px!important}.fr-it .g{flex:none;width:48px;height:48px}.fr-it .t b{font-size:14.500px}.fr-it .k b{font:700 15px/1.2 Georgia,serif;color:#ffd98a}
#xxForge .ck-l .ck-ph .ck-ft{border-top:0}
.fr-tb{display:grid;grid-template-columns:repeat(6,1fr);gap:0;margin:-4px -8px 0;border-bottom:2px solid #a93a2c}.fr-tb button{height:40px;font:700 17px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.08em;color:#6b4a2a;border-radius:4px 4px 0 0}.fr-tb button:hover{background:rgba(169,58,44,.1)}.fr-tb button.on{color:#fdeed3;background:linear-gradient(#b5402f,#8b2a1e)}body.touch .fr-tb button{height:44px}
.fr-bd p{margin:0 0 6px;font-size:14px}.fr-l{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 7px}.fr-l.col{flex-direction:column;align-items:stretch;gap:4px}
.fr-pp{display:grid;grid-template-columns:repeat(15,1fr);gap:4px;margin:3px 0 7px}.fr-pp i{height:11px;border-radius:2px;background:rgba(90,60,30,.18);box-shadow:inset 0 0 0 1px #b8955a}.fr-pp i.y{background:linear-gradient(#ffcf6a,#c9762c);box-shadow:inset 0 0 0 1px #8a4a1a}.fr-pp i.n{box-shadow:inset 0 0 0 2px #a93a2c}.fr-pp i.m{margin-right:5px}
.fr-rt{display:flex;align-items:center;gap:18px;margin-bottom:6px;flex-wrap:wrap}.fr-rt .kt{display:flex;align-items:center;gap:8px;font-size:24px}.fr-rt .ra b{font:700 27px/1 Georgia,serif;color:#8c2f1f}
.fr-cs{display:flex;align-items:center;gap:9px;margin:2px 0 4px}.fr-cs .ck-sl{flex:0 1 62px;min-width:0}.fr-cs .w{display:flex;flex-direction:column;gap:2px;margin-left:auto;text-align:right}.fr-go{display:flex;align-items:center;gap:14px;margin-top:7px}.fr-go .fr-cs{flex:0 1 auto;margin:0}.fr-go .fr-cs .w{margin-left:3px;text-align:left}
.fr-af{display:flex!important;align-items:center;gap:9px;min-height:36px;padding:3px 11px!important;border-radius:3px;text-align:left;box-shadow:inset 0 0 0 1px #c7a868;background:rgba(255,252,240,.5)!important}.fr-af .o{width:14px;height:14px;border-radius:50%;box-shadow:inset 0 0 0 2px #a98442}.fr-af.on{box-shadow:inset 0 0 0 2px #a93a2c;background:rgba(255,240,214,.95)!important}.fr-af.on .o{box-shadow:inset 0 0 0 5px #a93a2c}.fr-af b{font-size:15px}.fr-af small{margin-left:auto;font-size:13px;color:#7a5a34}body.touch .fr-af{min-height:44px}
.fr-2{display:flex;gap:14px;align-items:center;justify-content:space-between}.fr-sw{display:flex;align-items:center;gap:7px;flex:none}.fr-sp{padding:1px 10px;border-radius:3px;font-size:13.500px;color:#4a3a26;box-shadow:inset 0 0 0 1px #c7a868}
.fr-so{margin:8px 0 0;padding-top:8px;border-top:1px dashed #cdb380;justify-content:space-between}
.ck .fr-gr{border-radius:6px}.fr-up{position:absolute;right:6px;bottom:4px;font:700 22px/1 Georgia,serif;color:#ffe9a8;text-shadow:0 0 3px #140b06,0 0 3px #140b06,0 2px 4px #140b06}.fr-gr.ok{animation:frok .5s ease-out}.fr-gr.no{animation:frno .4s}
@keyframes frok{0%{filter:brightness(3.200) drop-shadow(0 0 30px #ffb84a);transform:translate(-50%,-50%) scale(1.14)}100%{filter:drop-shadow(0 3px 7px rgba(0,0,0,.7))}}@keyframes frno{25%{transform:translate(-54%,-50%)}75%{transform:translate(-46%,-50%)}}
.fr-fx{position:absolute;transform:translate(-50%,-50%);left:0;top:-108px;white-space:nowrap;font:700 27px/1.3 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.12em;color:#ffe9a8;text-shadow:0 0 16px rgba(255,170,60,.95),0 2px 5px #000;animation:frup .3s ease-out}.fr-fx.no{color:#d8cabc;text-shadow:0 2px 5px #000}@keyframes frup{from{opacity:0;top:-80px}}
@media (max-width:900px) and (min-height:541px){.fr-in{position:relative;display:block}.fr-in .fr-l:first-child{padding-right:134px;min-height:52px}.fr-in .fr-l:first-child .ck-b{padding:0 7px!important}.fr-in .fr-sw{position:absolute;right:0;top:0}.fr-es{display:grid;grid-template-columns:repeat(5,1fr)}.fr-es .ck-b{padding:0 3px!important}.fr-hi{display:none!important}.fr-tb{margin:-4px -6px 0}.fr-fx{top:-84px;font-size:23px}#xxForge[data-m=refine] .ck-dt h3{flex:1!important;font-size:18px}.fr-2{gap:8px}.fr-sw canvas{width:48px!important;height:48px!important}.fr-sw svg{width:22px}}
@media (max-height:540px){.fr-go{position:sticky;bottom:-8px;z-index:2;margin:4px -6px 0;padding:3px 6px 5px;background:linear-gradient(rgba(232,217,182,0),#e6d6b2 6px)}.fr-go .fr-cs .ck-sl{flex-basis:44px}#xxForge[data-m=refine] .ck-dt{margin-bottom:0}.fr-l.col{gap:3px;margin-bottom:3px}.fr-in{position:relative;display:block}.fr-in .fr-l:first-child{padding-right:134px;min-height:52px}.fr-in .fr-l:first-child .ck-b{padding:0 7px!important}.fr-in .fr-sw{position:absolute;right:0;top:0}.fr-es{display:grid;grid-template-columns:repeat(5,1fr)}.fr-es .ck-b{padding:0 3px!important}.fr-in .fr-l{margin-bottom:5px;gap:5px}.fr-hi{display:none!important}#xxForge[data-m=refine] .ck-dock{justify-content:flex-start}#xxForge[data-m=refine] .ck-dt h3{flex:1!important}.fr-tb button{font-size:15px;letter-spacing:0}.fr-fx{top:-70px;font-size:21px}.fr-cs .ck-sl{flex:0 0 50px}.fr-sw canvas{width:44px!important;height:44px!important}.fr-sw svg{width:20px}.fr-rt{gap:12px}.fr-rt .kt{font-size:20px}.fr-bd .ck-go{height:44px}}
`;
{ const D = document, o = D.getElementById('frCss'); if (o) o.remove(); const st = D.createElement('style'); st.id = 'frCss'; st.textContent = CSS; D.head.appendChild(st); }
XX.forgeRefine = { head, left, dock, belly, need, soul, act, key, goto: goTo, ops: OPS };
