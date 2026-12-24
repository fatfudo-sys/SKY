// 81-touch-ui.js — the whole phone / tablet HUD layout (body.touch only; on desktop this file returns at once).
// It owns WHERE things are on touch: it moves the live widgets of 80-hud.js (bars, slots, minimap, quest line, buffs, menu, toasts) and the
// engine's virtual pad into one layout, so every widget keeps its own update code. docs/modules/hud.md → 「Touch layout」
const D = document, XX = window.XX;
if (!XX || !XX.hud || !D.body.classList.contains('touch')) return;
const $ = (s, r) => (r || D).querySelector(s), S0 = S;
const SERIF = '"Noto Serif TC","Songti TC","PMingLiU",serif', KAI = '"Kaiti TC","STKaiti","BiauKai","DFKai-SB","KaiTi","Noto Serif TC","Songti TC",serif';
function el(tag, cls, html, parent) { const e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }

// ---------------------------------------------------------------------------------------------------------------
// thumb cluster: [selector, landscape [right, bottom, size], portrait [right, bottom, size]] — centres in px from the corner, times --k
// ---------------------------------------------------------------------------------------------------------------
const PAD = [
  ['#vbAtk',                 [118, 82, 80],  [104, 90, 76]],
  ['#vbJump',                [41, 130, 54],  [37, 136, 50]],
  ['.xh-sl.dg',              [41, 41, 54],   [37, 41, 50]],
  ['.xh-sl[data-s=melee]',   [199, 60, 52],  [179, 70, 50]],
  ['.xh-sl[data-s=ranged]',  [188, 128, 52], [169, 132, 50]],
  ['.xh-sl[data-s=buff]',    [131, 165, 52], [116, 167, 50]],
  ['.xh-sl.pl',              [255, 104, 42], [116, 229, 42]],
  ['#vbLock',                [194, 199, 42], [176, 201, 42]],
  ['#vbDown',                [41, 187, 44],  [37, 191, 44]]
];
const padCss = n => PAD.map(p => { const [r, b, d] = p[n]; return `body.touch ${p[0]}{width:calc(var(--k)*${d}px);height:calc(var(--k)*${d}px);right:calc(var(--sr) + var(--k)*${r - d / 2}px);bottom:calc(var(--cb) + var(--k)*${b - d / 2}px)}`; }).join('');
const HIDE = 'body:is(.xh-modal,.xh-menu,.xt-panel,.xc-open,[data-xs=title],[data-xs=menu],[data-xs=dead])';
const LACQ = 'radial-gradient(circle at 38% 28%,rgba(78,58,42,.86),rgba(28,20,14,.8) 62%,rgba(14,10,7,.84))', RIM = '0 0 0 1px rgba(236,211,145,.82),0 0 0 3px rgba(18,12,8,.55),0 3px 10px rgba(0,0,0,.45),inset 0 0 0 3px rgba(0,0,0,.22)';

const CSS = `
body.touch{--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px);--k:1;--map:84px;--cb:var(--sb);--btn:44px;
  --tw:min(400px,calc(100vw - 2*(272px + max(var(--sl),var(--sr)))));--stk:84px;--bf:0px;
  --pw:min(380px,calc(100vw - 2*(max(var(--sl),var(--sr)) + var(--k)*233px)))}
#xt,#xt *,#xtMenu,#xtMenu *,#xtStack *{box-sizing:border-box}
#xt{position:fixed;inset:0;z-index:21;pointer-events:none;color:#f6efe0;font-family:${SERIF};-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#xt button{font-family:inherit}
#xhTL,#xhTR{display:none}
${HIDE} :is(#xt,#xt *,#vpad,#vpad *,#xpPrompt){visibility:hidden!important;pointer-events:none!important}
body.touch #xxMpTags{z-index:8}
body.touch #gcCredit{display:none!important}          /* licence text: last line of the 選單 panel */

/* ---- round lacquer buttons ---- */
.xt-b{position:relative;width:var(--btn);height:var(--btn);padding:0;border:0;border-radius:50%;background:${LACQ};box-shadow:${RIM};color:#ecd391;font:700 21px/var(--btn) ${KAI};text-align:center;pointer-events:auto;touch-action:none;transition:transform .1s,filter .1s}
.xt-b:active,.xt-b.dn{transform:scale(.92);filter:brightness(1.45)}
.xt-b.dot::after{content:'';position:absolute;right:1px;top:1px;width:10px;height:10px;border-radius:50%;background:#e8472f;box-shadow:0 0 0 1.5px #1a120c,0 0 7px #ff8a70}

/* ---- top left: minimap, time, 選單, one quest line ---- */
body.touch #xt #xhMapW{position:absolute;left:calc(var(--sl) + 12px);top:calc(var(--st) + 12px);width:var(--map);height:var(--map);touch-action:none}
#xt #xhMap{box-shadow:0 0 0 1.5px #d8b566,0 0 0 4px rgba(18,12,8,.6),0 4px 14px rgba(0,0,0,.4)}
#xt #xhMapW::after{top:-9px;width:16px;height:16px;border-radius:50%;font-size:10px;line-height:16px}
#xt #xhClock{position:absolute;left:calc(var(--sl) + 12px);top:calc(var(--st) + 16px + var(--map));width:var(--map);margin:0;padding:0;justify-content:center;gap:3px;background:none;font-size:11px;letter-spacing:0;line-height:16px;text-shadow:0 1px 2px #000,0 0 4px #000}
#xt #xhClock svg{width:12px;height:12px}
#xtMenuB{position:absolute;left:calc(var(--sl) + 12px + var(--map) + 14px);top:calc(var(--st) + 8px)}
#xtMenuB i{position:absolute;left:12px;right:12px;height:2px;border-radius:2px;background:#ecd391}#xtMenuB i:nth-child(1){top:15px}#xtMenuB i:nth-child(2){top:21px}#xtMenuB i:nth-child(3){top:27px}
#xt #xhQuest{position:absolute;left:calc(var(--sl) + 10px);top:calc(var(--st) + 36px + var(--map));width:auto;max-width:min(250px,calc(50vw - 150px - var(--sl)*.5));height:30px;margin:0;padding:0 12px 0 6px;align-items:center;gap:7px;pointer-events:auto;touch-action:none;opacity:1;
  background:linear-gradient(90deg,rgba(18,12,8,.66),rgba(18,12,8,.42) 70%,rgba(18,12,8,0));border-radius:15px 0 0 15px;white-space:nowrap}
#xt #xhQuest .xh-seal{margin:0;font-size:12px;border-radius:50%}
#xt #xhQuest>div{display:flex;align-items:baseline;gap:6px;min-width:0;overflow:hidden}
#xt #xhQuest b{display:none}                                        /* the chapter title is in the 選單 panel */
#xt #xhQuest em{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0;font-size:12.5px;letter-spacing:.02em}
#xt #xhQuest i{flex:none;margin:0;font-size:10.5px;letter-spacing:0;color:#ecd391}
body.touch #xxPartyHud{left:calc(var(--sl) + 12px);top:calc(var(--st) + 70px + var(--map));max-width:min(230px,calc(50vw - 150px));min-width:0;padding:0;border:0;background:none;pointer-events:none;font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 2px #000,0 0 4px #000}
body.touch #xxPartyHud>div{display:inline;margin-right:5px}
${HIDE} #xxPartyHud{display:none!important}

/* ---- top right: the five most used entries; under them 仙／武 and the active effects ---- */
#xtTop{position:absolute;right:calc(var(--sr) + 10px);top:calc(var(--st) + 8px);display:flex;gap:8px}
#xtSide{position:absolute;right:calc(var(--sr) + 10px);top:calc(var(--st) + 62px);width:252px;display:flex;flex-direction:row-reverse;align-items:flex-start;gap:8px}
#xtWay{position:relative;flex:none;display:none;height:26px;padding:0 3px;border:0;border-radius:13px;background:rgba(18,12,8,.66);box-shadow:0 0 0 1px rgba(236,211,145,.6);pointer-events:auto;touch-action:none}
#xtWay.on{display:flex;align-items:center}
#xtWay::after{content:'';position:absolute;inset:-7px -6px -8px}
#xtWay b{width:22px;height:20px;border-radius:10px;font:700 13px/20px ${KAI};color:rgba(246,239,224,.5);text-align:center}
#xtWay b.on.i{background:linear-gradient(#8565d8,#5a41a8);color:#fff}#xtWay b.on.m{background:linear-gradient(#c24634,#8c2a1e);color:#fff3da}
#xt #xhBuffs{flex:1;min-width:0;max-width:none;min-height:0;padding:0;margin:0;flex-direction:row-reverse;gap:14px 6px;align-content:flex-start}
#xt .xh-bf{width:25px;height:25px;border-width:1.5px;font-size:12.5px;line-height:22px}
#xt .xh-bf:nth-child(n+13){display:none}
#xt .xh-bf em{bottom:-10px;font-size:9.5px}

/* ---- top centre: boss or target; #xtStack = everything that comes and goes, in one column under it ---- */
body.touch #xhTg{top:calc(var(--st) + 8px);width:var(--tw);margin:0;transform:translate(-50%,-8px);padding:5px 14px 8px}
body.touch #xhTg.on{transform:translate(-50%,0)}
body.touch #xhTg .t{gap:5px;margin-bottom:4px;font-size:13px;letter-spacing:.04em}
body.touch #xhTg .t .xh-chip{height:16px;padding:0 5px;font-size:10px;line-height:16px;letter-spacing:0;flex:none}
@media (max-width:900px) and (orientation:landscape){body.touch #xhTg{padding:5px 10px 8px}body.touch #xhTg .t{gap:4px}body.touch #xhTg .t .eli{display:none!important}body.touch #xhTg .t .lv{padding:0 3px;font-size:9.5px}}      /* the name of an elite already says so */
body.touch #xhTg .t .lk{width:1em;overflow:hidden;flex:none;letter-spacing:0}
body.touch #xhTg .xh-bar{height:11px}body.touch #xhTg .xh-bar span{font-size:10px}
body.touch :is(#xhTg,#xhBoss) .st{margin-top:4px;gap:5px}body.touch :is(#xhTg,#xhBoss) .xh-st{width:19px;height:19px;font-size:10px;line-height:16px}
body.touch #xhBoss{top:calc(var(--st) + 6px);width:var(--tw)}
body.touch #xhBoss .ti{display:none}
body.touch #xhBoss .nm{display:flex;align-items:center;justify-content:center;gap:5px;font-size:17px;line-height:1.3;letter-spacing:.1em;text-indent:0;white-space:nowrap}
body.touch #xhBoss .nm small{font-size:10.5px;letter-spacing:0;margin:0;overflow:hidden;text-overflow:ellipsis}body.touch #xhBoss .ph{margin:0;gap:4px;flex:none}
body.touch #xhBoss .bw{padding:0 12px;margin-top:2px}body.touch #xhBoss .xh-bar{height:12px}
body.touch #xhStep{top:calc(var(--st) + 8px);min-width:0;width:var(--tw);padding:4px 10px 7px}body.touch #xhStep b{font-size:12.5px;letter-spacing:.06em;text-indent:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#xtStack{position:fixed;left:50%;top:calc(var(--st) + var(--stk));transform:translateX(-50%);z-index:34;width:var(--sw);max-height:var(--sh);--sw:max(220px,calc(100vw - 2*(262px + max(var(--sl),var(--sr)))));--sh:calc(100vh - 292px - var(--st) - var(--sb));
  display:flex;flex-direction:column;align-items:center;gap:6px;overflow:hidden;pointer-events:none;color:#f6efe0;font-family:${SERIF};-webkit-user-select:none;user-select:none}
@supports (height:100dvh){#xtStack{--sh:calc(100dvh - 292px - var(--st) - var(--sb))}}
/* landscape: messages go under the quest line, clear of the target and the names over the mobs (portrait and panels: in the stack) */
#xtFeed{position:fixed;left:calc(var(--sl) + 12px);top:calc(var(--st) + 72px + var(--map));width:min(250px,calc(50vw - 150px - var(--sl)*.5));z-index:20;overflow:hidden;pointer-events:none;color:#f6efe0;font-family:${SERIF}}
body.touch:has(#xxPartyHud) #xtFeed{top:calc(var(--st) + 90px + var(--map))}
#xtFeed #xhToasts{position:static!important;transform:none!important;display:flex;flex-direction:column;align-items:flex-start;gap:3px;width:auto;max-width:100%;margin:0}
#xtFeed .xh-toast{max-width:100%;padding:2px 9px 3px 8px;font-size:11.5px;line-height:1.35;letter-spacing:0;white-space:normal;text-align:left;color:#fff3da;background:linear-gradient(90deg,rgba(18,12,8,.74),rgba(18,12,8,.5));border:0;border-left:2px solid var(--cin,#b23a2c);border-radius:2px;box-shadow:none;text-shadow:0 1px 2px #000}
#xtFeed .xh-toast:nth-last-child(n+3){display:none}
#xtStack>*{position:static!important;transform:none!important;flex:none;max-width:100%!important;margin:0!important}
#xtStack :is(button,[data-a]){pointer-events:auto;touch-action:none}
${HIDE} #xtStack>:not(#xhToasts){display:none!important}
body[data-xs=title] #xtStack{display:none!important}
body:is(.xh-modal,.xh-menu,.xt-panel) #xtStack{top:calc(var(--st) + 8px);width:min(420px,60vw)}
#xtStack #xhToasts{order:0;flex-direction:column;gap:4px;width:auto}
#xtStack #xhToasts:empty{display:none}
#xtStack .xh-toast{max-width:100%;padding:3px 12px 4px 10px;font-size:12px;line-height:1.35;letter-spacing:.03em;color:#fff3da;background:rgba(18,12,8,.78);border:0;border-left:2px solid var(--cin);border-radius:2px;box-shadow:0 0 0 1px rgba(236,211,145,.35);text-shadow:0 1px 2px #000}
#xtStack .xh-toast:nth-last-child(n+3){display:none}                 /* the two newest only */
#xtStack .xt-nofit{visibility:hidden}            /* a line that would be cut in half waits (see fit) */
#xtStack #xhBanner{order:-1;display:none;position:relative!important;left:0;top:0;min-width:0;width:max-content;padding:8px 34px 11px}#xtStack #xhBanner.on{display:block}
#xtStack #xhBanner .tt{font-size:22px;letter-spacing:.2em;text-indent:.2em}#xtStack #xhBanner .ss{font-size:11px;letter-spacing:.08em;text-indent:.08em}
body:has(#xhRealm.on) #xhBanner{opacity:0!important}
#xtStack #mjBar{order:2;gap:4px 8px;flex-wrap:wrap;justify-content:center;padding:4px 10px;font-size:12px}#xtStack #mjBar button{min-height:32px;padding:3px 14px}
#xtStack #xxBondStop{order:2;min-height:36px}
#xtStack #xhHint{order:3;display:none;padding:6px 10px 7px 8px;gap:7px;font-size:12px;line-height:1.45;letter-spacing:0;opacity:.92}#xtStack #xhHint.on{display:flex}
#xtStack #xhHint .xh-seal{font-size:12px;margin-top:1px}#xtStack #xhHint .bd b{display:inline;font-size:12.5px;letter-spacing:.06em;margin-right:6px}#xtStack #xhHint .bd br{display:none}
#xtStack #xhHint .sk{margin:0 0 0 8px;padding:4px 2px;font-size:11px}
body:has(#xhBanner.on) #xtStack #xhHint{display:none}
#xtStack #xxAuraHud{order:4;width:auto;padding:4px 10px;font-size:11px;line-height:1.4}#xtStack #xxAuraHud .ah-sub,#xtStack #xxAuraHud .ah-row:nth-child(n+2){display:none}#xtStack #xxAuraHud .ah-list{margin-top:2px;padding-top:2px}
#xtStack #xhFps{order:5}
#xtStack #xhGpu{order:6}

/* ---- bottom centre: 氣血 with 內力 / 靈力 and the 修為 hairline ---- */
#xt #xhPF{position:absolute;left:50%;bottom:calc(var(--sb) + 10px);transform:translateX(-50%);width:var(--pw);padding:0;background:none;pointer-events:none;display:block;filter:none}
#xt #xhPF :is(.rl,.nm,.sub,.t2,#xhMenuBadge,.xp em){display:none!important}
#xt #xhPF .m{width:100%;display:grid;grid-template-columns:auto 1fr 1fr;gap:3px 6px;align-items:center}
#xt #xhPF .t{grid-column:1;grid-row:1}
#xt #xhPF .t .lv{min-width:40px;height:18px;padding:0 6px;border-radius:9px;background:rgba(18,12,8,.75);box-shadow:0 0 0 1px rgba(236,211,145,.8);color:#ecd391;font-size:11.5px;line-height:18px;letter-spacing:0;text-align:center}
#xt #xhPF .xh-bar{width:100%;margin:0;border-radius:8px;border-color:rgba(236,211,145,.55)}
#xt #xhPF .hp{grid-column:2/-1;grid-row:1;height:15px;box-shadow:0 0 0 2px rgba(18,12,8,.45),inset 0 1px 3px rgba(0,0,0,.7)}
#xt #xhPF .hp b{display:none}#xt #xhPF .hp span{right:0;left:0;text-align:center;font-size:11px}
#xt #xhPF .mp{grid-column:1/-1;grid-row:2;height:11px}#xt #xhPF .sp{grid-column:3;grid-row:2;height:11px}
#xt #xhPF .m:has(.sp:not([style*="none"])){grid-template-columns:auto calc(50% - 26px) 1fr}
#xt #xhPF .m:has(.sp:not([style*="none"])) .mp{grid-column:1/3}
#xt #xhPF :is(.mp,.sp) b{left:6px;font-size:8.5px;letter-spacing:0;margin:0}#xt #xhPF :is(.mp,.sp) span{right:6px;font-size:8.5px;margin:0}
#xt #xhPF .xp{grid-column:1/-1;height:2px;margin:0}#xt #xhPF .xp .xh-bar{height:2px;border:0;border-radius:1px;background:rgba(12,9,6,.55)}

/* ---- thumb pad ---- */
body.touch #vbtns{inset:0;width:auto;height:auto;right:0;bottom:0}
body.touch #xhSB{position:static;display:block;width:0;height:0;max-width:none;padding:0;background:none}
body.touch #xhSB .sep{display:none}
body.touch #vbDodge{display:none}      /* the 閃 slot of the skill bar is the one with the cooldown */
body.touch .xh-sl{position:absolute}body.touch .xh-sl .ky{display:none}
body.xx-game.touch .vbtn{border:0;background:${LACQ};box-shadow:${RIM};color:#f8edd2;font:700 calc(var(--k)*21px)/1 ${KAI};-webkit-backdrop-filter:none;backdrop-filter:none;text-shadow:0 1px 3px #000}
body.xx-game.touch .vbtn.on{background:radial-gradient(circle at 40% 30%,#d8604a,#7a2217);color:#fff}
body.xx-game.touch #vbAtk{font-size:calc(var(--k)*36px);background:radial-gradient(circle at 38% 28%,rgba(158,62,44,.92),rgba(84,26,18,.88) 60%,rgba(38,13,9,.9));box-shadow:0 0 0 1.5px #ecd391,0 0 0 5px rgba(18,12,8,.5),0 0 0 6px rgba(236,211,145,.32),0 4px 14px rgba(0,0,0,.5),inset 0 0 14px rgba(0,0,0,.35)}
body.xx-game.touch #vbAtk.on{filter:brightness(1.35)}
body.xx-game.touch #vbLock{font-size:calc(var(--k)*17px)}
body.xx-game.touch #vbDown{display:none;font-size:calc(var(--k)*18px);opacity:1!important}body.xx-game.touch.xt-fly #vbDown{display:flex}
body.touch .xh-sl :is(.ic,.cd,.rg){border-radius:50%}
body.touch .xh-sl .ic{box-shadow:${RIM};background-size:112%;background-position:center}
body.touch .xh-sl:is(.dg,.pl) .ic{display:flex;align-items:center;justify-content:center;line-height:1;background:${LACQ};box-shadow:${RIM};color:#f8edd2;text-shadow:0 1px 3px #000;font-weight:700;font-size:calc(var(--k)*21px)}
body.touch .xh-sl.pl .ic{font-size:calc(var(--k)*17px);color:#bff0cc}
body.touch .xh-sl.emp .ic{background:rgba(18,12,8,.45);box-shadow:0 0 0 1px rgba(236,211,145,.4)}
body.touch .xh-sl .cd{inset:0}
body.touch .xh-sl .cd::after{content:'';position:absolute;inset:-1px;border-radius:50%;background:conic-gradient(#f4dc9a calc(100% - var(--p,0%)),rgba(18,12,8,.6) 0);-webkit-mask:radial-gradient(closest-side,transparent calc(100% - 3.5px),#000 calc(100% - 3px));mask:radial-gradient(closest-side,transparent calc(100% - 3.5px),#000 calc(100% - 3px))}
body.touch .xh-sl .tx{font-size:calc(var(--k)*18px)}body.touch .xh-sl:is(.dg,.pl) .tx{font-size:calc(var(--k)*15px)}
body.touch .xh-sl.cdon:is(.dg,.pl) .ic{color:rgba(248,237,210,.25);text-shadow:none}
body.touch .xh-sl.cdon:not(.dg,.pl) .ic{filter:brightness(.42)}      /* the seconds read against a dark icon */
body.touch .xh-sl .co{right:50%;top:auto;bottom:-3px;transform:translateX(50%);padding:1px 5px;border-radius:7px;background:rgba(18,12,8,.82);box-shadow:0 0 0 1px rgba(236,211,145,.35);font-size:9.5px;line-height:1.1}
body.touch .xh-sl .co:empty{display:none}
body.touch .xh-sl.pl .co{right:50%;top:auto;padding:1px 5px;box-shadow:0 0 0 1px rgba(236,211,145,.35);color:#dff5e4}
body.touch .xh-sl[data-s=melee]::before,body.touch .xh-sl[data-s=ranged]::before,body.touch .xh-sl[data-s=buff]::before{left:-2px;top:-2px;min-width:16px;height:16px;padding:0 1px;font-size:10px;line-height:14px}
body.touch #vjZone{width:42vw;height:58vh;height:58dvh}
body.xx-game.touch #vjHint{left:calc(var(--sl) + 34px);bottom:calc(var(--sb) + var(--ring));width:calc(var(--k)*108px);height:calc(var(--k)*108px);border:1px solid rgba(236,211,145,.4);background:radial-gradient(circle,rgba(236,211,145,.16) 0 17%,rgba(236,211,145,.34) 17.5% 19%,rgba(18,12,8,.16) 19.5%);box-shadow:0 0 0 3px rgba(18,12,8,.14),inset 0 0 0 5px rgba(18,12,8,.1);font-size:0;color:transparent}
body.xx-game.touch #vjBase{width:calc(110px + 24px);height:calc(110px + 24px);margin:-67px 0 0 -67px;border:1.5px solid rgba(236,211,145,.6);background:radial-gradient(circle,rgba(18,12,8,.12) 40%,rgba(18,12,8,.42));box-shadow:0 0 0 3px rgba(18,12,8,.25)}
body.xx-game.touch #vjKnob{background:radial-gradient(circle at 40% 32%,#fff6df,#d9bf83 70%,#a98a4a);box-shadow:0 0 0 1px rgba(18,12,8,.6),0 3px 10px rgba(0,0,0,.45)}

/* ---- the one interaction prompt (#xhPrompt = progress lines and timed calls; it takes the same place) ---- */
body.touch #xt #xhPrompt,body.touch #xpPrompt{left:auto;right:calc(var(--sr) + var(--k)*226px);bottom:calc(var(--sb) + var(--k)*144px);transform:none;z-index:22;max-width:calc(50vw - var(--k)*150px);min-width:88px;height:44px;padding:0 18px 0 8px;display:flex;align-items:center;gap:8px;overflow:hidden;
  border:0;border-radius:22px;background:linear-gradient(90deg,rgba(30,21,14,.9),rgba(30,21,14,.72));box-shadow:0 0 0 1px rgba(236,211,145,.85),0 0 0 3px rgba(18,12,8,.45),0 4px 14px rgba(0,0,0,.4);color:#fff3da;font:700 15px/1.15 ${SERIF};letter-spacing:.04em;text-shadow:0 1px 2px #000;touch-action:none;white-space:nowrap;text-overflow:ellipsis}
body.touch #xpPrompt:not(.on),body.touch #xt #xhPrompt:not(.on){visibility:hidden;pointer-events:none}
body.touch #xt #xhPrompt.on{pointer-events:auto;padding-left:18px}
body.touch #xpPrompt::before{content:'應';flex:none;width:30px;height:30px;border-radius:50%;background:var(--cin);box-shadow:inset 0 0 0 1px rgba(255,235,200,.6);font:700 16px/30px ${KAI};text-align:center;color:#fff3da}
body:has(#xhPrompt.on) #xpPrompt{visibility:hidden!important;pointer-events:none!important}

/* ---- online chat corner ---- */
#xtChat{position:absolute;left:calc(var(--sl) + 10px);bottom:calc(var(--sb) + 8px);display:none;align-items:center;gap:8px;max-width:calc(50vw - var(--pw)/2 - 20px - var(--sl))}
#xtChat.on{display:flex}
#xtChat .xt-b{--btn:40px;flex:none;font-size:18px}
#xtChat div{min-width:0;font:500 11px/1.4 ${SERIF};color:#fff6e2;text-shadow:0 1px 2px #000,0 0 4px #000}
#xtChat p{margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#xtChat p b{color:#9fdcff;font-weight:600}#xtChat p.s{color:#e6d3a0}#xtChat p.me b{color:#a9efb4}

/* ---- 選單: full-height panel, tap outside closes ---- */
#xtMenu{position:fixed;inset:0;z-index:31;display:none;background:rgba(10,7,5,.46);touch-action:none}
body.xh-menu #xtMenu{display:block}
#xtMenu #xhQuickMenu.on{position:absolute;left:0;top:0;bottom:0;width:min(640px,calc(100vw - 88px - var(--sr)));margin:0;padding:calc(var(--st) + 10px) 16px calc(var(--sb) + 10px) calc(var(--sl) + 18px);display:grid;grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:min-content;align-content:start;gap:8px;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;
  border:0;border-radius:0;box-shadow:1px 0 0 rgba(236,211,145,.7),4px 0 0 rgba(18,12,8,.6),12px 0 40px rgba(0,0,0,.5);background:linear-gradient(180deg,rgba(38,27,19,.97),rgba(20,14,10,.97));-webkit-backdrop-filter:none;backdrop-filter:none;font-family:${SERIF};color:#f6efe0;animation:xtIn .2s ease-out}
@keyframes xtIn{from{transform:translateX(-24px);opacity:0}}
#xtMenu .xt-hd{grid-column:1/-1;display:flex;align-items:center;gap:12px;min-height:46px;padding-right:54px}
#xtMenu .xt-hd .xh-seal{font-size:25px;border-radius:50%}
#xtMenu .xt-hd b{display:block;font:700 18px/1.25 ${KAI};letter-spacing:.12em;color:#ecd391}#xtMenu .xt-hd span.r2{font:500 12px/1.35 ${SERIF};color:#e6d9bf}
#xtMenu .xt-x{position:absolute;right:14px;top:calc(var(--st) + 10px);font:400 19px/1 ${SERIF};z-index:2;display:flex;align-items:center;justify-content:center;padding:0}
#xtMenu #xhQuickMenu.on #xhQMInfo{grid-column:1/-1;padding:6px 0 8px;border-top:1px solid rgba(236,211,145,.28);border-bottom:1px solid rgba(236,211,145,.28);margin:0 0 2px;font-size:12px;display:grid;grid-template-columns:1fr 1fr;gap:4px 18px}
#xtMenu #xhQuickMenu.on #xhQMInfo .r{display:flex;flex-wrap:wrap;gap:2px 14px;color:#ecd391;font-weight:600;align-content:start}
#xtMenu #xhQuickMenu.on #xhQMInfo .q{display:block;grid-row:1/3;grid-column:2;white-space:pre-line}#xhQMInfo .q b{color:#ecd391;margin-right:6px}#xhQMInfo .q em{font-style:normal;opacity:.92}#xhQMInfo .q i{font-style:normal;opacity:.7;margin-left:6px}
#xtMenu #xhQMInfo .g{padding:2px 0}
#xtMenu #xhQuickMenu>button:not(.xt-x){min-height:max(56px,min(78px,15vh));padding:7px 2px 6px;gap:4px;border-radius:6px;border:0;background:linear-gradient(180deg,rgba(255,240,208,.09),rgba(255,240,208,.03));box-shadow:inset 0 0 0 1px rgba(236,211,145,.32);touch-action:manipulation}
#xtMenu #xhQuickMenu>button:not(.xt-x):active{background:rgba(178,58,44,.7)}
#xtMenu #xhQuickMenu>button b{font-size:23px}#xtMenu #xhQuickMenu>button span{font-size:12px;letter-spacing:.04em}#xtMenu #xhQuickMenu>button i{display:none}
#xtMenu #xhQuickMenu>button.dot::after{right:8px;top:7px;width:9px;height:9px}
#xtCredit{grid-column:1/-1;padding-top:4px;font:400 10.5px/1.45 sans-serif;color:rgba(246,239,224,.68);-webkit-user-select:text;user-select:text}

/* ---- 行囊 (86-equip-ui.js) on a phone held sideways: hero and slots left, detail and items right; the stock layout left the items below the fold ---- */
body.touch #xxEq .x{width:44px;height:44px}
@media (orientation:landscape) and (max-height:520px){
  body.touch #xxEq .eq{width:100vw;height:100vh;height:100dvh;padding:0 var(--sr) 0 var(--sl);border:0;border-radius:0;display:grid;grid-template-columns:minmax(300px,43%) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);overflow:hidden;background:linear-gradient(90deg,rgba(246,239,222,.4) 0,rgba(246,239,222,.06) 40%,rgba(246,239,222,0) 44%)}
  body.touch #xxEq .hd{grid-column:1/-1;grid-row:1;padding:4px 8px 4px 14px;background:linear-gradient(180deg,rgba(246,239,222,.94),rgba(240,231,210,.86))}body.touch #xxEq .seal{width:32px;height:32px;font-size:19px}body.touch #xxEq .ttl{font-size:19px}
  body.touch #xxEq .pw{grid-column:1;grid-row:2;font-size:14px;padding:3px 0 0}body.touch #xxEq .pw b{font-size:17px}body.touch #xxEq .pw .sets{max-height:34px;overflow-y:auto;font-size:10.5px}
  body.touch #xxEq .top{grid-column:1;grid-row:3;min-height:0;height:100%;padding:2px 10px 6px;gap:4px}
  body.touch #xxEq .col{gap:5px}body.touch #xxEq .sl{width:46px;height:46px}body.touch #xxEq .sl .c{font-size:16px}body.touch #xxEq .sl .n{font-size:9px;margin-top:2px;max-width:42px}
  body.touch #xxEq .fig .nm{font-size:14px;margin:0}body.touch #xxEq .fig .rl{font-size:10.5px}body.touch #xxEq .fig .hint{display:none}body.touch #xxEq .fig svg{height:150px}
  body.touch #xxEq .bot{grid-column:2;grid-row:2/4;min-width:0;min-height:0;border-top:0;border-left:1px solid #8a6a32}
  body.touch #xxEq .dt{flex:none;margin:4px 10px 0;min-height:44px;max-height:34vh;padding:6px 6px}body.touch #xxEq .tabs{padding:6px 10px 4px}body.touch #xxEq .tab{padding:8px 0}body.touch #xxEq .flt{padding:0 10px 5px}body.touch #xxEq .grid{padding:4px 10px 12px;grid-template-columns:repeat(auto-fill,minmax(58px,1fr))}
}

/* ---- other panels: nothing of them may leave a phone screen ---- */
body.touch #xxMpPanel{right:auto;left:50%;bottom:auto;top:calc(var(--st) + 8px);transform:translateX(-50%);width:min(460px,calc(100vw - 16px));max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px - var(--st) - var(--sb))}
body.touch #xxMpPanel .mp-hdr{flex:none}body.touch #xxMpPanel .mp-bd{overflow-y:auto;overscroll-behavior:contain;min-height:0}body.touch #xxMpPanel :is(input,button.mp-btn){min-height:36px;font-size:13px}body.touch #xxMpClose{min-width:44px;font-size:18px!important}body.touch #xxMpPanel .mp-chat{flex:none}
@media (orientation:landscape) and (max-height:520px) and (max-width:760px){body.touch .bk-body{grid-template-columns:150px minmax(0,1fr);grid-template-rows:minmax(0,1fr)}body.touch .bk-tabs{display:block;overflow:hidden auto;border-bottom:0;border-right:1px solid rgba(90,70,40,.22)}body.touch .bk-tab{width:100%}}

body.touch :is(.xh-x,#xxYh .x){width:44px;height:44px;font-size:22px}body.touch .xh-x{top:4px;right:4px}
body.touch :is(#xxCraft .cr-x,#xxFarmPanel [data-act=close],#scClose,#qzMap .qz-close,#xxSaga header button,#xxDan [data-x],#xxGm .gm-h button){min-width:56px;min-height:44px;font-size:14px}
body.touch #xhTalk .tk-ch .xh-btn{min-height:44px}body.touch #xhTalk .tk-ch .xh-btn .k{display:none}
body.touch #xhTalk .tk-ch .xh-btn{padding-left:14px}
@media (orientation:landscape) and (max-width:760px){body.touch #xhTalk{padding:12px 16px calc(14px + var(--sb)) 74px;max-height:86vh}body.touch #xhTalk .tk-ch{margin-top:8px}body.touch #xhTalk .tk-ch .xh-btn:not(.leave){flex:1 1 200px}body.touch #xhTalk .tk-tx{line-height:1.7;min-height:1.7em}}
body.touch .bk-tab{letter-spacing:0;gap:4px;min-height:36px}
body.touch #xxFarmPanel [data-act=close]{white-space:nowrap}
@media (orientation:landscape) and (max-height:520px){body.touch #xxCraft .cr-box{max-height:calc(100vh - 12px);max-height:calc(100dvh - 12px)}body.touch #xxCraft .cr-body{min-height:0;max-height:none;flex:1 1 auto}body.touch #xxCraft .cr-hdr{padding:6px 14px}body.touch #xxFarmPanel{max-height:calc(100vh - 12px);max-height:calc(100dvh - 12px)}}      /* the 開爐 button was below the box edge */
@media (max-width:480px){body.touch #xxFarmPanel .fm-hdr{flex-wrap:wrap}body.touch #xxFarmPanel .fm-hdr h3{flex:1 1 100%}body.touch #xxFarmPanel .fm-hdr>div{flex:1 1 100%}body.touch #xxFarmPanel [data-act=close]{margin-left:auto}body.touch #xxFarmPanel .fm-hdr :is(span,button){white-space:nowrap}}
@media (max-width:760px){body.touch #xhBook .bk-close{width:44px;height:44px}}
@media (orientation:portrait) and (max-width:760px){      /* 青州: the map was squeezed into a strip beside its details */
  body.touch #qzBox{width:calc(100vw - 16px);height:min(760px,calc(100vh - 24px));height:min(760px,calc(100dvh - 24px - var(--st) - var(--sb)));grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
  body.touch #qzCv{flex:none;height:auto;aspect-ratio:760/580}body.touch #qzSide{border-left:0;border-top:1px solid rgba(140,122,91,.35)}
}
@media (orientation:landscape) and (max-height:520px){body.touch #qzBox{width:calc(100vw - 16px - var(--sl) - var(--sr));height:calc(100vh - 12px);height:calc(100dvh - 12px);grid-template-columns:minmax(0,1fr) 250px}body.touch #qzHdr{padding:3px 8px 3px 14px}body.touch :is(#qzHdr span:first-child){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
#xtStack #xhHint .sk{position:relative}#xtStack #xhHint .sk::after{content:'';position:absolute;inset:-10px -14px}
#xtStack #xhHint :is(.lo,.no){min-height:40px;margin:5px 8px 0 0;padding:6px 14px;font-size:13px}#xtStack #xhHint :is(.lo,.no)::after{inset:-3px -3px}

/* ---- landscape sizes ---- */
@media (orientation:landscape){#xt #xhBuffs{max-height:var(--bfh,none);overflow:hidden}}
@media (orientation:landscape) and (max-height:340px){body.touch #xhTg .t .lv{display:none}}
@media (orientation:landscape) and (max-width:760px){body.touch #xhBoss .nm{font-size:14px;letter-spacing:0;gap:2px}body.touch #xhBoss .ph{gap:2px}body.touch #xhTg .t{font-size:12px;letter-spacing:0;gap:3px}body.touch #xhTg .t .lv{padding:0 2px;font-size:9px}}
@media (orientation:landscape){${padCss(1)}body.touch{--ring:52px}}
@media (orientation:landscape) and (min-height:400px){body.touch{--k:1.08;--map:92px}#xtStack{--sh:calc(100vh - 306px - var(--st) - var(--sb))}@supports (height:100dvh){#xtStack{--sh:calc(100dvh - 306px - var(--st) - var(--sb))}}}
@media (orientation:landscape) and (min-height:450px){body.touch{--k:1.16;--map:100px}#xtStack{--sh:calc(100vh - 320px - var(--st) - var(--sb))}@supports (height:100dvh){#xtStack{--sh:calc(100dvh - 320px - var(--st) - var(--sb))}}}
@media (orientation:landscape) and (min-height:640px){body.touch{--k:1.34;--map:128px;--btn:50px;--tw:min(480px,calc(100vw - 2*(304px + max(var(--sl),var(--sr)))))}#xtSide{top:calc(var(--st) + 70px);width:282px}#xtStack{--sh:calc(100vh - 380px - var(--st) - var(--sb))}#xtMenuB i:nth-child(1){top:18px}#xtMenuB i:nth-child(2){top:24px}#xtMenuB i:nth-child(3){top:30px}#xtMenuB i{left:15px;right:15px}}
/* ---- portrait: same groups; the bars run along the bottom, the pad and the stick stand above them ---- */
@media (orientation:portrait){${padCss(2)}
  body.touch{--map:74px;--btn:40px;--cb:calc(var(--sb) + 48px);--ring:112px;--tw:min(340px,calc(100vw - 40px));--stk:calc(212px + var(--bf));--pw:min(420px,calc(100vw - 24px - var(--sl) - var(--sr)))}
  #xtMenuB{left:calc(var(--sl) + 98px);top:calc(var(--st) + 56px)}#xtMenuB i{left:11px;right:11px}#xtMenuB i:nth-child(1){top:13px}#xtMenuB i:nth-child(2){top:19px}#xtMenuB i:nth-child(3){top:25px}
  .xt-b{font-size:19px}
  #xtSide{top:calc(var(--st) + 58px);width:min(224px,calc(100vw - 158px - var(--sl) - var(--sr)))}
  #xt #xhQuest{top:calc(var(--st) + 34px + var(--map) + var(--bf));max-width:min(300px,calc(100vw - 24px))}
  body.touch #xxPartyHud{top:calc(var(--st) + 68px + var(--map) + var(--bf));max-width:calc(50vw - 20px)}
  body.touch #xhTg{top:calc(var(--st) + 142px + var(--bf))}body.touch #xhBoss,body.touch #xhStep{top:calc(var(--st) + 140px + var(--bf))}
  body.touch:has(#xxPartyHud.on){--pt:16px}body.touch:has(#xxPartyHud.on) :is(#xhTg,#xhBoss,#xhStep){margin-top:16px}
  #xtStack{--sw:calc(100vw - 32px);--sh:calc(100vh - 620px - var(--bf) - var(--st) - var(--sb));min-height:0;margin-top:var(--pt,0px)}
  @supports (height:100dvh){#xtStack{--sh:calc(100dvh - 620px - var(--bf) - var(--st) - var(--sb))}}
  body.touch #xt #xhPrompt,body.touch #xpPrompt{right:calc(var(--sr) + 14px);bottom:calc(var(--cb) + 258px);max-width:calc(62vw)}
  #xtChat{bottom:calc(var(--sb) + 56px);max-width:calc(100vw - 90px - var(--sl) - var(--sr))}
  #xtMenu #xhQuickMenu.on{right:0;bottom:auto;width:auto;max-height:calc(100vh - 72px);max-height:calc(100dvh - 72px);grid-template-columns:repeat(4,minmax(0,1fr));padding:calc(var(--st) + 10px) 14px 16px;box-shadow:0 1px 0 rgba(236,211,145,.7),0 4px 0 rgba(18,12,8,.6),0 12px 40px rgba(0,0,0,.5)}
  @keyframes xtIn{from{transform:translateY(-20px);opacity:0}}
  #xtMenu #xhQuickMenu.on #xhQMInfo{grid-template-columns:1fr}#xtMenu #xhQuickMenu.on #xhQMInfo .q{grid-row:auto;grid-column:auto}
  #xtMenu #xhQuickMenu>button:not(.xt-x){min-height:66px}
}
@media (orientation:portrait) and (min-width:600px){body.touch{--k:1.3;--map:110px;--btn:48px}#xtMenuB{left:calc(var(--sl) + 136px);top:calc(var(--st) + 66px)}#xtSide{top:calc(var(--st) + 66px)}body.touch #xhTg{top:calc(var(--st) + 178px + var(--bf))}body.touch #xhBoss,body.touch #xhStep{top:calc(var(--st) + 176px + var(--bf))}body.touch{--stk:calc(250px + var(--bf))}body.touch #xt #xhPrompt,body.touch #xpPrompt{bottom:calc(var(--cb) + 336px)}}
@media (max-height:399px) and (orientation:landscape){#xtMenu #xhQuickMenu>button:not(.xt-x){min-height:52px;gap:2px;padding:4px 2px}#xtMenu #xhQuickMenu>button b{font-size:20px}#xtMenu #xhQuickMenu.on{gap:6px}}
`;
el('style', null, null, D.head).textContent = CSS;

// ---------------------------------------------------------------------------------------------------------------
// DOM: adopt the live widgets
// ---------------------------------------------------------------------------------------------------------------
const xt = el('div', null, null, D.body); xt.id = 'xt';
const add = (html, id, cls, tag, parent) => { const e = el(tag || 'div', cls, html, parent || xt); e.id = id; if (tag === 'button') e.type = 'button'; return e; };
const mapW = $('#xhMapW'), quest = $('#xhQuest'), pf = $('#xhPF'), qm = $('#xhQuickMenu');
xt.append(mapW, $('#xhClock'));
const menuB = add('<i></i><i></i><i></i>', 'xtMenuB', 'xt-b', 'button'); menuB.setAttribute('aria-label', '選單');
xt.append(quest); quest.setAttribute('role', 'button');
const topRow = add('', 'xtTop'), TOPB = [];
for (const [id, ch, lbl] of [['bag', '囊', '行囊'], ['sheet', '人', '角色'], ['book', '技', '技能書'], ['map', '圖', '輿圖'], ['craft', '煉', '煉丹煉器']]) {
  const b = el('button', 'xt-b', ch, topRow), src = $('[data-qm=' + id + ']', qm); b.type = 'button'; b.dataset.k = id; b.setAttribute('aria-label', lbl); TOPB.push([b, src]);
}
const side = add('', 'xtSide'), way = add('<b class="i">仙</b><b class="m">武</b>', 'xtWay', null, 'button', side); way.setAttribute('aria-label', '主修：仙道／武道'); side.append($('#xhBuffs')); const bfBox = $('#xhBuffs');
pf.removeAttribute('tabindex'); pf.removeAttribute('role'); pf.title = '';
xt.append(pf, $('#xhSB'), $('#xhPrompt'));
const chat = add('<button type="button" class="xt-b" aria-label="聊天">語</button><div></div>', 'xtChat'), chatTx = $('div', chat);
{ const d = $('#vbDown'); if (d) d.textContent = '降'; }
const stack = el('div', null, null, D.body); stack.id = 'xtStack'; stack.append($('#xhToasts'), $('#xhBanner'), $('#xhHint'), $('#xhFps'));
const feed = el('div', null, null, D.body), tBox = $('#xhToasts'); feed.id = 'xtFeed';
const menu = el('div', null, null, D.body); menu.id = 'xtMenu'; menu.append(qm);
const head = el('div', 'xt-hd', '<span class="xh-seal"></span><div><b></b><span class="r2"></span></div>'), closeB = el('button', 'xt-b xt-x', '✕'); closeB.type = 'button'; closeB.setAttribute('aria-label', '關閉');
qm.prepend(head, closeB); { const s = el('button', null, '<b>探</b><span>探靈術</span>'); s.type = 'button'; s.dataset.k = 'scan'; const mm = $('[data-qm=mouse]', qm); qm.insertBefore(s, mm); if (mm) mm.style.display = 'none'; s.addEventListener('click', e => { e.stopPropagation(); XX.hud.setQuickMenu(false); if (XX.aura && XX.aura.scan) XX.aura.scan(); }); }      // only a key (V) elsewhere
const credit = el('div', null, null, qm); credit.id = 'xtCredit';

// ---------------------------------------------------------------------------------------------------------------
// taps. Browsers make no click for a second finger, so while the left thumb is on the stick a button that listens to 'click' would be dead:
// every tap target here answers to its own pointer. touchend is cancelled, so no late click can land on the panel that just opened under the finger.
// ---------------------------------------------------------------------------------------------------------------
const TAP = '.xt-b,#xhMapW,#xhQuest,#xtWay,#xhHint .sk,#mjBar button,#xxBondStop', downs = new Map();
const act = new Map([[menuB, () => XX.hud.setQuickMenu(true)], [quest, () => $('[data-qm=saga]', qm).click()], [way, cycleWay], [$('button', chat), () => { XX.mp.open(); const c = $('#xxMpPanel .mp-bd'); if (c) c.scrollTop = 1e5; }], [closeB, () => XX.hud.setQuickMenu(false)]]);
for (const [b, src] of TOPB) act.set(b, () => src.click());
function rel(id) { const d = downs.get(id); if (d) { d.classList.remove('dn'); downs.delete(id); } return d; }
D.addEventListener('pointerdown', e => { const t = e.target.closest && e.target.closest(TAP); if (t) { rel(e.pointerId); downs.set(e.pointerId, t); t.classList.add('dn'); } }, true);
addEventListener('pointerup', e => {
  const t = rel(e.pointerId); if (!t) return;
  const r = t.getBoundingClientRect(); if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 12) return;
  try { const f = act.get(t); if (f) f(); else t.click(); } catch (er) { XX.logErr('touchUi.tap', er); }
}, true);
addEventListener('pointercancel', e => rel(e.pointerId), true);
const eat = e => { if (e.cancelable) e.preventDefault(); };
for (const n of [xt, $('#vpad'), stack]) n.addEventListener('touchend', eat, { passive: false });
menu.addEventListener('touchend', e => { if (e.target === menu || closeB.contains(e.target)) eat(e); }, { passive: false });
D.addEventListener('touchend', e => { if (e.target.id === 'xpPrompt') eat(e); }, { passive: false });
for (const b of [menuB, quest, way, closeB, topRow, chat]) b.addEventListener('click', e => { e.stopPropagation(); if (e.detail === 0 && act.has(e.target)) act.get(e.target)(); });      // keyboard / switch access

// ---------------------------------------------------------------------------------------------------------------
// 仙／武: what a kill feeds (境界・主修); shown once 仙道 is open
// ---------------------------------------------------------------------------------------------------------------
const focus = () => { const R = XX.realm && XX.realm.ready ? XX.realm.state() : null; return R && R.i ? R.focus || 'm' : ''; };
function cycleWay() { const n = { m: 'i', i: 'mix', mix: 'm' }[focus()]; if (n && XX.realm.setFocus(n)) { XX.ui.toast('主修：' + { m: '武道為主', i: '仙道為主', mix: '仙武同修' }[n]); slow(); } }

// chat: the last two lines of the channel
const lines = [], esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
XX.on('mpMessage', m => {
  let h = ''; const p = m && m.p ? m.p.name || m.p.id : m && (m.name || m.id);
  if (!m) return; if (m.t === 'chat') h = '<p' + (XX.mp && m.id === XX.mp.id() ? ' class="me"' : '') + '><b>' + esc(p) + '</b>：' + esc(m.text) + '</p>';
  else if (m.t === 'join') h = '<p class="s">' + esc(p) + ' 踏入了此地</p>'; else if (m.t === 'leave') h = '<p class="s">' + esc(p) + ' 離開了此地</p>'; else return;
  lines.push(h); if (lines.length > 2) lines.shift(); chatTx.innerHTML = lines.join('');
});

// ---------------------------------------------------------------------------------------------------------------
// state: hide the controls and let go of every finger whenever something covers the game
// ---------------------------------------------------------------------------------------------------------------
const PANELS = '#xxMpPanel.on,#xxSocialPanel.on,#xxFarmPanel.on,#xxCraft.on,#qzMap.open,#xxGm.on,#xxYh.on,#xxDan.on,#xxSaga.on,#xxEq.on,#xxBag.on';
const body = D.body, free = () => { for (const id of [...downs.keys()]) rel(id); if (VPAD.reset) VPAD.reset(); };
let covered = false, fly = false, panel = false, fc = null, onl = null, lastT = 0, lastS = 0;
function place() { const h = !covered && innerWidth > innerHeight ? feed : stack; if (tBox.parentNode !== h) { h === stack ? stack.prepend(tBox) : h.append(tBox); for (const e of tBox.children) e.classList.remove('xt-nofit'); } }
function cover() { const c = body.classList, v = c.contains('xh-modal') || c.contains('xh-menu') || c.contains('xt-panel') || c.contains('xc-open') || XX.state !== 'play'; if (v !== covered) { covered = v; place(); if (v) free(); if (c.contains('xh-menu')) headRefresh(); } }
new MutationObserver(cover).observe(body, { attributes: true, attributeFilter: ['class', 'data-xs'] });
XX.on('state', cover);
addEventListener('orientationchange', free);
let wide = innerWidth > innerHeight; addEventListener('resize', () => { const w = innerWidth > innerHeight; if (w !== wide) { wide = w; free(); place(); } });      // the stick base would stay where the old layout had it
D.addEventListener('touchstart', () => { if (D.pointerLockElement) D.exitPointerLock(); }, { capture: true, passive: true });      // a mouse lock would send every tap to the canvas
function headRefresh() {
  const P = XX.player || {}, two = P.realm2Text || '';
  head.children[0].textContent = P.track2 ? '雙' : (P.realm || '凡')[0]; $('b', head).textContent = P.name || '無名修士';
  $('.r2', head).textContent = (P.realmText || (P.realm || '凡人') + '　' + (P.rlv != null ? P.rlv : P.lv || 1) + ' 級') + (two ? '　' + two : '') + '　' + $('.xp em', pf).textContent + (P.track2 ? '　' + $('.xp2 em', pf).textContent : '');
  const c = D.getElementById('gcCredit'); credit.textContent = c ? c.textContent : '';
}
function fit() {             // a toast or banner is shown whole or not at all
  const b = stack.getBoundingClientRect(); if (!stack.childElementCount) return;
  for (const e of [...(tBox.parentNode === stack ? tBox.children : []), $('#xhBanner'), $('#xhHint'), $('#mjBar'), $('#xxBondStop')]) if (e) e.classList.toggle('xt-nofit', e.offsetHeight > 0 && e.getBoundingClientRect().bottom > b.bottom + 2);
  const g = $('#xhGpu'); if (g) g.classList.toggle('xt-nofit', b.bottom - g.getBoundingClientRect().top < 24);
}
let bfN = -1;
function effectRows() {      // portrait has little room beside the minimap: every further row of effects moves what is below it
  let n = 0; for (const e of bfBox.children) if (e.classList.contains('on')) n++; const w = innerWidth, k = n * 1e4 + w; if (k === bfN) return; bfN = k;
  const cap = Math.max(1, Math.floor((side.clientWidth - (way.offsetWidth || -8) - 8 + 6) / 31)); const h = $('#vbLock').getBoundingClientRect().top - side.getBoundingClientRect().top - 6; if (h > 0) body.style.setProperty('--bfh', Math.max(1, Math.floor((h + 2) / 39)) * 39 - 2 + 'px'); else bfN = -1;      // landscape: only the rows that fit above 鎖
  body.style.setProperty('--bf', Math.max(0, Math.ceil(n / cap) - 1) * 39 + 'px');
}
function slow() {
  effectRows(); fit();
  for (const [b, src] of TOPB) b.classList.toggle('dot', src.classList.contains('dot'));
  let any = false; for (const s of qm.querySelectorAll('button.dot')) if (!TOPB.some(t => t[1] === s)) any = true; menuB.classList.toggle('dot', any);
  const f = focus(); if (f !== fc) { fc = f; way.classList.toggle('on', !!f); way.children[0].classList.toggle('on', f !== 'm'); way.children[1].classList.toggle('on', f !== 'i'); }
  const o = !!(XX.mp && XX.mp.online()); if (o !== onl) { onl = o; chat.classList.toggle('on', o); }
  for (const id of ['xhGpu', 'mjBar', 'xxBondStop', 'xxAuraHud']) { const e = D.getElementById(id); if (e && e.parentNode !== stack) stack.append(e); }      // made later by their own modules
}
function sync() {
  const t = performance.now(); if (t - lastT < 80) return; lastT = t;
  const v = !!(S0.player && S0.player.fly); if (v !== fly) { fly = v; body.classList.toggle('xt-fly', v); if (!v && S0.keys) S0.keys.delete('XXDown'); }
  const p = !!D.querySelector(PANELS); if (p !== panel) { panel = p; body.classList.toggle('xt-panel', p); }
  if (t - lastS > 240) { lastS = t; slow(); }
}
XX.drawUI.push(function touchUi() { sync(); });
setInterval(() => { if (performance.now() - lastT > 300) sync(); }, 200);      // the panels that stop the frame loop must still be seen
cover(); place();
XX.touchUI = { root: xt, stack, sync() { lastT = lastS = 0; sync(); }, release: free };
