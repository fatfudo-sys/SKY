// src/xx/82-creator.js — 修仙人物創造 UI: XX.creator (spec docs/modules/charcreate.md §2, STEP 1)
// An ink-and-paper overlay over the live game scene: state 'menu', HUD hidden (body.xc-open), the heroine at the title
// vista framed by XX.cam.stage. STEP 1: the 命格 tab works (name / 道號 / 稱謂 / 出身 / 靈根 / 命格 / 志向 / 初始屬性),
// 仙籍卡 (2D card with a portrait grab), export / import, keyboard + touch layouts, 易容 shell. The 容貌 tab edits CR.look
// (漣月's outfit and hair) with live preview through HERO.setLook (51-hero-body.js); CR.dna is only carried along. Nothing here writes a save before 入世 / 定容; 返回 / 取消 restore everything.
const XX = window.XX; if (!XX) return;
const HE = XX.hero; if (!HE) return;
const D = document, P = S.player, T = HE.tables;
const SERIF = '"Noto Serif TC","Songti TC","Source Han Serif TC","PMingLiU",serif';
const KAI = '"Kaiti TC","STKaiti","DFKai-SB","BiauKai","KaiTi",' + SERIF;
const guard = (fn, l) => XX.safe(fn, 'creator.' + l);
const logE = (l, e) => { try { XX.logErr('creator.' + l, e); } catch (e2) { /* never */ } };
const clamp = XX.clamp;
function h(tag, cls, parent, text) { const e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
const TOUCH = D.body.classList.contains('touch');

// =====================================================================================================
// 1. CSS (80's ink HUD vocabulary: .xh-paper .xh-btn .pri .xh-seal .xh-seg, --ink/--paper/--gold/--cin/--jade)
// =====================================================================================================
const css = D.createElement('style');
css.textContent = `
body.xc-open :is(#xh,#xhCv,#xhQk,#vpad,#tgRet,#xpPrompt,#xhMid,#xhTitle){opacity:0!important;pointer-events:none!important}
body.xc-open #vpad *{pointer-events:none!important}
#xhPF .nm{font:900 17px/1.15 ${KAI};letter-spacing:.3em;color:#fff6e2;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.8)}
#xhM .sh-md{font:500 12px/1.55 ${SERIF};color:var(--ink2);letter-spacing:.04em;margin:-4px 0 8px}#xhM .sh-md b{color:var(--cin);font-weight:800}
#xhM .sh-nm{font:700 15px/1.4 ${KAI};letter-spacing:.18em;color:var(--ink);padding:0 0 6px;border-bottom:1px solid rgba(60,45,25,.25);margin-bottom:8px}
#xcDrag{position:fixed;inset:0;z-index:30;display:none;cursor:grab;touch-action:none;background:transparent}
#xcDrag.dn{cursor:grabbing}
#xcRoot{position:fixed;z-index:31;left:max(14px,env(safe-area-inset-left));top:14px;bottom:30px;width:400px;display:none;flex-direction:row;font-family:${SERIF};color:var(--ink);-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
body.xc-open #xcRoot,body.xc-open #xcDrag{display:flex}
#xcRoot *{box-sizing:border-box}
#xcRoot button{font-family:inherit;touch-action:manipulation}
#xcRail{flex:none;width:58px;display:flex;flex-direction:column;align-items:center;gap:8px;padding:66px 0 10px}
#xcRail button{width:46px;min-height:62px;padding:6px 0;display:flex;flex-direction:column;align-items:center;gap:4px;font:700 13px/1.1 ${SERIF};letter-spacing:.1em;color:rgba(246,239,224,.86);background:rgba(20,15,10,.55);border:1px solid rgba(236,211,145,.45);border-radius:3px;cursor:pointer;text-shadow:0 1px 2px #000}
#xcRail button .xh-seal{font-size:17px;background:rgba(80,60,40,.8)}
#xcRail button.on{color:#fff3da;background:rgba(38,26,16,.85);border-color:#ecd391}
#xcRail button.on .xh-seal{background:var(--cin)}
#xcRail button[hidden]{display:none}
#xcMain{flex:1;min-width:0;display:flex;flex-direction:column;padding:0}
#xcHead{flex:none;display:flex;align-items:center;gap:10px;padding:14px 16px 8px}
#xcHead .ttl{font:900 23px/1 ${KAI};letter-spacing:.32em;white-space:nowrap}
#xcHead .ttl .xh-seal{font-size:18px;margin-right:8px}
#xcHead .sb{margin-left:auto;font:600 12px/1.3 ${SERIF};letter-spacing:.12em;color:var(--ink3);text-align:right}
#xcHr{flex:none;height:2px;margin:0 14px 4px;background:linear-gradient(90deg,rgba(38,34,30,.75),rgba(38,34,30,.1))}
#xcBody{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 16px 10px;scrollbar-width:thin}
#xcBar{flex:none;display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px 10px;border-top:1px solid rgba(60,45,25,.22)}
#xcBar .xh-btn{min-height:34px;padding:4px 9px;font-size:13px;letter-spacing:.12em;text-indent:.12em;flex:1 1 auto}
#xcBar .xh-btn.pri{flex:2 1 auto;font-size:15px;letter-spacing:.4em;text-indent:.4em}
#xcFoot{flex:none;padding:0 14px 8px;font:500 10px/1.35 ${SERIF};color:var(--ink3);letter-spacing:.02em}
.xc-sec{margin:10px 0 4px;display:flex;align-items:baseline;gap:8px;font:800 15px/1.2 ${KAI};letter-spacing:.28em;color:var(--ink)}
.xc-sec::before{content:'';width:4px;height:15px;background:var(--cin);align-self:center;border-radius:1px}
.xc-sec small{margin-left:auto;font:600 11px/1.2 ${SERIF};letter-spacing:.08em;color:var(--ink3)}
.xc-note{font:500 12px/1.55 ${SERIF};color:var(--ink2);letter-spacing:.05em;margin:2px 0 6px}
.xc-row{display:flex;align-items:center;gap:6px;margin:4px 0}
.xc-row>label{flex:none;width:44px;font:700 13px/1 ${SERIF};letter-spacing:.2em;color:var(--ink2)}
.xc-in{flex:1;min-width:0;height:34px;padding:0 9px;font:700 17px/1 ${KAI};letter-spacing:.25em;color:var(--ink);background:rgba(255,255,255,.5);border:1px solid rgba(60,45,25,.45);border-bottom-width:2px;border-radius:2px;outline:0;-webkit-user-select:text;user-select:text}
.xc-in:focus{border-color:var(--cin);background:rgba(255,255,255,.75)}
.xc-in.sur{flex:none;width:72px}
.xc-fix{flex:none;width:44px;height:34px;display:flex;align-items:center;justify-content:center;font:900 19px/1 ${KAI};color:#fff3da;background:var(--ink);border-radius:2px}
.xc-mini{flex:none;min-height:34px!important;padding:0 10px!important;font-size:13px!important;letter-spacing:.1em!important;text-indent:.1em!important}
.xc-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:4px 0}
.xc-card{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:7px 9px;text-align:left;font:500 11px/1.4 ${SERIF};color:var(--ink2);background:rgba(255,255,255,.3);border:1px solid rgba(60,45,25,.35);border-radius:2px;cursor:pointer;min-height:44px}
.xc-card b{font:800 14px/1.25 ${KAI};letter-spacing:.12em;color:var(--ink)}
.xc-card em{font-style:normal;color:var(--jade);font-weight:700}
.xc-card.on{background:rgba(178,58,44,.12);border-color:var(--cin);box-shadow:inset 0 0 0 1px var(--cin)}
.xc-card.on b{color:var(--cin)}
.xc-chips{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0}
.xc-chip{min-height:32px;padding:0 10px;font:700 13px/1 ${SERIF};letter-spacing:.08em;color:var(--ink2);background:rgba(255,255,255,.3);border:1px solid rgba(60,45,25,.38);border-radius:2px;cursor:pointer}
.xc-chip.on{background:var(--cin);color:#fff3da;border-color:#7a2217}
.xc-root{display:flex;gap:10px;align-items:center}
.xc-root canvas{flex:none;width:132px;height:132px}
.xc-root .inf{flex:1;min-width:0;font:500 12px/1.55 ${SERIF};color:var(--ink2)}
.xc-root .inf b{display:block;font:900 18px/1.3 ${KAI};letter-spacing:.14em;color:var(--ink)}
.xc-sl{display:flex;align-items:center;gap:8px;margin:2px 0;font:700 13px/1 ${SERIF}}
.xc-sl span{flex:none;width:18px;text-align:center}
.xc-sl input{flex:1;accent-color:#b23a2c;height:26px}
.xc-sl i{flex:none;width:28px;text-align:right;font-style:normal;font-variant-numeric:tabular-nums;color:var(--ink2)}
.xc-fates{display:flex;flex-direction:column;gap:6px;margin:4px 0}
.xc-fate{display:flex;align-items:center;gap:8px;padding:6px 8px;background:rgba(255,255,255,.32);border:1px solid rgba(60,45,25,.3);border-left:5px solid var(--rc,#888);border-radius:2px}
.xc-fate .rr{flex:none;width:26px;height:26px;display:flex;align-items:center;justify-content:center;font:900 14px/1 ${KAI};color:#fff;background:var(--rc,#888);border-radius:2px}
.xc-fate .tx{flex:1;min-width:0}
.xc-fate .tx b{display:block;font:800 15px/1.3 ${KAI};letter-spacing:.14em;color:var(--ink)}
.xc-fate .tx span{font:500 11px/1.4 ${SERIF};color:var(--ink2)}
.xc-fate .lk{flex:none;min-width:44px;min-height:34px;font:700 12px/1 ${SERIF};letter-spacing:.1em;color:var(--ink2);background:none;border:1px solid rgba(60,45,25,.4);border-radius:2px;cursor:pointer}
.xc-fate .lk.on{color:#fff3da;background:var(--ink);border-color:var(--ink)}
.xc-attr{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;margin:4px 0}
.xc-at{display:flex;align-items:center;gap:4px;font:700 13px/1 ${SERIF}}
.xc-at span{flex:1;letter-spacing:.14em}
.xc-at i{font-style:normal;min-width:30px;text-align:right;font-variant-numeric:tabular-nums}
.xc-at i em{font-style:normal;color:var(--cin)}
.xc-at button{width:30px;height:30px;font:700 16px/1 ${SERIF};color:var(--ink);background:rgba(255,255,255,.35);border:1px solid rgba(60,45,25,.4);border-radius:2px;cursor:pointer}
.xc-at button[disabled]{opacity:.35;cursor:default}
.xc-sum{margin:6px 0 2px;padding:7px 10px;font:500 12px/1.6 ${SERIF};color:var(--ink2);background:rgba(63,141,120,.08);border:1px dashed rgba(63,141,120,.55);border-radius:2px}
.xc-sum b{color:var(--jade)}
.xc-stub{margin:14px 0;padding:14px;font:500 13px/1.8 ${SERIF};color:var(--ink2);background:rgba(255,255,255,.25);border:1px dashed rgba(60,45,25,.4);border-radius:2px}
#xcRoot .xc-sl input[type=range]{-webkit-appearance:none;appearance:none;background:transparent;border:0;border-radius:0;height:26px;cursor:pointer;margin:0}
#xcRoot .xc-sl input[type=range]::-webkit-slider-runnable-track{height:2px;background:linear-gradient(90deg,rgba(38,34,30,.8),rgba(38,34,30,.3));border-radius:1px}
#xcRoot .xc-sl input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:13px;height:13px;margin-top:-5.5px;border-radius:50%;background:var(--cin);border:2px solid #f6eedc;box-shadow:0 0 0 1px rgba(60,45,25,.65)}
#xcRoot .xc-sl input[type=range]::-moz-range-track{height:2px;background:rgba(38,34,30,.6)}
#xcRoot .xc-sl input[type=range]::-moz-range-thumb{width:11px;height:11px;border-radius:50%;background:var(--cin);border:2px solid #f6eedc}
#xcRoot .xc-sl input[type=range]:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 2px var(--gold)}
.xc-sl.w{min-height:26px}
.xc-sl.w span{width:44px;text-align:left;letter-spacing:.1em;color:var(--ink2)}
.xc-sl.w i{width:34px}
.xc-col{display:flex;align-items:center;gap:6px;margin:3px 0;font:700 13px/1 ${SERIF}}
.xc-col>span{flex:none;width:44px;letter-spacing:.1em;color:var(--ink2)}
.xc-col .sw{flex:1;display:flex;flex-wrap:nowrap;gap:4px;min-width:0}
.xc-col .sw button{flex:none;width:22px;height:22px;padding:0;border:1px solid rgba(60,45,25,.5);border-radius:50%;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(255,255,255,.4)}
.xc-col .sw button.on{outline:2px solid var(--cin);outline-offset:1px}
.xc-col input[type=color]{flex:none;width:34px;height:28px;padding:0 2px;background:rgba(255,255,255,.4);border:1px solid rgba(60,45,25,.45);border-radius:2px;cursor:pointer}
#xcRoot.busy .xc-pic.on::after{content:'更衣中';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 13px/1 ${SERIF};letter-spacing:.1em;color:#fff3da;background:rgba(122,34,23,.78)}
.xc-col .sw{flex-wrap:wrap}.xc-col input[type=color].on{outline:2px solid var(--cin);outline-offset:1px}
.xc-pics{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:4px 0}.xc-pics.eye{grid-template-columns:repeat(5,1fr)}
.xc-pic{position:relative;overflow:hidden;min-width:0;padding:5px 2px 6px;display:flex;flex-direction:column;align-items:center;gap:2px;font:700 12px/1.2 ${SERIF};color:var(--ink2);background:rgba(255,255,255,.3);border:1px solid rgba(60,45,25,.35);border-radius:2px;cursor:pointer;white-space:nowrap}
.xc-pic svg{width:42px;height:40px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.xc-pics.eye svg{width:40px;height:30px}.xc-pic circle{fill:currentColor;stroke:none;opacity:.8}
.xc-pic.on{color:var(--cin);background:rgba(178,58,44,.12);border-color:var(--cin);box-shadow:inset 0 0 0 1px var(--cin)}
.xc-sl.f span{width:44px;text-align:left;letter-spacing:.1em;color:var(--ink2)}.xc-sl.f em{flex:none;width:28px;font:600 12px/1 ${SERIF};color:var(--ink3);text-align:center}
.xc-chips.part .xc-chip{flex:1}
#xcDots{position:fixed;inset:0;z-index:30;pointer-events:none;overflow:hidden;transition:opacity .2s}#xcDots.peek{opacity:0}
#xcDots i{position:absolute;left:0;top:0;width:0;height:0}#xcDots i::before{content:'';position:absolute;left:-5px;top:-5px;width:7px;height:7px;border-radius:50%;background:rgba(255,250,238,.92);border:1.5px solid rgba(178,58,44,.9);box-shadow:0 0 0 1px rgba(255,255,255,.7),0 1px 4px rgba(0,0,0,.45)}
#xcDots i.sel::before{background:var(--gold)}#xcDots i.on::before{left:-9px;top:-9px;width:14px;height:14px;background:rgba(255,250,238,.35)}
#xcCtl{position:fixed;z-index:31;right:max(16px,env(safe-area-inset-right));top:14px;display:none;flex-direction:column;align-items:flex-end;gap:8px}
body.xc-open #xcCtl{display:flex}
#xcCtl .xh-seg{background:rgba(243,235,217,.86)}
#xcCtl .lb{font:700 12px/1 ${SERIF};letter-spacing:.3em;color:#fff6e2;text-shadow:0 1px 3px #000}
#xcCtl .gp{display:flex;align-items:center;gap:8px}
#xcHelp{position:fixed;z-index:31;right:max(16px,env(safe-area-inset-right));bottom:34px;display:none;font:500 12px/1.6 ${SERIF};color:rgba(255,248,230,.85);text-shadow:0 1px 3px #000;text-align:right;pointer-events:none}
body.xc-open #xcHelp{display:block}
#xcDlg{position:fixed;inset:0;z-index:39;display:none;align-items:center;justify-content:center;background:rgba(10,7,5,.6)}
#xcDlg.on{display:flex}
#xcDlg .bx{position:relative;max-width:96vw;max-height:94vh;display:flex;flex-direction:column;gap:10px;padding:18px 20px 16px;font-family:${SERIF};color:var(--ink)}
#xcDlg .bx h3{margin:0;font:900 20px/1.2 ${KAI};letter-spacing:.3em}
#xcDlg .bx p{margin:0;font:500 14px/1.7 ${SERIF};letter-spacing:.06em}
#xcDlg canvas{display:block;max-width:min(92vw,1080px);max-height:72vh;width:auto;height:auto;border:1px solid rgba(60,45,25,.5);box-shadow:0 6px 24px rgba(0,0,0,.35)}
#xcDlg textarea{width:min(560px,86vw);height:180px;font:12px/1.4 ui-monospace,monospace;-webkit-user-select:text;user-select:text}
#xcDlg .bt{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
#xcDlg .cr{font:500 10px/1.4 ${SERIF};color:var(--ink3);text-align:center}
#xcDlg canvas.zoom{max-width:none;max-height:none;width:min(1080px,240vw)}
#xcDlg .cvw{max-width:96vw;max-height:72vh;overflow:auto;-webkit-overflow-scrolling:touch}
@media (max-width:600px){
  #xcRoot{left:0;right:0;top:auto;bottom:0;width:auto;height:46vh;height:46dvh;flex-direction:column;padding-bottom:env(safe-area-inset-bottom);overflow:hidden}
  #xcMain{min-height:0}
  #xcHead .sb{display:none}
  #xcCtl .xh-seg button{min-height:40px;min-width:36px}
  .xc-chip{min-width:44px}
  #xcDlg canvas{max-height:none;width:90vw;max-width:none}#xcDlg canvas.zoom{width:180vw}
  #xcDlg .bx{padding:12px 10px 10px}
  #xcRail{flex-direction:row;width:auto;padding:6px 8px 0;gap:6px;justify-content:center}
  #xcRail button{flex:1;min-height:40px;flex-direction:row;justify-content:center;gap:4px;font-size:12px}
  #xcHead{padding:6px 12px 2px}#xcHead .ttl{font-size:17px}#xcHead .sb{font-size:11px}
  #xcBar{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;padding:6px 8px 6px}
  #xcBar .xh-btn{min-height:40px;padding:2px 4px;font-size:12px;letter-spacing:.04em;text-indent:.04em}
  #xcBar .xh-btn.pri{grid-column:span 4;font-size:14px}#xcBar .xh-btn[data-a=back]{grid-column:span 2}
  #xcFoot{padding:0 10px 4px;font-size:9px}
  #xcRoot.lk #xcHead,#xcRoot.lk #xcHr,#xcRoot.lk #xcBar [data-a=imp],#xcRoot.lk #xcBar [data-a=exp]{display:none}#xcRoot.lk #xcBar .xh-btn.pri{grid-column:span 1;letter-spacing:0;text-indent:0;padding:2px 0;white-space:nowrap}#xcRoot.lk #xcBar .xh-btn[data-a=back]{grid-column:span 1}
  #xcCtl .lb{display:none}#xcCtl .xh-seg button{padding:0 4px;font-size:12px}
  #xcCtl{top:10px;right:10px}#xcHelp{display:none!important}
  .xc-chip,.xc-at button{min-height:40px}.xc-at button{width:40px;height:40px}
  .xc-col .sw button{width:34px;height:34px}.xc-pics{grid-template-columns:repeat(4,1fr)}.xc-col input[type=color]{width:44px;height:40px}#xcRoot .xc-sl input[type=range]{height:40px}#xcRoot .xc-sl input[type=range]::-webkit-slider-thumb{width:22px;height:22px;margin-top:-10px}
}
@media (min-width:601px) and (max-height:500px){
  #xcRoot{width:46vw;top:6px;bottom:24px;left:6px}
  #xcRail{width:48px;padding-top:44px}#xcRail button{width:42px;min-height:44px;font-size:11px}
  #xcHead{padding:6px 10px 4px}#xcHead .ttl{font-size:17px}
  #xcBar .xh-btn{min-height:40px}
  #xcRoot.lk #xcHead,#xcRoot.lk #xcHr,#xcRoot.lk #xcBar [data-a=imp],#xcRoot.lk #xcBar [data-a=exp]{display:none}#xcRoot.lk #xcRail{padding-top:8px}#xcCtl .lb{display:none}
  #xcCtl{top:6px}#xcHelp{display:none!important}
  #xcBody{overflow-x:hidden;padding:4px 10px 8px}.xc-sl input{min-width:0}.xc-sl.w span,.xc-sl.f span,.xc-col>span{width:38px}.xc-sl.f em{width:22px}
  .xc-pics{gap:4px}.xc-pics.eye{grid-template-columns:repeat(3,1fr)}.xc-col{flex-wrap:wrap}.xc-col .sw{gap:6px}.xc-col .sw button{width:28px;height:28px}#xcRoot .xc-sl input[type=range]{height:34px}#xcRoot .xc-sl input[type=range]::-webkit-slider-thumb{width:20px;height:20px;margin-top:-9px}
  #xcBar{display:flex;flex-wrap:wrap;gap:4px;padding:4px 8px}#xcBar .xh-btn{flex:1 1 21%;min-width:0;min-height:34px;padding:2px 3px;font-size:12px;letter-spacing:.02em;text-indent:0;white-space:nowrap}#xcBar .xh-btn.pri{flex:2.2 1 26%}#xcFoot{padding:0 8px 3px;font-size:9px}
}`;
D.head.appendChild(css);

// =====================================================================================================
// 2. DOM
// =====================================================================================================
function shield(el) {
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart', 'touchmove'])
    el.addEventListener(t, e => { e.stopPropagation(); if (t === 'contextmenu') e.preventDefault(); }, { passive: t === 'wheel' || t === 'touchstart' || t === 'touchmove' });
}
const drag = h('div', null, D.body); drag.id = 'xcDrag';
const dots = h('div', null, D.body); dots.id = 'xcDots'; dots.style.display = 'none';
const root = h('div', 'xh-paper', D.body); root.id = 'xcRoot'; shield(root);
const rail = h('div', null, root); rail.id = 'xcRail';
const main = h('div', null, root); main.id = 'xcMain';
const head = h('div', null, main); head.id = 'xcHead';
const ttl = h('div', 'ttl', head); const ttlSeal = h('span', 'xh-seal', ttl, '創'); const ttlTx = h('span', null, ttl, '仙籍');
const sub = h('div', 'sb', head);
h('div', null, main).id = 'xcHr';
const body = h('div', null, main); body.id = 'xcBody';
const bar = h('div', null, main); bar.id = 'xcBar';
const foot = h('div', null, main); foot.id = 'xcFoot';
const ctl = h('div', null, D.body); ctl.id = 'xcCtl'; shield(ctl);
const help = h('div', null, D.body); help.id = 'xcHelp';
const dlg = h('div', null, D.body); dlg.id = 'xcDlg'; shield(dlg);
const TABS = [['outfit', '衣裳', '衣'], ['hair', '髮型', '髮'], ['face', '容顏', '容'], ['body', '身形', '身'], ['fate', '命格', '命']];
const TAB_FRAME = { outfit: 'full', hair: 'half', face: 'face', body: 'full', fate: 'half' };
const tabBtn = {};
for (const [id, n, s] of TABS) {
  const b = h('button', null, rail); b.type = 'button'; h('span', 'xh-seal', b, s); h('span', null, b, n); tabBtn[id] = b;
  b.addEventListener('click', guard(e => { e.stopPropagation(); b.blur(); setTab(id); }, 'tab'));
}
const BAR = {};
function mkBar(list) {
  bar.textContent = '';
  for (const [id, n, pri] of list) { const b = h('button', 'xh-btn' + (pri ? ' pri' : ''), bar, n); b.type = 'button'; b.dataset.a = id; BAR[id] = b; }
}
bar.addEventListener('click', guard(e => { const b = e.target.closest && e.target.closest('[data-a]'); if (!b) return; b.blur(); act(b.dataset.a); }, 'bar'));
// framing / light controls (top right)
const FRAMES = [['full', '全身'], ['half', '半身'], ['face', '面容']];
const LIGHTS = [['morning', '晨'], ['day', '午'], ['dusk', '暮'], ['night', '夜']];
function seg(parent, label, items, get, set) {
  const g = h('div', 'gp', parent); h('span', 'lb', g, label); const el = h('div', 'xh-seg', g), bs = [];
  for (const [v, n] of items) { const b = h('button', null, el, n); b.type = 'button'; b.addEventListener('click', guard(e => { e.stopPropagation(); b.blur(); set(v); sync(); }, 'seg')); bs.push([b, v]); }
  const sync = () => { const c = get(); for (const [b, v] of bs) b.classList.toggle('on', v === c); }; return sync;
}

// =====================================================================================================
// 3. state
// =====================================================================================================
const CR = {
  open: false, mode: 'new', skip: false, onDone: null, onBack: null, tab: 'fate', frame: 'half', yawOff: 0, pitchOff: 0, zoom: 1,
  dna: null, look: null, rpg: null, locked: [false, false, false], prev: null, lightSet: false, syncs: [], pend: null, rootPick: null, sub: 'eye', dot: null, past: []
};
// Save gate: in 'menu' the game keeps ticking (60's 15 s autosave, town / route state). While the creator is open for a
// NEW game nothing may reach the save (返回 / reload must leave it byte-identical, §8 STEP 1): writes are dropped.
{
  const _set = XX.save.set;
  XX.save.set = function (k, v) { if (CR.open && CR.mode === 'new') { CR.held = (CR.held | 0) + 1; return; } return _set.apply(this, arguments); };
}
const lookOk = () => HERO.ready;
function freshRpg(skip) {
  const r = { sur: skip ? XX.pick(T.SURNAMES) : '沈', given: XX.pick(T.GIVEN_F || T.GIVEN), addr: 'f', origin: 'genglu', rootMode: 'fate', fates: [null, null, null], rolls: 0, aspire: 'qinglian', blade: 'ling', alloc0: {} };
  const rr = HE.rollRoot(); r.roots = rr.roots; r.mut = rr.mut;
  r.fates = HE.rollFates(r.fates, [false, false, false]);
  return r;
}
const curHero = () => HE.get();
const atmo = () => { try { return XX.atmo && XX.atmo.get ? XX.atmo.get() : null; } catch (e) { return null; } };

// =====================================================================================================
// 4. open / close
// =====================================================================================================
function canMirror() {
  try {
    if (!(XX.state === 'play' || XX.state === 'paused')) return false;
    const PL = XX.player; if (PL.dead) return false;
    const RL = XX.route && XX.route.life; if (RL && RL.duel && RL.duel()) return false;
    if (XX.combat && XX.combat.isCasting && XX.combat.isCasting()) return false;
    if (P.air || P.swim || P.fly) return false;
    const L = XX.enemies || []; for (const e of L) if (e && e.alive && e.aggro && XX.dist2(e.x, e.z, P.x, P.z) < 625) return false;
    return true;
  } catch (e) { logE('canMirror', e); return false; }
}
function open(o, onDone, onBack) {
  o = o || {};
  if (CR.open) return false;
  const mode = o.mode === 'mirror' ? 'mirror' : 'new';
  if (mode === 'mirror' && HE.future && HE.future()) { try { XX.ui.toast('此角色由較新版本建立，此版本無法易容'); } catch (e) { /* hud */ } return false; }
  if (mode === 'mirror' && !canMirror()) { try { XX.ui.toast('此刻不宜易容'); } catch (e) { /* hud */ } return false; }
  try {
    const hh = curHero(), a = atmo();
    CR.mode = mode; CR.skip = !!o.skip; CR.onDone = typeof onDone === 'function' ? onDone : null; CR.onBack = typeof onBack === 'function' ? onBack : null;
    CR.prev = { state: XX.state, preset: a && a.preset, tod: (() => { try { return S.tod; } catch (e) { return null; } })(), day: XX.day ? XX.day.snap() : null, dna: hh && hh.dna ? Object.assign({}, hh.dna) : null, look: hh && hh.look ? JSON.parse(JSON.stringify(hh.look)) : null };
    CR.lightSet = false; CR.yawOff = 0; CR.pitchOff = 0; CR.zoom = 1; CR.locked = [false, false, false];
    CR.dna = Object.assign({}, (mode === 'mirror' && hh && hh.dna) || HE.GAME_DNA);        // the former model's data: carried along untouched
    CR.look = normLook(mode === 'mirror' ? CR.prev.look : null); CR.past = []; CR.sub = 'eye'; CR.dot = null;      // a new character starts as she is: silver hair
    if (mode === 'new' && CR.prev.look) live();
    if (mode === 'new') { CR.rpg = freshRpg(CR.skip); }
    else CR.rpg = hh && hh.rpg ? JSON.parse(JSON.stringify(hh.rpg)) : null;
    CR.open = true;
    if (mode === 'new') {
      const sp = XX.world && XX.world.spawn;
      if (sp && Math.hypot(P.x - sp.x, P.z - sp.z) > 3 && XX.teleport) XX.teleport(sp.x, sp.z, sp.yaw || 0);
    }
    if (mode === 'mirror') { CR.prev.yaw = P.yaw; const y = openYaw(); if (y != null) P.yaw = y; }
    XX.setState('menu');
    D.body.classList.add('xc-open');
    buildChrome();
    setTab(lookOk() ? (mode === 'mirror' ? 'outfit' : 'fate') : 'fate', true);
    CR.cardShot = false;
    stageCam(true); stageGrass(true);
    if (XX.day) setLight('morning');      // [XX day] the clock may stand at midnight: the stage opens in morning light
    XX.emit('creatorOpen', mode);
    return true;
  } catch (e) { logE('open', e); CR.open = false; D.body.classList.remove('xc-open'); return false; }
}
// 易容 can be opened anywhere: turn her towards the side where the stage camera has the most room (walls, houses)
function openYaw() {
  try {
    const L = (XX.colliders || []).filter(c => c && !c.off && !c.noCam && Math.hypot(c.x - P.x, c.z - P.z) < 9 + (c.hw == null ? c.r || 0 : Math.hypot(c.hw, c.hd)) && (c.hw == null ? (c.r || 0) > .5 : true)), y = P.y + 1.3;
    const hit = (x, z) => hAt(x, z) > y || XX.groundY(x, z, y + 1.2) > y || L.some(c => { const top = c.top != null ? c.top : c.h != null ? hAt(c.x, c.z) + c.h : 1e9; if (y > top || (c.bot != null && y < c.bot)) return false; const dx = x - c.x, dz = z - c.z; if (c.hw == null) return Math.hypot(dx, dz) < c.r + .2; const w = c.yaw || 0, cs = Math.cos(w), sn = Math.sin(w); return Math.abs(cs * dx - sn * dz) < c.hw + .2 && Math.abs(sn * dx + cs * dz) < c.hd + .2; });
    let best = null, m = -1; for (let i = 0; i < 24; i++) {
      const a = P.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, d = a + .32; let f = 0;       // d: from her towards the camera
      for (const s of [-1.4, 0, 1.4]) { let r = .8; while (r < 5 && !hit(P.x + Math.sin(d) * r + Math.cos(d) * s * r / 5, P.z + Math.cos(d) * r - Math.sin(d) * s * r / 5)) r += .4; f += s ? r * .5 : r; }
      if (f > m + .3) { m = f; best = a; }
    }
    return best;
  } catch (e) { logE('openYaw', e); return null; }
}
function restoreLight() {     // 天光 is a preview only: the value at open comes back on every close (§2.2), 入世 / 定容 included
  if (CR.lightSet && CR.prev) {
    try { if (!XX.day && CR.prev.preset && XX.atmo && XX.atmo.preset) XX.atmo.preset(CR.prev.preset); if (CR.prev.tod != null) { if (XX.day) { XX.atmo.timeMode(CR.prev.day.held ? CR.prev.preset : 'flow'); XX.day.restore(CR.prev.day); } else if (XX.atmo && XX.atmo.set) XX.atmo.set({ tod: CR.prev.tod }); else S.tod = CR.prev.tod; } } catch (e) { logE('light', e); }
    CR.lightSet = false;
  }
}
function restore() {
  try { if (XX.cam && XX.cam.stage) XX.cam.stage(null); if (XX.cam && XX.cam.snap) XX.cam.snap(); } catch (e) { logE('cam', e); }
  restoreLight();
  // look: STEP 2 re-applies the committed DNA here (live preview is not a commit)
  try { HE.apply(CR.prev && CR.prev.look); } catch (e) { logE('restoreLook', e); }
}
function close(how) {      // how: 'back' | 'done' | 'cancel'
  if (!CR.open) return;
  CR.open = false; dlgClose(); CR.cardShot = false;
  unstage(); if (CR.mode === 'mirror' && CR.prev && CR.prev.yaw != null) P.yaw = CR.prev.yaw;
  D.body.classList.remove('xc-open');
  if (how !== 'done') restore(); else { try { XX.cam.stage(null); XX.cam.snap(); } catch (e) { /* cam */ } restoreLight(); }
  if (D.activeElement && D.activeElement.blur && root.contains(D.activeElement)) D.activeElement.blur();
  XX.emit('creatorClose', how);
}
function back() {
  const m = CR.mode, cb = CR.onBack; close('back');
  if (m === 'mirror') { XX.setState('play'); return; }
  XX.setState('title');
  if (cb) setTimeout(guard(cb, 'onBack'), 0);
}
function heroOut() {
  const r = JSON.parse(JSON.stringify(CR.rpg || {}));
  r.fates = (r.fates || []).filter(Boolean);
  return { v: 1, made: 'creator', dna: Object.assign({}, CR.dna), look: HE.fixLook(CR.look), rpg: r };
}
function enter() {      // 入世
  const h0 = heroOut(), cb = CR.onDone;
  close('done');
  if (cb) cb(h0); else XX.setState('play');
}
function mirrorCommit() {
  const hh = curHero(), look = HE.fixLook(CR.look);
  const changed = JSON.stringify(normLook(look)) !== JSON.stringify(normLook(hh && hh.look));
  let rpgCh = false;
  if (hh && hh.made === 'creator' && hh.rpg && CR.rpg && (CR.rpg.dao || '') !== (hh.rpg.dao || '')) rpgCh = true;
  close('done');
  if (changed || rpgCh) {
    const out = hh ? Object.assign({}, hh, { look, rpg: hh.made === 'creator' ? Object.assign({}, hh.rpg, { dao: CR.rpg ? CR.rpg.dao : hh.rpg.dao }) : null }) : { v: 1, made: 'legacy', dna: null, look, rpg: null, granted: 0 };
    HE.commit(out); try { XX.ui.toast('易容已定'); } catch (e) { /* hud */ }
  }
  XX.setState('play');
}

// =====================================================================================================
// 5. stage camera
// =====================================================================================================
function stageCam(snap) {
  if (!CR.open || !XX.cam || !XX.cam.stage) return;
  const hgt = HERO.height, f = CR.frame, t = performance.now();
  const W = innerWidth, Hh = innerHeight, port = W <= 600, land = !port && Hh <= 500;
    // framings (eyes at about 0.9 x height): see 2.2 'as built'
  let F = f === 'full' ? { d: 4.3, fov: 34, k: .5, p: -.05 } : f === 'face' ? (CR.tab === 'face' ? { d: .92, fov: 24, k: .903, p: -.02 } : { d: 1.25, fov: 24, k: .92, p: -.02 }) : { d: 2.5, fov: 30, k: .74, p: -.06 };
  let yaw = P.yaw + Math.PI + .32 + CR.yawOff, sx = 0, sy = 0, dist;
  if (CR.cardShot) { F = CARD_F; yaw = P.yaw + Math.PI + .32; }             // 仙籍卡: one fixed 半身 framing, whatever the tab (review F3)
  dist = F.d * (CR.cardShot ? 1 : CR.zoom);
  if (CR.cardShot && W < Hh) dist = Math.max(dist, 1.8 * Hh / W);     // tall screens: back off until ≈ 0.95 m fits across
  if (CR.cardShot) { /* centred */ }
  else if (port) { sy = .46; if (f === 'full') { F = Object.assign({}, F, { fov: 44, d: 5.2, p: -.28 }); dist = F.d * CR.zoom; sy = .44; } else dist *= 1.9; }   // F3: no 8 m pull-back; p −.30 keeps the eye ≈ 1.3 m up (sy pushes the look point below the ground)
  else if (land) sx = .46; else sx = Math.min(.5, (root.getBoundingClientRect().right + 8) / W);
  XX.cam.stage({ focus: [P.x, P.y + hgt * F.k, P.z], yaw, pitch: F.p + (CR.cardShot ? 0 : CR.pitchOff), dist, fov: F.fov, sx, sy, snap: !!snap });
}
const CARD_F = { d: 2.3, fov: 30, k: .70, p: -.06 };
// ---- stage dressing while the creator is open (review F3 / F4 / F5 / F8 / F10). Everything is restored on close. ----
// (a) grass and flowers within the stage are cut short through the engine's own cut map (cutData / cutTex, the same map the
//     sword-slash uses): inner disc held short, a soft ring around it; the saved cells come back exactly on close.
const GRS = { on: false, saved: null, x0: 0, z0: 0, w: 0, h: 0, t: 0, cx: 0, cz: 0 }, GR_IN = 3.6, GR_OUT = 5.8;
const grassOk = () => { try { return typeof cutData !== 'undefined' && !!cutData && typeof cutTex !== 'undefined' && !!cutTex && typeof time === 'number' && typeof HALF === 'number' && cutData.length === 1024 * 1024; } catch (e) { return false; } };
function grassUp() {
  const g = gl; g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, cutTex); g.pixelStorei(g.UNPACK_ROW_LENGTH, 1024);
  g.texSubImage2D(g.TEXTURE_2D, 0, GRS.x0, GRS.z0, GRS.w, GRS.h, g.RED, g.FLOAT, cutData, GRS.z0 * 1024 + GRS.x0);
  g.pixelStorei(g.UNPACK_ROW_LENGTH, 0); g.bindTexture(g.TEXTURE_2D, null); g.activeTexture(g.TEXTURE0);
}
function stageGrass(on) {
  try {
    if (!grassOk()) return;
    if (!on) { if (!GRS.on) return; GRS.on = false; for (let j = 0; j < GRS.h; j++) cutData.set(GRS.saved.subarray(j * GRS.w, (j + 1) * GRS.w), (GRS.z0 + j) * 1024 + GRS.x0); grassUp(); GRS.saved = null; return; }
    if (!GRS.on) {
      GRS.cx = P.x; GRS.cz = P.z;
      GRS.x0 = clamp(Math.floor(P.x + HALF - GR_OUT), 0, 1023); GRS.z0 = clamp(Math.floor(P.z + HALF - GR_OUT), 0, 1023);
      GRS.w = clamp(Math.ceil(P.x + HALF + GR_OUT), 0, 1023) - GRS.x0 + 1; GRS.h = clamp(Math.ceil(P.z + HALF + GR_OUT), 0, 1023) - GRS.z0 + 1;
      GRS.saved = new Float32Array(GRS.w * GRS.h);
      for (let j = 0; j < GRS.h; j++) GRS.saved.set(cutData.subarray((GRS.z0 + j) * 1024 + GRS.x0, (GRS.z0 + j) * 1024 + GRS.x0 + GRS.w), j * GRS.w);
      GRS.on = true;
    }
    const t0 = time;
    for (let j = 0; j < GRS.h; j++) for (let i = 0; i < GRS.w; i++) {
      const wx = GRS.x0 + i - HALF + .5, wz = GRS.z0 + j - HALF + .5, d = Math.hypot(wx - GRS.cx, wz - GRS.cz), o = GRS.saved[j * GRS.w + i];
      const sm = d >= GR_OUT ? -1 : d <= GR_IN ? 0 : (d - GR_IN) / (GR_OUT - GR_IN);
      cutData[(GRS.z0 + j) * 1024 + GRS.x0 + i] = sm < 0 ? o : Math.max(o, sm === 0 ? t0 + 1e5 : t0 - 22 * sm * sm);
    }
    grassUp(); GRS.t = performance.now();
  } catch (e) { logE('grass', e); }
}
// (b) key light from the camera side for the heroine only (HERO.light): the title vista's sun is behind her at every 天光,
//     so she would be a grey silhouette. The scene keeps its sun; at night the key light is dimmer.
const LIT = { dir: [0, 1, 0], sun: [1, 1, 1], shade: [1, 1, 1] };
function stageLight() {
  const st = XX.cam && XX.cam.stageState; if (!st || !st.c) { HERO.light = null; return; }
  const a = st.c.yaw + .55, x = -Math.sin(a), z = -Math.cos(a), y = .8, l = Math.hypot(x, y, z), k = 1 - .25 * (L.night || 0);
  LIT.dir[0] = x / l; LIT.dir[1] = y / l; LIT.dir[2] = z / l; LIT.sun = [.93 * k, .91 * k, .91 * k]; LIT.shade = [.76 * k, .75 * k, .80 * k]; HERO.light = LIT;
}
function unstage() { dots.style.display = 'none'; DOT.on = null; DOT.key = ''; root.classList.remove('busy'); HERO.light = null; stageGrass(false); }
XX.reg('lateTick', function creatorCam() {
  if (!CR.open) return;
  stageCam(false); stageLight(); dotTick();
  if (GRS.on && performance.now() - GRS.t > 500) stageGrass(true);
}, 'creatorCam');
// drag / wheel / pinch on the stage (the engine never sees them: S.cam stays as it was)
{
  const pts = new Map(); let last = null, pd = 0, tap = 0;
  drag.addEventListener('pointerdown', guard(e => {
    e.stopPropagation(); e.preventDefault(); pts.set(e.pointerId, [e.clientX, e.clientY]);
    try { drag.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
    if (pts.size === 1) { const d = dotAt(e.clientX, e.clientY, e.pointerType !== 'mouse'); if (d) { dotDown(d, e.clientX, e.clientY); return; } }
    else if (DOT.on) dotUp(true);
    if (pts.size === 1) { last = [e.clientX, e.clientY]; drag.classList.add('dn'); const now = performance.now(); if (now - tap < 320) resetView(); tap = now; }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pd = Math.hypot(a[0] - b[0], a[1] - b[1]); }
  }, 'dragDown'));
  drag.addEventListener('pointermove', guard(e => {
    e.stopPropagation(); if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd > 0 && d > 0) { const r = d / pd; if (r > 1.25) { stepFrame(1); pd = d; } else if (r < .8) { stepFrame(-1); pd = d; } } return; }
    if (DOT.on) { dotMove(e.clientX, e.clientY); return; }
    if (!last) return; const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY];
    CR.yawOff -= dx * .009; CR.pitchOff = clamp(CR.pitchOff + dy * .004, -.5, .6);
  }, 'dragMove'));
  const up = e => { e.stopPropagation(); pts.delete(e.pointerId); if (DOT.on) dotUp(e.type === 'pointercancel'); if (!pts.size) { last = null; drag.classList.remove('dn'); } if (pts.size < 2) pd = 0; };
  drag.addEventListener('pointerup', guard(up, 'dragUp')); drag.addEventListener('pointercancel', guard(up, 'dragCancel'));
  drag.addEventListener('wheel', guard(e => { e.stopPropagation(); e.preventDefault(); stepFrame(e.deltaY < 0 ? 1 : -1); }, 'wheel'), { passive: false });
  for (const t of ['click', 'dblclick', 'contextmenu', 'mousedown', 'mouseup', 'touchstart', 'touchmove']) drag.addEventListener(t, e => { e.stopPropagation(); if (t === 'dblclick') resetView(); if (t === 'contextmenu') e.preventDefault(); }, { passive: t === 'touchstart' || t === 'touchmove' });
}
if (HERO.whenReady) HERO.whenReady.then(ok => { if (!ok && CR.open) render(); });      // she cannot be drawn here: say so instead of "later"
XX.on('charReady', () => { if (!CR.open) return; for (const [id] of TABS) tabBtn[id].hidden = false; live(); render(); });      // she arrived while the page was open
let wheelT = 0;
function stepFrame(dir) {     // +1 = closer
  const now = performance.now(); if (now - wheelT < 180) return; wheelT = now;
  const i = FRAMES.findIndex(f => f[0] === CR.frame), j = clamp(i + dir, 0, FRAMES.length - 1);
  if (j !== i) { CR.frame = FRAMES[j][0]; syncCtl(); }
}
function resetView() { CR.yawOff = 0; CR.pitchOff = 0; CR.zoom = 1; CR.frame = TAB_FRAME[CR.tab] || 'half'; syncCtl(); }
function cycleFrame() { const i = FRAMES.findIndex(f => f[0] === CR.frame); CR.frame = FRAMES[(i + 1) % FRAMES.length][0]; syncCtl(); }
let syncCtl = () => {};
function setLight(v) {
  try { if (XX.atmo && (XX.atmo.timeMode ? XX.atmo.timeMode(v) : XX.atmo.preset(v))) CR.lightSet = true; }   // [XX day] a held preview hour; restoreLight() gives the running clock back
  catch (e) { logE('light', e); }
}

// =====================================================================================================
// 6. chrome (title, rail, bar, footer, controls) per mode
// =====================================================================================================
function buildChrome() {
  const mir = CR.mode === 'mirror', look = lookOk();
  ttlSeal.textContent = mir ? '容' : '創'; ttlTx.textContent = mir ? '易容' : '仙籍';
  sub.textContent = mir ? '只改容貌，不改命數' : (CR.skip ? '跳過序章・雲夢外門弟子' : '自凡塵起・煙雨鎮沈家');
  for (const [id] of TABS) tabBtn[id].hidden = !look && id !== 'fate';
  mkBar(mir ? [['rand', '隨機'], ['undo', '上一步'], ['reset', '重設'], ['imp', '匯入'], ['exp', '匯出'], ['card', '仙籍卡'], ['ok', '定　容', 1], ['back', '取消']]
    : [['rand', '隨機'], ['undo', '上一步'], ['reset', '重設'], ['imp', '匯入'], ['exp', '匯出'], ['card', '仙籍卡'], ['ok', '定　命', 1], ['back', '返回']]);
  foot.textContent = ''; undoBtn();
  ctl.textContent = ''; CR.syncs = [];
  CR.syncs.push(seg(ctl, '鏡頭', FRAMES, () => CR.frame, v => { CR.frame = v; }));
  CR.syncs.push(seg(ctl, '天光', LIGHTS, () => { const a = atmo(); return a && a.preset; }, setLight));
  syncCtl = () => { for (const s of CR.syncs) s(); };
  syncCtl();
  help.textContent = '';
  for (const l of ['拖曳轉身・滾輪遠近・雙擊回正', '1–5 切換卷頁　Q／E 前後頁　R 隨機　Z 鏡頭', 'Esc 返回']) h('div', null, help, l);
}

// =====================================================================================================
// 7. tabs
// =====================================================================================================
function setTab(id, quiet) {
  if (id === 'look') id = 'outfit';
  if (!lookOk() && id !== 'fate') id = 'fate';
  if (id !== CR.tab) { body.scrollTop = 0; CR.dot = null; } CR.tab = id; undoBtn(); root.classList.toggle('lk', id !== 'fate'); for (const [k] of TABS) tabBtn[k].classList.toggle('on', k === id);
  if (!quiet || CR.frame !== TAB_FRAME[id]) { CR.frame = TAB_FRAME[id] || 'half'; syncCtl(); }
  render();
}
function render() {
  const st = body.scrollTop; body.textContent = '';
  try {
    if (CR.tab === 'fate') { if (CR.mode === 'mirror') renderFateRO(); else renderFate(); }
    else if (lookOk()) renderLook();
    if (!lookOk()) { const n = h('div', 'xc-note', null, HERO.kind === 'fallback' ? '主角的形貌未能載入，此刻僅可設定命格。' : '主角的形貌準備中，容貌卷頁稍後開放。'); body.insertBefore(n, body.firstChild); }
  } catch (e) { logE('render', e); }
  body.scrollTop = st;
}
function sec(t, small) { const e = h('div', 'xc-sec', body, t); if (small) h('small', null, e, small); return e; }
function chips(parent, items, cur, on) {
  const w = h('div', 'xc-chips', parent);
  for (const [v, n] of items) { const b = h('button', 'xc-chip' + (v === cur ? ' on' : ''), w, n); b.type = 'button'; b.addEventListener('click', guard(e => { e.stopPropagation(); b.blur(); on(v); }, 'chip')); }
  return w;
}
function input(parent, cls, val, max, ph, onv) {
  const e = h('input', 'xc-in ' + (cls || ''), parent); e.type = 'text'; e.value = val || ''; e.maxLength = max; e.placeholder = ph || ''; e.autocomplete = 'off'; e.spellcheck = false;
  let comp = false;
  e.addEventListener('compositionstart', () => { comp = true; });
  e.addEventListener('compositionend', guard(() => { comp = false; onv(e.value, false); }, 'ime'));
  e.addEventListener('input', guard(ev => { if (comp || ev.isComposing) return; onv(e.value, false); }, 'in'));
  e.addEventListener('change', guard(() => { onv(e.value, true); }, 'chg'));
  e.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); e.blur(); } });
  return e;
}
// ---- 衣裳／髮型／容顏／身形: 漣月's own wardrobe (src/lianyue/custom/). CR.look is the whole look (missing = her own); live() replaces hers with it ----
const LT = () => (HERO.lookTables && HERO.lookTables()) || { OUTFITS: {}, HAIRS: {} };
const normLook = l => { l = HE.fixLook(l) || {}; const f = l.face || {}; return { outfit: l.outfit || 'shuangyue', hair: l.hair || 'yunfeng', colors: Object.assign({}, l.colors), body: Object.assign({}, l.body), face: Object.assign({ eye: 'apricot' }, f, { pts: JSON.parse(JSON.stringify(f.pts || {})) }) }; };
const cp = o => JSON.parse(JSON.stringify(o));
let busyN = 0, doneN = 0;
function live(dragging) {      // put CR.look on her; a new dress or hair is built on first use, so say so while it takes
  const a = HERO.look, swap = a && (a.outfit !== CR.look.outfit || a.hair !== CR.look.hair), id = ++busyN;
  if (swap) root.classList.add('busy');
  const p = HERO.setLook(cp(CR.look), dragging ? { live: true } : null), end = () => { doneN = Math.max(doneN, id); if (id === busyN) root.classList.remove('busy'); }; p.then(end, end); return p;
}
function snapLook() { const j = JSON.stringify(CR.look), p = CR.past; if (p[p.length - 1] !== j) p.push(j); if (p.length > 40) p.shift(); undoBtn(); }
function undoBtn() { if (BAR.undo) BAR.undo.disabled = !CR.past.length || CR.tab === 'fate'; }
function edit(fn, quiet) { snapLook(); fn(CR.look); if (!quiet) render(); live(); }
function undoLook() { const j = CR.past.pop(); if (j) { CR.look = JSON.parse(j); render(); live(); } undoBtn(); }
const PIC = {      // small line pictures for the cards
  shuangyue: 'M18 6l6 5 6-5 5 4 7 20-8 4-4-12v8l4 14H14l4-14v-8l-4 12-8-4 7-20zM17 22h14M20 44v-8M28 44v-8', susha: 'M18 6l6 8 6-8 5 4 6 26-7 3-4-16 6 21H12l6-21-4 16-7-3 6-26zM17 21h14M22 22v14M27 22v12',
  yunfeng: 'M24 6c6 0 9 3 9 6M15 12c0-4 4-6 9-6M12 40V22c0-8 5-11 12-11s12 3 12 11v18M12 24c5-2 9-5 12-11 3 6 7 9 12 11M8 9h8M33 9h7', moon: 'M24 4c5 0 7 2 7 5s-3 4-7 4-7-1-7-4 2-5 7-5zM11 42V23c0-7 5-10 13-10s13 3 13 10v19M14 24c5-1 8-5 10-10 2 5 5 9 10 10M8 5a4 4 0 1 0 3 6M31 8h9',
  tail: 'M24 9c-8 0-12 5-12 12 5-1 9-4 11-8 3 4 8 7 13 8 0-7-4-12-12-12zM20 8l4-5 4 5M27 7c10-1 14 7 12 17-1 7-4 11-3 18M31 8c5 3 6 10 4 17', loops: 'M22 14C14 14 5 13 5 8s9-6 13-1M26 14c8 0 17-1 17-6s-9-6-13-1M20 13c0-5 2-8 4-8s4 3 4 8M12 42V25c0-8 5-11 12-11s12 3 12 11v17M14 26c5-1 8-5 10-11 2 6 5 10 10 11',
  apricot: 'M6 25Q20 9 40 17L44 15M8 26Q22 35 40 19', phoenix: 'M5 27Q20 14 41 15L46 11M7 27Q24 32 41 16', peach: 'M5 27Q18 13 39 19L45 21M7 27Q26 35 40 21', deer: 'M8 24Q20 6 38 18L41 19M9 25Q22 38 38 20', willow: 'M4 26Q20 16 42 18L47 16M6 26Q24 31 42 19'
};
const IRIS_R = { deer: 7.5, willow: 4.6 };
function pics(list, cur, on, eye) {
  const w = h('div', 'xc-pics' + (eye ? ' eye' : ''), body);
  for (const [id, n] of list) {
    const b = h('button', 'xc-pic' + (id === cur ? ' on' : ''), w); b.type = 'button'; b.dataset.v = id; b.setAttribute('aria-pressed', id === cur);
    b.innerHTML = '<svg viewBox="0 0 48 46" aria-hidden="true"><path d="' + (PIC[id] || '') + '"/>' + (eye ? '<circle cx="24" cy="' + (id === 'deer' ? 21 : 22) + '" r="' + (IRIS_R[id] || 6) + '"/>' : '') + '</svg>'; h('span', null, b, n);
    b.addEventListener('click', guard(e => { e.stopPropagation(); b.blur(); on(id); }, 'pic'));
  }
}
function dye(L, slot) {
  const src = L.DYES[slot].src.toLowerCase(), cur = (CR.look.colors[slot] || src).toLowerCase(), list = L.dyesOf(slot), row = h('div', 'xc-col', body); row.dataset.slot = slot; h('span', null, row, L.DYES[slot].name);
  const sw = h('div', 'sw', row), put = v => edit(l => { if (v.toLowerCase() === src) delete l.colors[slot]; else l.colors[slot] = v.toLowerCase(); }); let hit = false;
  for (const [n, c] of list) { const b = h('button', null, sw); b.type = 'button'; b.title = n; b.setAttribute('aria-label', L.DYES[slot].name + '：' + n); b.style.background = c; if (c.toLowerCase() === cur) { b.classList.add('on'); hit = true; } b.addEventListener('click', guard(e => { e.stopPropagation(); b.blur(); put(c); }, 'dye')); }
  const ip = h('input', hit ? '' : 'on', row); ip.type = 'color'; ip.value = cur; ip.title = '自訂顏色'; ip.setAttribute('aria-label', L.DYES[slot].name + '自訂顏色'); let on = false;
  ip.addEventListener('input', guard(() => { if (!on) { snapLook(); on = true; } CR.look.colors[slot] = ip.value.toLowerCase(); live(true); }, 'dyeIn')); ip.addEventListener('change', guard(() => { on = false; if (ip.value.toLowerCase() === src) delete CR.look.colors[slot]; render(); live(); }, 'dyeCh'));
}
function slide(name, lo, hi, min, max, get, set) {      // get() → value, set(v): v 0 = her own
  const row = h('label', 'xc-sl f', body); h('span', null, row, name); h('em', null, row, lo); const ip = h('input', null, row); ip.type = 'range'; ip.min = min; ip.max = max; ip.step = (max - min) / 200; ip.value = get() || 0; ip.setAttribute('aria-label', name); h('em', null, row, hi); let on = false;
  const val = () => { const v = +ip.value; return Math.abs(v) < max * .03 ? 0 : v; };       // the middle holds
  ip.addEventListener('input', guard(() => { if (!on) { snapLook(); on = true; } set(val()); live(true); }, 'sl')); ip.addEventListener('change', guard(() => { on = false; set(val()); ip.value = get() || 0; live(); }, 'slCh')); return ip;
}
const FSUB = [['eye', '眼睛'], ['mouth', '口鼻'], ['face', '臉型']];
function renderLook() {
  const L = LT(), l = CR.look, f = l.face, bySel = (o, k, v) => { if (v) o[k] = v; else delete o[k]; }, names = o => Object.keys(o).map(k => [k, o[k].name]);
  if (CR.tab === 'outfit') {
    sec('衣裳', '霓裳'); pics(names(L.OUTFITS), l.outfit, v => edit(q => { q.outfit = v; }));
    const slots = L.OUTFITS[l.outfit].slots, sch = L.SCHEMES[l.outfit] || [], cs = sch.findIndex(([, c]) => slots.every(s => (l.colors[s] || '') === (c[s] || '')));
    sec('配色', '一鍵成套'); chips(body, sch.map(([n], i) => [i, n]), cs, i => edit(q => { for (const s of slots) delete q.colors[s]; Object.assign(q.colors, sch[i][1]); }));
    sec('染色', '色盤最右可自調'); for (const s of slots) dye(L, s);
    sec('整套造型', '衣髮妝色一起換'); chips(body, L.LOOKS.map(([n], i) => [i, n]), -1, i => { const p = normLook(L.LOOKS[i][1]); edit(q => { p.body = q.body; if (sculpted(q.face)) p.face = q.face; CR.look = p; }); });
    h('div', 'xc-note', body, '造型只改外觀，不影響屬性。穿上法衣後，沒有親自染過的地方會隱隱帶上法衣的五行色澤。');
  } else if (CR.tab === 'hair') {
    sec('髮式', '雲鬢'); pics(names(L.HAIRS), l.hair, v => edit(q => { q.hair = v; }));
    sec('染髮', '髮尾可另染'); for (const s of ['hair', 'hairTip', 'brow']) dye(L, s); const own1 = L.HAIRS[l.hair].slots; if (own1.length) { sec('髮飾'); for (const s of own1) dye(L, s); }
  } else if (CR.tab === 'body') {
    sec('身形', '中間為原樣'); for (const k in L.BODY) { const b = L.BODY[k]; slide(b.name, b.lo, b.hi, -1, 1, () => l.body[k], v => bySel(l.body, k, v)); }
    sec('膚色'); dye(L, 'skin');
  } else {
    chips(body, FSUB, CR.sub, v => { CR.sub = v; CR.dot = null; render(); }).classList.add('part');
    if (CR.dot && L.HANDLES[CR.dot] && L.HANDLES[CR.dot].tab === CR.sub) {
      const H = L.HANDLES[CR.dot], id = CR.dot, g = i => (l.face.pts[id] || [0, 0, 0])[i], s = i => v => { const p = (l.face.pts[id] || [0, 0, 0]).slice(); p[i] = Math.round(v * 100) / 100; if (p[0] || p[1] || p[2]) l.face.pts[id] = p; else delete l.face.pts[id]; };
      sec(H.name, '也可直接拖臉上的圓點'); if (!H.mid) slide('左右', '內', '外', -H.max, H.max, () => g(0), s(0)); slide('上下', '低', '高', -H.max, H.max, () => g(1), s(1)); slide('前後', '收', '凸', -H.max, H.max, () => g(2), s(2));
    } else h('div', 'xc-note', body, '拖臉上的圓點來捏臉，左右會一起動；點一下圓點可細調，連點兩下還原該點。');
    const T1 = (t, small, key, list, def, tab) => { sec(t, small); chips(body, names(list), f[key] || def, v => { peekDots(); edit(q => { const F = q.face; for (const k in L.HANDLES) if (L.HANDLES[k].tab === tab) delete F.pts[k]; Object.assign(F.pts, cp(list[v].pts || {})); if (v === def) delete F[key]; else F[key] = v; }); }); }, R = L.RANGE, fs = (n, a, b, k) => slide(n, a, b, -R[k], R[k], () => f[k], v => bySel(f, k, v));
    if (CR.sub === 'eye') { sec('眼型'); pics(names(L.EYES), f.eye || 'apricot', v => { peekDots(); edit(q => { q.face.eye = v; }); }, true); fs('大小', '小', '大', 'eyeSize'); fs('眼勢', '垂', '揚', 'eyeTilt'); fs('瞳仁', '小', '大', 'iris'); sec('妝色'); for (const s of ['iris', 'shadow', 'brow']) dye(L, s); }
    else if (CR.sub === 'mouth') { T1('嘴型', '', 'mouth', L.MOUTHS, 'cherry', 'mouth'); fs('大小', '小', '大', 'mouthSize'); dye(L, 'lip'); }
    else { T1('臉型', '', 'shape', L.FACES, 'oval', 'face'); dye(L, 'skin'); }
  }
}
const sculpted = f => !!(Object.keys(f.pts || {}).length || f.eyeSize || f.eyeTilt || f.iris || f.mouthSize || f.shape || f.mouth);      // a face shaped by hand is never thrown away by 隨機 / 整套造型
function randLook() {
  const L = LT(), pk = XX.pick, dy = s => pk(L.dyesOf(s))[1], o = pk(Object.keys(L.OUTFITS));
  edit(q => {
    q.outfit = o; q.hair = pk(Object.keys(L.HAIRS)); const h1 = dy('hair');
    q.colors = Object.assign({}, pk(L.SCHEMES[o])[1], { hair: h1, hairTip: Math.random() < .45 ? h1 : dy('hairTip'), iris: dy('iris'), lip: dy('lip'), hairband: dy('hairband'), skin: pk(L.dyesOf('skin').slice(0, 5))[1] });
    if (!sculpted(q.face)) q.face = { eye: pk(Object.keys(L.EYES)), pts: {} };
  });
}
function resetLook() {      // only what this page shows
  const L = LT(); edit(q => {
    const c = a => { for (const s of a) delete q.colors[s]; }, pt = t => { for (const k in L.HANDLES) if (L.HANDLES[k].tab === t) delete q.face.pts[k]; }, d = a => { for (const k of a) delete q.face[k]; };
    if (CR.tab === 'outfit') c(L.OUTFITS[q.outfit].slots); else if (CR.tab === 'hair') c(['hair', 'hairTip', 'brow'].concat(L.HAIRS[q.hair].slots)); else if (CR.tab === 'body') { q.body = {}; c(['skin']); }
    else if (CR.sub === 'eye') { q.face.eye = 'apricot'; d(['eyeSize', 'eyeTilt', 'iris']); pt('eye'); c(['iris', 'shadow', 'brow']); } else if (CR.sub === 'mouth') { d(['mouth', 'mouthSize']); pt('mouth'); c(['lip']); } else { d(['shape']); pt('face'); c(['skin']); }
  });
}
// ---- the dots on her face: drawn over the stage, dragged through the stage's own pointer handlers ----
const DOT = { list: [], key: '', peek: 0, on: null };
const peekDots = () => { DOT.peek = performance.now() + 1500; };
const dotsWanted = () => CR.open && CR.tab === 'face' && !CR.dlg && !CR.cardShot && HERO.ready && CR.frame === 'face';
function dotTick() {
  const on = dotsWanted(), k = on ? CR.sub : ''; dots.style.display = on ? '' : 'none'; if (!on) return;
  if (DOT.key !== k) { DOT.key = k; dots.textContent = ''; DOT.list = []; const H = LT().HANDLES; for (const id in H) if (H[id].tab === k) for (const side of H[id].mid ? [1] : [1, -1]) DOT.list.push({ id, side, mid: !!H[id].mid, max: H[id].max, name: H[id].name, el: h('i', null, dots), x: 0, y: 0, vis: false }); }
  const F = HERO.faceAxes(), st = XX.cam.stageState.c, vx = Math.sin(st.yaw), vz = Math.cos(st.yaw); if (!F) return; dots.classList.toggle('peek', performance.now() < DOT.peek && !DOT.on);
  const fr = -(F.f[0] * vx + F.f[2] * vz), sd = -(F.r[0] * vx + F.r[2] * vz);
  for (const d of DOT.list) {
    const w = HERO.faceDot(d.id, d.side), p = w && XX.project(w[0], w[1], w[2]); d.w = w; d.vis = !!p && (DOT.on === d || (d.mid ? fr > -.15 : fr + sd * d.side * .9 > .12)); d.el.style.visibility = d.vis ? '' : 'hidden'; if (!p) continue;
    d.x = p.x; d.y = p.y; d.el.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)'; d.el.className = (DOT.on === d ? 'on ' : '') + (CR.dot === d.id ? 'sel' : '');
  }
}
function dotAt(x, y, touch) { if (!dotsWanted()) return null; let b = null, m = touch ? 30 : 18; for (const d of DOT.list) { if (!d.vis) continue; const r = Math.hypot(d.x - x, d.y - y); if (r < m) { m = r; b = d; } } return b; }
// the screen move (px) as the smallest world move that gives it: from the projection itself, so any camera works
function pull(d, dx, dy, v0, w) {
  const e = .004, q = XX.project(w[0], w[1], w[2], {}), qx = q.x, qy = q.y, A = [], B = []; for (let i = 0; i < 3; i++) { const v = w.slice(); v[i] += e; const p = XX.project(v[0], v[1], v[2], {}); A.push((p.x - qx) / e); B.push((p.y - qy) / e); }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], aa = dot(A, A), bb = dot(B, B), ab = dot(A, B), det = aa * bb - ab * ab; if (!(det > 1e-6)) return null;
  const s = (dx * bb - dy * ab) / det, t = (dy * aa - dx * ab) / det; return HERO.facePull(d.id, d.side, v0, A.map((a, i) => a * s + B[i] * t), [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]);
}
function dotDown(d, x, y) { DOT.on = d; DOT.g = { x, y, w: d.w.slice(), v0: (CR.look.face.pts[d.id] || [0, 0, 0]).slice(), mv: false }; }
function dotMove(x, y) {
  const g = DOT.g, d = DOT.on; if (!g.mv && Math.hypot(x - g.x, y - g.y) < 2) return; if (!g.mv) { g.mv = true; snapLook(); }
  const v = pull(d, x - g.x, y - g.y, g.v0, g.w); if (!v) return; if (v[0] || v[1] || v[2]) CR.look.face.pts[d.id] = v; else delete CR.look.face.pts[d.id]; live(true);
}
function dotUp(cancel) {
  const d = DOT.on, g = DOT.g; if (!d) return; DOT.on = null; const t = performance.now();
  if (cancel) { if (g.mv) undoLook(); return; }
  if (!g.mv) { if (DOT.tid === d.id && t - DOT.tt < 400) { DOT.tid = null; edit(l => { delete l.face.pts[d.id]; }); } else { DOT.tid = d.id; DOT.tt = t; CR.dot = CR.dot === d.id ? null : d.id; } body.scrollTop = 0; render(); } else { CR.dot = d.id; render(); live(); }
}
// ---- 命格 (editable, new game) ----
function renderFate() {
  const r = CR.rpg;
  // 姓名
  sec('姓名', CR.skip ? '姓可自擬・名一至二字' : '沈家之女・名一至二字');
  const row = h('div', 'xc-row', body);
  if (CR.skip) {
    const su = input(row, 'sur', r.sur, 4, '姓', (v, fin) => { r.sur = HE.cjk(v, 2); if (fin) su.value = r.sur; });
  } else h('div', 'xc-fix', row, '沈');
  const gi = input(row, 'given', r.given, 4, '名（如：清瑤）', (v, fin) => { r.given = HE.cjk(v, 2); if (fin) gi.value = r.given; });
  gi.id = 'xcGiven';
  const rb = h('button', 'xh-btn xc-mini', row, '隨機'); rb.type = 'button';
  rb.addEventListener('click', guard(e => { e.stopPropagation(); rb.blur(); randName(); render(); }, 'rname'));
  // 道號
  const row2 = h('div', 'xc-row', body); h('label', null, row2, '道號');
  const dz = input(row2, 'dao', r.dao, 6, '可留空（二至四字）', (v, fin) => { const s = HE.cjk(v, 4); r.dao = s.length >= 2 ? s : ''; if (fin) dz.value = r.dao; });
  const rb2 = h('button', 'xh-btn xc-mini', row2, '隨機'); rb2.type = 'button';
  rb2.addEventListener('click', guard(e => { e.stopPropagation(); rb2.blur(); r.dao = XX.pick(titleList(r)); render(); }, 'rdao'));
  // 稱謂
  const row3 = h('div', 'xc-row', body); h('label', null, row3, '稱謂');
  chips(row3, [['f', '師妹・小姑娘'], ['m', '師弟・小兄弟']], r.addr, v => { r.addr = v; render(); });
  h('div', 'xc-note', body, '稱謂只影響旁人怎麼叫你；身形目前只有女相。');
  // 出身
  sec('出身', '煙雨鎮的童年・入世時贈');
  const g = h('div', 'xc-grid', body);
  for (const o of T.ORIGINS) {
    const b = h('button', 'xc-card' + (r.origin === o.id ? ' on' : ''), g); b.type = 'button'; h('b', null, b, o.n); h('span', null, b, o.d); h('em', null, b, o.g);
    b.addEventListener('click', guard(e => { e.stopPropagation(); b.blur(); r.origin = o.id; clampRolls(); render(); }, 'origin'));
  }
  // 靈根
  sec('靈根', r.rootMode === 'fate' ? '天定：隱於血脈' : '自擇：親定五行');
  chips(body, [['fate', '天定（推薦）'], ['chosen', '自擇']], r.rootMode, v => { if (v === r.rootMode) return; r.rootMode = v; if (v === 'fate') { const rr = HE.rollRoot(); r.roots = rr.roots; r.mut = rr.mut; } else { r.mut = null; r.roots = Object.assign({}, T.ROOT_TPL[2].v); } render(); });
  const rw = h('div', 'xc-root', body); const cv = h('canvas', null, rw); cv.width = 264; cv.height = 264;
  const inf = h('div', 'inf', rw);
  if (r.rootMode === 'fate') {
    radar(cv, null);
    h('b', null, inf, '天定・未測');
    h('div', null, inf, CR.skip ? '靈根深淺天生注定，入宗之時自會揭曉。' : '靈根深淺天生注定。屬性由你一路所修決定，到測靈碑前方知分曉。');
  } else {
    radar(cv, r.roots);
    const L = HE.rootLabel(r); h('b', null, inf, L ? L.name : '');
    h('div', null, inf, L ? L.tier + (CR.skip ? '・入宗即顯' : '・測靈碑將依此顯示') : '');
    const ml = HE.preview(r).rootLines; if (ml.length) h('div', null, inf, (CR.skip ? '入宗即得：' : '測靈後：') + ml.join('，'));     // review B-F5 / B-F10
  }
  if (r.rootMode === 'chosen') {
    chips(body, T.ROOT_TPL.map(t => [t.id, t.n]), CR.rootPick, v => { const t = T.ROOT_TPL.find(q => q.id === v); if (t) { r.roots = Object.assign({}, t.v); CR.rootPick = v; } render(); });
    for (const k of T.ELS) {
      const sl = h('div', 'xc-sl', body); h('span', null, sl, T.EL_N[k]); const ip = h('input', null, sl); ip.type = 'range'; ip.min = 0; ip.max = 100; ip.step = 1; ip.value = r.roots[k]; const iv = h('i', null, sl, String(r.roots[k]));
      ip.addEventListener('input', guard(() => { r.roots[k] = clamp(+ip.value | 0, 0, 100); iv.textContent = String(r.roots[k]); CR.rootPick = null; }, 'rsl'));
      ip.addEventListener('change', guard(() => render(), 'rslc'));
    }
  }
  // 命格
  const left = HE.rerollsMax(r) - (r.rolls | 0);
  sec('命格', '至多一紅・可鎖定');
  const fl = h('div', 'xc-fates', body);
  r.fates.forEach((id, i) => {
    const f = T.FATE[id]; if (!f) return; const rr = T.RAR[f.r];
    const c = h('div', 'xc-fate', fl); c.style.setProperty('--rc', rr.col);
    h('div', 'rr', c, rr.n); const tx = h('div', 'tx', c); h('b', null, tx, f.n); h('span', null, tx, fateText(f));
    const lk = h('button', 'lk' + (CR.locked[i] ? ' on' : ''), c, CR.locked[i] ? '已鎖' : '鎖定'); lk.type = 'button';
    lk.addEventListener('click', guard(e => { e.stopPropagation(); lk.blur(); CR.locked[i] = !CR.locked[i]; render(); }, 'lock'));
  });
  const rrow = h('div', 'xc-row', body);
  const rbt = h('button', 'xh-btn' + (left > 0 ? ' gold' : ''), rrow, '推演命格（餘 ' + Math.max(0, left) + ' 次）'); rbt.type = 'button'; rbt.style.flex = '1'; rbt.dataset.a = 'reroll';
  if (left <= 0 || CR.locked.every(Boolean)) rbt.disabled = true;
  rbt.addEventListener('click', guard(e => { e.stopPropagation(); rbt.blur(); reroll(); }, 'reroll'));
  // 志向
  sec('志向', '入宗後的修行方向（無數值）');
  chips(body, T.ASPIRE.map(a => [a.id, a.n]), r.aspire, v => { r.aspire = v; render(); });
  const asp = T.ASPIRE.find(a => a.id === r.aspire);
  if (asp) h('div', 'xc-note', body, '仙門推薦：' + facName(asp.fac) + '（拜入雲夢宗後可於技能書修習）');
  // 初始屬性
  const pv = HE.preview(r);
  sec('初始屬性', '可分配 ' + pv.left + ' / ' + pv.pts + ' 點');
  const ag = h('div', 'xc-attr', body);
  for (const k of T.STAT_IDS) {
    const a = h('div', 'xc-at', ag); h('span', null, a, T.STAT_N[k]); const vi = h('i', null, a, String(pv.stats[k])); if (r.alloc0[k]) h('em', null, vi, ' +' + r.alloc0[k]);
    const mi = h('button', null, a, '−'); mi.type = 'button'; mi.disabled = !(r.alloc0[k] > 0);
    const pl = h('button', null, a, '＋'); pl.type = 'button'; pl.disabled = pv.left <= 0;
    mi.addEventListener('click', guard(e => { e.stopPropagation(); if (r.alloc0[k] > 0) { r.alloc0[k]--; if (!r.alloc0[k]) delete r.alloc0[k]; } render(); }, 'am'));
    pl.addEventListener('click', guard(e => { e.stopPropagation(); if (HE.preview(r).left > 0) r.alloc0[k] = (r.alloc0[k] | 0) + 1; render(); }, 'ap'));
  }
  h('div', 'xc-note', body, '未分配的點數保留，入世後可於「角色」面板再加。');
  // summary
  const sm = h('div', 'xc-sum', body);
  const gl = HE.grantValue(r), gtx = [];
  if (gl.origin) gtx.push(gl.origin.g); if (gl.coins) gtx.push('銅錢 +' + gl.coins + ' 文');
  const l1 = h('div', null, sm); h('b', null, l1, '入世所得　'); l1.appendChild(D.createTextNode(gtx.length ? gtx.join('、') : '無'));
  const l2 = h('div', null, sm); h('b', null, l2, '命格加成　'); l2.appendChild(D.createTextNode(pv.fateLines.length ? pv.fateLines.join('，') : '無'));
  h('div', null, sm, '起始境界：' + (CR.skip ? '後天境一級・煉氣期一級（入宗時長老為你引氣入體）' : '凡人境・一級'));   // [realms] §8.5
}
function fateText(f) { const t = []; for (const k in f.m) t.push(HE.modText(k, f.m[k])); if (f.coins) t.push('入世得銅錢 ' + f.coins + ' 文'); return t.join('，') || '—'; }
function facName(code) { try { const f = XX.DB && XX.DB.factionByCode && XX.DB.factionByCode[code]; return (f && f.name) || code; } catch (e) { return code; } }
// ---- 命格 (read-only, 易容) ----
function renderFateRO() {
  const hh = curHero(), r = hh && hh.made === 'creator' ? hh.rpg : null;
  sec('命格', '易容只改容貌');
  if (!r) { h('div', 'xc-stub', body, '前塵已定。此身來歷早有定數，易容只能重塑容貌。'); return; }
  const nm = HE.nameOf(r);
  const row = h('div', 'xc-row', body); h('label', null, row, '姓名'); h('div', 'xc-in', row, nm || '（未具名）').style.display = 'flex';
  const row2 = h('div', 'xc-row', body); h('label', null, row2, '道號');
  if (XX.townLife && XX.townLife.joined && XX.townLife.joined()) {
    const dz = input(row2, 'dao', CR.rpg.dao, 6, '二至四字', (v, fin) => { const s = HE.cjk(v, 4); CR.rpg.dao = s.length >= 2 ? s : ''; if (fin) dz.value = CR.rpg.dao; });
  } else h('div', 'xc-note', row2, r.dao || '入宗之後方可自取道號');
  const o = r.origin && T.ORIGIN[r.origin]; h('div', 'xc-note', body, '出身：' + (o ? o.n + '（' + o.d + '）' : '—'));
  const L = HE.rootLabel(r); h('div', 'xc-note', body, '靈根：' + (r.roots ? (HE.sheetTag().indexOf('未測') >= 0 || !L ? '天定・未測' : L.name) : '—'));
  const fl = h('div', 'xc-fates', body);
  for (const id of r.fates || []) { const f = T.FATE[id]; if (!f) continue; const c = h('div', 'xc-fate', fl); c.style.setProperty('--rc', T.RAR[f.r].col); h('div', 'rr', c, T.RAR[f.r].n); const tx = h('div', 'tx', c); h('b', null, tx, f.n); h('span', null, tx, fateText(f)); }
}
function radar(cv, rt) {
  const c = cv.getContext('2d'), W = cv.width, R = W * .36, cx = W / 2, cy = W / 2 + 6; c.clearRect(0, 0, W, W);
  const ang = i => -Math.PI / 2 + i * Math.PI * 2 / 5;
  c.strokeStyle = 'rgba(60,45,25,.35)'; c.lineWidth = 2;
  for (const k of [.33, .66, 1]) { c.beginPath(); for (let i = 0; i <= 5; i++) { const a = ang(i % 5); c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k); } c.stroke(); }
  c.font = '700 26px ' + KAI; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#26221e';
  T.ELS.forEach((k, i) => { const a = ang(i); c.fillText(T.EL_N[k], cx + Math.cos(a) * (R + 24), cy + Math.sin(a) * (R + 24)); });
  if (!rt) { c.fillStyle = 'rgba(178,58,44,.85)'; c.font = '900 64px ' + KAI; c.fillText('？', cx, cy + 2); return; }
  c.beginPath(); T.ELS.forEach((k, i) => { const a = ang(i), v = clamp((rt[k] | 0) / 100, 0, 1); c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v); }); c.closePath();
  c.fillStyle = 'rgba(63,141,120,.32)'; c.fill(); c.strokeStyle = '#3f8d78'; c.lineWidth = 3; c.stroke();
}
const givenList = r => r && r.addr === 'm' ? T.GIVEN : (T.GIVEN_F || T.GIVEN), titleList = r => r && r.addr === 'm' ? T.TITLES : (T.TITLES_F || T.TITLES);   // F17
function randName() { const r = CR.rpg; if (CR.skip) r.sur = XX.pick(T.SURNAMES); r.given = XX.pick(givenList(r)); }
function clampRolls() { const r = CR.rpg; r.rolls = Math.min(r.rolls | 0, HE.rerollsMax(r)); }
function reroll() {
  const r = CR.rpg; if ((r.rolls | 0) >= HE.rerollsMax(r) || CR.locked.every(Boolean)) return false;
  r.fates = HE.rollFates(r.fates, CR.locked); r.rolls = (r.rolls | 0) + 1; render(); return true;
}
function randTab() {
  const r = CR.rpg;
  if (CR.tab === 'fate' && CR.mode === 'new') {
    randName(); r.dao = Math.random() < .5 ? XX.pick(titleList(r)) : ''; r.origin = XX.pick(T.ORIGINS).id; r.aspire = XX.pick(T.ASPIRE).id; clampRolls();
    r.alloc0 = {}; let n = HE.preview(r).pts; while (n-- > 0) { const k = XX.pick(T.STAT_IDS); r.alloc0[k] = (r.alloc0[k] | 0) + 1; }
    if (r.rootMode === 'chosen') { const t = XX.pick(T.ROOT_TPL); r.roots = Object.assign({}, t.v); CR.rootPick = t.id; }
    render();
  } else if (CR.tab !== 'fate' && lookOk()) randLook();
}
function resetTab() {
  if (CR.tab === 'fate' && CR.mode === 'new') {
    const r = CR.rpg, keep = { fates: r.fates, rolls: r.rolls, roots: r.roots, mut: r.mut, rootMode: r.rootMode };
    const f = freshRpg(CR.skip); CR.rpg = Object.assign(f, keep, { sur: CR.skip ? '' : '沈' }); if (keep.rootMode === 'chosen') CR.rpg.mut = null;
    render();
  } else if (CR.tab !== 'fate' && lookOk()) resetLook();
}

// =====================================================================================================
// 8. actions: bar, card, import / export, confirm
// =====================================================================================================
function act(a) {
  if (!CR.open) return;
  if (a === 'rand') randTab();
  else if (a === 'undo') undoLook();
  else if (a === 'reset') resetTab();
  else if (a === 'imp') openImport();
  else if (a === 'exp') doExport();
  else if (a === 'card') openCard(false);
  else if (a === 'ok') { if (CR.mode === 'mirror') mirrorCommit(); else if (validate()) openCard(true); }
  else if (a === 'back') askBack();
}
function validate() {
  const r = CR.rpg;
  if (!r.given) { toast('請先為角色取名（一至二字）'); setTab('fate'); setTimeout(() => { const g = D.getElementById('xcGiven'); if (g) g.focus(); }, 50); return false; }
  if (CR.skip && !r.sur) { toast('請填上姓氏'); setTab('fate'); return false; }
  return true;
}
function toast(m) { try { XX.ui.toast(m); } catch (e) { /* hud */ } }
function askBack() {
  confirmDlg(CR.mode === 'mirror' ? '放棄這次易容？容貌將還原。' : '放棄創角，回到標題？', CR.mode === 'mirror' ? '放棄' : '回標題', () => back());
}
function dlgClose() { dlg.classList.remove('on'); dlg.textContent = ''; CR.dlg = null; }
function dlgBox(kind) { dlg.textContent = ''; const bx = h('div', 'bx xh-paper', dlg); dlg.classList.add('on'); CR.dlg = kind; return bx; }
function btn(parent, n, pri, fn, id) { const b = h('button', 'xh-btn' + (pri ? ' pri' : ''), parent, n); b.type = 'button'; if (id) b.dataset.a = id; b.addEventListener('click', guard(e => { e.stopPropagation(); b.blur(); fn(); }, 'dlgBtn')); return b; }
function confirmDlg(msg, yes, cb) {
  const bx = dlgBox('confirm'); h('h3', null, bx, '三思'); h('p', null, bx, msg);
  const bt = h('div', 'bt', bx); btn(bt, yes, true, () => { dlgClose(); cb(); }, 'y'); btn(bt, '再想想', false, dlgClose, 'n');
}
function doExport() {
  try {
    const hh = heroOut(), o = { fmt: 'yunmeng.hero', v: 1, dna: hh.dna, look: hh.look, rpg: CR.mode === 'mirror' ? (curHero() && curHero().rpg) || null : hh.rpg };
    const blob = new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' });
    const a = D.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'yunmeng-hero.json'; D.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast('已匯出 yunmeng-hero.json');
  } catch (e) { logE('export', e); toast('匯出失敗'); }
}
function openImport() {
  const bx = dlgBox('import'); h('h3', null, bx, '匯入');
  h('p', null, bx, CR.mode === 'mirror' ? '貼上或選擇角色檔（易容只取容貌）。' : '貼上或選擇角色檔（雲夢仙途角色檔，或創角工具 v7 匯出的 JSON）。');
  const ta = h('textarea', null, bx); ta.placeholder = '{ "fmt": "yunmeng.hero", … }';
  const fi = h('input', null, null); fi.type = 'file'; fi.accept = '.json,application/json';
  fi.addEventListener('change', guard(() => { const f = fi.files && fi.files[0]; if (!f) return; if (f.size > 65536) { toast('檔案過大'); return; } f.text().then(t => { ta.value = t; }).catch(() => toast('讀取失敗')); }, 'file'));
  const bt = h('div', 'bt', bx);
  btn(bt, '選擇檔案', false, () => fi.click());
  btn(bt, '匯入', true, () => { const r = importText(ta.value); if (r.ok) { dlgClose(); render(); toast(r.msg); } else toast(r.msg); }, 'go');
  btn(bt, '取消', false, dlgClose);
}
// accepts { fmt:'yunmeng.hero', v:1, dna, rpg } or the creator's own export { version:7, dna, rpg }; hostile input → sanitised, never throws
function importText(txt) {
  try {
    if (typeof txt !== 'string' || !txt.trim()) return { ok: false, msg: '沒有內容' };
    if (txt.length > 65536) return { ok: false, msg: '內容過大' };
    let o; try { o = JSON.parse(txt); } catch (e) { return { ok: false, msg: '格式不符（不是 JSON）' }; }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, msg: '格式不符' };
    const own = o.fmt === 'yunmeng.hero', cc = !own && (o.version === 7 || (o.dna && typeof o.dna === 'object'));
    if (!own && !cc) return { ok: false, msg: '看不懂這份角色檔' };
    const dna = HE.fixDna(o.dna); if (dna) CR.dna = dna;
    if ((own && o.look) || dna) { snapLook(); CR.look = normLook(own && o.look ? o.look : HE.dnaToLook(dna)); live(); }          // appearance (live preview); files from the former model are converted
    if (CR.mode !== 'mirror' && o.rpg && typeof o.rpg === 'object' && !Array.isArray(o.rpg)) {
      const r = CR.rpg, src = o.rpg;
      if (own) {
        const f = HE.fixRpg(src);
        if (f) { for (const k of ['given', 'dao', 'addr', 'origin', 'aspire', 'blade']) if (f[k] != null) r[k] = f[k]; if (CR.skip && f.sur) r.sur = f.sur; if (f.roots && f.rootMode === 'chosen') { r.roots = f.roots; r.rootMode = 'chosen'; r.mut = null; } if (f.alloc0) r.alloc0 = f.alloc0; importFates(f.fates); }
      } else {
        // creator v7: name / daoName / roots (as 自擇) / fates; its origin, manual, artifact and realm are ignored
        const nm = HE.cjk(typeof src.name === 'string' ? src.name : '', 4);
        if (nm) { let sur = nm[0], gv = nm.slice(1); if (nm.length >= 3 && T.SURNAMES.indexOf(nm.slice(0, 2)) >= 0) { sur = nm.slice(0, 2); gv = nm.slice(2); } if (!gv) { gv = nm; sur = ''; } if (CR.skip && sur) r.sur = HE.cjk(sur, 2); r.given = HE.cjk(gv, 2); }
        const dao = HE.cjk(typeof src.daoName === 'string' ? src.daoName : '', 4); if (dao.length >= 2) r.dao = dao;
        const f = HE.fixRpg({ roots: src.roots, rootMode: 'chosen' }); if (f && f.roots) { r.roots = f.roots; r.rootMode = 'chosen'; r.mut = null; }
        importFates(HE.fixFates(src.fates));
      }
    }
    return { ok: true, msg: '已匯入' + (CR.mode === 'mirror' ? '容貌' : '角色') };
  } catch (e) { logE('import', e); return { ok: false, msg: '匯入失敗' }; }
}
function importFates(ids) {     // re-validated: ≤ 1 紅, no duplicates; missing slots are drawn
  const f = HE.fixFates(ids); if (!f.length) return;
  const locked = [0, 1, 2].map(i => !!f[i]); CR.rpg.fates = HE.rollFates([f[0] || null, f[1] || null, f[2] || null], locked);
  CR.rpg.rolls = HE.rerollsMax(CR.rpg);      // review B-F6: imported fates use up the 推演 budget (an import is not a free re-roll)
}

// ---- 仙籍卡 ----
let grabReq = null;
function grab() {      // one readPixels of the finished frame, inside an XX.post callback on the next frame
  return new Promise(res => {
    let done = false; const finish = v => { if (!done) { done = true; res(v); } };
    const fn = function creatorGrab(w, hh) {
      try { unreg(); } catch (e) { /* ok */ }
      try {
        const fs = typeof FSR === 'object' && FSR.on, W = fs ? w : gl.drawingBufferWidth, Hh = fs ? hh : gl.drawingBufferHeight, px = new Uint8Array(W * Hh * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, Hh, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const c = D.createElement('canvas'); c.width = W; c.height = Hh; const cx = c.getContext('2d'), id = cx.createImageData(W, Hh);
        for (let y = 0; y < Hh; y++) id.data.set(px.subarray((Hh - 1 - y) * W * 4, (Hh - y) * W * 4), y * W * 4);
        for (let i = 3; i < id.data.length; i += 4) id.data[i] = 255;
        cx.putImageData(id, 0, 0);
        // the crop centre is projected here, with the view matrix of the frame just read (the stage camera eases back to
        // the tab's framing right after, so a projection at draw time pointed at the wrong place: review F3 / F11)
        try { const pr = XX.project(P.x, P.y + (HERO.height) * (W < Hh ? .76 : .66), P.z); if (pr && pr.on) c._f = [pr.x * W / Math.max(1, innerWidth), pr.y * W / Math.max(1, innerWidth)]; } catch (e) { /* centre */ }
        finish(c);
      } catch (e) { logE('grab', e); finish(null); }
    };
    let unreg = () => {}; let armed = false;
    const arm = function creatorGrabArm() { if (armed) return; armed = true; unregA(); unreg = XX.reg('post', fn, 'creatorGrab'); };
    const unregA = XX.reg('post', arm, 'creatorGrabArm');   // the request frame arms, the next frame reads
    setTimeout(() => { try { unregA(); unreg(); } catch (e) { /* ok */ } finish(null); }, 8000);
  });
}
async function openCard(confirmMode) {
  const bx = dlgBox('card'); h('h3', null, bx, '仙籍卡');
  const vert = innerWidth < 600;                       // review F11: a vertical card on phones, tap to zoom
  const wrap = h('div', 'cvw', bx);
  const cv = h('canvas', null, wrap); cv.width = vert ? 680 : 1080; cv.height = vert ? 1400 : 720; cv.id = 'xcCard';
  cv.addEventListener('click', guard(() => cv.classList.toggle('zoom'), 'cardZoom'));
  const bt = h('div', 'bt', bx);
  if (confirmMode) btn(bt, '入　世', true, enter, 'enter');
  btn(bt, '下載', false, () => { try { const a = D.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'yunmeng-card.png'; D.body.appendChild(a); a.click(); a.remove(); } catch (e) { logE('png', e); toast('下載失敗'); } }, 'png');
  btn(bt, confirmMode ? '再改改' : '關閉', false, dlgClose, 'close');
  if (vert) h('div', 'cr', bx, '輕觸卡面可放大');
  drawCard(cv, null);
  // portrait: one fixed 半身 card framing (snap), two frames to settle, one grab, then the tab's framing eases back (F3)
  let shot = null;
  // 衣髮還在換：等她換好再畫像，否則卡上是舊的樣子
  try { const b = HERO.lookBusy && HERO.lookBusy(); if (b || busyN > doneN) { drawCard(cv, null, '更衣中'); for (let i = 0; i < 400 && CR.dlg === 'card' && D.body.contains(cv) && (busyN > doneN || HERO.lookBusy()); i++) await new Promise(r => setTimeout(r, 60)); if (!(CR.dlg === 'card' && D.body.contains(cv))) return; } } catch (e) { logE('cardLook', e); }
  try { shot = portrait(cv.height > cv.width); } catch (e) { logE('portrait', e); }      // drawn on its own, transparent background: never depends on the scene, the weather or the canvas
  if (!shot) { try { CR.cardShot = true; stageCam(true); await nextFr(); await nextFr(); shot = await grab(); } catch (e) { shot = null; } finally { CR.cardShot = false; } }
  if (CR.dlg === 'card' && D.body.contains(cv)) drawCard(cv, shot);
}
function portrait(vert) { if (!HERO.ready || !HERO.snapshot) return null; const c = vert ? HERO.snapshot({ w: 592, h: 470, focus: .80, size: .92, yaw: .30, ss: 1.5 }) : HERO.snapshot({ w: 372, h: 600, focus: .68, size: 1.34, yaw: .30, ss: 1.5 }); if (c) c._own = true; return c; }
// what she really carries (51-hero-gear.js)
function weaponText() { try { const L = LT(), w = (XX.heroGear && XX.heroGear.now().weapon) || { id: 'mujian', tier: 0, elements: [] }, o = L.SWORDS[w.id]; return o.name + '　' + o.kind + '・' + L.TIERS[w.tier] + '階' + (w.elements.length ? '・' + w.elements.map(e => L.ELEMENTS[e].name).join('') : ''); } catch (e) { return '木劍'; } }
const nextFr = () => new Promise(r => { let done = false; const un = XX.reg('post', function creatorCardFr() { if (done) return; done = true; try { un(); } catch (e) { /* ok */ } r(); }, 'creatorCardFr'); setTimeout(() => { if (!done) { done = true; try { un(); } catch (e) { /* ok */ } r(); } }, 4000); });
function wrapText(c, s, x, y, w, lh) { let line = ''; for (const ch of s) { if (c.measureText(line + ch).width > w && line) { c.fillText(line, x, y); y += lh; line = ch; } else line += ch; } if (line) c.fillText(line, x, y); return y + lh; }
function drawCard(cv, shot, wait) {
  const c = cv.getContext('2d'), W = cv.width, Hh = cv.height, mir = CR.mode === 'mirror', hh = curHero(), V = Hh > W, K = V ? 1.3 : 1;
  const r = mir ? (hh && hh.made === 'creator' ? hh.rpg : null) : CR.rpg;
  const INK = '#26221e', INK2 = '#3c342a', CIN = '#b23a2c', F = (w, px, fam) => w + ' ' + Math.round(px * K) + 'px ' + (fam || SERIF);
  // paper
  const bg = c.createLinearGradient(0, 0, W, Hh); bg.addColorStop(0, '#f6efde'); bg.addColorStop(.7, '#e9dfc8'); bg.addColorStop(1, '#e2d5b8');
  c.fillStyle = bg; c.fillRect(0, 0, W, Hh);
  c.globalAlpha = .06; for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? '#6e5428' : '#fff'; c.fillRect((i * 97.31) % W, (i * 53.17) % Hh, 2, 1); } c.globalAlpha = 1;
  c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(16, 16, W - 32, Hh - 32); c.strokeStyle = 'rgba(176,133,50,.8)'; c.lineWidth = 1.2; c.strokeRect(25, 25, W - 50, Hh - 50);
  // portrait
  const px = 44, py = 44, pw = V ? W - 88 : 372, ph = V ? 470 : 600;
  c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip();
  const pg = c.createLinearGradient(0, py, 0, py + ph); pg.addColorStop(0, '#2b2a33'); pg.addColorStop(1, '#151319'); c.fillStyle = pg; c.fillRect(px, py, pw, ph);
  if (shot && shot._own) {      // moon, far hills, mist behind her
    c.fillStyle = '#e9dfc0'; c.globalAlpha = .9; c.beginPath(); c.arc(px + pw * .74, py + ph * .24, 46 * K, 0, 7); c.fill(); c.globalAlpha = 1;
    for (const [k, col, a] of [[.60, '#4b4d60', 26], [.70, '#383a4b', 34], [.80, '#272835', 30]]) { c.fillStyle = col; c.beginPath(); c.moveTo(px, py + ph); for (let i = 0; i <= pw; i += 6) c.lineTo(px + i, py + ph * k - a * K * (Math.sin(i * .021 + k * 40) * .6 + Math.sin(i * .053 + k * 90) * .4)); c.lineTo(px + pw, py + ph); c.fill(); }
    c.drawImage(shot, px, py, pw, ph);
  } else if (shot) {
    try {
      const sw = shot.width, sh = shot.height;
      let fx = sw / 2, fy = sh * .5;
      if (shot._f) { fx = shot._f[0]; fy = shot._f[1]; }
      let ch = Math.min(sh, sh * .96), cw = ch * pw / ph; if (cw > sw) { cw = sw; ch = cw * ph / pw; }
      let sx = fx - cw / 2, sy = fy - ch / 2; sx = clamp(sx, 0, Math.max(0, sw - cw)); sy = clamp(sy, 0, Math.max(0, sh - ch));
      c.drawImage(shot, sx, sy, cw, ch, px, py, pw, ph);
    } catch (e) { logE('cardImg', e); }
  } else if (wait) { c.fillStyle = '#ecd391'; c.font = F('700', 20, KAI); c.textAlign = 'center'; c.fillText(wait + '……', px + pw / 2, py + ph / 2); c.textAlign = 'left'; }
  const vg = c.createLinearGradient(0, py + ph - 150, 0, py + ph); vg.addColorStop(0, 'rgba(20,14,10,0)'); vg.addColorStop(1, 'rgba(20,14,10,.85)'); c.fillStyle = vg; c.fillRect(px, py + ph - 150, pw, 150);
  c.restore(); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(px, py, pw, ph);
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  const nm = r ? HE.nameOf(r) : '';
  c.fillStyle = '#fff3da'; c.font = F('900', 34, KAI); c.fillText(nm || (mir ? '無名' : '未具名'), px + 18, py + ph - 50 * K);
  c.font = F('600', 15); c.fillStyle = '#ecd391'; c.fillText(r && r.dao ? '道號　' + r.dao : '道號　（未取）', px + 18, py + ph - 20 * K);
  // seal
  c.save(); c.translate(px + pw - 46, py + 46); c.fillStyle = CIN; c.fillRect(-28, -28, 56, 56); c.strokeStyle = '#fff1d8'; c.lineWidth = 2; c.strokeRect(-23, -23, 46, 46);
  c.fillStyle = '#fff1d8'; c.font = '900 22px ' + KAI; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('仙', 0, -9); c.fillText('籍', 0, 13); c.restore();
  // text column (landscape: right of the portrait; vertical: below it)
  const rx = V ? 52 : 452, rw = V ? W - 104 : W - 452 - 46; let y = V ? py + ph + 52 : 82;
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = INK; c.font = F('900', 30, KAI); c.fillText('雲夢仙途・仙籍', rx, y);
  c.font = F('600', 14); c.fillStyle = INK2; c.textAlign = 'right'; c.fillText(mir ? '易容・容貌' : (CR.skip ? '雲夢宗外門弟子' : '煙雨鎮・凡塵'), rx + rw, y); c.textAlign = 'left';
  c.fillStyle = 'rgba(38,34,30,.75)'; c.fillRect(rx, y + 14, rw, 2); y += 50 * K;
  const LH = 30 * K, kv = (k, v, col) => { c.font = F('800', 17, KAI); c.fillStyle = CIN; c.fillText(k, rx, y); c.font = F('600', 17); c.fillStyle = col || INK; c.fillText(v, rx + 84 * K, y); y += LH; };
  if (!r) { c.font = F('600', 18); c.fillStyle = INK; c.fillText('前塵已定。此卡只記容貌。', rx, y); }
  else {
    const o = r.origin && T.ORIGIN[r.origin];
    kv('出身', o ? o.n + '　' + o.d : '—');
    kv('稱謂', r.addr === 'm' ? '師弟・小兄弟' : '師妹・小姑娘');
    let rl = '—', hidden = true, L0 = null;
    if (r.roots) { hidden = mir ? (HE.sheetTag().indexOf('未測') >= 0) : r.rootMode !== 'chosen'; L0 = HE.rootLabel(r); rl = hidden || !L0 ? '天定・未測' : L0.name + '（' + L0.tier + '）'; }
    kv('靈根', rl);
    const asp = r.aspire && T.ASPIRE.find(a => a.id === r.aspire); kv('志向', asp ? asp.n + '　（' + facName(asp.fac) + '）' : '—');
    kv('隨身兵器', weaponText());
    // 命格 cards
    y += 8 * K; c.font = F('800', 17, KAI); c.fillStyle = CIN; c.fillText('命格', rx, y); y += 12 * K;
    const fates = (r.fates || []).filter(id => T.FATE[id]), cwid = (rw - 2 * 10) / 3, chgt = 108 * K;
    fates.forEach((id, i) => {
      const f = T.FATE[id], rr = T.RAR[f.r], x = rx + i * (cwid + 10);
      c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x, y, cwid, chgt); c.fillStyle = rr.col; c.fillRect(x, y, 6, chgt); c.strokeStyle = 'rgba(60,45,25,.4)'; c.lineWidth = 1; c.strokeRect(x, y, cwid, chgt);
      c.font = F('900', 19, KAI); c.fillStyle = INK; c.fillText(f.n, x + 16, y + 28 * K); c.font = F('700', 13); c.fillStyle = rr.col; c.textAlign = 'right'; c.fillText(rr.n + '品', x + cwid - 10, y + 26 * K); c.textAlign = 'left';
      c.font = F('600', 15); c.fillStyle = INK2; wrapText(c, fateText(f), x + 16, y + 54 * K, cwid - 26, 19 * K);
    });
    if (!fates.length) { c.font = F('600', 15); c.fillStyle = INK2; c.fillText('（未定）', rx, y + 30 * K); }
    y += chgt + 30 * K;
    // 六維 (left) + 五行 pentagon (right)
    const pv = HE.preview(r), y6 = y;
    c.font = F('800', 17, KAI); c.fillStyle = CIN; c.fillText('六維', rx, y); y += 30 * K;
    const colW = 118 * K;
    T.STAT_IDS.forEach((k, i) => { const x = rx + (i % 3) * colW, yy = y + Math.floor(i / 3) * 28 * K; c.font = F('700', 15); c.fillStyle = INK; c.fillText(T.STAT_N[k], x, yy); c.fillText(String(pv.stats[k]), x + 52 * K, yy); if (r.alloc0 && r.alloc0[k]) { c.fillStyle = CIN; c.fillText('+' + r.alloc0[k], x + 76 * K, yy); } });
    const R5 = 54 * K, pcx = rx + rw - R5 - 26, pcy = y6 + R5 + 8;
    c.strokeStyle = 'rgba(60,45,25,.35)'; c.lineWidth = 1.5; const ang = i => -Math.PI / 2 + i * Math.PI * 2 / 5;
    for (const kk of [.5, 1]) { c.beginPath(); for (let i = 0; i <= 5; i++) { const a = ang(i % 5); c[i ? 'lineTo' : 'moveTo'](pcx + Math.cos(a) * R5 * kk, pcy + Math.sin(a) * R5 * kk); } c.stroke(); }
    c.font = F('700', 14, KAI); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK;
    T.ELS.forEach((k, i) => { const a = ang(i); c.fillText(T.EL_N[k], pcx + Math.cos(a) * (R5 + 14 * K), pcy + Math.sin(a) * (R5 + 14 * K)); });
    if (hidden || !r.roots) { c.fillStyle = 'rgba(178,58,44,.85)'; c.font = F('900', 34, KAI); c.fillText('？', pcx, pcy + 2); }
    else { c.beginPath(); T.ELS.forEach((k, i) => { const a = ang(i), v = clamp((r.roots[k] | 0) / 100, 0, 1); c[i ? 'lineTo' : 'moveTo'](pcx + Math.cos(a) * R5 * v, pcy + Math.sin(a) * R5 * v); }); c.closePath(); c.fillStyle = 'rgba(63,141,120,.32)'; c.fill(); c.strokeStyle = '#3f8d78'; c.lineWidth = 2.5; c.stroke(); }
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    y += 2 * 28 * K + 14 * K;
    // gifts, fate bonuses, realm
    const gl0 = HE.grantValue(r), gtx = []; if (gl0.origin && gl0.origin.g) gtx.push(gl0.origin.g); if (gl0.coins) gtx.push('銅錢 +' + gl0.coins + ' 文');
    const line = (k, v) => { c.font = F('800', 15, KAI); c.fillStyle = CIN; c.fillText(k, rx, y); c.font = F('600', 15); c.fillStyle = INK2; const pb = pcy + R5 + 26 * K, wl = rw - 84 * K - (y < pb ? 2 * R5 + 52 * K : 0); y = wrapText(c, v, rx + 84 * K, y, wl, 21 * K) + 4 * K; };
    if (!mir) line('入世所得', gtx.length ? gtx.join('、') : '無');
    line('命格加成', pv.fateLines.length ? pv.fateLines.join('，') : '無');
    line('起始境界', mir ? (XX.player && XX.player.realmText ? XX.player.realmText + (XX.player.realm2Text ? '・' + XX.player.realm2Text : '') : '凡人境・一級') : CR.skip ? '後天境一級・煉氣期一級' : '凡人境・一級');   // [realms] §8.5
  }
  c.font = F('500', 13); c.fillStyle = INK2; c.textAlign = 'left';
}

// =====================================================================================================
// 9. keyboard (capture phase; never while typing / IME)
// =====================================================================================================
addEventListener('keydown', e => {
  if (!CR.open) return;
  try {
    const t = e.target, tag = t && t.tagName;
    const typing = (tag === 'INPUT' && t.type !== 'range' && t.type !== 'button') || tag === 'TEXTAREA' || (t && t.isContentEditable);
    if (e.isComposing || e.keyCode === 229) { e.stopPropagation(); return; }
    if (typing) {
      if (e.code === 'Escape') { e.stopPropagation(); t.blur(); }
      else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && tag === 'INPUT') { e.stopPropagation(); e.preventDefault(); t.blur(); }   // review B-F4
      else e.stopPropagation();
      return;
    }
    let used = true; const c = e.code;
    if (c === 'Escape') { if (CR.dlg) dlgClose(); else askBack(); }
    else if (CR.dlg) { used = c !== 'Tab' && c !== 'Enter' && c !== 'Space'; }
    else if (/^Digit[1-9]$/.test(c) && TABS[+c.slice(5) - 1]) { const id = TABS[+c.slice(5) - 1][0]; if (!tabBtn[id].hidden) setTab(id); }
    else if (c === 'KeyQ' || c === 'KeyE') { const vis = TABS.filter(x => !tabBtn[x[0]].hidden).map(x => x[0]); const i = vis.indexOf(CR.tab); setTab(vis[(i + (c === 'KeyE' ? 1 : vis.length - 1)) % vis.length]); }
    else if (c === 'KeyR') randTab();
    else if (c === 'KeyZ') cycleFrame();
    else used = false;
    if (used) { e.stopPropagation(); e.preventDefault(); }
    else if (!/^(Tab|Enter|Space|Arrow)/.test(c)) e.stopPropagation();   // the game never sees creator key presses
  } catch (er) { logE('key', er); }
}, true);
addEventListener('keyup', e => { if (CR.open) e.stopPropagation(); }, true);
addEventListener('resize', () => { if (CR.open) stageCam(false); });

// =====================================================================================================
// 9b. 〔F〕對鏡梳妝 at the 沈家小院 door (§2.1 #4): no mirror mesh, the prompt label carries it; not registered without the site
// =====================================================================================================
XX.onReady(function creatorMirror() {
  try {
    const T0 = XX.world && XX.world.town, site = T0 && (T0.sites || []).find(s => s && s.id === 'home');
    const pf = XX.playerFx; if (!site || !pf || !pf.addInteractable) return;
    const dr = Array.isArray(site.door) ? site.door : null; if (!dr || !isFinite(dr[0]) || !isFinite(dr[dr.length - 1])) return;
    const x = dr[0], z = dr.length > 2 ? dr[2] : dr[1];
    // step inside the gate, facing into the yard: the creator's stage camera sits in front of her, so it opens over the
    // open court instead of inside the court wall (the gate is on the lot's edge, the lot centre is inside)
    const ox = x - site.x, oz = z - site.z, ol = Math.hypot(ox, oz) || 1, ux = ox / ol, uz = oz / ol;
    const toYard = () => { try { if (canMirror()) XX.teleport(x - ux * 1.6, z - uz * 1.6, Math.atan2(-ux, -uz)); } catch (e) { logE('mirrorPos', e); } };
    CR.mirror = { id: 'xc_mirror', x, z, r: 2.2, prio: 0, label: '對鏡梳妝', onInteract: guard(() => { toYard(); open({ mode: 'mirror' }); }, 'mirror'),
      // review F18: not the first F prompt of a new game (the quest says 沈嬸): only once the first prologue step is done
      get off() { try { const s = XX.townLife && XX.townLife.state; return !!(s && !s.sect && (s.main | 0) < 1); } catch (e) { return false; } } };
    pf.addInteractable(CR.mirror);
  } catch (e) { logE('mirrorReg', e); }
}, 'creatorMirror');

// =====================================================================================================
// 10. API
// =====================================================================================================
XX.creator = { openYaw,
  open, close: () => { if (CR.open) back(); }, isOpen: () => CR.open, canMirror,
  // test-only (docs/modules/charcreate.md §8): commit GAME_DNA + an empty rpg (legacy-equivalent look and stats) and enter
  async debugAccept() { if (!CR.open || CR.mode !== 'new') return false; const cb = CR.onDone; close('done'); const h0 = { v: 1, made: 'creator', dna: Object.assign({}, HE.GAME_DNA), rpg: {} }; if (cb) cb(h0); else XX.setState('play'); return true; },
  importText, _live: live, _edit: edit, _undo: undoLook, _dots: DOT, _st: CR, _act: act, _reroll: reroll, _render: render, _setTab: setTab, _drawCard: drawCard
};
