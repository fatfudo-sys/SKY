// 99-zp-7-boat.js — 飛舟（九）：人與事。渡雲泊台的沈千帆、頭一回下山的領舟、小小的試航、三件差事、煉器坊鐵無鋒的爐子、
//   北渡口、儲物艙、同行的人上船、朋友看得到你的船、洞府的繫舟石、往煉器坊的引路光點。規則與數字在 99-s-boat-5-core.js。
(() => {
'use strict';
const XX = window.XX, B = XX && XX.boat, F = B && B.fly, G = XX && XX.saga, PE = XX && XX.people, DK = XX && XX.boatDock, BK = XX && XX.boatKit; if (!F || !G || !PE || !DK) return;
const P = S.player, T = B.T, TL = XX.townLife, W2 = XX.ch2World, HOME = XX.home, QM = XX.qingming, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, D = document, say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } };
const low = () => QM && QM.inPlain(P.x, P.z) && P.y < QM.cloudY, atSect = () => !low() && hyp(P.x - 55, P.z + 30) < 600;

// ---- 沈千帆 ----------------------------------------------------------------------------------------------------------------
const K = DK.keeper; let shen = PE.of('沈千帆');
if (!shen) shen = PE.add('沈千帆', '渡雲泊台守船人', 'man,young,indigo,headband', [K.x, K.z, K.yaw], [
  () => B.have ? (F.mode === 'dock' ? '「『' + B.name + '』昨晚又自己轉了個頭，朝著風。我說過，它認人。」' : '「泊位空著。空著好，船在外頭，才叫船。」') : '「泊位上那塊油布？別掀。該你的時候，自然是你的。」',
  '「風從南邊來，先聞得到松脂，再聞得到雨。等你聞得到雨，帆就該收一半了。」',
  '「織衣坊的丁姑娘問我，怎麼老往她那邊看。……我在看風向旗，旗子剛好在那邊。」',
  '「會開船的人多，會停船的人少。停得輕，船才記得你的好。」',
  () => B.grade > 2 ? '「我第一次刨這種板子的時候，沒想過有一天它會變成這樣。鐵大匠是把好手，但是，板子是我刨的。」' : '「攢夠了料就去找煉器坊的鐵大匠。他嘴硬，手不硬。」'
], { zone: '渡雲泊台', er: ['mat', 'letter', 'parcel'], erMat: [['wood', 8], ['bamboo', 6]], like: ['spiritFish', 'qingcha'], shop: [['wood', 3], ['bamboo', 4]], chatty: 1,
  more(add) {
    if (!B.have) return; if (!B.s.seen.named) add('給它取個名字', () => { setTimeout(() => B.nameBox({ first: true }), 60); return null; }, { pri: true });
    add('整備飛舟', () => { setTimeout(() => B.openPanel('view', { at: 'dock' }), 60); return null; }, { pri: !!B.s.seen.named });
    if (B.s.seen.named) add('改個名字', () => { setTimeout(() => B.nameBox(), 60); return null; });
    if (F.mode === 'moor') add('請它自己回來', () => { B.home(); return null; });
    if (B.s.own.eq.hold) add('把材料送回洞府庫房', () => { stow(); return null; }, { note: '儲物艙' });
  } });
shen.pos = { x: K.x, y: K.y, z: K.z, up: true };

// ---- 領舟：第二章「下山令」第六步談完就到這裡。船先給、先存，之後才演 ------------------------------------------------------------------------------
B.handover = function () { if (B.have) { say('沈千帆看了看你身後的「' + B.name + '」：「原來你早有船了。那這塊油布，留給下一個。」'); return; } B.give({ name: '' }); B.note('沈千帆把一艘黃品小木舟交到你手上'); B.save(true); setTimeout(() => { const nx = () => { B.nameBox({ first: true, done: () => { say('「' + B.name + '」就停在你身後，走近按' + key('F', '互動', '{interact}') + '登船試試'); } }); }; try { XX.ui.close && XX.ui.close(); } catch (e) { /* hud */ } if (XX.state !== 'play') XX.setState('play'); B.giftScene(nx); }, 320); };
const touch = () => D.body.classList.contains('touch'), key = (k, t, p) => { if (touch()) return '「' + t + '」'; if (XX.pad && XX.pad.on) return ' ' + (XX.pad.text ? XX.pad.text(p) : 'Ｙ') + ' '; return ' ' + k + ' '; };

// ---- 試航：兩圈光環，三句話。不擋路，隨時可以飛走 ----------------------------------------------------------------------------------------------------
{ const o = D.getElementById('btL'), c = D.getElementById('btLcss'); if (o) o.remove(); if (c) c.remove(); } const css = D.createElement('style'); css.id = 'btLcss'; css.textContent = '#btL{position:fixed;left:50%;top:calc(13vh + env(safe-area-inset-top));transform:translateX(-50%);z-index:21;display:none;padding:9px 24px;max-width:min(560px,calc(100vw - 32px));box-sizing:border-box;text-align:center;color:#26221e;font:500 16px/1.6 "Noto Serif TC","Songti TC","PMingLiU",serif;letter-spacing:.06em;border-radius:4px;pointer-events:none}#btL.on{display:block}#btL b{font-weight:700;color:#9c2f22}@media (max-height:480px){#btL{top:calc(48px + env(safe-area-inset-top));font-size:14px;padding:5px 16px}}@media (max-width:560px){#btL{top:calc(150px + env(safe-area-inset-top));font-size:14.5px}}'; D.head.appendChild(css);
const LB = D.createElement('div'); LB.id = 'btL'; LB.className = 'xh-paper'; D.body.appendChild(LB); let LS = null; const k3 = (a, b, c) => '<b>' + (touch() ? b : XX.pad && XX.pad.on ? c : a) + '</b>', tell = t => { LB.innerHTML = t; LB.classList.toggle('on', !!t); };
function lesson() { if (LS || B.s.seen.lesson) return; const x = F.x, y = F.y, z = F.z; LS = B.lesson = { t: 0, n: 0 }; const r2 = B.fly && B.sky.ring(x + 34, y + 27, z - 128, PI * .86, 10); r2.on = false; const r1 = B.sky.ring(x + 3, y + 7, z - 58, PI, 9); r1.fn = () => { LS && (LS.n = 1); r2.on = true; tell(k3('空白鍵', '升', 'A') + ' 上升，' + k3('X', '降', 'B') + ' 下降，穿過高處那一圈'); }; r2.fn = () => { finish(true); }; LS.r = [r1, r2]; tell(k3('W', '搖桿往前', '左搖桿往前') + ' 前行，' + k3('A D', '左右推', '左右推') + ' 轉向，穿過前面的光環'); }
function finish(ok) { if (!LS) return; for (const r of LS.r) { const i = B.sky.rings.indexOf(r); if (i >= 0 && !r.done) B.sky.rings.splice(i, 1); } LS = B.lesson = null; B.s.seen.lesson = 1; if (ok) { XX.combat.addStones(30); B.note('第一次自己開船，穿過兩圈光環'); tell('飛得很穩（靈石 +30）。' + k3('F', '停泊', 'Y') + ' 停船，或直接往青溪坊市去'); setTimeout(() => { if (!LS) tell(''); }, 7000); } else tell(''); B.save(true); }
XX.on('boatBoard', () => { if (F.mode === 'fly' && !B.film && !B.s.seen.lesson && atSect()) setTimeout(() => { if (F.on && F.mode === 'fly' && !B.film) lesson(); }, 1500); setTimeout(chatter, 14000); }); XX.on('boatLand', () => { if (LS) finish(false); else tell(''); }); XX.on('boatTrip', () => { if (LS) finish(false); });

// ---- 三件差事：酬勞是飛舟靈核 ------------------------------------------------------------------------------------------------------
{ const { T: t, L, W, P: go, F: fly, res, look, side } = G.dsl; look.沈千帆 = look.沈千帆 || ['渡雲泊台守船人', 'man,young,indigo,headband', 'jw']; void res; void fly; const A = '雲海舟事', of = g => () => B.have && B.grade >= g;
if (!G.quests.boat1) side('boat1', '找回漂走的浮標', A, '2.1', '沈千帆', ['「昨夜那場風，把三枚引路浮標吹跑了。」沈千帆數著空鉤子，「船要在霧裡回家，全靠它們。你有船，幫我找找？謝禮是我壓箱底的一顆靈核。」'], [
  L('在山上找回三枚漂走的浮標', [['lake_yu', '浮標', '銅鈴浮標卡在蘆葦裡，還在一下一下地響，像在喊人。'], ['maple', '浮標', '浮標掛在楓樹梢，鈴舌裡塞滿了紅葉。你倒出來的時候，下了一小陣秋天。'], ['coldpool', '浮標', '這一枚沉在潭邊，已經結了薄薄的霜。搖一搖，鈴聲比別的都清。']]),
  t('沈千帆', '把浮標交給沈千帆', ['「三枚，都在。」沈千帆把浮標一枚一枚掛回去，風一來，三個鈴就你一聲我一聲地說起話。', '「靈核你拿去。船心換了它，跑起來像剛睡醒。」他頓了頓，「我師父留下的，他說給會回來的人。」'], '收下靈核')
], { st: 120, exp: 18, items: { q2_boat_core: 1, tr_20: 2 }, bond: { 沈千帆: 8 } }, { when: of(1) });
if (!G.quests.boat2) side('boat2', '替老船夫送一程', A, '2.4', '沈千帆', ['「李渡有個老船家，划了一輩子的河，沒看過河從天上長什麼樣。」沈千帆把纜繩繞了三圈，「我這裡走不開。你的船大了，載他一程。」'], [
  t('渡夫', '到李渡找老船家', ['「天上？」老船家把煙斗從嘴裡拿下來，看看你，又看看你身後，「我這把骨頭，暈船不暈天吧？」', '他鎖了船，把鑰匙壓在石頭底下，想了想，又把石頭轉了個方向。「好了，走。」'], '扶他上船'),
  go('lake_pier', '帶老船家到鏡湖湖心棧橋', { r: 34 }), L('陪他看一會兒', [['lake_pav', '望月亭', '老船家靠著欄杆，很久沒有說話。最後他指著遠處一條細細的亮線：「那就是我的河啊。我以為它很大。」過了一會兒又說：「還是很大。」']]),
  t('沈千帆', '回泊台告訴沈千帆', ['「他說什麼？」沈千帆問得漫不經心，手裡的繩結卻打錯了一個。', '你把那句「還是很大」說給他聽。他笑了一下，低頭把繩結拆開重打：「我爹划船的時候，也常這麼說。」'], '收下謝禮')
], { st: 260, exp: 26, items: { q2_boat_core: 1, tr_24: 1 }, bond: { 沈千帆: 10, 渡夫: 8 } }, { pre: 'boat1', when: of(2) });
if (!G.quests.boat3) side('boat3', '雲海下的沉舟', A, '2.7', '沈千帆', ['「我師父的船，三十年前掉在巨木林裡。」沈千帆把一張發黃的圖攤在你面前，「以前沒人能把船開到那麼深的地方。現在，你能。」', '「船就算了。我想知道，他最後往哪裡轉的舵。」'], [
  go('forest_edge', '到古木深處的林口', { r: 40 }), L('在巨木林裡找沉舟', [['forest_mid', '斷桅', '半截桅杆立在倒木之間，藤蔓爬滿了它，開著白色的小花。'], ['forest_deep', '沉舟', '船身早就成了樹根的一部分。舵輪還在，卡得死死的，朝著右。船底壓著一株千年古木，樹沒有傷，船碎了。']]),
  W('forest_deep', 2, 5, '驚動了林中的妖物', { mix: ['huilang', 'qz_qingya_wolf'], wn: '林中妖物' }),
  t('沈千帆', '把舵輪的方向告訴沈千帆', ['「右。」沈千帆重複了一遍，「左邊是空地，右邊才有樹。他往右轉？」', '你說，左邊的空地上有一座獵戶的小屋，屋前還晾著三十年前的衣架子。', '他很久沒有說話。最後他把那張舊圖折好，放進懷裡，聲音有點啞：「行。這才是我師父。」'], '拍拍他的肩')
], { st: 600, exp: 40, items: { q2_boat_core: 1, tr_25: 1 }, bond: { 沈千帆: 15 } }, { pre: 'boat2', when: of(3) });
}

// ---- 鐵無鋒：升階、打造裝備、打靈核 ----------------------------------------------------------------------------------------------------
const tie = PE.of('鐵無鋒'); if (tie && !tie.boat) { tie.boat = 1; const m0 = tie.more; const D_ = (text, choices) => ({ id: 'ppl', seal: '鐵', name: tie.name, title: tie.title, text, choices }), coreDlg = msg => { const c = T.CORECOST, s = B.short(c); return D_((msg || '「靈核？天上掉的叫寶貝，我打的叫手藝。料拿來。」') + '\n\n材料：' + B.costTxt(c) + '\n手上的靈核：' + B.lines({ q2_boat_core: 1 })[0].have, [{ label: '打一顆飛舟靈核', pri: true, disabled: !!s, reason: '還差' + s, act: () => { const r = B.A.coreCraft(); if (!r.ok) return coreDlg('「' + r.why + '。」'); B.snd('hammer'); return coreDlg('三錘下去，爐裡滾出一顆溫熱的珠子。「拿好，別燙著。」（飛舟靈核 ×1）'); } }, { label: '告辭', leave: true, act: () => null }]); };
  tie.more = function (add) { if (B.have) { B.guide = false; const q = B.score(), up = B.grade < 4 && q.total >= q.need; if (B.grade < 4) add('給飛舟升階', () => { setTimeout(() => B.openPanel('grade', { at: 'forge' }), 60); return null; }, { pri: up, note: '評定 ' + q.total + ' / ' + q.need }); add('打造飛舟裝備', () => { setTimeout(() => B.openPanel('up', { at: 'forge', sub: 'eq' }), 60); return null; }); add('打飛舟靈核', () => coreDlg()); } if (m0) m0.apply(this, arguments); }; }

// ---- 渡口、物品頁 ---------------------------------------------------------------------------------------------------------------
B.ferry = () => B.have ? [{ label: '召來「' + B.name + '」', act: () => { setTimeout(() => B.call(), 80); return null; } }, { label: '乘「' + B.name + '」回雲夢仙山', act: () => { setTimeout(() => W2.travel('qz_yunmeng', 'boat'), 80); return null; } }] : [];
B.uses = id => { const o = [], span = (k, n) => { const a = []; T.MAT[k].forEach((c, i) => { if (c[id]) a.push(i + 1); }); if (a.length) o.push('強化' + n + '（' + a[0] + (a.length > 1 ? '～' + a[a.length - 1] : '') + ' 級）'); }; for (const [k, n] of T.LINES) span(k, n); const e = []; for (const k in T.EQ) for (let q = T.EQ[k].min; q < 5; q++) if (T.EQCOST[q][id] && !e.includes(T.GN[q])) e.push(T.GN[q]); if (e.length) o.push('打造' + e.join('、') + '品裝備'); T.UP.forEach((c, i) => { if (c && c[id]) o.push('升' + T.GN[i + 1] + '階'); }); for (const m in T.MATC) if ((T.MATC[m].cost || {})[id]) o.push('船材「' + BK.MATS[m].name + '」'); if (T.CORECOST[id]) o.push('打造飛舟靈核'); if (Object.keys(T.DECO).some(d => T.DECO[d][1][id])) o.push('裝潢'); return o; };

// ---- 儲物艙：採集時多得一份；在泊台可以把材料送回庫房 ------------------------------------------------------------------------------------------------------
const extra = id => { const r = B.have && id && id !== 'stone' && TL.items[id] ? B.stats().extra : 0; if (r && Math.random() < r) { TL.give(id, 1); say('儲物艙多收了一份' + B.nameOf(id)); } }; XX.on('gather', (r, id) => extra(id)); for (const e of ['rockProspect', 'treeTrain']) XX.on(e, (n, o) => extra(o && o.dropId)); XX.on('rabbitHit', (r, k, o) => { if (k) extra(o && o.dropId); });
const stow = B.stow = function () { const st = HOME && HOME.state && HOME.state(); if (!st || !HOME.store || !HOME.store.add) { say('還沒有洞府庫房'); return 0; } let n = 0, k = 0, full = 0; for (const id in TL.items) { const it = TL.items[id]; if (it.kind !== 'mat' || it.quest) continue; const h = TL.has(id) | 0; if (h < 1) continue; const g = Math.min(h, HOME.store.cap() - HOME.store.used()); if (g <= 0) { full = 1; continue; } HOME.store.add(id, g, 1, TL.takeV(id, g)); n += g; k++; if (g < h) full = 1; } say(n ? k + ' 樣材料共 ' + n + ' 份，已送進洞府庫房（強化飛舟時照樣可用）' + (full ? '；庫房滿了' : '') : full ? '庫房滿了，先騰出位子' : '身上沒有要送回去的材料'); if (n) { HOME.save && HOME.save(true); B.snd('ok'); } return n; };

// ---- 同行的人站上甲板 ------------------------------------------------------------------------------------------------------------
const LINES = ['「抓緊，我不太信任你開船。」', '「從這裡看下去，什麼煩惱都很小。」', '「風好大！你說什麼？」', '「下次換我開。」', '「你看，那朵雲像不像三斤叔的饅頭？」']; let said = -1;
function chatter() { if (!F.on || F.mode !== 'fly' || B.film || B.sky.fight) return; const m = (G.mates || [])[0]; if (!m) return; said = (said + 1 + Math.floor(Math.random() * 3)) % LINES.length; say(m.name + '：' + LINES[said]); }
XX.reg('tick', Object.assign(function boatMates() { if (!F.on || !F.b) return; const L = G.mates || []; for (let i = 0; i < L.length && i < 2; i++) { const f = L[i], a = F.b.anchors.crew && F.b.anchors.crew[i]; if (!a) { f.hide = true; continue; } const w = B.point(a); f.hide = false; f.x = w[0]; f.y = w[1]; f.z = w[2]; f.yaw = F.yaw; f.mv = 0; f.air = 0; f.vx = f.vz = 0; } }, { label: 'boatMates' })); XX.on('boatLand', () => { for (const f of G.mates || []) f.hide = false; });

// ---- 朋友的船：十二個字以內說完階、色、材、五行 ---------------------------------------------------------------------------------------------------
const MK = Object.keys(T.MATC), c1 = v => typeof v === 'number' ? v.toString(36) : '-', cv = (c, i) => { const n = parseInt(c, 36); return c === '-' || !(n >= 0 && n < 12) ? undefined : n; void i; };
B.netState = () => { if (!F.on || !B.have) return ''; const s = B.s; return 'bt' + s.grade + c1(s.col.hull) + c1(s.col.sail) + c1(s.col.trim) + Math.max(0, MK.indexOf(s.mat)) + (s.el ? BK.EL.indexOf(s.el) : '-'); };
B.netSpec = t => { const m = /^bt([1-4])([0-9a-b-])([0-9a-b-])([0-9a-b-])(\d)([0-4-])$/.exec(t || ''); if (!m) return null; const mat = MK[+m[5]] || 'pine'; return { grade: +m[1], name: '', lv: { core: 0, hull: 0, sail: 0 }, eq: {}, deco: [], col: { hull: cv(m[2]), sail: cv(m[3]), trim: cv(m[4]) }, mat: T.MATC[mat].g <= +m[1] ? mat : 'pine', el: m[6] === '-' ? '' : BK.EL[+m[6]] }; };
const seen = new Map(); XX.reg('tick', Object.assign(function boatPeers() { const M = XX.mp && XX.mp.live && XX.mp.live(); if (!M || !M.size && !seen.size) return; for (const [id, pr] of M) { const ok = pr.placed && /^bt/.test(pr.state) && XX.mp.samePlace(pr) && XX.state !== 'title'; if (!ok) { if (seen.has(id)) { XX.boatGL.peer(id, null, null); seen.delete(id); } continue; } let q = seen.get(id); if (!q || q.t !== pr.state) { const s = B.netSpec(pr.state); if (!s) continue; seen.set(id, q = { t: pr.state, s, h: q && q.h }); } const h = q.h || [0, 0, 0], sy = sin(pr.yaw), cy = cos(pr.yaw), ps = { x: pr.x - (h[0] * cy + h[2] * sy), y: pr.y - h[1], z: pr.z - (-h[0] * sy + h[2] * cy), yaw: pr.yaw, roll: 0, pitch: 0, sail: 1, wing: .8, speed: Math.min(1, hyp(pr.vx, pr.vz) / 25), bob: .4 }; const b = XX.boatGL.peer(id, q.s, ps); if (b && b.anchors && b.anchors.helm) q.h = b.anchors.helm; } for (const id of [...seen.keys()]) if (!M.has(id)) { XX.boatGL.peer(id, null, null); seen.delete(id); } }, { label: 'boatPeers' }));

// ---- 引路：往煉器坊的光點與輿圖標記；還沒取名的船替沈千帆亮一盞 --------------------------------------------------------------------------------------
const m1 = TL.markers; TL.markers = function () { const b = m1.apply(this, arguments); if (!B.have || !atSect()) return b; const o = b.slice(); if (B.guide) o.unshift({ kind: 'quest', x: 43.9, z: -11.9, name: '煉器坊・鐵無鋒' }); if (!B.s.seen.named) o.push({ kind: 'rumor', x: K.x, z: K.z, name: '沈千帆：放很久了，等你來取名字' }); return o; };
let gt = 0; XX.reg('tick', Object.assign(function boatGuide(dt) { if (!B.guide || F.on || XX.state !== 'play' || (gt -= dt) > 0) return; gt = .55; const x = 43.6, z = -12.4, d = hyp(x - P.x, z - P.z); if (d < 3.2) { B.guide = false; return; } if (d > 300) return; const n = Math.min(8, Math.floor(d / 1.6)), ux = (x - P.x) / d, uz = (z - P.z) / d;      // 一串光點貼著地面往煉器坊流
  for (let i = 0; i < n; i++) { const q = 1.6 + i * 1.6, a = P.x + ux * q, c = P.z + uz * q; B.sky.parts.push({ x: a, y: XX.groundY(a, c, P.y + 2) + .55 + Math.sin(i * .9) * .12, z: c, vx: ux * 3.4, vy: 0, vz: uz * 3.4, g: 0, s: .85, l: 1.15, L: .5, c: [1.5, .95, .3] }); } }, { label: 'boatGuide' }));

// ---- 洞府：飛舟泊台（繫舟石）-------------------------------------------------------------------------------------------------------------
if (HOME && HOME.facility && HOME.item && XX.interior) { const IN = XX.interior, Kt = IN.kit; if (Kt && Kt.farm && !IN.kinds.fc_dock) { const { M } = Kt, { line, arc } = Kt.farm, gold = b => b.mat(M.CERAMIC, [.80, .62, .31]).aux(0);
  IN.kind('fc_dock', { lod: 1, key: () => '1', size: [1.5, 1.5], h: 2, round: 1, contact: .35, on: 'outdoor', onWhy: '要立在露天的地方', lamp: { y: 1.62, r: 6, k: .9, col: [.52, .92, .95], halo: .34, always: 1 }, use: { label: '整備飛舟', r: 2, prio: .5, fn: () => { if (B.have) B.openPanel('view', { at: 'home' }); else say('繫舟石靜靜立著，還沒有船繫在上面'); } }, build(b, o, lod) { const s = lod ? 10 : 22; b.mat(M.STONE, [.74, .78, .80]).aux(0); b.lathe(0, 0, 0, [[.74, 0], [.74, .07], [.66, .10], [.66, .17], [0, .17]], 8); b.mat(M.STONE, [.58, .66, .70]); b.lathe(0, .17, 0, [[.30, 0], [.33, .05], [.24, .16], [.22, .70], [.27, .95], [.33, 1.02], [.33, 1.12], [.22, 1.19], [0, 1.20]], s); gold(b); for (const y of [.40, 1.12]) b.lathe(0, y, 0, [[y < 1 ? .232 : .27, 0], [y < 1 ? .262 : .30, .02], [y < 1 ? .232 : .27, .04]], s); b.mat(M.STRAW, [.90, .76, .50]); for (let i = 0; i < 3; i++) line(b, arc(14, t => [cos(t * PI * 2) * .285, .62 + i * .058 + t * .03, sin(t * PI * 2) * .285]), .030, lod ? 5 : 7); line(b, arc(10, t => [.28 + t * .34, .64 - Math.sin(t * PI) * -.02 - t * .42, .06 + t * .2]), .026, 6); gold(b); line(b, arc(12, t => [Math.sin(t * PI * 2) * .17, 1.58 - cos(t * PI * 2) * .17, 0]), .022, 6); b.mat(M.GLOW, [.42, .92, 1]).aux(0); b.lathe(0, 1.47, 0, [[0, 0], [.07, .05], [.085, .11], [.05, .18], [0, .23]], 12); } });
  HOME.facility('dock', { item: 'dock_home' }); HOME.item('dock_home', { name: '繫舟石', k: 'fc_dock', cat: 'fac', sz: 0, style: 'farm', cost: {}, el: '水', fac: 'dock', one: 1, text: '飛舟認得這塊石頭。站在它旁邊就能整備飛舟' }); } }
})();
