// 99-rq-fac-3-panel.js — 設施（三）：蓋與升級都在這一頁。左邊每項設施現在的樣子，右邊「現在 → 升級後」兩張立體對照、好處、花費，一個主要按鈕；
//   按下去鏡頭移到那件東西前面，敲三下、揚塵、換上新樣子，再回到這一頁。殼是 99-rn-home-4-panel.js 的 #hmK，滑鼠、觸控、手把共用。
//   XX.home：facOpen(id)、facUp(id)、facSkip()、facPlaying、facCard(細看)。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, K = H && H.panel; if (!K || !H.facPut) return;
const D = document, body = D.body, P = S.player, cam = S.cam, PI = Math.PI, TAU = PI * 2, tryq = f => { try { return f(); } catch (e) { return undefined; } }, say = t => tryq(() => XX.ui.toast(t)), snd = k => tryq(() => H.place.snd(k)), sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const CN = ['零', '一', '二', '三', '四', '五'], KAI = '"Kaiti TC","STKaiti","DFKai-SB","BiauKai","KaiTi","Noto Serif TC","Songti TC","PMingLiU",serif', SERIF = '"Noto Serif TC","Songti TC","Source Han Serif TC","PMingLiU",serif', el = (t, c, x, p) => { const e = D.createElement(t); if (c) e.className = c; if (x != null) e.innerHTML = x; if (p) p.appendChild(e); return e; };

// ---- 清單 ---------------------------------------------------------------------------------------------------------------------------------------------------
const GROUP = [['起居', ['bed', 'stove', 'store']], ['營生', ['bench', 'well', 'nursery', 'puppet']], ['修行', ['calm', 'pill', 'array', 'dummy']]];
const TXT = { guest: '有茶、有座、有風。路過的人走累了，自然會進來坐坐。', bed: '一夜好眠，隔天的路就走得遠。', stove: '灶火旺，一鍋能煮的就多。', bench: '手邊的工具齊了，做得出的東西就多。', store: '收成與家具都往這裡放。', well: '田要水，人要喝，茶也要好水。', nursery: '育苗、配土、養肥。田的品級從這裡往上養。', calm: '焚一爐香，坐下來，外頭的事先放著。', pill: '自己的爐子，火候自己最清楚。', array: '把山裡散著的靈氣，一點一點請進院子。', dummy: '出招有多重，打一打就知道。', pen: '牠們的家。住得寬敞，心情也好。', puppet: '木頭做的手腳，一樣知道稻子什麼時候熟。' };
const has = id => !!H.facItem(id), all = () => { const L = GROUP.map(([n, a]) => [n, a.filter(has)]), k = new Set([].concat(...L.map(q => q[1]))), more = Object.keys(H.fac).filter(id => !k.has(id) && has(id)); if (more.length) L.push(['待客與養護', more]); return L; };
const needs = c => Object.keys(c || {}).map(k => { const id = k === '靈石' ? k : H.idOf(k) || k; return { id, name: k, n: c[k], have: H.have(k) }; }), tierOf = id => { const i = H.fac[id].max.findIndex(m => m > 0); return H.TIERS[i]; };
// 某一級的零件：只有三種模樣，之後的級數沿用第三種
const seen = (id, lv) => ({ parts: H.facParts(id, lv), pk: 'fac_' + id + '_' + Math.min(3, lv) });
const thing = (id, lv) => { const N = { guest: ['茅頂草亭', '青瓦竹亭', '碧瓦玉亭'], bed: ['木床', '雕花架子床', '竹紗帳床', '玉屏錦帳床'], stove: ['黃泥土灶', '青磚灶', '竹青釉灶', '赤銅玉灶'], bench: ['工作台', '木作台', '百工台', '天工台'], store: ['儲物箱', '包銅樟木箱', '乾坤寶箱', '玄鐵玉櫃'], well: ['草棚水井', '青石瓦亭井', '蓮臺靈泉', '玉龍靈泉'], nursery: ['竹棚草簾', '瓦簷天窗棚'], dummy: ['練功木人', '五行木人'], calm: ['蓮紋坐臺'], pill: ['八卦丹爐'], array: ['青玉陣盤'], pen: ['茅棚竹籬欄', '青瓦木欄', '玉石小苑', '雲宮獸苑'], puppet: ['傀儡工棚'] }[id]; return N ? N[Math.min(N.length, Math.max(1, lv)) - 1] : (H.facItem(id) || {}).name || ''; };

K.reg('fac', {
  seal: '設', title: '設施', fac: null, cols: 3, lv() { let n = 0, m = 0; for (const [, L] of all()) for (const id of L) { if (H.maxLevel(id) > 0) m++; if (H.level(id) > 0) n++; } return '已有 ' + n + ' / ' + m; },
  foot() { const a = H.medMul ? H.medMul() : 1, b = H.bonusNow ? H.bonusNow() : 0; return '<b>' + H.tier().name + '</b>　靈氣 <b>' + a.toFixed(1) + '</b> 倍　靈韻風水 <b>+' + (b * 100).toFixed(1) + '%</b>'; },
  list() {
    const R = []; for (const [n, L] of all()) { if (!L.length) continue; R.push({ sec: n }); for (const id of L) {
      const f = H.fac[id], lv = H.level(id), mx = H.maxLevel(id), u = H.canUpgrade(id), v = seen(id, Math.max(1, lv)); R.push({ key: id, name: f.name, parts: v.parts, pk: v.pk, lock: mx ? '' : tierOf(id).name, sub: !mx ? tierOf(id).name + '可蓋' : !lv ? '還沒蓋' : CN[lv] + '級' + (u.next ? '' : '・到頂'), cls: u.ok ? 'ok' : '', badge: u.ok ? lv ? '可升' : '可蓋' : '', fresh: u.ok }); } }
    return R;
  },
  detail(q) {
    const id = q.key, f = H.fac[id], lv = H.level(id), u = H.canUpgrade(id), n = u.next, mx = H.maxLevel(id), O = { tall: 1, title: f.name, text: TXT[id] || '', rows: [], btns: [] };
    if (n) {
      const b = seen(id, n); b.label = thing(id, n); if (lv) { const a = seen(id, lv); a.label = thing(id, lv); O.cmp = [a, b]; O.pk = 'c' + a.pk + b.pk; O.tag = CN[lv] + '級 → ' + CN[n] + '級'; O.rows.push(['現在', f.text[lv - 1]]); O.rows.push(['升級後', '<b>' + f.text[n - 1] + '</b>']); } else { Object.assign(O, b, { tag: '還沒蓋' }); O.rows.push(['蓋好後', '<b>' + f.text[0] + '</b>']); const k = IN.kinds[H.facItem(id).k]; O.rows.push(['佔地', k.size[0] * 2 + ' × ' + k.size[1] * 2 + ' 格' + (k.on === 'outdoor' ? '，放在院子裡' : '')]); }
      O.need = needs(u.cost); O.note = u.ok ? '' : '材料還不夠'; O.btns = [{ t: lv ? '升級' : '蓋起來', pri: true, off: !u.ok, fn: () => H.facUp(id) }]; return O;
    }
    Object.assign(O, seen(id, Math.max(1, lv)), { tag: lv ? CN[lv] + '級' : '' }); if (lv) O.rows.push(['現在', f.text[lv - 1]]); else O.rows.push(['蓋好後', f.text[0]]); if (!mx) O.note = '搬到' + tierOf(id).name + '就能蓋'; else if (f.text[lv]) O.note = u.why; else O.note = '已經是最好的了'; return O;
  }
});
H.facOpen = function (id) { if (K.on) K.close(true); if (!K.open('fac')) { if (XX.state === 'menu' && !K.on) XX.setState('play'); return false; } if (id && H.fac[id]) K.select(id); return true; };
H.facCard = function (d) { let n = 0; for (const [, L] of all()) for (const id of L) if (H.canUpgrade(id).ok) n++; const parts = [{ k: 'fc_pill', opt: { lv: 1 } }], o = { key: 'fac', name: '設施', sub: n ? n + ' 項可以動工' : '蓋與升級', cls: n ? 'ok' : '', parts, pk: 'hs_fac', badge: n || '', fresh: 1 }; if (!d) return o; return { title: '設施', parts, pk: 'hs_fac', text: '床、灶、工作台、箱、井，還有丹房、靜室這些，要蓋要升都在這裡。', rows: [], btns: [{ t: '看設施', pri: true, fn: () => H.facOpen() }], note: n ? n + ' 項的材料已經齊了' : '' }; };

// ---- 動工的那一幕 --------------------------------------------------------------------------------------------------------------------------------------------
D.head.appendChild(el('style', null, `
#hmU{position:fixed;inset:0;z-index:46;display:none;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}#hmU.on{display:block}
#hmU:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 46%,rgba(16,10,4,0) 34%,rgba(16,10,4,.52));opacity:0;transition:opacity .5s}#hmU.go:before{opacity:1}
#hmU .bx{position:absolute;left:50%;bottom:calc(11% + env(safe-area-inset-bottom));transform:translate(-50%,14px);opacity:0;display:flex;align-items:center;gap:18px;padding:14px 34px 14px 22px;border-radius:5px;background:linear-gradient(172deg,#f8f1e1,#ecdfc6 72%,#e4d5b7);border:1px solid rgba(112,84,40,.55);box-shadow:0 8px 30px rgba(20,12,4,.42),inset 0 0 0 1px rgba(255,250,235,.6);white-space:nowrap}#hmU.sh .bx{opacity:1;transform:translate(-50%,0);transition:opacity .3s,transform .4s cubic-bezier(.2,.8,.2,1)}
#hmU .bx em{width:60px;height:60px;border-radius:4px;background:#b23a2c;color:#fff3da;font:400 36px/60px ${KAI};text-align:center;font-style:normal;transform:scale(1.8) rotate(-8deg);opacity:0}#hmU.sh .bx em{transform:none;opacity:1;transition:transform .28s .12s cubic-bezier(.3,0,.3,1.3),opacity .16s .12s}
#hmU .bx b{display:block;font:400 30px/1.2 ${KAI};letter-spacing:.12em;color:#26221e}#hmU .bx span{display:block;margin-top:3px;max-width:min(62vw,430px);white-space:normal;font:500 15px/1.5 ${SERIF};color:#6d5a38}
#hmU .sk{position:absolute;right:calc(14px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));min-width:76px;min-height:44px;padding:0 18px;border-radius:22px;border:1px solid rgba(240,214,160,.55);background:rgba(28,19,10,.62);color:#f6e6c2;font:500 16px/1 ${SERIF};letter-spacing:.12em;cursor:pointer}
body.hm-up :is(#xh,#xhMid,#vpad,#tgRet,#xpPrompt,#xhPrompt,#xhToasts,#mjBar,#xhHint,#hmGo,#xhQk,#fmTag){opacity:0!important;pointer-events:none!important}
@media (max-height:480px),(max-width:700px) and (orientation:portrait){#hmK[data-k=fac] .bd .rw{order:0;padding:3px 0}#hmK[data-k=fac] .bd .nd{margin-top:5px}#hmK[data-k=fac] .ds p{display:none}}
@media (max-height:480px){#hmU .bx{padding:8px 24px 8px 14px;bottom:calc(5% + env(safe-area-inset-bottom))}#hmU .bx em{width:46px;height:46px;font-size:28px;line-height:46px}#hmU .bx b{font-size:23px}#hmU .bx span{font-size:14px}}
@media (max-width:560px){#hmU .bx{gap:12px;padding:12px 18px 12px 14px}#hmU .bx em{width:50px;height:50px;font-size:30px;line-height:50px}#hmU .bx b{font-size:25px}#hmU .bx span{font-size:14.5px;max-width:58vw}}
@media (prefers-reduced-motion:reduce){#hmU *{transition:none!important}}`));
let AC = null, NB = null, R = null; const E = {}, U = { on: false };
const tone = (t, f, l, g, type, f1) => { const q = AC.createOscillator(), a = AC.createGain(); q.type = type || 'sine'; q.frequency.setValueAtTime(f, t); if (f1) q.frequency.exponentialRampToValueAtTime(f1, t + l); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .012); a.gain.exponentialRampToValueAtTime(.0001, t + l); q.connect(a); a.connect(AC.destination); q.start(t); q.stop(t + l + .05); };
const hiss = (t, f, l, g) => { if (!NB) { NB = AC.createBuffer(1, AC.sampleRate * .6 | 0, AC.sampleRate); const b = NB.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } const a = AC.createBufferSource(), w = AC.createBiquadFilter(), q = AC.createGain(); a.buffer = NB; w.type = 'bandpass'; w.frequency.value = f; w.Q.value = .8; q.gain.setValueAtTime(g, t); q.gain.exponentialRampToValueAtTime(.0001, t + l); a.connect(w); w.connect(q); q.connect(AC.destination); a.start(t); a.stop(t + l); };
const audio = f => { if (!S.sfx) return; try { AC = AC || new AudioContext(); if (AC.state === 'suspended') AC.resume(); f(AC.currentTime + .01); } catch (e) { /* 沒有聲音也照樣動工 */ } };
const knock = i => audio(t => { tone(t, 210 + i * 26, .16, .16, 'triangle', 84); hiss(t, 1500 + i * 260, .07, .10); });
const chime = () => audio(t => { hiss(t, 520, .5, .07); [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => { tone(t + i * .085, f, 1.5 - i * .1, .060, 'sine'); tone(t + i * .085, f * 2.01, .7, .014, 'sine'); }); });
const spark = (x, y, z, vx, vy, vz, c, s, a, l, k, g) => { if (parts.length > 1300) return; spawnPart(IN.O[0] + x, IN.O[1] + y, IN.O[2] + z, vx, vy, vz, c, s, a, l, k); const p = parts[parts.length - 1]; if (p) p.g = g || 0; }, rn = Math.random, few = () => qName === 'low' ? .4 : 1;
function dust(n) { const q = U; for (let i = 0; i < n * few(); i++) { const a = rn() * TAU, r = .5 + rn() * .3; spark(q.x + Math.cos(a) * q.w * r, .08 + rn() * .2, q.z + Math.sin(a) * q.d * r, Math.cos(a) * (.5 + rn() * .6), .25 + rn() * .5, Math.sin(a) * (.5 + rn() * .6), [.80, .73, .60], .10 + rn() * .08, .28, 1.0 + rn() * .6, 3); } for (let i = 0; i < n * .4 * few(); i++) { const a = rn() * TAU; spark(q.x, q.h * .5, q.z, Math.cos(a) * 1.4, 1.2 + rn() * 1.2, Math.sin(a) * 1.4, [1, .80, .42], .020, .95, .5 + rn() * .3, 0, 5); } }
function bloom() { const q = U; for (let i = 0; i < 64 * few(); i++) { const a = rn() * TAU, r = Math.sqrt(rn()) * .62; spark(q.x + Math.cos(a) * q.w * r, .1 + rn() * q.h * .8, q.z + Math.sin(a) * q.d * r, Math.cos(a) * .25, .55 + rn() * .9, Math.sin(a) * .25, i % 3 ? [1, .86, .48] : [.60, 1, .84], .022 + rn() * .022, .95, 1.4 + rn() * 1.2, 0); } dust(16); const O = IN.O; tryq(() => XX.fx.ring({ x: O[0] + q.x, y: O[1] + q.y + .06, z: O[2] + q.z, r: Math.max(q.w, q.d) * 1.5, element: 'earth', dur: .8, a: .55 })); tryq(() => XX.fx.pillar({ x: O[0] + q.x, y: O[1] + q.y, z: O[2] + q.z, r: Math.max(q.w, q.d) * .5, taper: .9, h: q.h + 1.2, style: 1, element: 'earth', dur: .9, a: .4 })); }
function mk() { if (R) return; R = el('div', null, '<div class="bx"><em></em><div><b></b><span></span></div></div>', body); R.id = 'hmU'; E.em = R.querySelector('em'); E.b = R.querySelector('b'); E.s = R.querySelector('span'); const x = el('button', 'sk', '略過', R); x.type = 'button'; R.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.target === x || U.t > .5) { H.eatClick(); H.facSkip(); } }); }
// 觸控：手指按下就收掉這一層，放開時的 click 會落到底下剛開的面板（正好是關閉鈕）。吃掉那一下
H.eatClick = function () { const f = e => { e.preventDefault(); e.stopImmediatePropagation(); off(); }, off = () => { removeEventListener('click', f, true); clearTimeout(t); }, t = setTimeout(off, 700); addEventListener('click', f, true); };
Object.defineProperty(H, 'facPlaying', { get: () => U.on });
// 付了錢、等級已經存好才開演；中途關掉也不會少東西
H.facUp = function (id) {
  if (U.on || !H.isHome()) return false; const u = H.canUpgrade(id), f = H.fac[id], q = H.facItem(id); if (!u.ok) { snd('no'); say(u.why); return false; }
  if (XX.state === 'play') XX.setState('menu'); if (XX.state !== 'menu') return false;
  H.facHold = 1; let r = null, at = null; try { r = H.upgrade(id); } finally { H.facHold = 0; } if (!r || !r.ok) { snd('no'); say(r && r.why || ''); return false; }
  let o = H.find(q.id)[0]; const fresh = !o && !H.owned(q.id); if (!o && !fresh) { H.facRefresh(id); K.stamp(f.name + ' ' + CN[r.lv] + '級'); snd('done'); K.refresh(); return true; }      // 收在庫房裡：樣子照換
  K.close(true); IN.viewAt = IN.viewAt || { x: IN.toRoom(P.x, P.z)[0], z: IN.toRoom(P.x, P.z)[1], sx: 0, sy: 0 }; if (fresh) { q.opt.lv = 1; at = H.facSpot(id); if (!at) { IN.viewAt = null; H.facPut(id, null); if (XX.state === 'menu') XX.setState('play'); say(f.name + '蓋好了，可是院子裡擺不下。先收在庫房，騰出地方再到「佈置」擺出來。'); return true; } }
  const k = IN.kinds[q.k], p = o || at, a = IN.toRoom(P.x, P.z), rot = p.r & 1; mk(); Object.assign(U, { on: true, id, lv: r.lv, o, at, t: 0, n: 0, sw: 0, x: p.x, z: p.z, y: o ? o.y : IN.heightAt(p.x, p.z), w: k.size[rot ? 1 : 0], d: k.size[rot ? 0 : 1], h: Math.min(2.2, k.h || 1), vx: a[0], vz: a[1], vh: cam.dist, kd: cam.dist, mn: IN.tune.min, cut: IN.cutaway });
  IN.tune.min = Math.min(IN.tune.min, 5); IN.cutaway = 'all'; body.classList.add('hm-up'); H.hush = true; E.em.textContent = CN[r.lv]; E.b.textContent = thing(id, r.lv); E.s.textContent = f.name + '：' + f.text[r.lv - 1]; R.className = 'on'; void R.offsetWidth; R.classList.add('go'); tryq(() => XX.playerFx.meditate(false)); return true;
};
function swap() { if (U.sw) return; U.sw = 1; H.facRefresh(U.id); if (!U.o) U.o = H.facPut(U.id, U.at); }
function finish(re) { if (!U.on) return; swap(); U.on = false; if (U.o) U.o.sq = 1; if (R) R.className = ''; body.classList.remove('hm-up'); H.hush = false; IN.viewAt = null; IN.cutaway = U.cut; IN.tune.min = U.mn; cam.dist = U.kd; const id = U.id; if (re && XX.state === 'menu') { if (!H.facOpen(id) && XX.state === 'menu') XX.setState('play'); } }
H.facSkip = () => { if (U.on) { if (!U.sw) chime(); finish(true); } };
IN._on.push({
  tick(dt, raw) {
    if (!U.on) return; if (XX.state !== 'menu') { finish(false); return; } const d = Math.min(raw || dt, .1); U.t += d; const t = U.t, tall = innerHeight > innerWidth ? 1.3 : 1, k = 1 - Math.exp(-d * 5), H_ = Math.max(5.4, Math.max(U.w, U.d) * 2.2 + U.h * 1.2) * tall * (t > 1.15 ? .94 : 1);
    U.vx += (U.x - U.vx) * k; U.vz += (U.z - U.vz) * k; U.vh += (H_ - U.vh) * k; IN.viewAt = { x: U.vx, z: U.vz, sx: 0, sy: .10 }; cam.dist = U.vh;
    const beat = [.45, .70, .95]; if (U.n < 3 && t > beat[U.n]) { knock(U.n); dust(12 + U.n * 5); U.hit = t; U.n++; } if (U.o && !U.sw) { const q = t - (U.hit || -9); U.o.sq = q < .16 ? 1 - .05 * Math.sin(q / .16 * PI) : 1; }
    if (t > 1.15 && !U.sw) { swap(); chime(); bloom(); R.classList.add('sh'); } if (U.sw && U.o) { const q = (t - 1.15) / .42; U.o.sq = q < 1 ? 1 + .13 * Math.sin(q * PI * 2) * (1 - q) : 1; }
    if (U.sw && t < 2.6 && rn() < .5 * few()) { const a = rn() * TAU; spark(U.x + Math.cos(a) * U.w * .5, .2 + rn() * U.h * .6, U.z + Math.sin(a) * U.d * .5, 0, .35 + rn() * .3, 0, [1, .90, .56], .020, .9, 1.4, 0); } if (t > 3.3) finish(true); void sst;
  }, close() { if (U.on) finish(false); }
});
addEventListener('keydown', e => { if (!U.on || /^F\d+$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && U.t > .3) H.facSkip(); }, true);
})();
