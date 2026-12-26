// 93-a-alchemy-ui.js — 煉丹：獨立的全螢幕畫面（L 鍵）。左丹方、中丹爐與爐台、右材料庫／丹藥／廢丹。零件在 93-0-craft-kit.js，規則在 XX.craft（docs/modules/craftui.md）
const XX = window.XX, KIT = XX && XX.craftKit, CR = XX && XX.craft; if (!KIT || !CR) return;
const TL = XX.townLife, SR = XX.stars, CD = XX.craftData, ITEMS = TL.items, { pic, raw, stars, esc, num, btn, GN, GC, small } = KIT;
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } }, dan = () => XX.dan;
let sel = 'alc_01', gf = 0; const bag = { cat: 'all' }, pills = { cat: 'all' };
const MATS = new Set(); for (const r of CD.RECIPES) if (r.type === 'alchemy') for (const m of r.mats) MATS.add(m[0]);
const isMat = id => MATS.has(id) || !!CD.FIRE_FUEL[id] || SR.able(id) || id === 'dan_page' || id === 'it_27';
const V0 = { town: '回春堂', peak: '丹峰', guild: '丹師公會', zong: '丹宗' };

function left(S) {
  const L = CR.list('alchemy').filter(r => !gf || CR.gradeOf(r) === gf), lv = CR.stats('alchemy').lv;
  return L.map(r => { const v = CR.preview(r.id, { auto: S.ch.auto }), g = v.grade, q = CR.recState(r.id), miss = v.mats.filter(m => !m.ok).length, up = q.next && q.next.ok;
    const t = v.ok ? ['可煉', 'y'] : v.place ? ['換地方', ''] : miss ? ['缺 ' + miss + ' 味', ''] : [/靈火/.test(v.reason) ? '靈火不足' : '靈石不足', ''];
    return btn('rx', r.id, '<span class="p">' + raw(r.out, 40) + '</span><span class="t"><b>' + esc(r.name) + '</b><span><em>' + GN[g] + '</em>' + stars(q.s, 3) + (r.reqLv > lv ? '越階（' + r.reqLv + ' 級）' : '') + '</span></span><span class="k ' + t[1] + '">' + t[0] + (up ? '<br><span style="color:#ffcf5a">可升星</span>' : '') + '</span>', { c: 'ck-rx' + (r.id === sel ? ' on' : '') + (v.ok ? '' : ' z'), x: ' style="--c:' + GC[g] + '"' }); }).join('');
}
const leftHead = () => btn('gf', 0, '全部', { c: 'ck-c' + (gf ? '' : ' on') }) + [1, 2, 3, 4, 5].map(g => btn('gf', g, GN[g][0], { c: 'ck-c' + (gf === g ? ' on' : ''), l: GN[g] })).join('');

function dock(S, v) {
  if (!v) return ''; const r = v.rec, q = CR.recState(r.id), G = XX.player.stones | 0, th = stars(q.s, 3);
  return '<div class="ck-dt"><h3>' + esc(r.name) + '</h3><span class="ck-pt" style="font-size:13px;color:#7a5a34;white-space:nowrap">' + GN[v.grade] + '</span><span class="de">' + esc(r.desc) + '</span>' + btn('star', r.id, th + (q.next ? ' 升星' : ''), { c: 'ck-b' + (q.next && q.next.ok ? ' dt' : ''), l: '丹方 ' + q.s + ' 星' }) + '</div>' +
    '<div class="ck-row ck-mk">' + KIT.slots(v) + KIT.chance(v) + '</div>' +
    '<div class="ck-row" style="margin-top:8px;gap:8px;flex-wrap:wrap">' + btn('auto', S.ch.auto === 'high' ? 'low' : 'high', '<i class="ck-w">選料：</i>' + (Object.keys(S.ch.use).length ? '自選' : S.ch.auto === 'high' ? '先用好的' : '先用尋常的'), { c: 'ck-b' }) + KIT.assist(S.ch.assist) + btn('fast', '', '略過演出', { c: 'ck-b' + (S.fast ? ' on' : '') }) + '<span class="ck-cs' + (G < v.stones.total ? ' no' : '') + '" style="margin-left:auto"><i class="ck-w">每爐 </i><b>' + v.stones.total + '</b> 靈石' + (v.stones.fee ? '<i class="ck-w">（含爐火錢 ' + v.stones.fee + '）</i>' : '') + '</span></div>' +
    '<div class="ck-row" style="margin-top:9px;gap:12px">' + (v.ok ? KIT.amount(S.n, Math.max(1, v.max)) : '<div class="ck-why">' + esc(v.reason) + '</div>') + (v.ok ? btn('go', '', S.n > 1 ? '連開 ' + S.n + ' 爐' : '開爐', { c: 'ck-go' }) : v.place ? btn('dan', 'map', '去哪裡煉', { c: 'ck-go', x: ' style="letter-spacing:.1em"' }) : btn('go', '', '開爐', { c: 'ck-go', d: 1 })) + '</div>';
}
const need = S => { const o = {}; if (S.pv) for (const m of S.pv.mats) o[m.id] = m.need; return o; };
const CATS = [['all', '全部'], ['need', '本方'], ['herb', '草'], ['ore', '礦'], ['beast', '獸'], ['spirit', '靈物']];
const foot = (id, k, S) => { const m = S.pv && S.pv.mats.find(x => x.id === id), star = String(XX.vr.star(k)); return (m && m.starable ? (TL.mix(id)[star] | 0) >= m.need ? btn('use', id + '~' + star, String(S.ch.use[id]) === star ? '已放入這一味' : '這一爐用它', { c: 'ck-b rd', d: String(S.ch.use[id]) === star }) : btn('slot', id, '配這一味', { c: 'ck-b' }) : '') + (CD.FIRE_FUEL[id] ? btn('dlg', 'fire', '拿去養火', { c: 'ck-b' }) : ''); };
const mats = S => KIT.store(S, bag, { allow: isMat, need: need(S), cats: CATS, stars: 1, foot, empty: '櫃裡沒有合用的材料。<br>採集、種田、打妖物、逛藥鋪都有。' });
const use = (id, k) => { const it = ITEMS[id]; return it.kind === 'brk' ? '<small class="ck-nt">衝關時在角色面板服用</small>' : TL.has(id) ? btn('eat', id + '~' + k, '服用一顆', { c: 'ck-b rd' }) : ''; };
const mine = S => { const h = CR.useMode() === 'high'; return KIT.store(S, pills, { allow: SR.isPill, foot: use, cats: [], head: btn('mode', h ? 'low' : 'high', '快捷鍵先吃：' + (h ? '好的' : '尋常的'), { c: 'ck-c' }), empty: '還沒有丹藥，先開一爐。' }); };
function place() {
  const d = dan(); if (!d) return ''; const v = d.venue(), P = CR.place('alchemy'), g = v && P && P.bonus({ id: 'alc_01' }).place;
  const own = P && P.line ? P.line() : '';      // 碧竹丹宗：租了哪一間丹房（99-rsite-2-rent.js）
  return '<span class="ck-pt">' + (own ? esc(own) : v ? v.full + '：可煉至' + GN[v.max] + (g ? '，成丹 +' + g + '%' : '') : '隨身小爐：只煉得動凡品') + '</span>' + btn('dan', 'map', '丹道總覽', { c: 'ck-lk' });
}
const S = KIT.screen({
  id: 'xxAlch', type: 'alchemy', kind: 'pill', name: '煉丹', leftName: '丹方', place, left, leftHead, dock,
  panes: [['mat', '材料庫', mats], ['pill', '丹藥', mine], ['waste', '廢丹', () => KIT.wasteHTML('alchemy'), () => CR.waste('alchemy').length]],
  sel: () => sel, stage: () => { const r = CR.rec(sel); return { grade: CR.gradeOf(r), play: { color: CR.gradeOf(r) < 2 ? '#e2b06a' : GC[CR.gradeOf(r)] } }; },
  belly: (S, v) => { const px = small() ? 58 : 84; return v ? btn('belly', '', raw(v.rec.out, px), { l: '丹方：' + v.rec.name }) : ''; },
  goto(id, S) { if (id && CR.rec(id) && CR.rec(id).type === 'alchemy') { sel = id; gf = 0; } if (!CR.rec(sel)) sel = CR.list('alchemy')[0].id; S.ch.use = {}; S.ch.els = []; },
  act(a, v, b, S) {
    if (a === 'rx') { if (sel !== v) { sel = v; S.ch.use = {}; S.n = 1; const K = XX.craftStage; if (K && K.isOpen()) K.set({ grade: CR.gradeOf(v) }); } if (small()) S.drawer(''); return true; }
    if (a === 'gf') { gf = +v; const L = CR.list('alchemy').filter(r => !gf || CR.gradeOf(r) === gf); if (L.length && !L.some(r => r.id === sel)) { sel = L[0].id; S.ch.use = {}; } return true; }
    if (a === 'belly') { if (small()) S.drawer('l'); else S.dlg('star', sel); return true; } if (a === 'star') { S.dlg('star', v); return true; }
    if (a === 'dan') { if (dan()) dan().open(null, v); return true; } if (a === 'mode') { CR.setUseMode(v); return true; }
    if (a === 'eat') { const [id, k] = v.split('~'), p = XX.paused; XX.paused = false; const r = TL.useItem(id, k); XX.paused = p; if (typeof r === 'string' && r) toast(r); return true; }
    return false;
  },
  key_(c, S) { if (c === 'KeyQ' || c === 'KeyE') { gf = (gf + (c === 'KeyE' ? 1 : 5)) % 6; const L = CR.list('alchemy').filter(r => !gf || CR.gradeOf(r) === gf); if (L.length && !L.some(r => r.id === sel)) { sel = L[0].id; S.ch.use = {}; } return true; } return false; }
});
KIT.register('alchemy', S); XX.alchemyUi = S;
