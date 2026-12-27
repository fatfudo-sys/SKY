// 99-zs-shifu-1-core.js — 師父系統的底：存檔、認師父、站在哪裡、對話、改選一次、傳音叫人、大典的流程（演出由別的檔掛上來）、絕學登記、試招場地、血條旁的印、除錯
//   說明與給其他檔案的介面：docs/modules/shifu.md。規畫：docs/design/MASTER_PLAN.md。台詞：99-zs-shifu-5-lines.js（XX.shifuLines）
//   API XX.shifu { state, id(), name(), who, tea, staging, need(), post(k), prio(k), dialog(k), choose(bid), change(k), drink(), scene(name, fn), run(name, o), arts, trial, seal, call, news, debug }
//   主角的師父以 ch1.master 為準（88-ch1-story.js）；這裡的 m 只記「上次看到的」。大典只存在記憶體：重新載入、死亡、離開都不會鎖住人，沒喝到的茶改走補茶。
const XX = window.XX; if (!XX || !XX.game) return;
const C1 = XX.ch1, TL = XX.townLife, C = XX.combat, PL = XX.player, P = S.player; if (!C1 || !C1.takeMaster || !TL || !C) { XX.logErr('shifu', new Error('ch1 / townLife / combat missing — shifu disabled')); return; }
const hyp = Math.hypot, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, tryq = (f, d) => { try { return f(); } catch (e) { return d; } }, isO = o => !!o && typeof o === 'object' && !Array.isArray(o);
const L = () => XX.shifuLines, fmt = s => XX.hero && XX.hero.fmt ? XX.hero.fmt(s) : s, kid = () => !!tryq(() => XX.heroIsChild()), toast = m => { try { XX.ui.toast(fmt(m)); } catch (e) { /* hud */ } };
for (const e of ['shifuState', 'shifuCall', 'shifuChange', 'shifuTea', 'shifuArt', 'shifuScene', 'shifuTrial']) if (XX.EVENTS && XX.EVENTS.indexOf(e) < 0) XX.EVENTS.push(e);

// =====================================================================================================
// 1. 三位師父與站位。站位都實地量過（tools/test-shifu.mjs 的 post 一段會再量）：平地、四周空、離別的互動點 3 公尺以上
// =====================================================================================================
const IDS = ['yunlan', 'xuanshuang', 'chiyang'];
const WHO = {
  yunlan: { id: 'yunlan', bid: 'branch_yunlan', ch: '嵐', name: '雲嵐真人', title: '雲夢宗主', short: '掌門', art: '留白', look: 'man,old,white,gold,topknot', col: '#cfe0ea', way: '招式落墨，三滴成圈。圈裡的敵人變慢，你少受傷。', fit: '穩紮穩打的人', guard: '最穩，失敗找回最多', save: '一道墨牆擋在你前面', token: ['sf_yan', '缺角的硯'] },
  xuanshuang: { id: 'xuanshuang', bid: 'branch_xuanshuang', ch: '霜', name: '玄霜仙子', title: '劍峰峰主', short: '劍峰', art: '聽劍', look: 'woman,white,silver,sword', col: '#a9dcff', way: '閃過攻擊，下一擊必定暴擊，帶出霜劍。', fit: '喜歡抓時機的人', guard: '做得好，加成最高', save: '一劍凍住全場，換你還手', token: ['sf_sui', '無字劍穗'] },
  chiyang: { id: 'chiyang', bid: 'branch_chiyang', ch: '陽', name: '赤陽長老', title: '丹器峰峰主', short: '丹器峰', art: '不滅爐', look: 'man,big,red,sword', col: '#ff9a4a', way: '越打越熱，火旺時更痛，滿了就炸開。', fit: '喜歡一直進攻的人', guard: '敢拖到最後，有額外修為', save: '炸開敵人，替你補血', token: ['sf_shan', '燒焦的蒲扇'] }
};
const idOf = b => { for (const k of IDS) if (b === k || WHO[k].bid === b || WHO[k].name === b) return k; return null; };
const TOWER = { yunlan: { x: -215, z: -24, yaw: PI / 2 }, xuanshuang: { x: -216.5, z: -20.5, yaw: PI * .65 }, chiyang: { x: -216.5, z: -27.5, yaw: PI * .35 } };
const POST = { yunlan: { x: -10, z: 3, yaw: 2.55 }, xuanshuang: { x: 118, z: 28, yaw: -.59 }, chiyang: { x: -21, z: -17, yaw: 1.34 } };      // 大殿前、萬劍碑旁、丹房外
const TEA = { x: -1, z: -9.5, yaw: PI, hero: { x: -1, z: -12.2, yaw: 0 }, c: { x: -1, z: -12 }, r: 7 };      // 敬茶的地方：背後是香爐與大殿；等你敬茶的師父也站在這裡
const YARD = { x: -2, z: -25, yaw: 0, r: 9, dummies: [{ x: -5.2, z: -20.6 }, { x: -2, z: -19.4 }, { x: 1.2, z: -20.6 }] };      // 試招：廣場南半邊
const HOLD = {};                          // 演出中借去別處站的師父
const joined = () => !!tryq(() => TL.joined()), chap = () => C1.state.chapter | 0, own = () => idOf(C1.state.master);
const where = k => { if (chap() <= 30 || !own()) return 'tower'; return k === own() && !Z().tea ? 'tea' : 'post'; };
const post = k => HOLD[k] || (where(k) === 'tower' ? TOWER[k] : where(k) === 'tea' ? TEA : POST[k]);
const prio = k => chap() === 30 || chap() > 30 && !own() ? 1.4 : chap() < 30 ? .2 : k === own() ? 1.6 : .6;

// =====================================================================================================
// 2. 存檔（鍵 shifu，小於 2 KB）。整份欄位一次定好，後面幾批只填值
// =====================================================================================================
const KEY = 'shifu', int = (v, a, b) => clamp(Math.floor(Number.isFinite(+v) ? +v : 0), a, b), str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const flat = (o, n) => { const r = {}; let c = 0; if (isO(o)) for (const k in o) if (c < n && k.length < 24 && (typeof o[k] === 'number' && isFinite(o[k]) || typeof o[k] === 'string' && o[k].length < 40)) { r[k] = o[k]; c++; } return r; };
const blank = () => ({ v: 1, m: null, tea: 0, redo: 0, arts: { yunlan: 0, xuanshuang: 0, chiyang: 0 }, on: 'yunlan', off: 0, task: null, kept: {}, done: 0, les: 0, guard: null, saveT: 0, foe: '', hear: {}, ans: {}, out: 0, gifts: 0, yf: 0, say: [] });
function fix(o) {
  const b = blank(); if (!isO(o)) return b;
  b.m = IDS.includes(o.m) ? o.m : null; b.tea = int(o.tea, 0, 2); b.redo = int(o.redo, 0, 1); if (isO(o.arts)) for (const k of IDS) b.arts[k] = int(o.arts[k], 0, 3); b.on = IDS.includes(o.on) ? o.on : b.m || 'yunlan'; b.off = int(o.off, 0, 1);
  b.task = isO(o.task) && typeof o.task.id === 'string' ? { id: str(o.task.id, 24), n: int(o.task.n, 0, 1e6) } : null; b.kept = flat(o.kept, 3); b.done = int(o.done, 0, 1e4); b.les = int(o.les, 0, 255);
  b.guard = isO(o.guard) && typeof o.guard.id === 'string' ? { id: str(o.guard.id, 12), grade: int(o.guard.grade, 0, 3), plus: int(o.guard.plus, 0, 1) } : null; b.saveT = clamp(+o.saveT || 0, 0, 720); b.foe = str(o.foe, 20);
  b.hear = flat(o.hear, 40); b.ans = flat(o.ans, 40); b.out = int(o.out, 0, 9); b.gifts = int(o.gifts, 0, 15); b.yf = int(o.yf, 0, 1); b.say = Array.isArray(o.say) ? o.say.filter(s => typeof s === 'string' && s.length < 40).slice(-20) : [];
  return b;
}
let st = null, seen = {};
/** 現在的狀態；換角色、讀雲端、清檔都會換掉存檔物件，對不上就重讀 */
function Z() {
  const s = XX.save.get(KEY, null); if (!st || s !== seen) { st = fix(s); seen = s; }
  const k = own(); if (k && k !== st.m && !RUN) {      // 第一次看到這個師父（舊檔），或師父被別的工具換掉：以 ch1.master 為準，茶禮不重發；喝過茶的人仍有第一式
    if (st.m && st.tea) st.arts[k] = Math.max(1, st.arts[k]); st.m = k; st.on = k; save(); again();
  } else if (!k && st.m && !RUN) { st.m = null; save(); }
  return st;
}
function save(now) { if (!st) return; tryq(() => XX.save.set(KEY, st)); seen = XX.save.get(KEY, null); if (now) tryq(() => XX.save.flush()); XX.emit('shifuState', st); }
let queued = false; const again = () => { if (queued) return; queued = true; Promise.resolve().then(() => { queued = false; tryq(() => C.recalc()); seal.sync(); }); };
XX.on('saveModeChanged', () => { st = null; if (RUN) RUN.abort('mode'); trial.stop('mode'); CALL.reset(); again(); });

// =====================================================================================================
// 3. 絕學登記：戰鬥檔（99-zs-shifu-2-arts.js）用 arts.reg 放進來，這裡負責「現在該用哪一門、第幾式」並接上 C.hookSources
// =====================================================================================================
const REG = {}, LATER = []; let art0 = '';
const arts = {
  reg(k, d) { REG[k] = d; art0 = ''; again(); return d; }, all: REG, trialId: null, busy: false,
  /** 正在用的那一門：{ id, form } 或 null。沒喝茶、關掉、沒有登記都是 null；試招時是試的那一門（第一式） */
  active() { if (arts.trialId) return REG[arts.trialId] ? { id: arts.trialId, form: 1, trial: true } : null; if (chap() <= 30 || !own()) return null; const z = Z(), k = z.on, n = z.arts[k] | 0; return n > 0 && !z.off && REG[k] ? { id: k, form: n, trial: false } : null; },
  level: k => Z().arts[k || own()] | 0,
  learn(k, n) { const z = Z(); n = int(n, 1, 3); if (!WHO[k] || z.arts[k] >= n) return false; z.arts[k] = n; save(); again(); XX.emit('shifuArt', k, n); return true; },
  /** 可以拿來累積的敵人：真的敵人；木人只在試招時算 */
  foe: e => !!e && e.alive !== false && !e.dead && !e.yielded && !(e.invuln > 0) && (e.dummy ? !!arts.trialId : !e.mundane && e.hp > 0),
  /** 排到下一個 tick 才做（在 hit 裡直接打會蓋掉共用的 CTX，也會遞迴） */
  later(f) { if (LATER.length < 24) LATER.push(f); },
  /** 附加傷害：以裝備中的近戰技能為底，mult 是倍率。只能在 later 或 tick 裡用。list：一個敵人或陣列；o：{ crit, kb, x, z, hook, noFx, silent, heavy } → 總傷害 */
  strike(list, mult, o) {
    const id = PL.equipped && PL.equipped.melee || Object.keys(PL.learned || {}).find(i => { const s = XX.DB.skill(i); return s && s.slot === 'melee'; }), sk = id && XX.DB.skill(id); if (!sk) return 0; o = o || {}; let sum = 0; arts.busy = true;
    try { for (const e of Array.isArray(list) ? list.slice(0, 12) : [list]) if (arts.foe(e)) { const a = { skill: sk, rank: C.rankOf(sk.id) || 1, mult, slot: 'melee' }; if (o.crit != null) a.crit = !!o.crit; sum += C.damageEnemy(e, a, { slot: 'melee', element: o.element || sk.element, kb: o.kb || 0, x: o.x, z: o.z, noFx: o.noFx !== false, silent: !!o.silent, heavy: !!o.heavy, splash: true }) || 0; } } finally { arts.busy = false; }
    return sum;
  }
};
C.hookSources.push(function shifuArt() { const a = arts.active(); if (!a) { art0 = ''; return null; } const d = REG[a.id], k = a.id + a.form + (a.trial ? 't' : ''); if (k !== art0) { art0 = k; if (d.reset) tryq(() => d.reset(a)); } return d.hooks ? d.hooks(a) : d.def || null; });

// ---- 印：血條旁一個圓印。值變了才動 DOM ----
const seal = { el: null, k: '', v: -1, on: null, mark: '',
  sync() { const a = arts.active(); if (!seal.el && a) { const h = document.getElementById('xhPF'); if (!h) return; const e = seal.el = document.createElement('div'); e.id = 'sfSeal'; e.innerHTML = '<i></i><b></b><s></s><s></s><s></s>'; h.appendChild(e); } if (!seal.el) return; const k = a ? a.id : ''; if (k !== seal.k) { seal.k = k; seal.el.className = k ? 'on ' + k : ''; seal.el.children[1].textContent = k ? WHO[k].ch : ''; seal.v = -1; seal.on = null; seal.mark = ''; seal.set(0, false, ''); } },
  /** v 0–1（圓環），on 就緒／正在發動，mark 自由字串 → data-m（例如墨滴數） */
  set(v, on, mark) { const e = seal.el; if (!e) return; v = Math.round(clamp(+v || 0, 0, 1) * 40) / 40; if (v !== seal.v) { seal.v = v; e.style.setProperty('--v', v); } if (!!on !== seal.on) { seal.on = !!on; e.classList.toggle('hot', !!on); } mark = String(mark == null ? '' : mark); if (mark !== seal.mark) { seal.mark = mark; e.dataset.m = mark; } } };
{
  const c = document.createElement('style'); c.textContent = '#sfSeal{display:none;position:absolute;right:4px;top:4px;width:38px;height:38px;border-radius:50%;--v:0;--c:#cfe0ea;pointer-events:none}#sfSeal.on{display:block}#sfSeal.xuanshuang{--c:#a9dcff}#sfSeal.chiyang{--c:#ff9a4a}' +
    '#sfSeal i{position:absolute;inset:0;border-radius:50%;background:conic-gradient(var(--c) calc(var(--v)*1turn),rgba(20,16,12,.62) 0);-webkit-mask:radial-gradient(circle,transparent 57%,#000 60%);mask:radial-gradient(circle,transparent 57%,#000 60%)}#sfSeal b{position:absolute;inset:5px;border-radius:50%;background:rgba(24,19,14,.82);color:var(--c);font:700 16px/28px "Kaiti TC","STKaiti","KaiTi",serif;text-align:center}#sfSeal.hot b{box-shadow:0 0 10px var(--c);color:#fff8e6}#sfSeal s{display:none}' +
    '#sfCall{position:fixed;left:50%;top:calc(max(64px,env(safe-area-inset-top) + 56px));transform:translate(-50%,-14px);display:flex;align-items:center;gap:12px;max-width:min(560px,calc(100vw - 32px));padding:10px 20px 10px 12px;border-radius:26px;background:rgba(24,19,14,.86);border:1px solid rgba(236,211,145,.45);box-shadow:0 6px 22px rgba(0,0,0,.35);color:#fff6e2;opacity:0;pointer-events:none;transition:opacity .6s,transform .6s;z-index:44;box-sizing:border-box}#sfCall.on{opacity:1;transform:translate(-50%,0)}' +
    '#sfCall b{flex:none;width:36px;height:36px;border-radius:50%;border:1.5px solid var(--c);color:var(--c);font:700 18px/33px "Kaiti TC","STKaiti","KaiTi",serif;text-align:center}#sfCall p{margin:0;font:600 15.5px/1.5 "Noto Serif TC","Songti TC",serif;letter-spacing:.04em}#sfCall small{display:block;font:500 12px/1.4 "Noto Serif TC","Songti TC",serif;color:#d9c08a;letter-spacing:.06em}body.xh-modal #sfCall{opacity:0}body.touch #sfSeal{right:auto;left:-46px;top:auto;bottom:-3px}body.touch #sfCall{order:-2;padding:6px 14px 6px 8px;gap:8px}body.touch #sfCall:not(.on){display:none}body.touch #sfCall p{font-size:13.5px;line-height:1.4;letter-spacing:0}body.touch #sfCall small{font-size:11px}@media(prefers-reduced-motion:reduce){#sfCall{transition:opacity .3s;transform:translate(-50%,0)}}'; document.head.appendChild(c);
}

// =====================================================================================================
// 4. 演出的執行器：別的檔用 scene(名稱, async ctx => …) 掛上來；沒掛、壞掉、被打斷，都由這裡收尾
//    名稱：claim 三峰爭徒・bow 三叩與贈簡、爹娘（摘星樓）・tea 敬茶（廣場）・trial 試招的額外演出
// =====================================================================================================
const SC = {}, BADSC = {}, AB = { shifuAbort: 1 }; let RUN = null, staging = false;
function mkCtx(name, o) {
  const W = [], clean = [], c = Object.assign({ name, id: own(), mode: '', cx: P.x, cz: P.z, r: 60, max: 240, t: 0, dead: false, skipped: false, why: '' }, o); c.who = WHO[c.id] || null; c.kid = kid();
  const gone = () => Promise.reject(AB), add = w => new Promise((res, rej) => { w.res = res; w.rej = rej; W.push(w); });
  /** 等幾秒（遊戲時間；選單開著時不走）；玩家要求略過後立刻回來 */
  c.wait = s => c.dead ? gone() : c.skipped ? Promise.resolve() : add({ t: c.t + s, skip: true });
  c.until = (f, s) => c.dead ? gone() : add({ f, t: c.t + (s || 30) });
  c.onEnd = f => { clean.push(f); return f; };
  c.lock = on => { XX.lockMove('shifu', on !== false); c.onEnd(() => XX.lockMove('shifu', false)); };
  /** 借用一位師父真正的身體站到別處（畫面、標記、互動點都跟著）；結束自動還回去 */
  c.place = (k, q) => { if (q) HOLD[k] = Object.assign({ yaw: 0 }, q); else delete HOLD[k]; };
  /** 臨時人物；結束自動收走。o 同 enemySys.figure */
  c.fig = f => { const R = XX.route.life._int, e = R.mkFig(Object.assign({ y: XX.groundY(f.x, f.z), yaw: 0 }, f)); c.onEnd(() => R.rmFig(e)); return e; };
  c.fade = (ms, f) => c.dead ? gone() : new Promise((res, rej) => { XX.ui.fade(ms || 900, () => { if (c.dead) return rej(AB); try { if (f) f(); } finally { res(); } }); });
  c.go = q => { XX.teleport(q.x, q.z, q.yaw || 0, XX.groundY(q.x, q.z)); P.yaw = q.yaw || 0; if (S.cam) S.cam.yaw = P.yaw; };
  /** 一張對話；回傳選了第幾個，關掉是 −1。演出中的對話不會被插進支線或比試 */
  c.talk = d => c.dead ? gone() : new Promise((res, rej) => { let done = false; const end = i => { if (!done) { done = true; c.rejTalk = null; c.dead ? rej(AB) : res(i); } }; c.rejTalk = () => { if (!done) { done = true; rej(AB); } }; const w = WHO[idOf(d.name)]; XX.ui.talk(Object.assign({ seal: w ? w.ch : d.name[0], title: w ? w.title : '' }, d, { id: 'shifu', choices: (d.choices || [{ label: '……', pri: true }]).map((q, i) => Object.assign({}, q, { act: () => { end(i); return null; } })), onClose: () => end(-1) })); });
  /** 連續幾頁話：全部看完回 true；中途關掉回 false（當作略過這一段） */
  c.say = (n, t, last) => c.dead ? gone() : new Promise((res, rej) => { const T = Array.isArray(t) ? t : [t], w = WHO[idOf(n)]; let done = false; const end = v => { if (!done) { done = true; c.rejTalk = null; res(v); } }; c.rejTalk = () => { if (!done) { done = true; rej(AB); } };
    const at = i => ({ id: 'shifu', seal: w ? w.ch : n[0], name: n, title: w ? w.title : tryq(() => XX.people.titleOf(n)) || '', text: T[i], choices: [{ label: i < T.length - 1 ? '……' : last || '……', pri: true, act: () => { if (i < T.length - 1) return at(i + 1); end(true); return null; } }], onClose: () => end(false) }); XX.ui.talk(at(0)); });
  c.skip = () => { c.skipped = true; for (const w of W.slice()) if (w.skip) { W.splice(W.indexOf(w), 1); w.res(); } };
  /** 茶喝下去的那一刻：給信物、第一式、修為（只會給一次；沒叫也會在結束時補給） */
  c.give = () => giveTea(c.mode === 'new' ? 1 : 2);
  c.abort = why => { if (c.dead) return; c.dead = true; c.why = why || 'abort'; const q = W.splice(0); for (const w of q) w.rej(AB); if (c.rejTalk) { const f = c.rejTalk; c.rejTalk = null; f(); tryq(() => XX.ui.talkOpen() && XX.ui.talkClose()); } };
  c.tick = dt => { c.t += dt; for (const w of W.slice()) { let ok = c.t >= w.t; if (!ok && w.f) ok = !!tryq(w.f); if (ok) { const i = W.indexOf(w); if (i >= 0) W.splice(i, 1); w.res(w.f ? !!tryq(w.f) : undefined); } } if (c.t > c.max) c.abort('long'); else if (hyp(P.x - c.cx, P.z - c.cz) > c.r || P.onRaft || XX.interior && XX.interior.active) c.abort('left'); };
  c.end = () => { for (const f of clean.splice(0).reverse()) tryq(f); for (const k in HOLD) delete HOLD[k]; XX.lockMove('shifu', false); };
  return c;
}
/** 跑一段演出。回傳 'ok'／'none'（沒有人掛這一段，或上次壞了）／打斷的原因 */
async function run(name, o) {
  const f = SC[name]; if (!f || BADSC[name] || RUN) return 'none'; const c = RUN = mkCtx(name, o); XX.emit('shifuScene', name, 'start'); let r = 'ok';
  try { await f(c); if (c.dead) r = c.why; } catch (e) { if (e === AB) r = c.why || 'abort'; else { r = 'error'; BADSC[name] = 1; XX.logErr('shifu.scene.' + name, e); } } finally { c.dead = true; c.end(); RUN = null; XX.emit('shifuScene', name, r); }
  return r;
}
const wait0 = ms => new Promise(r => setTimeout(r, ms)), plain = async (name, o, f) => { const c = RUN = mkCtx(name, o); try { await f(c); return 'ok'; } catch (e) { if (e !== AB) { XX.logErr('shifu.' + name, e); return 'error'; } return c.why || 'abort'; } finally { c.dead = true; c.end(); RUN = null; } };

// ---- 沒有演出時的樸素版：只用對話，內容一樣（動作檔還沒載入、或壞掉時用） ----
const PLAIN = {
  async claim(c) { for (const [n, t] of L().claim) if (!await c.say(n, t)) return; },
  async bow(c) {
    const l = L(), k = c.id, w = c.who; await c.say(w.name, '（你跪下，三叩。）\n' + l.lift[k], '謝師父'); await c.say(w.name, '（親傳玉令與師尊賜禮玉簡，放進你手裡。）' + (l.giftOwn[k] ? '\n' + l.giftOwn[k] : ''));
    for (const q of IDS) if (q !== k) await c.say(WHO[q].name, l.gift[q]); if (await c.say(WHO.yunlan.name, l.parents, '（把茶喝完）') && k === 'xuanshuang') await c.say(w.name, l.parentsX);
  },
  async tea(c) {
    const l = L(), k = c.id, w = c.who; await c.say('趙小安', l.zhao, '（雙手奉茶）'); if (c.kid) await c.say(w.name, l.teaKid[k]); await c.say(w.name, c.mode === 'new' && l.teaNew[k] || l.tea[k]); c.give();
    await c.say(w.name, l.token[k]); await c.say(w.name, l.art[k], '弟子記住了'); if (c.mode !== 'new') { if (k !== 'yunlan') await c.say(WHO.yunlan.name, l.giftLate.yunlan); else await c.say(w.name, l.giftOwn.yunlan); if (k !== 'chiyang') await c.say(WHO.chiyang.name, l.giftLate.chiyang); else await c.say(w.name, l.giftOwn.chiyang); }
  }
};
const play = async (name, o) => { let r = await run(name, o); if ((r === 'none' || r === 'error') && PLAIN[name]) r = await plain(name, o, PLAIN[name]); return r; };

/** 從選定師父到喝完茶。mode：new 剛拜師（摘星樓 → 廣場）・late 補茶 */
async function flow(mode, first) {
  if (staging || PL.dead) return 'busy'; staging = true; CALL.hide(); let r = 'ok'; const bid = C1.state.master;
  try {
    await wait0(30); if (mode === 'new') r = await play('bow', { mode, cx: P.x, cz: P.z, r: 45 });
    if (r === 'ok') { if (hyp(P.x - TEA.hero.x, P.z - TEA.hero.z) > 3 || Math.abs(P.y - XX.groundY(TEA.hero.x, TEA.hero.z)) > 2) { await new Promise(q => XX.ui.fade(1000, () => { tryq(() => { if (!PL.dead && XX.state !== 'title') { if (P.fly) P.fly = false; XX.teleport(TEA.hero.x, TEA.hero.z, 0, XX.groundY(TEA.hero.x, TEA.hero.z)); P.yaw = 0; if (S.cam) S.cam.yaw = 0; } }); q(); })); await wait0(300); } if (PL.dead || XX.state === 'title') r = 'dead'; else r = await play('tea', { mode, cx: TEA.c.x, cz: TEA.c.z, r: 40 }); }
    if (r === 'ok') giveTea(mode === 'new' ? 1 : 2);
  } catch (e) { r = 'error'; XX.logErr('shifu.flow', e); }
  // 收尾：不管怎麼結束，都要放開第二章
  let freed = false; const free = () => { if (freed) return; freed = true; staging = false; tryq(() => XX.ch2.start()); tryq(() => TL.refreshMarkers()); again(); };
  if (r !== 'ok') CALL.later();
  if (first && r === 'ok' && XX.state !== 'title') { setTimeout(free, 45000); tryq(() => C1.masterCards(bid, free)); } else { free(); if (first && XX.state !== 'title') { XX.emit('ch1Rank', 'core', bid); XX.emit('ch1Done', bid); } }
  return r;
}
/** 拜師（88 的選單與這裡的確認卡都走這條）：先記資料，再演 */
function choose(b) {
  const k = idOf(b); if (!k || staging || RUN || !(chap() === 30 || chap() > 30 && !own())) return null; const first = chap() === 30; Z(); staging = true;
  try { C1.takeMaster(WHO[k].bid); const z = Z(); z.m = k; z.on = k; z.tea = 0; z.redo = 0; z.hear.call = 1; save(true); } catch (e) { XX.logErr('shifu.choose', e); } finally { staging = false; }
  flow('new', first); return null;
}
function drink() { const z = Z(); if (!own() || z.tea || staging || chap() <= 30) return null; flow('late', false); return null; }

/** 茶禮：信物、第一式、修為、記下玉簡。只給一次 */
function giveTea(how) {
  const z = Z(), k = own(); if (!k || z.tea) return false; const w = WHO[k]; z.tea = how; z.on = k; z.off = 0; z.gifts |= 1 | 2 | 4 | (k !== 'xuanshuang' && how === 1 ? 8 : 0); z.arts[k] = Math.max(1, z.arts[k]); save(true);
  tryq(() => { const H = XX.home; if (H && H.store && H.items[w.token[0]] && !H.owned(w.token[0])) H.store.add(w.token[0], 1); });
  const R = XX.realm; let n = 0; if (R && R.ready && R.gain && R.E) n = tryq(() => R.gain(Math.round(R.E(R.P()) * 40), 'quest'), 0) | 0; toast('得到信物「' + w.token[1] + '」（收在洞府庫房）' + (n ? '　修為 +' + n : '')); toast('學會師門絕學・' + w.art); again(); XX.emit('shifuTea', k, how); XX.emit('shifuArt', k, 1); tryq(() => TL.refreshMarkers()); return true;
}
/** 敬茶前改選一次：只換師父，不重發拜師的獎勵 */
function change(b) {
  const k = idOf(b), z = Z(), from = own(); if (!k || !from || k === from || z.tea || z.redo || staging || chap() <= 30) return false;
  z.redo = 1; z.m = k; z.on = k; C1.setMaster(WHO[k].bid); save(true); again(); XX.emit('shifuChange', from, k); tryq(() => TL.refreshMarkers()); return true;
}

// =====================================================================================================
// 5. 對話
// =====================================================================================================
const chc = (label, act, o) => Object.assign({ label, act }, o || {}), dlg = (k, text, choices, title) => ({ id: 'ch1', seal: WHO[k].ch, name: WHO[k].name, title: title || WHO[k].title, text, choices });
let claimed = false; const bye = o => chc('再想想', () => null, Object.assign({ leave: true }, o));
/** 確認卡：打法（護關、救你要等那兩樣做好才寫上，免得先許願） */
function card(k, act, yes) {
  const w = WHO[k], B = C1.branches[w.bid], G = SF.guard; return dlg(k, '師門絕學・' + w.art + '：' + w.way + '\n適合' + w.fit + '。' + (G ? '\n護關：' + w.guard + '。\n救你：' + w.save + '。' : '') + '\n門下：' + B.desc + '。', [chc(yes, act, { pri: true, spar: 1 }), chc('先試試' + w.art, () => { if (!trial.start(k)) toast('先歇口氣，再來試招。'); return null; }), bye()], '拜入' + w.short + '門下');
}
function trialDlg(who, back) { return dlg(who, '三門絕學都可以先試。廣場上擺了三個木人，不限次數，試多久都行。', IDS.map(k => chc('試' + WHO[k].art, () => { if (!trial.start(k)) toast('先歇口氣，再來試招。'); return null; }, { note: WHO[k].name })).concat(chc('先不試', back, { leave: true }))); }
function pickDlg(who) {
  const o = [who].concat(IDS.filter(k => k !== who)).map((k, i) => chc('拜' + WHO[k].name + '為師', () => card(k, () => { choose(k); return null; }, '跪下，三叩'), { pri: !i, spar: 1 }));
  return dlg(who, L().pick[who], o.concat(chc('先試試三門絕學', () => trialDlg(who, () => pickDlg(who))), bye()), '三峰爭徒');
}
async function claim(who) { claimed = true; await wait0(30); if (staging) return; staging = true; let r = 'ok'; try { r = await play('claim', { id: who, cx: P.x, cz: P.z, r: 30 }); } finally { staging = false; } if (r === 'ok' && !PL.dead && XX.state !== 'title' && (chap() === 30 || !own())) XX.ui.talk(pickDlg(who)); else if (r !== 'ok') claimed = false; }
function changeDlg(k) {
  const l = L().change, back = () => teaDlg(k);
  return dlg(k, k === 'xuanshuang' ? l.askX : k === 'chiyang' ? l.askC : l.ask, IDS.filter(q => q !== k).map(q => chc('改拜' + WHO[q].name, () => card(q, () => {
    if (!change(q)) return null; const a = l.from[k]; XX.ui.fade(1100, () => setTimeout(() => { if (!PL.dead && XX.state === 'play' && own() === q && !(XX.fight && XX.fight.on)) XX.ui.talk(Object.assign(teaDlg(q), { text: l.to[q] })); }, 500)); toast(WHO[k].name + '：「' + a.replace(/（[^）]*）\n?/g, '') + '」'); return null;
  }, '改拜（只有這一次）'), { note: WHO[q].art })).concat(chc('還是不改了', back, { pri: true })));
}
function teaDlg(k) {
  return dlg(k, L().wait[k], [chc('敬茶', () => { drink(); return null; }, { pri: true, spar: 1 })].concat(Z().redo ? [] : [chc('先試試三門絕學', () => trialDlg(k, () => teaDlg(k))), chc('改拜別位師父', () => changeDlg(k), { note: '只有一次' })], chc('先說別的', () => talkDlg(k)), chc('等一下再來', () => null, { leave: true })));
}
/** 自己的師父：先說你剛做過的事，沒有就說平常的話（88 的 PEAK） */
function talkDlg(k) { const n = NEWS.take(); const t = n && L().news[k][n.k]; const base = C1.peakDlg(k); if (t) base.text = t.replace('{n}', n.n || ''); return tryChc(k, base); }
/** 平常每位師父都能陪你試他那一門 */
const tryChc = (k, d) => { d.choices.push(chc('試招・' + WHO[k].art, () => { if (!trial.start(k)) toast('先歇口氣，再來試招。'); return null; })); return d; };
function dialog(k) {
  const ch = chap(); if (ch < 30 || !joined() || !L()) return null; if (staging) return dlg(k, '……', []);
  if (ch === 30 || !own()) { if (!claimed && ch === 30) return Object.assign(dlg(k, '（你呈上三枚劍印與那紙密令。三位峰主的目光，都落在你身上。）', [chc('（靜候三位峰主開口）', () => { claim(k); return null; }, { pri: true })], '三峰爭徒'), { id: 'shifu' }); return pickDlg(k); }
  if (k !== own()) return tryChc(k, C1.peakDlg(k, true)); return Z().tea ? talkDlg(k) : teaDlg(k);
}

// ---- 你剛做過的事（十五分鐘內；每件只提一次）----
const NEWS = { L: [], t: 0, add(k, n) { NEWS.L = NEWS.L.filter(q => q.k !== k); NEWS.L.push({ k, n, t: NEWS.t }); }, has: k => NEWS.L.some(q => q.k === k && NEWS.t - q.t < 900), back: 0,
  take() { NEWS.L = NEWS.L.filter(q => NEWS.t - q.t < 900); for (const k of ['fell', 'record', 'boom', 'up']) { const i = NEWS.L.findIndex(q => q.k === k); if (i >= 0) return NEWS.L.splice(i, 1)[0]; } if (!NEWS.back && tryq(() => XX.greet.COND.longaway())) { NEWS.back = 1; return { k: 'back' }; } return null; } };
XX.on('playerDead', () => { NEWS.add('fell'); if (RUN) RUN.abort('dead'); trial.stop('dead'); });
XX.on('towerClear', (f, first) => { if (first) NEWS.add('record', f); }); XX.on('craftDone', x => { if (x && x.success === false) NEWS.add('boom'); }); XX.on('breakthrough', (id, ok) => { if (ok) NEWS.add('up'); }); XX.on('bottleneck', (t, r, ok) => { if (ok) NEWS.add('up'); });
XX.on('fightStart', () => { if (RUN && RUN.name !== 'trial') RUN.abort('fight'); });
XX.on('state', s => { if (s === 'title') { if (RUN) RUN.abort('title'); trial.stop('title'); claimed = false; NEWS.L.length = 0; NEWS.back = 0; CALL.reset(); } });

// =====================================================================================================
// 6. 傳音：師父叫你來。等到沒有在打、沒有開選單、沒有別的演出，又安靜了幾秒才說；說到一半打起來就收掉，打完重說。每次進遊戲最多一次
// =====================================================================================================
const need = () => chap() > 30 && joined() && !staging && (!own() ? 'none' : Z().tea ? '' : own());
/** 此刻有沒有不能打擾的事；'' ＝ 可以說話 */
function busy() {
  if (PL.dead || XX.state === 'title' || XX.state === 'dead') return 'state'; const F = XX.fight; if (F && (F.on || F.scan && tryq(() => F.scan()))) return 'fight'; const U = XX.ui; if (U.isOpen && U.isOpen()) return 'menu'; if (XX.state !== 'play') return 'state'; if (document.querySelector('#xhCards.on,#xhBanner.on,#xhFade.on')) return 'cards'; if (staging || RUN || arts.trialId) return 'scene';
  if (tryq(() => XX.route.life.duel()) || tryq(() => XX.spar.busy()) || tryq(() => XX.tower.busy())) return 'duel'; const g = XX.saga; if (g && (g.fight || g.run)) return 'quest'; if (XX.lovers && XX.lovers.scene || XX.cam && XX.cam.staged) return 'scene'; if (tryq(() => XX.playerFx.isMeditating())) return 'meditate'; if (XX.boat && XX.boat.film) return 'boat'; if (P.dodge > 0 || P.atk > 0 || PL.hp < PL.hpMax * .35) return 'busy'; return '';
}
const CALL = {
  q: null, el: null, calm: 0, t: 0, on: false, told: false, first: 14, busy,
  /** 說一句傳音：{ id 哪位師父, text, sub 小字, done } 佇列只有一格，後來的不蓋掉前面的；3 分鐘過期（keep 不過期） */
  say(o) { if (CALL.q || CALL.on) return false; CALL.q = Object.assign({ at: NEWS.t }, o); return true; },
  show(o) { let e = CALL.el; if (!e) { e = CALL.el = document.createElement('div'); e.id = 'sfCall'; e.setAttribute('role', 'status'); e.innerHTML = '<b></b><p></p>'; (document.body.classList.contains('touch') && document.getElementById('xtStack') || document.body).appendChild(e); } const w = WHO[o.id] || WHO.yunlan; e.style.setProperty('--c', w.col); e.firstChild.textContent = w.ch; const p = e.lastChild; p.textContent = '「' + fmt(o.text) + '」'; const s = document.createElement('small'); s.textContent = w.name + '・傳音' + (o.sub ? '　' + o.sub : ''); p.appendChild(s); e.classList.add('on'); CALL.on = o; CALL.t = 0; },
  hide() { if (CALL.el) CALL.el.classList.remove('on'); CALL.on = false; },
  reset() { CALL.hide(); CALL.q = null; CALL.told = false; CALL.calm = 0; CALL.first = 14; }, later() { CALL.told = false; CALL.first = 60; CALL.calm = 0; },
  tick(dt) {
    const b = busy();
    if (CALL.on) { CALL.t += dt; const o = CALL.on; if (b === 'fight' || b === 'duel' || b === 'state' || b === 'cards') { CALL.hide(); if (CALL.t < 3 && !CALL.q) { CALL.q = o; o.shown = 0; } else if (o.done) o.done(); } else if (CALL.t > 3 && !o.ok) { o.ok = 1; if (o.done) o.done(); } if (CALL.on && CALL.t > (o.sec || 8)) CALL.hide(); return; }
    if (CALL.first > 0) { if (XX.state === 'play') CALL.first -= dt; return; } CALL.calm = b ? 0 : CALL.calm + dt; const k = need();
    if (k && !CALL.told && !CALL.q) { const z = Z(), T = L().call[k], low = tryq(() => XX.qingming.inLower()); CALL.q = { at: NEWS.t, keep: 1, id: k === 'none' ? 'yunlan' : k, text: T[z.hear.call ? 1 : 0], sub: low ? '先回雲夢仙山' : k === 'none' ? '摘星樓' : '宗門廣場', done: () => { CALL.told = true; const y = Z(); if (!y.hear.call) { y.hear.call = 1; save(); } XX.emit('shifuCall', k); tryq(() => TL.refreshMarkers()); } }; }
    if (CALL.q) { if (!CALL.q.keep && NEWS.t - CALL.q.at > 180) { CALL.q = null; return; } if (CALL.q.keep && !need()) { CALL.q = null; return; } if (CALL.calm > 4) { const o = CALL.q; CALL.q = null; CALL.show(o); } }
  }
};
/** 頭上要不要有記號：叫過了、還沒去。回傳人名 */
const mark = () => { const k = chap() > 30 && joined() && !staging ? need() : ''; if (!k) return null; return Z().hear.call ? WHO[k === 'none' ? 'yunlan' : k].name : null; };
// 主線已經做完、沒有箭頭的人：畫面上的追蹤改指向等著你的師父（主線、支線還在跑的人不動，只在地圖上多一個記號）
{ const q0 = TL.quest, Q = {}; TL.quest = function () { const q = q0.apply(this, arguments); try { const n = q && q.stage === 'saga_end' && mark(); if (n) { const w = XX.saga.who(n), low = tryq(() => XX.qingming.inLower()); Object.assign(Q, q, { stage: 'shifu', title: '師父・' + n, text: own() ? '師父在宗門廣場等你' + (low ? '（按 N 返回雲夢仙山）' : '') : '三位峰主在摘星樓等你' + (low ? '（按 N 返回雲夢仙山）' : ''), target: low || !w.pos ? null : { id: 'shifu', x: w.pos.x, z: w.pos.z, y: w.pos.y, h: 3.2 }, markerName: n }); return Q; } } catch (e) { XX.logErr('shifu.quest', e); } return q; }; }

// =====================================================================================================
// 7. 試招：廣場三個木人，60 秒，隨時可停。動作檔可以掛 scene('trial', ctx => …) 加演出（ctx.art、ctx.dummies）
// =====================================================================================================
const trial = {
  on: null, yard: YARD, sec: 60,
  start(k, o) {
    k = idOf(k); if (!k || trial.on || staging || RUN || PL.dead || !/^(|menu|cards)$/.test(busy()) || document.querySelector('#xhCards.on,#xhFade.on')) return false; o = o || {}; const T = trial.on = { k, t: 0, live: false, back: hyp(P.x - YARD.x, P.z - YARD.z) > 26 || Math.abs(P.y - 150) > 6 ? { x: P.x, y: P.y, z: P.z, yaw: P.yaw } : null, sec: o.sec || trial.sec };
    XX.ui.fade(900, () => { if (trial.on !== T) return; tryq(() => {
      if (P.fly) P.fly = false; XX.teleport(YARD.x, YARD.z, YARD.yaw, XX.groundY(YARD.x, YARD.z)); P.yaw = YARD.yaw; if (S.cam) S.cam.yaw = YARD.yaw; const lv = Math.max(1, PL.lv | 0); T.D = C.dummies(3, { at: YARD.dummies.map(q => ({ x: q.x, z: q.z, yaw: PI })), immortal: true, name: '木人樁', lv, hp: 4000 + lv * 900 + ((PL.atk + PL.matk) || 0) * 60 }).slice(); arts.trialId = k; tryq(() => C.recalc()); seal.sync(); T.live = true; T.t = 0;
      if (!T.it) T.it = XX.playerFx.addInteractable({ id: 'shifu_trial', x: YARD.x, y: XX.groundY(YARD.x, YARD.z), z: YARD.z, r: 14, prio: -6, fight: 1, label: '試完了・' + WHO[k].art, onInteract: () => trial.stop('done') }); toast('試招・' + WHO[k].art + '：' + WHO[k].way); XX.emit('shifuTrial', k, true);
    }); if (SC.trial && !BADSC.trial) run('trial', { id: k, art: k, dummies: T.D, cx: YARD.x, cz: YARD.z, r: 60, max: T.sec + 5 }); });
    return true;
  },
  stop(why) {
    const T = trial.on; if (!T) return; trial.on = null; if (T.it) T.it(); if (RUN && RUN.name === 'trial') RUN.abort('stop'); arts.trialId = null; tryq(() => { const D = C.dummyList(); if (T.D && D.length && D[0] === T.D[0]) C.clearDummies(); }); again(); XX.emit('shifuTrial', T.k, false);
    if (T.live && T.back && (why === 'done' || why === 'time')) XX.ui.fade(900, () => tryq(() => { if (!PL.dead && XX.state === 'play') XX.teleport(T.back.x, T.back.z, T.back.yaw, T.back.y); }));
  },
  tick(dt) { const T = trial.on; if (!T) return; T.t += dt; if (!T.live) { if (T.t > 8) trial.stop('lost'); return; } if (T.t > T.sec) trial.stop('time'); else if (hyp(P.x - YARD.x, P.z - YARD.z) > 26) trial.stop('left'); }
};

// ---- 信物：洞府裡的三樣擺設（不能買、不能做，只有一件）----
{
  const H = XX.home, IN = XX.interior, K = IN && IN.kit;
  if (H && H.item && K && K.M && IN.kind) {
    const M = K.M, W = [.52, .36, .24];
    const stand = b => { b.mat(M.WOOD, W); b.box(0, 0, 0, .52, .035, .34, { ch: .01 }); for (const s of [-1, 1]) b.box(s * .21, -.0, 0, .04, .05, .30, { ch: .008 }); };
    IN.kind('sf_yan', { size: [.75, .5], h: .16, top: .1, contact: .3, build(b) { stand(b); b.mat(M.STONE, [.20, .21, .23]); b.box(-.03, .05, 0, .30, .05, .20, { ch: .012 }); b.box(.135, .05, .03, .06, .05, .14, { ch: .02 }); b.mat(M.DARK); b.box(-.05, .097, 0, .20, .006, .13); b.mat(M.WOOD, [.12, .10, .09]); b.pole([.19, .06, -.12], [.21, .15, .10], .008, .012, 6, 2); } });
    IN.kind('sf_sui', { size: [.5, .5], h: .62, top: .6, contact: .2, build(b) { stand(b); b.mat(M.WOOD, W); b.pole([0, .03, -.08], [0, .58, -.08], .014, .012, 7, 2); b.pole([0, .57, -.09], [0, .57, .06], .010, .009, 6, 2); b.mat(M.CLOTH, [.90, .94, 1]).aux(.2); b.pole([0, .56, .045], [0, .43, .045], .006, .006, 5, 2); b.lump(0, .42, .045, .026, .030, .026, 8, 6, 0, Math.random); for (let i = 0; i < 9; i++) { const a = i * .7; b.pole([Math.cos(a) * .010, .40, .045 + Math.sin(a) * .010], [Math.cos(a) * .026, .20 + (i % 3) * .012, .045 + Math.sin(a) * .026], .006, .003, 4, 2); } } });
    IN.kind('sf_shan', { size: [.75, .5], h: .5, top: .1, contact: .3, build(b) { stand(b); for (let i = 0; i < 11; i++) { const a = .35 + i * .245, c = Math.cos(a), s = Math.sin(a), burnt = i > 7; b.mat(M.CLOTH, burnt ? [.12, .09, .07] : [.82, .68, .42]).aux(0); b.beam([0, .12, 0], [c * .20, .12 + s * (burnt ? .22 : .28), -.05], .078, .006); } b.mat(M.WOOD, [.40, .26, .15]); b.pole([0, .04, .02], [0, .16, 0], .013, .011, 6, 2); } });
    const T = (id, el, text) => { const w = IDS.map(k => WHO[k]).find(q => q.token[0] === id); H.item(id, { k: id, name: w.token[1], cat: 'furn', sz: 's', style: 'farm', el, cost: {}, gift: 1, load: 0, text }); };
    T('sf_yan', '水', '雲嵐真人用了很多年的硯。缺的那一角，不妨事。'); T('sf_sui', '金', '玄霜仙子解下的劍穗。上面沒有字。'); T('sf_shan', '火', '赤陽長老搧火用的蒲扇。焦是焦了點，風還是有的。');
  }
}

// ---- 招呼：自己的師父至少算「交心」；條件 mine／fell／record／boom／tea ----
if (XX.greet && XX.greet.COND) {
  const G = XX.greet, l0 = G.levelOf, CD = G.COND; let me = null; const h0 = G.holds, p0 = G.pickLine; G.levelOf = q => { const n = typeof q === 'string' ? q : q && q.name, k = own(); return k && chap() > 30 && WHO[k].name === n ? Math.max(2, l0(q)) : l0(q); };
  G.pickLine = (p, lv) => { me = p; return p0(p, lv); }; CD.mine = () => { const k = own(); return !!(me && k && chap() > 30 && WHO[k].name === me.name); }; void h0;
  for (const k of ['fell', 'record', 'boom']) CD[k] = () => NEWS.has(k); CD.tea = () => { const k = own(); return !!(k && need() === k); };
}

// =====================================================================================================
// 8. 每幀、公開介面、除錯
// =====================================================================================================
let slow = 0;
XX.reg('tick', function shifuTick(dt) {
  if (XX.state === 'title') return; NEWS.t += dt; if (LATER.length) { const q = LATER.splice(0); for (const f of q) { try { f(); } catch (e) { XX.logErr('shifu.later', e); } } }
  if (RUN) { if (PL.dead) RUN.abort('dead'); else RUN.tick(dt); } if (trial.on) trial.tick(dt); if ((slow += dt) < .25) return; const d = slow; slow = 0; CALL.tick(d);
}, 'shifuTick');
XX.onReady(() => { again(); }, 'shifuInit');

const SF = XX.shifu = {
  get state() { return Z(); }, save, fix, blank, ids: IDS, who: WHO, idOf, id: own, name: () => own() ? WHO[own()].name : '', get tea() { return !!own() && Z().tea > 0; }, get staging() { return staging; }, get running() { return RUN; },
  need, post, prio, where, mark, dialog, choose, change, drink, spots: { TOWER, POST, TEA, YARD },
  scene(n, f) { const o = SC[n]; if (f) { SC[n] = f; delete BADSC[n]; } return o; }, run, plain: PLAIN, arts, trial, seal, call: CALL, news: NEWS, busy, guard: null,
  /** 直接跳到某個狀態：ch30 第三十回・call 舊檔剛進遊戲・tea 站在等茶的師父面前・redo 已改選・null 沒有師父・done 喝過茶；who：哪一位 */
  debug(s, who) {
    const k = idOf(who) || 'yunlan', w = WHO[k]; if (RUN) RUN.abort('debug'); trial.stop('debug'); CALL.reset(); claimed = false; staging = false; NEWS.L.length = 0; const c = C1.state; C1.debugJump(s === 'ch30' ? 30 : 31, 0); c.master = null; XX.save.set('ch1', c); st = blank(); XX.save.set(KEY, st); seen = XX.save.get(KEY);
    if (s === 'ch30') { for (const i of ['q_core_token', 'q_master_scroll']) if (TL.has(i)) TL.take(i, TL.has(i)); if (!TL.has('q_sword_seal')) TL.give('q_sword_seal', 3); } else if (!TL.has('q_core_token')) { TL.give('q_core_token', 1); TL.give('q_master_scroll', 1); }
    if (s !== 'ch30' && s !== 'null') C1.setMaster(w.bid); const z = Z(); if (s === 'redo') { z.redo = 1; save(); } if (s === 'done') { giveTea(2); } if (s === 'tea' || s === 'redo' || s === 'done') { z.hear.call = 1; save(); } const q = s === 'ch30' || s === 'null' ? { x: -211.8, z: -24, yaw: -PI / 2 } : s === 'call' ? { x: 0, z: -28, yaw: 0 } : { x: post(k).x + Math.sin(post(k).yaw) * 2.4, z: post(k).z + Math.cos(post(k).yaw) * 2.4, yaw: post(k).yaw + PI };
    XX.teleport(q.x, q.z, q.yaw, XX.groundY(q.x, q.z)); P.yaw = q.yaw; tryq(() => C.recalc()); seal.sync(); return { ch: C1.state.chapter, master: C1.state.master, st: Z() };
  }
};
Object.assign(XX.debug, { shifu: SF.debug });
