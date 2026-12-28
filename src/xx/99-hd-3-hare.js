// 99-hd-3-hare.js — 比獵兔：東郊草坡上與青梅（或兒時玩伴）比九十息，看誰獵得多（骨架 99-hd-0-core.js；說明 docs/modules/hd.md）
//   對方的手腳開場前就定好：照你近來的成績抓個相近的步調；落後六隻以上會認真起來，腳步快一成多（會先說一聲）
//   場上另放十來隻野兔，只在自己這邊；你獵到的照平常算差事、掉皮肉；對方獵走的不給任何東西
(() => {
'use strict';
const XX = window.XX, HD = XX && XX.hd; if (!HD || !XX.enemySys) return;
const P = S.player, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, TAU = Math.PI * 2, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, pick = L => L[rnd() * L.length | 0];
const CX = 72, CZ = -292, R = 13, T = 90, N = 9, REFILL = 1.9, LOOT = 10, SIGN = { x: 60.6, z: -291.5 }, ES = XX.enemySys, C = () => XX.combat, B = () => XX.bond && XX.bond.state;
const name = () => { try { return (XX.bond && XX.bond.name && XX.bond.name()) || ''; } catch (e) { return ''; } }, she = () => { try { return !!XX.bond.female(); } catch (e) { return true; } }, kid = () => !!XX.romance && !XX.romance.heroOk();
const fill = s => String(s).replace(/\{T\}/g, she() ? '她' : '他').replace(/\{name\}/g, name());
const upper = () => !(XX.interior && XX.interior.active) && !(XX.qingming && XX.qingming.inPlain && XX.qingming.inPlain(P.x, P.z)), y0 = (x, z) => { const g = XX.groundY ? XX.groundY(x, z, hAt(x, z) + 1.5) : hAt(x, z); return isFinite(g) ? g : hAt(x, z); };
const away = () => !name() || !!(XX.lovers && XX.lovers.home && XX.lovers.home(name())) || !!(XX.lifebook && XX.lifebook.gone && XX.lifebook.gone(name()));

// ---- 話 ----
const SAY = {
  go: ['看好了，這回我可不讓你！', '輸了的人，請吃豆沙饅頭。', '別只顧著看我，看兔子！'], kgo: ['我練了好久，今天一定贏你！', '數到三就跑喔，不可以偷跑！'],
  hit: ['又一隻！', '你慢了。', '這隻歸我啦。', '嘿，跑不掉！'], miss: ['哎，差一點！', '溜得真快。', '……剛才那下不算。'], lead: ['照這樣下去，饅頭我吃定了。', '怎麼，昨夜沒睡好？'], back: ['你慢點！也留幾隻給我呀。', '好快……我可要認真了。'], end: ['快快快，沒多少時候了！', '最後一隻，看誰的！'],
  win: ['……好吧，你贏了。我只是早上沒吃飽！明天再比。', '你什麼時候練得這麼快？下回我可不認輸。'], lose: ['贏啦！你別板著臉，兔肉分你一半。', '承讓承讓。其實你最後那幾下，嚇出我一身汗。'], tie: ['一樣多？那就是都贏了。……不行，改天再分個高下。'],
  kwin: ['哇，你好厲害！教我、教我！', '不公平，兔子都往你那邊跑！……好啦，你贏。'], klose: ['我贏了、我贏了！給你摸摸我的木劍，不要難過。', '嘿嘿，其實我每天早上都來追兔子。'], ktie: ['一樣多耶！那我們都是第一名。']
};
const line = k => { const K = 'k' + k; return fill(pick(kid() && SAY[K] ? SAY[K] : SAY[k])); };

// ---- 讓法：修為高的人，兔子身上繫鈴（聽得遠）、先讓幾隻 ----
const BELL = [0, 1, 2, 3], LEAD = [0, 0, 2, 4];
const tier = () => { try { if (XX.realm && XX.realm.isMortal && XX.realm.isMortal()) return 0; const l = XX.player.lv || XX.player.level || 1; return l < 12 ? 1 : l < 30 ? 2 : 3; } catch (e) { return 0; } };
const hcap = t => t ? '你手腳太快，兔子得繫上' + ['', '一', '兩', '三'][BELL[t]] + '枚鈴鐺，你一走近牠們就聽見。' + (LEAD[t] ? '另外先讓' + (LEAD[t] === 2 ? '兩' : '四') + '隻。' : '') : '';

let G = null;
const look = () => { const f = ES.figures.find(f => f.who === name() && f.look && !(G && f === G.f)); if (f) return f.look; const k = kid(), j = !!(XX.townLife && XX.townLife.joined && XX.townLife.joined()); return (k ? (she() ? 'woman,kid,' : 'boy,') : she() ? 'woman,' : 'man,') + (j && !k ? 'young,white,topknot,' : 'young,blue,headband,') + 'sword'; };
const say = (k, force) => { if (!G || !G.f || (!force && G.sayT > 0)) return; G.sayT = 9; const f = G.f; try { XX.greetBubble && XX.greetBubble.say({ name: name(), text: line(k), at: q => { q.x = f.x; q.y = f.y; q.z = f.z; }, h: f.h, love: false }); } catch (e) { /* bubble */ } };
function hare(first) {      // 從草裡鑽出來：離兩人都遠一點
  for (let i = 0; i < 30; i++) { const a = rnd() * TAU, d = R * Math.sqrt(rnd()), x = CX + cos(a) * d, z = CZ + sin(a) * d; if (hyp(x - P.x, z - P.z) < (first ? 6 : 8) || G.f && hyp(x - G.f.x, z - G.f.z) < 5 || !ES.net.canStand(ES.types.yetu, x, z, null)) continue; const e = ES.spawn('yetu', x, z, { solo: true }); if (!e) return; e.solo = true; e.hd = true; e.plain = false; e.beforeDeath = o => plain(e, o); e.hx = CX; e.hz = CZ; G.H.push(e); return; }
}
// 一場前十隻照平常掉皮肉、算差事；之後的（與當天彩頭領完以後的）只計數，不給東西
function plain(e, o) { if (!e.plain || o && o.noCredit) return false; e.beforeDeath = null; C().killEnemy(e, Object.assign({}, o, { noCredit: true })); count(e); return true; }
function begin(c) {
  const t = tier(), pal = !!c.def.duel; G = { H: [], f: null, me: 0, you: pal ? LEAD[t] : 0, t, bell: BELL[t], sayT: 0, add: 0, st: 'wait', q: 0, tg: null, cyc: 0, seen: 0, d10: false, paid: HD.left('hare') > 0, bT: 0 };
  if (pal) { const mk = XX.route.life._int, a = P.yaw + 1.4, x = P.x + sin(a) * 2.2, z = P.z + cos(a) * 2.2; G.f = mk.mkFig({ look: look(), x, y: y0(x, z), z, yaw: P.yaw, who: name(), name: name(), pose: '' }); G.f.hdhare = true;
    const av = HD.rec('hare')[2] || (kid() ? 12 : 17); G.want = clamp(av * (.86 + rnd() * .30) - LEAD[t], 3, 45); G.pace = T / G.want; G.cyc = G.pace * (.3 + rnd() * .3); }
  for (let i = 0; i < N; i++) hare(true);
}
function mine() { if (!name()) return; for (const f of ES.figures) if (f.who === name() && !f.hdhare && !f.hide) { f.hide = true; f.hdhid = true; } const L = XX.playerFx && XX.playerFx.interactables, it = L && L.find(i => i.id === 'bond'); if (it) it.off = true; }
function move(f, x, z, v, dt) { const dx = x - f.x, dz = z - f.z, l = hyp(dx, dz) || 1, a = Math.atan2(dx, dz), d = Math.atan2(sin(a - f.yaw), cos(a - f.yaw)); f.yaw += d * Math.min(1, dt * 9); let s = Math.min(l, v * dt * (Math.abs(d) > 1.6 ? .35 : 1)), nx = f.x + sin(f.yaw) * s, nz = f.z + cos(f.yaw) * s; if (!ES.net.canStand(ES.types.yetu, nx, nz, null)) { nx = f.x + (CX - f.x) * .02; nz = f.z + (CZ - f.z) * .02; } f.x = nx; f.z = nz; f.y += (y0(nx, nz) - f.y) * Math.min(1, dt * 14); f.mv += (clamp(v / 4.4, 0, 1.15) - f.mv) * Math.min(1, dt * 9); f.ph += v * dt * 2.1; return l; }
function rival(dt, c) {      // 看準一隻、追上去、出劍；中了歇口氣，不中再追
  const f = G.f; f.y += (y0(f.x, f.z) - f.y) * Math.min(1, dt * 10); f.aggro = c.ph === 'play'; if (c.ph !== 'play') { f.mv *= .85; if (c.ph !== 'end') { f.yaw += Math.atan2(sin(P.yaw - f.yaw), cos(P.yaw - f.yaw)) * Math.min(1, dt * 4); } else { f.state = 'idle'; f.cur = null; } return; }
  const hot = G.me - G.you >= 6; if (hot && !G.hot) { G.hot = true; say('back', true); } G.cyc -= dt * (hot ? 1.14 : 1); G.q += dt;
  if (G.st === 'swing') { f.stT = G.q; f.mv *= .8; const e = G.tg; if (G.q < .22) { f.state = 'windup'; f.windDur = .22; if (e && e.alive) move(f, e.x, e.z, 4.6, dt); } else if (G.q < .38) { f.state = 'strike'; f.stT = G.q - .22; f.actDur = .16; if (!G.done) { G.done = true; try { sfx('swing', .5); } catch (x) { /* sfx */ } const hit = e && e.alive && hyp(e.x - f.x, e.z - f.z) < 2.5 && (G.late || rnd() < .72); if (hit) { G.you++; HD.kick(HD.H.b); C().damageEnemy(e, 9999, { noCredit: true, silent: true, slot: 'friend', x: f.x, z: f.z }); XX.ui.floatText(e.x, e.y + 1, e.z, name() + ' +1', '#ffb7a6', 1.05); G.cyc += G.pace * (.8 + rnd() * .4); G.late = 0; if (rnd() < .4) say('hit'); XX.emit('hdHit', 'pal', G.you); } else if (rnd() < .5) say('miss'); } } else if (G.q < .72) { f.state = 'recover'; f.stT = G.q - .38; f.recDur = .34; } else { f.state = 'idle'; f.cur = null; G.st = 'seek'; G.q = 0; G.tg = null; } return; }
  if (!G.tg || !G.tg.alive || G.st === 'chase' && G.q > 5) { G.tg = null; let bv = 1e9; for (const e of G.H) { if (!e.alive || !e.hd) continue; const d = hyp(e.x - f.x, e.z - f.z), p = hyp(e.x - P.x, e.z - P.z), v = d + (p < 4 ? 7 : 0) + rnd() * 2; if (v < bv) { bv = v; G.tg = e; } } G.st = 'seek'; G.q = 0; if (!G.tg) { f.mv *= .9; return; } }
  const e = G.tg, d = hyp(e.x - f.x, e.z - f.z), need = d / 5.5 + .8;
  if (G.st === 'seek') { if (G.cyc > need) { if (d > 6.5) move(f, e.x, e.z, 1.9, dt); else { f.mv *= .88; const a = Math.atan2(e.x - f.x, e.z - f.z); f.yaw += Math.atan2(sin(a - f.yaw), cos(a - f.yaw)) * Math.min(1, dt * 4); } if (G.q > 4) { G.q = 0; G.tg = null; } return; } G.st = 'chase'; G.q = 0; }
  if (G.cyc < -G.pace * .5) G.late = 1; move(f, e.x, e.z, G.late ? 7.2 : 6.3, dt); if (d < 4 && e.state !== 'flee' && rnd() < dt * 2.2) spook(e, f, 4);
  if (d < 1.9) { G.st = 'swing'; G.q = 0; G.done = false; f.cur = { anim: pick(['slash', 'thrust', 'slash']) }; }
}
function spook(e, o, far) { const a = Math.atan2(e.x - o.x, e.z - o.z) + (rnd() - .5) * 1.4; let x = e.x + sin(a) * far, z = e.z + cos(a) * far; const l = hyp(x - CX, z - CZ); if (l > R) { x = CX + (x - CX) / l * R; z = CZ + (z - CZ) / l * R; } if (!ES.net.canStand(ES.types.yetu, x, z, null)) { x = CX; z = CZ; } e.state = 'flee'; e.stT = 0; e.calm = 0; e.hopT = .6; e.tx = x; e.tz = z; }
function tick(dt, c) {
  G.sayT -= dt; G.bT -= dt; if (G.f) { mine(); rival(dt, c); }
  for (let i = G.H.length - 1; i >= 0; i--) { const e = G.H[i]; if (!e.alive) { G.H.splice(i, 1); G.add = Math.max(G.add, .9); continue; } e.plain = !G.paid || G.me >= LOOT; if (c.ph === 'play' && G.bell && e.state !== 'flee') { const d = hyp(e.x - P.x, e.z - P.z); if (d < 5 + G.bell * 1.3 && rnd() < dt * 4) { spook(e, P, 6); if (G.bT < 0) { G.bT = .5; HD.snd('bell'); XX.ui.floatText(e.x, e.y + .8, e.z, '叮鈴', '#e8d9a0', .8); } } } }
  if ((G.add -= dt) <= 0 && G.H.length < N && c.ph !== 'end') { G.add = REFILL; hare(false); }
  if (c.ph === 'play' && G.f) { if (!G.go) { G.go = true; say('go', true); } const t = T - c.t; if (t < 12 && !G.d10) { G.d10 = true; say('end', true); } else if (t < T - 20 && t > 15 && (G.chat = (G.chat || 9) - dt) < 0) { G.chat = 14; if (G.you - G.me >= 3) say('lead'); else if (G.me - G.you >= 3) say('back'); } }
  const b = HD.H; if (G.f) { HD.put(b.a, 'a', String(G.me)); HD.put(b.b, 'b', String(G.you)); if (!G.nm) { G.nm = true; b.an.textContent = '你'; b.bn.textContent = name(); } } else { HD.put(b.sc, 'sc', String(G.me)); HD.put(b.sub, 'sb', '隻'); }
}
XX.on('enemyKilled', e => count(e)); function count(e) {
  if (!G || !e || e.type !== 'yetu' || !HD.cur || HD.cur.ph !== 'play') return; const s = String(e.hitSk || '');
  if (e.hitDot || !(s === 'basic' || s.indexOf('volley') === 0)) { XX.ui.floatText(e.x, e.y + 1.1, e.z, '招式打的不算', '#cfc6b4', .95); return; } if (P.fly) { XX.ui.floatText(e.x, e.y + 1.1, e.z, '御空不算', '#cfc6b4', .95); return; }
  G.me++; HD.snd('good'); HD.kick(G.f ? HD.H.a : HD.H.sc); XX.ui.floatText(e.x, e.y + 1.25, e.z, '第 ' + G.me + ' 隻', '#ffe7a6', 1.3); XX.emit('hdHit', 'me', G.me);
}
function clean() { if (!G) return; const g = G; G = null; for (const e of XX.enemies.filter(e => e.hd && e.type === 'yetu')) ES.remove(e); if (g.f) { XX.route.life._int.rmFig(g.f); for (const f of ES.figures) if (f.hdhid) { f.hide = false; f.hdhid = false; } } }
function close(n) {      // 情誼：同門那套自己的數字，幼年與成年各算各的，封頂一百
  const b = B(); if (!b) return 0; let q = null; if (kid()) q = b.kid || (b.kid = { beat: 0, act: null, done: {}, aff: 0 }); else if (XX.romance && XX.romance.ok('bond')) q = b; if (!q) return 0; const a = +q.aff || 0; q.aff = clamp(a + n, 0, 100); try { XX.save.set('bond', b); } catch (e) { /* storage */ } return q.aff - a;
}
const RANK = [[14, '甲'], [9, '乙'], [4, '丙'], [-1, '丁']];
function finish(c) {
  const g = G, pal = !!g.f, rec = HD.rec('hare'), old = rec[0], left = HD.left('hare'), res = !pal ? (g.me > old ? 'win' : 'lose') : g.me > g.you ? 'win' : g.me < g.you ? 'lose' : 'tie'; rec[0] = Math.max(old, g.me); rec[1]++; if (g.me > 0) rec[2] = +(rec[2] ? rec[2] * .55 + g.me * .45 : g.me).toFixed(2);
  const none = g.me === 0, pay = none ? 6 : res === 'win' ? 30 : res === 'tie' ? 24 : 18; let gift = HD.reward('hare', [['coins', pay], ['hareMeat', res === 'win' && !none ? 1 : 0]]); if (pal && left > 0 && !none) { const d = close(res === 'win' ? 1 : 2); if (d > 0) gift += '　與' + name() + '的情誼 +' + d; }
  const back = c.def.back, bye = { label: back ? '回原處' : '告辭', leave: true, act: () => { if (back) hop(back.x, back.z, back.yaw, back.y); return null; } }, stay = { label: '留在草坡', act: () => null };
  const more = { label: '再比一場', pri: true, act: () => { const w = HD.no(); if (w) { XX.ui.toast(w); return null; } setTimeout(() => go(pal, back), 30); return null; } };
  return { name: '比獵兔', big: pal ? g.me + '：' + g.you : g.me, unit: pal ? '' : '隻', grade: pal ? { win: '勝', lose: '負', tie: '和' }[res] : RANK.find(q => g.me >= q[0])[1], gift, rows: [pal ? ['你・' + name(), g.me + '・' + g.you + (LEAD[g.t] ? '（先讓 ' + LEAD[g.t] + '）' : '')] : ['獵得', g.me + ' 隻'], g.bell ? ['兔身繫鈴', g.bell + ' 枚'] : null, g.me > old && old ? ['刷新自己的最多一場', '原 ' + old] : ['自己的最多一場', rec[0] + ' 隻']].filter(Boolean),
    talk: () => pal ? dlg(line(res) + '\n（你 ' + g.me + ' 隻，' + name() + ' ' + g.you + ' 隻）', back ? [more, stay, bye] : [more, bye]) : note('草坡上靜了下來。這一場獵得 ' + g.me + ' 隻。' + (g.me > old && old ? '比從前都多。' : ''), [more, bye]) };
}
const mkDef = (pal, back) => ({ id: 'hare', name: '比獵兔', T, duel: pal, back, tip: '普攻獵兔　招式不算', area: p => hyp(p.x - CX, p.z - CZ) - 22, ready: () => { const K = XX.mobKit; if (!K || !K.want || K.off || !K.names) return true; K.want('hare'); return K.ready ? K.ready('hare') : true; }, begin, tick, clean, finish, over: () => { if (G.f) { G.f.state = 'idle'; G.f.cur = null; } } });
function go(pal, back) { const w = HD.no(); if (w) { if (back) home(w, back); else XX.ui.toast(w); return false; } return HD.start(mkDef(pal, back || null)); }
// 從別處特地過來的：沒比成、比到一半收手，也問一聲要不要回去
function home(t, back) { HD.talk(note(t, [{ label: '回原處', pri: true, act: () => { hop(back.x, back.z, back.yaw, back.y); return null; } }, { label: '留在草坡', leave: true, act: () => null }])); }
XX.on('hdEnd', (id, why, c) => { const b = c && c.def.back; if (id !== 'hare' || !b || (why !== 'quit' && why !== 'left' && why !== 'wait')) return; setTimeout(() => { if (HD.cur || XX.player.dead || XX.state !== 'play' || HD.elsewhere() || XX.fight && XX.fight.on || XX.ui.talkOpen && XX.ui.talkOpen()) return; home('這一場沒有比完。你原先待的地方離這裡不近，要回去嗎？', b); }, 700); });
function hop(x, z, yaw, y) { const f = () => XX.teleport(x, z, yaw || 0, y); if (XX.ui.fade) XX.ui.fade(420, f); else f(); }

// ---- 對話 ----
const dlg = (text, choices) => ({ id: 'hdhare', seal: name()[0] || '獵', name: name(), title: '比獵兔', text: fill(text), choices }), note = (text, choices) => ({ id: 'hdhare', seal: '兔', name: '東郊草坡', title: '木牌', text, choices });
const bye0 = { label: '改天吧', leave: true, act: () => null };
const rule = () => '九十息，看誰獵得多。只算尋常出手，招式打的、天上飛著打的都不算。', far = () => hyp(P.x - CX, P.z - CZ) > R + 6;
const best = () => { const r = HD.rec('hare'), n = HD.left('hare'); return (r[0] ? '\n（你最多的一場：' + r[0] + ' 隻）' : '') + (n ? '\n（今日還有 ' + n + ' 份彩頭）' : '\n（今日彩頭已領完，比著玩）'); };
function ask() {      // 從青梅的對話裡問
  const w = HD.no(); if (w) return dlg(w === '不在鎮上。' ? '「這裡哪來的兔子？回鎮上再比。」' : '「' + w.replace(/。$/, '') + '，晚點再比。」', [bye0]); if (climbing()) return dlg('「現在？先把眼前的路走完，回頭再比。」', [bye0]);
  const f = far(), pos = f ? { x: P.x, z: P.z, yaw: P.yaw, y: P.y } : null;
  return dlg((kid() ? '「比獵兔？好啊好啊！上次你贏，這次換我！」' : '「比獵兔？」{T}眼睛一亮，「小時候你可沒贏過我幾回。」') + '\n' + rule() + (tier() ? '\n「' + hcap(tier()) + '」' : '') + best(), [{ label: f ? '走，去東郊草坡' : '開始', pri: true, act: () => { if (f) { hop(CX - 7, CZ - 6, .85); setTimeout(() => go(true, pos), 900); } else setTimeout(() => go(true), 30); return null; } }, bye0]);
}
const climbing = () => { try { const L = XX.route.life; return !!(L.stage && /climb|ladder|duel|rite/.test(String(L.stage()))) && hyp(P.x - CX, P.z - CZ) > 300; } catch (e) { return false; } };
function sign() {
  const pal = !away(); return note((pal ? '木牌上兩行字，一行工整，一行歪歪扭扭：「東郊草坡，比獵兔。輸的請客。」你一眼認得，下面那行是' + name() + '寫的。' : '木牌上刻著：「東郊草坡，獵兔九十息。」旁邊一道道刻痕，是鄉人留下的數目。') + '\n' + rule() + (tier() ? '\n' + (pal ? hcap(tier()) : '修為在身的人，照例給兔子繫鈴，牠們老遠就聽得見。') : '') + best(), [pal ? { label: '喊' + name() + '來比一場', pri: true, act: () => { if (HD.no()) return note(HD.no(), [bye0]); if (XX.ui.fade) { XX.ui.fade(380, () => 0); setTimeout(() => go(true), 700); } else go(true); return null; } } : null, { label: pal ? '自己練一場' : '獵一場', pri: !pal, act: () => { if (HD.no()) return note(HD.no(), [bye0]); setTimeout(() => go(false), 30); return null; } }, bye0].filter(Boolean));
}
XX.onReady(() => {      // 青梅的對話多一個選項，放在告辭前面
  const U = XX.ui, t0 = U && U.talk; if (!t0) return; U.talk = function (d) { try { if (d && d.id === 'bond' && !HD.cur && HD.open() && Array.isArray(d.choices) && !d.hd) { const i = d.choices.findIndex(c => c && c.leave), k = d.choices.some(c => c && /練習/.test(c.label || '')); if (k) { d.hd = true; d.choices.splice(i < 0 ? d.choices.length : i, 0, { label: '比獵兔（九十息）', act: ask }); } } } catch (e) { XX.logErr('hd.bond', e); } return t0.apply(this, arguments); }; for (const k in t0) U.talk[k] = t0[k];
  const K = XX.qzKit; if (K && K.add && K.M) { const M = K.M, y = hAt(SIGN.x, SIGN.z), txt = (b, s, x, yy, z, h, o) => { const t = XX.interior && XX.interior.kit && XX.interior.kit.text; if (t) t(b, s, x, yy, z, h, o); };
    K.add({ x: SIGN.x, z: SIGN.z, k: 'fieldp', fn(b, lod) { b.push(SIGN.x, y, SIGN.z, -1.62); b.mat(M.WOOD, [.34, .24, .16]); for (const s of [-1, 1]) b.box(s * .62, -.4, 0, .10, 2.05, .10, { ch: .012 }); b.mat(M.PLANK, [.52, .39, .26]); b.box(0, .98, 0, 1.18, .50, .055, { skip: 0 }); if (lod < 2) { b.box(0, .66, .01, 1.02, .20, .04, { skip: 0 }); b.mat(M.CERAMIC, [.93, .86, .66]); txt(b, '比獵兔', 0, 1.23, .031, .31, { n: 44, gap: 1.12 }); const sx = [-.33, -.10, .12, .35], sr = [-.13, .10, -.07, .16], sy = [.752, .775, .745, .768]; for (let i = 0; i < 4; i++) { b.push(sx[i], sy[i], .033, 0, 0, sr[i]); txt(b, '輸的請客'[i], 0, 0, 0, .13 + (i & 1) * .012, { n: 30 }); b.pop(); } b.mat(M.THATCH, [1, .96, .84]); for (const s of [-1, 1]) b.beam([0, 1.82, 0], [0, 1.62, s * .28], 1.6, .05); b.mat(M.CLOTH, [.74, .30, .22]); b.beam([.62, 1.30, .07], [.60, .92, .09], .012, .07); } b.pop(); } }); }
}, 'hd:hare');
const spot = HD.spot({ id: 'hare', x: SIGN.x, y: 0, z: SIGN.z, h: 2.35, name: '東郊草坡・比獵兔', on: () => HD.open() && upper() && HD.left('hare') > 0 }); let it = null, sT = 0;
XX.reg('tick', function hdHare(dt) { if ((sT -= dt) > 0) return; sT = .5; if (!it && XX.playerFx && XX.playerFx.addInteractable) { spot.y = hAt(SIGN.x, SIGN.z); XX.playerFx.addInteractable(it = { id: 'hdhare', x: SIGN.x, y: spot.y, z: SIGN.z, r: 2.6, prio: 1.2, off: true, label: '看木牌・比獵兔', onInteract: () => HD.talk(sign()) }); } if (it) it.off = !HD.open() || !!HD.cur || HD.carding || !upper(); }, 'hdHare');
HD.hare = { go, ask, sign, tier, hcap, away, SIGN, CX, CZ, LEAD, BELL, close, get G() { return G; } };
})();
