// 93-b-forge-ui.js — 煉器：獨立的全螢幕畫面（U 鍵）。左：裝備（類別圖格）／器材／精修，中：爐與砧、爐台，右：材料庫與廢器。
//   零件在 93-0-craft-kit.js，規則在 XX.craft、XX.craft.gear；精修六項的畫面在 93-c-forge-refine.js（docs/modules/craftui.md）
const XX = window.XX, KIT = XX && XX.craftKit, CR = XX && XX.craft, GG = XX && XX.gearGen; if (!KIT || !CR || !CR.gear || !GG) return;
const D = document, TL = XX.townLife, SR = XX.stars, CD = XX.craftData, ITEMS = TL.items, CG = CR.gear, { pic, raw, stars, pct, esc, num, btn, GN, small, bar } = KIT, RF = () => XX.forgeRefine, GI = () => XX.gearIcons;
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } }, stones = () => XX.player.stones | 0;
const ORDER = ['sword', 'sabre', 'pole', 'fist', 'exotic', 'artifact', 'head', 'body', 'legs', 'feet', 'jewel', 'token', 'mount'], CATS = CG.cats.slice().sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)), catN = c => (CATS.find(x => x.id === c) || { name: c }).name;
const GD = ['#7d8784', '#b98a2c', '#8a5fd0', '#c2482f', '#c98a14'], GL = ['#cfd6dc', '#ecca78', '#c9b2ff', '#ffa48c', '#ffe49a'];      // 品階色：紙上用、暗底用
let mode = 'gear', cat = 'sword', g = -1, tool = 'frg_03'; const bag = { cat: 'all' };
const recNow = () => (mode === 'gear' ? CG.rec(cat, Math.max(0, g)).id : mode === 'tool' ? tool : null);

// ---- 剪影：只說「是這一類」，不說是哪一件。每格畫面畫一兩張，畫好再重畫清單 ----
const SIL = new Map(), Q = []; let qr = 0;
const shapes = (c, gr) => GG.BASES[c].filter(b => !b.heir && gr >= b.g0 && gr <= b.g1);
function paint(c, b, hot) {
  const s = GI() && GI().canvas({ cat: c, b, g: 1, q: 1, els: [] }, 128); if (!s) return ''; const n = 128, o = D.createElement('canvas'); o.width = o.height = n; const x = o.getContext('2d'); x.drawImage(s, 0, 0, n, n);
  x.globalCompositeOperation = 'source-in'; const l = x.createLinearGradient(n * .8, 0, n * .2, n); (hot ? [[0, '#fff3c4'], [.35, '#ffc45a'], [.7, '#ff7a2c'], [1, '#c8381a']] : [[0, '#ecd6a4'], [.5, '#b08a50'], [1, '#6f5230']]).forEach(q => l.addColorStop(q[0], q[1])); x.fillStyle = l; x.fillRect(0, 0, n, n);
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = hot ? .16 : .34; x.drawImage(s, 0, 0, n, n); return o.toDataURL();
}
function sil(c, b, px, hot) {
  const k = c + b + (hot ? 'h' : ''), u = SIL.get(k); if (u === undefined && !Q.some(q => q[3] === k)) { Q.push([c, b, hot, k]); if (!qr) qr = requestAnimationFrame(work); }
  return '<img class="fg-si" alt="" width="' + px + '" height="' + px + '" src="' + (u || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==') + '">';
}
function work() { qr = 0; const t = performance.now(); while (Q.length && performance.now() - t < 10) { const q = Q.shift(); let u = ''; try { u = paint(q[0], q[1], q[2]); } catch (e) { XX.logErr('forgeUi.sil', e); } SIL.set(q[3], u); } if (Q.length && S.on) qr = requestAnimationFrame(work); if (S.on) S.refresh(); }
const face = c => { const L = shapes(c, 1); return (L[0] || GG.BASES[c][0]).i; };

// =====================================================================================================
// 左欄
// =====================================================================================================
const MODES = [['gear', '裝備'], ['tool', '器材'], ['refine', '精修']];
const leftHead = () => '<div class="ck-tb fg-md" role="tablist">' + MODES.map(m => btn('mode', m[0], m[1], { c: mode === m[0] ? 'on' : '' })).join('') + '</div>' + (mode === 'refine' && RF() ? RF().head() : '');
function left(S) {
  if (mode === 'refine') return RF() ? RF().left(S) : '';
  if (mode === 'tool') return CR.list('forging').map(r => { const v = CR.preview(r.id, { auto: S.ch.auto }), q = CR.recState(r.id), miss = v.mats.filter(m => !m.ok).length, gr = CR.gradeOf(r); return btn('rx', r.id, '<span class="p">' + raw(r.out, 40) + '</span><span class="t"><b>' + esc(r.name) + '</b><span><em>' + GN[gr] + '</em>' + stars(q.s, 3) + (r.qty > 1 ? '一爐 ' + r.qty + ' 份' : '') + '</span></span><span class="k' + (v.ok ? ' y' : '') + '">' + (v.ok ? '可煉' : miss ? '缺 ' + miss + ' 味' : /靈火/.test(v.reason) ? '靈火不足' : '靈石不足') + (q.next && q.next.ok ? '<br><span style="color:#ffcf5a">可升星</span>' : '') + '</span>', { c: 'ck-rx' + (r.id === tool ? ' on' : '') + (v.ok ? '' : ' z'), x: ' style="--c:' + KIT.GC[gr] + '"' }); }).join('');
  return '<div class="fg-gd">' + CATS.map(c => { const q = CR.recState(CG.rec(c.id, 0)); return btn('cat', c.id, sil(c.id, face(c.id), 64) + '<b>' + c.name + '</b>' + (q.s ? stars(q.s) : '') + (q.next && q.next.ok ? '<i class="d"></i>' : ''), { c: 'ck-rx fg-ct' + (c.id === cat ? ' on' : ''), l: c.name + (q.s ? '，器譜 ' + q.s + ' 星' : '') }); }).join('') + '</div><p class="fg-nt">選種類與品階就好。造型、五行、能力和名字，出爐才知道。</p>';
}

// =====================================================================================================
// 爐台
// =====================================================================================================
const lock = i => CG.blocked(CG.rec(cat, i).id);
function shareBar(v, note) {
  const G = v.gear, add = Object.keys(G.add), L = GG.EL_IDS.map(e => ({ e, n: GG.ELS[e].n, c: GG.ELS[e].col, p: G.first[e] })).sort((a, b) => b.p - a.p), hi = L.filter(x => add.includes(x.e)), lo = L.filter(x => !add.includes(x.e)), rest = lo.reduce((s, x) => s + x.p, 0);
  return '<span class="r" style="display:flex"><span>五行</span>' + (note ? '<u>' + note + '</u>' : '') + '</span><div class="ck-br">' + L.map(x => '<i style="flex:' + Math.max(.004, x.p).toFixed(4) + ' 0 0;background:' + x.c + '"></i>').join('') + (G.none > 0 ? '<i style="flex:' + G.none.toFixed(4) + ' 0 0;background:#b9ab90"></i>' : '') + '</div><div class="ck-lg">' + hi.map(x => '<i style="--c:' + x.c + '">' + x.n + ' <b>' + pct(x.p) + '</b></i>').join('') + '<i style="--c:linear-gradient(90deg,#d8b04a,#5fae86,#4d9ad0,#c2482f)">' + (hi.length ? '其餘 ' + lo.length + ' 行共' : '十行均分') + ' <b>' + (hi.length && rest >= .1 && !G.none ? Math.max(0, 100 - hi.reduce((q, x) => q + parseFloat(pct(x.p)), 0)).toFixed(0) + '%' : pct(rest)) + '</b></i>' + (G.none > 0 ? '<i style="--c:#b9ab90">無 <b>' + pct(G.none) + '</b></i>' : '') + '<span>雙屬性 <b>' + pct(G.dual) + '</b></span></div>';
}
function elSlots(S) {
  const E = S.ch.els; let h = ''; for (let i = 0; i < CG.EL_MAX; i++) { const id = E[i], f = id && CG.elInfo(id), no = id && E.filter(x => x === id).length > TL.has(id); h += btn('dlg', 'els', id ? raw(id, 40) + '<em>' + f.name + '</em>' : '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', { c: 'fg-el' + (id ? ' y' : '') + (no ? ' no' : ''), l: id ? '五行材料：' + TL.iname(id) + '，' + f.name + ' +' + f.add + '%' : '放五行材料', x: f ? ' style="--c:' + f.color + '"' : '' }); }
  return '<div class="fg-es"><div>' + h + '</div><span class="m">五行材料（可不放）</span></div>';
}
function dock(S, v) {
  if (mode === 'refine') return RF() ? RF().dock(S) : ''; if (!v) return ''; const r = v.rec, q = CR.recState(r.id), A = mode === 'gear', base = A ? Object.assign({}, v, { mats: v.mats.filter(m => r.mats.some(x => x[0] === m.id)) }) : v;
  const op = '<div class="fg-op">' + btn('auto', S.ch.auto === 'high' ? 'low' : 'high', '選料：' + (Object.keys(S.ch.use).length ? '自選' : S.ch.auto === 'high' ? '好的' : '尋常'), { c: 'ck-b', l: '自動選料：先用' + (S.ch.auto === 'high' ? '好的' : '尋常的') }) + KIT.assist(S.ch.assist) + btn('fast', '', '快煉', { c: 'ck-b fg-f1' + (S.fast ? ' on' : ''), l: '快煉：縮短演出' }) + '</div>', cs = '<span class="ck-cs' + (stones() < v.stones.total ? ' no' : '') + '">每爐 <b>' + v.stones.total + '</b> 靈石</span>';
  return (A ? '<div class="ck-dt fg-dt"><h3>' + catN(cat) + '</h3><div class="fg-gr" role="tablist">' + CG.grades.map(x => { const w = lock(x.g); return btn('grade', x.g, x.name[0], { c: (x.g === g ? 'on' : '') + (w ? ' z' : ''), l: x.name + (w ? '：' + w : ''), x: ' style="--c:' + GD[x.g] + '" title="' + esc(x.name + (w ? '：' + w : '')) + '"' }); }).join('') + '</div><span class="de"></span>' : '<div class="ck-dt"><h3>' + esc(r.name) + '</h3><span class="de">' + esc(r.desc) + '</span>') + cs + btn('star', r.id, stars(q.s, 3), { c: 'ck-b' + (q.next && q.next.ok ? ' dt' : ''), l: '器譜 ' + q.s + ' 星，看怎麼升星' }) + '</div>' +
    '<div class="ck-row fg-mk">' + KIT.slots(base) + op + (A ? elSlots(S) : KIT.chance(v)) + '</div>' + (A ? '<div class="fg-2">' + KIT.chance(v) + btn('dlg', 'els', shareBar(v, '調五行'), { c: 'ck-ch' }) + '</div>' : '') +
    '<div class="ck-row fg-go">' + KIT.amount(S.n, Math.max(1, v.max)) + btn('fast', '', '快煉', { c: 'ck-b fg-fs' + (S.fast ? ' on' : ''), l: '快煉：縮短演出' }) + btn('go', '', (v.ok && S.n > 1 ? '連開 ' + S.n + ' 爐' : '起火鍛造') + '<small>' + num(v.stones.total * S.n) + ' 靈石</small>', { c: 'ck-go', d: !v.ok }) + '</div>' + (v.ok ? '' : '<div class="ck-why">' + esc(v.reason) + '</div>');
}

// =====================================================================================================
// 右欄：材料庫
// =====================================================================================================
const MATS = new Set(['qi_page', 'it_25', 'it_27', 'mt_sand', 'mt_soul', 'mt_spirit']); for (const r of CD.RECIPES) if (r.type === 'forging') for (const m of r.mats) MATS.add(m[0]); for (const k in CD.GEAR_MATS) for (const L of CD.GEAR_MATS[k]) for (const m of L) MATS.add(m[0]); for (const id in CD.EL_MAT) MATS.add(id); for (const r of CD.UPGRADE_CURVE) if (r && r.mat) MATS.add(r.mat);
const isMat = id => MATS.has(id) || !!CD.FIRE_FUEL[id] || SR.able(id);
const need = S => { if (mode === 'refine') return RF() ? RF().need(S) : {}; const o = {}; if (S.pv) for (const m of S.pv.mats) o[m.id] = m.need; return o; };
const canEl = (S, id) => mode === 'gear' && !!CD.EL_MAT[id] && S.ch.els.length < CG.EL_MAX && S.ch.els.filter(x => x === id).length + (CG.rec(cat, g).mats.find(m => m[0] === id) || [0, 0])[1] < TL.has(id);
const foot = (id, k, S) => { const m = mode !== 'refine' && S.pv && S.pv.mats.find(x => x.id === id), st = String(XX.vr.star(k)), f = CG.elInfo(id, st), on = m && String(S.ch.use[id]) === st;
  return (f && mode === 'gear' ? btn('elput', id, '放進五行格・' + f.name + ' +' + f.add + '%', { c: 'ck-b', d: !canEl(S, id) }) : '') + (m && m.starable ? ((TL.mix(id)[st] | 0) >= m.need ? btn('use', id + '~' + st, on ? '已放入這一味' : '這一爐用它', { c: 'ck-b rd', d: on }) : btn('slot', id, '配這一味', { c: 'ck-b' })) : '') + (CD.FIRE_FUEL[id] ? btn('dlg', 'fire', '拿去養火', { c: 'ck-b' }) : ''); };
const mats = S => KIT.store(S, bag, { allow: isMat, need: need(S), cats: [['all', '全部'], ['need', '本方'], ['ore', '礦'], ['beast', '獸'], ['spirit', '靈物'], ['herb', '草']], stars: 1, foot, empty: '櫃裡沒有合用的材料。<br>挖礦、打妖物、逛鐵匠鋪都有。' });

// =====================================================================================================
// 一件裝備：品相、數值、和身上那件比
// =====================================================================================================
const specOf = id => (ITEMS[id] && ITEMS[id].gen && TL.gearSpec ? TL.gearSpec(id) : null), EU = () => XX.equipUi || {};
const chips = id => { const it = ITEMS[id], s = specOf(id); if (!s) return ''; return '<span class="fg-cp"><i style="--c:' + GL[s.g] + '">' + GG.GRADES[s.g].n + '</i><i style="--c:#d8c8a4">' + GG.QUALS[s.q].n + '</i>' + (it.forged ? '<i style="--c:' + (it.perfect ? '#ffcf5a' : KIT.LC[it.ln]) + '">' + (it.perfect ? '完美・三道器紋' : it.ln ? '零一二三'[it.ln] + '道器紋' : '無器紋') + '</i>' : '') + (s.els || []).map(e => '<i style="--c:' + GG.ELS[e].col + '">' + GG.ELS[e].n + '</i>').join('') + (s.els && s.els.length ? '' : '<i style="--c:#a99d86">無屬性</i>') + '</span>'; };
const cmp = id => { const L = EU().compare ? EU().compare(id) : []; return L.length ? '<div class="fg-cm">' + L.map(x => '<em class="' + (x.good ? 'up' : 'dn') + '">' + esc(x.k) + (x.d > 0 ? ' ▲' : ' ▼') + Math.abs(x.d) + x.u + '</em>').join('') + '</div>' : ''; };
const wornOf = id => { const sl = TL.gearSlotOf(ITEMS[id]), w = TL.gear()[sl]; return w && w.id !== id && ITEMS[w.id] ? w.id : null; };
const pname = id => { const it = ITEMS[id]; return it.plain || it.short || it.name; };
const body = id => { const it = ITEMS[id]; return '<div class="fg-sv">' + (EU().stats ? EU().stats(it).map(x => '<i>' + esc(x) + '</i>').join('') : '') + '</div>' + (EU().afx ? EU().afx(it) : ''); };
const acts = (id, more) => (!TL.has(id) ? '<small class="ck-nt">已拆解</small>' : TL.worn(id) ? '<small style="color:#8fdcae">已換上</small>' : btn('wear', id, '換上', { c: 'ck-b rd' }) + btn('cut', id, '拆解', { c: 'ck-b' })) + (more || '');
function card(r, one) {
  if (!r.gear || !r.success) return ''; const id = r.outId, it = ITEMS[id], c = r.perfect ? '#ffcf5a' : KIT.LC[r.lines | 0]; if (!it) return '<div class="ck-rc" style="--c:' + c + '"><div class="e"><b>' + esc(r.gearName || r.itemName) + '</b><small>已拆解</small></div></div>';
  const w = wornOf(id), s = specOf(id), P = (it.lines || []).filter(l => l.px), bn = r.bonus && P.length ? '<div class="bn">完美多得「' + esc(P[0].n.replace('完美・', '')) + '」' + P.map(l => esc((EU().mods || {})[l.m] || l.m) + (l.v < 0 ? ' −' : ' +') + Math.abs(l.v) + (EU().unit ? EU().unit(l.m) : '')).join('、') + '</div>' : '';
  if (!one) return '<div class="ck-rc' + (r.perfect ? ' px' : '') + '" style="--c:' + c + '">' + btn('gear', id, pic(id, 60), { l: '看' + pname(id) }) + '<div class="e"><b style="color:' + (s ? GL[s.g] : '') + '">' + esc(pname(id)) + '</b>' + chips(id) + bn + '<div class="ck-ac">' + acts(id, btn('gear', id, '細看', { c: 'ck-b' })) + '</div></div></div>';
  return '<div class="ck-rc one fg-one' + (r.perfect ? ' px' : '') + '" style="--c:' + c + '"><div class="pc">' + pic(id, small() ? 84 : 116) + '<div class="ck-ac">' + acts(id) + '</div></div><div class="e"><b style="color:' + (s ? GL[s.g] : '') + '">' + esc(pname(id)) + '</b>' + chips(id) + bn + body(id) + '<div class="fg-vs">' + (TL.worn(id) ? '' : w ? '<span>和身上的「' + esc(pname(w)) + '」比</span>' : '<span>這一格還空著</span>') + cmp(id) + '</div></div></div>';
}

// =====================================================================================================
// 對話框
// =====================================================================================================
let elTop = [];      // 開對話框時已放的幾行排在最前；按加減時不再換位
const dlgs = {
  els(S) {
    const v = S.pv, G = v && v.gear; if (!G) return null; const E = S.ch.els, H = CG.elMats().sort((a, b) => (elTop.includes(b.el) ? 1 : 0) - (elTop.includes(a.el) ? 1 : 0)), cnt = id => E.filter(x => x === id).length, hs = Object.entries(G.has).sort((a, b) => b[1] - a[1]), base = id => (v.rec.mats.find(m => m[0] === id) || [0, 0])[1]; let last = '';
    return { side: 1, t: '五行材料', b: '<p>至多放 ' + CG.EL_MAX + ' 份。每份提高那一行的機會，星越高加得越多；放兩行，雙屬性的機會也會高。</p><div class="ck-ch" style="width:100%">' + shareBar(v) + '</div>' +
      H.map(m => { const n = cnt(m.id), x = v.mats.find(q => q.id === m.id), hd = m.el === last ? '' : '<h4 style="color:' + (last = m.el, 'inherit') + '"><i class="fg-dot" style="--c:' + m.color + '"></i>' + m.name + '</h4>', mx = n && x && x.mix ? KIT.mixT(x.mix) : ''; return hd + '<div class="ck-ls">' + pic(m.id, 44) + '<div class="e"><b>' + esc(m.itemName) + '</b> <small style="white-space:nowrap">有 ' + num(m.have) + (base(m.id) ? '（方子已用 ' + base(m.id) + '）' : '') + '</small><br><small>' + m.name + ' +' + m.add + '%' + (n && x && x.starable ? '・用 ' + mx : '') + '</small></div>' + (n && x && x.starable ? btn('slot', m.id, '選星', { c: 'ck-b fg-ps' }) : '') + '<div class="ck-am">' + btn('elcut', m.id, '−', { d: !n, l: '取出一份' }) + '<b>' + n + '</b>' + btn('elput', m.id, '＋', { d: !canEl(S, m.id), l: '放一份' }) + '</div></div>'; }).join('') +
      (H.length ? '' : '<p class="ck-em">櫃裡還沒有帶五行的材料。<br>各行的精魄、火銅、寒玉、雷木一類都是。</p>') + '<h4>成品帶有各行的機會</h4><div class="ck-pr fg-hs">' + hs.map(([e, p]) => '<span>' + GG.ELS[e].n + '</span><i style="width:' + Math.max(1, p * 100).toFixed(1) + '%;background:' + GG.ELS[e].col + '"></i><b>' + pct(p) + '</b>').join('') + '</div><p class="ck-nt">雙屬性的裝備兩行都算，所以加起來會多於 100%。</p>', f: (E.length ? btn('elclr', '', '全部取出', { c: 'ck-b' }) : '') + btn('dlgx', '', '好了', { c: 'ck-b rd' }) };
  },
  forms(S) { const L = shapes(cat, g), G = S.pv && S.pv.gear; return { t: GG.GRADES[g].n + '・' + catN(cat) + '的造型', b: '<p>這一品鍛得出 <b>' + L.length + '</b> 種造型，出爐才知道是哪一種。和成品五行相合的，機會是三倍；不合的只有四分之一。</p><div class="fg-fm">' + L.map(b => '<span>' + sil(cat, b.i, 60) + (b.el ? '<i class="fg-dot" style="--c:' + GG.ELS[b.el].col + '" title="' + GG.ELS[b.el].n + '"></i>' : '') + '</span>').join('') + '</div>' + (G ? '<p class="ck-nt">圓點是造型本來的五行。</p>' : '') }; },
  gear(S, id) { const it = ITEMS[id]; if (!it) return null; const w = wornOf(id), s = specOf(id); return { t: esc(pname(id)) + ((s ? s.up : CR.gearMeta(id).up) > 0 ? ' +' + (s ? s.up : CR.gearMeta(id).up) : ''), b: '<div class="fg-dg"><div class="pc">' + pic(id, 96) + '</div><div class="e">' + chips(id) + body(id) + '</div></div>' + (it.desc ? '<p class="ck-nt" style="margin-top:8px">' + esc(it.desc) + '</p>' : '') + (TL.has(id) && !TL.worn(id) ? '<h4>' + (w ? '和身上的「' + esc(pname(w)) + '」比' : '這一格還空著') + '</h4>' + cmp(id) : ''), f: TL.has(id) && !TL.worn(id) ? btn('wear', id, '換上', { c: 'ck-b rd' }) + (s && !it.heir ? btn('cut', id, '拆解', { c: 'ck-b' }) : '') : btn('dlgx', '', '好了', { c: 'ck-b rd' }) }; },
  soul: (S, a) => (RF() ? RF().soul(S, a) : null)
};
/** 「機會的來處」裡裝備多出來的一段：品質與詞綴 */
function more(S, v) { const G = v.gear; if (!G) return ''; const Q = GG.QUALS, C = ['#8d8a84', '#a99d86', '#5fae86', '#4d9ad0', '#c98a14', '#c2482f'], a = G.affixes; return '<h4>成器後的品質</h4>' + bar(G.quals.map((q, i) => ({ n: q.name, p: q.p, c: C[i] }))) + '<p class="ck-nt" style="margin-top:6px">品質決定數值的倍率（' + Q[0].mult + '–' + Q[Q.length - 1].mult + ' 倍），跟著品質分與手藝走。詞綴' + (Array.isArray(a) ? (a[0] === a[1] ? ' ' + a[0] : ' ' + a[0] + '–' + a[1]) : ' ' + a) + ' 條；器紋每道讓數值與詞綴再加 ' + Math.round(G.lineBonus * 100) + '%；完美另多一項能力，重鑄也動不到它。</p>'; }

// =====================================================================================================
// 砧上：裝備是燒紅的剪影輪流換，器材是成品，精修是那一件
// =====================================================================================================
let turn = 0; const bpx = () => (small() ? (innerHeight <= 540 ? 74 : 84) : 104);
const belly = (S, v) => { if (mode === 'refine') return RF() ? RF().belly(S) : ''; if (mode === 'tool') return v ? btn('star', tool, raw(v.rec.out, bpx() * .72), { l: v.rec.name }) : ''; const L = shapes(cat, g), b = L[turn % L.length], n = L[(turn + 1) % L.length]; if (n) sil(cat, n.i, 10, 1); return btn('dlg', 'forms', sil(cat, b.i, bpx(), 1) + '<span class="fg-tg">造型隨機・' + L.length + ' 種</span>', { c: 'fg-hot', l: '造型隨機，看有哪些' }); };
setInterval(() => { if (S.on && mode === 'gear' && !S.busy && !S.res && !D.hidden) { turn++; S.refresh(); } }, 1700);

function setMode(m, S) { mode = m; S.def.leftName = m === 'refine' ? '裝備' : m === 'tool' ? '器材' : '種類'; S.ch.use = {}; S.n = 1; if (bag.cat === 'need') bag.cat = 'all'; if (S.on) grade(); }
const grade = () => { const K = XX.craftStage; if (K && K.isOpen()) K.set({ grade: mode === 'gear' ? g + 1 : mode === 'tool' ? CR.gradeOf(tool) : 1 }); };
const top = () => { let i = 4; while (i > 0 && lock(i)) i--; return i; };
const place = () => { const h = CG.here(); return '<span class="ck-pt">' + (h ? h.name + '：地火旺，成器 +' + h.fire + '%' : '隨身小爐：在雲夢宗煉器坊開爐，成器 +5%') + '</span>'; };

const S = KIT.screen({
  id: 'xxForge', type: 'forging', kind: 'forge', name: '煉器', leftName: '種類', place, left, leftHead, dock, belly, card, dlgs, more,
  panes: [['mat', '材料庫', mats], ['waste', '廢器', () => KIT.wasteHTML('forging'), () => CR.waste('forging').length]],
  sel: recNow, choice: S => Object.assign({}, S.ch, { els: mode === 'gear' ? S.ch.els : [] }),
  stage: () => { const r = CR.rec(recNow()); return { grade: r ? CR.gradeOf(r) : 1, play: { cat: mode === 'gear' ? cat : undefined, color: mode === 'gear' ? GG.GRADES[g].col : undefined } }; },
  goto(a, S) {
    if (g < 0) g = top(); if (!a || !a[0]) { setMode(mode, S); return; } const [t, id] = a; if (t !== 'forging') { setMode('refine', S); if (RF()) RF().goto(t, id); return; }
    const r = id && CR.rec(id); if (!r) { if (mode === 'refine') setMode('gear', S); return; } if (r.gear) { setMode('gear', S); cat = r.cat; g = r.g; } else if (r.old) { setMode('gear', S); cat = GG.catOf(ITEMS[r.out]) || cat; g = Math.max(0, Math.min(4, r.tier - 1)); } else { setMode('tool', S); tool = r.id; } S.ch.els = [];
  },
  act(a, v, b, S) {
    if (mode === 'refine' && RF() && RF().act(a, v, b, S)) return true;
    if (a === 'dlg' && v === 'els') elTop = S.ch.els.map(id => CG.elInfo(id).el);
    if (a === 'mode') { if (v !== mode) setMode(v, S); return true; } if (a === 'cat') { if (cat !== v) { cat = v; turn = 0; S.ch.use = {}; S.n = 1; if (lock(g)) g = top(); } if (small()) S.drawer(''); return true; } if (a === 'grade') { g = +v; S.ch.use = {}; S.n = 1; grade(); return true; }
    if (a === 'rx') { tool = v; S.ch.use = {}; S.n = 1; grade(); if (small()) S.drawer(''); return true; } if (a === 'star') { S.dlg('star', v); return true; } if (a === 'gear') { S.dlg('gear', v); return true; }
    if (a === 'elput') { if (canEl(S, v)) S.ch.els.push(v); else toast(S.ch.els.length >= CG.EL_MAX ? '五行格已滿' : '沒有多的' + TL.iname(v)); return true; } if (a === 'elcut') { const i = S.ch.els.lastIndexOf(v); if (i >= 0) S.ch.els.splice(i, 1); return true; } if (a === 'elclr') { S.ch.els = []; return true; }
    if (a === 'wear') { const sl = TL.gearSlotOf(ITEMS[v]); if (sl && TL.equip(sl, v) !== false) { toast('已換上 ' + pname(v)); KIT.snd('lid'); } if (S.dl && S.dl[0] === 'gear') S.closeDlg(); return true; }
    if (a === 'cut') { if (!sure(v, b)) return true; const r = XX.gearRefine.salvage(v); if (r.ok) { KIT.snd('crack'); if (S.dl && S.dl[0] === 'gear') S.closeDlg(); } return true; }
    return false;
  },
  after(S) { let n = S.$.nav.querySelector('.fg-nm'); if (!n) { n = D.createElement('button'); n.type = 'button'; n.className = 'fg-nm'; n.dataset.a = 'mode'; S.$.nav.appendChild(n); } const r = mode === 'refine'; n.dataset.v = r ? 'gear' : 'refine'; n.textContent = r ? '鍛造' : '精修'; S.el.dataset.m = mode; },
  key_(c, S) { if (mode === 'refine' && RF() && RF().key(c, S)) return true; const d = /^Digit([1-5])$/.exec(c); if (d && mode === 'gear') { g = d[1] - 1; S.ch.use = {}; grade(); return true; } if (c === 'KeyQ' || c === 'KeyE') { const i = MODES.findIndex(m => m[0] === mode); setMode(MODES[(i + (c === 'KeyE' ? 1 : 2)) % 3][0], S); return true; } return false; }
});
/** 貴重的（玄品以上、完美、淬鍊過）要按兩次才拆 */
let ask = null; function sure(id, b) { const s = specOf(id), it = ITEMS[id]; if (!s || (s.g < 2 && !it.perfect && !(s.up > 0))) return true; const now = performance.now(); if (ask && ask[0] === id && now - ask[1] < 4000) { ask = null; return true; } ask = [id, now]; b.textContent = '再按一次拆解'; toast('「' + pname(id) + '」拆了就回不來，再按一次才拆。'); return false; }

const CSS = `
#xxForge .ck-l .ck-ph{padding:0;border:0;display:block}#xxForge .ck-l .ck-ph>h3{display:none}
.fg-md button em{display:none}
.fg-gd{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.ck .fg-ct{flex-direction:column;justify-content:center;gap:0;min-height:0;aspect-ratio:1/1.12;padding:2px!important;margin:0!important;position:relative;background:linear-gradient(180deg,rgba(90,98,108,.34),rgba(30,32,38,.5))!important;box-shadow:inset 0 0 0 1px rgba(201,165,92,.3)}.ck .fg-ct:hover{background:linear-gradient(180deg,rgba(120,126,134,.42),rgba(44,46,52,.5))!important}
.ck .fg-ct.on{background:radial-gradient(circle at 50% 40%,rgba(255,150,60,.55),rgba(130,40,24,.75))!important;box-shadow:inset 0 0 0 2px #f0c878}.fg-ct img{width:72%;height:auto;margin-bottom:-2px}.fg-ct b{font:700 16px/1.2 "Kaiti TC","STKaiti","KaiTi",serif;color:#f3e2b8;letter-spacing:.06em}.fg-ct .ck-st{position:absolute;left:4px;top:2px;font-size:12px}.fg-ct .d{position:absolute;right:5px;top:5px;width:9px;height:9px;border-radius:50%;background:#e0573f}
.fg-nt{margin:10px 4px 4px;font-size:13px;color:#b8a57e;line-height:1.55}
.fg-dt{gap:12px}.fg-gr{display:flex;gap:5px;flex:none}.fg-gr button{width:38px;height:38px;border-radius:50%;font:700 18px/1 "Kaiti TC","STKaiti","KaiTi",serif;color:var(--c);box-shadow:inset 0 0 0 1.500px var(--c);background:rgba(255,252,240,.6)}.fg-gr button.on{background:var(--c);color:#fff8e6;box-shadow:inset 0 0 0 2px rgba(255,255,255,.45),0 2px 6px rgba(70,40,10,.4)}.fg-gr button.z:not(.on){opacity:.42}body.touch .fg-gr button{width:44px;height:44px}
.fg-mk{align-items:flex-start}.fg-mk .ck-slots{flex:0 1 auto}
.fg-es{margin-left:auto;padding-left:14px;border-left:1px solid #cdb380;text-align:center}.fg-es>div{display:flex;gap:7px}.fg-es .m{display:block;font-size:12px;color:#5a4128;margin-top:4px;white-space:nowrap}
.ck .fg-el{position:relative;width:54px;height:54px;border-radius:50%;display:grid;place-items:center;color:#8a6a3a;border:1.500px dashed #a98442;background:rgba(255,252,240,.4)}.ck .fg-el.y{border:2px solid var(--c);background:radial-gradient(circle at 50% 38%,#64503b,#2c1f16);box-shadow:0 0 0 2px color-mix(in srgb,var(--c) 35%,transparent)}.fg-el.no{opacity:.55}.fg-el em{position:absolute;right:-4px;bottom:-3px;min-width:20px;padding:0 3px;border-radius:9px;font:700 12px/18px "Noto Serif TC",serif;color:#241a12;background:var(--c)}
.fg-2{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:4px}.fg-2 .ck-lg{gap:0 9px}.fg-2 .ck-ch:last-child .r{min-height:27px;align-items:flex-end}
.fg-mk .ck-sl{flex:0 1 68px}.fg-op{display:flex;flex-direction:column;gap:6px;flex:none}.fg-op .ck-b{min-width:88px}.fg-go{margin-top:9px;gap:10px!important}.fg-fs{height:44px}.fg-f1,.fg-go .ck-go small{display:none}#xxForge[data-m=tool] .fg-mk{align-items:center}#xxForge .ck-why{margin-top:6px}
.fg-hot img{filter:drop-shadow(0 0 7px #ff9a3c) drop-shadow(0 0 20px rgba(255,90,20,.85));animation:fgin .5s ease-out}@keyframes fgin{from{opacity:.25}}.ck .fg-hot{border-radius:0}.fg-tg{position:absolute;left:50%;top:100%;transform:translateX(-50%);padding:3px 11px;border-radius:3px;background:rgba(20,13,9,.74);border:1px solid rgba(201,165,92,.5);font-size:13px;line-height:1.4;color:#f0dba6;white-space:nowrap}
.fg-dot{display:inline-block;width:12px;height:12px;border-radius:50%;background:var(--c);box-shadow:0 0 0 1px rgba(60,30,10,.4);margin-right:6px;vertical-align:-1px}
.fg-hs{grid-template-columns:3em 1fr 3.600em!important}
.fg-fm{display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:8px;margin:8px 0}.fg-fm span{position:relative;display:grid;place-items:center;aspect-ratio:1;border-radius:4px;background:radial-gradient(circle at 50% 38%,#4a4f57,#22252b)}.fg-fm .fg-dot{position:absolute;right:0;top:6px}
.fg-cp{display:flex;flex-wrap:wrap;gap:4px;margin:3px 0}.fg-cp i{padding:0 7px;border-radius:3px;font-size:12.500px;line-height:20px;color:var(--c);box-shadow:inset 0 0 0 1px var(--c);white-space:nowrap}
.ck-bx .fg-cp i{color:#3a2a18;background:color-mix(in srgb,var(--c) 40%,#fff8e6)}
.fg-sv{display:flex;flex-wrap:wrap;gap:0 14px;font-size:14px;line-height:1.6}.fg-sv i{font-style:normal;white-space:nowrap}.ck .afx i{display:block;color:#9cc4ff;font-size:13px;line-height:1.55}.ck .afx i.lg{color:#f0a050}.ck .afx small{opacity:.7;font-size:12px}.ck .sk{font-size:12.500px}.ck .sk b{display:inline;font-size:inherit;margin-left:6px}.ck-bx .afx i{color:#2f5fae}.ck-bx .afx i.lg{color:#b8621c}
.fg-cm{display:flex;flex-wrap:wrap;gap:0 10px;font-size:13px;line-height:1.55}.fg-cm em{font-style:normal;white-space:nowrap}.fg-cm .up{color:#7de3a2}.fg-cm .dn{color:#f29a8a}.ck-bx .fg-cm .up{color:#22703a}.ck-bx .fg-cm .dn{color:#a8321f}
.fg-vs{margin-top:6px;padding-top:5px;border-top:1px dashed rgba(201,165,92,.4)}.fg-vs>span{font-size:12.500px;color:#b8a57e}
.ck-rc.fg-one{width:min(740px,100%)!important;align-items:flex-start;gap:20px!important;padding:12px 16px}.fg-one .pc{flex:none;text-align:center}.fg-one .pc .ck-ac{justify-content:center}.ck-rc .rd{border-color:#d99a72!important}
.ck-rc>button{flex:none}.fg-dg{display:flex;gap:14px}.fg-dg .e{flex:1;min-width:0}
#xxForge .ck-rb{width:min(900px,100%)}
@media (min-width:1181px){#xxForge .ck-sl{flex-basis:64px}}
@media (max-width:1180px) and (min-width:901px){.fg-es .m{font-size:12px}.ck .fg-el{width:46px;height:46px}.fg-2{gap:12px}}
@media (max-width:900px) and (min-height:541px){#xxForge .ck-bx .ck-ls{flex-wrap:wrap}#xxForge .ck-bx .ck-ls .e{flex:1 1 96px;min-width:0}#xxForge .fg-ps{order:9;flex:1 0 100%;margin:0}.fg-dt{gap:8px;justify-content:space-between}#xxForge .fg-dt h3{flex:none;font-size:18px}.fg-gr{gap:3px}#xxForge[data-m=gear] .ck-sl{flex:0 0 50px}#xxForge[data-m=gear] .ck-sl .m{display:none}.fg-mk{gap:8px}.fg-es{padding-left:8px}.fg-es>div{gap:4px}.ck .fg-el{width:44px;height:44px}.fg-es .m{display:none}.fg-2{grid-template-columns:1fr;gap:0}.fg-mk{flex-wrap:wrap}.fg-op{flex-direction:row;order:3;flex:1 0 100%}.fg-op .ck-b{flex:1 1 0;min-width:0;padding:0 4px!important}.fg-f1{display:block}.fg-fs,.fg-dt .ck-cs{display:none}.fg-go .ck-go{line-height:1.15!important}.fg-go .ck-go small{display:block;font:400 13px/1.2 "Noto Serif TC",serif;letter-spacing:0;text-indent:0;opacity:.9}.fg-mk .ck-slots{flex:1 1 0!important;gap:6px}.fg-es{flex:none!important}#xxForge .fg-dt>.ck-b{padding:0 6px!important;min-height:44px!important}#xxForge .fg-dt>.ck-b svg{width:12px}
 .fg-gd{grid-template-columns:repeat(4,minmax(0,1fr))}.ck-rc.fg-one{gap:12px!important;padding:9px}.ck-rc.fg-one .e>b{font-size:16.500px!important;letter-spacing:0}#xxForge .ck-rb{max-height:66%}#xxForge[data-m=gear] .fg-dt{gap:4px}#xxForge .fg-dt h3{font-size:17px;letter-spacing:0}.fg-gr{gap:0!important}#xxForge .fg-dt>.ck-b{position:relative;min-width:46px;padding:0 3px!important;font-size:12px}#xxForge .fg-dt>.ck-b.dt:after{position:absolute;right:-3px;top:-3px;margin:0}}
@media (max-height:540px){#xxForge .ck-dock{padding:5px 11px}#xxForge .ck-dt{margin-bottom:0}#xxForge .ck-why{margin-top:0;line-height:16px}.fg-dt{gap:6px}#xxForge .fg-dt h3{flex:none;font-size:17px}.fg-gr{gap:3px}#xxForge[data-m=gear] .ck-sl{flex:0 0 46px}.fg-mk{gap:8px}.fg-es{padding-left:8px}.fg-es>div{gap:4px}.ck .fg-el{width:44px;height:44px}.fg-es .m{display:none}.fg-2{gap:10px;margin-top:2px}.fg-2 .ck-lg{line-height:1.3;gap:0 7px}.fg-go{margin-top:0}.fg-mk{flex-wrap:wrap}.fg-op{flex-direction:row;order:3;flex:1 0 100%}.fg-op .ck-b{flex:1 1 0;min-width:0;padding:0 4px!important}.fg-f1{display:block}.fg-fs,.fg-dt .ck-cs{display:none}.fg-go .ck-go{line-height:1.15!important}.fg-go .ck-go small{display:block;font:400 13px/1.2 "Noto Serif TC",serif;letter-spacing:0;text-indent:0;opacity:.9}.fg-mk .ck-slots{flex:1 1 0!important;gap:6px}.fg-es{flex:none!important}#xxForge .fg-dt>.ck-b{padding:0 6px!important;min-height:44px!important}#xxForge .fg-dt>.ck-b svg{width:12px}
 .fg-gd{grid-template-columns:repeat(5,minmax(0,1fr))}#xxForge .ck-rb{width:min(57%,470px);max-height:none}.ck-rc.fg-one{gap:12px!important;padding:8px 10px}.fg-tg{top:88%}}
`;
{ const o = D.getElementById('fgCss'); if (o) o.remove(); const st = D.createElement('style'); st.id = 'fgCss'; st.textContent = CSS; D.head.appendChild(st); }
KIT.register('forging', S); XX.forgeUi = Object.assign(S, { gearHTML: { pname, chips, body, cmp, wornOf, specOf, GD, GL, sure, bpx }, get mode() { return mode; }, bag });

// ---- 雲夢宗煉器坊：大爐前可以直接開爐，鐵無鋒也多一句話。丹房在丹峰（99-zdan.js），兩邊各開各的 ----
if (XX.onReady) XX.onReady(() => {
  const F = XX.playerFx, open = () => { setTimeout(() => CR.open('forging'), 60); }; if (F && F.addInteractable) F.addInteractable({ id: 'sect_forge', x: 46.3, y: null, z: -14.6, r: 2.2, prio: .9, label: '開爐煉器', onInteract: open });
  const t = XX.people && XX.people.of && XX.people.of('鐵無鋒'); if (t && !t.uiForge) { t.uiForge = 1; const m = t.more; t.more = function (add) { add('借大爐煉器', () => { open(); return null; }, { note: '成器 +5%' }); if (m) m.apply(this, arguments); }; }
}, 'forgeUi.place');
