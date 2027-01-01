// 99-daolv.js — 道侶系統
//   候選人：青梅竹馬（98-bond，摘星樓告白後）、林岫、蘇清荷（88 宗門）、白芷、方遠（97 比試）、阿蓮、阿武（鎮上）。
//   親密度（0–120）在 53-ren.js，這裡只問它；閒聊、送禮照每日的規則算，40 / 60 / 80 各有一段「心事」情節。
//   結為道侶：親密度滿 100、三段心事皆已見、雙修大典 200 靈石；同時只能一位（可和離，回到 70）。舊存檔已合舊條件（情誼 80）的那一位照舊可結。
//   道侶加成：各人不同的常駐屬性（隨羈絆等級 1–10 提升；等級＝親密度 −100，最高算到 10）、雙修（10 分鐘一次：修為、回滿、羈絆 +1）、護道（瀕危時護盾＋回血，3 分鐘一次）。
//   入口在人緣冊（99-zr-ren-4-book.js）。存檔鍵 `daolv`；裡面的 aff 是舊帳，只留著不再寫。
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const TL = XX.townLife, C = XX.combat, PL = XX.player;
  if (!TL || !C) return;
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const banner = (a, b, k) => { try { XX.ui.banner(a, b, k); } catch (e) { /* hud */ } };
  const floatAt = (x, y, z, t, c, s) => { try { XX.ui.floatText(x, y, z, t, c || '#ffd6e6', s || 1); } catch (e) { /* hud */ } };
  const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null);
  const now = () => Date.now();
  const may = c => !!c && !!XX.romance && XX.romance.ok(c.id), kid = () => !XX.romance || !XX.romance.heroOk();      // 情緣總閘（53-romance.js）：主角或對象不合就全部停用，存檔不動
  const MIN = 60 * 1000;

  // ---------------------------------------------------------------------------------------------
  // candidates
  // ---------------------------------------------------------------------------------------------
  const CANDS = [
    { id: 'bond', match: d => d.id === 'bond', where: '隨主線而行', perk: { atk: 4, exp: 5 },
      yes: '{T}愣了好久，然後把你緊緊抱住：「從摘星樓那晚起，我就在等這一天。」' },
    { id: 'lin', name: '林岫', title: '雲夢執劍師姐', match: d => d.id === 'ch1' && d.name === '林岫', where: '雲夢宗・比武台旁', sect: true, perk: { crit: 3, critDmg: 10 },
      ev: ['「你出劍時，左肩總是先動。」\n她難得多說了一句，又別過臉：「……我看了很久。不是特意看你。」',
        '深夜的劍坪，她獨自練劍到天明。\n「玄霜峰主說，劍修不該有牽掛。」她收劍入鞘，看著你：「可我發現，有牽掛的劍，比較暖。」',
        '她把一截斷劍交到你手上——是她入門時的第一把劍。\n「劍斷了，人還在。若哪天我不在了，你替我記著它。」頓了頓，「……說笑的。我會一直在。」'],
      evT: ['劍下留情', '霜夜', '折劍之約'], yes: '「……好。」她握住你的手，指尖微涼，「往後我的劍，也是你的。」' },
    { id: 'su', name: '蘇清荷', title: '丹房師姐', match: d => d.id === 'ch1' && d.name === '蘇清荷', where: '雲夢宗・丹房前', sect: true, perk: { hpRegen: 15, heal: 10 },
      ev: ['「你身上的傷，我都記著呢。這是新配的金創藥，比宗門發的好。」\n她低頭搗藥，耳尖紅了。',
        '「煉丹最怕火候不穩。」她看著爐火，\n「人心也是。……可我在你面前，總是穩不住。」',
        '她捧出一枚雙色丹藥：「這叫同心丹，要兩個人心意相通才煉得成。\n我試了九十九次……第一百次，是想著你煉的。」'],
      evT: ['藥香', '丹爐前', '同心丹'], yes: '「我等這句話，等了好久。」她笑著笑著就哭了，「往後你的傷，都歸我治。」' },
    { id: 'bai', name: '白芷', title: '內門師姐', match: d => d.id === 'spar' && d.name === '白芷', where: '雲夢宗・比武台東', sect: true, perk: { statusChance: 8, dmg: 3 },
      ev: ['「別怕，這回是香粉，不是毒粉。」\n她湊近你聞了聞：「嗯……還是你身上的味道好聞。」',
        '「我配毒天下第一，配解藥卻總是失手。」她托著腮看你，\n「可要是你中了毒，我想，我一定配得出來。」',
        '「我白芷發過的毒誓，從沒破過。」她難得認真：\n「所以這次我發——這輩子，只對你一個人好。」'],
      evT: ['蝶粉', '解藥', '毒誓'], yes: '「早該如此了！」她撲過來抱住你，「說好了，反悔的話——我可是會下毒的。」' },
    { id: 'fang', name: '方遠', title: '外門師兄', match: d => d.id === 'spar' && d.name === '方遠', where: '雲夢宗・比武台東', sect: true, perk: { def: 8, dr: 3 },
      ev: ['「我每天比別人早起一個時辰練劍。」\n他撓撓頭：「今天……多等了你一刻。」',
        '他替你擋下一記妖爪，手臂鮮血直流，卻還笑著：\n「沒事，皮外傷。你沒事就好。」',
        '「我不是天才，也不會說好聽話。」\n他把一枚親手編的劍穗繫在你的兵器上：「但我方遠說過的話一定做到——往後，我護著你。」'],
      evT: ['早課', '擋爪', '劍穗'], yes: '他愣了好久，忽然鄭重地抱拳，一揖到底：「方遠此生，定不負你。」' },
    { id: 'lian', name: '阿蓮', title: '聽雨茶館・茶博士', match: d => d.id === 'lian', where: '煙雨鎮・聽雨茶館', perk: { mpRegen: 15, cdr: 3 },
      ev: ['「這是今年頭一批雨前茶，只留了一兩。」\n她把茶推到你面前：「……給你喝，不收錢。」',
        '下雨天，她追出茶館，把油紙傘塞進你手裡：\n「傘你帶著，記得還我——不還也行。我只是想你下次還會來。」',
        '「你上了山，就不常回來了吧？」她低頭擦著茶碗，\n「我會一直在這裡煮茶。你什麼時候回來，都有一壺熱的。」'],
      evT: ['雨前茶', '油紙傘', '一壺熱茶'], yes: '「那……往後茶館的茶，你都不用付錢了。」她紅著臉笑，「因為是自家人。」' },
    { id: 'awu', name: '阿武', title: '順水鏢局・鏢師', match: d => d.id === 'awu', where: '煙雨鎮・順水鏢局', perk: { physAtk: 5, move: 4 },
      ev: ['「走鏢的人，命是掛在刀口上的。」\n他把一面小鏢旗遞給你：「插在身上，路上的弟兄看了都會照應你。」',
        '夜宿荒野，他守著篝火一整夜。\n「你睡吧。」他說，「我在，什麼都過不來。」',
        '「我想過金盆洗手。」他望著你，\n「開間小鋪子，不再走鏢……要是你肯常來，那日子就不算悶。」'],
      evT: ['鏢旗', '篝火', '金盆'], yes: '「哈！」他一把將你抱起轉了一圈，「我這輩子最值的一趟鏢，就是你！」' }
  ];
  const CAND = id => CANDS.find(c => c.id === id);
  const PERK_N = { atk: '雙攻', exp: '修為獲取', crit: '暴擊率', critDmg: '暴擊傷害', hpRegen: '氣血回復', heal: '治療效果', statusChance: '異狀機率', dmg: '傷害', def: '防禦', dr: '減傷', mpRegen: '內力回復', cdr: '冷卻縮減', physAtk: '外功', move: '移速' };

  // ---------------------------------------------------------------------------------------------
  // save
  // ---------------------------------------------------------------------------------------------
  let DV = XX.save.get('daolv', null);
  if (!DV || typeof DV !== 'object') DV = {};
  DV.c = DV.c || {}; DV.partner = DV.partner || null; DV.bxp = DV.bxp | 0; DV.dual = DV.dual || 0; DV.guard = 0; DV.note = DV.note || {};
  const fresh = () => ({ c: {}, partner: null, bxp: 0, dual: 0, guard: 0, note: {} });
  const park = () => { const n = XX.romance ? XX.romance.park(DV, o => !!o.partner || o.bxp > 0 || Object.keys(o.c || {}).some(k => o.c[k] && (o.c[k].aff > 0 || o.c[k].ev > 0)), fresh) : DV; if (n !== DV) { DV = n; dsave(); } };
  const dsave = () => { try { XX.save.set('daolv', DV); } catch (e) { /* storage */ } };
  park(); XX.on('heroCommit', park);
  const mate = () => { const c = DV.partner && CAND(DV.partner); return may(c) ? c : null; };
  const rec = id => DV.c[id] || (DV.c[id] = { aff: 0, ev: 0, gift: 0, chat: 0 });

  const BD = () => XX.bond && XX.bond.state;
  const nameOf = c => c.id === 'bond' ? (XX.bond ? XX.bond.name() : '青梅竹馬') : c.name;
  const titleOf = c => c.id === 'bond' ? '青梅竹馬' : c.title;
  const REN = XX.ren, aff = c => REN.get(c.id);
  /** k：平日做的事（ren 的 KIND）；不給就是情節送的分 */
  function addAff(c, n, k) {
    if (!may(c)) return 0;
    const g = k ? REN.act(c.id, k, n) : REN.story(c.id, n); checkNote(c); return g;
  }
  const evSeen = c => c.id === 'bond' ? 3 : rec(c.id).ev | 0;
  const evDue = c => { const i = evSeen(c), r = REN.rec(c.id); return c.id !== 'bond' && i < 3 && !!r && ((r.od | 0) > i || r.a >= REN.GATES[i]); };      // od：舊存檔在舊門檻（20／40／60）就已經到的
  REN.hooks({ heart: (k, i) => { const c = CAND(REN.idOf(k)); return c && may(c) ? evSeen(c) > i : XX.renPeople ? XX.renPeople.heard(k, i) : true; } });
  const affName = c => REN.stage(aff(c));
  const hearts = c => { const n = Math.min(5, Math.floor(aff(c) / 20)); return '❤'.repeat(n) + '♡'.repeat(5 - n); };
  const joined = () => { try { return !!(TL.joined && TL.joined()); } catch (e) { return false; } };
  const unlocked = c => may(c) && (c.id === 'bond' ? !!(BD() && (BD().choice === 'yes' || BD().choice === 'wait')) : (!c.sect || joined()));
  const bondLv = () => { const c = mate(); return c ? Math.max(1, Math.min(10, aff(c) - 100)) : 1; };
  function checkNote(c) { if (may(c) && evDue(c) && DV.note[c.id] !== evSeen(c)) { DV.note[c.id] = evSeen(c); dsave(); toast('〔情緣〕' + nameOf(c) + '似乎有心事想對你說'); } }

  // ---------------------------------------------------------------------------------------------
  // perks (combat mod source) + 護道
  // ---------------------------------------------------------------------------------------------
  const MODS = {};
  function perkMods() {
    for (const k in MODS) delete MODS[k];
    const c = mate(); if (!c) return MODS;
    const k = 1 + .1 * (bondLv() - 1);
    for (const m in c.perk) MODS[m] = Math.round(c.perk[m] * k * 10) / 10;
    return MODS;
  }
  if (Array.isArray(C.modSources)) C.modSources.push(perkMods);
  const perkText = c => { const k = 1 + .1 * (bondLv() - 1), on = DV.partner === c.id; return Object.keys(c.perk).map(m => (PERK_N[m] || m) + ' +' + (Math.round(c.perk[m] * (on ? k : 1) * 10) / 10) + '%').join('、'); };
  const recalc = () => { try { C.recalc(); } catch (e) { /* */ } };
  XX.reg('tick', function daolvTick() {
    if (XX.state !== 'play') return;
    const c = mate(); if (!c || PL.dead || !(PL.hpMax > 0)) return;
    if (PL.hp > 0 && PL.hp < PL.hpMax * .25 && now() - (DV.guard || 0) > 3 * MIN) {
      DV.guard = now();
      try { C.addShield(PL.hpMax * .3); C.healPlayer(PL.hpMax * .2, true); } catch (e) { /* */ }
      const p = S.player; floatAt(p.x, p.y + 2.4, p.z, nameOf(c) + '・護道', '#ffc8dc', 1.1);
      toast(nameOf(c) + '千里傳功，為你護道！'); XX.emit('daolvGuard', c.id);
    }
  }, 'daolvTick');

  // ---------------------------------------------------------------------------------------------
  // dialogs
  // ---------------------------------------------------------------------------------------------
  const ch = (label, act, pri, o) => Object.assign({ label, act, pri: !!pri }, o || {});
  const iname = id => { const it = TL.items && TL.items[id]; return it ? it.name : id; };
  function dlg(c, text, choices) {
    return { id: 'daolv', seal: nameOf(c)[0], name: nameOf(c), title: titleOf(c) + '・' + affName(c) + ' ' + hearts(c) + (DV.partner === c.id ? '・道侶' : ''), text, choices: choices || [] };
  }
  const talk = d => { if (!d) return; if (kid()) { toast('年紀還小，先好好練功吧'); return; } try { XX.ui.talk(d); } catch (e) { XX.logErr('daolv.talk', e); } };
  const CHAT = {
    bond: ['「今天也在努力追上你。」', '「那把木劍，我又替你上了一回油。」'],
    lin: ['「……你來了。」她沒抬頭，嘴角卻彎了一下。', '「劍坪的雪化了。改天，一起去看劍峰的晚霞。」'],
    su: ['「又受傷了？過來，我看看。」', '「新採的靈草，聞聞——是不是很香？」'],
    bai: ['「猜猜我今天在你茶裡放了什麼？……騙你的啦。」', '「你再這樣盯著我看，我就要收錢了。」'],
    fang: ['「今天的早課，我多練了一套劍法。」', '「有什麼要幫忙的，儘管說！」'],
    lian: ['「坐，今天的茶剛沏好。」', '「雨又下了。你來的時候，總是在下雨。」'],
    awu: ['「下一趟鏢走江南，給你捎些桂花糖回來？」', '「別看我粗，我記性可好——你愛吃什麼我都記得。」']
  };
  const pick = a => a[(Math.random() * a.length) | 0];

  const NO = () => { toast('年紀還小，先好好練功吧'); return null; };
  function menu(c) {
    if (!may(c)) return NO();
    const cs = [], p = DV.partner === c.id;
    let text = (CHAT[c.id] ? pick(CHAT[c.id]) : '') + '\n\n親密度：' + aff(c) + '（' + affName(c) + '）' + (c.id !== 'bond' ? '　心事：' + evSeen(c) + '/3' : '') +
      '\n道侶加成：' + perkText(c) + (p ? '（羈絆 ' + bondLv() + ' 級）' : '');
    if (evDue(c)) cs.push(ch('〔心事〕' + c.evT[evSeen(c)], () => event(c), true));
    if (!p) {
      cs.push(ch('閒聊', () => { const g = REN.spare(c.id, 'chat') > 0 ? addAff(c, null, 'chat') : 0; return dlg(c, (CHAT[c.id] ? pick(CHAT[c.id]) : '……') + (g ? '\n\n' + REN.say(g) : ''), [ch('返回', () => menu(c), true)]); }, !evDue(c)));
      if (XX.renPeople) cs.push(...XX.renPeople.rows(c.id, () => menu(c)));
      const ok = canWed(c);
      cs.push(ch('結為道侶', () => wedDlg(c), false, { disabled: !ok.ok, reason: ok.why, note: ok.ok ? '200 靈石' : '' }));
    } else {
      const cd = Math.max(0, 10 * MIN - (now() - (DV.dual || 0)));
      cs.push(ch('雙修', () => dual(c), true, { disabled: cd > 0, reason: '真氣未復（' + Math.ceil(cd / 60000) + ' 分鐘後）' }));
      if (XX.renPeople) cs.push(...XX.renPeople.rows(c.id, () => menu(c)));
      try { if (XX.home && XX.home.mate && XX.home.mate.menu) cs.push(...XX.home.mate.menu(c, dlg, menu)); } catch (e) { XX.logErr('daolv.home', e); }      // 同住（99-rw-mate-1-rules.js）
      cs.push(ch('和離', () => dlg(c, '真的要與' + nameOf(c) + '解除道侶之約嗎？（親密度回到 70，加成消失）', [ch('……還是算了', () => menu(c), true), ch('解除道侶之約', () => { DV.partner = null; DV.bxp = 0; dsave(); REN.tie(c.id, null, Math.min(aff(c), 70)).dv = 1; REN.save(); recalc(); toast('已與' + nameOf(c) + '和離'); return null; })])));
    }
    cs.push(ch('告辭', () => null));
    return dlg(c, text, cs);
  }
  function event(c) {
    if (!may(c)) return NO();
    const i = evSeen(c), r = rec(c.id);
    r.ev = i + 1; dsave(); REN.pass(c.id); addAff(c, 4);
    const rw = i === 2 ? (c.sect ? ['mt_spirit', 1] : ['pill_12', 2]) : ['pill_13', 1];
    if (TL.items[rw[0]]) TL.give(rw[0], rw[1]);
    XX.emit('daolvEvent', c.id, i + 1);
    return dlg(c, c.ev[i] + '\n\n〔心事・' + c.evT[i] + '〕\n獲得 ' + iname(rw[0]) + (rw[1] > 1 ? ' ×' + rw[1] : ''), [ch('……', () => menu(c), true)]);
  }
  function canWed(c) {
    if (!may(c)) return { ok: false, why: '年紀還小' };
    if (DV.partner) return { ok: false, why: '已有道侶' };
    if (c.id === 'bond') { const b = BD(); if (!b || b.choice !== 'yes') return { ok: false, why: '尚未回應' + (XX.bond.female() ? '她' : '他') + '的心意' }; if (aff(c) < 100) return { ok: false, why: '親密度需滿 100（目前 ' + aff(c) + '）' }; }
    else { const r = REN.rec(c.id) || {}, need = r.q ? 80 : 100; if (aff(c) < need) return { ok: false, why: '親密度需滿 ' + need + '（目前 ' + aff(c) + '）' }; if (evSeen(c) < 3) return { ok: false, why: '尚有心事未聽' }; }
    if ((PL.stones | 0) < 200) return { ok: false, why: '雙修大典需 200 靈石' };
    return { ok: true, why: '' };
  }
  function wedDlg(c) {
    if (!may(c)) return NO();
    return dlg(c, '你鄭重地看著' + nameOf(c) + '，問出那句話：\n「與我結為道侶，共證大道，可好？」', [
      ch('舉行雙修大典（200 靈石）', () => {
        const ok = canWed(c); if (!ok.ok) return dlg(c, ok.why, [ch('返回', () => menu(c), true)]);
        PL.stones = (PL.stones | 0) - 200; DV.partner = c.id; DV.bxp = 0; DV.dual = 0; dsave(); { const r = REN.tie(c.id, '侶'); r.a = 101; delete r.dv; REN.save(); } recalc();
        try { C.save && C.save(); } catch (e) { /* */ }
        banner('結為道侶', nameOf(c), 'gold');
        try { const p = S.player, FX = XX.fx || {}; FX.pillar && FX.pillar({ x: p.x, z: p.z, y: p.y, r: 1.4, h: 9, element: 'fire', dur: 2.2 }); } catch (e) { /* */ }
        XX.emit('daolvWed', c.id);
        return dlg(c, c.yes.split('{T}').join(XX.bond && XX.bond.female && XX.bond.female() ? '她' : '他') + '\n\n〔與' + nameOf(c) + '結為道侶〕\n道侶加成：' + perkText(c) + '\n可「雙修」精進修為；你瀕危時，' + nameOf(c) + '會為你護道。', [ch('……', () => null, true)]);
      }, true),
      ch('再想想', () => menu(c))
    ]);
  }
  function dual(c) {
    if (!may(c)) return NO();
    if (now() - (DV.dual || 0) < 10 * MIN) return menu(c);
    DV.dual = now(); const lv0 = bondLv(); if (REN.bump(c.id)) { DV.bxp++; dsave(); REN.sawBxp(DV.bxp); }      // 同心事：每天兩件，三件一級。bxp 跟著記，給舊版看
   
    let g = 0;
    try { const r = RLM(), P0 = r ? r.P() : 1, ex = Math.round((r && r.E ? r.E(P0) : 10 * Math.pow(P0, 1.5)) * (5 + bondLv() * .5)); g = r ? r.gain(ex, 'quest') : C.gainExp(ex); } catch (e) { XX.logErr('daolv.dual', e); }
    PL.hp = PL.hpMax; PL.mp = PL.mpMax;
    if (bondLv() !== lv0) { recalc(); toast('道侶羈絆提升至 ' + bondLv() + ' 級'); }
    XX.emit('daolvDual', c.id);
    return dlg(c, '你與' + nameOf(c) + '相對而坐，掌心相抵。\n真氣在兩人經脈間流轉一周天，彼此的心跳漸漸合而為一……\n\n修為 +' + g + '　氣血內力回滿　羈絆 ' + bondLv() + ' 級（親密度 ' + aff(c) + '）', [ch('……', () => null, true)]);
  }

  // add 「情緣」 to the candidates' own dialogs
  if (XX.ui && typeof XX.ui.talk === 'function') {
    const orig = XX.ui.talk;
    XX.ui.talk = function (d) {
      try {
        const c = d && !kid() && CANDS.find(x => { try { return may(x) && x.match(d); } catch (e) { return false; } });
        const menuish = d && (d.id === 'ch1' || d.id === 'lian' || d.id === 'awu' || (Array.isArray(d.choices) && d.choices.some(x => x && x.label === '告辭')));
        if (c && menuish && unlocked(c) && Array.isArray(d.choices) && !d.choices.some(x => x && x.dl)) {
          const lab = c.id === 'bond' ? '〔道侶〕' + (DV.partner === 'bond' ? '雙修・相處' : '情緣') : '〔情緣〕' + (evDue(c) ? '心事 ❣' : DV.partner === c.id ? '道侶' : hearts(c));
          if (c.id !== 'bond' || BD().choice) d.choices.unshift({ label: lab, dl: true, act: () => menu(c), pri: evDue(c) });
        }
      } catch (e) { XX.logErr('daolv.wrap', e); }
      return orig.apply(this, arguments);
    };
  }
  // 比試勝：+3
  XX.on('sparWin', id => { const c = CAND(id === 'lin' || id === 'su' || id === 'bai' || id === 'fang' ? id : ''); if (c) addAff(c, null, 'duel'); });
  // new game
  const nc = XX.debug && XX.debug.newChar;
  if (typeof nc === 'function') XX.debug.newChar = function () { DV = fresh(); dsave(); REN.reset(); return nc.apply(this, arguments); };
  if (Array.isArray(XX.EVENTS)) for (const ev of ['daolvEvent', 'daolvWed', 'daolvDual', 'daolvGuard']) if (XX.EVENTS.indexOf(ev) < 0) XX.EVENTS.push(ev);

  XX.daolv = {
    get state() { return DV; }, cands: CANDS, open: () => (XX.renBook ? XX.renBook.open() : void 0), menu: id => { const c = CAND(id); return may(c) && unlocked(c) ? menu(c) : null; }, unlocked: id => { const c = CAND(id); return !!c && unlocked(c); }, due: id => { const c = CAND(id); return may(c) && unlocked(c) && evDue(c); }, seen: id => { const c = CAND(id); return c ? evSeen(c) : 0; }, perkText: id => { const c = CAND(id); return may(c) ? perkText(c) : ''; }, canWed: id => { const c = CAND(id); return c ? canWed(c) : { ok: false, why: '' }; }, wed: id => talk(wedDlg(CAND(id))), dual: id => talk(dual(CAND(id))), dualWait: () => Math.max(0, 10 * MIN - (now() - (DV.dual || 0))), where: id => (CAND(id) || {}).where || '', say: id => (CHAT[id] ? pick(CHAT[id]) : ''), event: id => event(CAND(id)), talk: id => { const c = CAND(id); if (!may(c)) { NO(); return false; } talk(menu(c)); return true; },
    aff: id => { const c = CAND(id); return may(c) ? aff(c) : 0; }, addAff: (id, n, k) => { const c = CAND(id); return c ? addAff(c, n, k) : 0; }, partner: () => (mate() ? DV.partner : null), bondLv, mods: perkMods
  };
})();
