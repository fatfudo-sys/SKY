// 99-rw-mate-1-rules.js — 道侶同住（一）：規矩。誰能搬進來、現在是不是在家、外面那一位什麼時候不在。
//   · 結為道侶（99-daolv.js：親密度 100、三段心事、大典；舊存檔已合舊條件的照舊）之後，住處到黃階洞府，就能在道侶的對話裡「邀來同住」；同時只有一位，照道侶系統。
//   · 隨時可以請他（她）回去住一陣，再邀就回來；和離、換成幼年主角、換了道侶，同住自己結束。只是搬走，情誼與加成照道侶系統，這裡不動。
//   · 一個人不會在兩處：主角在家時外面的時間是停住的，人就在家；剛在外面照過面的，過一會兒才從院門走進來。主角在外面時，入夜（酉時後到清晨）外面那一位已經回家，平常站的地方是空的，走近時說一聲。
//     任務、心事、同行、切磋、劇情正要找這個人時，他（她）留在外面，家裡就沒有人。
//   · 存檔：洞府存檔的 mod.mate { who, on, d 搬來那天, meal 那天一起吃過, gift, help, told }。
//   XX.home.mate：id()、name()、she()、living()、canInvite()、invite()、sendOff()、needed()、away(名字) 外面那一位此刻不在、data()。說明：docs/modules/home-mate.md
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, DL = XX && XX.daolv; if (!IN || !H || !DL || !XX.romance) return;
const P = S.player, hyp = Math.hypot, tryq = (f, d) => { try { return f(); } catch (e) { return d; } }, say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } }, G = () => XX.saga;
if (Array.isArray(XX.EVENTS)) for (const e of ['mateMove', 'mateMeal']) if (!XX.EVENTS.includes(e)) XX.EVENTS.push(e);
const MT = H.mate = {}, C = id => DL.cands.find(c => c.id === id), TOWN = { lian: 'lian', awu: 'awu' }, NPC = { lin: ['lin', 'linSect'], su: ['su', 'suQinghe'], bai: ['bai'], fang: ['fang'], lian: ['lian'], awu: ['awu'], bond: ['bond'] };
const data = MT.data = () => { const d = H.data('mate'); if (!Array.isArray(d.told)) d.told = []; for (const k of ['meal', 'gift']) if (d[k] == null) d[k] = -1; return d; };
const tierOk = () => H.tier().no >= 1, day = MT.day = () => XX.day && XX.day.n | 0;
/** 現在的道侶（沒有同住也算）；幼年主角永遠是 null */
MT.id = () => { const p = tryq(() => DL.partner(), null); return p && XX.romance.ok(p) ? p : null; };
MT.name = id => { id = id || MT.id(); return !id ? '' : id === 'bond' ? XX.bond.name() : C(id).name; };
MT.she = id => { id = id || MT.id(); return id === 'bond' ? !!XX.bond.female() : !/^(fang|awu)$/.test(id); };
MT.fine = () => { const id = MT.id(); return id === 'bond' && MT.she() ? 'bondf' : id; };
MT.living = () => { const id = MT.id(); if (!id || !tierOk()) return null; const d = data(); return d.on && d.who === id ? id : null; };
MT.canInvite = () => { if (!MT.id()) return { ok: false, why: '還沒有道侶' }; if (!tierOk()) return { ok: false, why: '木屋太小了，搬進洞府再說' }; return { ok: true }; };
MT.invite = function () { const q = MT.canInvite(), d = data(), id = MT.id(); if (!q.ok) return q; const first = d.who !== id || !d.d; d.who = id; d.on = 1; if (first) { d.d = day() || 1; d.told = []; d.meal = d.gift = -1; } H.save(true); XX.emit('mateMove', id, true); return { ok: true, first }; };
MT.sendOff = function () { const d = data(); if (!d.on) return false; d.on = 0; H.save(true); XX.emit('mateMove', d.who, false); return true; };
// 和離、換人：不留舊的
const tidy = () => { const d = H.state().mod.mate; if (d && d.on && d.who !== tryq(() => DL.partner(), null) && XX.romance.heroOk()) { d.on = 0; H.save(); XX.emit('mateMove', d.who, false); } };

// ---- 有人正要找他（她）：留在外面 -------------------------------------------------------------------------------------------------------------------------------------
let nT = -9, nV = false, nI = '';
MT.needed = function () {
  const id = MT.id(), t = XX.time || 0; if (!id) return false; if (nI === id && t - nT < 2 && t >= nT) return nV; nT = t; nI = id; const n = MT.name(id), R = new Set(), add = q => { if (q) R.add(String(q).split('@')[0]); }, g = G();
  if (g) { tryq(() => { for (const a of g.actives()) { const s = g.step(a), q = g.quests[a]; if (s) { add(s.npc); for (const f of [].concat(s.foes || [])) add(f && f.name); } if (q && q.mate) for (const m of q.mate) add(m); } }); tryq(() => { for (const m of g.mates) add(m.name); for (const k in g.comp) add(k); }); }
  tryq(() => { const q = XX.townLife.quest(), i = q && q.target && q.target.id; if (i && NPC[id].includes(i)) R.add(n); }); if (id === 'bond') tryq(() => { if (XX.bond.state.q ? XX.bond.state.q.act : XX.bond.state.act) R.add(n); });
  return nV = R.has(n) || !!tryq(() => XX.lovers.taken(n), null);
};
// ---- 外面平常站著的那一位：入夜就回家了 ----------------------------------------------------------------------------------------------------------------------------------
const late = () => S.tod >= 19 || S.tod < 6.5; let outT = -999, hint = -999;
MT.away = name => { const id = MT.living(); if (!id || name !== MT.name(id) || IN.active || MT.needed()) return false; return late() || (XX.time || 0) - outT < 120; };
if (XX.lovers) XX.lovers.home = n => tryq(() => MT.away(n), false);      // 88、97、98 站人之前會問
XX.on('interiorLeave', () => { outT = XX.time || 0; });      // 剛送你出門：不會立刻站在宗門裡
const POST = id => { if (TOWN[id]) { const r = tryq(() => XX.town.npc(TOWN[id]), null); return r && { x: r.x, z: r.z }; } if (id === 'bond') return tryq(() => XX.bond.pos(), null); const f = tryq(() => G().folk[MT.name(id)](), null); return f && { x: f.x, z: f.z }; };
let hidT = 0, hid = null;
XX.reg('tick', function mateOutside(dt) {
  if ((hidT -= dt) > 0 || !H.state || XX.state !== 'play') return; hidT = .5; tidy(); const id = MT.living(), aw = id && MT.away(MT.name(id));
  const r = id && TOWN[id] ? tryq(() => XX.town.npc(TOWN[id]), null) : null; if (hid && (hid !== r || !aw)) { hid.hidden = false; hid = null; } if (r && aw && !r.hidden && !r.stay) { r.hidden = true; hid = r; }
  if (!aw || !late() || (XX.time || 0) - hint < 600) return; const q = POST(id); if (q && hyp(q.x - P.x, q.z - P.z) < 9) { hint = XX.time || 0; say(MT.name(id) + '這個時辰已經回家了，燈還替你留著'); }
}, 'mateOutside');

// ---- 道侶對話裡多的一項 -----------------------------------------------------------------------------------------------------------------------------------------------
const T = s => s.split('{T}').join(MT.she() ? '她' : '他');
const YES = {
  lin: '「……好。」林岫想了想，「劍架，我自己帶。」\n過了一會兒又說：「早課我會輕一點，不吵你。」', su: '「那我把小圓也帶去，牠不佔地方！」蘇清荷說完自己先笑了，「小圓是藥爐。我是說，牠……它很乖的。」', bai: '「小百也算一口人，先說好。」白芷的扇子遮住半張臉，「牠睡牠的竹簍，我睡我的，你別進錯門。」', fang: '方遠撓了撓頭：「我東西不多，一把劍、一床被子。……灶房能不能讓我用？我蒸饅頭，十個裡只有兩個會焦。」',
  lian: '「真的？」阿蓮把圍裙解了又繫上，「那我得帶上那把舊壺。水要用你那邊的井水，我試過，泡茶特別甜。」', awu: '「行啊！」阿武一拍腿，「鏢旗往門口一插，看哪個不長眼的敢來。」他頓了頓，聲音低下來，「……走了這麼多年鏢，頭一回有地方要回。」', bond: '「我早就收拾好了。」{T}從背後拿出一個小包袱，「從你搬進去那天就收拾好了。你怎麼現在才問？」'
};
const BACK = { lin: '「我還在比武台旁。你回來，我就回來。」', su: '「丹房那邊正好缺人手。你按時吃飯，我會問的。」', bai: '「嫌我煩了？」她合上扇子笑了，「騙你的。想我了就來說一聲。」', fang: '「那我先回外門住幾日。灶上的饅頭記得吃。」', lian: '「茶館也要人照看。壺我留在這裡，你先替我養著。」', awu: '「正好有趟短鏢。放心，走不遠。」', bond: '「好吧，就幾天。」{T}走了兩步又回頭，「幾天而已喔。」' };
MT.menu = function (c, dlg, menu) {      // 99-daolv.js 的 menu 會來問：給道侶本人的對話加一項
  if (!c || MT.id() !== c.id) return []; const L = MT.living();
  if (L) return [{ label: '請' + (MT.she() ? '她' : '他') + '先回去住一陣', act: () => { MT.sendOff(); return dlg(c, T(BACK[c.id] || BACK.bond) + '\n\n〔' + MT.name() + '先回去住了，隨時可以再邀〕', [{ label: '路上小心', pri: true, act: () => null }]); } }];
  const q = MT.canInvite(); return [{ label: '邀來同住', pri: q.ok, disabled: !q.ok, reason: q.why, act: () => { const r = MT.invite(); if (!r.ok) return menu(c); const back = !r.first && data().d; return dlg(c, back ? (MT.she() ? '她' : '他') + '沒有多說什麼，只是笑了，回頭就去拿包袱。' : T(YES[c.id] || YES.bond), [{ label: IN.active ? '一起回家' : '家裡見', pri: true, act: () => null }]); } }];
};
MT.txt = T;
XX.on('mateMove', (id, on) => { if (on) say(MT.name(id) + '搬進' + H.tier().name + '，往後家裡有人等門了'); });
})();
