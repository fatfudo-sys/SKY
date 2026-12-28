// 99-sw-wei-2-clue.js — 案卷：看證物、聽口供、兩張紙放在一起對照、把證物放到人身上、交出去、認錯人要去道歉。換掉 99-saga-1b-ext.js 的 clue（資料寫法照舊，見 docs/modules/wei.md）。
//   判定的規則在最上面，是純函式，不碰畫面也不碰遊戲（tools/sim-spy.mjs 直接拿來證明只有一種答案）。
(() => {
'use strict';
const XX = window.XX; if (!XX || !XX.saga || !XX.saga.kind) return;
const G = XX.saga, arr = t => (Array.isArray(t) ? t : [t]);

// =====================================================================================================
// 1. 規則。c = 案卷的進度 { seen:[], put:{ 人:[證物] }, bad, sorry, heard:[], cmp:[] }，o = 這一案的資料
// =====================================================================================================
const RULE = {
  need: o => o.need || 2, max: o => o.n || 3,
  named: c => Object.keys(c.put).filter(w => c.put[w].length),
  of: (c, k) => Object.keys(c.put).find(w => c.put[w].indexOf(k) >= 0) || null,
  full: (o, c) => { const L = RULE.named(c); return L.length === RULE.max(o) && L.every(w => c.put[w].length === RULE.need(o)); },
  /** 對不對：指的正好是那幾個人，每個人身上的證物都撐得住 */
  right: (o, c) => RULE.full(o, c) && RULE.named(c).every(w => o.answer[w] && c.put[w].every(k => o.answer[w].indexOf(k) >= 0)),
  /** 這件能不能放到這個人身上；不能就回傳原因 */
  why(o, c, k, w) { if (c.seen.indexOf(k) < 0) return '還沒看過'; if (RULE.of(c, k) === w) return ''; const n = (c.put[w] || []).length, old = RULE.of(c, k); if (n >= RULE.need(o)) return '已經有兩件了，先拿一件下來'; if (!n && RULE.named(c).filter(x => x !== old || c.put[x].length > 1).length >= RULE.max(o)) return '已經指了三個人'; return ''; },
  put(o, c, k, w) { if (w && RULE.why(o, c, k, w)) return false; const old = RULE.of(c, k); if (old) { c.put[old] = c.put[old].filter(x => x !== k); if (!c.put[old].length) delete c.put[old]; } if (w) (c.put[w] || (c.put[w] = [])).push(k); return true; },
  /** 交上去。回傳 { ok } 或 { ok:false, at 問哪一件, who 冤枉了誰, say 只問的那一句 }。這裡就記一次錯 */
  hand(o, c) {
    if (RULE.right(o, c)) return { ok: true, first: !c.bad }; c.bad++;
    const L = RULE.named(c), inn = L.find(w => !o.answer[w]) || null, g = inn ? null : L.find(w => c.put[w].some(k => o.answer[w].indexOf(k) < 0)), k = inn ? c.put[inn][0] : c.put[g].find(x => o.answer[g].indexOf(x) < 0), W = o.wrong || {};
    if (inn && (o.sorry || {})[inn]) c.sorry = inn; return { ok: false, at: k, who: inn, say: W[(inn || g) + '+' + k] || (inn ? W[inn] || W[k] : W[k]) || '' };
  },
  mark: c => (c.bad >= 2 ? 3 : c.bad ? 2 : 1),
  /** 兩件放在一起：說得出關係就給一句，說不出就給 null。次序不分 */
  link: (o, a, b) => { const R = o.link || {}; return R[a + b] || R[b + a] || null; }
};
XX.weiRule = RULE; if (XX.weiRuleOnly) return;

// =====================================================================================================
// 2. 進度與查看
// =====================================================================================================
const D = document, P = S.player, I = G._int, IN = XX.interior, TA = G.tail, hyp = Math.hypot, t_ = s => G.t(String(s)), esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const toast = m => { try { XX.ui.toast(t_(m)); } catch (e) { /* hud */ } }, SITE = () => XX.weiSite || null;
const book = o => { const c = G.wei().clue, k = o.id || 'spy'; if (c.id !== k) { c.id = k; c.seen = []; c.put = {}; c.bad = 0; c.sorry = null; c.heard = []; c.cmp = []; } if (!Array.isArray(c.heard)) c.heard = []; if (!Array.isArray(c.cmp)) c.cmp = []; return c; };
const Q = (o, k) => o.clues.find(q => q.id === k), nm = (o, k) => { const q = Q(o, k); return q ? q.name : k; };
// 現在正在查的那一步
function live() { for (const id in I.ext) { const x = I.ext[id]; if (x.d && x.d.kind === 'clue' && x.st.o.mode !== 'book') return { id, st: x.st, o: x.st.o, c: book(x.st.o) }; } return null; }
function see(o, q) { const c = book(o); if (c.seen.indexOf(q.id) >= 0) return; c.seen.push(q.id); G.save(); if (c.seen.length === o.clues.length) setTimeout(() => toast('能看的都看過了。'), 900); }
const later = f => { setTimeout(() => { try { f(); } catch (e) { XX.logErr('wei.clue', e); } }, 70); return null; };

// =====================================================================================================
// 3. 證物畫出來的樣子（真的把兩張紙擺在眼前，墨點有沒有、青苔在哪裡，自己看得見）
// =====================================================================================================
const KAI = '"Kaiti TC","STKaiti","DFKai-SB","BiauKai","KaiTi","Noto Serif TC","Noto Serif CJK TC",serif';
const V = (s, x, y, z, o) => [...s].map((ch, i) => `<text x="${x}" y="${(y + i * z * 1.12).toFixed(1)}" font-size="${z}" ${o || ''}>${ch}</text>`).join('');
const paper = (bg, inner) => `<svg viewBox="0 0 320 214" xmlns="http://www.w3.org/2000/svg" font-family='${KAI}' fill="#2a221a" text-anchor="middle"><rect x="1" y="1" width="318" height="212" rx="3" fill="${bg}" stroke="#8a744a"/>${inner}</svg>`;
// 輪值：六欄，直書。dots＝末尾有沒有墨點；sl＝字往哪邊斜
const roster = (t, rows, dots, sl, bg) => paper(bg, `<text x="160" y="26" font-size="17" fill="#8a2a20" letter-spacing="8">${t}</text><path d="M14 36H306" stroke="#a5523c"/>` + rows.map((r, i) => { const x = 282 - i * 49; return `<path d="M${x - 24.5} 36V204" stroke="#c9a583" stroke-width=".8"/><g transform="skewX(${sl})" ${sl ? `style="transform-origin:${x}px 120px"` : ''}><text x="${x}" y="54" font-size="13" fill="#6a5a44">${r[0]}</text><text x="${x}" y="73" font-size="15.5"${r[4] ? ' font-weight="700"' : ''}>${r[1]}</text>${V(r[2], x + 10, 97, 15.5)}${V(r[3], x - 9, 97 + 8, 15.5)}</g>${dots ? `<ellipse cx="${x - 9 + (i % 3 - 1)}" cy="${105 + r[3].length * 17.4 + 2}" rx="2.6" ry="2.2" fill="#1c1612"/>` : ''}`; }).join(''));
const ART = {
  roster: () => roster('輪　值', [['初三', '山門', '石敢言', '趙鐵柱'], ['初三', '東坡', '陳松', '李阿牛', 1], ['初三', '膳堂', '小饅頭', '杜小七'], ['初四', '山門', '丁松', '韓石'], ['初四', '東坡', '葉小舟', '容若川'], ['初四', '膳堂', '賀三斤', '蒙薇']], 1, 0, '#efe6cf'),
  copy: () => roster('西門抄本', [['初三', '山門', '石敢言', '趙鐵柱'], ['初三', '西渠', '陳松', '李阿牛', 1], ['初三', '膳堂', '小饅頭', '杜小七'], ['初四', '山門', '丁松', '韓石'], ['初四', '東坡', '葉小舟', '容若川'], ['初四', '膳堂', '賀三斤', '蒙薇']], 0, -3, '#e6dfc8'),
  keys: () => { const K = ['東坡', '東坡', '山門', '丹房', '膳堂', '寒潭'], key = (x, y, c, w) => `<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="${c}" stroke-width="${w || 2.4}"/><path d="M${x} ${y + 8}v34m0-4h8m-8-8h6" fill="none" stroke="${c}" stroke-width="${w || 2.4}"/>`; return paper('#b58b58', `<g>${Array.from({ length: 6 }, (_, i) => `<path d="M0 ${i * 36 + 20}C90 ${i * 36 + 12} 210 ${i * 36 + 30} 320 ${i * 36 + 18}" stroke="#9a7040" fill="none" opacity=".6"/>`).join('')}</g>` + K.map((n, i) => { const x = 34 + i * 50; return `<rect x="${x - 19}" y="14" width="38" height="18" fill="#ecdcb4" stroke="#6a4a24" stroke-width=".7"/><text x="${x}" y="28" font-size="13">${n}</text>${key(x, 50, '#4a463f')}`; }).join('') + `<path d="M14 104H306" stroke="#7a5228" stroke-width="1.4"/>`
    + `<rect x="66" y="112" width="44" height="19" fill="#ecdcb4" stroke="#6a4a24" stroke-width=".7"/><text x="88" y="127" font-size="14">西渠</text>${key(88, 145, '#4a463f')}<g transform="rotate(-4 44 176)"><rect x="12" y="156" width="62" height="42" fill="#f3ecd8" stroke="#9a8458" stroke-width=".7"/><text x="43" y="173" font-size="13">丁松</text><text x="43" y="190" font-size="12">亥借子還</text></g>`
    + `<ellipse cx="228" cy="146" rx="30" ry="25" fill="#6e4a22" opacity=".55"/><rect x="206" y="112" width="44" height="19" fill="#ecdcb4" stroke="#6a4a24" stroke-width=".7"/><text x="228" y="127" font-size="14">西渠</text>${key(228, 145, '#d9d2bd', 3)}<path d="M223 137l5-4 5 4" stroke="#fff6d0" stroke-width="3" fill="none"/><rect x="214" y="192" width="28" height="18" fill="#f3ecd8" stroke="#9a3a2c"/><text x="228" y="206" font-size="14" fill="#9a2a20">孫</text>`); },
  fire: () => paper('#dfd0ac', `<path d="M160 6V208" stroke="#a88c58"/><path d="M0 170Q60 150 80 214H0z" fill="#8a7046" opacity=".28"/>` + [['初一', '夜查五號火口', '鍾離火'], ['初二', '夜查六號火口', '蘇木'], ['初三', '夜查七號火口', '李阿牛'], ['初四', '夜查五號火口', '柏青']].map((r, i) => { const x = 290 - i * 34 - (i > 3 ? 20 : 0); return V(r[0], x, 26, 12, 'fill="#6a5a44"') + V(r[1], x, 60, 14.5, i === 2 ? 'font-weight="700"' : '') + V(r[2], x, 162, 14); }).join('') + V('丹峰火簿', 118, 40, 17, 'fill="#6a4a2a"') + `<text x="52" y="126" font-size="58" fill="#6e2018" transform="rotate(-5 52 110)">錢</text><text x="52" y="160" font-size="12" fill="#6a5a44">以上四筆，親見</text>`),
  port: () => { let g = ''; const R = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(77); for (let j = 0; j < 7; j++) for (let i = -1; i < 9; i++) g += `<rect x="${i * 40 + (j & 1) * 20}" y="${j * 31}" width="38" height="29" fill="hsl(20 ${10 + R() * 8}% ${31 + R() * 9}%)"/>`; let m = ''; const L = [[108, 60], [126, 86], [120, 108], [146, 126], [160, 152], [154, 176]], L2 = [[126, 86], [160, 82], [190, 66]]; for (const T of [L, L2]) for (let i = 0; i < T.length - 1; i++) for (let k = 0; k < 13; k++) { const t = R(), x = T[i][0] + (T[i + 1][0] - T[i][0]) * t + (R() - .5) * 13, y = T[i][1] + (T[i + 1][1] - T[i][1]) * t + (R() - .5) * 11; m += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(2 + R() * 4.2).toFixed(1)}" fill="hsl(${84 + R() * 22} ${28 + R() * 16}% ${24 + R() * 16}%)"/>`; } for (let k = 0; k < 40; k++) m += `<circle cx="${(98 + R() * 124).toFixed(1)}" cy="${(180 + R() * 10).toFixed(1)}" r="${(2 + R() * 4).toFixed(1)}" fill="hsl(${84 + R() * 22} 30% ${22 + R() * 15}%)"/>`;
    return paper('#4a3c34', g + `<path d="M84 190V104A76 76 0 0 1 236 104V190z" fill="#8f8a7e"/><path d="M98 188V104A62 62 0 0 1 222 104V188z" fill="#bcb198"/><path d="M${L.map(p => p.join(' ')).join('L')}M${L2.map(p => p.join(' ')).join('L')}" stroke="#2a241c" stroke-width="4" fill="none"/>${m}<rect x="122" y="6" width="76" height="24" fill="#5a3c24" stroke="#2c1c10"/><text x="160" y="24" font-size="17" fill="#ecd49a">七號</text>`); },
  goods: () => paper('#e9e1cb', `<path d="M160 6V208" stroke="#b0a078"/>` + [['補瓦用釘', '一寸', '二百'], ['修陣用鐵', '七寸', '三根'], ['燈座', '四寸', '十二']].map((r, i) => { const x = 288 - i * 44; return `<path d="M${x - 22} 14V200" stroke="#cdb98e" stroke-width=".8"/>` + V(r[0], x, 38, 17, i === 1 ? 'font-weight="700"' : '') + V(r[1], x, 122, 16) + V(r[2], x, 168, 16); }).join('') + V('器物進出', 122, 40, 16, 'fill="#5a5444"') + `<text x="54" y="122" font-size="52" fill="#3a3a34">吳</text><text x="58" y="156" font-size="11" fill="#6a5a44">鐵料出自本山煉器坊</text>`),
  iron: () => paper('#43392f', `<path d="M0 150H320V214H0z" fill="#5c4a38"/>` + [[52, 38, '一寸'], [104, 58, '二寸'], [160, 82, '三寸'], [216, 104, '四寸']].map(([x, h, n]) => `<path d="M${x - 9} ${158 - h}h18l-4 7h-10zM${x - 4.5} ${165 - h}h9L${x} 158z" fill="#a9a49a" stroke="#26211c"/><text x="${x}" y="182" font-size="15" fill="#e6d8b4">${n}</text>`).join('') + `<path d="M276 20V158" stroke="#a9a49a" stroke-dasharray="5 6" fill="none"/><text x="276" y="182" font-size="15" fill="#9c8c70">七寸</text><text x="276" y="100" font-size="30" fill="#c0563c">無</text>`),
  sword: () => paper('#cdbf9f', `<g transform="rotate(-7 160 60)"><rect x="24" y="50" width="196" height="17" rx="7" fill="#a8432e"/><rect x="24" y="50" width="16" height="17" fill="#d8b45a"/><rect x="204" y="50" width="16" height="17" fill="#d8b45a"/><path d="M222 44h9v29h-9z" fill="#d8b45a"/><rect x="231" y="52" width="54" height="13" rx="4" fill="#3a2a22"/><circle cx="289" cy="58" r="7" fill="#d8b45a"/></g><g transform="rotate(3 170 150)"><rect x="72" y="94" width="190" height="104" fill="#f6efdc" stroke="#a08a5c"/><path d="M118 94V198M190 94V198" stroke="#a08a5c" stroke-width=".7" stroke-dasharray="3 3"/>` + V('青州鐵鋪', 242, 116, 15) + V('劍一口', 208, 116, 14) + V('分三年付清', 172, 114, 13.5) + V('丁松', 138, 116, 14) + `<rect x="84" y="150" width="26" height="36" fill="none" stroke="#b23a2c" stroke-width="2"/><text x="97" y="165" font-size="12" fill="#b23a2c">鐵</text><text x="97" y="180" font-size="12" fill="#b23a2c">鋪</text></g>`),
  cat: () => paper('#26303a', `<circle cx="268" cy="38" r="17" fill="#f0e6c4"/><path d="M0 164Q90 140 180 158T320 150V214H0z" fill="#33432f"/><path d="M20 158l5-20 4 18zM290 150l4-24 5 22zM60 154l3-15 4 14z" fill="#4a5f3d"/><g fill="#d08a42"><ellipse cx="136" cy="146" rx="33" ry="24"/><circle cx="106" cy="122" r="16"/><path d="M94 114l0-15 11 9zM107 107l10-10 3 14z"/><path d="M166 154q34 6 26-24" stroke="#d08a42" stroke-width="9" fill="none" stroke-linecap="round"/></g><path d="M126 126l4 22M140 123l3 24M153 128l1 20" stroke="#8e4f1e" stroke-width="4"/><path d="M98 122l5 2M109 123l-4 1" stroke="#2a180c" stroke-width="2"/><path d="M56 158h36l-7 15h-22z" fill="#dfe4e2" stroke="#6a7a80"/><path d="M62 157q12-9 24 0" stroke="#9aa8a8" stroke-width="4" fill="none"/>`)
};
const art = q => { try { return ART[q.art] ? ART[q.art]() : ''; } catch (e) { XX.logErr('wei.art', e); return ''; } };

// =====================================================================================================
// 4. 畫面 #weiBook：案卷（人、證物、對照）與單獨一件的樣子（.vw）
// =====================================================================================================
let R = null, B = null; const U = { on: false, sel: null, who: null, cmp: false, judge: false, fresh: false, shut: null }, E = {};
const SERIF = '"Noto Serif TC","Songti TC","Source Han Serif TC","PMingLiU",serif', el = (t, c, x, p) => { const e = D.createElement(t); if (c) e.className = c; if (x != null) e.innerHTML = x; if (t === 'button') e.type = 'button'; if (p) p.appendChild(e); return e; };
function build() {
  el('style', null, `
#weiBook{position:fixed;inset:0;z-index:41;display:none;align-items:center;justify-content:center;font-family:${SERIF};color:#2a221a;background:rgba(18,12,6,.62);-webkit-tap-highlight-color:transparent}#weiBook.on{display:flex}#weiBook *{box-sizing:border-box}
#weiBook .bk{display:grid;grid-template:"hd hd" auto "wh ev" minmax(0,1fr) "dt dt" auto/minmax(0,1fr) minmax(0,1.06fr);gap:10px 16px;width:min(1120px,calc(100vw - 24px));height:min(690px,calc(100vh - 20px));height:min(690px,calc(100dvh - 20px));padding:14px 20px 16px;border-radius:4px}
#weiBook .hd{grid-area:hd;display:flex;align-items:center;gap:14px;border-bottom:1px solid rgba(110,84,40,.4);padding-bottom:8px}#weiBook .hd b{font:400 27px/1.1 ${KAI};letter-spacing:.14em}#weiBook .hd span{font-size:14px;color:#6a5a44;flex:1}#weiBook .mk{display:flex;gap:9px}
#weiBook .mk i{width:42px;height:42px;display:grid;place-items:center;border:2px dashed rgba(150,46,32,.55);border-radius:50%;font:400 22px/1 ${KAI};font-style:normal;color:#9a2a20}#weiBook .mk i.h{border-style:solid;background:rgba(170,50,36,.13)}#weiBook .mk i.f{border-style:solid;border-color:#8a2018;background:#a8301f;color:#fff0dc}
#weiBook h4{margin:0 0 6px;font:600 14px/1.2 ${SERIF};letter-spacing:.2em;color:#7a6440}#weiBook .wh{grid-area:wh;min-height:0;overflow:auto}#weiBook .ev{grid-area:ev;min-height:0;overflow:auto}#weiBook .gw{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#weiBook .ge{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
#weiBook .cd{position:relative;display:block;width:100%;text-align:left;padding:8px 10px;color:inherit;font:inherit;background:rgba(255,252,242,.62);border:1px solid rgba(110,84,40,.45);border-radius:4px;cursor:pointer;min-height:44px}#weiBook .cd:hover{background:rgba(255,252,242,.95)}#weiBook .cd:focus-visible{outline:3px solid #c8952e;outline-offset:1px}#weiBook .cd.sel{border-color:#a8301f;box-shadow:0 0 0 2px #a8301f}
#weiBook .pw{min-height:118px}#weiBook .pw b{font:400 19px/1.2 ${KAI};letter-spacing:.06em}#weiBook .pw small{display:block;font-size:13px;line-height:1.35;color:#6a5a44}#weiBook .pw .sl{display:grid;gap:4px;margin-top:6px}#weiBook .pw .sl i{font-style:normal;font-size:13.5px;line-height:1.25;padding:4px 7px;border:1px dashed rgba(110,84,40,.5);border-radius:3px;color:#9a8a6a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#weiBook .pw .sl i.f{border:1px solid #a8301f;color:#7a1c12;background:rgba(170,50,36,.08)}#weiBook .pw .q{position:absolute;right:8px;top:8px;font-size:12.5px;color:#2b6a56}#weiBook.pick .pw:not(.no){background:rgba(255,240,196,.95);border-color:#b8862a}#weiBook .pw.no{opacity:.62}
#weiBook .cv{padding:5px 5px 6px;text-align:center}#weiBook .cv svg{display:block;width:100%;height:auto;border-radius:2px;pointer-events:none}#weiBook .cv b{display:block;margin-top:4px;font:600 14.5px/1.25 ${SERIF}}#weiBook .cv small{display:block;font-size:12.5px;line-height:1.25;color:#8a2a20;min-height:1.25em}#weiBook .cv.un{display:grid;place-items:center;border-style:dashed;color:#9a8a6a;cursor:default;font-size:14px}#weiBook .cv .lie{position:absolute;right:4px;top:4px;padding:2px 6px;font-size:12px;color:#fff3da;background:#8a2018;border-radius:2px}
#weiBook .dt{grid-area:dt;display:flex;align-items:center;gap:12px;min-height:66px;padding-top:9px;border-top:1px solid rgba(110,84,40,.4)}#weiBook .dt p{flex:1;margin:0;font-size:15px;line-height:1.55;max-height:98px;overflow:auto;white-space:pre-line}#weiBook .dt p em{font-style:normal;color:#2b6a56}#weiBook .dt .r{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}#weiBook .xh-btn{letter-spacing:.08em;text-indent:.08em;min-height:44px;padding:6px 16px;white-space:nowrap}
#weiBook .vw{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(18,12,6,.66)}#weiBook .vw.on{display:flex}#weiBook.only .bk{display:none}#weiBook .vb{display:flex;flex-direction:column;gap:10px;width:min(760px,calc(100vw - 24px));max-height:calc(100vh - 20px);max-height:calc(100dvh - 20px);padding:16px 22px 18px;border-radius:4px}#weiBook .vb h3{margin:0;font:400 25px/1.2 ${KAI};letter-spacing:.1em;text-align:center}#weiBook .vb .a{display:flex;gap:14px;justify-content:center;min-height:0;flex:0 1 auto}#weiBook .vb .a svg{display:block;flex:1 1 0;min-width:0;max-width:560px;max-height:min(46vh,370px);filter:drop-shadow(0 4px 10px rgba(40,26,8,.35))}#weiBook .vb .t{overflow:auto;font-size:17px;line-height:1.75;white-space:pre-line;min-height:3.4em}#weiBook .vb .t em{display:block;font-style:normal;color:#2b6a56}#weiBook .vb .r{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
body.wei-book :is(#xhPrompt,#xpPrompt,#xhMid,#tgRet,#weiGo,#xhHint){opacity:0!important;pointer-events:none!important}#weiBook svg{overflow:hidden}
@media (max-height:640px) and (orientation:landscape){#weiBook .gw{grid-template-columns:repeat(3,minmax(0,1fr))}#weiBook .gw{grid-auto-rows:minmax(0,1fr)}#weiBook .pw{min-height:0}#weiBook .gw,#weiBook .ge{height:calc(100% - 23px)}#weiBook .ge{grid-auto-rows:minmax(0,1fr)}#weiBook .cv{display:flex;flex-direction:column;min-height:0;padding:4px}#weiBook .cv.un{display:grid}#weiBook .cv svg{flex:1 1 0;min-height:0}#weiBook .cv b{font-size:13.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#weiBook .cv small{font-size:12px;min-height:0}}
@media (max-height:480px){#weiBook .gw,#weiBook .ge{height:100%}#weiBook .cv small{display:none}#weiBook .bk{padding:8px 12px;gap:6px 10px}#weiBook .hd{padding-bottom:5px}#weiBook .hd b{font-size:21px}#weiBook .mk i{width:32px;height:32px;font-size:17px}#weiBook .gw{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}#weiBook .ge{gap:5px}#weiBook h4{display:none}#weiBook .pw{min-height:0;padding:5px 7px}#weiBook .pw b{font-size:16px}#weiBook .pw small{display:none}#weiBook .pw .q{top:6px;right:6px;font-size:12px}#weiBook .pw .sl{margin-top:3px;gap:3px}#weiBook .pw .sl i{padding:2px 5px;font-size:12.5px}#weiBook .cv b{font-size:13px;margin-top:2px}#weiBook .cv small{font-size:12px}#weiBook .dt{min-height:52px;padding-top:5px}#weiBook .dt p{font-size:13.5px;max-height:50px}#weiBook .vb{flex-direction:row;flex-wrap:wrap;padding:8px 14px;gap:6px 14px;align-items:center;justify-content:center;width:min(860px,calc(100vw - 16px))}#weiBook .vb h3{width:100%;font-size:20px}#weiBook .vb .a{flex:1 1 46%}#weiBook .vb .t{flex:1 1 40%;font-size:15px;max-height:52vh}#weiBook .vb .r{width:100%}#weiBook .vb .a svg{max-height:52vh}}
@media (max-width:640px) and (orientation:portrait){#weiBook .bk{grid-template:"hd" auto "wh" auto "ev" minmax(0,1fr) "dt" auto/minmax(0,1fr);width:calc(100vw - 12px);height:calc(100dvh - 12px);padding:10px 10px 12px;gap:8px}#weiBook .hd b{font-size:22px}#weiBook .hd span{font-size:12.5px}#weiBook .mk i{width:34px;height:34px;font-size:18px}#weiBook .gw{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}#weiBook .pw{padding:6px 7px;min-height:98px}#weiBook .pw b{font-size:16.5px}#weiBook .pw small{font-size:12px}#weiBook .pw .q{position:static;display:block}#weiBook .pw .sl i{font-size:12.5px;padding:3px 5px}#weiBook .dt{flex-direction:column;align-items:stretch;gap:7px}#weiBook .dt p{max-height:112px;font-size:14.5px}#weiBook .dt .r{justify-content:center}#weiBook .vb .a.two{flex-direction:column;align-items:center}#weiBook .vb .a.two svg{flex:none;height:27vh;width:100%}#weiBook .vb{padding:14px 14px 16px}}
#weiGo{position:fixed;z-index:24;display:none;align-items:center;gap:7px;min-height:44px;padding:5px 14px 5px 8px;color:#f6ead0;font:400 17px/1 ${KAI};letter-spacing:.12em;background:rgba(34,24,14,.72);border:1px solid rgba(226,184,110,.65);border-radius:23px;cursor:pointer;left:calc(14px + env(safe-area-inset-left));top:calc(238px + env(safe-area-inset-top));touch-action:manipulation}#weiGo.on{display:flex}#weiGo svg{width:27px;height:27px}#weiGo:hover{background:rgba(70,46,22,.9)}#weiGo u{text-decoration:none;font:600 13px/1 ${SERIF};letter-spacing:0;color:#f0c878}
`, D.head);
  R = el('div'); R.id = 'weiBook'; R.setAttribute('role', 'dialog'); R.setAttribute('aria-label', '案卷'); const k = el('div', 'bk xh-paper', null, R); E.hd = el('div', 'hd', null, k); E.wh = el('div', 'wh', '<h4>人</h4>', k); E.gw = el('div', 'gw', null, E.wh); E.ev = el('div', 'ev', '<h4>證物</h4>', k); E.ge = el('div', 'ge', null, E.ev); E.dt = el('div', 'dt', null, k); E.vw = el('div', 'vw', null, R); E.vb = el('div', 'vb xh-paper', null, E.vw); D.body.appendChild(R);
  R.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-a]'); if (!b || !R.contains(b) || b.disabled) return; e.stopPropagation(); if (e.isTrusted && performance.now() - U.t0 < 250) return;      // 剛翻開就連按的不算
    act(b.dataset.a, b.dataset.k); });
  R.addEventListener('contextmenu', e => e.preventDefault());
}
const btn = (a, t, c, k) => `<button type="button" class="xh-btn ${c || ''}" data-a="${a}"${k ? ` data-k="${k}"` : ''}>${t}</button>`;
function draw(focus) {
  const L = live(); if (!L || !R) return; const { o, c } = L, N = RULE.named(c), sel = U.sel; R.classList.toggle('pick', !!sel && !U.cmp);
  E.hd.innerHTML = `<b>案卷</b><span>${esc(c.seen.length < o.clues.length ? '還有 ' + (o.clues.length - c.seen.length) + ' 處沒看' : '能看的都看過了')}　・　三枚暗記，三個人，每人兩件</span><div class="mk">${[0, 1, 2].map(i => { const w = N[i]; return `<i class="${w ? c.put[w].length >= RULE.need(o) ? 'f' : 'h' : ''}">${w ? w[0] : ''}</i>`; }).join('')}</div>`;
  E.gw.innerHTML = o.who.map(w => { const p = c.put[w] || [], no = sel && !U.cmp && RULE.why(o, c, sel, w), T = (o.talk || {})[w] || {}; return `<button type="button" class="cd pw${no ? ' no' : ''}${U.who === w ? ' sel' : ''}" data-a="who" data-k="${w}"><b>${w}</b><small>${esc(T.duty || '')}</small>${c.heard.indexOf(w) >= 0 ? '<span class="q">問過</span>' : ''}<span class="sl">${Array.from({ length: RULE.need(o) }, (_, i) => `<i class="${p[i] ? 'f' : ''}">${p[i] ? esc(nm(o, p[i])) : '　'}</i>`).join('')}</span></button>`; }).join('');
  E.ge.innerHTML = o.clues.map(q => c.seen.indexOf(q.id) < 0 ? '<div class="cd cv un">還沒看到</div>' : `<button type="button" class="cd cv${sel === q.id ? ' sel' : ''}" data-a="ev" data-k="${q.id}">${art(q)}<b>${esc(q.name)}</b><small>${RULE.of(c, q.id) ? '在' + RULE.of(c, q.id) + '那裡' : ''}</small>${c.bad >= 3 && (o.lie || []).indexOf(q.id) >= 0 ? '<span class="lie">在說謊</span>' : ''}</button>`).join('');
  let t = '選一件證物，再選一個人。', b = ''; const fact = c.cmp.map(x => RULE.link(o, x[0], x[1])).filter(Boolean);
  if (sel && U.cmp) { t = '「' + nm(o, sel) + '」要跟哪一件放在一起看？'; b = btn('nocmp', '不對了'); }
  else if (sel) { const q = Q(o, sel), w = RULE.of(c, sel); t = '「' + q.name + '」' + (w ? '，在' + w + '那裡。' : '。要放到誰身上？'); b = btn('view', '看原件') + btn('cmp', '跟別件對照') + (w ? btn('off', '拿下來') : ''); }
  else if (U.who) { const T = (o.talk || {})[U.who] || {}, hd = c.heard.indexOf(U.who) >= 0; t = U.who + '：' + (T.duty || '') + '\n' + (hd ? '說過：' + (T.note || '') : '還沒跟這個人說過話。'); }
  else if (fact.length) t += '\n<em>' + fact.map(esc).join('\n') + '</em>';
  E.dt.innerHTML = `<p>${t.indexOf('<em>') >= 0 ? t_(t) : esc(t_(t))}</p><div class="r">${b}${U.judge && RULE.full(o, c) && !sel ? btn('hand', '交給' + G.who(o.judge).name, 'pri') : ''}${btn('close', '收起')}</div>`;
  if (focus !== false) { const f = focus && R.querySelector(focus) || (R.contains(D.activeElement) ? null : R.querySelector('.ge button') || R.querySelector('button')); if (f) f.focus({ preventScroll: true }); }
}
// 一件的樣子。only：只看這一件（在山上看到的當下）
function view(k, only) {
  const L = live(); if (!L) return; const q = Q(L.o, k); if (!q) return; const more = q.more && U.more === k;
  E.vb.innerHTML = `<h3>${esc(q.name)}</h3><div class="a">${art(q)}</div><div class="t">${esc(t_(arr(q.text).join('\n')))}${more ? '<em>' + esc(t_(q.more)) + '</em>' : ''}</div><div class="r">${q.more && !more ? btn('more', '再看一眼', '', k) : ''}${only ? btn('book', '翻開案卷') + btn('shut', '記下', 'pri') : btn('unview', '放回去', 'pri')}</div>`;
  U.vk = k; U.only = !!only; R.classList.toggle('only', !!only); E.vw.classList.add('on'); focusIn(E.vb);
}
function pair(a, b) {
  const L = live(); if (!L) return; const { o, c } = L, s = RULE.link(o, a, b), key = [a, b].sort(); if (s && !c.cmp.some(x => x[0] === key[0] && x[1] === key[1])) { c.cmp.push(key); G.save(); }
  E.vb.innerHTML = `<h3>${esc(nm(o, a))}　・　${esc(nm(o, b))}</h3><div class="a two">${art(Q(o, a))}${art(Q(o, b))}</div><div class="t">${s ? '<em>' + esc(t_(s)) + '</em>' : '看不出什麼關係。'}</div><div class="r">${btn('unview', '放回去', 'pri')}</div>`;
  U.vk = null; U.only = false; R.classList.remove('only'); E.vw.classList.add('on'); focusIn(E.vb);
}
const focusIn = p => { const b = [...p.querySelectorAll('button')], f = b.find(x => x.classList.contains('pri')) || b[0]; if (f) f.focus({ preventScroll: true }); };
function act(a, k) {
  const L = live(); if (!L) { close(); return; } const { o, c } = L;
  if (a === 'close') return close(); if (a === 'shut') return close(); if (a === 'more') { U.more = k; return view(k, U.only); }
  if (a === 'book') { E.vw.classList.remove('on'); R.classList.remove('only'); U.only = false; U.sel = U.vk; U.who = null; U.cmp = false; return draw('.pw'); }
  if (a === 'unview') { E.vw.classList.remove('on'); U.cmp = false; return draw('.cv.sel'); }
  if (a === 'ev') { if (U.cmp && U.sel && k !== U.sel) { U.cmp = false; return pair(U.sel, k); } U.cmp = false; U.who = null; U.sel = U.sel === k ? null : k; return draw(`.cv[data-k="${k}"]`); }
  if (a === 'who') { if (!U.sel || U.cmp) { U.cmp = false; U.sel = null; U.who = U.who === k ? null : k; return draw(`.pw[data-k="${k}"]`); } if (RULE.of(c, U.sel) === k) { RULE.put(o, c, U.sel, null); G.save(); U.sel = null; return draw(`.pw[data-k="${k}"]`); } const y = RULE.why(o, c, U.sel, k); if (y) { E.dt.querySelector('p').textContent = y + '。'; return; } RULE.put(o, c, U.sel, k); G.save(); U.sel = null; U.who = null; return draw(RULE.full(o, c) && U.judge ? '.dt .pri' : `.pw[data-k="${k}"]`); }
  if (a === 'view') { U.more = U.sel; return view(U.sel, false); } if (a === 'cmp') { U.cmp = true; return draw('.cv:not(.sel):not(.un)'); } if (a === 'nocmp') { U.cmp = false; return draw('.cv.sel'); }
  if (a === 'off') { RULE.put(o, c, U.sel, null); G.save(); return draw('.cv.sel'); }
  if (a === 'hand') { close(); later(() => { const q = live(); if (q) XX.ui.talk(judge(q.id, q.st, true)); }); }
}
function show() { if (!R) build(); if (U.on) return true; if (XX.state === 'play') XX.setState('menu'); if (XX.state !== 'menu') return false; U.on = true; U.t0 = performance.now(); R.classList.add('on'); D.body.classList.add('wei-book'); return true; }
function open(o) { const L = live(); if (!L || !show()) return false; U.sel = null; U.who = null; U.cmp = false; U.judge = !!(o && o.judge); U.more = null; E.vw.classList.remove('on'); R.classList.remove('only'); draw('.ge button'); return true; }
function look1(k) { const L = live(); if (!L || !show()) return false; U.sel = U.who = null; U.cmp = false; U.judge = false; U.more = null; view(k, true); return true; }
function close() { if (!U.on) return; U.on = false; R.classList.remove('on', 'only'); E.vw.classList.remove('on'); D.body.classList.remove('wei-book'); const a = D.activeElement; if (a && R.contains(a)) a.blur(); if (XX.state === 'menu') XX.setState('play'); const f = U.shut; U.shut = null; if (f) later(f); }
function back() { if (!U.on) return; if (E.vw.classList.contains('on')) { if (U.only) close(); else act('unview'); } else if (U.cmp) act('nocmp'); else if (U.sel || U.who) { U.sel = U.who = null; draw(); } else close(); }
// 鍵盤：方向鍵在按鈕之間走，Esc 退一步；Enter、空白鍵按下目前那一個
addEventListener('keydown', e => {
  if (!U.on) return; if (/^F\d+$/.test(e.code) || e.code === 'Tab') return; e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); back(); return; } if (e.code === 'Enter' || e.code === 'Space') return;
  const m = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[e.code]; if (!m) return; e.preventDefault();
  const box = E.vw.classList.contains('on') ? E.vw : R, L = [...box.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent), a = L.indexOf(D.activeElement); if (a < 0) { if (L[0]) L[0].focus(); return; } const r = L[a].getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; let bd = 1e9, bt = null; for (const b of L) { if (b === L[a]) continue; const q = b.getBoundingClientRect(), dx = q.x + q.width / 2 - cx, dy = q.y + q.height / 2 - cy, f = dx * m[0] + dy * m[1], s = Math.abs(dx * m[1]) + Math.abs(dy * m[0]); if (f < 6) continue; const d = f + s * 2.4; if (d < bd) { bd = d; bt = b; } } if (bt) { bt.focus(); bt.scrollIntoView({ block: 'nearest' }); }
}, true);
XX.on('state', s => { if (U.on && s !== 'menu') { U.on = false; R.classList.remove('on', 'only'); E.vw.classList.remove('on'); D.body.classList.remove('wei-book'); const f = U.shut; U.shut = null; if (f) later(f); } });
// 隨時翻得開：任務列底下一顆「案卷」
function pill() {
  const L = XX.state === 'play' && live(), on = !!L && !TA.on; if (!on) { if (B && B._on) { B._on = false; B.classList.remove('on'); } return; } if (!R) build();
  if (!B) { B = el('button', '', `<svg viewBox="0 0 28 28"><path d="M5 5h15a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3z" fill="#e9dcb8" stroke="#7a5c2c"/><path d="M9 10h9M9 14h9M9 18h5" stroke="#5a4630" stroke-width="1.6"/><circle cx="19" cy="19" r="3.4" fill="#a8301f"/></svg><span>案卷</span><u></u>`, D.body); B.id = 'weiGo'; B.setAttribute('aria-label', '翻開案卷'); B.addEventListener('click', e => { e.stopPropagation(); B.blur(); open(); }); B.addEventListener('pointerdown', e => e.stopPropagation()); }
  if (!B._on) { B._on = true; B.classList.add('on'); } const t = L.c.seen.length + '/' + L.o.clues.length; if (B._t !== t) { B._t = t; B.lastChild.textContent = t; } const q = D.querySelector('#xhQuest'); if (q) { const r = q.getBoundingClientRect(); if (r.height > 0 && r.width > 0) { const y = Math.round(r.bottom + 8), x = Math.round(r.left); if (B._y !== y || B._x !== x) { B._y = y; B._x = x; B.style.top = y + 'px'; B.style.left = x + 'px'; } } }
}

// =====================================================================================================
// 5. 跟人說話、跟在人後面、交案卷、道歉
// =====================================================================================================
const bye = l => ({ label: l || '告辭', leave: true, act: () => null });
const OPEN = { label: '翻開案卷', act: () => later(() => open()) };
/** 看一件：先記下，再把樣子攤開 */
function read(o, q) { see(o, q); return later(() => { if (!look1(q.id)) XX.ui.talk(G.pages(q.name, arr(q.text).concat(q.more ? [q.more] : []), [bye('記下')], '證物')); }); }
/** 六個人各自的對話。沒有在查案的時候給平常的一句 */
function talk(w) {
  const L = live(), T = L && (L.o.talk || {})[w], D1 = (t, c) => G.dlg(w, t, c); if (!L) { const d = DAILY[w] || '「……」'; return D1(arr(d)[(P.x * 7 | 0) & 1 && arr(d).length > 1 ? 1 : 0], [bye()]); }
  const { o, c } = L; if (c.sorry === w) return G.pages(w, o.sorry[w], [{ label: '「對不起。」', pri: true, act: () => { G.state.fl['wrong_' + w] = 1; c.sorry = null; G.save(); return null; } }]);
  if (!T) return D1('「……」', [bye()]); const ch = [], hd = c.heard.indexOf(w) >= 0;
  ch.push({ label: hd ? '再問一次' : T.ask, pri: !hd, act: () => G.pages(w, arr(T.say), [{ label: '「知道了。」', pri: true, act: () => { if (c.heard.indexOf(w) < 0) { c.heard.push(w); G.save(); toast('這幾句話，記在案卷裡了。'); } return talk(w); } }]) });
  for (const q of o.clues) if (q.npc === w && c.seen.indexOf(q.id) < 0) ch.push({ label: q.label || '打聽・' + q.name, act: () => read(o, q) }); else if (q.tail && q.tail.npc === w && c.seen.indexOf(q.id) < 0) ch.push({ label: q.label || '跟上去', act: () => { follow(o, q); return null; } });
  if (c.seen.length) ch.push(OPEN); ch.push(bye()); return D1(T.hi || '「……」', ch);
}
const DAILY = { 孫執事: ['「鑰匙拿了要還。」孫執事笑著說，「還了，我才睡得著。」', '「今天沒有人遲到。」他把名冊合起來，笑了笑，「難得。」'], 錢副執事: ['「離遠一點，火星會跳。」'], 吳執事: ['吳執事低著頭寫字，沒有聽見。', '「書看完了，放回原來的地方。」他說，頭沒有抬。'], 丁松: ['「山門今天很安靜。」'], 何嬸: ['「餓不餓？鍋裡還有。」'] };

// ---- 夜裡跟在何嬸後面：天色先暗下來，人走的是走得到的路 ----
const NT = { snap: null, scene: null, job: null };
const dusk = () => { if (NT.snap || !XX.day) return; NT.snap = XX.day.snap(); XX.day.hold(true); XX.day.set(21.4, true); }, dawn = () => { if (!NT.snap) return; const s = NT.snap; NT.snap = null; try { XX.day.restore(s); } catch (e) { XX.logErr('wei.day', e); } };
const clean = () => { if (NT.scene) { I.rmFig(NT.scene.f); NT.scene = null; } if (NT.job && XX.nav) { XX.nav.cancel(NT.job); NT.job = null; } dawn(); };
function follow(o, q) {
  const s = q.tail, a = G.place(s.path[0]), z = G.place(s.path[s.path.length - 1]); dusk(); toast('天黑了。你等在暗處。');
  const go = path => { if (!live() || TA.on) { dawn(); return; } if (XX.interior && XX.interior.active) { dawn(); return; } TA.start(Object.assign({}, s, { path }), () => { const c = book(o), f = I.mkFig(s.npc, { x: z.x, z: z.z, y: z.y, yaw: s.yaw || 0 }, { pose: 'kneel' }); f.yaw = s.yaw || 0; NT.scene = { f, t: 14 }; void c; read(o, q); U.shut = () => { if (NT.scene) NT.scene.t = 5; }; }); if (TA.on) TA.on.grace = 6; };      // 剛才還在跟她說話，先讓她走遠一點
 
  const line = pts => { const L = []; let p = null; for (let i = 0; i + 2 < pts.length; i += 3) { const v = [pts[i], pts[i + 1], pts[i + 2]]; if (p && hyp(v[0] - p[0], v[2] - p[2]) < 5 && i + 5 < pts.length) continue; L.push(`w:${v[0].toFixed(2)},${v[2].toFixed(2)},${v[1].toFixed(2)}`); p = v; } return L; };
  NT.jt = 3; NT.late = () => go(s.path); if (XX.nav && XX.nav.find) NT.job = XX.nav.find({ x: z.x, z: z.z, y: z.y }, { from: { x: a.x, y: a.y, z: a.z }, r: 1.2, cb: j => { NT.job = null; const L = j.state === 'ok' && j.pts.length >= 9 ? line(j.pts) : s.path; go(L.length > 1 ? L : s.path); } }); else go(s.path);
}
if (!TA.wei) { TA.wei = 1; const st0 = TA.stop; TA.stop = function () { const on = !!TA.on; st0.apply(this, arguments); if (on && !NT.scene) setTimeout(() => { if (!TA.on && !NT.scene) dawn(); }, 1200); }; }

// ---- 交案卷 ----
function judge(id, st, ask) {
  const o = st.o, c = book(o), w = G.who(o.judge).name, B2 = { label: '翻開案卷', act: () => later(() => open({ judge: true })) };
  if (c.sorry) return G.dlg(w, o.owe || '「先去跟人家說一聲。」', [bye('「好。」')]);
  if (!RULE.full(o, c)) return G.dlg(w, o.ask || '「想好了，再拿來。」', [B2, bye('「我再想想。」')]);
  return G.dlg(w, (o.ask2 || '「就是這幾個人？」') + '\n\n' + RULE.named(c).map(n => n + '：' + c.put[n].map(k => nm(o, k)).join('、')).join('\n'), [{ label: '「是。」', pri: true, act: () => {
    const z = G.state, fl = o.flag || 'spy', r = RULE.hand(o, c); G.save();
    if (r.ok) { z.fl[fl] = Math.max(z.fl[fl] | 0, RULE.mark(c)); G.save(); return G.pages(w, arr(r.first ? o.once || o.right : o.right), [{ label: '……', pri: true, act: () => { G.finish(id, st); return null; } }]); }
    const L = ['「這一件，你看清楚了嗎？」\n\n' + (r.say || nm(o, r.at))]; if (c.bad >= 2 && o.hint) L.push(o.hint[Math.min(c.bad - 2, o.hint.length - 1)]); if (r.who && o.tell) L.push(typeof o.tell === 'function' ? o.tell(r.who) : o.tell);
    return G.pages(w, L, [bye('「我再看一次。」')]);
  } }, B2, bye('「我再想想。」')]);
}

// =====================================================================================================
// 6. 登記
// =====================================================================================================
// 位置：'地點'、{ room, x, z }（房間座標；人還在外面就給門）
const spot = at => { if (at && at.room) { const s = SITE(); return s ? s.at(at.room, at.x, at.z) : G.place('plaza'); } return typeof at === 'string' ? G.place(at) : at; };
const shutIn = at => !!(at && at.room && SITE() && !SITE().inside(at.room));
const door = (room, label) => ({ key: 'door:' + room, p: spot({ room, x: 0, z: 0 }), r: 2.6, label: label || (SITE().doors[room] || {}).label || '進去', act: () => { SITE().enter(room); return null; } });
G.kind('clue', {
  start: (id, st) => { if (st.o.mode !== 'book') book(st.o); clean(); },
  nodes(id, st) {
    const o = st.o; if (o.mode === 'book') return [{ key: 'b', p: o.at ? spot(o.at) : st.at, label: o.label || '翻開案卷', act: () => G.pages('案卷', arr(o.text), [{ label: '收好', pri: true, act: () => { G.finish(id, st); return null; } }]) }];
    if (TA.on || NT.scene || NT.job) return []; const c = book(o), L = [], rooms = {};
    const put = (n, at, q) => { if (shutIn(at)) { if (!q && !rooms[at.room]) { rooms[at.room] = 1; L.push(door(at.room)); } else if (q && !rooms[at.room]) rooms[at.room] = rooms[at.room] || 0; return; } n.p = spot(at); if (q) n.quiet = true; L.push(n); };
    if (c.sorry) L.push({ key: 'sorry', npc: c.sorry + '@' + (o.sorryAt || st.at), label: '說一聲', act: () => talk(c.sorry) });
    for (const q of o.clues) if (c.seen.indexOf(q.id) < 0 && !q.tail && !q.npc) put({ key: 'c' + q.id, r: q.r || 2.4, label: '查看・' + q.name, act: () => read(o, q) }, q.at, !!c.sorry);
    for (const w of o.who) { const T = (o.talk || {})[w], left = o.clues.some(q => (q.npc === w || q.tail && q.tail.npc === w) && c.seen.indexOf(q.id) < 0); if (!T || c.sorry === w || !T.at) continue; if (T.at.room) { put({ key: 't' + w, r: 2.2, glow: 0, label: '交談・' + w, act: () => talk(w) }, T.at, c.heard.indexOf(w) >= 0 || !!c.sorry); continue; } L.push({ key: 't' + w, npc: T.at === '*' ? w : w + '@' + T.at, p: T.at === '*' ? null : undefined, glow: 0, quiet: !left && (c.heard.indexOf(w) >= 0) || !!c.sorry, label: T.at === '*' ? T.ask : w, act: () => talk(w) }); }
    for (const q of o.clues) if (q.npc && o.who.indexOf(q.npc) < 0 && c.seen.indexOf(q.id) < 0) L.push({ key: 'c' + q.id, npc: q.npc, quiet: !!c.sorry, label: q.label || '打聽・' + q.name, act: () => read(o, q) });
    if (o.desk && !shutIn(o.desk)) L.push({ key: 'desk', p: spot(o.desk), glow: 0, quiet: true, label: '翻開案卷', act: () => later(() => open({ judge: !!(o.desk.room && SITE() && SITE().inside(o.desk.room)) })) });
    const j = o.judgeAt; if (j) { if (shutIn(j)) { if (!rooms[j.room]) L.push(Object.assign(door(j.room, o.doorLabel), { quiet: !RULE.full(o, c) || !!c.sorry })); } else L.push({ key: 'judge', p: spot(j), r: 2.2, glow: 0, quiet: !RULE.full(o, c) || !!c.sorry, label: '交談・' + G.who(o.judge).name, act: () => judge(id, st) }); }
    else L.push({ key: 'judge', npc: o.judge, quiet: !RULE.full(o, c) || !!c.sorry, label: '呈上案卷', act: () => judge(id, st) });
    return L;
  },
  tick(dt) { TA.tick(dt); if (NT.job && (NT.jt -= dt) <= 0) { XX.nav.cancel(NT.job); NT.job = null; NT.late(); }      // 路找太久就照寫好的走
    if (NT.scene && !U.on && (NT.scene.t -= dt) <= 0) clean(); },
  stop: () => { TA.stop(); clean(); if (U.on) close(); }, busy: () => !!(TA.on || NT.scene || NT.job), fig: () => TA.on && TA.on.fig,
  target(id, st) { if (TA.on) return TA.on.fig; if (NT.job) return null; if (st.o.mode === 'book') return undefined; const o = st.o, c = book(o); if (!c.sorry && c.seen.length >= o.clues.length && !RULE.full(o, c)) return null; return undefined; },
  line(id, st) { const o = st.o; if (o.mode === 'book') return ''; if (TA.on) return '（' + (hyp(P.x - TA.on.fig.x, P.z - TA.on.fig.z) < (TA.on.spec.near || 5) + 2.5 ? '太近了，慢一點' : '跟著，別太近') + '）'; const c = book(o), n = o.clues.length - c.seen.length; return c.sorry ? '　' + c.sorry + '在庶務院外等你一句話' : n ? '（還有 ' + n + ' 處沒看）' : RULE.full(o, c) ? '　把案卷交給' + G.who(o.judge).name : '　翻開案卷，把證物放到人身上'; },
  win(id, st) { const o = st.o; TA.stop(); if (o.mode === 'book') return; const c = book(o); c.seen = o.clues.map(q => q.id); c.put = {}; for (const w in o.answer) c.put[w] = o.answer[w].slice(0, RULE.need(o)); c.sorry = null; const k = o.flag || 'spy'; G.state.fl[k] = Math.max(G.state.fl[k] | 0, RULE.mark(c)); G.save(); },
  open: () => open(), right: RULE.right, full: RULE.full
});

/** room：在一間屋裡的一步。o { room, who?, x, z, say:[頁…]|(fl,z)=>…, go, spots:[{ name, text, x, z }…], done, enter }。先看完 spots（a.v），再說話，都完了就過 */
const RS = { t: 0 };
G.kind('room', {
  nodes(id, st, a) {
    const o = st.o, s = SITE(); if (!s) return [{ key: 'say', p: st.at, label: '往下走', act: () => { G.finish(id, st); return null; } }]; if (!s.inside(o.room)) return [door(o.room, o.label)]; const L = [], v = a.v || (a.v = []);
    (o.spots || []).forEach((q, i) => { if (v.indexOf(i) >= 0) return; L.push({ key: 's' + i, p: s.at(o.room, q.x, q.z), r: q.r || 2, label: '查看・' + q.name, act: () => { if (v.indexOf(i) < 0) { v.push(i); G.save(); } const end = v.length >= o.spots.length; return G.pages(q.name, arr(q.text), [{ label: '記下', pri: true, act: () => { if (end && !o.say) G.finish(id, st); return null; } }]); } }); });
    if (!L.length && !o.say) { L.push({ key: 'end', p: s.at(o.room, o.x || 4, o.z || 4), label: '都看過了', act: () => { G.finish(id, st); return null; } }); }
    if (!L.length && o.say) L.push({ key: 'say', p: s.at(o.room, o.x, o.z), r: 2.4, glow: 0, label: '交談・' + o.who, act: () => G.pages(o.who, typeof o.say === 'function' ? o.say(G.state.fl, G.state) : o.say, [{ label: o.go || '……', pri: true, act: () => { if (o.after) { o.after(); setTimeout(() => G.finish(id, st), o.wait || 0); } else G.finish(id, st); return null; } }]) });
    return L;
  },
  line: (id, st, a) => { const n = (st.o.spots || []).length, v = (a.v || []).length; return n && v < n ? '（' + v + '/' + n + '）' : ''; }
});

XX.reg('tick', Object.assign(function weiTick(dt) { if ((RS.t -= dt) <= 0) { RS.t = .3; pill(); } }, { label: 'weiTick' }));
XX.on('state', () => { RS.t = 0; });
XX.on('interiorEnter', () => { if (TA.on) TA.stop(); });

// ---- 房間裡站著的人 ----------------------------------------------------------------------------------------------------------------
{ const at = (room, L) => { const d = IN && IN.defs && IN.defs[room]; if (d) d.people = (d.people || []).concat(L); }, m = () => G.state.m, look = n => { const l = I.lookOf(n); return { look: l.look, title: l.title }; }, here = () => { const c = live(); return !!c || m() === 39; };
  const say = w => () => { const d = talk(w); return d; }, man = (id, w, x, z, yaw, o) => Object.assign({ id, who: w, name: w, x, z, yaw }, look(w), o);
  const work = w => ({ prio: .8, r: 2.2, label: '交談・' + w, talk: say(w) }), busy = w => { const c = live(); return !(c && c.c.sorry === w); };
  at('wei-office', [man('wei_sun', '孫執事', 6.5, 2.5, 0, Object.assign(work('孫執事'), { when: () => m() >= 37 && busy('孫執事') }))]);
  at('wei-library', [man('wei_wu', '吳執事', 8, 2.5, 0, Object.assign(work('吳執事'), { pose: 'sit', when: () => m() >= 37 && busy('吳執事') }))]);
  at('wei-secret', [man('wei_lan', '雲嵐真人', 2.25, 3, Math.PI / 2, { pose: 'sit', when: here }), man('wei_mo', '墨長老', 5.75, 3, -Math.PI / 2, { pose: 'sit', when: here }), man('wei_xs', '玄霜仙子', 6.1, 1.9, -.6, { when: here })]);
}

XX.weiBook = { open, close, back, look: look1, act, live, talk, judge, rule: RULE, art: k => ART[k] && ART[k](), get on() { return U.on; }, get state() { return U; }, night: NT };
})();
