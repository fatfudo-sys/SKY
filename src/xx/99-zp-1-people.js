// 99-zp-1-people.js — 有名有姓的人：宗門弟子、鎮民、青州百姓的日常互動
//   每個人有自己的外貌（46 figKit 依名字生成）、台詞與本事；名冊在 99-zp-2-cast.js，相關故事在 99-zp-3-tales.js。
//   本事（svc）：chat 閒聊・gift 送禮・shop 買・buy 收購・swap 以物易物・heal 療傷・buff 款待・teach 指點・duel 比試（可下注）・dan 比煉丹・
//     forge 比煉器・game 小賭（猜拳 rps／投壺 pot／燈謎 riddle）・er 小差事（送信、找材料、除妖、尋物、代煉）・pal 邀約同行
//   交情記在 saga.bond（與同門情誼共用），每日次數與冷卻記在 yunmeng.save.v1 → people。
//   API XX.people { add, list, of(name), open(name), titleOf, townTalk, journal, click, state }
const XX = window.XX; if (!XX || !XX.game || !XX.saga || !XX.townLife) return;
const G = XX.saga, TL = XX.townLife, C = XX.combat, PL = XX.player, ES = XX.enemySys, P = S.player, RL = XX.route && XX.route.life, QM = XX.qingming;
const rnd = Math.random, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, pick = a => a[(rnd() * a.length) | 0];
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
const iname = i => (TL.items[i] ? TL.items[i].name : i), has = i => TL.has(i) | 0;
const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0; return h; };
for (const ev of ['peopleTalk', 'peopleErrand', 'peopleContest', 'peopleGift']) if (XX.EVENTS.indexOf(ev) < 0) XX.EVENTS.push(ev);

// =====================================================================================================
// 1. 名冊與存檔
// =====================================================================================================
const ALL = [], BY = {}, TOWN = {};
let SV = XX.save.get('people', null); if (!SV || typeof SV !== 'object') SV = {};
for (const k of ['met', 'cd', 'd', 'w', 'once']) if (!SV[k] || typeof SV[k] !== 'object') SV[k] = {};
const save = () => { try { XX.save.set('people', SV); } catch (e) { /* storage */ } };
const today = () => { const d = new Date(), k = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); if (!(SV.day >= k && SV.day <= k + 1)) { SV.day = k; SV.d = {}; save(); } return SV.d; };
const used = k => today()[k] | 0, use = (k, n) => { today()[k] = used(k) + (n || 1); save(); };
const cdLeft = k => { const d = (SV.cd[k] || 0) - Date.now(); return d > 0 && d < 36e5 ? d : 0; }, cool = (k, min) => { SV.cd[k] = Date.now() + min * 6e4; save(); };
const mins = ms => Math.ceil(ms / 6e4);
// p(name, title, look, at, lines, svc): at = [x, z, yaw] 仙山座標 ｜ 'crowd:disciple0' 既有的群眾 ｜ 'town:washer' 鎮民 ｜ '@地點id' 青州
function add(name, title, look, at, lines, o) {
  if (BY[name]) { XX.logErr('people.add', new Error('duplicate ' + name)); return BY[name]; }
  const n = Object.assign({ name, title, look, at, lines, id: 'p' + hash(name).toString(36) }, o);
  n.town = typeof at === 'string' && at.indexOf('town:') === 0 ? at.slice(5) : null; n.crowd = typeof at === 'string' && at.indexOf('crowd:') === 0 ? at.slice(6) : null;
  n.city = typeof at === 'string' && at[0] === '@' ? at.slice(1) : null; n.cash = !!n.town; n.area = n.town ? 'town' : n.city ? 'city' : 'sect';
  ALL.push(n); BY[name] = n; if (n.town) TOWN[n.town] = n;
  if (n.town && !look) { const r = ((XX.world.town && XX.world.town.npcs) || []).find(r => r.id === n.town); n.look = look = r ? r.look : 'man,grey'; }
  if (!G.folk[name]) G.folk[name] = () => posOf(n);
  if (!G.dsl.look[name]) G.dsl.look[name] = [title, look || 'man,grey', (n.duel && n.duel[1]) || 'jw'];
  return n;
}
const shown = r => { try { const s = XX.town.folkPose ? XX.town.folkPose(r) : null; return !s || s.vis !== false; } catch (e) { return true; } };
function posOf(n) {
  if (n.town) { const r = XX.town && XX.town.npc && XX.town.npc(n.town); return r ? { x: r.x, y: r.y, z: r.z, up: true, hid: !!r.hidden || !shown(r), rec: r } : null; }
  if (n.crowd) { const b = XX.route && XX.route.build, f = b && b.fig && b.crowd && b.fig.get(b.crowd[n.crowd]); return f ? { x: f.x, y: f.y, z: f.z, up: true } : null; }
  if (n.where) { const id = n.where(); if (!id) return null; if (n.wid !== id) { n.wid = n.city = id; n.pos = null; } }         // 去處隨劇情變：where() → 地點 id，空值 = 還沒出場
  if (n.pos) return n.pos;
  if (n.city) { const p = G.place(n.city), a = hash(n.name) % 7 * .9; const q = n.off ? { x: p.x + n.off[0], z: p.z + n.off[1] } : { x: p.x + Math.cos(a) * 2.6, z: p.z + Math.sin(a) * 2.6 }; q.y = XX.groundY(q.x, q.z, p.y + 3); if (Math.abs(q.y - p.y) > 1.6 || !n.off && (G.blockers || []).some(f => f(q.x, q.z))) { q.x = p.x; q.z = p.z; q.y = p.y; } if (p.up) q.up = true; return (n.pos = q); }
  return (n.pos = { x: n.at[0], z: n.at[1], y: XX.groundY(n.at[0], n.at[1], 400), up: true });
}
const bond = n => G.bond(n.name), BT = v => v >= 75 ? '莫逆之交' : v >= 45 ? '知交' : v >= 20 ? '熟識' : v > 0 ? '點頭之交' : '初識';
const money = n => (n.cash ? { u: '文', have: () => TL.coins(), add: v => TL.addCoins(v, 'people') } : { u: '靈石', have: () => PL.stones | 0, add: v => C.addStones(v) });
const off = n => 1 - Math.min(.2, bond(n) * .0025);                 // 交情越深越便宜（最多八折）
const exp = k => { const g = G.apply({ exp: k }); return g; };
const PRO = () => (XX.craft && XX.craft.state()) || {}, craftLv = t => ((PRO()[t] || {}).lv | 0) || 1;

// =====================================================================================================
// 2. 對話
// =====================================================================================================
const D = (n, text, choices, why, coins) => ({ id: 'ppl', seal: n.name[0], name: n.name, title: n.title, text, choices, why, coins: n.cash || coins ? TL.coins() : undefined });
const bye = { label: '告辭', leave: true, act: () => null }, back = n => ({ label: '說別的', act: () => menu(n) });
const say = (n, t, more) => D(n, t, (more || []).concat([back(n), bye]));
function line(n) { const L_ = n.lines, i = (SV.met[n.name] | 0) % L_.length; SV.met[n.name] = (SV.met[n.name] | 0) + 1; save(); return typeof L_[i] === 'function' ? L_[i]() : L_[i]; }
function menu(n, first) {
  const ch = [], v = bond(n), M = money(n), sect = n.area !== 'town', o = first || ('「還有什麼事？」');
  const add_ = (label, act, x) => ch.push(Object.assign({ label, act }, x));
  if (n.er) add_('有什麼要幫忙的嗎？', () => errand(n), { note: errOn(n) ? '進行中' : cdLeft('er' + n.id) ? mins(cdLeft('er' + n.id)) + ' 分後' : '小差事', pri: !errOn(n) && !cdLeft('er' + n.id) });
  if (n.duel) add_('切磋比試', () => duelDlg(n), { note: XX.spar.DIFF[XX.spar.diffOf(n.duel[0])][0] + (n.duel[2] ? '・可下注' : ''), disabled: n.area !== 'city' && !(G.joined() || G.live()), reason: '尚未入門' });
  if (n.dan) add_('比煉丹', () => contest(n, 'dan'), { note: '煉丹 ' + n.dan + ' 級' });
  if (n.forge) add_('比煉器', () => contest(n, 'forge'), { note: '煉器 ' + n.forge + ' 級' });
  if (n.shop || n.buy) add_('做買賣', () => shop(n), { note: n.cash || !payCoin(n) ? M.u : n.shop || n.buy.some(b => offer(n, b[0], b[1]).u !== '文') ? '靈石、銅錢' : '銅錢' });
  if (n.swap) add_('以物易物', () => swap(n));
  if (n.heal != null) add_('請幫我療傷', () => heal(n), { note: n.heal ? Math.round(n.heal * off(n)) + ' ' + M.u : '免費', disabled: PL.hp >= PL.hpMax && PL.mp >= PL.mpMax, reason: '氣血內力皆足' });
  if (n.buff) add_(n.buff[2], () => treat(n), { note: n.buff[1] ? n.buff[1] + ' ' + M.u : '免費' });
  if (n.teach) add_('請指點一二', () => teach(n), { disabled: used('t' + n.id) > 0, reason: '今日已請教過' });
  if (n.game) add_({ rps: '猜拳', pot: '投壺', riddle: '猜謎' }[n.game], () => game(n), { note: '小賭' });
  if (n.pal) add_('邀你同行打怪', () => pal(n), { disabled: v < 10, reason: '交情還淺（需 10）' });
  if (n.more) { try { n.more(add_, n); } catch (e) { XX.logErr('people.more', e); } }   // 個人專屬的選項（99-zp-4-realms.js）
  add_('送點東西', () => gift(n), { note: BT(v) + ' ' + v });
  add_('閒聊', () => { chat(n); return menu(n, line(n)); });
  ch.push(bye); return D(n, o, ch);
}
function chat(n) { if (used('c' + n.id) < 2) { use('c' + n.id); G.addBond(n.name, 1); } }
function open(name) { const n = BY[name]; if (!n) return false; XX.emit('peopleTalk', name); chat(n); try { return XX.ui.talk(menu(n, line(n))); } catch (e) { XX.logErr('people.talk', e); return false; } }

// ---- 買賣與交換
const offer = (n, id, pr) => XX.prices.offer(id, pr, 2 - off(n), n.cash), payCoin = n => (n.buy || []).some(b => offer(n, b[0], b[1]).u === '文');      // 收價照 98-prices.js 的總規則
function shop(n) {
  const M = money(n), k = off(n), ch = [];
  for (const [id, pr] of n.shop || []) { const c = Math.max(1, Math.round(pr * k)); ch.push({ label: '買' + iname(id), note: c + ' ' + M.u + '・有 ' + has(id), disabled: M.have() < c, reason: M.u + '不足', act: () => { if (M.have() < c) return shop(n); M.add(-c); TL.give(id, 1); toast('買下' + iname(id)); return shop(n); } }); }
  for (const [id, pr, max] of n.buy || []) { const left = (max || 10) - used('b' + n.id + id), { p: c, u } = offer(n, id, pr), q = Math.min(left, has(id)); ch.push({ label: '賣' + iname(id) + (q > 1 ? ' ×' + q : ''), note: '每個 ' + c + ' ' + u + '・今日還收 ' + Math.max(0, left), disabled: q < 1, reason: left < 1 ? '今日收夠了' : '你沒有', act: () => { if (!TL.take(id, q)) return shop(n); (u === '文' ? TL.addCoins(c * q, 'people') : C.addStones(c * q)); use('b' + n.id + id, q); G.addBond(n.name, 1); toast('賣出' + iname(id) + ' ×' + q + '，得 ' + c * q + ' ' + u); return shop(n); } }); }
  const mix = !n.cash && payCoin(n); return D(n, (n.shopSay || '「看看要什麼。熟人有熟人的價。」') + (mix ? '\n\n「山下有賣的東西，我照山下的價收，付銅錢。」' : ''), ch.concat([back(n), bye]), '身上 ' + M.have() + ' ' + M.u + (mix ? '、' + TL.coins() + ' 文' : ''), mix);
}
function swap(n) {
  const ch = n.swap.map((s, i) => { const k = 's' + n.id + i, lim = s[4] || 2, left = lim - used(k), ok = has(s[0]) >= s[1]; return { label: iname(s[0]) + ' ×' + s[1] + ' 換 ' + iname(s[2]) + (s[3] > 1 ? ' ×' + s[3] : ''), note: '有 ' + has(s[0]) + '・今日 ' + left + ' 次', disabled: !ok || left < 1, reason: left < 1 ? '今日換完了' : '東西不夠', act: () => { if (!TL.take(s[0], s[1])) return swap(n); TL.give(s[2], s[3]); use(k); G.addBond(n.name, 1); toast('換得' + iname(s[2]) + ' ×' + s[3]); return swap(n); } }; });
  return D(n, n.swapSay || '「錢我不缺，缺的是這幾樣。你有，我們就換。」', ch.concat([back(n), bye]));
}
// ---- 療傷、款待、指點、送禮、同行
function heal(n) {
  const M = money(n), c = Math.round((n.heal || 0) * off(n)); if (M.have() < c) return say(n, '「' + M.u + '不夠……先坐下，喘口氣也好。」');
  if (c) M.add(-c); PL.hp = PL.hpMax; PL.mp = PL.mpMax; try { C.dispel && C.dispel(PL); } catch (e) { /* statuses */ }
  try { XX.fx.pillar({ x: P.x, y: P.y, z: P.z, r: 1.1, taper: .6, h: 5, style: 0, element: 'wood', dur: 1.2, a: .8 }); } catch (e) { /* fx */ }
  toast('氣血、內力全復'); return say(n, n.healSay || '「好了。下次受傷，早點來。」');
}
function treat(n) { const M = money(n), c = n.buff[1] | 0; if (M.have() < c) return say(n, '「先欠著？那可不行，我記性不好。」'); if (c) M.add(-c); TL.addBuff(n.buff[0]); const b = TL.buffs[n.buff[0]]; toast(b.name + '：' + b.desc); return say(n, n.buff[3] || '「慢用。」'); }
function teach(n) { use('t' + n.id); const g = exp(2 + bond(n) / 25); G.addBond(n.name, 2); return say(n, pick(n.teach) + (g.length ? '\n\n' + g.join('、') : '')); }
function gift(n) {
  const like = n.like || [], v = bond(n), left = 2 - used('g' + n.id), ch = [];
  const give = (id, k, good) => { if (!TL.take(id, k)) return gift(n); use('g' + n.id); const a = good ? 9 : 3; G.addBond(n.name, a); XX.emit('peopleGift', n.name, id); return D(n, (good ? n.thanks || '「你怎麼知道我正缺這個？」' : '「有心了。」') + '\n\n交情 +' + a, reply(n).concat([back(n), bye])); };
  for (const id of like) if (has(id)) ch.push({ label: '送上' + iname(id), note: '投其所好', pri: true, disabled: left < 1, reason: '今日送過了', act: () => give(id, 1, true) });
  for (const id of ['qingcha', 'herb', 'honeysuckle', 'hareMeat', 'crop_peach', 'pill_12', 'tr_18']) if (has(id) && like.indexOf(id) < 0 && ch.length < 5) ch.push({ label: '送上' + iname(id), disabled: left < 1, reason: '今日送過了', act: () => give(id, 1, false) });
  return D(n, '交情：' + BT(v) + '（' + v + '/100）\n喜歡：' + (v >= 5 ? like.map(iname).join('、') : '再熟一點就知道了') + '\n交情 30、60、90 時會有回禮；買賣最多打八折。', reply(n).concat(ch, [back(n), bye]));
}
const BACK = [[30, { sect: { mt_sand: 3, pill_12: 2 }, town: { pill_11: 2, ration: 3 }, city: { mt_sand: 3, pill_13: 2 } }], [60, { sect: { mt_spirit: 1, tr_18: 2 }, town: { tr_01: 2, pill_12: 2 }, city: { mt_spirit: 1, tr_19: 1 } }], [90, { sect: { it_27: 2, pill_47: 1, mt_spirit: 2 }, town: { tr_02: 1, it_25: 2 }, city: { yh_drill: 1, mt_spirit: 2 } }]];
function reply(n) {
  const v = bond(n), out = [];
  BACK.forEach(([need, set], i) => { const k = n.id + need; if (v >= need && !SV.once[k]) out.push({ label: '對方有東西要給你', pri: true, act: () => { if (SV.once[k]) return menu(n); SV.once[k] = 1; save(); const it = (n.gifts && n.gifts[i]) || set[n.area]; for (const id in it) TL.give(id, it[id]); return say(n, ['「老是你惦記我，這點東西收著。」', '「我們之間不說謝字。拿去。」', '「我攢了很久，一直想著，該給誰。」'][i] + '\n\n獲得：' + Object.keys(it).map(id => iname(id) + ' ×' + it[id]).join('、')); } }); });
  return out.slice(0, 1);
}
function pal(n) {
  const c = Object.keys(G.comp).length;
  if (G.comp[n.name]) return say(n, '「不是正走著嗎？」');
  return D(n, '「去哪裡打？算我一個。」\n\n同行十分鐘，會自己上前助戰；交情越深，出手越重。', [{ label: '走吧', pri: true, disabled: c >= 2, reason: '同行的人夠多了', act: () => { G.companion(n.name, 10); G.addBond(n.name, 2); toast(n.name + '與你同行（10 分鐘）'); return null; } }, back(n), bye]);
}

// ---- 下注（比試、比煉丹、比煉器共用）：每人一天賭一次（98-today.js 的 bet），贏得的一共最多 PRIZE 靈石。
//      賭東西的，東西照最低買價折成靈石算在裡面，剩下的才給靈石；買不到的東西當 10 靈石。
const PRIZE = 150, STAKE = PRIZE / 2;
const stakes = L => [...new Set((L || []).filter(b => typeof b === 'number').map(b => Math.min(b, STAKE)))];
const itemRest = id => { const l = XX.prices && XX.prices.low(id); return PRIZE - (l ? Math.ceil(l.v / 20) : 10); };
const betWhy = n => (XX.today ? XX.today.why('bet', n.name) : ''), betUse = n => !XX.today || XX.today.use('bet', n.name);
/** 下注的選項。go(押多少, 東西, 贏得多少)；hot：還不能比的理由 */
function betRows(n, list, item, hot, go) {
  const M = money(n), no = betWhy(n), lock = st => ({ disabled: !!hot || !!no || M.have() < st, reason: no ? '今日已賭過，午夜重計' : hot || M.u + '不足' });
  const out = stakes(list).map(b => Object.assign({ label: '賭 ' + b + ' ' + M.u, note: '勝得 ' + b * 2, act: () => go(b, null, b * 2) }, lock(b))), r = item ? itemRest(item) : -1;
  if (r >= 0) out.push(Object.assign({ label: '賭' + iname(item), note: '押 ' + STAKE + '・勝得' + iname(item) + (r ? '、' + r + ' ' + M.u : ''), act: () => go(STAKE, item, r) }, lock(STAKE)));
  return out;
}
// ---- 比試：可以下注，負則沒收
function duelDef(n) {
  if (!n.dd) { const d = n.duel, K = (RL && RL.kits) || {}; n.dd = { id: n.id, name: n.name, title: n.title, rel: d[0], kit: d[1], look: figLook(n), ch: d[3] || '請指教。', yl: d[4] || '承讓，是我輸了。', win: d[5] || '再練練吧。', block: d[0] >= 1.2, moves: (K[d[1]] || []).filter(a => !a.ph) }; }
  return n.dd;
}
function figLook(n) { return n.look || 'man,young,sect'; }
function duelDlg(n) {
  const d = duelDef(n), M = money(n), bets = n.duel[2] || [], ch = [];
  const go = (st, item, prize) => { setTimeout(() => {
    const at = n.city ? Object.assign({ r: 20 }, posOf(n)) : null;
    if (!st || M.have() >= st && !betWhy(n)) { const ok = XX.spar.bout(d, { at, banner: st ? '賭鬥・' + st + ' ' + M.u : '同門比試', win: () => { const o = []; if (prize) { M.add(prize); o.push('彩頭 ' + prize + ' ' + M.u); } if (item) { TL.give(item, 1); o.push('彩頭：' + iname(item)); } SV.w[n.id] = (SV.w[n.id] | 0) + 1; save(); G.addBond(n.name, 3); return o; }, lose: () => { if (st) setTimeout(() => toast('彩頭 ' + st + ' ' + M.u + ' 歸了' + n.name), 2200); G.addBond(n.name, 1); } }); if (ok && st) { M.add(-st); betUse(n); } }
  }, 60); return null; };
  ch.push({ label: '點到為止', pri: true, note: '不下注', disabled: XX.spar.busy(), act: () => go(0) });
  ch.push(...betRows(n, bets, bets.find(b => typeof b === 'string'), XX.spar.cooling(d) ? '十分鐘內已比過' : '', go));
  return D(n, '「' + d.ch + '」\n\n' + XX.spar.info(d) + (bets.length ? '\n下注：先交彩頭，勝者全拿；中途認輸，彩頭歸對方。每人一天只賭一次。' : ''), ch.concat([back(n), bye]));
}

// ---- 比煉丹、比煉器：看爐象（錘象）下火候，三回合定高下
const FURN = {
  dan: { t: '煉丹', k: 'alchemy', it: 'it_27', acts: ['武火猛催', '文火慢養', '撤火降溫', '以靈氣穩爐', '收火凝丹'], s: [
    ['爐壁泛青，藥汁還是一汪死水，半點香氣也無。', 0, 3], ['藥香濃得發膩，爐蓋被熱氣頂得輕輕跳動。', 1, 3], ['藥渣翻起焦邊，煙色由白轉黃。', 2, 1], ['爐火忽左忽右，一邊滾沸，一邊冰涼。', 3, 1], ['丹霞繞爐三匝，爐中傳來珠玉相碰之聲。', 4, 1],
    ['寒性的藥材沉在爐底，化不開。', 0, 3], ['君藥剛化，臣藥未融，最怕這時候急。', 1, 3], ['爐底隱隱發紅，再燒下去就要裂了。', 2, 3], ['兩味藥在爐裡相衝，爐身嗡嗡作響。', 3, 2], ['藥液收成一線，圓轉如珠，香氣忽然全斂了。', 4, 1]] },
  forge: { t: '煉器', k: 'forging', it: 'it_25', acts: ['回爐加溫', '快錘重打', '輕錘校直', '立刻離火', '淬火定形'], s: [
    ['鐵胚暗紅，錘下只有悶響，不見火星。', 0, 1], ['通體橙黃，火星四濺，正是最軟的時候。', 1, 2], ['劍脊微微偏了一分。', 2, 1], ['刃口發白，邊緣像要滴下來。', 3, 2], ['紋路已成，餘溫尚在，再打便要傷了筋骨。', 4, 2],
    ['夾層沒有熔在一起，敲著有空聲。', 0, 1], ['雜質浮上表面，結成一層黑皮。', 1, 0], ['刃線歪歪扭扭，像條小蛇。', 2, 1], ['鐵裡的炭都快燒盡了。', 3, 4], ['鐵色由橙轉櫻桃紅，均勻得像一匹綢。', 4, 2]] }
};
function contest(n, kind) {
  const F = FURN[kind], lv = n[kind], my = craftLv(F.k), M = money(n), k = 'k' + n.id + kind, hot = cdLeft(k);
  const go = (st, item, prize) => { if (st) { if (M.have() < st || !betUse(n)) return contest(n, kind); M.add(-st); } cool(k, 10); const ord = F.s.map((_, i) => i).sort(() => rnd() - .5).slice(0, 3); return round(n, kind, { st, item, prize, ord, i: 0, me: 0, log: '' }); };
  return D(n, (n[kind + 'Say'] || '「三回合，看火候。誰的好，大家聞得出來。」') + '\n\n對手：' + F.t + ' ' + lv + ' 級　你：' + F.t + ' ' + my + ' 級\n看清爐裡的景象，選對手法。等級高的人底子厚，但火候可以補。下注時對手會拿出真本事，只比火候，等級高也佔不到便宜；每人一天只賭一次。' + (hot ? '\n（' + mins(hot) + ' 分鐘後可再比）' : ''),
    [{ label: '純切磋', pri: true, disabled: !!hot, reason: '爐子還燙著', act: () => go(0) }].concat(betRows(n, n.bet || [40, 75], n.ante, hot ? '爐子還燙著' : '', go), [back(n), bye]));
}
function round(n, kind, R) {
  const F = FURN[kind];
  if (R.i >= 3) return verdict(n, kind, R);
  const s = F.s[R.ord[R.i]], opts = F.acts.map((_, i) => i).sort(() => rnd() - .5).filter((a, i, A) => a === s[1] || a === s[2] || A.filter(x => x !== s[1] && x !== s[2]).indexOf(a) < 2);
  return D(n, (R.log ? R.log + '\n\n' : '') + '第 ' + (R.i + 1) + '/3 回合\n' + s[0], opts.map(a => ({ label: F.acts[a], act: () => { const g = a === s[1] ? 22 : a === s[2] ? 12 : 3; R.me += g; R.i++; R.log = g === 22 ? '✓ 恰到好處。' : g === 12 ? '△ 勉強穩住了。' : '✗ 爐中一聲悶響，出了岔子。該「' + F.acts[s[1]] + '」。'; try { XX.fx.burst(P.x, P.y + 1.1, P.z, 1.4, g > 3 ? 'fire' : 'poison_yin', .8); } catch (e) { /* fx */ } return round(n, kind, R); } })));
}
const QN = s => s >= 80 ? '極品' : s >= 66 ? '上品' : s >= 50 ? '中品' : '下品';
function verdict(n, kind, R) {
  const F = FURN[kind], lv = n[kind], M = money(n), me = Math.round(R.me + 12 + clamp((craftLv(F.k) - lv) * 1.5, -12, R.st ? 0 : 20) + rnd() * 4), he = Math.round(R.st ? 64 + rnd() * 24 : 44 + lv * .9 + rnd() * 16), win = me >= he, o = [];
  try { const x = XX.craft.addXp(F.k, win ? 18 + lv * 2 : 8 + lv); o.push(F.t + '熟練度 +' + ((x && x.gain) || 0)); } catch (e) { /* craft */ }
  if (win) { if (R.prize) { M.add(R.prize); o.push(R.prize + ' ' + M.u); } if (R.item) { TL.give(R.item, 1); o.push(iname(R.item)); } if (!used('kw' + n.id)) { use('kw' + n.id); TL.give(F.it, 1); o.push(iname(F.it)); } if (!SV.w[n.id + kind]) { const pg = kind === 'dan' ? 'dan_page' : 'qi_page'; TL.give(pg, 2); o.push(iname(pg) + ' ×2（心得抄本）'); } SV.w[n.id + kind] = (SV.w[n.id + kind] | 0) + 1; save(); }
  G.addBond(n.name, win ? 3 : 2); XX.emit('peopleContest', n.name, kind, win);
  return D(n, R.log + '\n\n你：' + QN(me) + '（' + me + '）　' + n.name + '：' + QN(he) + '（' + he + '）\n' + (win ? (n.conYl || '「……這一爐，是你的好。我服。」') : (n.conWin || '「火候這東西，急不來。再來。」')) + '\n\n獲得：' + o.join('、') + (R.st && !win ? '\n失去彩頭 ' + R.st + ' ' + M.u : ''), [back(n), bye]);
}

// ---- 小賭：猜拳、投壺、燈謎
const RID = [['千條線，萬條線，掉進河裡看不見。', ['雨', '柳', '魚線'], 0], ['有面無口，有腳無手，聽人說話，陪人喝酒。', ['桌子', '啞巴', '酒壺'], 0], ['生在山裡，死在鍋裡，藏在瓶裡，活在杯裡。', ['茶葉', '菌子', '人參'], 0], ['一口吃掉牛尾巴。（打一字）', ['告', '午', '生'], 0], ['小小一間房，只有一扇窗，唱歌又演戲，天天換花樣。', ['走馬燈', '戲台', '鳥籠'], 0],
  ['看著像座山，走近不是山，刮風它會走，下雨它先到。', ['雲', '船', '樹'], 0], ['越洗越髒，不洗能喝。', ['水', '茶碗', '抹布'], 0], ['兩人土上坐。（打一字）', ['坐', '丘', '從'], 0], ['有頭無頸，有眼無眉，無腳能走，有翅難飛。', ['魚', '蛇', '蟬'], 0], ['獨木造高樓，沒瓦沒磚頭，人在水下走，水在人上流。', ['傘', '橋', '水車'], 0], ['身穿綠衣裳，肚裡水汪汪，生的兒子多，個個黑臉膛。', ['西瓜', '蓮蓬', '青蛙'], 0], ['日落香殘，洗去凡心一點。（打一字）', ['禿', '秋', '香'], 0]];
function game(n, note) {
  const M = money(n), b = n.cash ? 5 : 15, prize = n.cash ? 10 : 15, TD = XX.today, left = 5 - used('m' + n.id), pay = v => { M.add(v); };
  const end = (t, win) => { use('m' + n.id); if (win) G.addBond(n.name, 1); return game(n, t + (win > 0 ? '\n贏得 ' + b * win + ' ' + M.u : win < 0 ? '\n輸了 ' + b + ' ' + M.u : '')); };
  const lock = { disabled: left < 1 || M.have() < b, reason: left < 1 ? '今日玩夠了' : M.u + '不足' };
  let ch, t;
  if (n.game === 'rps') { t = '「剪刀、石頭、布！一把 ' + b + ' ' + M.u + '，不許賴皮。」'; ch = ['石頭', '剪刀', '布'].map((l, i) => Object.assign({ label: '出' + l, act: () => { const h = (rnd() * 3) | 0, r = (h - i + 3) % 3; if (r === 1) pay(b); else if (r === 2) pay(-b); return end('你出' + l + '，' + n.name + '出' + ['石頭', '剪刀', '布'][h] + '。', r === 1 ? 1 : r === 2 ? -1 : 0); } }, lock)); }
  else if (n.game === 'pot') { t = '「投壺。站近穩，站遠贏得多。一支箭 ' + b + ' ' + M.u + '。」'; ch = [['三步外', .72, 1], ['七步外', .42, 2], ['背身投', .2, 5]].map(([l, p, w]) => Object.assign({ label: l, note: '中者得 ' + b * w, act: () => { const ok = rnd() < p + Math.min(.1, bond(n) * .001); pay(ok ? b * w : -b); return end(ok ? '「咚」一聲，正中壺心！' : '箭擦著壺口，落在地上。', ok ? w : -1); } }, lock)); }
  else { const q = RID[(rnd() * RID.length) | 0], o = [0, 1, 2].sort(() => rnd() - .5); const paid = TD && TD.left('riddle', n.name) < 1; t = (paid ? '「彩金今天給過你了，再猜就是玩。猜錯了，陪我再坐一會兒。」' : '「今天頭一回猜中，' + prize + ' ' + M.u + '；猜錯了，陪我再坐一會兒。」') + '\n\n謎面：' + q[0]; ch = o.map(i => ({ label: q[1][i], disabled: left < 1, reason: '今日猜夠了', act: () => { const ok = i === q[2]; const g = ok && (!TD || TD.use('riddle', n.name)); if (g) pay(prize); if (ok) G.addBond(n.name, 1); return end(ok ? '「對了！」' + (g ? '\n贏得 ' + prize + ' ' + M.u : '\n今日彩金已領，交情又深了一點') : '「不對，是『' + q[1][q[2]] + '』。」', 0); } })); }
  return D(n, (note ? note + '\n\n' : '') + t, ch.concat([back(n), bye]), '今日還可玩 ' + Math.max(0, left) + ' 次・身上 ' + M.have() + ' ' + M.u);
}

// =====================================================================================================
// 3. 小差事：隨機生成的支線，借用任務引擎的步驟；規格存在 saga.on[id].sp，讀檔時重建
// =====================================================================================================
const MATS = { town: [['herb', 4], ['bamboo', 5], ['wood', 6], ['honeysuckle', 3], ['mint', 3], ['harePelt', 2], ['hareMeat', 3], ['oldIron', 2]], sect: [['herb', 6], ['honeysuckle', 5], ['wolfFang', 3], ['boarHide', 3], ['spiderSilk', 3], ['foxPelt', 2], ['mt_sand', 3], ['toadVenom', 2]], city: [['tr_18', 1], ['boarHide', 4], ['spiderSilk', 4], ['wolfFang', 5], ['mt_sand', 4], ['herb', 8]] };
const SPOT = { town: ['townbridge', 'townpier', 'towngate', 'eastslope', 'townfarm', 'forestlip'], sect: ['spiritpool', 'lake_yu', 'maple', 'backhill', 'swordfield', 'ring', 'library', 'summit', 'gate', 'tingtao'], city: ['qiaoxia', 'willow', 'dock', 'lake_pav', 'farm3', 'northwell', 'pagoda', 'shrub', 'field1'] };
const LOST = [['一枚銅鑰匙', '草叢裡一點銅光。鑰匙上繫著紅繩，繩結打得很仔細。'], ['一只繡鞋', '繡鞋掛在矮枝上，鞋面的鴛鴦少了一隻眼睛。'], ['半本帳冊', '紙頁被露水打濕了，還好字跡還在。'], ['一支竹笛', '竹笛卡在石縫裡，輕輕一吹，還有聲音。'], ['一隻走失的鴿子', '鴿子縮在角落，腳環上刻著主人的名字。它很乖，自己走進了你手心。'], ['一塊舊玉', '玉不值錢，磨得很光滑，想來是有人日日握著。']];
const NEWS = [['「信我收下了。你等等，我寫句回話。」', '「你告訴他，我很好，讓他別老寫信，人來就行。」'], ['「哎，總算來了！我還以為他把我忘了。」', '「沒忘。只是懶。」'], ['「……就這麼一句？」對方把信翻過來看了看背面，又笑了，「就這麼一句，也值得跑一趟？」', '「值得。」'], ['「拆開看看……欠我的錢還是不提。算了，問他晚上來不來吃飯。」', '「我一定帶到。」']];
const KTXT = { town: '鎮外的妖物近來膽子大了', sect: '巡山的人手不夠', city: '城外不太平' };
const TXT = {
  letter: n => ['「能替我跑個腿嗎？有封信，不好叫別人送。」'], mat: n => ['「手邊的東西用完了，一時走不開。你若順路，替我帶些回來？」'], kill: n => ['「' + KTXT[n.area] + '，再不清一清，大家都不敢出門。」'],
  find: n => ['「我丟了樣東西。不值錢，就是……捨不得。」'], brew: n => ['「你會煉丹？那太好了。我託丹房三回，三回都說排不上。」'], smith: n => ['「聽說你會打鐵。幫我開一爐，成不成都算你的人情。」'], parcel: n => ['「這包東西怕摔，也怕淋雨，最怕的是讓人拆開看。你替我送去？」']
};
function errQuest(n, sp) {                       // spec → quest
  const { T, L, K, I, C: CR } = G.dsl, id = 'er_' + n.id, me = n.name, S_ = []; let name = '';
  const O = sp.to && BY[sp.to] ? sp.to : null, day = O && dayOnly(BY[O]) ? '（白天在街上）' : '';
  if (sp.k === 'letter' && O) { const w = NEWS[sp.i % NEWS.length]; name = '送信給' + O; S_.push(T(O, '把信交給' + BY[O].title + '・' + O + day, [w[0]], w[1]), T(me, '回去告訴' + me, ['「送到了？他怎麼說？」\n你一五一十說了。對方聽完，好一會兒沒說話，嘴角卻壓不下去。'], '不必謝')); }
  else if (sp.k === 'parcel' && O) { name = '一包東西'; S_.push(T(O, '把包裹送到' + O + '手上' + day, ['「他真的做了？」' + O + '把包裹打開一條縫，又飛快合上，耳朵有點紅，「……你沒看見吧？」'], '什麼也沒看見', [['「什麼也沒看見。」', '「好人。這個給你，別推。」', { bond: { [O]: 4 } }], ['「看見了一點點。」', '「那你替我保密！」一把糖塞進了你手裡。', { bond: { [O]: 2 } }]]), T(me, '回報' + me, ['「收下了？那就好，那就好。」對方搓著手，來回走了兩圈。'], '告辭')); }
  else if (sp.k === 'mat') { name = '帶些' + iname(sp.m); S_.push(I(me, { [sp.m]: sp.n }, '找來' + iname(sp.m) + ' ×' + sp.n + '，交給' + me, ['「' + iname(sp.m) + '，帶來了嗎？」'], '交給對方')); S_[0].cost = n.area === 'town' ? 8 : 20; }
  else if (sp.k === 'kill') { name = '除妖'; S_.push(Object.assign(K('*', sp.n, '擊敗任意妖物 ' + sp.n + ' 隻'), {}), T(me, '回報' + me, ['「外頭安靜多了。夜裡總算能睡個好覺。」'], '收下酬謝')); }
  else if (sp.k === 'find') { const w = LOST[sp.i % LOST.length]; name = '失物'; S_.push(L('到' + G.places[sp.at].n0 + '一帶找' + w[0], [[sp.at, w[0], w[1]]]), T(me, '物歸原主', ['「就是它！」對方把東西捧在手裡，看了又看，「我娘／我師父留給我的，就剩這一樣了。你說它不值錢吧，我找了三天。」'.replace('我娘／我師父', sp.i % 2 ? '我娘' : '我師父')], '收好它')); }
  else if (sp.k === 'brew') { name = '代煉一爐'; S_.push(CR(1, '開爐煉丹 1 次（成敗皆算）'), T(me, '告訴' + me, ['「成不成？……不管，你肯開爐，我就承你的情。」'], '下次再來')); }
  else { name = '代打一件'; S_.push(CR(1, '開爐煉器 1 次（成敗皆算）', { cr: 'forge' }), T(me, '告訴' + me, ['「聽見錘聲了。好聽。」'], '下次再來')); }
  const t = n.area === 'town', rw = Object.assign(t ? { coin: 14 + (sp.k === 'kill' ? 10 : 0) + (sp.k === 'mat' ? 12 : 0) } : { st: 30 + (sp.k === 'kill' ? 20 : 0) + (sp.k === 'brew' || sp.k === 'smith' ? 25 : 0) }, { exp: 5, bond: { [me]: 6 } }, sp.k === 'brew' ? { dan: 20 } : sp.k === 'smith' ? { forge: 20 } : null);
  const q = { id, name: me + '・' + name, line: '小差事', need: null, early: t ? 't' : 1, giver: me, offer: TXT[sp.k](n), steps: S_, rw, side: true, gen: true };
  G.quests[id] = q; return q;
}
for (const k in G.places) { const p = G.places[k]; if (!Array.isArray(p)) p.n0 = p.n; else p.n0 = p[0]; }
function errSpec(n) {
  let ks = Array.isArray(n.er) ? n.er : ['letter', 'mat', 'kill', 'find', 'parcel']; if (G.mortal()) { ks = ks.filter(x => x !== 'kill'); if (!ks.length) ks = ['find', 'letter']; }
  const k = pick(ks), a = n.area, ppl = ALL.filter(x => x !== n && x.area === a && !x.night && !(x.town && x.rare));
  const m = n.erMat && rnd() < .7 ? pick(n.erMat) : pick(MATS[a]);
  return { k: (k === 'letter' || k === 'parcel') && !ppl.length ? 'find' : k, to: ppl.length ? pick(ppl).name : '', m: m[0], n: k === 'kill' ? 4 + ((rnd() * 4) | 0) : m[1], at: pick(SPOT[a]), i: (rnd() * 60) | 0 };
}
const errOn = n => !!G.state.on['er_' + n.id];
let OFFER = {};
function errand(n) {
  const id = 'er_' + n.id; if (errOn(n)) return say(n, '「託你的事，慢慢來，不急。」\n\n' + G.line(id));
  const l = cdLeft('er' + n.id); if (l) return say(n, '「眼下沒什麼事。過一會兒再來看看？」（約 ' + mins(l) + ' 分鐘）');
  const sp = OFFER[n.id] || (OFFER[n.id] = errSpec(n)), q = errQuest(n, sp);
  const rwd = []; if (q.rw.st) rwd.push('靈石 ×' + q.rw.st); if (q.rw.coin) rwd.push(q.rw.coin + ' 文'); rwd.push('修為', '交情 +6');
  return D(n, q.offer[0] + '\n\n' + q.steps[0].t, [{ label: '我去辦', pri: true, act: () => { const z = G.state; if (!z.on[id]) { z.on[id] = Object.assign(G.fresh(q), { sp }); G.setTrack(id); G.save(); toast('接下差事：' + q.name); } delete OFFER[n.id]; return null; } }, { label: '換一件', act: () => { delete OFFER[n.id]; cool('er' + n.id, 1); return menu(n, '「那算了，我再想想。」'); } }, back(n), bye], '酬謝：' + rwd.join('、'));
}
XX.on('sagaDone', id => { if (!/^er_/.test(id)) return; const n = ALL.find(x => 'er_' + x.id === id); delete G.state.done[id]; if (n) { cool('er' + n.id, 6); SV.e = (SV.e | 0) + 1; save(); XX.emit('peopleErrand', n.name); } G.save(); });
function revive() { const on = G.state.on; for (const id in on) if (/^er_/.test(id) && !G.quests[id]) { const n = ALL.find(x => 'er_' + x.id === id); if (n && on[id].sp) errQuest(n, on[id].sp); else delete on[id]; } }

// =====================================================================================================
// 4. 出場：人物、互動、頭頂名字
// =====================================================================================================
const NEAR = 100, SHOW = []; let ready = false;
function init() {
  const F = XX.playerFx; if (ready || !F || !F.addInteractable) return; ready = true;
  for (const n of ALL) { if (n.town) continue; n.o = { id: 'ppl_' + n.id, x: 0, y: null, z: 0, r: 2.6, prio: 1.15, off: true, label: '交談・' + n.name, onInteract: () => open(n.name) }; F.addInteractable(n.o); }
  G.tagSrc.push(() => { SHOW.length = 0; for (const n of ALL) { const p = n.vis; if (p) SHOW.push({ p, nm: n.name }); } return SHOW; });
}
function sync() {
  revive();
  const asked = {}; for (const id of G.actives()) { const s = G.step(id); if (s && (s.k === 'talk' || s.k === 'hand')) asked[s.npc] = 1; }
  for (const n of ALL) {
    const p = posOf(n), d = p ? hyp(p.x - P.x, p.z - P.z) : 1e9;
    if (G.comp[n.name] && asked[n.name] && d < 40) { G.companion(n.name, 0); toast(n.name + '走回原處等你。'); }       // 任務要找的人正陪著走：帶他回到老地方，他就站回去
    const away = G.mates.some(m => m.name === n.name) || (n.dd && RL && RL.duel && RL.duel() && XX.spar.busy() && (XX.enemies || []).some(e => e.rival && e.name === n.name)), busy = away || NODE(n);
    n.vis = p && d < (n.town ? 15 : 26) && !busy && !p.hid ? n.town && XX.town.npc(n.town).rx || p : null; if (p && !n.town) p.hid = !!busy;      // 受驚跑開時名牌跟著人（99-zq-react）
    if (n.town) continue;
    n.o.off = !p || busy || d > 40; if (p) { n.o.x = p.x; n.o.z = p.z; }
    if (n.crowd) continue;
    if (n.fig && p && hyp(n.fig.x - p.x, n.fig.z - p.z) > 2) { n.fig.dead = n.fig.hide = true; const i = ES.figures.indexOf(n.fig); if (i >= 0) ES.figures.splice(i, 1); n.fig = null; }   // 搬了家
    const on = p && !busy && d < NEAR && Math.abs(p.y - P.y) < 120;
    if (on && !n.fig) { n.yaw0 = Array.isArray(n.at) && n.at[2] != null ? n.at[2] : n.yaw != null ? n.yaw : hash(n.name) % 6; n.fig = ES.figure({ T: { model: 'human', hover: 0, far: 110 }, x: p.x, y: p.y, z: p.z, yaw: n.yaw0, r: .42, h: 1.75, look: n.look, glow: 0, pose: n.pose || 'idle', sc: n.sc || 1 }); n.fig.name = n.name; n.fig.title = n.title; ES.figures.push(n.fig); }
    else if (!on && n.fig) { n.fig.dead = n.fig.hide = true; const i = ES.figures.indexOf(n.fig); if (i >= 0) ES.figures.splice(i, 1); n.fig = null; }
    else if (n.fig) { const face = d < 5 && n.pose !== 'sit'; n.fig.yaw = face ? Math.atan2(P.x - p.x, P.z - p.z) : n.yaw0; }
  }
}
// 劇情把這個人請到別處時（名字@地點、護送、追逐、對決），原位不留人
const NODE = n => G.nodes.some(k => k.npc === n.name && !k.mate) || !!(G.fight && G.fight.fig && G.fight.fig.name === n.name) || !!(G.run && G.run.fig && G.run.fig.name === n.name);
let tk = 0;
XX.reg('tick', function peopleTick(dt) { if (XX.state !== 'play' || (tk -= dt) > 0) return; tk = .3; try { init(); if (ready) sync(); } catch (e) { XX.logErr('people.tick', e); tk = 3; } }, 'peopleTick');

// =====================================================================================================
// 5. 任務錄「人物」頁
// =====================================================================================================
const dayOnly = n => { const r = n.town && XX.town && XX.town.npc && XX.town.npc(n.town), d = r && ((XX.world.town && XX.world.town.npcs) || []).find(x => x.id === n.town); return !!(d && d.day); };
function where(n) { if (n.where) posOf(n); return n.town ? '煙雨鎮' + (n.night ? '（夜裡）' : dayOnly(n) ? '（白天）' : '') : n.city ? (G.place(n.city).up ? '雲夢宗・' : '青州・') + G.place(n.city).n : n.zone || '雲夢宗'; }
function svcText(n) { const o = []; if (n.er) o.push('小差事'); if (n.duel) o.push('比試・' + XX.spar.DIFF[XX.spar.diffOf(n.duel[0])][0] + (n.duel[2] ? '（賭鬥）' : '')); if (n.dan) o.push('比煉丹'); if (n.forge) o.push('比煉器'); if (n.shop || n.buy) o.push('買賣'); if (n.swap) o.push('換物'); if (n.heal != null) o.push('療傷'); if (n.buff) o.push('款待'); if (n.teach) o.push('指點'); if (n.game) o.push('小賭'); if (n.pal) o.push('同行'); if (n.svc) o.push(n.svc); return o.join('・') || '閒聊'; }
function journal(sect, esc) {
  const SEEN = ALL.filter(n => !n.where || n.where());
  let h = '<p>已結識 ' + SEEN.filter(n => SV.met[n.name]).length + '/' + SEEN.length + ' 人・辦成小差事 ' + (SV.e | 0) + ' 件</p>';
  for (const [a, t] of [['sect', '雲夢宗'], ['town', '煙雨鎮'], ['city', '青州']]) {
    const L_ = SEEN.filter(n => n.area === a); h += '<h3>' + t + '（' + L_.filter(n => SV.met[n.name]).length + '/' + L_.length + '）</h3>';
    h += L_.map(n => { const m = SV.met[n.name], v = bond(n), c = G.comp[n.name]; const rl = m && XX.people.realmText ? XX.people.realmText(n.name) : ''; return sect({ name: (m ? n.name + '　' : '？？？　') + n.title + (rl ? '・' + rl : '') }, '<em>' + esc(where(n) + '・' + (m ? BT(v) + ' ' + v + '・' + svcText(n) : '尚未結識')) + '</em>', (c ? '<button data-a="ppl-bye" data-i="' + esc(n.name) + '">請回</button>' : '') + '<button data-a="ppl-go" data-i="' + esc(n.name) + '">指引</button>'); }).join('');
  }
  return h;
}
let GO = null;                                   // 指引：任務列暫時指向某人，走近即止
function click(a, i) { const n = BY[i]; if (!n) return false; if (a === 'ppl-bye') { G.companion(i, 0); return false; } if (a === 'ppl-go') { GO = n; toast('已標示' + n.name + '的去處。'); return true; } return false; }
const q0 = TL.quest, m0 = TL.markers, QO = { stage: '', title: '', text: '', target: null, progress: null, hidden: false, kind: 'job', chapter: 0, markerName: '' };
TL.quest = function () {
  try { if (GO) { const p = posOf(GO); if (!p || hyp(p.x - P.x, p.z - P.z) < 5) GO = null; else { const low = QM.inPlain(P.x, P.z), dst = QM.inPlain(p.x, p.z); QO.stage = QO.chapter = 'ppl_' + GO.id; QO.title = '尋人・' + GO.name; QO.text = '去' + where(GO) + '找' + GO.title + GO.name + (low !== dst ? (dst ? '（按 N 前往青州）' : '（按 N 返回雲夢仙山）') : ''); QO.target = low === dst ? { id: 'ppl_go', x: p.x, z: p.z, y: p.y, h: 2.8 } : null; QO.markerName = GO.name; return QO; } } } catch (e) { GO = null; }
  return q0.apply(this, arguments);
};
const MK = [];
TL.markers = function () { const b = m0.apply(this, arguments); if (!GO) return b; const q = TL.quest(); if (q !== QO || !QO.target) return b; MK.length = 0; MK.push({ kind: 'quest', x: QO.target.x, z: QO.target.z, name: GO.name }); for (const m of b) if (m.kind !== 'quest') MK.push(m); return MK; };

XX.people = {
  add, list: ALL, by: BY, of: n => BY[n] || null, open, posOf, menu, shop, duelDlg, errQuest, errSpec, duelDef, contest, round, journal, click,
  titleOf: n => (BY[n] ? BY[n].title : ''), townTalk: r => { const n = TOWN[r.id]; return n ? open(n.name) : false; },
  get state() { return SV; }, sync, init, bond: n => (BY[n] ? bond(BY[n]) : 0), go: n => click('ppl-go', n)
};
