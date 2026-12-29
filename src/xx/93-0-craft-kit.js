// 93-0-craft-kit.js — 煉丹、煉器兩個全螢幕畫面共用的零件（docs/modules/craftui.md）。規則全在 XX.craft，演出全在 XX.craftStage；這裡是殼、材料庫、選星、機會、靈火、爐、結果。
//   XX.craftKit {
//     screen(def) → S          一座畫面的殼：開關、3D 舞台、標題列、左欄、下方爐台、右欄分頁、對話框、結果頁、鍵盤與手把
//     register(type, S)        接上 XX.craft.open／close／toggle／isOpen／refresh 與快捷鍵（煉丹 L、煉器 U）
//     pic waste stars pct esc put  小工具
//     slots(v) amount(n, max) assist(v, cur) chance(v) bar(list)      爐台上的各列（回傳 HTML；點擊由殼接手）
//     store(S, st, opt)  itemCard(S, st, opt)                         材料庫與材料卡
//     pickDlg whyDlg fireDlg furnaceDlg starDlg assistDlg pityDlg     對話框（S.dlg 開）
//     wasteHTML(type) }
//   def = { id, type:'alchemy'|'forging', kind:'pill'|'forge', name, key, panes:[[key, 名, html(S)]…], left(S)→html, leftHead(S)→html, dock(S)→html, belly(S)→html, stage(S)→{grade…}, act(a, v, 元素, S)→true, choice(S), sel(S)→配方id, count(S), mats(S)→[id…], cat(S), key_(code, S)→true, again }
const XX = window.XX, CR = XX && XX.craft, TL = XX && XX.townLife, I = XX && XX.itemIcons; if (!CR || !TL || !I) return;
const D = document, SR = XX.stars, VR = XX.vr, CD = XX.craftData, ITEMS = TL.items, abs = Math.abs, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } }, stones = () => XX.player.stones | 0, has = id => TL.has(id), iname = id => TL.iname(id), num = n => (n | 0).toLocaleString();
const pct = v => { const p = v * 100; return (p <= 0 ? '0' : p >= 9.95 ? String(Math.round(p)) : p < .1 ? '<0.1' : p.toFixed(1)) + '%'; };
const GN = ['', '凡品', '黃品', '玄品', '地品', '天階'], GC = ['#9aa3a0', '#cfd6dc', '#e9cf7c', '#5cc4ff', '#b594ff', '#ffb35c'], IGN = ['', '凡品', '靈品', '玄品', '地品', '天品'];
const LC = ['#8d9a94', '#5fae86', '#4d9ad0', '#9a78d8', '#e0a02c'];                                                  // 無紋、一紋、二紋、三紋、完美
const pic = (id, px, key) => (XX.itemPage ? XX.itemPage.icon(id, px, key) : I.tag(id, px)), raw = (id, px) => I.tag(id, px);
const stars = (n, max) => '<i class="ck-st" aria-label="' + n + ' 星">' + '★'.repeat(n) + (max ? '<u>' + '★'.repeat(max - n) + '</u>' : '') + '</i>';
/** 內容沒變就不重寫；捲動位置留著；圖先補快取裡有的 */
function put(n, h) { if (!n || n._h === h) return false; n._h = h; const t = n.scrollTop; n.innerHTML = h; n.scrollTop = t; I.fill(); if (XX.itemPage && XX.itemPage.gearFill && n.querySelector('.xx-gl')) XX.itemPage.gearFill(n); return true; }
const btn = (a, v, t, o) => { o = o || {}; return '<button type="button" data-a="' + a + '" data-v="' + esc(v) + '"' + (o.c ? ' class="' + o.c + '"' : '') + (o.d ? ' disabled' : '') + (o.l ? ' aria-label="' + esc(o.l) + '"' : '') + (o.x || '') + '>' + t + '</button>'; };
const flame = (f, px) => { const id = 'ckf' + f.type + f.lv; return '<svg class="ck-fl" viewBox="0 0 40 48" width="' + px + '" height="' + Math.round(px * 1.2) + '" aria-hidden="true"><defs><radialGradient id="' + id + '" cx=".5" cy=".8" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="' + f.color2 + '"/><stop offset=".78" stop-color="' + f.color + '"/><stop offset="1" stop-color="' + f.color + '" stop-opacity=".75"/></radialGradient></defs><path fill="url(#' + id + ')" d="M20 1c2 8 11 12 13 22 .8-2 .7-5-.2-7 5 6 7 13 4 20-3 7-10 11-17 11S6 43 3 36c-2-6 0-12 4-17 0 3 1 5 2.500 6C9 15 18 11 20 1Z"/><path fill="#fff" opacity=".5" d="M20 24c1 5 6 8 5 14-.7 4-3 6-5.500 6S14 42 14 38c0-6 5-8 6-14Z"/></svg>'; };
const potSVG = px => '<svg viewBox="0 0 44 44" width="' + px + '" height="' + px + '" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" d="M22 4v4M14 14c1-4 4-6 8-6s7 2 8 6M9 14h26M10 18c-4 0-6-3-5-7M34 18c4 0 6-3 5-7M10 14c-5 8-3 18 5 21h14c8-3 10-13 5-21M15 35l-3 6M29 35l3 6M17 25c3-3 7 3 10 0"/></svg>';
const anvilSVG = px => '<svg viewBox="0 0 44 44" width="' + px + '" height="' + px + '" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" d="M4 19h8c0 5 4 7 8 7l-2 8h-4v5h20v-5h-4l-2-8c5 0 9-4 11-9H12v4M28 13 16 5M13 9l5-7 4 3-5 7Z"/></svg>';

// =====================================================================================================
// 樣式：夜裡的漆木與銅件，爐台是一張攤在爐前的紙；材料庫是百子櫃，一格一屜
// =====================================================================================================
const CSS = `
.ck{--g:#c9a55c;--gl:#f0dba6;--ink:#2c2118;--ik2:#6b553d;--pp:#efe4ca;--red:#a93a2c;--wood:#3a2116;--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px);
 position:fixed;inset:0;z-index:92;display:none;overflow:hidden;background:#0d0b0c;color:#ecdfc4;font:14px/1.5 "Noto Serif TC","Songti TC",serif;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.ck.forge{--wood:#262a30}.ck.on{display:block}
.ck *{box-sizing:border-box}.ck button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ck button:focus{outline:none}.ck button:focus-visible{outline:2px solid var(--gl);outline-offset:1px}.ck button:disabled{opacity:.42;cursor:default}
.ck :is(h2,h3,h4,.kt){font-family:"Kaiti TC","STKaiti","KaiTi","Noto Serif TC",serif;font-weight:700;margin:0}
.ck i{font-style:normal}.ck-st{color:#e6ab2e;letter-spacing:.02em;white-space:nowrap}.ck-st u{text-decoration:none;opacity:.28;color:#9a8a6c}
.ck-stage{position:absolute;inset:0;z-index:0;background:radial-gradient(60% 50% at 50% 60%,#3a2413,#0d0b0c)}.ck-flat{position:absolute;pointer-events:none}
.ck-veil{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(9,6,6,.82),rgba(9,6,6,0) 96px);transition:opacity .35s}
.ck-ui{position:absolute;inset:0;z-index:2;display:grid;grid-template:62px minmax(0,1fr) auto/clamp(250px,23vw,330px) minmax(0,1fr) clamp(296px,27vw,390px);gap:0 14px;padding:var(--st) calc(14px + var(--sr)) calc(12px + var(--sb)) calc(14px + var(--sl));pointer-events:none}
.ck-ui>*{pointer-events:auto}
.ck-top{grid-column:1/-1;display:flex;align-items:center;gap:16px;min-width:0}
.ck-id{display:flex;align-items:center;gap:14px;min-width:0}.ck-id h2{font-size:27px;letter-spacing:.24em;color:var(--gl);text-shadow:0 2px 6px #000;white-space:nowrap}
.ck-lv{display:block;text-align:left;min-width:178px}.ck-lv span{display:flex;gap:10px;align-items:baseline;font-size:13px;color:#cbb992;white-space:nowrap}.ck-lv b{font-size:15px;color:#fbeecb}.ck-lv em{margin-left:auto;font-style:normal;font-size:12px}
.ck-xp{height:5px;border-radius:3px;background:rgba(0,0,0,.55);box-shadow:0 0 0 1px rgba(201,165,92,.4);overflow:hidden;margin-top:3px}.ck-xp i{display:block;height:100%;background:linear-gradient(90deg,#b0702a,#ffd98a)}
.ck-pl{flex:1;min-width:0;display:flex;justify-content:center;align-items:center;gap:12px;font-size:13px;color:#cbb992}.ck-pl span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ck-lk{flex:none;min-height:34px;padding:0 13px!important;border:1px solid rgba(201,165,92,.55)!important;border-radius:3px;color:var(--gl)!important;background:rgba(20,13,9,.55)!important;font-size:13px!important;white-space:nowrap}
.ck-ps{display:flex;align-items:center;gap:5px;font-weight:700;color:#d9f0ea;white-space:nowrap}
.ck-gd{display:flex;gap:12px;padding:7px 0;border-bottom:1px solid rgba(160,120,60,.3)}.ck-gd b{flex:0 0 76px;color:#7a3a1c;font-size:15px}.ck-gd span{flex:1;font-size:14px;line-height:1.6}
.ck-x.q{font-size:17px!important}.ck-nav .fz{display:none}@media (max-height:540px){.ck-top{gap:6px!important}.ck-top .ck-nav button{min-width:44px!important}.ck-top .ck-x.q{width:38px;height:38px}}@media (max-width:900px) and (min-height:541px){.ck-top .fz{display:none}.ck-nav .fz{display:block}}
.ck-x{flex:none;width:44px;height:44px;border:1px solid rgba(201,165,92,.55)!important;border-radius:50%;font-size:19px!important;color:var(--gl)!important;background:rgba(20,13,9,.6)!important}.ck-x:hover{background:rgba(168,50,42,.6)!important}
.ck-nav{display:none}
.ck-pn{min-height:0;display:flex;flex-direction:column;border:1px solid #6d5128;border-radius:4px;overflow:hidden;box-shadow:inset 0 0 0 3px rgba(0,0,0,.35),inset 0 0 0 4px rgba(201,165,92,.18),0 10px 28px rgba(0,0,0,.45)}
.ck-l{grid-area:2/1/4/2;background:linear-gradient(180deg,rgba(30,19,14,.93),rgba(18,12,10,.95))}
.ck-r{grid-area:2/3/4/4;background:repeating-linear-gradient(90deg,rgba(255,200,140,.03) 0 1px,transparent 1px 7px),linear-gradient(180deg,var(--wood),#1c110c)}
.ck-ph{flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;padding:10px 12px 8px;border-bottom:1px solid rgba(201,165,92,.28)}.ck-ph h3{font-size:19px;letter-spacing:.1em;color:var(--gl);margin-right:auto}.ck-l .ck-ph{gap:4px 1px}.ck-l .ck-ph .ck-c{padding:0 7px!important}
.ck-pb{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:8px;scrollbar-width:thin;scrollbar-color:rgba(201,165,92,.45) transparent;touch-action:pan-y}
.ck-c{height:30px;padding:0 9px!important;border-radius:3px;font-size:13px!important;color:#cbb992!important;white-space:nowrap}.ck-c:hover{background:rgba(255,220,160,.1)!important}.ck-c.on{color:#241a12!important;background:linear-gradient(#e6cb8a,#bd9750)!important;font-weight:700}
.ck-tb{display:flex;flex:none}.ck-tb button{flex:1;height:44px;font:700 17px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.14em;color:#b8a57e;background:rgba(0,0,0,.28);border-bottom:2px solid #6d5128}.ck-tb button+button{border-left:1px solid #4a3620}.ck-tb button.on{color:#fdeed3;background:linear-gradient(#a93a2c,#7c241b);border-bottom-color:#e2b765}.ck-tb em{font:700 12px/1 Georgia,serif;margin-left:4px;color:#ffd98a}
.ck-pane{flex:1;min-height:0;display:flex;flex-direction:column}
/* 方子 */
.ck-rx{display:flex!important;width:100%;align-items:center;gap:10px;text-align:left;min-height:60px;padding:5px 9px 5px 6px!important;border-radius:3px;border:1px solid transparent!important;margin-bottom:3px!important}
.ck-rx:hover{background:rgba(255,220,160,.07)!important}.ck-rx.on{background:linear-gradient(90deg,rgba(169,58,44,.62),rgba(169,58,44,.12))!important;border-color:rgba(226,183,101,.6)!important}
.ck-rx .p{flex:none;width:46px;height:46px;border-radius:50%;background:radial-gradient(circle at 50% 40%,#5b4632,#241811);box-shadow:0 0 0 1.500px var(--c,#8a6a3a);display:grid;place-items:center}
.ck-rx .t{flex:1;min-width:0}.ck-rx .t b{display:block;font-size:15px;line-height:1.35;color:#f6e8c8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ck-rx .t span{display:flex;gap:8px;font-size:12px;color:#ab9a78;white-space:nowrap}.ck-rx .t em{font-style:normal;color:var(--c)}
.ck-rx .k{flex:none;font-size:12px;color:#9a8a6c;text-align:right;line-height:1.35}.ck-rx .k.y{color:#8fdcae}.ck-rx.z :is(.p,.t){opacity:.62}
/* 爐上 */
.ck-mid{grid-area:2/2/3/3;position:relative;min-height:0;pointer-events:none!important}.ck-rect{position:absolute;inset:0 0 6px}
.ck-belly{position:absolute;left:0;top:0;z-index:2;width:0;height:0;pointer-events:none;transition:opacity .25s}.ck-belly button{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;border-radius:50%;display:grid;place-items:center;filter:drop-shadow(0 3px 7px rgba(0,0,0,.7))}
.ck-md{position:absolute;z-index:3;pointer-events:auto!important;width:74px;text-align:center;font-size:12px;line-height:1.25;color:#e8d8b4;text-shadow:0 1px 3px #000,0 0 6px #000}
.ck-md .o{display:grid;place-items:center;width:60px;height:60px;margin:0 auto 3px;border-radius:50%;background:conic-gradient(var(--c,#c9a55c) calc(var(--p,0)*1%),rgba(255,255,255,.13) 0);position:relative;color:var(--gl);box-shadow:0 4px 14px rgba(0,0,0,.6)}.ck-md .o:before{content:"";position:absolute;inset:4px;border-radius:50%;background:radial-gradient(circle at 50% 35%,#4a3626,#1b110c)}.ck-md .o>*{position:relative}.ck-md .o b{font:700 19px/1 Georgia,serif}
.ck-md .d{position:absolute;right:8px;top:0;width:12px;height:12px;border-radius:50%;background:#c8402e;box-shadow:0 0 0 2px #1c1410}
.ck-md b.n{display:block;font-size:13px;color:#fdf0cf}.ck-md .q2{display:block;font-size:12px;margin:0 -6px;text-wrap:balance}.ck-md.fire{left:4px;bottom:10px}.ck-md.furn{right:4px;bottom:10px}.ck-md.pity{right:4px;top:14px}
/* 爐台（紙） */
.ck-dock{grid-area:3/2/4/3;color:var(--ink);background:radial-gradient(80% 60% at 20% 0,rgba(255,255,255,.35),transparent 70%),linear-gradient(180deg,#f3e9d1,#e4d3ae);border-radius:4px;border:1px solid #8a6a3a;box-shadow:inset 0 0 0 3px #efe4ca,inset 0 0 0 4px #c7a868,0 10px 30px rgba(0,0,0,.55);padding:12px 16px;transition:transform .35s,opacity .35s}
.ck-dt{display:flex;align-items:center;gap:10px;margin-bottom:6px}.ck-dt h3{font-size:20px;letter-spacing:.06em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ck-dt .de{flex:1;min-width:0;font-size:13px;color:var(--ik2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ck-b{min-height:34px;padding:0 11px!important;border:1px solid #a98442!important;border-radius:3px;background:rgba(255,252,240,.6)!important;color:#5a4128!important;font-size:13px!important;white-space:nowrap}.ck-b:hover{background:#fffaf0!important}.ck-b.on{background:#7a4a24!important;border-color:#5a3214!important;color:#fff1d6!important}.ck-b.rd{background:linear-gradient(#b43f30,#80251b)!important;border-color:#6d2018!important;color:#fdeed3!important}.ck-b .ck-st{color:#b9760c}.ck-b.dt:after{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:#c8402e;margin-left:6px;vertical-align:1px}
.ck-row{display:flex;align-items:center;gap:12px}
.ck-slots{display:flex;gap:9px;flex:1;min-width:0}
.ck-sl{position:relative;width:70px;min-width:0;flex:0 1 70px;text-align:center}.ck-sl .q{display:block;position:relative;width:100%;aspect-ratio:1;border-radius:4px;background:radial-gradient(circle at 50% 38%,#64503b,#2c1f16);box-shadow:inset 0 0 0 1px #a98442,inset 0 0 0 3px rgba(0,0,0,.4)}.ck-sl .q>canvas{position:absolute;inset:7% 7% auto;width:86%!important;height:86%!important}
.ck-sl .n{position:absolute;right:3px;bottom:2px;font:700 13px/1.15 Georgia,serif;color:#fff;text-shadow:0 0 3px #000,0 1px 2px #000,0 0 3px #000}.ck-sl.no .n{color:#ff9d88}.ck-sl.no .q{box-shadow:inset 0 0 0 2px #b8402e}.ck-sl .m{display:block;font-size:12px;line-height:1.3;color:#5a4128;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ck-sl .ck-st{color:#a5680a;font-size:12px}
.ck-sl .s{position:absolute;left:3px;top:2px;font-size:12px;line-height:1.1;color:#ffd75e;text-shadow:0 0 3px #000,0 1px 2px #000}
.ck-ch{display:block!important;flex:1;min-width:0;text-align:left;padding:2px 0!important}.ck-ch .r{display:flex;align-items:baseline;gap:6px}.ck-ch .r b{font:700 27px/1 Georgia,serif;color:#8c2f1f}.ck-ch .r>*{white-space:nowrap}.ck-ch .r span{font-size:13px;color:#5a4128}.ck-ch .r u{margin-left:auto;font-size:12px;color:#8a6a3a;text-underline-offset:3px}
.ck-br{display:flex;height:13px;margin:5px 0 4px;border-radius:2px;overflow:hidden;box-shadow:0 0 0 1px #8a6a3a}.ck-br i{min-width:2px}.ck-lg{display:flex;flex-wrap:wrap;gap:0 11px;font-size:12px;line-height:1.45;color:#5a4128}.ck-lg i:before{content:"";display:inline-block;width:8px;height:8px;margin-right:4px;border-radius:1px;background:var(--c)}.ck-lg b{font-family:Georgia,serif}
.ck-am{display:flex;align-items:center;gap:3px}.ck-am button{flex:none;min-width:44px;height:44px;border:1px solid #a98442;border-radius:3px;background:rgba(255,252,240,.6);color:#5a4128;font-size:20px}.ck-am button.mx{font-size:13px}.ck-am b{min-width:36px;text-align:center;font:700 21px/1 Georgia,serif}
body.ck-open #xhTop{z-index:93}body.ck-open #xhToasts{top:calc(66px + var(--st,0px));bottom:auto;flex-direction:column}
.ck-go{flex:1;min-width:128px;height:50px;border-radius:4px!important;font:700 22px/1 "Kaiti TC","STKaiti","KaiTi",serif!important;letter-spacing:.3em;text-indent:.3em;color:#fdeed3!important;background:linear-gradient(#c04634,#84271c)!important;box-shadow:inset 0 0 0 1px rgba(255,220,170,.45),inset 0 0 0 4px rgba(90,20,12,.35),0 3px 0 #5a1a12}.ck-go:active{transform:translateY(2px);box-shadow:inset 0 0 0 1px rgba(255,220,170,.45),0 1px 0 #5a1a12}.ck-go:disabled{background:linear-gradient(#8b7a66,#6a5a48)!important;box-shadow:none;opacity:.8!important}
.ck-why{font-size:13px;line-height:1.35;color:#a02c1c}.ck-row>.ck-why{flex:1 1 40%;min-width:0}.ck-go{white-space:nowrap}.ck-row>.ck-why+.ck-go{flex:0 0 auto;padding:0 14px!important;font-size:18px!important}.ck-cs{font-size:13px;color:#5a4128;white-space:nowrap}.ck-cs b{font-family:Georgia,serif}.ck-cs.no b{color:#b02a18}
/* 百子櫃 */
.ck-gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:7px;align-content:start}
.ck-dr{position:relative;border-radius:3px;padding:5px 5px 17px!important;background:linear-gradient(180deg,#7a4128,#552a1a 70%,#43200f)!important;box-shadow:inset 0 1px 0 rgba(255,210,160,.35),inset 0 0 0 1px #2a130a,0 2px 3px rgba(0,0,0,.45)}.ck.forge .ck-dr{background:linear-gradient(180deg,#5a626c,#3b424b 70%,#2c3138)!important}
.ck-dr .q{display:block;position:relative;aspect-ratio:1;border-radius:2px;background:radial-gradient(circle at 50% 38%,#6b5742,#2a1d15);box-shadow:inset 0 0 0 1px var(--c),0 1px 0 rgba(255,220,170,.25)}.ck-dr .q>canvas{position:absolute;inset:0;width:100%!important;height:100%!important}
.ck-dr:after{content:"";position:absolute;left:50%;bottom:3px;width:20px;height:9px;margin-left:-10px;border:2px solid #d8b468;border-top-color:transparent;border-radius:0 0 11px 11px}
.ck-dr .n{position:absolute;right:3px;bottom:2px;z-index:1;font:700 13px/1.1 Georgia,serif;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000,0 1px 2px #000}.ck-dr.on{box-shadow:0 0 0 2px #ffe3a0,0 0 14px rgba(255,200,100,.5)}.ck-dr.z .q{filter:grayscale(.85);opacity:.6}.ck-dr .u{position:absolute;left:-1px;top:-1px;z-index:1;padding:1px 4px;font-size:12px;line-height:1.25;color:#fdeed3;background:#a93a2c;border-radius:2px 0 4px}
.ck-ft{flex:none;display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:7px 9px;border-bottom:1px solid rgba(201,165,92,.2)}.ck-ft hr{flex:0 0 100%;height:0;margin:0;border:0}.ck-ft .ck-c{flex:none;padding:0 8px!important}.ck-ft s{flex:none;width:1px;height:18px;background:rgba(201,165,92,.35);margin:0 3px}
.ck-em{padding:26px 14px;text-align:center;color:#b8a57e;line-height:1.7}
.ck-cd{flex:none;max-height:54%;overflow-y:auto;overscroll-behavior:contain;color:var(--ink);background:linear-gradient(180deg,#f3e9d1,#e6d6b3);border-top:2px solid #c9a55c;padding:11px 13px;font-size:13.500px;line-height:1.5;scrollbar-width:thin}
.ck-cd .h{display:flex;gap:11px;align-items:center}.ck-cd h3{font-size:18px;line-height:1.25}.ck-cd .h small{font-size:12.500px;color:#80674a}.ck-cd .h .p{flex:none;width:64px;height:64px;border-radius:4px;background:radial-gradient(circle at 50% 38%,#64503b,#2c1f16)}.ck-cd p{margin:6px 0 0}.ck-cd .rr{display:flex;gap:9px;margin-top:3px}.ck-cd .rr b{flex:none;color:#8a5a2c}
.ck-ks{display:flex;gap:5px;flex-wrap:wrap;margin-top:8px}.ck-ks .ck-b{padding:0 9px!important}.ck-ac{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}.ck-ac .sp{flex:1}
/* 對話框 */
.ck-dlg{position:absolute;inset:0;z-index:8;display:none;align-items:center;justify-content:center;background:rgba(8,5,4,.5);padding:14px}.ck-dlg.on{display:flex}.ck-dlg.side{background:none;justify-content:flex-end;padding-right:calc(14px + var(--sr))}
.ck-bx{width:min(520px,100%);max-height:100%;display:flex;flex-direction:column;color:var(--ink);background:radial-gradient(70% 40% at 20% 0,rgba(255,255,255,.35),transparent 70%),linear-gradient(180deg,#f3e9d1,#e4d3ae);border:1px solid #8a6a3a;border-radius:5px;box-shadow:inset 0 0 0 3px #efe4ca,inset 0 0 0 4px #c7a868,0 18px 50px rgba(0,0,0,.7)}
.ck-bx>.hd{flex:none;display:flex;align-items:center;gap:10px;padding:13px 12px 9px 20px;border-bottom:1px solid #c7a868}.ck-bx>.hd h3{flex:1;font-size:21px;letter-spacing:.08em}.ck-bx .ck-x{color:#5a4128!important;background:rgba(255,252,240,.6)!important;border-color:#a98442!important}
.ck-bx>.bd{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:12px 20px 16px;font-size:14px;line-height:1.6;scrollbar-width:thin}.ck-bx>.fo{flex:none;display:flex;gap:8px;flex-wrap:wrap;padding:10px 18px 14px;border-top:1px solid #d3bb86}.ck-bx>.fo .ck-b,.ck-bx .ck-b{min-height:44px}.ck-bx>.fo .rd{flex:1;font-size:16px!important}
.ck-bx h4{font-size:16px;color:#7a3a1c;margin:12px 0 4px;letter-spacing:.06em}.ck-bx h4:first-child{margin-top:0}.ck-bx p{margin:0 0 7px}.ck-nt{font-size:13px;color:#7a6246}
.ck-pr{display:grid;grid-template-columns:6em 1fr 3.6em;gap:2px 10px;align-items:center}.ck-pr i{height:9px;border-radius:2px;background:linear-gradient(90deg,#c98a34,#e6b75c);min-width:2px}.ck-pr i.m{background:#b0402e}.ck-pr b{text-align:right;font-family:Georgia,serif}.ck-pr .t{border-top:1px solid #c7a868;grid-column:1/-1;margin:3px 0}
.ck-ls{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px dashed #cdb380}.ck-ls .e{flex:1;min-width:0;line-height:1.35}.ck-ls small{font-size:12.500px;color:#80674a}.ck-ls canvas{border-radius:4px;background:radial-gradient(circle at 50% 38%,#64503b,#2c1f16)}
.ck-mt{height:12px;border-radius:3px;background:rgba(90,60,30,.22);box-shadow:inset 0 0 0 1px #a98442;overflow:hidden;margin:4px 0}.ck-mt i{display:block;height:100%;background:linear-gradient(90deg,var(--c,#c98a34),var(--c2,#ffe0a0))}
.ck-fs{display:flex;gap:4px;margin:8px 0}.ck-fs i{flex:1;height:22px;border-radius:2px;background:linear-gradient(0deg,var(--c),var(--c2));opacity:.28}.ck-fs i.y{opacity:1}.ck-fs i.on{opacity:1;box-shadow:0 0 0 2px #f3e9d1,0 0 0 4px #7a3a1c}
.ck-cmp{display:grid;grid-template-columns:1fr auto auto auto;gap:4px 12px}.ck-cmp b{font-family:Georgia,serif;text-align:right}.ck-cmp .u{color:#2f7a4a}.ck-cmp .a{color:#8a6a3a}
/* 演出與結果 */
.ck-ui>:is(.ck-l,.ck-r,.ck-dock,.ck-top,.ck-mid){transition:opacity .3s,transform .4s,visibility 0s}
.ck:is(.play,.res) .ck-ui>*{opacity:0;visibility:hidden;pointer-events:none!important;transition:opacity .3s,transform .4s,visibility 0s .4s}.ck:is(.play,.res) .ck-l{transform:translateX(-30px)}.ck:is(.play,.res) .ck-r{transform:translateX(30px)}.ck:is(.play,.res) .ck-dock{transform:translateY(30px)}.ck:is(.play,.res) :is(.ck-belly,.ck-md){opacity:0;pointer-events:none!important}.ck:is(.play,.res) .ck-belly button{pointer-events:none}
.ck-sk{position:absolute;inset:0;z-index:5;display:none!important;width:100%;height:100%}.ck.play .ck-sk{display:block!important}.ck-sk span{position:absolute;right:calc(20px + var(--sr));bottom:calc(20px + var(--sb));padding:11px 20px;border:1px solid rgba(201,165,92,.55);border-radius:3px;background:rgba(20,13,9,.6);color:var(--gl);font-size:15px}.ck-sk em{position:absolute;left:0;right:0;bottom:calc(9% + var(--sb));text-align:center;font:700 24px/1.3 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.3em;text-indent:.3em;color:#ffeec6;text-shadow:0 0 14px rgba(255,170,70,.8),0 2px 5px #000}
.ck-rs{position:absolute;inset:0;z-index:6;display:none;align-items:flex-end;justify-content:center;padding:calc(10px + var(--st)) calc(12px + var(--sr)) calc(14px + var(--sb)) calc(12px + var(--sl));pointer-events:none}.ck.res .ck-rs{display:flex}
.ck-rb{pointer-events:auto;width:min(860px,100%);max-height:min(60%,430px);display:flex;flex-direction:column;border-radius:5px;background:linear-gradient(180deg,rgba(38,24,17,.95),rgba(20,13,10,.97));border:1px solid #a98442;box-shadow:inset 0 0 0 3px rgba(0,0,0,.4),inset 0 0 0 4px rgba(201,165,92,.25),0 16px 50px rgba(0,0,0,.7);animation:ckup .35s ease-out}@keyframes ckup{from{transform:translateY(40px);opacity:0}}
.ck-rh{flex:none;text-align:center;padding:12px 14px 6px}.ck-rh h2{font-size:30px;letter-spacing:.3em;text-indent:.3em;color:var(--gl)}.ck-rh.px h2{color:#ffe28a;text-shadow:0 0 18px rgba(255,190,70,.8)}.ck-rh.w h2{color:#b9ada0}.ck-rh div{font-size:13px;color:#cbb992}
.ck-rg{flex:1;min-height:0;overflow-y:auto;display:flex;flex-wrap:wrap;justify-content:safe center;gap:8px;padding:6px 14px 10px;scrollbar-width:thin;scrollbar-color:rgba(201,165,92,.45) transparent}
.ck-rc{display:flex;align-items:center;gap:12px;width:min(270px,100%);padding:8px 12px 8px 8px;border-radius:4px;background:rgba(255,235,200,.07);box-shadow:inset 0 0 0 1px var(--c,#6d5128);line-height:1.4;font-size:13px;color:#d8c8a4}.ck-rc.one{width:min(520px,100%);gap:18px}.ck-rc.px{background:radial-gradient(circle at 20% 50%,rgba(255,200,90,.3),rgba(255,200,90,.05))}.ck-rc b{display:block;font-size:15.500px;color:#fdf0cf}.ck-rc.one b{font-size:20px}.ck-rc .bn{color:#ffd76a;font-weight:700}.ck-rc .e{min-width:0}.ck-rc canvas{flex:none}.ck-rc .ck-ac{margin-top:5px}.ck-rc .ck-b{min-height:36px;background:rgba(201,165,92,.14)!important;color:#f3dfb0!important}.ck-rc .ck-b:hover{background:rgba(201,165,92,.3)!important}
.ck-rg.mo{-webkit-mask-image:linear-gradient(#000 calc(100% - 46px),rgba(0,0,0,.12));mask-image:linear-gradient(#000 calc(100% - 46px),rgba(0,0,0,.12))}
.ck-rf{flex:none;display:flex;gap:10px;justify-content:center;padding:8px 14px 13px}.ck-rf button{min-width:132px;height:46px;border-radius:3px;font:700 18px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.16em;text-indent:.16em;border:1px solid #a98442;color:var(--gl);background:rgba(0,0,0,.3)}.ck-rf button.pri{background:linear-gradient(#c04634,#84271c);color:#fdeed3;border-color:#d99a72}
body.touch .ck-lv{min-height:44px}body.touch #xxAlch .ck-l .ck-ph{flex-wrap:nowrap;padding-left:4px;padding-right:4px}body.touch #xxAlch .ck-l .ck-ph .ck-c{min-height:44px}@media (min-width:901px) and (min-height:541px){body.touch #xxAlch .ck-l .ck-ph h3{display:none}}body.touch #xxAlch .ck-l .ck-ph .ck-c{flex:1 1 0;min-width:0;padding:0!important}body.touch #xxAlch .ck-l .ck-ph .ck-c[data-v="0"]{flex:1.4 1 0}body.touch .ck-c{height:44px;min-width:44px}@media (min-width:901px) and (max-width:1180px) and (min-height:541px){body.touch #xxAlch .ck-l .ck-ph{flex-wrap:wrap!important}body.touch #xxAlch .ck-l .ck-ph .ck-c{flex:1 1 30%!important}}body.touch .ck-dock .ck-b,body.touch .ck-cd .ck-b,body.touch .ck-rc .ck-b,body.touch .ck-lk{min-height:44px}
@media (max-width:1180px) and (min-width:901px){.ck-ui{gap:0 10px;grid-template-columns:240px minmax(0,1fr) 284px}.ck-pl .ck-pt{display:none}.ck-dt .de{display:none}.ck-sl{flex-basis:60px}}
/* 手機：左右欄收成抽屜，標題列（橫向）或底列（直向）有開關 */
@media (max-width:900px),(max-height:540px){
 .ck-pn{position:absolute!important;z-index:6;display:none;grid-area:auto}.ck.dl .ck-l,.ck.dr .ck-r{display:flex}.ck-top .ck-lk,.ck-pl{display:none}.ck-pn.ck-l{background:linear-gradient(180deg,#1e130e,#120c0a)}
 .ck-nav{display:flex;gap:6px}.ck-nav button{position:relative;min-width:56px;height:44px;padding:0 10px;border:1px solid rgba(201,165,92,.5);border-radius:3px;background:rgba(28,18,13,.82);color:var(--gl);font:700 15px/1 "Kaiti TC","STKaiti","KaiTi",serif;letter-spacing:.08em}.ck-nav button.on{background:linear-gradient(#a93a2c,#7c241b);color:#fdeed3}.ck-nav em{position:absolute;right:-4px;top:-6px;min-width:19px;height:19px;padding:0 4px;border-radius:10px;font:700 12px/19px Georgia,serif;background:#c8402e;color:#fff}
 .ck-id h2{font-size:21px;letter-spacing:.12em}.ck-lv{min-width:0}
}
@media (max-width:900px) and (min-height:541px){
 .ck-ui{grid-template:56px minmax(0,1fr) auto 58px/minmax(0,1fr);padding:var(--st) calc(8px + var(--sr)) var(--sb) calc(8px + var(--sl));gap:0}.ck-top{gap:8px}.ck-top .ck-lv{flex:1}.ck-id{flex:1;gap:9px}.ck-top .sp{display:none}
 .ck-mid{grid-area:2/1}.ck-dock{grid-area:3/1;padding:10px 12px}.ck-nav{grid-area:4/1;align-items:center}.ck-nav button{flex:1;padding:0}
 .ck-pn{left:calc(8px + var(--sl));right:calc(8px + var(--sr));top:calc(56px + var(--st));bottom:calc(58px + var(--sb))}.ck-dt .de{display:none}.ck-dt h3{flex:1}.ck-mk{flex-wrap:wrap;gap:7px 12px}.ck-mk>*{flex:1 1 100%!important}.ck-slots{gap:7px}.ck-go{letter-spacing:.12em!important;text-indent:.12em;font-size:20px!important;min-width:0;padding:0 4px!important}.ck-sl{flex:0 1 62px}.ck-md{width:64px}.ck-md .o{width:52px;height:52px}
 .ck-gr{grid-template-columns:repeat(auto-fill,minmax(68px,1fr))}.ck-rb{max-height:58%}.ck-rc{width:100%}.ck-rh h2{font-size:26px}.ck-bx{align-self:flex-end}.ck-dlg.side{align-items:flex-end;padding:0 8px 8px}.ck-dlg.side .ck-bx{max-height:62%}.ck-ps{font-size:13px}.ck-ps canvas{width:20px!important;height:20px!important}
}
@media (max-height:540px){
 .ck-ui{grid-template:50px minmax(0,1fr)/minmax(0,1fr) clamp(330px,48vw,430px);padding:var(--st) calc(8px + var(--sr)) calc(6px + var(--sb)) calc(8px + var(--sl));gap:0 8px}.ck-top{gap:8px}.ck-nav{margin-left:auto}.ck-top .ck-ps{order:-1}.ck-id{order:-2}.ck-lv em{display:none}.ck-nav button{height:44px}
 .ck-mid{grid-area:2/1}.ck-dock{grid-area:2/2;align-self:stretch;overflow-y:auto;padding:8px 11px;display:flex;flex-direction:column;justify-content:space-between;scrollbar-width:none}.ck-dt{margin-bottom:3px}.ck-dt h3{font-size:17px;flex:1}.ck-dt .de{display:none}
 .ck-pn{left:calc(8px + var(--sl));right:calc(8px + var(--sr));top:calc(50px + var(--st));bottom:calc(6px + var(--sb))}.ck.dl .ck-l{right:auto;width:calc(52% - 14px)}.ck-pane.st{display:grid;grid-template:auto minmax(0,1fr)/minmax(0,1fr) minmax(0,44%)}.ck-pane.st .ck-ft{grid-column:1;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.ck-ft hr{flex:0 0 1px;height:18px;background:rgba(201,165,92,.35)}.ck-pane.st .ck-cd{grid-area:1/2/3/3;max-height:none;border-top:0;border-left:2px solid #c9a55c}
 .ck-sl{flex:0 1 48px}.ck-sl .m{display:none}.ck-lg{gap:0 5px}.ck-lg i:before{margin-right:3px}.ck-dock .ck-b{padding:0 9px!important}.ck-md{width:58px}.ck-md .o{width:46px;height:46px}.ck-md .o b{font-size:16px}.ck-md .q2{display:none}.ck-go{height:46px;font-size:19px!important;min-width:104px}.ck-ph{padding:6px 10px}.ck-ph h3{font-size:16px}.ck-rx{min-height:50px}.ck-rx .p{width:40px;height:40px}.ck-br{height:10px}.ck-ch .r b{font-size:22px}
 .ck-rs{align-items:stretch;justify-content:flex-end;padding:6px calc(8px + var(--sr)) calc(6px + var(--sb))}.ck-rb{width:min(52%,440px);max-height:none}.ck-rg{align-content:flex-start}.ck-rc{width:100%}.ck-rc.one{align-self:center}.ck-r .ck-tb{display:none}.ck-w{display:none}.ck-mk{flex-wrap:wrap;gap:5px}.ck-mk>*{flex:1 1 100%!important}.ck-dt .ck-b{min-height:40px!important}body.touch .ck-dt .ck-b{min-height:44px!important}.ck-rh{padding:7px 12px 3px;display:flex;align-items:baseline;justify-content:center;gap:14px}.ck-rh h2{font-size:22px}.ck-rf{padding:5px 12px 8px}.ck-rf button{height:44px}.ck-bx{max-width:560px}.ck-bx>.hd{padding:7px 10px 5px 16px}.ck-bx>.bd{padding:9px 16px}.ck-dlg{padding:6px}.ck-dlg.side .ck-bx{width:52%}
}
@media (max-width:700px) and (max-height:540px){.ck-am button.mx:first-child{display:none}.ck-am{gap:2px}}
@media (max-height:540px){.ck-go{letter-spacing:.06em!important;text-indent:.06em;padding:0 4px!important;min-width:96px}}
.ck-md b{white-space:nowrap}
@media (max-width:420px){.ck-am button.mx:first-child{display:none}.ck-id h2{font-size:19px;letter-spacing:.06em}.ck-lv span{gap:6px}.ck-lv em{display:none}}
@media (prefers-reduced-motion:reduce){.ck *{animation:none!important;transition:none!important}}`;
{ const o = D.getElementById('ckCss'); if (o) o.remove(); const st = D.createElement('style'); st.id = 'ckCss'; st.textContent = CSS; D.head.appendChild(st); }
// =====================================================================================================
// 爐台上的各列。v＝XX.craft.preview() 的回傳
// =====================================================================================================
const mixT = m => Object.keys(m || {}).sort(VR.byRank).map(k => (VR.star(k) ? '★'.repeat(VR.star(k)) : '零星') + '×' + m[k]).join(' ');
const useT = u => (u == null || u === 'low' ? '低星先' : u === 'high' ? '高星先' : typeof u === 'object' ? '自選' : (+u || '零') + ' 星');
/** 一格一味：圖、有／要、這一爐會拿幾星的；點一下選星 */
function slots(v) {
  return '<div class="ck-slots">' + v.mats.map(m => { const L = Object.keys(m.mix || {}).sort(VR.byRank), hi = L.length ? VR.star(L[L.length - 1]) : 0, one = L.length === 1;
    return btn('slot', m.id, '<span class="q">' + raw(m.id, 58) + (m.starable && hi ? '<span class="s">' + (one ? '★'.repeat(hi) : '★' + hi + '↓') + '</span>' : '') + '<span class="n">' + (m.have > 999 ? '999+' : m.have) + '/' + m.need + '</span></span><span class="m">' + esc(m.name) + '</span>', { c: 'ck-sl' + (m.ok ? '' : ' no'), l: m.name + '，有 ' + m.have + '，要 ' + m.need + (m.starable ? '，用 ' + mixT(m.mix) : '') }); }).join('') + '</div>';
}
const amount = (n, max) => '<div class="ck-am">' + btn('am', 'min', '最小', { c: 'mx', d: n <= 1 }) + btn('am', -1, '−', { d: n <= 1, l: '少一爐' }) + '<b aria-live="polite">' + n + '</b>' + btn('am', 1, '＋', { d: n >= max, l: '多一爐' }) + btn('am', 'max', '最大', { c: 'mx', d: n >= max }) + '</div>';
const bar = L => '<div class="ck-br">' + L.map(x => (x.p > 0 ? '<i style="flex:' + Math.max(.004, x.p).toFixed(4) + ' 0 0;background:' + x.c + '"></i>' : '')).join('') + '</div><div class="ck-lg">' + L.map(x => (x.p > 0 ? '<i style="--c:' + x.c + '">' + x.n + ' <b>' + pct(x.p) + '</b></i>' : '')).join('') + '</div>';
/** 成功率與成丹後的各種機會；整塊點開看來處 */
function chance(v, L) {
  const A = v.type === 'alchemy'; L = L || (v.lines ? v.lines.map((p, i) => ({ n: CR.lineNames[i], p, c: LC[i] })) : null);
  return btn('why', '', '<span class="r" style="display:flex"><span>' + (A ? '成丹' : '成器') + '</span><b>' + v.success.rate + '%</b>' + (v.success.sure ? '<span>火候已足，必成完美</span>' : L ? '<span>・' + (A ? '成丹' : '成器') + '後：</span>' : '') + '<u>看來處</u></span>' + (L ? bar(L) : '<span class="ck-lg">器材沒有紋，成了就是它</span>'), { c: 'ck-ch' });
}
const AS = { none: '不加輔材', stones: '靈石穩火 +8%', charm: '穩火符 +12%' }, AS1 = { none: '無', stones: '靈石穩火', charm: '穩火符' };
const assist = cur => btn('assist', '', '輔材：' + AS1[cur || 'none'], { c: 'ck-b' + (cur && cur !== 'none' ? ' on' : '') });

// =====================================================================================================
// 材料庫（百子櫃）：同一味不同星各佔一格。st＝{ cat, star, by, sel, k }，由畫面保管
//   opt = { allow(id), need: { id: 份 }, cats: [[key, 名]…], stars: 1 顯示星篩, head: 篩選列最前面的鈕, empty, foot(id, k, S) → 卡片上多的按鈕 }
// =====================================================================================================
const BY = [['grade', '品階'], ['star', '星等'], ['count', '數量']], IP = () => XX.itemPage;
function stacks(st, o) {
  const bag = (TL.state && TL.state.bag) || {}, L = [], need = o.need || {}, cat = id => (IP() ? IP().catOf(id) : 'misc');
  for (const id of new Set([...Object.keys(need), ...Object.keys(bag)])) { if (!ITEMS[id] || !(need[id] || (bag[id] > 0 && o.allow(id)))) continue; const c = cat(id); if (st.cat && st.cat !== 'all' && (st.cat === 'need' ? !need[id] : c !== st.cat)) continue;
    const m = TL.mix(id), g = I.grade(id); let any = 0; for (const k in m) { if (st.star !== '' && st.star != null && VR.star(k) !== +st.star) continue; any = 1; L.push({ id, k, n: m[k], g, s: VR.rank(k), need: need[id] | 0 }); } if (!any && need[id] && !(bag[id] > 0) && (st.star === '' || st.star == null)) L.push({ id, k: '0', n: 0, g, s: 0, need: need[id] }); }
  const f = { grade: (a, b) => b.g - a.g, star: (a, b) => b.s - a.s, count: (a, b) => b.n - a.n }[st.by] || (() => 0);
  return L.sort((a, b) => (b.need > 0) - (a.need > 0) || f(a, b) || b.g - a.g || (a.id < b.id ? -1 : a.id > b.id ? 1 : a.s - b.s));
}
function store(S, st, o) {
  S._st = st; S._so = o; if (st.star == null) st.star = ''; if (!st.by) st.by = 'grade'; if (!st.cat) st.cat = 'all'; const L = stacks(st, o);
  if (!L.some(x => x.id === st.sel && x.k === st.k)) { const q = L.find(x => x.id === st.sel); st.k = q ? q.k : null; if (!q) st.sel = null; }
  return '<div class="ck-ft">' + (o.head || '') + (o.cats || []).map(c => btn('stcat', c[0], c[1], { c: 'ck-c' + (st.cat === c[0] ? ' on' : '') })).join('') + (o.stars ? '<hr>' + [['', '各星'], ['0', '零'], ['1', '★1'], ['2', '★2'], ['3', '★3']].map(c => btn('ststar', c[0], c[1], { c: 'ck-c' + (st.star === c[0] ? ' on' : ''), l: c[0] === '' ? '全部星等' : c[0] + ' 星' })).join('') : '') + '<span style="flex:1"></span>' + btn('stby', '', '依' + BY.find(b => b[0] === st.by)[1], { c: 'ck-c', l: '排序方式' }) + '</div>' +
    '<div class="ck-pb" data-keep>' + (L.length ? '<div class="ck-gr">' + L.map(x => btn('stit', x.id + '~' + x.k, '<span class="q">' + pic(x.id, 66, x.k) + '<span class="n">' + (x.n > 9999 ? Math.floor(x.n / 1000) + 'k' : x.n) + '</span></span>' + (x.need ? '<span class="u">本方</span>' : ''), { c: 'ck-dr' + (x.id === st.sel && x.k === st.k ? ' on' : '') + (x.n ? '' : ' z'), l: SR.label(x.id, x.k) + '，' + x.n + ' 份', x: ' style="--c:' + GC[x.g] + '" title="' + esc(SR.label(x.id, x.k)) + '"' })).join('') + '</div>' : '<div class="ck-em">' + (o.empty || '這一格是空的。') + '</div>') + '</div>' + (st.sel ? '<div class="ck-cd" data-keep2>' + itemCard(S, st.sel, st.k, o) + '</div>' : '');
}
/** 材料卡：各星的份數、三合一、來源與用途 */
function itemCard(S, id, k, o) {
  o = o || {}; const it = ITEMS[id], m = TL.mix(id), P = SR.isPill(id), Ks = P ? Object.keys(m) : ['0', '1', '2', '3'], ab = SR.able(id), g = I.grade(id), sl = VR.star(k), ci = ab && sl < 3 ? SR.combineInfo(id, sl) : null; let src = [], us = []; try { src = IP().sources(id); us = IP().uses(id); } catch (e) { /* 道具頁還沒好 */ }
  return '<div class="h"><span class="p">' + pic(id, 64, k) + '</span><div><h3>' + esc(it.name) + (P ? '' : ' ' + (sl ? stars(sl) : '')) + '</h3><small>' + IGN[g] + '・有 ' + num(has(id)) + ' 份' + (P ? '・' + esc(SR.short(id, k)) : '') + '</small></div></div>' +
    (ab || P ? '<div class="ck-ks">' + Ks.map(q => btn('stk', q, (P ? esc(SR.short(id, q)) : q === '0' ? '零星' : stars(+q)) + ' ×' + (m[q] | 0), { c: 'ck-b' + (q === String(k) ? ' on' : ''), d: !P && !(m[q] | 0) && q !== String(k) })).join('') + '</div>' : '') +
    (P ? '<p><b>' + esc(XX.pills.info(id, k)) + '</b></p>' : '') + '<div class="ck-ac">' + (o.foot ? o.foot(id, k, S) : '') +
    (ci ? btn('comb', id + '~' + sl + '~1', '三合一：' + (sl ? '★'.repeat(sl) : '零星') + '×3 → ' + '★'.repeat(sl + 1), { c: 'ck-b', d: !ci.ok }) + (ci.max > 1 ? btn('comb', id + '~' + sl + '~' + ci.max, '全合 ×' + ci.max, { c: 'ck-b' }) : '') + '<small class="ck-nt">' + (ci.ok ? '每次 ' + ci.stones + ' 靈石' : esc(ci.reason)) + '</small>' : '') + (XX.fuseUi && XX.fuse.kindOf(id) && !XX.fuse.barred(id, 'g') ? btn('fuse', id + '~' + k + '~g', '三合升階', { c: 'ck-b' }) : '') + '</div>' +
    (it.desc ? '<p class="ck-nt">' + esc(it.desc) + '</p>' : '') + (src.length ? '<p class="kt" style="color:#7a3a1c;margin-top:9px">哪裡有</p>' + src.map(r => '<div class="rr"><b>' + r[0] + '</b><span>' + esc(r[1]) + '</span></div>').join('') : '') + (us.length ? '<p class="kt" style="color:#7a3a1c;margin-top:9px">可用於</p>' + us.map(r => '<div class="rr"><b>' + r[0] + '</b><span>' + esc(r[1]) + '</span></div>').join('') : '') +
    (ab ? '<p class="ck-nt">星等來自採集與農作的手藝、強的妖物與秘境深處；三份同星可合成高一星。</p>' : '');
}

// =====================================================================================================
// 對話框：各是一個函式 (S, 參數) → { t 標題, b 內文, f 底列, side }；S.dlg(名, 參數) 開，資料一變就重畫
// =====================================================================================================
const partRows = (P, u, mx) => P.map(([n, x]) => '<span>' + esc(n) + '</span><i class="' + (x < 0 ? 'm' : '') + '" style="width:' + Math.max(2, Math.min(100, abs(x) / mx * 100)).toFixed(1) + '%"></i><b>' + (x > 0 ? '+' : '') + (+x.toFixed(1)) + u + '</b>').join('');
const WHERE = { 基礎: '方子本身的難易', 師階: '手藝等級高過方子', 越階: '方子比手藝難', 材料星等: '這一爐用料的平均星等', 丹方星等: '替丹方升星', 器譜星等: '替器譜升星', 爐鼎: '爐的等級', 靈火: '火的等級', 地火: '現在這處爐火', 銘牌: '丹師銘牌', 靈氣: '此地靈氣', 輔材: '穩火符或靈石', 火候心得: '同一方失敗後的體會' };
const DLG = {
  why(S) {
    const v = S.pv, A = v.type === 'alchemy', w = A ? '成丹' : '成器'; if (!v) return null; const all = v.success.parts.reduce((s, x) => s + x[1], 0), names = [...new Set(v.success.parts.concat(v.quality.parts).map(x => x[0]))];
    return { t: '機會的來處', b: '<h4>' + w + ' ' + v.success.rate + '%</h4><div class="ck-pr">' + partRows(v.success.parts, '%', 100) + '<span class="t"></span><span>合計</span><span class="ck-nt">' + (v.success.sure ? '火候已足，這一爐必成' : all > 98 ? '超過 98 只算 98' : all < 5 ? '至少有 5' : '') + '</span><b>' + v.success.rate + '%</b></div>' +
      (v.lines ? '<h4>品質 ' + v.quality.score + ' 分（滿分 100）</h4><p class="ck-nt">' + w + '之後才看品質。分越高，' + (A ? '丹' : '器') + '紋越多，完美也越常見。</p><div class="ck-pr">' + (partRows(v.quality.parts, '', 60) || '<span class="ck-nt" style="grid-column:1/-1">還沒有加分：換高星的材料、養火、升星都算。</span>') + '</div>' + bar(v.lines.map((p, i) => ({ n: CR.lineNames[i], p, c: LC[i] }))) + (S.def.more ? S.def.more(S, v) : '') : '') +
      (v.out.extra > 0 ? '<h4>多得一份 ' + pct(v.out.extra) + '</h4><p class="ck-nt">跟著手藝與爐的等級走；完美' + (A ? '丹' : '') + '一定多一份。</p>' : '') + '<h4>名目</h4><p class="ck-nt">' + names.filter(n => WHERE[n]).map(n => '<b>' + n + '</b>：' + WHERE[n]).join('；') + '。</p>' };
  },
  pick(S, id) {
    const m = S.pv && S.pv.mats.find(x => x.id === id); if (!m) return null; const M = TL.mix(id), u = m.use, E = S._pick && S._pick.id === id ? S._pick : (S._pick = { id, on: u && typeof u === 'object', q: Object.assign({}, m.mix) }), sum = VR.sum(E.q), src = m.have < m.need && IP() ? IP().sources(id) : [];
    const row = (v, t, d) => btn('use', id + '~' + v, t, { c: 'ck-b' + (!E.on && String(u) === v ? ' on' : ''), d });
    return { t: m.name, b: '<div class="ck-ls" style="border:0;padding-top:0">' + pic(id, 60) + '<div class="e">每爐要 <b>' + m.need + '</b> 份，有 <b>' + num(m.have) + '</b> 份<br><small>' + (m.starable ? '這一爐用：' + (m.mix ? mixT(m.mix) : esc(m.reason)) : '這一味不分星等') + '</small></div></div>' + (m.starable ? '<div class="ck-ks" style="margin:0 0 10px">' + row('low', '自動・先用低星') + row('high', '自動・先用高星') + '</div><h4>自己配（合計 ' + m.need + ' 份）</h4>' + ['3', '2', '1', '0'].map(k => '<div class="ck-ls">' + pic(id, 40, k) + '<div class="e">' + (k === '0' ? '零星' : stars(+k)) + '<br><small>有 ' + (M[k] | 0) + '</small></div><div class="ck-am">' + btn('mixn', k + '~-1', '−', { d: !(E.q[k] > 0) }) + '<b>' + (E.q[k] | 0) + '</b>' + btn('mixn', k + '~1', '＋', { d: (E.q[k] | 0) >= (M[k] | 0) || (E.q[k] | 0) >= m.need }) + '</div></div>').join('') + '<p class="ck-nt" style="margin-top:8px">' + (sum === m.need ? (E.on ? '已照這樣配。' : '想自己配，按加減就行。') : sum < m.need ? '還差 ' + (m.need - sum) + ' 份，暫照原來的選法。' : '多了 ' + (sum - m.need) + ' 份。') + '</p>' : '') + (src.length ? '<h4>哪裡有</h4>' + src.map(r => '<p class="ck-nt"><b>' + r[0] + '</b>　' + esc(r[1]) + '</p>').join('') : '') + '<p class="ck-nt">星越高，' + (S.def.type === 'alchemy' ? '成丹率與丹紋' : '成器率與器紋') + '都越好。</p>', f: btn('dlgx', '', '好了', { c: 'ck-b rd' }) };
  },
  assist(S) {
    const v = S.pv, c = S.ch.assist || 'none', ch = has('it_27'), R = [['none', '不加輔材', '照方子來'], ['stones', '靈石穩火', '成功率 +8%，每爐另付 ' + v.rec.tier * 20 + ' 靈石'], ['charm', '護爐穩火符', '成功率 +12%；失敗時保住最好的一半材料。餘 ' + ch + ' 張']];
    return { t: '輔材', b: R.map(r => '<div class="ck-ls">' + raw(r[0] === 'charm' ? 'it_27' : r[0] === 'stones' ? 'ui_stone' : 'ui_dan', 44) + '<div class="e"><b>' + r[1] + '</b><br><small>' + r[2] + '</small></div>' + btn('asset', r[0], c === r[0] ? '用著' : '用這個', { c: 'ck-b' + (c === r[0] ? ' on' : ''), d: r[0] === 'charm' && !ch }) + '</div>').join('') };
  },
  pity(S) {
    const p = S.pv && S.pv.pity, w = S.def.type === 'alchemy' ? '丹' : '器'; if (!p) return { t: '火候', b: '<p>器材出什麼是定的，不積火候。</p>' };
    const Z = CR.stats(S.def.type), st = Z.pity, G = GN[p.g];
    return { t: '火候', b: '<p>每一品的火候<b>各積各的</b>。同一品積滿（凡品、黃品 ' + Z.pityNeed[1] + ' 爐，玄品以上 ' + Z.pityNeed[3] + ' 爐）還沒出完美，下一爐<b>必成，且必是完美</b>；出了完美，那一品從頭積起。</p>' + [1, 2, 3, 4, 5].map(g => { const v = st[g] | 0, N = Z.pityNeed[g]; return '<div style="display:flex;align-items:center;gap:8px;margin:7px 0' + (g === p.g ? ';font-weight:700' : ';opacity:.72') + '"><span style="flex:0 0 3em">' + GN[g] + '</span><div class="ck-mt" style="flex:1;margin:0;--c:#c9862c;--c2:#ffe0a0"><i style="width:' + v / N * 100 + '%"></i></div><span style="flex:0 0 4.2em;text-align:right">' + (v >= N ? '已滿' : v + '／' + N) + '</span></div>'; }).join('') + '<p>這張方子是' + G + '：<b>' + (p.sure ? '已經積滿，這一爐就是。' : '再 ' + p.left + ' 爐積滿，下一爐必完美。') + '</b></p><p class="ck-nt">煉' + w + '成敗都算；丹與器也各積各的。</p>' };
  },
  fire(S) {
    const t = S.def.type, f = CR.fire(t), F = CR.fires[t], P = f.max ? 100 : f.xp / f.need * 100, L = CR.fuels();
    return { side: 1, t: '靈火', b: '<div class="ck-ls" style="border:0;padding-top:0">' + flame(f, 52) + '<div class="e"><b style="font-size:19px">' + f.name + '</b>　' + f.lv + ' 級<div class="ck-mt" style="--c:' + f.color + ';--c2:' + f.color2 + '"><i style="width:' + P + '%"></i></div><small>' + (f.max ? '已至極境' : '火力 ' + f.xp + '／' + f.need + '，下一級是「' + f.next + '」') + '</small></div></div><div class="ck-fs">' + F.map((q, i) => '<i class="' + (i + 1 === f.lv ? 'on' : i < f.lv ? 'y' : '') + '" style="--c:' + q.color + ';--c2:' + q.color2 + '" title="' + (i + 1) + ' 級・' + q.name + '"></i>').join('') + '</div><p>品質 +' + f.bonus + ' 分；開得了' + GN[f.opens] + '以下的爐。' + (f.nextOpen ? '養到 ' + f.nextOpen.lv + ' 級，可開' + GN[f.nextOpen.grade] + '。' : '') + '</p>' + (f.max ? '' : '<h4>添火料</h4>' + L.map(x => { const st = x.id === 'stone', nm = st ? '靈石溫養' : SR.label(x.id, x.key), left = Math.ceil((f.need - f.xp) / x.pts), by = Math.floor(stones() / x.stones), can = Math.min(x.have, by, left); return '<div class="ck-ls">' + (st ? raw('ui_stone', 40) : pic(x.id, 40, x.key)) + '<div class="e"><b>' + esc(nm) + '</b>' + (st ? '' : ' ×' + x.have) + '<br><small>火力 +' + (+x.pts.toFixed(1)) + '，' + x.stones + ' 靈石</small></div>' + btn('feed', x.id + '~' + x.key + '~1', '添 1', { c: 'ck-b', d: can < 1 }) + (can > 1 ? btn('feed', x.id + '~' + x.key + '~' + can, can === left ? '添到升級' : '添 ' + can, { c: 'ck-b' }) : '') + '</div>'; }).join('')) };
  },
  furnace(S) {
    const t = S.def.type, s = CR.stats(t), i = CR.furnaceInfo(t), n = i.next, r = (a, x, y, u) => '<span>' + a + '</span><b>' + x + u + '</b>' + (n ? '<span class="a">→</span><b class="u">' + y + u + '</b>' : '<span></span><span></span>'), N = CD.FURNACES[t];
    return { side: 1, t: t === 'alchemy' ? '丹爐' : '煉器爐', b: '<h4>' + esc(s.furnace.name) + '　' + s.furnaceLv + ' 級' + (n ? '　→　' + esc(n.name) : '　已是最高') + '</h4><div class="ck-cmp">' + r('成功率', '+' + s.furnace.rate, n && '+' + n.rate, '%') + r('品質', '+' + (s.furnaceLv - 1) * 2, '+' + s.furnaceLv * 2, ' 分') + r('一次連開', s.batch, n && i.batch, ' 爐') + r(t === 'alchemy' ? '多得一份' : '器材多得一份', '+' + (s.furnaceLv - 1) * 3, '+' + s.furnaceLv * 3, '%') + r('每爐時間', Math.round(s.furnace.timeMult * 100), n && Math.round(n.timeMult * 100), '%') + '</div>' + (n ? '<h4>升爐所需</h4><div class="ck-ls">' + raw('ui_stone', 40) + '<div class="e">靈石</div><b style="color:' + (stones() >= n.stones ? '#2f7a4a' : '#b02a18') + '">' + num(stones()) + '／' + n.stones + '</b></div>' + n.mats.map(m => '<div class="ck-ls">' + pic(m[0], 40) + '<div class="e">' + esc(iname(m[0])) + (has(m[0]) >= m[1] ? '' : '<br><small>' + esc(((IP() && IP().sources(m[0])[0]) || []).join('　')) + '</small>') + '</div><b style="color:' + (has(m[0]) >= m[1] ? '#2f7a4a' : '#b02a18') + '">' + has(m[0]) + '／' + m[1] + '</b></div>').join('') + '<p class="ck-nt" style="margin-top:8px">爐共 ' + N.length + ' 級，每一級樣子都不同。</p>' : '<p class="ck-nt">天下再沒有更好的爐了。</p>'), f: n ? btn('furnup', '', i.ok ? '升爐' : esc(i.reason), { c: 'ck-b rd', d: !i.ok }) : '' };
  },
  /** 第一次進來自動翻開；標題列的「？」隨時再看 */
  guide(S) {
    const A = S.def.type === 'alchemy', p = (h, t) => '<div class="ck-gd"><b>' + h + '</b><span>' + t + '</span></div>';
    return { t: A ? '丹爐初識' : '鍛爐初識', b: (A ? p('選方', '先挑丹方。凡品隨處可煉，更高的要到丹房借爐。') + p('選料', '材料有零到三星，越高越容易成、丹紋越多。點材料格換星。') + p('丹紋', '成丹有零到三道紋，紋越多藥效越強；完美丹另有一種加乘。') + p('廢丹', '失敗留下廢丹，可花靈石再煉，或收回部分材料。')
      : p('選類', '先挑種類，再定品階。出爐是什麼造型，開了才知道。') + p('選料', '材料有零到三星，越高越容易成、器紋越多。') + p('定五行', '放進帶五行的材料，成品偏向那一行；放兩種，可能得雙屬性。') + p('名字', '每件都有自己的名字，由它的五行與能力而來。') + p('廢器', '失敗留下廢器，可花靈石再煉，或收回部分材料。')) + p('火候', '久沒出完美，火候會滿；滿了，下一爐必定完美。') + p('更進一步', '點靈火餵火料、點爐升級、點星替' + (A ? '丹方' : '器譜') + '升星。'),
      f: btn('dlgx', '', '開爐吧', { c: 'ck-b rd' }) };
  },
  star(S, id) {
    const r = CR.rec(id), q = CR.recState(id), n = q.next, A = r.type === 'alchemy', w = A ? '丹方' : '器譜', b = (a, x, y) => '<div class="ck-ls" style="border:0"><div class="e">' + a + '<div class="ck-mt"><i style="width:' + Math.min(100, x / y * 100) + '%"></i></div></div><b style="color:' + (x >= y ? '#2f7a4a' : '#b02a18') + '">' + x + '／' + y + '</b></div>';
    return { t: w + '升星', b: '<h4>' + esc(r.name) + '　' + stars(q.s, 3) + '</h4><p>每一星：' + (A ? '成丹率' : '成器率') + ' +3%，品質 +6 分。' + (A ? '' : '同一類裝備各品共用。') + '</p>' + (n ? b('熟練（成了幾爐）', q.p, n.prof) + b(esc(iname(n.item)), n.have, n.pages) + '<p class="ck-nt">' + esc(iname(n.item)) + '：' + esc((IP() ? IP().sources(n.item) : []).map(x => x[1]).join('；')) + '</p>' : '<p>已是三星，再無可添。</p>'), f: n ? btn('raise', id, n.ok ? '升到 ' + n.s + ' 星' : esc(n.reason), { c: 'ck-b rd', d: !n.ok }) : '' };
  }
};

// =====================================================================================================
// 廢料架與結果頁
// =====================================================================================================
const wpic = (t, px) => raw(t === 'alchemy' ? 'ui_waste_pill' : 'ui_waste_gear', px);
function wasteHTML(t) {
  const W = CR.waste(t).reverse(), A = t === 'alchemy', w = A ? '廢丹' : '廢器'; if (!W.length) return '<div class="ck-em">架上沒有' + w + '。<br>煉壞的會收在這裡，可以花靈石再精煉，<br>也可以拆回一部分材料。</div>';
  return '<div class="ck-ft"><span class="ck-c" style="line-height:30px">共 ' + W.length + '／60 份</span><span style="flex:1"></span>' + btn('recall', '', '全部回收', { c: 'ck-c' }) + '</div><div class="ck-pb" data-keep>' + W.map(x => '<div class="ck-rc" style="width:100%;margin-bottom:6px">' + wpic(t, 48) + '<div class="e" style="flex:1"><b>' + esc(x.rec.name) + '</b>' + (x.tries > 0 ? '精煉成 ' + x.rate + '%・還可試 ' + x.tries + ' 次' : '煉不動了，只能回收') + '<br>回收約得 ' + (x.back.map(b => esc(b.name) + ' ' + b.avg).join('、') || '無') + '<div class="ck-ac">' + (x.tries > 0 ? btn('refine', x.i, '精煉・' + x.stones + ' 靈石', { c: 'ck-b', d: !x.ok }) : '') + btn('recyc', x.i, '回收', { c: 'ck-b' }) + '</div></div></div>').join('') + '<p class="ck-em" style="padding:8px">精煉成了是無紋（七五成）或一紋；沒成，回收的份量會少一些。</p></div>';
}
/** 結果疊成堆：同一種、同一成色算一堆；廢料各自一張 */
function heap(L) { const o = [], M = {}; for (const r of L) { if (r.success && !r.gear) { const k = r.outId + '~' + r.key; if (M[k]) { M[k].qty += r.qty; M[k].x++; } else o.push(M[k] = Object.assign({}, r, { x: 1 })); } else o.push(Object.assign({}, r, { x: 1 })); } const v = r => (r.success ? (r.perfect ? 9 : r.lines | 0) : -1); return o.sort((a, b) => v(b) - v(a)); }
function resCard(r, one, S) {
  const A = r.type === 'alchemy', px = one ? 96 : 60; if (S.def.card) { const h = S.def.card(r, one, S); if (h) return h; }
  if (!r.success) { const w = r.waste && CR.wasteInfo(r.waste), back = (r.saved || []).map(b => iname(b[0]) + '×' + b[1]); return '<div class="ck-rc' + (one ? ' one' : '') + '">' + wpic(r.type, px) + '<div class="e"><b>' + (r.refine ? '精煉未成' : (A ? '廢丹' : '廢器') + '・' + esc(r.name)) + '</b>' + (r.refine ? (r.left > 0 ? '還可以再試 ' + r.left + ' 次' : '煉不動了，只能回收') : '返還靈石 ' + (r.refundStones | 0) + (back.length ? '，穩火符保住 ' + esc(back.join('、')) : '')) + (w ? '<div class="ck-ac">' + (w.tries > 0 ? btn('refine', w.i, '精煉 ' + w.rate + '%・' + w.stones + ' 靈石', { c: 'ck-b', d: !w.ok }) : '') + btn('recyc', w.i, '回收', { c: 'ck-b' }) + '</div>' : r.waste ? '<br>已處理' : '') + '</div></div>'; }
  const c = r.perfect ? '#ffcf5a' : LC[r.lines | 0], nm = r.gear ? r.itemName : iname(r.outId);
  return '<div class="ck-rc' + (one ? ' one' : '') + (r.perfect ? ' px' : '') + '" style="--c:' + c + '">' + pic(r.outId, px, r.key) + '<div class="e"><b>' + esc(nm) + (r.qty > 1 ? ' ×' + r.qty : '') + '</b>' + (r.qualLabel ? '<span style="color:' + c + ';font-weight:700">' + (r.perfect ? '完美・三道丹紋' : r.lines ? r.qualLabel.replace('紋', '道丹紋') : '無紋') + '</span>' : '') + (r.doubled ? '　多得一份' : '') + (r.bonus ? '<div class="bn">「' + r.bonus.name + '」' + esc(r.bonus.desc) + '</div>' : '') + (r.key && !r.gear && (r.lines || r.perfect) ? '<div>' + esc(XX.pills.info(r.outId, r.key).split('；')[0]) + '</div>' : one && ITEMS[r.outId] ? '<div>' + esc(ITEMS[r.outId].desc || '') + '</div>' : '') + '</div></div>';
}
function resultHTML(S) {
  const R = S.res, L = R.list, A = S.def.type === 'alchemy', H = heap(L), ok = L.filter(r => r.success), px = L.filter(r => r.perfect).length, best = Math.max(-1, ...ok.map(r => (r.perfect ? 4 : r.lines | 0))), xp = L.reduce((s, r) => s + (r.xp | 0), 0), up = L.filter(r => r.leveled).pop(), one = H.length === 1, W = A ? '丹' : '器';
  const t = L[0].refine && !ok.length ? '未成' : best < 0 ? '廢' + W : best === 4 ? '完美' + W : best > 0 ? '成' + W + '・' + CR.lineNames[best] : '成' + W;
  const pv = S.pv, again = !L[0].refine && pv && pv.ok;
  return '<div class="ck-rb"><div class="ck-rh' + (best === 4 ? ' px' : best < 0 ? ' w' : '') + '"><h2>' + t + '</h2><div>' + (L.length > 1 ? '開 ' + L.length + ' 爐，成 ' + ok.length + (px ? '，完美 ' + px : '') + '・' : '') + '手藝 +' + xp + (up ? '，升到 ' + up.lv + ' 級' : '') + (R.stopped ? '・停在第 ' + L.length + ' 爐：' + esc(R.stopped) : '') + '</div></div><div class="ck-rg">' + H.map(r => resCard(r, one, S)).join('') + '</div><div class="ck-rf">' + btn('resx', '', '收下') + (again ? btn('again', '', L.length > 1 && pv.max > 1 ? '再開 ' + Math.min(L.length, pv.max) + ' 爐' : '再開一爐', { c: 'pri' }) : '') + '</div></div>';
}

// =====================================================================================================
// 聲音：只有舞台的事件，用引擎自己的音效上下文。S.sfx 關了就沒有
// =====================================================================================================
let NB = null;
function snd(n, v) {
  let on = true; try { on = XX.hud ? XX.hud.settings.sfx !== false : true; } catch (e) { on = true; } if (!on) return;
  try {
    AC = AC || new AudioContext(); if (AC.state === 'suspended') return; const t = AC.currentTime + .01, out = AC.createGain(); out.gain.value = .5; out.connect(AC.destination);
    const tone = (f, d, a, at, ty, f1) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = ty || 'sine'; o.frequency.setValueAtTime(f, t + (at || 0)); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + (at || 0) + d); g.gain.setValueAtTime(0, t + (at || 0)); g.gain.linearRampToValueAtTime(a, t + (at || 0) + .012); g.gain.exponentialRampToValueAtTime(.0005, t + (at || 0) + d); o.connect(g); g.connect(out); o.start(t + (at || 0)); o.stop(t + (at || 0) + d + .02); };
    const noise = (d, a, f, q, at, f1) => { if (!NB) { NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const b = NB.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } const s = AC.createBufferSource(), F = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; s.loop = true; F.type = 'bandpass'; F.frequency.setValueAtTime(f, t + (at || 0)); if (f1) F.frequency.exponentialRampToValueAtTime(f1, t + (at || 0) + d); F.Q.value = q || 1; g.gain.setValueAtTime(0, t + (at || 0)); g.gain.linearRampToValueAtTime(a, t + (at || 0) + d * .15); g.gain.exponentialRampToValueAtTime(.0005, t + (at || 0) + d); s.connect(F); F.connect(g); g.connect(out); s.start(t + (at || 0)); s.stop(t + (at || 0) + d + .02); };
    if (n === 'lid' || n === 'shut') { tone(310, .5, .16, 0, 'triangle'); tone(742, .7, .09, 0, 'sine'); noise(.12, .12, 900, 2); }
    else if (n === 'in') { noise(.22, .16, 1500, 1.2, 0, 500); tone(180, .15, .1, .05, 'sine', 90); }
    else if (n === 'heat') noise(1.6, .13, 260, .7, 0, 620); else if (n === 'press') noise(1.2, .15, 420, .8, 0, 1500);
    else if (n === 'hammer') { tone(1240, .55, .17, 0, 'triangle'); tone(2110, .4, .09, 0, 'sine'); noise(.06, .3, 2600, 1); } else if (n === 'quench') noise(1.3, .3, 5200, .6, 0, 1400);
    else if (n === 'crack') noise(.35, .3, 700, 1, 0, 200);
    else if (n === 'burst') { if (v < 0) { noise(.7, .35, 180, .7, 0, 70); tone(120, .6, .2, 0, 'sine', 50); } else { const C = [523, 659, 784, 1047, 1319, 1568]; for (let i = 0; i <= Math.min(5, v + 1); i++) tone(C[i], 1.1, .11, i * .07, 'sine'); noise(.6, .1, 3000, .8, 0, 6000); } }
  } catch (e) { /* 沒有聲音也無妨 */ }
}

// =====================================================================================================
// 殼
// =====================================================================================================
const small = () => innerWidth <= 900 || innerHeight <= 540, talking = () => !!(XX.ui && XX.ui.talkOpen && XX.ui.talkOpen()), REG = {}; let live = null, prevState = 'play';
function screen(def) {
  const old = D.getElementById(def.id); if (old) old.remove(); let el = null, $ = {}, raf = 0, tick = 0, off = null, flat = false, seq = 0;
  const S = { def, ch: { auto: 'low', use: {}, assist: 'none', els: [] }, n: 1, pane: def.panes[0][0], pv: null, res: null, dl: null, on: false, busy: false, el: null, $, fast: false };
  const T = def.type, K = () => XX.craftStage;
  function ensure() {
    if (el) return el; el = S.el = D.createElement('div'); el.id = def.id; el.className = 'ck ' + def.kind; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', def.name);
    el.innerHTML = '<div class="ck-stage"></div><div class="ck-veil"></div><div class="ck-belly"></div><div class="ck-ui"><header class="ck-top"><div class="ck-id"><h2>' + def.name + '</h2><button type="button" class="ck-lv" data-a="lv" data-v=""></button></div><div class="ck-pl"></div><span class="ck-ps"></span>' + btn('fuse', '', '合', { c: 'ck-x q fz', l: '三合升品' }) + (XX.yaohe && XX.yaohe.open ? btn('core', '', '核', { c: 'ck-x q fz', l: '妖核' }) : '') + btn('dlg', 'guide', '？', { c: 'ck-x q', l: '說明' }) + btn('close', '', '✕', { c: 'ck-x', l: '關閉' }) + '</header><aside class="ck-pn ck-l"><div class="ck-ph"></div><div class="ck-pb"></div></aside><main class="ck-mid"><div class="ck-rect"></div>' + btn('dlg', 'fire', '', { c: 'ck-md fire' }) + btn('dlg', 'furnace', '', { c: 'ck-md furn' }) + btn('dlg', 'pity', '', { c: 'ck-md pity' }) + '</main><section class="ck-dock xx-i1"></section><aside class="ck-pn ck-r"><div class="ck-tb" role="tablist"></div><div class="ck-pane st"></div></aside><nav class="ck-nav"></nav></div>' + btn('skip', '', '<em></em><span>略過</span>', { c: 'ck-sk', l: '略過' }) + '<div class="ck-rs xx-i1"></div><div class="ck-dlg"></div>';
    D.body.appendChild(el); for (const [k, q] of Object.entries({ stage: '.ck-stage', belly: '.ck-belly', lv: '.ck-lv', pl: '.ck-pl', ps: '.ck-ps', lh: '.ck-l .ck-ph', lb: '.ck-l .ck-pb', rect: '.ck-rect', mid: '.ck-mid', fire: '.ck-md.fire', furn: '.ck-md.furn', pity: '.ck-md.pity', dock: '.ck-dock', tb: '.ck-tb', pane: '.ck-pane', nav: '.ck-nav', sk: '.ck-sk em', rs: '.ck-rs', dlg: '.ck-dlg', top: '.ck-top' })) $[k] = el.querySelector(q);
    for (const t of ['pointerdown', 'pointerup', 'mousedown', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart', 'touchmove']) el.addEventListener(t, e => { e.stopPropagation(); if (t === 'contextmenu') e.preventDefault(); }, { passive: t !== 'contextmenu' });
    el.addEventListener('click', e => { if (e.target === $.dlg) return closeDlg(); const b = e.target.closest && e.target.closest('[data-a]'); if (b && !b.disabled) { try { act(b.dataset.a, b.dataset.v, b); } catch (x) { XX.logErr('craftKit.' + b.dataset.a, x); } } });
    place(); return el;
  }
  /** 開關列在橫向手機放進標題列，直向放在最下面 */
  const place = () => { if (el) { const h = innerHeight <= 540, p = h ? $.top : el.querySelector('.ck-ui'); if ($.nav.parentNode !== p) h ? p.insertBefore($.nav, p.lastElementChild) : p.appendChild($.nav); } };
  const setPane = k => { S.pane = k; }, drawer = k => { el.classList.toggle('dl', k === 'l'); el.classList.toggle('dr', k === 'r'); S.dw = k; };

  // ---- 重畫（一格畫面至多一次） ----
  const refresh = () => { if (S.on && !raf) raf = requestAnimationFrame(() => { raf = 0; try { render(); } catch (e) { XX.logErr('craftKit.render', e); } }); };
  function render() {
    if (!S.on) return; const st = CR.stats(T), f = st.fire, id = def.sel(S), v = S.pv = id ? CR.preview(id, def.choice ? def.choice(S) : S.ch) : null, A = T === 'alchemy'; S.n = clamp(S.n, 1, Math.max(1, v ? v.max : 1));
    put($.lv, '<span><b>' + esc(st.rank) + '</b>' + st.lv + ' 級<em>' + (st.need ? st.xp + '／' + st.need : '滿級') + '</em></span><div class="ck-xp"><i style="width:' + (st.need ? st.xp / st.need * 100 : 100) + '%"></i></div>');
    put($.pl, def.place ? def.place(S) : ''); put($.ps, raw('ui_stone', 24) + num(stones()));
    put($.fire, '<span class="o" style="--c:' + f.color + ';--p:' + (f.max ? 100 : f.xp / f.need * 100) + '">' + flame(f, 27) + '</span><b class="n">靈火 ' + f.lv + ' 級</b><span class="q2">' + f.name + '</span>');
    const fi = CR.furnaceInfo(T); put($.furn, '<span class="o" style="--p:' + st.furnaceLv * 20 + '">' + (A ? potSVG(32) : anvilSVG(32)) + '</span>' + (fi.ok ? '<i class="d"></i>' : '') + '<b class="n">' + (A ? '丹爐 ' : '爐 ') + st.furnaceLv + ' 級</b><span class="q2">' + esc(st.furnace.name) + '</span>');
    const p = v && v.pity; $.pity.style.display = p ? '' : 'none'; if (p) put($.pity, '<span class="o" style="--c:#ffb84a;--p:' + Math.min(100, p.v / p.need * 100) + '"><b>' + (p.sure ? '滿' : p.left) + '</b></span><b class="n">' + GN[p.g] + '火候</b><span class="q2">' + (p.sure ? '這爐必完美' : '爐後必完美') + '</span>');
    put($.lh, '<h3>' + (def.leftName || '丹方') + '</h3>' + (def.leftHead ? def.leftHead(S) : '')); put($.lb, def.left(S)); put($.dock, def.dock(S, v)); put($.belly, def.belly ? def.belly(S, v) : '');
    put($.tb, def.panes.map(q => btn('pane', q[0], q[1] + (q[3] && q[3](S) ? '<em>' + q[3](S) + '</em>' : ''), { c: q[0] === S.pane ? 'on' : '' })).join(''));
    { const q = def.panes.find(x => x[0] === S.pane), a = $.pane.querySelector('[data-keep]'), b = $.pane.querySelector('[data-keep2]'), t0 = a ? a.scrollTop : 0, t1 = b ? b.scrollTop : 0, same = S._pk === S.pane + (S._st ? S._st.cat + S._st.star : ''), h = q[2](S); $.pane.classList.toggle('st', h.includes('data-keep2')); if (put($.pane, h)) { S._pk = S.pane + (S._st ? S._st.cat + S._st.star : ''); const c = $.pane.querySelector('[data-keep]'), d = $.pane.querySelector('[data-keep2]'); if (c && same) c.scrollTop = t0; if (d && S._ck === S._st.sel) d.scrollTop = t1; S._ck = S._st && S._st.sel; } }
    const w = CR.waste(T).length; put($.nav, btn('drawer', 'l', def.leftName || '丹方', { c: S.dw === 'l' ? 'on' : '' }) + def.panes.map(q => { const n = q[3] ? q[3](S) : 0; return btn('drawer', 'r~' + q[0], q[1] + (n ? '<em>' + n + '</em>' : ''), { c: S.dw === 'r' && S.pane === q[0] ? 'on' : '' }); }).join('') + btn('fuse', '', '三合', { c: 'fz' }) + (XX.yaohe && XX.yaohe.open ? btn('core', '', '妖核', { c: 'fz' }) : '')); void w;
    if (S.res) { put($.rs, resultHTML(S)); more(); } if (S.dl) drawDlg(); if (def.after) def.after(S, v);
  }

  /** 成品多到一頁擺不下：下緣淡出，表示還有 */
  function more() { const g = $.rs.querySelector('.ck-rg'); if (!g) return; const f = () => g.classList.toggle('mo', g.scrollHeight - g.scrollTop - g.clientHeight > 6); g.onscroll = f; f(); }

  // ---- 對話框 ----
  function drawDlg() { const [n, a] = S.dl, F = (def.dlgs && def.dlgs[n]) || DLG[n], o = F && F(S, a); if (!o) return closeDlg(); const bd = $.dlg.querySelector('.bd'), t = bd ? bd.scrollTop : 0; $.dlg.className = 'ck-dlg on' + (o.side ? ' side' : ''); if (put($.dlg, '<div class="ck-bx" role="dialog" aria-label="' + esc(o.t) + '"><div class="hd"><h3>' + o.t + '</h3>' + btn('dlgx', '', '✕', { c: 'ck-x', l: '關閉' }) + '</div><div class="bd">' + o.b + '</div>' + (o.f ? '<div class="fo">' + o.f + '</div>' : '') + '</div>')) { const b2 = $.dlg.querySelector('.bd'); if (b2 && S._dk === n + a) b2.scrollTop = t; S._dk = n + a; } }
  function dlg(n, a) { S.dl = [n, a]; S._pick = null; if (K() && K().isOpen()) K().set({ focus: n === 'fire' ? 'fire' : null }); drawDlg(); }
  function closeDlg() { if (!S.dl) return false; if (S.dl[0] === 'fire' && K() && K().isOpen()) K().set({ focus: null }); S.dl = null; S._pick = null; $.dlg.className = 'ck-dlg'; put($.dlg, ''); return true; }

  // ---- 動作 ----
  function act(a, v, b) {
    if (def.act && def.act(a, v, b, S)) return refresh(); const p = String(v).split('~'), say = r => { if (r && !r.ok && r.reason) toast(r.reason); return r && r.ok; };
    if (a === 'close') return close(); if (a === 'core') { close(); XX.yaohe.open(); return; } if (a === 'fuse') { if (!XX.fuseUi) return; const q = p[0] ? { id: p[0], k: p[1], act: p[2] } : { part: T === 'alchemy' ? 'pill' : 'gear' }; close(); XX.fuseUi.open(Object.assign(q, { back: () => S.open() })); return; } if (a === 'skip') { if (flat) S._flatEnd && S._flatEnd(); else K().skip(); return; }
    if (a === 'dlg') return dlg(v); if (a === 'why') return dlg('why'); if (a === 'assist') return dlg('assist'); if (a === 'lv') return dlg('lv'); if (a === 'dlgx') { closeDlg(); return; }
    if (a === 'drawer') { const k = p[0]; if (k === 'r') { const same = S.dw === 'r' && S.pane === p[1]; setPane(p[1]); drawer(same ? '' : 'r'); } else drawer(S.dw === 'l' ? '' : 'l'); } else if (a === 'pane') setPane(v);
    else if (a === 'am') S.n = v === 'min' ? 1 : v === 'max' ? 99 : S.n + +v; else if (a === 'auto') { S.ch.auto = v; S.ch.use = {}; } else if (a === 'asset') { S.ch.assist = v; closeDlg(); }
    else if (a === 'slot') { const m = S.pv && S.pv.mats.find(x => x.id === v); if (m && !small() && S._st) { S._st.sel = v; S._st.k = Object.keys(m.mix || { 0: 1 }).sort(VR.byRank).pop(); S._st.cat = 'all'; S._st.star = ''; } return dlg('pick', v), refresh(); }
    else if (a === 'use') { S.ch.use[p[0]] = p[1]; if (S._pick) S._pick = null; }
    else if (a === 'mixn') { const E = S._pick, m = S.pv.mats.find(x => x.id === E.id); E.on = true; E.q[p[0]] = Math.max(0, (E.q[p[0]] | 0) + +p[1]); if (!E.q[p[0]]) delete E.q[p[0]]; const s = VR.sum(E.q); if (+p[1] > 0 && s > m.need) { const o = Object.keys(E.q).filter(k => k !== p[0]).sort((x, y) => E.q[y] - E.q[x])[0]; if (o) { E.q[o]--; if (!E.q[o]) delete E.q[o]; } } if (VR.sum(E.q) === m.need) S.ch.use[E.id] = Object.assign({}, E.q); }
    else if (a === 'stcat') S._st.cat = v; else if (a === 'ststar') S._st.star = v; else if (a === 'stby') { const i = BY.findIndex(q => q[0] === S._st.by); S._st.by = BY[(i + 1) % BY.length][0]; } else if (a === 'stit') { S._st.sel = p[0]; S._st.k = p[1]; } else if (a === 'stk') S._st.k = v;
    else if (a === 'comb') { const r = CR.combineStars(p[0], +p[1], +p[2]); if (say(r)) { toast('合成 ' + SR.label(r.id, String(r.to)) + ' ×' + r.n + '（−' + r.stones + ' 靈石）'); if (S._st && S._st.sel === p[0] && !(TL.mix(p[0])[p[1]] > 0)) S._st.k = String(r.to); } }
    else if (a === 'feed') { const r = CR.feedFire(T, p[0], +p[2], p[1]); if (say(r)) { if (K() && K().isOpen()) K().set({ fireLv: r.lv }); if (r.leveled) { toast('靈火升到 ' + r.lv + ' 級：' + r.fire.name); snd('heat'); } } }
    else if (a === 'furnup') { const r = CR.upgradeFurnace(T); if (say(r)) { toast('換上「' + r.furnace.name + '」'); snd('burst', 2); closeDlg(); if (K() && K().isOpen()) K().set({ furnaceLv: r.furnace.lv }); } }
    else if (a === 'raise') { const r = CR.raise(v); if (say(r)) { toast('「' + CR.rec(v).name + '」升到 ' + r.s + ' 星'); snd('burst', r.s); } }
    else if (a === 'refine') { const r = CR.refine(+v); if (r.ok) { closeDlg(); show([r], { mats: [], fast: true }); } else toast(r.reason); }
    else if (a === 'recyc') { const r = CR.recycle(+v); if (say(r)) toast(gotT(r.got)); } else if (a === 'recall') { const r = CR.recycleAll(T); if (r.ok) toast(gotT(r.got)); }
    else if (a === 'go') return go(S.n); else if (a === 'resx') return endRes(); else if (a === 'again') { const n = Math.min(S.res.list.length, S.pv.max); return go(n); } else if (a === 'fast') { S.fast = !S.fast; try { XX.save.set('craftui', Object.assign({}, XX.save.get('craftui', null), { fast: S.fast })); } catch (e) { /* 存不了就算了 */ } }
    refresh();
  }
  const gotT = g => (g && g.length ? '收回 ' + g.map(x => iname(x[0]) + '×' + x[1]).join('、') : '燒得太透，什麼也沒剩下');

  // ---- 開爐與演出 ----
  function go(n) {
    if (S.busy) return; const id = def.sel(S), v = S.pv, ch = def.choice ? def.choice(S) : S.ch; if (!v) return; if (S.res) endRes(true); const mats = v.mats.map(m => m.id), r = CR.make(id, JSON.parse(JSON.stringify(ch)), n); if (!r.ok) { toast(r.reason); refresh(); return; } drawer(''); closeDlg();
    show(r.results, { mats, fast: S.fast || r.results.length > 1, speed: clamp(v.rec.time / v.time, 1, 3), stopped: r.stopped });
  }
  const STEP = { lid: '開爐', in: '投料', shut: '封爐', heat: '文火', press: '武火', hammer: '鍛打', quench: '淬火', crack: '爐裂', burst: '' };
  async function show(L, o) {
    const me = ++seq; S.busy = true; S.res = null; el.classList.remove('res'); el.classList.add('play'); put($.rs, ''); $.sk.textContent = ''; const st = def.stage ? def.stage(S) : {};
    { const dpr = Math.min(2, window.devicePixelRatio || 1), px = L.length > 1 ? 60 : 96, ids = [...new Set(L.map(r => (!r.success ? (T === 'alchemy' ? 'ui_waste_pill' : 'ui_waste_gear') : r.gear ? '' : r.outId)).filter(Boolean))]; ids.forEach((id, i) => setTimeout(() => { try { I.canvas(id, px * dpr); } catch (e) { /* 沒有就等它自己補 */ } }, 60 + i * 60)); }      // 趁演出先把成品圖畫好，結果頁一出來就有圖
    const fin = () => { if (me !== seq || !S.on || S.res) return; S.busy = false; S.res = { list: L, stopped: o.stopped }; el.classList.remove('play'); el.classList.add('res'); render(); };
    S._fin = fin; if (!flat && K() && K().isOpen()) { try { await K().play(L, Object.assign({ mats: o.mats.slice(0, 8), fast: o.fast, speed: o.speed || 1 }, st.play)); } catch (e) { XX.logErr('craftKit.play', e); } fin(); }
    else { $.stage.classList.add('hot'); await new Promise(r => { S._flatEnd = r; setTimeout(r, o.fast ? 700 : 1800); }); $.stage.classList.remove('hot'); fin(); }
  }
  function endRes(quiet) { seq++; S.busy = false; S.res = null; S._fin = null; el.classList.remove('res', 'play'); put($.rs, ''); if (K() && K().isOpen()) K().idle(); if (!quiet) refresh(); }
  function onStage(n, v) { if (!S.on) return; snd(n, v); if (STEP[n] != null && el.classList.contains('play')) $.sk.textContent = STEP[n]; if (n === 'show' && S._fin) { const f = S._fin; setTimeout(() => { if (S._fin === f && el.classList.contains('play')) f(); }, 620); } if (n === 'lost') { flat = true; flatPic(); if (S._fin && S.busy) S._fin(); } }

  // ---- 3D 舞台；開不了就畫一口平面的爐 ----
  const box = () => { const a = $.stage.getBoundingClientRect(), m = $.mid.getBoundingClientRect(), r = S.res || el.classList.contains('play'); if (r) { const h = a.height, low = innerHeight <= 540; const b = $.rs.firstChild; if (low && S.res && b) return { x: 0, y: 4, w: Math.max(120, b.offsetLeft - 8), h: h - 8 }; return { x: 0, y: low ? 4 : h * .05, w: a.width, h: el.classList.contains('play') ? h * (low ? .92 : .82) : Math.max(h * .3, ($.rs.firstChild ? $.rs.firstChild.offsetTop : h * .5) - 12) }; } return { x: m.left - a.left, y: m.top - a.top, w: m.width, h: m.height - 4 }; };
  async function stage() {
    const s = CR.stats(T), o = def.stage ? def.stage(S) : {}; flat = false; if (!K()) { flat = true; flatPic(); return; } if (off) off(); off = K().on(onStage); let ok = false; const me = ++tick;
    try { ok = await K().open(def.kind, { host: $.stage, rect: box, furnaceLv: s.furnaceLv, fireLv: s.fire.lv, grade: o.grade || 1 }); } catch (e) { XX.logErr('craftKit.stage', e); } if (!S.on || me !== tick) return; if (!ok) { flat = true; flatPic(); }
    follow();
  }
  function flatPic() { if ($.stage.querySelector('.ck-flat')) return; const c = I.canvas('ui_dan', 512), d = D.createElement('canvas'); d.width = d.height = 512; d.className = 'ck-flat'; d.getContext('2d').drawImage(c, 0, 0); $.stage.appendChild(d); follow(); }
  /** 爐腹上的丹跟著爐走（鏡頭會微微晃） */
  function follow() {
    if (!S.on) return; requestAnimationFrame(follow2);
  }
  let fr = 0; function follow2() { if (!S.on || fr) return; const f = () => { fr = 0; if (!S.on) return; let b = null; if (!flat && K() && K().isOpen()) { const a = K().anchors(); b = a && (def.kind === 'pill' ? a.belly : a.anvil || a.belly); } else { const r = box(), q = Math.min(r.w, r.h) * .92, c = $.stage.querySelector('.ck-flat'); if (c) { c.style.cssText = 'left:' + (r.x + (r.w - q) / 2) + 'px;top:' + (r.y + r.h - q) + 'px;width:' + q + 'px;height:' + q + 'px'; } b = { x: r.x + r.w / 2, y: r.y + r.h - q * .42, r: q * .5 }; } if (b && isFinite(b.x)) $.belly.style.transform = 'translate(' + b.x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px)'; fr = requestAnimationFrame(f); }; f(); }

  /** 每個人物第一次開這座爐：翻開說明 */
  function first() { try { const u = Object.assign({}, XX.save.get('craftui', null)), g = Object.assign({}, u.g); if (g[T]) return; g[T] = 1; u.g = g; XX.save.set('craftui', u); dlg('guide'); } catch (e) { XX.logErr('craftKit.first', e); } }

  // ---- 開關 ----
  function open(arg) {
    if (S.on) { if (arg !== undefined && def.goto) def.goto(arg, S); refresh(); return true; } if (XX.state !== 'play' && XX.state !== 'paused') { if (!talking()) return false; }
    if (talking()) { let n = 0; const w = () => { if (S.on) return; if (talking()) { if (++n < 40) setTimeout(w, 30); } else open(arg); }; setTimeout(w, 30); return true; }
    if (live && live !== S) live.close(); ensure(); live = S; S.on = true; prevState = XX.state; if (XX.state === 'play') XX.setState('menu'); XX.paused = true; D.body.classList.add('xh-modal', 'ck-open'); try { S.fast = !!(XX.save.get('craftui', null) || {}).fast; if (D.pointerLockElement && D.exitPointerLock) D.exitPointerLock(); } catch (e) { /* 鎖不住就算了 */ }
    if (arg !== undefined && def.goto) def.goto(arg, S); else if (def.goto) def.goto(null, S); S.res = null; S.dl = null; S.busy = false; el.className = 'ck ' + def.kind + ' on'; S.dw = ''; $.dlg.className = 'ck-dlg'; put($.dlg, ''); put($.rs, ''); place(); render(); { const q = $.lb.querySelector('.on'); if (q) $.lb.scrollTop = Math.max(0, q.offsetTop - $.lb.clientHeight * .4); } stage(); first(); return true;
  }
  function close() {
    if (!S.on) return true; S.on = false; seq++; tick++; if (live === S) live = null; el.classList.remove('on', 'play', 'res'); S.res = null; S.dl = null; S.busy = false; S._fin = null; put($.rs, ''); $.dlg.className = 'ck-dlg'; put($.dlg, ''); if (off) { off(); off = null; } if (K() && K().isOpen()) K().close(); const c = $.stage.querySelector('.ck-flat'); if (c) c.remove();
    D.body.classList.remove('ck-open'); if (XX.state === 'menu') XX.setState(prevState === 'paused' ? 'paused' : 'play'); XX.paused = XX.state === 'paused'; if (!D.querySelector('.xh-panel.on,#xhBook.on,#xhSheet.on,#xxBag.on')) D.body.classList.remove('xh-modal'); return true;
  }
  /** 返回一層：對話框 → 結果 → 抽屜 → 關閉 */
  function back() { if (closeDlg()) return; if (S.busy) return act('skip', ''); if (S.res) return endRes(); if (S.dw) { drawer(''); return refresh(); } close(); }
  addEventListener('resize', () => { if (S.on) { place(); if (!small()) drawer(''); refresh(); } });
  addEventListener('keydown', e => {
    if (!S.on || S !== live || e.altKey || e.ctrlKey || e.metaKey) return; if (D.querySelector('#xxDan.on,#xhOver.on .xh-panel.on')) return; const c = e.code, me = REG[T] === S ? KEYS[T] : ''; let hit = true;
    if (c === 'Escape') { if (!e.repeat) back(); } else if (c === me) { if (!e.repeat) close(); } else if (!S.busy && !S.res && !S.dl && Object.values(KEYS).includes(c)) { if (!e.repeat) { close(); XX.craft.toggle(Object.keys(KEYS).find(k => KEYS[k] === c)); } } else if (S.busy) { if ((c === 'Enter' || c === 'Space') && !e.repeat) act('skip', ''); } else if (S.res) { if ((c === 'Enter' || c === 'NumpadEnter') && !e.repeat) endRes(); else hit = c !== 'Tab'; } else if (S.dl) hit = /^(Key|Digit)/.test(c);
    else if (def.key_ && !(/Enter/.test(c) && e.repeat) && def.key_(c, S)) refresh();      // 各畫面自己的鍵先走（精修的 Enter 是淬鍊，不是開爐）
    else if (c === 'ArrowUp' || c === 'ArrowDown') { const L = [...$.lb.querySelectorAll('.ck-rx')], i = L.findIndex(x => x.classList.contains('on')), n = L[clamp(i + (c === 'ArrowDown' ? 1 : -1), 0, L.length - 1)]; if (n) { n.click(); requestAnimationFrame(() => { const q = $.lb.querySelector('.ck-rx.on'); if (q) q.scrollIntoView({ block: 'nearest' }); }); } }
    else if (c === 'ArrowLeft' || c === 'ArrowRight') { if (S.pv) { S.n += c === 'ArrowRight' ? 1 : -1; refresh(); } } else if (c === 'Enter' || c === 'NumpadEnter') { if (D.activeElement && el.contains(D.activeElement) && D.activeElement.tagName === 'BUTTON' && D.activeElement.matches(':focus-visible')) hit = false; else if (!e.repeat && S.pv && S.pv.ok) go(S.n); } else hit = c !== 'Tab' && c !== 'Space';
    if (hit) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  for (const n of ['bagChanged', 'stonesChanged', 'craftState', 'craftLevelUp']) XX.on(n, refresh); XX.on('state', s => { if (S.on && s !== 'play' && s !== 'paused' && s !== 'menu') close(); });
  Object.assign(S, { open, close, isOpen: () => S.on, refresh, render: () => render(), dlg, closeDlg, act, go, show, endRes, back, drawer, setPane, get flat() { return flat; } }); return S;
}
DLG.lv = S => { const t = S.def.type, s = CR.stats(t), A = t === 'alchemy'; return { t: (A ? '煉丹' : '煉器') + '手藝', b: '<h4>' + esc(s.rank) + '　' + s.lv + ' 級</h4><div class="ck-mt"><i style="width:' + (s.need ? s.xp / s.need * 100 : 100) + '%"></i></div><p>' + (s.need ? '再 ' + (s.need - s.xp) + ' 點熟練升級。' : '已到頂。') + '</p><p>等級高過方子，每級成功率 +4%、品質 +1 分（至多十級）；越階則每級 −6%。</p><p class="ck-nt">成 ' + s.crafted + ' 爐，壞 ' + s.failed + ' 爐。煉一爐就長一點，成的、紋多的長得快。</p>' }; };

// =====================================================================================================
// 接上 XX.craft.open 與快捷鍵。煉丹、煉器各自登記；還沒登記的類別照舊走原來的面板
// =====================================================================================================
const KEYS = { alchemy: 'KeyL', forging: 'KeyU' }, was = CR._kit || (CR._kit = { open: CR.open, close: CR.close, toggle: CR.toggle, isOpen: CR.isOpen, refresh: CR.refresh });
const typeOf = t => (!t || t === 'alchemy' ? 'alchemy' : 'forging');
function register(t, S) { REG[t] = S; return S; }
Object.assign(CR, {
  /** open('alchemy' | 'forging' | 'enhance'…, 方子或裝備 id)；後面幾種是煉器裡的精修頁 */
  open(t, s) { const q = typeOf(t), R = REG[q]; if (!R) return was.open ? was.open(t, s) : false; return R.open(q === 'forging' ? [t, s] : s || null); },
  close() { for (const k in REG) REG[k].close(); if (was.close) was.close(); }, toggle(t) { const R = REG[typeOf(t)]; if (!R) return was.toggle ? was.toggle(t) : false; return R.on ? (R.close(), false) : R.open(t && typeOf(t) === 'forging' ? [t] : null); },
  isOpen: () => Object.values(REG).some(r => r.on) || !!(was.isOpen && was.isOpen()), refresh() { for (const k in REG) REG[k].refresh(); if (was.refresh) was.refresh(); }
});
if (!XX._ckKey) { XX._ckKey = 1; addEventListener('keydown', e => { if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) || XX.state !== 'play') return; for (const t in KEYS) if (e.code === KEYS[t]) { e.preventDefault(); if (XX.craft.isOpen()) XX.craft.toggle(t); else XX.hud.stove(() => XX.craft.toggle(t)); } }); }

XX.craftKit = { screen, register, keys: KEYS, reg: REG, live: () => live, pic, raw, stars, pct, esc, num, btn, put, flame, slots, amount, assist, chance, bar, store, itemCard, wasteHTML, wpic, resCard, mixT, useT, DLG, snd, GN, GC, IGN, LC, small };
