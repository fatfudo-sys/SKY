// 99-rsite-2-rent.js — 碧竹丹宗租爐：走進哪一間丹房就用哪一口爐，房租按爐算，隨煉丹畫面的爐火錢一起收。
//   只包住丹道掛勾（XX.craft.setDan／setPlace('alchemy')）：gate 加房租與品階上限，bonus 用該房的地火，barHTML 寫明是哪一間。煉丹規則與介面不動。
//   API XX.rsite.rent { room() 目前租的開間或 null, price(品) 你的房租, take(i) 租第 i 間, leave() }
const XX = window.XX, R = XX && XX.rsite, D = R && R.dan, CR = XX && XX.craft; if (!D || !CR) return;
const { G, bays, CX, CY, CZ, at } = D, P = S.player, hyp = Math.hypot, GN = ['', '凡品', '黃品', '玄品', '地品', '天階'], NEAR = 7;
let room = null;
const badge = () => { try { const b = XX.dan && XX.dan.badge; return (typeof b === 'function' ? b() : b) | 0; } catch (e) { return 0; } };
const grade = rec => { try { return CR.gradeOf(rec.id) | 0 || 1; } catch (e) { return 1; } };
const price = g => { const b = badge(); return Math.max(1, Math.round(G[g].rent * (1 - .03 * b) * (g === 5 && b < 5 ? 2 : 1))); };            // 銘牌每品減 3%；沒有天階銘牌，天爐加倍
const pos = B => { const [x, z] = at(B.a, 31); return [CX + x, CZ + z]; }, near = B => { const [x, z] = pos(B); return hyp(P.x - x, P.z - z) < NEAR && Math.abs(P.y - CY) < 5; };
const cur = () => { if (room && !near(room)) room = null; return room; };
const inZong = () => { try { return !!XX.dan && XX.dan.here() === 'zong'; } catch (e) { return false; } };
// ---- 掛勾 ----
const line = () => { if (!inZong()) return ''; const B = cur(); return B ? '碧竹丹宗「' + G[B.g].n + '」字丹房：可煉至' + GN[B.g] + '，成丹 +' + G[B.g].fire + '%，房租每爐 ' + price(B.g) + ' 靈石' : '碧竹丹宗：還沒租丹房，隨身小爐只煉得動凡品'; };
const wrap = h => { if (!h || h.rsite) return h; return Object.assign({}, h, { rsite: true, line,      // line()：新版煉丹畫面頂上那一行，有字就用它
  gate(rec) { const q = h.gate(rec); if (!inZong()) return q; const g = grade(rec), B = cur(); if (!B) return g <= 1 ? q : { ok: false, fee: 0, reason: '先在圓樓租一間丹房（' + GN[g] + '丹要「' + G[g].n + '」字房以上）' }; if (g > B.g) return { ok: false, fee: 0, reason: '「' + G[B.g].n + '」字爐壓不住' + GN[g] + '丹，換一間' }; if (!q.ok) return q; return Object.assign({}, q, { fee: (q.fee || 0) + price(B.g) }); },
  bonus(rec) { const q = h.bonus(rec); if (!inZong()) return q; const B = cur(); return Object.assign({}, q, { place: B ? G[B.g].fire : 0 }); },
  barHTML() { const s = h.barHTML ? h.barHTML() : ''; if (!inZong()) return s; const B = cur(), t = B ? '丹房「' + G[B.g].n + '」字：可煉至' + GN[B.g] + '，成功率 +' + G[B.g].fire + '%，房租每爐 ' + price(B.g) + ' 靈石' : '還沒租丹房（隨身小爐，只能煉凡品）'; return s.replace(/爐火：<b[^>]*>[^<]*<\/b>/, '爐火：<b>' + t + '</b>'); } }); };
if (CR.setDan) { const f = CR.setDan; CR.setDan = h => f.call(CR, wrap(h)); }
if (CR.setPlace) { const f = CR.setPlace; CR.setPlace = (t, h) => f.call(CR, t, t === 'alchemy' ? wrap(h) : h); }
// ---- 租房 ----
const work = () => { setTimeout(() => { try { CR.open('alchemy'); } catch (e) { XX.logErr && XX.logErr('rent.open', e); } }, 60); return null; };
const list = () => [1, 2, 3, 4, 5].map(g => '「' + G[g].n + '」字房　每爐 ' + price(g) + ' 靈石　地火 +' + G[g].fire + '%　煉至' + GN[g]).join('\n') + (badge() ? '\n（銘牌 ' + GN[badge()] + '，房租減 ' + badge() * 3 + '%）' : '\n（考到丹師銘牌，每品減房租 3%）') + (badge() < 5 ? '\n天字房只認天階銘牌；沒有的，房租加倍。' : '');
const dirs = ['南', '東南', '東', '東北', '北', '西北', '西', '西南'], where = B => dirs[Math.round(B.a / (Math.PI / 4)) % 8];
D.rentChoices = () => [{ label: '看房租', pri: true, act: board }];
function board() { return XX.ui.talk({ id: 'dan_rent', seal: '租', name: '丹房房租', title: '碧竹丹宗', text: list() + '\n\n空房：' + [1, 2, 3, 4, 5].map(g => G[g].n + '（' + bays.filter(b => b.g === g && !b.busy).map(where).join('、') + '）').join('　') + '。走進房裡，在爐前租。', choices: [{ label: '知道了', leave: true, act: () => null }] }); }
function take(i) { const B = bays[i]; if (!B || !B.g || B.busy) return false; room = B; return true; }
function ask(B) {
  if (B.busy) return XX.ui.talk({ id: 'dan_busy', seal: G[B.g].n, name: '「' + G[B.g].n + '」字房', title: '有人', text: '爐裡正燒著別人的丹，不好打擾。\n門邊掛了「有人」牌的，換一間同字號的就是。', choices: [{ label: '退出去', leave: true, act: () => null }] });
  if (cur() === B) return work(); const g = B.g, st = XX.player.stones | 0, p = price(g);
  return XX.ui.talk({ id: 'dan_room', seal: G[g].n, name: '「' + G[g].n + '」字丹房', title: '空房', text: G[g].say + '\n\n每爐 ' + p + ' 靈石，開爐時才收。可煉至' + GN[g] + '，地火成功率 +' + G[g].fire + '%。' + (g === 5 && badge() < 5 ? '\n沒有天階銘牌，房租加倍。' : '') + (st < p ? '\n你身上只有 ' + st + ' 靈石，付不起這一間。' : ''), choices: [{ label: '租下，開爐', pri: true, note: st < p ? '靈石不足' : '每爐 ' + p + ' 靈石', disabled: st < p, reason: '靈石不足（' + st + '／' + p + '）', act: () => { take(B.i); return work(); } }, { label: '看看別間', act: board }, { label: '離開', leave: true, act: () => null }] });
}
XX.onReady(() => {
  const F = XX.playerFx; if (!F || !F.addInteractable) return; const b = D.board; F.addInteractable({ id: 'dan_rent_board', x: CX + b.x + Math.sin(b.yaw) * .9, y: null, z: CZ + b.z + Math.cos(b.yaw) * .9, r: 2.6, prio: .7, label: '看房租牌', onInteract: board });
  for (const B of bays) if (B.g) { const d = [0, 1.2, 1.5, 1.9, 2.3, 2.7][B.g], [x, z] = at(B.a, 31 - d); F.addInteractable({ id: 'dan_room_' + B.i, x: CX + x, y: null, z: CZ + z, r: 2.6, prio: 1, get label() { return B.busy ? '「' + G[B.g].n + '」字爐・有人' : cur() === B ? '開爐煉丹・「' + G[B.g].n + '」字爐' : '租「' + G[B.g].n + '」字爐・每爐 ' + price(B.g) + ' 靈石'; }, onInteract: () => ask(B) }); }
}, 'rsite:rent');
R.rent = { room: cur, price, take, leave: () => { room = null; }, board, ask };
