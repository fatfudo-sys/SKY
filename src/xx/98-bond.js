// 98-bond.js — 青梅竹馬（情緣線）
//   一位隨機姓名的青梅竹馬：修為永遠高主角一級（境界＋1 級），技能招式取自主角已裝備的功法、兵器與裝備加成同主角。
//   隨主線在不同地方等你，每段對話揭露一段感情線並附一個小任務；主角入宗門後他亦以「天靈根」入門。
//   可「申請比試」（宗門：比武台；鎮上／野外：就地圈場），或「鎖血練習」（不限時，雙方皆不會倒下）。
//   終章（摘星樓）告白：可成為道侶人選之一。存檔鍵 `bond`。
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const TL = XX.townLife, RL = XX.route && XX.route.life, C = XX.combat, PL = XX.player, DB = XX.DB;
  if (!TL || !RL || !RL.startCustomDuel || !C) return;
  const PI = Math.PI, hyp = Math.hypot;
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const banner = (a, b, k) => { try { XX.ui.banner(a, b, k); } catch (e) { /* hud */ } };
  const floatAt = (x, y, z, t, c, s) => { try { XX.ui.floatText(x, y, z, t, c || '#ffd6e6', s || .9); } catch (e) { /* hud */ } };
  const gY = (x, z) => { let y = 0; try { y = XX.groundY(x, z); } catch (e) { y = 0; } return isFinite(y) ? y : 0; };
  const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null);
  const PP = () => S.player;
  const term = (m, f) => { try { return XX.hero && XX.hero.term ? XX.hero.term(m, f) : m; } catch (e) { return m; } };

  // ---------------------------------------------------------------------------------------------
  // save
  // ---------------------------------------------------------------------------------------------
  const SUR = ['陸', '顧', '江', '林', '謝', '蘇', '秦', '白', '楚', '葉', '蕭', '溫', '裴', '晏'];
  const GIV = ['景川', '予安', '牧之', '清越', '硯舟', '時遠', '少衡', '懷瑾', '千帆', '雲起', '知行', '長歌', '承澤', '星野', '書白', '慕遠'];
  const pick = a => a[(Math.random() * a.length) | 0];
  function blank() { const s = pick(SUR), g = pick(GIV); return { v: 1, sur: s, giv: g, aff: 0, beat: 0, act: null, done: {}, choice: null, cd: 0, wins: 0, met: 0, prac: 0, note: 0 }; }
  let B = XX.save.get('bond', null);
  if (!B || typeof B !== 'object' || !B.sur || !B.giv) B = blank();
  B.done = B.done || {};
  const bsave = () => { try { XX.save.set('bond', B); } catch (e) { /* storage */ } };
  const park = () => { const n = XX.romance ? XX.romance.park(B, o => o.aff > 0 || !!o.choice || o.beat > 0, o => Object.assign(blank(), { sur: o.sur, giv: o.giv })) : B; if (n !== B) { B = n; bsave(); } };
  bsave(); park(); XX.on('heroCommit', park);
  const NAME = () => B.sur + B.giv, NICK = () => '阿' + B.giv[0];
  const YOU = () => { const n = PL.name || ''; return n.length >= 2 ? '小' + n[n.length - 1] : term('小子', '丫頭'); };
  const fill = s => String(s).split('{name}').join(NAME()).split('{nick}').join(NICK()).split('{you}').join(YOU())
    .split('{xia}').join(term('大俠', '女俠')).split('{ta}').join(term('他', '她'));

  // ---------------------------------------------------------------------------------------------
  // world state helpers
  // ---------------------------------------------------------------------------------------------
  const kid = () => !XX.romance || !XX.romance.ok('bond');      // 情緣總閘（53-romance.js）：主角是幼年時整條情緣線不出現（人物、對話、心事、通知）
  const main = () => (TL.state && TL.state.main) | 0;
  const joined = () => { try { return !!(TL.joined && TL.joined()) || (RL.stage && RL.stage() === 'done'); } catch (e) { return false; } };
  const chap = () => { try { return (XX.ch1 && XX.ch1.state && XX.ch1.state.chapter) | 0; } catch (e) { return 0; } };
  const stage = () => { try { return RL.stage ? RL.stage() : 'none'; } catch (e) { return 'none'; } };
  const walk = (x, z) => { const W = XX.world; try { return !W || !W.isWalkable || W.isWalkable(x, z); } catch (e) { return true; } };
  function spot(x, z) {           // a walkable point at or near (x, z)
    if (walk(x, z)) return { x, z };
    for (let r = 1; r <= 4; r++) for (let k = 0; k < 8; k++) { const a = k * PI / 4, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (walk(px, pz)) return { x: px, z: pz }; }
    return { x, z };
  }

  // ---------------------------------------------------------------------------------------------
  // the 12 beats (感情線)
  // task: talk | spar {sect} | give {item, n} | prac {sec} | kills {n, at, r} | land {n} | lv {n} | confess
  // ---------------------------------------------------------------------------------------------
  const TOWN_DEF = { x: -10.2, z: -293.8 }, CAMP = { x: -68, z: -152 }, SECT_DEF = { x: 11, z: 15 };
  const BEATS = [
    { id: 'b1', t: '竹馬之約', at: { x: -42, z: -304 }, town: true, when: () => main() >= 1, aff: 5, rw: { pill_11: 1 },
      intro: '「{you}！可算等到你出門了。……我、我就是剛好路過。」\n他從身後拿出一把磨得發亮的小木劍——是你們七歲那年，他在院子裡削給你的那把。\n「你那年說，長大了要當{xia}。我那時就想……那我得比你更厲害才行，不然誰護著你。」',
      task: { k: 'talk' }, outro: '他把木劍塞回你手裡，耳根微紅：「收好啊。往後……我們一起練。」' },
    { id: 'b2', t: '武館同窗', at: TOWN_DEF, town: true, when: () => main() >= 3, aff: 6, rw: { pill_13: 1 },
      intro: '「秦師父也收我入門了！我比你早半個月，所以——我是師兄。」\n他挺起胸膛，又小聲補了一句：「你可別讓著我。我想知道，自己到底有幾斤幾兩。」',
      task: { k: 'spar', x: '在切磋中勝過{name}' }, outro: '他坐在地上喘氣，卻笑得比誰都開心：「又輸給你了……沒關係，我會一直追。追到哪天，換我站在你前面。」' },
    { id: 'b3', t: '三株艾草', at: { x: 11.6, z: -274.5 }, town: true, when: () => main() >= 4, aff: 6, rw: { coins: 30 },
      intro: '「那個……你能幫我採三株艾草嗎？我娘說夏夜蚊子多，要縫個香囊——\n真、真的是給我娘的！」\n他說完就低頭喝茶，茶都喝乾了還捧著杯子。',
      task: { k: 'give', item: 'herb', n: 3, x: '交給{name} 艾草 ×3' }, outro: '他接過艾草，低頭穿針，手指被扎了好幾下也不吭聲。你轉身時，他像是想喊住你，最後只說了句：「……謝啦。」' },
    { id: 'b4', t: '柵門之外', at: { x: 2, z: -220 }, town: true, when: () => main() >= 6, aff: 6, rw: { pill_12: 1 },
      intro: '「你去竹林那天，我在柵門口等到天黑。」\n他攥緊了拳：「我沒有靈根，進不了林子幫你，只能在這裡等。……陪我練一會兒吧，我不想再只能等。」',
      task: { k: 'prac', sec: 60, x: '與{name}鎖血練習 60 息' }, outro: '他渾身是汗，眼神卻亮得驚人：「再給我一點時間。總有一天，你去哪裡，我就能跟到哪裡。」' },
    { id: 'b5', t: '土地廟的平安符', at: { x: -10.6, z: -222 }, town: true, when: () => main() >= 7, aff: 8, rw: { it_aura_talisman: 1, pill_12: 1 },
      intro: '「族長給了你薦書？……真好，你一直都值得。」\n他把一個舊香囊塞進你手心——針腳歪歪扭扭，裡頭是艾草和一張平安符。\n「上回那三株艾草……其實是給你縫的。天梯上兇險，帶著它。」',
      task: { k: 'talk' }, outro: '你握著香囊，艾草的味道淡淡的。他別過臉去：「別、別這樣看我。走吧，該上山了。」' },
    { id: 'b6', t: '天梯同行', at: CAMP, town: true, when: () => main() >= 8, aff: 6, rw: { pill_12: 2 },
      intro: '「我沒有薦書，可也沒人說不能自己爬上去。」\n他背著舊劍站在問道坪的石碑旁，笑得一如往常。\n「千級天梯，我陪你走。你在前面，我在後面——誰想從背後偷襲你，得先過我這關。」',
      task: { k: 'land', n: 5, x: '登上千級天梯，擊敗五關攔路者' }, outro: '「五百級了。」他望著雲海深處，「再往上，就是你要去的地方。……也是我要去的地方。」' },
    { id: 'b7', t: '天靈根', at: { x: 4, z: 3 }, when: () => joined(), aff: 6, rw: { stones: 60, mt_sand: 3 },
      intro: '「測靈碑亮了整整一個時辰——長老們說，是天靈根。」\n他撓撓頭，好像那是件不好意思的事。\n「整個宗門都在議論我。可我只想著一件事：這樣，我是不是就配得上……站在你身邊了？」\n他忽然閉嘴，耳朵紅透：「沒、沒什麼！總之往後同門了，請多指教，師弟。」',
      task: { k: 'talk' }, outro: '他把一枚刻著你名字的外門腰牌遞過來——是他親手刻的。「宗門發的太難看了。」' },
    { id: 'b8', t: '外門比劍', at: { x: 8, z: -20 }, when: () => joined() && chap() >= 20, aff: 6, rw: { stones: 100, gear: 'elite' },
      intro: '「外門的師兄們都說我是天才，不必再苦練。」\n他把劍遞到你面前：「可我知道，你從沒停下來過。上比武台吧——我想用全力，看看我們之間的距離。」',
      task: { k: 'spar', sect: true, x: '在比武台上勝過{name}' }, outro: '「……還是你。」他躺在台上看天，「天靈根又怎樣。我追了你十幾年，原來追的不是修為，是你往前走的那個背影。」' },
    { id: 'b9', t: '楓紅', at: { x: 144, z: -110 }, when: () => joined() && chap() >= 21, aff: 8, rw: { mt_spirit: 1, pill_13: 2 },
      intro: '「落霞楓谷的楓葉，紅得像燒起來一樣。」\n他避開你的目光：「聽說谷裡妖物成群，我們一起清一清吧——我想撿幾片完整的葉子回去。」',
      task: { k: 'kills', n: 8, at: { x: 146, z: -112 }, r: 90, x: '在落霞楓谷擊敗妖物' }, outro: '他把最紅的一片楓葉夾進書頁，又悄悄放進你的行囊。你回頭時，他正假裝看天。' },
    { id: 'b10', t: '寒潭守候', at: { x: -73, z: 153 }, when: () => joined() && chap() >= 23, aff: 8, rw: { pill_14: 1 },
      intro: '「你要下寒潭？」\n他沉默了很久：「我陪你練。練到我確定你出得來為止——鎖血練，練多久都行。」',
      task: { k: 'prac', sec: 120, x: '與{name}鎖血練習 120 息' }, outro: '「答應我，下去了，就一定要上來。」他的聲音很輕，「我等了你十幾年，不差這一次。」' },
    { id: 'b11', t: '大比前夜', at: { x: 20, z: 12 }, when: () => joined() && chap() >= 25, aff: 8, rw: { jp: 1, stones: 150 },
      intro: '「大比之後，你會成為內門弟子，說不定還會被哪位真人收作親傳。」\n他望著池中的月影：「我想再強一點。強到……有資格在你身邊，說一句話。」\n「這段日子我們各自精進吧。等你再進兩級，我有話告訴你。」',
      task: { k: 'lv', n: 2, x: '修為再進兩級' }, outro: '「你又變強了。」他笑著，眼底藏不住溫柔，「好。那句話……等摘星樓上再說。」' },
    { id: 'b12', t: '摘星之約', at: { x: -211, z: -21 }, when: () => joined() && chap() >= 30, aff: 0, rw: { pill_14: 2 },
      intro: '夜風吹過摘星樓，他終於不再躲開你的目光。\n「我從小就知道，你是要飛得很高的人。所以我拚命地追——天靈根也好，宗門天才也好，我都只是想，有一天能配得上你。」\n「{you}，我喜歡你。從那把木劍開始，一直都是。」',
      task: { k: 'confess' } }
  ];
  const BEAT = id => BEATS.find(b => b.id === id);

  // town beats are lost once you have joined the sect (they belong to 凡塵)
  function skipStale() {
    let ch = false;
    while (B.beat < BEATS.length) {
      const b = BEATS[B.beat];
      if (b.town && joined()) { B.done[b.id] = 'missed'; if (B.act && B.act.id === b.id) B.act = null; B.beat++; ch = true; continue; }
      break;
    }
    if (ch) bsave();
  }
  const current = () => B.beat < BEATS.length ? BEATS[B.beat] : null;
  const available = () => { const b = current(); return b && !B.act && b.when() ? b : null; };

  // ---------------------------------------------------------------------------------------------
  // power: always one level above the hero; kit = the hero's equipped skills; gear = the hero's gear bonuses
  // ---------------------------------------------------------------------------------------------
  function bondP() {
    const r = RLM(); if (!r) return Math.max(1, (PL.lv | 0) / 3 + .4);
    const p = r.P();
    try { const q = r.canonInv(p), rt = r.realms && r.realms[q.r]; const lv = q.lv + 1; if (rt && lv <= rt.max) return Math.max(p + .05, r.canonP(q.r, lv)); if (q.r < 3 && r.realms && r.realms[q.r + 1]) return Math.max(p + .05, r.canonP(q.r + 1, 1)); } catch (e) { /* */ }
    return p + .4;
  }
  const lab = p => { const r = RLM(); try { return r ? r.label(p).text : 'Lv.' + Math.round(p); } catch (e) { return ''; } };
  const WLOOK = { sword: 'sword', sabre: 'sabre', fist: 'fists', spear: 'spear' };
  const wtype = () => { const r = RLM(); try { return r ? r.weaponType() : 'sword'; } catch (e) { return 'sword'; } };
  const look = () => (joined() ? 'man,young,white,topknot,' : 'man,young,blue,headband,') + (WLOOK[wtype()] || 'sword');
  const OK_ST = { poison: 1, burn: 1, slow: 1, bleed: 1 };
  function kit() {
    const out = [], eq = PL.equipped || {};
    for (const slot of ['melee', 'ranged', 'buff']) {
      const sk = eq[slot] && DB.skill(eq[slot]); if (!sk) continue;
      let info = null; try { info = C.skillInfo(sk.id); } catch (e) { info = null; }
      const range = Math.max(2.4, Math.min(12, (info && info.range) || sk.range || 3)), cd = Math.max(slot === 'melee' ? 2 : 3, (info && info.cd) || sk.cd || 3);
      const mult = Math.max(.6, Math.min(1.6, ((info && info.mult) || sk.mult || 1) * .7)), hits = Math.max(1, Math.min(3, sk.hits | 0 || 1));
      const st = sk.status && OK_ST[sk.status] ? { id: sk.status, stacks: 1, chance: Math.min(.6, sk.chance || .3) } : undefined;
      if (slot === 'buff') out.push({ id: 'bf', n: sk.name, buff: 'atk', wind: .5, act: .2, rec: .3, cd: 16, range: 99, anim: 'cast' });
      else if (slot === 'melee') out.push({ id: 'ml', n: sk.name, shape: 'cone', r: Math.min(4.5, range), angle: 110, mult: mult / hits, hits, gap: .22, wind: .6, act: .3 + hits * .2, rec: .5, cd, range: Math.min(4.5, range) - .3, anim: 'slash', el: sk.element, status: st });
      else out.push({ id: 'rg', n: sk.name, shape: 'line', len: range, w: 1.4, mult, wind: .7, act: .3, rec: .5, cd, range: range - .8, anim: 'cast', el: sk.element, status: st });
    }
    out.push({ id: 'pg', n: '普攻', shape: 'cone', r: 2.8, angle: 100, mult: .45, hits: 2, gap: .25, wind: .5, act: .55, rec: .45, cd: 1.6, range: 2.6, anim: 'slash', el: 'physical' });
    out.push({ id: 'ds', n: '突進', shape: 'line', len: 6, w: 1.4, mult: 1, wind: .65, act: .25, rec: .5, cd: 6, range: 6, min: 2.6, anim: 'dash', dash: 5 });
    return out;
  }
  function gearK() {
    let m = {}; try { m = TL.gearMods ? TL.gearMods() || {} : {}; } catch (e) { m = {}; }
    return { hp: 1 + Math.max(0, (m.hp || 0)) / 100, atk: 1 + Math.max(0, (m.atk || 0) + (m.physAtk || 0)) / 200 };
  }
  const title = () => !joined() ? (main() >= 8 ? '天梯同行・青梅竹馬' : '青梅竹馬') : chap() >= 31 ? '天靈根・親傳弟子' : chap() >= 26 ? '天靈根・內門弟子' : '天靈根・外門弟子';
  const AFF_T = [[80, '生死相許'], [60, '情愫暗生'], [40, '心照不宣'], [20, '青梅竹馬'], [0, '總角之交']];
  const affName = () => (AFF_T.find(a => B.aff >= a[0]) || AFF_T[4])[1];
  const hearts = () => { const n = Math.min(5, Math.floor(B.aff / 20)); return '❤'.repeat(n) + '♡'.repeat(5 - n); };

  // ---------------------------------------------------------------------------------------------
  // where he stands
  // ---------------------------------------------------------------------------------------------
  function place() {
    const b = B.act ? BEAT(B.act.id) : available();
    if (b) return b.at;
    if (joined()) return SECT_DEF;
    const st = stage();
    if (main() >= 8 || st === 'climb' || st === 'plaza') return CAMP;
    return TOWN_DEF;
  }
  const NPC = { fig: null, it: null, x: 0, z: 0, y: 0, key: '' };

  // ---------------------------------------------------------------------------------------------
  // duels: 比試 / 鎖血練習
  // ---------------------------------------------------------------------------------------------
  const DU = { on: false, prac: false, e: null, t: 0, btn: null };
  const busy = () => { try { return !!RL.duel(); } catch (e) { return false; } };
  function def() {
    return { name: NAME(), title: title(), p: Math.round(bondP() * 100) / 100, kit: 'jw', look: look(), block: true,
      ch: DU.prac ? '來，不必留手——我陪你練到天亮。' : '這一次，我不會讓你。', yl: '……還是你厲害。', win: '再來？我等你。' };
  }
  function setup(e) {
    if (!e) return;
    e.kit = kit(); e.chip = DU.prac ? '練習' : '比試'; e.elite = true; e.boss = false; e.bond = true;
    const g = gearK(); e.hpMax = Math.round(e.hpMax * g.hp); e.hp = e.hpMax; e.atk *= g.atk;
    if (DU.prac) {
      const oh = e.onHit;
      e.onHit = function (d, i) { if (oh) oh.call(this, d, i); if (DU.prac && this.hp < this.hpMax * .15) { this.hp = this.hpMax; floatAt(this.x, this.y + 2.3, this.z, '回氣', '#bfe8ff', .9); } };
    }
    DU.e = e;
  }
  function arenaHere() {
    const p = PP(), sp = XX.spar && XX.spar.arena;
    if (sp && hyp(p.x - sp.x, p.z - sp.z) < 12) return { x: sp.x, y: gY(sp.x, sp.z), z: sp.z, r: sp.r };
    return { x: NPC.x, y: gY(NPC.x, NPC.z), z: NPC.z, r: 10 };
  }
  function start(prac) {
    if (busy()) { toast('正在比試之中。'); return false; }
    DU.prac = !!prac; DU.on = true; DU.t = 0;
    let e = null;
    if (!prac && joined() && RL.startCustomRing) {
      e = RL.startCustomRing(def(), { banner: '比試', hpK: 2.2, atkK: 1, noExp: true, onWin: won, onLose: lost });
    } else {
      const ar = arenaHere(), p = PP(), a = Math.atan2(p.x - ar.x, p.z - ar.z) || 0;
      try { const px = ar.x + Math.sin(a) * 3, pz = ar.z + Math.cos(a) * 3; XX.teleport(px, pz, a + PI); } catch (er) { /* */ }
      if (XX.spar && hyp(ar.x - XX.spar.arena.x, ar.z - XX.spar.arena.z) < 1) { try { C.clearDummies && C.clearDummies(); } catch (er) { /* */ } }
      const rs = RL.startCustomDuel([Object.assign(def(), { offA: a + PI, dist: 3, hpK: 2.2, atkK: 1 })], {
        arena: ar, noExp: true, tokens: 1, retreat: { x: ar.x + Math.sin(a) * (ar.r + 1), z: ar.z + Math.cos(a) * (ar.r + 1), yaw: a + PI },
        banner: [prac ? '鎖血練習' : '比試', title() + '　' + NAME()], onWin: won, onLose: lost });
      e = rs && rs[0];
    }
    if (!e) { DU.on = false; DU.prac = false; return false; }
    setup(e);
    if (prac) { showBtn(true); toast('鎖血練習：雙方都不會倒下，不限時間。按「結束練習」或走出圈外即可結束。'); }
    return true;
  }
  function endDu() { DU.on = false; DU.prac = false; DU.e = null; showBtn(false); }
  function won() {
    const wasPrac = DU.prac; endDu(); if (wasPrac) return;
    B.wins++; const out = [];
    const fresh = Date.now() - (B.cd || 0) > 10 * 60 * 1000;
    try {
      const r = RLM(), P0 = r ? r.P() : 1, ex = Math.round((r && r.E ? r.E(P0) : 10 * Math.pow(P0, 1.5)) * (fresh ? 4 : 1.2));
      const g = r ? r.gain(ex, joined() ? 'rival' : 'quest', r.style ? r.style() : null) : C.gainExp(ex); if (g > 0) out.push('修為 +' + g);
    } catch (e) { XX.logErr('bond.exp', e); }
    if (fresh) { B.cd = Date.now(); addAff(1); if (Math.random() < .5) { TL.give('pill_12', 1); out.push(iname('pill_12')); } }
    bsave(); for (const s of out) toast(s);
    if (B.act && BEAT(B.act.id).task.k === 'spar') { const t = BEAT(B.act.id).task; if (!t.sect || joined()) progress(1); }
    setTimeout(() => talk(dlg('「……還是你厲害。」\n他抹了把汗，笑得毫無陰霾：「沒關係。輸給你，我心服口服——下回再來。」', [ch('嗯', () => null, true)])), 2200);
  }
  function lost() {
    const wasPrac = DU.prac; endDu();
    setTimeout(() => toast(NAME() + '：「' + (wasPrac ? '今天就練到這裡吧，辛苦了。' : '承讓。……你沒事吧？我收著力的。') + '」'), 1200);
  }
  function stopPractice() {
    if (!DU.prac) return;
    try { RL.endCustomDuel && RL.endCustomDuel(); } catch (e) { /* */ }
    const s = Math.round(DU.t); endDu();
    toast('結束練習（' + s + ' 息）'); PL.hp = Math.max(PL.hp, PL.hpMax * .6);
  }
  // player HP lock during practice
  const dg = C.deathGuard;
  C.deathGuard = function (o, left) {
    if (DU.prac && busy()) { PL.hp = PL.hpMax * .5; PL.invuln = Math.max(PL.invuln || 0, 1); try { const p = PP(); floatAt(p.x, p.y + 2.2, p.z, '鎖血', '#bfe8ff', 1); } catch (e) { /* */ } return true; }
    return typeof dg === 'function' ? dg.apply(this, arguments) : false;
  };
  function showBtn(on) {
    if (on && !DU.btn) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'xxBondStop';
      b.style.cssText = 'position:fixed;left:50%;top:78px;transform:translateX(-50%);z-index:40;padding:6px 16px;border-radius:16px;border:1px solid rgba(255,220,235,.6);background:rgba(60,20,40,.72);color:#ffe6f0;font:700 13px/1.2 serif;letter-spacing:.12em;cursor:pointer';
      b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); stopPractice(); });
      b.addEventListener('pointerdown', e => e.stopPropagation());
      document.body.appendChild(b); DU.btn = b;
    } else if (!on && DU.btn) { DU.btn.remove(); DU.btn = null; }
  }

  // ---------------------------------------------------------------------------------------------
  // beats: accept / progress / turn in
  // ---------------------------------------------------------------------------------------------
  function addAff(n) { if (kid()) return; const a0 = affName(); B.aff = Math.max(0, Math.min(100, B.aff + n)); if (affName() !== a0) toast('與' + NAME() + '的情誼：' + affName()); }
  const iname = id => { const it = TL.items && TL.items[id]; return it ? it.name : id; };
  function giveRw(rw) {
    const out = [];
    for (const k in rw) {
      const n = rw[k];
      if (k === 'coins') { try { TL.addCoins(n, 'bond'); out.push(n + ' 文'); } catch (e) { /* */ } }
      else if (k === 'stones') { try { C.addStones(n); out.push('靈石 +' + n); } catch (e) { /* */ } }
      else if (k === 'jp') { const els = (XX.gearGen && XX.gearGen.EL_IDS) || []; if (els.length) { const id = 'mt_jp_' + pick(els); if (TL.items[id]) { TL.give(id, n); out.push(iname(id)); } } }
      else if (k === 'gear') { try { const sp = XX.gearGen && XX.gearGen.dropFor(n, { lv: PL.lv | 0, realm: PL.tier | 0, owned: TL.state && TL.state.heir, force: true }); const uid = sp && TL.giveGear(sp); if (uid) out.push('裝備：' + iname(uid)); } catch (e) { XX.logErr('bond.gear', e); } }
      else if (TL.items && TL.items[k]) { TL.give(k, n); out.push(iname(k) + (n > 1 ? ' ×' + n : '')); }
    }
    for (const s of out) toast(s);
    return out;
  }
  function accept(b) {
    const t = b.task;
    if (t.k === 'talk') return finish(b);
    B.act = { id: b.id, p: 0, base: t.k === 'lv' ? PL.lv | 0 : 0 }; bsave();
    toast('〔情緣・' + b.t + '〕' + fill(t.x || ''));
    return null;
  }
  function need(b) { const t = b.task; return t.k === 'prac' ? t.sec : t.n || 1; }
  function prog(b) {
    const t = b.task, a = B.act; if (!a) return 0;
    if (t.k === 'give') return Math.min(t.n, TL.has(t.item) | 0);
    if (t.k === 'land') { try { return Math.min(t.n, RL.clearedCount() | 0); } catch (e) { return 0; } }
    if (t.k === 'lv') return Math.max(0, (PL.lv | 0) - a.base);
    return a.p | 0;
  }
  const isDone = b => prog(b) >= need(b);
  function progress(n) {
    const a = B.act; if (!a) return; const b = BEAT(a.id), was = isDone(b);
    a.p = (a.p || 0) + n; bsave();
    if (!was && isDone(b)) toast('〔情緣・' + b.t + '〕完成——回去找' + NAME());
  }
  function finish(b, extraOut) {
    if (b.task.k === 'give') TL.take(b.task.item, b.task.n);
    B.done[b.id] = 1; B.act = null; B.beat = BEATS.indexOf(b) + 1; addAff(b.aff);
    const out = giveRw(b.rw || {}); bsave();
    XX.emit('bondBeat', b.id, B.aff);
    return dlg(fill(b.outro || '') + '\n\n〔情緣・' + b.t + '〕完成' + (b.aff ? '　情誼 +' + b.aff : '') + (out.length ? '\n獲得：' + out.join('、') : '') + (extraOut || ''), [ch('……', () => home(), true)]);
  }
  function confess(kind) {
    if (kid()) return null; const b = BEAT('b12'); B.choice = kind;
    const ext = kind === 'yes' ? '\n\n〔' + NAME() + ' 已成為道侶人選之一〕' : kind === 'wait' ? '\n\n〔仍有機會成為道侶人選——隨時可回應他〕' : '';
    const said = kind === 'yes' ? '他愣了好久，然後笑了，笑得像七歲那年削好木劍的那個午後。\n「往後的仙途，我陪你走到底。」'
      : kind === 'wait' ? '「我等。」他輕聲說，「等了十幾年，再等多久都行。」' : '他沉默片刻，還是笑了：「……也好。無論如何，我都會站在你身後。」';
    b.outro = said; b.aff = kind === 'yes' ? 20 : kind === 'wait' ? 10 : 5;
    return finish(b, ext);
  }

  // ---------------------------------------------------------------------------------------------
  // dialogs
  // ---------------------------------------------------------------------------------------------
  const ch = (label, act, pri, o) => Object.assign({ label, act, pri: !!pri }, o || {});
  function dlg(text, choices) { return { id: 'bond', seal: B.giv[0], name: NAME(), title: title() + '・' + affName() + ' ' + hearts(), text: fill(text), choices: choices || [] }; }
  const talk = d => { if (kid()) return; try { XX.ui.talk(d); } catch (e) { XX.logErr('bond.talk', e); } };
  const CHAT = [
    ['你今天氣色不錯。……我是說，練功練得不錯。', '秦師父又誇你了，我聽見了。', '下雨了，你帶傘沒？'],
    ['宗門的飯沒有沈嬸做的好吃。', '我今天又突破了一點。不過放心，我會等你——不對，是你別等我，我會追上你。', '那把木劍，你還留著嗎？'],
    ['你練功的時候很好看。……我是說，招式很好看！', '別太累了。修行的路很長，我陪你慢慢走。', '晚上的雲海很美。改天……一起去看？'],
    ['我有時候會想，如果我們都沒有上山，現在會是什麼樣子。……大概也還是我在追著你跑吧。', '只要你一回頭，我就在。']
  ];
  function home() {
    skipStale();
    const b = available(), a = B.act ? BEAT(B.act.id) : null, r = lab(bondP());
    const cs = [];
    let text = '';
    if (a) {
      const dn = isDone(a);
      text = '〔情緣・' + a.t + '〕' + fill(a.task.x || '') + '（' + Math.min(prog(a), need(a)) + '/' + need(a) + '）' + (dn ? '\n「做到了？……你果然沒讓我失望。」' : '\n「不急，我在這裡等你。」');
      if (dn) cs.push(ch('交付・' + a.t, () => finish(a), true));
    } else if (b) {
      text = '他好像有話想對你說。';
      cs.push(ch('〔情緣〕' + b.t, () => beatDlg(b), true));
    } else {
      const tier = Math.min(CHAT.length - 1, Math.floor(B.aff / 25));
      text = pick(CHAT[tier]);
      if (B.choice === 'wait') cs.push(ch('回應那天的話', () => dlg('你停下腳步。他像是知道你要說什麼，安靜地等著。', [ch('「我想好了。」', () => { if (kid()) return null; B.choice = 'yes'; bsave(); return dlg('他怔住，然後把你輕輕擁進懷裡：「……謝謝你。」\n\n〔' + NAME() + ' 已成為道侶人選之一〕', [ch('……', () => null, true)]); }, true), ch('「再等等。」', () => null)])));
    }
    text += '\n\n修為：' + r + '（永遠高你一級）　情誼：' + affName() + '（' + B.aff + '）\n招式隨你：' + kit().filter(k => k.id === 'ml' || k.id === 'rg' || k.id === 'bf').map(k => k.n).join('、');
    cs.push(ch(joined() ? '申請比試（比武台）' : '申請比試', () => { setTimeout(() => start(false), 60); return null; }, false, { disabled: busy(), reason: '正在比試之中' }));
    cs.push(ch('鎖血練習（不限時）', () => { setTimeout(() => start(true), 60); return null; }, false, { disabled: busy(), reason: '正在比試之中' }));
    cs.push(ch('告辭', () => null));
    return dlg(text, cs);
  }
  function beatDlg(b) {
    if (b.id === 'b7' && B.done.b1 === 'missed' && !B.recap) {      // 凡塵篇錯過了：以回憶補上
      B.recap = 1; addAff(15); bsave();
      return dlg('「你還記得我嗎？……我就知道你不記得。」他笑了笑，有點無奈。\n「七歲那年，我在你家院子裡削過一把木劍給你；你練武，我在武館外偷看；你上天梯，我背著舊劍跟在後頭。你走得太快，從來沒回頭看過。」\n「沒關係。這回，我追上來了。」\n\n〔情誼 +15・凡塵舊事〕', [ch('……', () => beatDlg(b), true)]);
    }
    if (b.task.k === 'confess') return dlg(b.intro, [ch('「我也是。」', () => confess('yes'), true), ch('「給我一些時間。」', () => confess('wait')), ch('「我們永遠是最好的朋友。」', () => confess('no'))]);
    const t = b.task;
    const lbl = t.k === 'talk' ? '……' : '答應他（' + fill(t.x || '') + '）';
    return dlg(b.intro, [ch(lbl, () => accept(b), true), ch('改天再說', () => home())]);
  }

  // ---------------------------------------------------------------------------------------------
  // events: task progress
  // ---------------------------------------------------------------------------------------------
  XX.on('enemyKilled', e => {
    if (kid()) return;
    const a = B.act; if (!a || !e) return; const b = BEAT(a.id); if (b.task.k !== 'kills') return;
    const t = b.task; if (t.at && hyp(e.x - t.at.x, e.z - t.at.z) > t.r) return;
    if (e.rival || e.dummy) return;
    progress(1);
  });
  let lastNote = -1;
  function noteTick() {
    if (kid()) return;
    if (B.act) return; const b = available();
    const k = b ? b.id : '';
    if (k && k !== lastNote && B.note !== k) { B.note = k; bsave(); toast('〔情緣〕' + NAME() + '似乎有話想對你說（' + b.t + '）'); }
    lastNote = k;
  }

  // ---------------------------------------------------------------------------------------------
  // figure + interactable
  // ---------------------------------------------------------------------------------------------
  function sync() {
    const mk = RL._int && RL._int.mkFig, rm = RL._int && RL._int.rmFig, p = PP(); if (!mk || !rm || !p) return;
    const pf = XX.playerFx;
    if (!NPC.it && pf && pf.addInteractable) NPC.it = pf.addInteractable({ id: 'bond', x: 0, y: 0, z: 0, r: 2.8, prio: 1.5, off: true, label: '交談', onInteract: () => talk(home()) });
    const want = place(), key = want.x + ',' + want.z + '|' + look();
    if (key !== NPC.key) { const s = spot(want.x, want.z); NPC.x = s.x; NPC.z = s.z; NPC.y = gY(s.x, s.z); NPC.key = key; if (NPC.fig) { rm(NPC.fig); NPC.fig = null; } }
    const near = hyp(p.x - NPC.x, p.z - NPC.z) < 110, show = near && !(DU.on && busy());
    if (show && !NPC.fig) NPC.fig = mk({ look: look(), x: NPC.x, y: NPC.y, z: NPC.z, yaw: 0, who: NAME(), name: NAME() });
    else if (!show && NPC.fig) { rm(NPC.fig); NPC.fig = null; }
    if (NPC.fig) { const d = hyp(p.x - NPC.x, p.z - NPC.z); if (d < 8) NPC.fig.yaw = Math.atan2(p.x - NPC.x, p.z - NPC.z); }
    if (NPC.it) {
      NPC.it.x = NPC.x; NPC.it.z = NPC.z; NPC.it.y = NPC.y; NPC.it.off = !show || busy();
      const b = available(), a = B.act && BEAT(B.act.id);
      NPC.it.label = '交談・' + NAME() + (b || (a && isDone(a)) ? '　❣' : '');
    }
  }
  let slow = 0;
  XX.reg('tick', function bondTick(dt) {
    if (XX.state !== 'play' && XX.state !== 'dead') return;
    if (DU.on && busy()) {
      DU.t += dt;
      if (DU.prac) {
        if (PL.hp < PL.hpMax * .15) PL.hp = PL.hpMax * .6;
        DU.xp = (DU.xp || 0) + dt;
        if (DU.xp >= 10) { DU.xp = 0; try { const r = RLM(); if (r && r.style) { const tr = r.style(), g = r.gain(Math.round(r.E(r.P()) * .12), 'rival', tr); const p = PP(); if (g > 0) floatAt(p.x, p.y + 2.2, p.z, (tr === 'i' ? '仙道' : '武道') + '修為 +' + g, tr === 'i' ? '#d9c8ff' : '#ffe2a8', .8); } } catch (e) { /* */ } }
        if (B.act && BEAT(B.act.id).task.k === 'prac') { B.act.pf = (B.act.pf || 0) + dt; if (B.act.pf >= 1) { const n = Math.floor(B.act.pf); B.act.pf -= n; progress(n); } }
        if (DU.btn) { const s = Math.floor(DU.t); DU.btn.textContent = '結束練習（' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '）'; }
      }
    } else if (DU.on && !busy()) endDu();
    if ((slow -= dt) > 0) return; slow = .3;
    if (kid()) { if (NPC.fig) { try { RL._int.rmFig(NPC.fig); } catch (e) { /* */ } NPC.fig = null; } if (NPC.it) NPC.it.off = true; return; }
    try { skipStale(); sync(); noteTick(); } catch (e) { XX.logErr('bond.tick', e); }
  }, 'bondTick');

  // new game: a new childhood friend
  const nc = XX.debug && XX.debug.newChar;
  if (typeof nc === 'function') XX.debug.newChar = function () { B = blank(); bsave(); NPC.key = ''; return nc.apply(this, arguments); };

  if (Array.isArray(XX.EVENTS) && XX.EVENTS.indexOf('bondBeat') < 0) XX.EVENTS.push('bondBeat');
  XX.bond = {
    get state() { return B; }, name: NAME, beats: BEATS, place, power: bondP, kit, talk: () => talk(home()),
    start: prac => (kid() ? null : start(prac)), stopPractice, practicing: () => DU.prac && busy(), affName,
    debugBeat(i) { B.beat = Math.max(0, Math.min(BEATS.length, i | 0)); B.act = null; bsave(); return current(); },
    pos: () => ({ x: NPC.x, z: NPC.z })
  };
})();
