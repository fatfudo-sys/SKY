// 99-zr-greet-2-core.js — 熟人主動招呼：交情夠的人看見主角，自己轉身、揮手、說話（頭頂一張小紙條，沒有對話框）
//   純本機畫面：不送網路、不改交情與酬謝、不改人物擁有者的 x、y、z、yaw。借一個人＝把 rx 掛在他身上（與 99-zq-react 同一套接法 XX.react.adapters），放手＝設回 null。
//   台詞在 99-zr-greet-1-lines.js（XX.greetLines），紙條在 99-zr-greet-3-bubble.js。說明見 docs/modules/greet.md
//   API XX.greet { cfg, on, set(v), levelOf(名字或人) → 0–3, folk(p) 是不是煙雨鎮的人, kindsOf(p), COND, pickLine(p, lv), start(p, o), clearAll(), acts, stats, met }
const XX = window.XX; if (!XX || !XX.react || !XX.react.gather) return;
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random, tryq = (f, d) => { try { return f(); } catch (e) { return d; } };
const R = XX.react, AD = R.adapters, P = S.player, W = XX.world, TL = () => XX.townLife, G = () => XX.saga;
const angd = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
let B = { clear() { }, end() { }, tick() { }, say: () => null, live: 9, cfg: { max: 2 }, list: [] };      // 3 號檔案載入後換成真的
const CFG = { r: [0, 6.5, 7.5, 10], water: 9.5, gap: 12, again: 240, away: 25, near: 13, hz: 2.5, hush: 5, nodAgain: 80, chance1: .75, v: [0, 6.2, 8.6, 12], step: 2.2, remark: [170, 300], news: 900, back: 2700 };
const GR = XX.greet = { cfg: CFG, acts: [], met: new Map(), list: [], stats: { said: 0, nods: 0, js: 0, scans: 0, unknown: {} } }, ST = GR.stats, A = GR.acts, MET = GR.met;

// =====================================================================================================
// 1. 設定與存檔：開關記在設定裡；各地最後一次待在那裡的時間（只給「好久不見」用）
// =====================================================================================================
const SET = () => XX.hud && XX.hud.settings; Object.defineProperty(GR, 'on', { get: () => { const s = SET(); return !(s && s.greet === false); } });
GR.set = v => { const s = SET(); if (s) { s.greet = !!v; tryq(() => XX.save.set('settings', s)); } if (!v) GR.clearAll(); };
const AREAS = ['town', 'sect', 'city'], SEEN = {}; { const o = XX.save && XX.save.get('greet', null), t = o && typeof o === 'object' && o.seen; if (t && typeof t === 'object') for (const a of AREAS) if (Number.isFinite(t[a]) && t[a] > 0 && t[a] <= Date.now()) SEEN[a] = Math.floor(t[a]); }
const inTown = () => !!(W.town && W.town.isTown && W.town.isTown(P.x, P.z)), areaNow = () => XX.qingming && XX.qingming.inLower && XX.qingming.inLower() ? 'city' : inTown() ? 'town' : joined() && W.isSafe && W.isSafe(P.x, P.z) ? 'sect' : '';
let area = '', areaT = 0, longUntil = -1;
function areaTick() { const a = areaNow(), n = Date.now(); if (a && a !== area && SEEN[a] && n - SEEN[a] > CFG.back * 1000) longUntil = clock + CFG.news; area = a; if (a && !(n - SEEN[a] < 6e4)) { SEEN[a] = n; tryq(() => XX.save.set('greet', { v: 1, seen: SEEN })); } }

// =====================================================================================================
// 2. 交情：一個函式回答 0–3（1 熟識、2 交心、3 生死之交或道侶）。數值都是別人的，這裡只讀
// =====================================================================================================
const joined = () => !!tryq(() => TL().joined()), kid = () => !!XX.romance && !XX.romance.heroOk(), rom = id => !!id && !!XX.romance && XX.romance.ok(id);
// 煙雨鎮外來的人：路過的遊人與山上來的接引弟子；其餘住在鎮上的都是看著主角長大的
const OUTSIDE = GR.outside = new Set(['stroll1', 'stroll2', 'yunshang']); let TN = null;
function townNames() { if (TN) return TN; TN = new Map(); for (const r of W.town && W.town.npcs || []) TN.set(r.name, r); return TN; }
GR.folk = p => { const r = p.kind === 'town' || p.kind === 'townUp' ? p.o : townNames().get(p.name); return !!r && !OUTSIDE.has(r.id) || !!p.name && XX.bond && p.name === XX.bond.name(); };
const candOf = GR.cand = n => { if (!n) return null; if (XX.bond && n === XX.bond.name()) return 'bond'; const L = XX.daolv && XX.daolv.cands; if (L) for (const c of L) if (c.name === n) return c.id; return null; };
const step = v => v >= 75 ? 3 : v >= 45 ? 2 : v >= 20 ? 1 : 0;
GR.levelOf = q => {
  const p = typeof q === 'string' ? { name: q, kind: '' } : q, n = p.name; if (!n) return 0; const id = candOf(n); let l = GR.folk(p) ? 1 : 0;
  l = max(l, step(tryq(() => G().bond(n), 0) || 0)); if (id) { if (rom(id)) { if (XX.daolv.partner() === id) return 3; l = max(l, step(XX.daolv.aff(id))); } else { if (id === 'bond') l = max(l, step(tryq(() => { const s = XX.bond.state; return s.kid ? s.kid.aff : 0; }, 0))); l = min(l, id === 'bond' ? 3 : 2); } }      // 主角是孩子：道侶人選只是和善的大人
  return l;
};
GR.loving = p => { const id = candOf(p.name); if (!rom(id)) return false; const q = XX.daolv.partner(); return q ? q === id : GR.levelOf(p) >= 3 && step(XX.daolv.aff(id)) >= 3; };      // 已有道侶：情話只有道侶說

// =====================================================================================================
// 3. 說話的條件。台詞的 if 可以寫一個字、用 & 並列、前面加 ! 表示相反
// =====================================================================================================
const NEWS = GR.news = { win: -1e9, lose: -1e9, breakthrough: -1e9, newgear: -1e9, boss: -1e9, craft: -1e9, wed: -1e9 }; let clock = 0; const fresh = k => clock - NEWS[k] < CFG.news, tod = (a, b) => a <= b ? S.tod >= a && S.tod < b : S.tod >= a || S.tod < b, note = k => () => { NEWS[k] = clock; };
const wx = () => XX.atmo && XX.atmo.wx || {}, og = () => tryq(() => XX.hero.get().origin, '') || '', PL = XX.player;
const COND = GR.COND = {
  rain: () => !!(XX.town && XX.town.cfg && XX.town.cfg.drizzle && area === 'town') || wx().mode === 'rain', fog: () => wx().mode === 'fog' && (wx().haze || 0) > .75 && (tod(4, 8) || tod(18, 24)), mist: () => COND.fog(), cloudy: () => (wx().cover || 0) > .16, sunny: () => !COND.night() && (wx().cover || 0) < .08 && (wx().haze || 0) < .5, clear: () => COND.sunny(),
  dawn: () => tod(4.5, 7), morning: () => tod(6, 10.5), noon: () => tod(11, 13.5), afternoon: () => tod(13.5, 17), dusk: () => tod(17, 19.5), evening: () => tod(18, 21), night: () => tod(19.5, 4.8), late: () => tod(22.5, 4), day: () => tod(6, 18), meal: () => tod(6.5, 8) || tod(11, 13) || tod(17.5, 19),
  win: () => fresh('win'), lose: () => fresh('lose'), boss: () => fresh('boss'), breakthrough: () => fresh('breakthrough'), newgear: () => fresh('newgear'), craft: () => fresh('craft'), wed: () => fresh('wed'),
  hurt: () => PL.hpMax > 0 && PL.hp < PL.hpMax * .5, flying: () => clock - flewT < 25, running: () => hypot(P.vx || 0, P.vz || 0) > 5,
  boat: () => !!(XX.boat && XX.boat.have), home: () => tryq(() => XX.home.state().tier, 'cabin') !== 'cabin', beast: () => !!tryq(() => XX.home.state().beasts.length), longaway: () => clock < longUntil,
  sect: joined, joined, unjoined: () => !joined(), town: () => area === 'town', insect: () => area === 'sect', city: () => area === 'city', homecoming: () => joined() && area === 'town',
  partner: () => !!tryq(() => XX.daolv.partner()), single: () => !tryq(() => XX.daolv.partner()), child: kid, grown: () => !kid(), female: () => tryq(() => XX.hero.fmt('{他}'), '') === '她', male: () => !COND.female(), quest: () => thing(cur) !== '', news: () => fresh('win') || fresh('breakthrough') || fresh('boss'), follow: () => !!(cur && cur.o && cur.o.mate)
};
for (const o of ['genglu', 'biaoju', 'yaotang', 'yujia', 'dangpu', 'citang']) COND[o] = COND['origin_' + o] = () => og() === o;
let cur = null, flewT = -99;
const term = s => { const no = s[0] === '!', k = no ? s.slice(1) : s, f = Object.prototype.hasOwnProperty.call(COND, k) ? COND[k] : null; if (!f) { ST.unknown[k] = 1; return false; } return !!tryq(f, false) !== no; };
const holds = GR.holds = (s, p) => { if (!s) return true; if (typeof s === 'function') return !!tryq(() => s(p), false); cur = p || cur; const L = CUT[s] || (CUT[s] = String(s).split(/[&+,\s]+/).filter(Boolean)); for (const q of L) if (!term(q)) return false; return true; }, CUT = Object.create(null);
/** 這個人此刻真的有事找主角：'main' 主線等著他、'side' 有委託、'heart' 有心事、'beat' 青梅竹馬有話說；沒有就回空字串 */
function thing(p) {
  const n = p && p.name; if (!n) return ''; const g = G();
  if (p.kind === 'town' || p.kind === 'townUp') { const q = tryq(() => TL().quest()); if (q && !q.hidden && q.target && q.target.kind === 'npc' && q.target.id === p.o.id) return 'main'; }
  if (g && g.actives) for (const id of g.actives()) { const s = tryq(() => g.step(id)); if (s && s.npc && s.npc.split('@')[0] === n && s.k !== 'kill') return 'main'; }
  const id = candOf(n); if (id && id !== 'bond' && rom(id)) { const c = XX.daolv.state.c[id]; if (c && (c.ev | 0) < 3 && c.aff >= ((c.ev | 0) + 1) * 20 && (!XX.daolv.cands.find(q => q.id === id).sect || joined())) return 'heart'; }
  if (id === 'bond') { const b = XX.bond, q = kid() ? b.state.kid || { beat: 0 } : b.state, t = b.beats[q.beat | 0]; if (t && !q.act && !(kid() && !b.pals[t.id]) && !(t.town && joined()) && tryq(() => t.when(), false)) return 'beat'; }
  if (g && g.available && tryq(() => g.available().some(q => (typeof q.giver === 'string' ? q.giver : '').split('@')[0] === n), false)) return 'side'; return '';
}
GR.thing = thing;
XX.on('sparWin', note('win')); XX.on('rivalWin', note('win')); XX.on('sparLose', note('lose')); XX.on('bossEnd', (e, ok) => { if (ok) note(e && e.named ? 'win' : 'boss')(); });      // rivalBossEnd 輸贏、離場都會發，不能當成贏
 XX.on('breakthrough', (id, ok) => { if (ok) note('breakthrough')(); }); XX.on('craftDone', note('craft')); XX.on('daolvWed', note('wed'));
let gearK = null; const gearNow = () => { const g = tryq(() => TL().state.gear) || {}; let s = ''; for (const k in g) s += k + ':' + (g[k] && (g[k].uid || g[k].id) || '') + ';'; return s; }; XX.on('equipChanged', () => { const k = gearNow(); if (gearK !== null && k !== gearK && clock > 8) NEWS.newgear = clock; gearK = k; });

// =====================================================================================================
// 4. 台詞：這個人自己的優先，其次是身分相近的人共用的；用過的收起來，整份用完才重來
// =====================================================================================================
const DUMMY = { of: {}, kinds: { town_folk: { 1: ['吃過了沒？', '今天河水真清。', '走慢點，石板滑。'], 2: ['有空來坐坐，別老在外頭跑。'], 3: ['看見你，我心裡就踏實。'] }, sect_junior: { 1: ['{師兄}早。'], 2: ['今天的早課，你也去了吧？'], 3: ['有事儘管叫我。'] }, sect_senior: { 1: ['{師弟}，練功去？'], 2: ['氣息比上回穩了。'], 3: ['累了就歇一歇，不差這一天。'] }, elder: { 1: ['嗯。'], 2: ['路要一步一步走。'], 3: ['你來了，好。'] }, child: { 1: ['你要去哪裡？'], 2: ['陪我玩一下嘛！'], 3: ['我最喜歡跟你玩了！'] }, qz_folk: { 1: ['又見面了。'], 2: ['城裡有什麼要幫忙的，說一聲。'], 3: ['你一進城，我就聽說了。'] } } };
const LN = () => XX.greetLines || DUMMY, USED = GR.used = new Map();
const MERCH = /掌櫃|貨郎|果販|傘匠|賣|包子|朝奉|鐵匠|郎中|茶博士|跑堂|船家|行商|鋪/, SENIOR = /長老|掌門|峰主|真人|宗主|老祖/, SR = /師兄|師姐|執事|執劍|大師|內門|親傳|管事/;
const TRADE = { wash: 'wash', fish: 'boat', pole: 'boat', sit: 'tea' }, ROLES = { innkeeper: 'inn', smith: 'smith', doctor: 'doctor', merchant: 'merchant', tea: 'tea', pawn: 'pawn', priest: 'temple', farmer: 'farm', weaver: 'weaver', guard: 'guard', ferry: 'boat', master: 'dojo', escort: 'escort', kid: 'child', elder: 'elder', family: 'family' };
/** 可用的共用台詞，由最貼近的身分排到最寬的；檔案裡沒有的鍵會略過 */
GR.kindsOf = p => {
  if (p.kinds) return p.kinds; if (candOf(p.name) === 'bond') return p.kinds = ['none']; const K = [], n = p.name && XX.people && XX.people.of(p.name), t = p.title || n && n.title || '', r0 = p.kind === 'town' || p.kind === 'townUp' ? p.o : townNames().get(p.name), r = r0 && !OUTSIDE.has(r0.id) ? r0 : null;      // 外來的人不算老鄰居
  const kd = LN().kind && LN().kind[p.name]; for (let k = kd, i = 0; k && i < 5; k = (LN().next || EMPTY)[k], i++) if (!K.includes(k)) K.push(k); if (kd) return p.kinds = K;      // 台詞檔已經替這個人選好類
  if (r) {
    if (p.child || r.role === 'kid') K.push('town_child', 'child'); else { const tr = TRADE[r.anim] || ROLES[r.role] || (/洗/.test(t) ? 'wash' : /艄|船/.test(t) ? 'boat' : /更夫|提燈/.test(t) ? 'night' : /挑/.test(t) ? 'porter' : /書生|說書/.test(t) ? 'scholar' : /農/.test(t) ? 'farm' : /武館/.test(t) ? 'dojo' : /茶客|棋/.test(t) ? 'tea' : ''); if (tr) K.push('town_' + tr); if (r.night) K.push('town_night'); if (p.elder || /老|翁|叔|伯|公/.test(t)) K.push('town_elder'); if (MERCH.test(t)) K.push('town_merchant'); K.push(p.fem ? 'town_woman' : 'town_man', 'town_folk'); } }
  else if (p.child) K.push(n && n.area === 'sect' ? 'sect_child' : 'qz_child', 'child');
  else if (n && n.area === 'city' || !n && area === 'city' && !/宗|弟子|sect/.test(t + p.look0)) { if (MERCH.test(t)) K.push('qz_merchant'); if (p.elder) K.push('qz_elder'); K.push('qz_folk'); }
  else if (SENIOR.test(t) || p.senior || p.elder) K.push('elder', 'sect_senior'); else K.push(SR.test(t) ? 'sect_senior' : 'sect_junior'); return p.kinds = K;
};
const EMPTY = [], POOL = [], fill = GR.fill = (s, p) => {
  if (p && candOf(p.name) === 'bond') { const f = XX.bond.female(), b = XX.bond.state, h = PL.name || ''; s = s.split('{name}').join(b.sur + b.giv).split('{nick}').join('阿' + b.giv[0]).split('{T}').join(f ? '她' : '他').split('{哥}').join(f ? '師姐' : '師兄').split('{竹}').join(f ? '青梅' : '竹馬').split('{you}').join(h.length >= 2 ? '小' + h[h.length - 1] : '{小子}'); }
  if (s.indexOf('{') >= 0 && (LN().fill)) s = LN().fill(s, p, GR); if (XX.hero && XX.hero.fmt) s = XX.hero.fmt(s); return s.replace(/^「([\s\S]*)」$/, '$1');
};
const key = l => typeof l === 'string' ? l : l.join('|'), can = (l, p, sh) => { const k = key(l), N = LN().nokid; return !(N && N.has(k) && kid()) && !(sh && p.name && k.includes(p.name)); };      // 孩子不聽的話、共用台詞裡提到說話的人自己，都略過
function take(id, L) { let u = USED.get(id); if (!u) USED.set(id, u = { s: new Set(), last: '' }); let F = L.filter(l => !u.s.has(key(l))); if (!F.length) { for (const l of L) u.s.delete(key(l)); F = L.length > 1 ? L.filter(l => key(l) !== u.last) : L; } const l = F[(rnd() * F.length) | 0], k = key(l); u.s.add(k); u.last = k; return l; }
const left = (id, L) => { const u = USED.get(id); if (!u) return L.length; let n = 0; for (const l of L) if (!u.s.has(key(l))) n++; return n; };
function more(D, lv, love, p, sh) { const O = []; for (const m of D && D.more || EMPTY) { if (!m || !m.t || (m.lv || 1) > lv || m.love && !love || !can(m.t, p, sh) || !holds(m.if, p)) continue; O.push(m); } return O; }
/** 選一句；回傳 { t: ['…'], love } 或 null。主角是孩子、或對象不能談情時，情話整組不進來 */
GR.pickLine = (p, lv) => {
  const D = LN(), nm = p.name, id = candOf(nm), own = D.of[nm] || id && D.of[id === 'bond' && kid() && D.of.pal ? 'pal' : id === 'bond' && XX.bond.female() && D.of.bondf ? 'bondf' : id] || null, love = GR.loving(p); cur = p; if (XX.daolv && XX.daolv.partner() === id && id && !love) lv = min(lv, 2);
  const out = (l, lov, tag) => ({ t: (typeof l === 'string' ? [l] : l).map(s => fill(s, p)), love: !!lov, tag });
  // 眼前正有的事（受傷、破境、下雨、有事相求）：有新鮮的就常先說
  const M = more(own, lv, love, p), q = M.filter(m => /quest/.test(m.if || '')), ids = nm + '|m';
  if (q.length && left(ids, q.map(m => m.t)) && rnd() < .7) return out(take(ids, q.map(m => m.t)), 0, 'quest');
  const mt = M.map(m => m.t); if (mt.length && left(ids, mt) && rnd() < .5) { const l = take(ids, mt), m = M.find(m => m.t === l); return out(l, m && m.love, 'more'); }
  if (love && own && own.love && own.love.length && (rnd() < .5 || !own[3])) return out(take(nm + '|love', own.love), 1, 'love');
  // 自己的話用完之前，共用的只偶爾插一句
  let L = null, lk = ''; if (own) for (let k = lv; k > 0; k--) { const l = (own[k] || EMPTY).filter(q => can(q, p)); if (l.length && (!L || !left(lk, L) && left(nm + '|' + k, l))) { L = l; lk = nm + '|' + k; } }      // 這一級說完了，先說低一級沒說過的
  if (L && left(lk, L) && rnd() < .8) return out(take(lk, L), 0, 'own');
  POOL.length = 0; for (const k of GR.kindsOf(p)) { const K = D.kinds[k]; if (!K) continue; const mk = more(K, lv, 0, p, 1).map(m => m.t), kl = (K[lv] && K[lv].length ? K[lv] : K[lv - 1] || K[1] || EMPTY).filter(q => can(q, p, 1)); if (mk.length && left('k:' + k + ':m', mk)) POOL.push(['k:' + k + ':m', mk]); if (kl.length) POOL.push(['k:' + k + ':' + lv, kl]); }
  const FR = POOL.filter(q => left(q[0], q[1])), c = FR.length ? FR[min(FR.length - 1, (rnd() * rnd() * FR.length * 1.4) | 0)] : L ? null : POOL[(rnd() * POOL.length) | 0]; if (c) return out(take(c[0], c[1]), 0, c[0]); return L ? out(take(lk, L), 0, 'own') : null;
};

// =====================================================================================================
// 5. 動作：借用人物原有的（46 的編號）；青州那套人偶另烘揮手、拱手、點頭三式
// =====================================================================================================
const AN = { nod: 16, wave: 4, fist: 30, talk: 2, idle: 0, walk: 1 }, LEN = { nod: 1.15, wave: 1.7, fist: 1.9 };
{
  const LIFE = XX.qzLife, MO = LIFE && LIFE.motion, SETS = R.poseSets; if (MO && SETS && SETS.M && R.poseOne && !SETS.M.wave && MO.rows() + 140 <= tryq(() => gl.getParameter(gl.MAX_TEXTURE_SIZE), 4096)) {      // 動作表的列數不能超過顯示卡的貼圖上限；裝不下就只轉身、轉頭

    const { BN, RIGS } = LIFE.fig, C = MO.CLIPS, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, reg = (n, c) => { C[n] = c; MO.reserveClip(n); return n; }; Object.assign(R.poseOne, { wave: 1, fist: 1, nod: 1 });
    for (const [id, rg] of [['M', RIGS.M], ['F', RIGS.F], ['K', RIGS.K]]) {
      const up = id === 'K' ? .34 : id === 'F' ? .17 : .22, env = q => sst(0, .17, q) * sst(1, .82, q);
      SETS[id].wave = reg('rxGrWv' + id, { R: rg, n: 20, dur: LEN.wave, fn(c, q) { const e = env(q); c.head = [-.03 * e, 0, .07 * e]; c.turn = -.05 * e; }, arms: (k, q, s, r, Q) => { if (k > 0) return {}; const e = env(q), w = sin(q * TAU * 3.5) * e; return { hand: Q.at(BN.chest, [-mix(.225, .27 + .075 * w, e) * s, r.shY + mix(-.47, up, e) * s, mix(.05, .13, e) * s]), pole: [-.8, mix(-.3, -.75, e), mix(-.7, -.05, e)], up: [mix(0, -.12 - .35 * w, e), mix(-1, 1, e), .12], fwd: [mix(1, 0, e), 0, mix(0, 1, e)] }; } });
      SETS[id].fist = reg('rxGrFs' + id, { R: rg, n: 14, dur: LEN.fist, fn(c, q) { const e = env(q), b = sst(.18, .42, q) * sst(.95, .66, q); c.lean = .30 * b; c.head = [.12 * b, 0, 0]; }, arms: (k, q, s, r, Q) => { const e = env(q); return { hand: Q.at(BN.chest, [k * mix(.215, .028, e) * s, r.shY + mix(-.47, -.13, e) * s, mix(.05, .29, e) * s]), pole: [k * .8, -.6, -.15], up: [-k * mix(0, .8, e), mix(-1, .25, e), .25], fwd: [0, .2, 1] }; } });
      SETS[id].nod = reg('rxGrNd' + id, { R: rg, n: 8, dur: LEN.nod, fn(c, q) { c.head = [.30 * sin(PI * clamp(q * 2, 0, 1)) + .14 * sin(PI * clamp(q * 2 - 1, 0, 1)), 0, 0]; } });
    }
    SETS.M.talk = 'talk'; SETS.F.talk = 'ladytalk';
  }
}
const inSect = n => { const q = XX.people && XX.people.of(n); return !q || q.area === 'sect'; }, still = p => p.fixed || p.sit || p.boat, plain = p => !p.life || !p.carry && !p.load;
function gestureOf(p, lv, love) {
  if (still(p) || p.load) return ''; if (p.child) return 'wave'; const K = GR.kindsOf(p)[0] || ''; if (love) return rnd() < .6 ? 'wave' : 'nod'; if (p.elder || p.senior) return lv >= 3 && rnd() < .35 ? 'wave' : 'nod'; if (p.life && !plain(p)) return '';
  if (/^sect|^elder/.test(K) || K === 'none' && !GR.folk(p) && inSect(p.name) || p.cls === 'martial' || p.cls === 'cultivator') return lv >= 3 ? rnd() < .55 ? 'wave' : 'nod' : rnd() < .6 ? 'fist' : 'nod'; return rnd() < (lv > 1 ? .7 : .5) ? 'wave' : 'nod';
}

// =====================================================================================================
// 6. 借一個人：轉身 →（走近）→ 招呼、說話 → 走回去、轉回去 → 放手
// =====================================================================================================
const PT = { x: 0, y: 0, z: 0, yaw: 0 }, inRoom = () => !!(XX.interior && XX.interior.active), pos = (p, q) => { if (p.rx) { q.x = p.rx.x; q.y = p.rx.y; q.z = p.rx.z; q.yaw = p.rx.yaw; } else p.A.pos(p, q); return q; };
const roomMan = p => p.o && p.o.interior ? XX.interior.people.find(n => n.fig === p.o) || null : null;
function ready(p) {
  if (p.st !== 'idle' || p.rx || p.gr) return false; const o = p.o; if (p.o && o.interior) return !o.dead && !o.hide0 && (o._v2 || o.figB != null) && !(o.mv > .05) && !(XX.fine && XX.fine.busy); if (p.kind === 'fig' && o.mate) return !o.dead && !o.hide0; if (!p.A.alive(p) || !p.A.ready(p)) return false;
  if (p.kind === 'fig' && (o.rx || o.aggro || o.lover || o.hp > 0 && o.rival || o.dieT > 0 || o.state && !/^(idle|guard|)$/.test(o.state) || /^(kneel|dual|meditate|sleep|lie|cheer|bow)$/.test(o.pose || ''))) return false;
  if (p.life && p.a && (p.a.lead || p.chase)) return false; return true;
}
const bakedH = p => { const b = XX.figBridge && p.kind !== 'crowd' ? XX.figBridge.recs.get(p.o) : null, F = XX.route && XX.route.build && XX.route.build.fig, id = b ? b.id : p.kind === 'crowd' ? XX.route.build.crowd[p.o] : p.o && p.o.figB, f = F && id != null ? F.get(id) : null, L = f && f.fk && XX.figKit && XX.figKit.baked[f.fk.key]; return L && L.S ? L.S.H * (f.scale || 1) : 0; };
function heightOf(p) { let h; if (p.life && p.a) { const g = XX.qzLife.fig.ARCH[p.a.key]; h = g.R.top * p.sc; } else h = bakedH(p) || (p.child ? 1.25 : 1.74 * (p.sc || 1)); if (p.sit || p.a && /wash|fish/.test(p.a.key)) h *= .76; if (p.fixed && p.o.anim === 'wash') h = 1.12; return h + .06 + (/hat|douli|umbrella/.test(p.look0) ? .12 : 0); }
const animNow = p => { if (p.life) return 0; if (p.kind === 'crowd') { const b = XX.route.build, f = b.fig.get(b.crowd[p.o]); return f ? f.anim | 0 : 0; } const r = XX.figBridge && XX.figBridge.recs.get(p.o); return r && r.sp ? r.sp.anim | 0 : p.o._an > 0 ? p.o._an : 0; };
function hold(a) {
  const p = a.p, o = p.o; if (a.took || a.bare) return; if (p.kind === 'fig' && o.mate) { a.bare = true; return; } p.A.pos(p, PT); const q = p.grx || (p.grx = { x: 0, y: 0, z: 0, yaw: 0, head: 0, pose: 'idle', an: null, senior: false, glow: null, eye: [0, 0, 0], look: true, say: false });
  q.x = a.hx = PT.x; q.y = a.hy = PT.y; q.z = a.hz = PT.z; q.yaw = a.hyaw = PT.yaw; q.head = 0; q.pose = 'idle'; q.say = false; a.an0 = animNow(p); if (a.an0 === 1 || a.an0 === 19 || a.an0 > 32) a.an0 = 0; q.an = p.life ? null : a.an0; p.rx = q; p.A.take(p); a.took = true; const m = a.room = roomMan(p); if (m) m.busyT = 30;
}
function release(a) {
  const p = a.p, i = A.indexOf(a); if (i >= 0) A.splice(i, 1); p.gr = null; if (a.b) B.end(a.b); a.b = null; unseen(a); if (a.room) a.room.busyT = .3; if (!a.took) return; a.took = false; const q = p.rx;
  if (q === p.grx) { try { if (p.kind === 'town' || p.kind === 'townUp') { const s = XX.town.folkPose(p.o); if (s && !p.boat && !p.fixed) s.yaw = q.yaw; } p.A.give(p); } catch (e) { XX.logErr('greet.give', e); } if (p.o && p.o.rx === q) p.o.rx = null; p.rx = null; }      // 鎮民自己會慢慢轉回原來的方向
}
/** 紙條幾乎沒讓人看見（轉開鏡頭、被東西擋住）：不算招呼過，過一會兒再說 */
function unseen(a) { if (a.nod || a.bare || !a.lines.length || a.dr < .5 || a.vis >= .6) return; const m = MET.get(a.p.name); if (m) { m.left = true; m.t = clock - CFG.again + 20; } gapT = min(gapT, clock + 3); ST.lost = (ST.lost | 0) + 1; }
GR.clearAll = () => { while (A.length) release(A[A.length - 1]); B.clear(); };
/** 讓一個人打招呼；o = { lv, lines:[…], love, nod（只點頭）, bare（不停下，只出紙條）} */
GR.start = (p, o) => { o = o || {}; if (p.gr) release(p.gr); const lv = o.lv || GR.levelOf(p) || 1, a = { p, lv, vis: 0, dr: 0, lines: o.lines || EMPTY, i: 0, st: 'turn', t: 0, gt: 0, ges: o.ges != null ? o.ges : o.nod ? (still(p) || p.load || p.life && !plain(p) ? '' : 'nod') : gestureOf(p, lv, o.love), love: !!o.love, nod: !!o.nod, bare: !!o.bare, took: false, b: null, moved: 0, room: null }; p.gr = a; A.push(a); if (!a.bare) hold(a); if (!o.nod) ST.said++; else ST.nods++; return a; };
const setP = (a, k) => { const p = a.p, q = p.rx; if (!a.took) return; q.pose = k; if (!p.life) q.an = k === 'idle' ? (a.moved > .1 ? 0 : a.an0) : AN[k]; };
const go = (a, s) => { a.st = s; a.t = 0; };
function walkTo(a, x, z, dt) {      // 一步；走不過去回傳 false
  const q = a.p.rx, dx = x - q.x, dz = z - q.z, d = hypot(dx, dz), st = min(d, dt * (a.p.elder ? .8 : a.p.child ? 1.6 : 1.25)); if (d < .04) return false; const w = atan2(dx, dz), l = max(st, min(.45, d)), g0 = R.walk(q.x + sin(w) * l, q.z + cos(w) * l, q.y, max(l, .3)); if (g0 !== g0) return false;
  const nx = q.x + sin(w) * st, nz = q.z + cos(w) * st, g = R.walk(nx, nz, q.y, .3); if (g !== g) return false; q.x = nx; q.z = nz; q.y += clamp(g - q.y, -4 * dt, 4 * dt); q.yaw += clamp(angd(w, q.yaw), -6 * dt, 6 * dt); setP(a, 'walk'); return true;
}
function face(a, dt, want) {
  const p = a.p, q = p.rx, w = atan2(P.x - q.x, P.z - q.z), d = angd(w, q.yaw), lim = a.lv < 2 && !a.near ? .8 : want == null ? .06 : want, rate = (p.elder ? 2.2 : 3.4) * dt; let e = 0; if (!still(p) && abs(d) > lim) { e = d - lim * Math.sign(d); q.yaw += clamp(e * min(1, dt * 6), -rate, rate); }
  const h = clamp(angd(w, q.yaw), -1, 1); q.head += (h - q.head) * min(1, dt * 7); const dip = a.dip || 0; q.eye[0] = P.x; q.eye[1] = P.y + (HERO && HERO.height || 1.69) * .925 - dip; q.eye[2] = P.z; return abs(d);
}
const calmStop = () => XX.state !== 'play' || PL.dead || XX.fight && XX.fight.on || !GR.on;
function drive(a, dt) {
  const p = a.p; if (p.st !== 'idle') { release(a); return; } if (p.kind === 'fig' && !p.o.interior ? !p.A.alive(p) : p.o && p.o.dead) { release(a); return; } a.t += dt; const q = pos(p, PT), dx = P.x - q.x, dz = P.z - q.z, d = hypot(dx, dz);
  if (a.b && a.b.done) { a.b = null; a.i++; if (a.st === 'speak') go(a, a.i < a.lines.length ? 'gap' : 'end'); }
  if (a.st !== 'back' && a.st !== 'end' && (calmStop() || d > (a.lv > 2 ? 19 : 15) || abs(P.y - q.y) > 7)) { if (a.b) B.end(a.b); a.i = a.lines.length; go(a, 'end'); }
  if (a.took) { a.dip = a.ges === 'nod' && a.st === 'speak' && a.gt > 0 && a.gt < LEN.nod ? .85 * max(0, sin(a.gt / LEN.nod * TAU * 1.5 - .4)) : 0; p.rx.say = !!(a.b && a.b.n > 0 && a.b.n < a.b.text.length); }
  switch (a.st) {
    case 'turn': { const w = a.took ? face(a, dt) : 0; if (a.t < .25 || a.took && !still(p) && w > (a.lv < 2 ? .95 : .45) && a.t < 1.1) break; if (a.took && a.lv >= 3 && !a.nod && !still(p) && !p.load && p.kind !== 'crowd' && !p.o.interior && !p.o.walker && d > 3.6) { R.treeCache(); go(a, 'step'); } else go(a, 'speak'); break; }
    case 'step': { const go1 = d > 2.7 && a.moved < CFG.step && a.t < 2.6; if (go1) { const x = q.x, z = q.z, r = p.rx; if (walkTo(a, P.x, P.z, dt)) { a.moved += hypot(r.x - x, r.z - z); const h = clamp(angd(atan2(dx, dz), r.yaw), -1, 1); r.head += (h - r.head) * min(1, dt * 7); break; } } setP(a, 'idle'); go(a, 'speak'); break; }
    case 'speak': {
      if (a.took) face(a, dt); a.gt += dt; if (a.t <= dt * 1.5) { if (a.lines.length && !a.b) { const l = a.lines[a.i]; a.b = B.say({ name: p.name, text: l, love: a.love, by: a, h: () => a.h || (a.h = heightOf(p)), at: v => pos(p, v) }); if (!a.b) { go(a, 'end'); break; } } if (a.ges && a.i === 0) { a.gt = 0; setP(a, a.ges); a.gon = true; } }
      if (a.gon && a.gt > LEN[a.ges]) { a.gon = false; setP(a, a.b && a.b.t < a.b.text.length / 16 && plain(p) && a.lv > 1 && !still(p) && !p.carry ? 'talk' : 'idle'); a.tk = true; } if (a.tk && (!a.b || a.b.t > a.b.text.length / 12 + .4)) { a.tk = false; setP(a, 'idle'); }
      if (!a.lines.length && a.t > (a.ges ? LEN[a.ges] : 1.3)) go(a, 'end'); break; }
    case 'gap': if (a.took) face(a, dt); if (a.t > .75) { go(a, 'speak'); a.t = 0; const l = a.lines[a.i]; a.b = B.say({ name: p.name, text: l, love: a.love, by: a, h: () => a.h || (a.h = heightOf(p)), at: v => pos(p, v) }); a.t = dt * 2; if (!a.b) go(a, 'end'); } break;
    case 'end': if (!a.took) { if (!a.b) release(a); break; } if (!a.b) a.t += dt; face(a, dt); if (a.t < (a.nod ? .3 : .8)) break; setP(a, 'idle'); go(a, 'back'); break;
    case 'back': {
      const r = p.rx; if (p.kind === 'fig') { a.hx = p.o.x; a.hy = p.o.y; a.hz = p.o.z; a.hyaw = p.o.yaw; } const u = hypot(a.hx - r.x, a.hz - r.z); r.head -= r.head * min(1, dt * 5); r.look = false; if (u > .05) { if (walkTo(a, a.hx, a.hz, dt) && a.t < 5) break; if (a.t < 6 && u > .3) { r.x += (a.hx - r.x) / u * dt; r.z += (a.hz - r.z) / u * dt; break; } r.x = a.hx; r.z = a.hz; r.y = a.hy; } a.moved = 0; setP(a, 'idle');
      if (p.kind === 'town' || p.kind === 'townUp') { release(a); return; } const e = angd(a.hyaw, r.yaw); r.yaw += clamp(e * min(1, dt * 5) + Math.sign(e) * min(abs(e), dt * .12), -3 * dt, 3 * dt); if (abs(e) < .03 && abs(r.head) < .06 || a.t > 9) release(a); return; }
  }
  if (a.took) { p.rx.look = true; if (a.st === 'end') p.rx.look = a.t < .7; p.A.apply(p, dt); }
}

// =====================================================================================================
// 7. 每幀：沒有人說話時只有一個計時器；每秒兩三次看身邊十來公尺的人，隔十幾秒才開口一次
// =====================================================================================================
let scanT = 0, gapT = 6, nodT = 0, markT = 9, first = true; const RIDE = () => { const b = XX.boat; return !!(b && (b.film || b.aboard)) || !!P.onRaft; };
/** 主角此刻能不能被打招呼；回傳原因，'' = 可以 */
GR.why = () => {
  if (!GR.on) return 'off'; if (XX.state !== 'play') return XX.state; if (PL.dead) return 'dead'; if (XX.fight && XX.fight.on) return 'fight'; const U = XX.ui; if (U && (U.talkOpen && U.talkOpen() || U.isOpen && U.isOpen())) return 'menu'; if (document.querySelector('#xhCards.on')) return 'cards'; if (tryq(() => XX.route.life.duel())) return 'duel'; const g = G(); if (g && (g.fight || g.run)) return 'scene';
  if (XX.lovers && XX.lovers.scene || XX.cam && XX.cam.staged) return 'scene'; if (tryq(() => XX.playerFx.isMeditating())) return 'meditate'; if (RIDE()) return 'boat'; if (P.dodge > 0 || P.atk > 0) return 'busy'; if (P.fly && (P.y - tryq(() => XX.groundY(P.x, P.z, P.y), P.y) > 5 || hypot(P.vx || 0, P.vz || 0) > 7)) return 'fly'; if (P.swim) return 'swim'; if (hypot(P.vx || 0, P.vz || 0) > CFG.v[3]) return 'fast'; return '';
};
const seen = (x, y, z) => { const s = XX.solid; if (!s || !s.blocked || inRoom()) return true; const dx = P.x - x, dz = P.z - z; for (let k = 1; k < 5; k++) { const t = k / 5; if (s.blocked(x + dx * t, z + dz * t, y + (P.y - y) * t + 1.15, .1)) return false; } return true; };
GR.sees = seen;
function gather(L) { const F = XX.enemySys.figures; if (inRoom()) { L.length = 0; for (const o of F) if (o.interior && (o.name || o.who) && !o.dead && !o.lover && abs(o.x - P.x) < CFG.near && abs(o.z - P.z) < CFG.near) { const p = R.figOf(o); p.x = o.x; p.y = o.y; p.z = o.z; L.push(p); } return; } const n = R.cfg.near; R.cfg.near = CFG.near; try { R.gather(L); } finally { R.cfg.near = n; } }
const metOf = p => { let m = MET.get(p.name); if (!m) MET.set(p.name, m = { t: -1e9, left: true, nod: -1e9, p }); m.p = p; return m; };
/** 這個人的頭此刻在畫面裡、鏡頭看得到、旁邊也放得下紙條嗎；看不到的人先不開口，也不算見過 */
const HP = { x: 0, y: 0, z: 0 }, onView = GR.onView = (p, q) => { if (!B.room) return true; HP.x = q.x; HP.y = q.y + heightOf(p); HP.z = q.z; return B.room(HP.x, HP.y, HP.z); };
/** 見過面的人：離開二十五公尺、又過了四分鐘，才算下一次見面 */
function parted() { for (const m of MET.values()) { if (m.left) continue; const p = m.p, ok = p.kind === 'crowd' || p.kind === 'fig' ? tryq(() => p.A.alive(p), false) : true; if (!ok) { m.left = true; continue; } p.A.pos(p, PT); if (hypot(PT.x - P.x, PT.z - P.z) > CFG.away || abs(PT.y - P.y) > 30) m.left = true; } }
function scan() {
  ST.scans++; parted(); if (GR.why()) return; const L = GR.list, talk = clock >= gapT && B.live < B.cfg.max, nod = clock >= nodT; if (!talk && !nod) return; gather(L); const v = hypot(P.vx || 0, P.vz || 0); let best = null, bs = -1e9, bl = 0, wave = null;
  for (let i = 0; i < L.length; i++) {
    const p = L[i]; if (!p.name || !ready(p)) continue; const m = metOf(p); if (!m.left || clock - m.t < CFG.again) continue; const lv = GR.levelOf(p); if (!lv) continue; p.A.pos(p, PT); const dx = PT.x - P.x, dz = PT.z - P.z, d = hypot(dx, dz); if (d > (lv < 3 && (p.boat || p.fixed && /wash|fish|pole/.test(p.o.anim || '')) ? CFG.water : CFG.r[lv]) || d < .5 || abs(PT.y - P.y) > 3.2 || v > CFG.v[lv]) continue;
    if (v > 1.5) { const f = (dx * P.vx + dz * P.vz) / v, sd = abs(dx * P.vz - dz * P.vx) / v; if (f < v * 1.6 - 3.5 + sd * .8) continue; }      // 正要從旁邊走過去：話還沒說完人就在畫面外了，不如不說
    const s = lv * 3 - d * .35 - (v > 3 && (dx * P.vx + dz * P.vz) < 0 ? 2.5 : 0) + (lv > 1 && thing(p) ? 2 : 0) + p.seed; if (s > bs && talk) { if (clock - m.nod > 45 && seen(PT.x, PT.y, PT.z) && onView(p, PT)) { best = p; bs = s; bl = lv; } } else if (!talk && nod && lv < 2 && d < 5 && clock - m.nod > CFG.nodAgain && !still(p) && !p.o.walker && seen(PT.x, PT.y, PT.z) && onView(p, PT)) wave = p;
  }
  if (best) { greet(best, bl); return; } if (wave && A.length < 4 && rnd() < .5) { metOf(wave).nod = clock; nodT = clock + 4 + rnd() * 4; GR.start(wave, { lv: 1, nod: true }); }
}
function greet(p, lv) {
  const m = metOf(p); if (lv < 2 && !first && rnd() > CFG.chance1 && !still(p)) { m.t = clock - CFG.again + 45; m.left = true; m.nod = clock; nodT = clock + 4; GR.start(p, { lv: 1, nod: true }); return; }      // 只是熟識的人，有時點個頭就過去了
  const l = GR.pickLine(p, lv); m.t = clock; m.left = false; if (!l || !l.t.length) return; first = false; gapT = clock + CFG.gap + rnd() * 4 + (l.t.length - 1) * 4; GR.last = { name: p.name, lv, line: l.t, tag: l.tag, love: l.love }; GR.start(p, { lv, lines: l.t, love: l.love });
}
GR.greet = greet;
/** 身邊同行的人：隔好幾分鐘才說一句 */
function remark() {
  markT = clock + CFG.remark[0] + rnd() * (CFG.remark[1] - CFG.remark[0]); const L = G() && G().mates; if (!L || !L.length || GR.why() || clock < gapT || B.live) { markT = min(markT, clock + 20); return; } const o = L[(rnd() * L.length) | 0], lv = max(1, GR.levelOf({ name: o.name, kind: '' })); if (o.dead || o.hide || o.tgt || hypot(o.x - P.x, o.z - P.z) > 9) return;
  const p = R.figOf(o); if (p.gr || p.rx) return; if (!onView(p, o)) { markT = clock + 8; return; } const l = GR.pickLine(p, lv); if (!l) return; gapT = clock + CFG.gap; GR.last = { name: p.name, lv, line: l.t.slice(0, 1), tag: 'remark', love: l.love }; GR.start(p, { lv, lines: l.t.slice(0, 1), love: l.love, bare: true, ges: '' });
}
GR.remark = () => { markT = 0; };
function tick(dt) {
  if (XX.state !== 'play') { if (A.length || B.live) GR.clearAll(); return; } if (!(dt > 0)) return; dt = min(dt, .1); clock += dt; GR.clock = clock; if (P.fly) flewT = clock;
  if (A.length || B.live) { const t0 = performance.now(); B.tick(dt); for (let i = A.length - 1; i >= 0; i--) { const a = A[i]; if (a) try { drive(a, dt); } catch (e) { XX.logErr('greet.drive', e); release(a); } } ST.js += (performance.now() - t0 - ST.js) * .05; }
  if ((scanT -= dt) > 0) return; scanT = 1 / CFG.hz; if ((areaT -= scanT) <= 0) { areaT = 2; areaTick(); } if (clock > markT) remark(); scan();
}
GR.tick = tick; GR.reset = () => { GR.clearAll(); MET.clear(); USED.clear(); gapT = nodT = clock; first = true; for (const k in NEWS) NEWS[k] = -1e9; longUntil = -1; };
GR.ready = () => { gapT = nodT = clock; };
XX.on('state', s => { if (s !== 'play' && (A.length || B.live)) GR.clearAll(); if (s === 'title') { MET.clear(); USED.clear(); } });      // 對話、選單一開，立刻放手，讓原來的模組接著用這個人
XX.on('heroCommit', () => GR.clearAll());
XX.onReady(() => {
  if (!XX.greetBubble) return; B = XX.greetBubble;
  XX.reg('tick', tick, 'greet:tick'); gearK = gearNow();
  // 設定：暫停選單「指引」下面多一列
  const h = document.querySelector('#xhPause [data-r=h]'); if (h && SET()) {
    const r = document.createElement('div'); r.className = 'xh-row'; r.dataset.r = 'gr'; r.title = '交情夠的人看見你會自己打招呼、說兩句話'; r.innerHTML = '<span>熟人主動招呼</span><div class="xh-seg"><button type="button">開</button><button type="button">關</button></div>'; h.after(r); const [a, b] = r.querySelectorAll('button'), sync = () => { a.classList.toggle('on', GR.on); b.classList.toggle('on', !GR.on); };
    for (const [e, v] of [[a, true], [b, false]]) e.addEventListener('click', ev => { ev.stopPropagation(); e.blur(); GR.set(v); sync(); }); XX.on('state', sync); sync();
  }
}, 'greet');
