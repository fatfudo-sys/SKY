// 99-zs-shifu-1b-rite.js — 拜師大典的演出：三峰爭徒（claim）、三叩、玉令玉簡、關窗說爹娘（bow，摘星樓）、敬茶（tea，廣場；補茶是短的那一份）。
//   掛在 99-zs-shifu-1-core.js 的 XX.shifu.scene 上；資料、獎勵、選擇都在那邊，這裡只演。台詞在 99-zs-shifu-5-lines.js。
//   一個人只有一個身體：演出要用的人先由 taken(名字) 把 88 的那一個收起來，這裡再放一個，演完還回去。說明：docs/modules/shifu.md
//   API XX.shifu.rite { on, next(), skip(), taken(name), beat（現在演到哪，測試用） }
const XX = window.XX; if (!XX || !XX.shifu || !XX.shifu.scene) return;
const SF = XX.shifu, LN = () => XX.shifuLines, P = S.player, PI = Math.PI, hyp = Math.hypot, rnd = Math.random, clamp = XX.clamp, D = document, WHO = SF.who;
const low = () => typeof qName === 'string' && qName === 'low', gy = (x, z) => XX.groundY(x, z), tall = () => (HERO.height || 1.69), at = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const R = SF.rite = { on: false, beat: '' };

// =====================================================================================================
// 1. 主角的跪、叩、奉茶；師父的接、飲、扶（細做的人物也用同一組）。尺寸寫法同 src/lianyue/anim/clips_folk.js
// =====================================================================================================
const F = (x, y, z, a = 0, yaw = .1, knee = [.1, 0, 1], toe = 0) => ({ foot: [x, y, z], fr: [a, yaw, 0], toe, knee }), H = (t, e, h, p, fin = 'soft') => ({ ik: 1, t, e, h, p, fin, clav: [0, .05] });
const SEAT = [F(-.01, .05, -.30, 1.1, .04, [.06, -.5, 1], -.7), F(-.008, .05, -.33, 1.1, .04, [.06, -.5, 1], -.7)], UPK = [F(-.01, .05, -.42, 1.1, .04, [.06, -.6, .8], -.7), F(-.008, .05, -.44, 1.1, .04, [.06, -.6, .8], -.7)], STD = [F(.004, 0, .02), F(.006, 0, -.02)];
const body = (hip, r, s, c, n, h) => ({ hip, hipR: [r, 0, 0], spine: [s, 0, 0], chest: [c, 0, 0], neck: [n, 0, 0], head: [h, 0, 0] }), hands = (a, f) => ({ L: Object.assign({}, a, f[0]), R: Object.assign({}, a, f[1]) });
const REST = H([.115, .905, .170], [.80, -.10, -.55], [-.25, -.35, .90], [-.10, -.98, -.1], 'rest'), FLOOR = H([.095, .930, .480], [.85, -.20, -.40], [-.35, .10, .93], [0, -1, .1], 'rest'), HOLD = H([.048, 1.205, .335], [.78, -.62, -.10], [-.35, .30, .88], [-.72, .62, .20], 'cup'), TAKE = H([.052, 1.165, .350], [.76, -.64, -.12], [-.30, .12, .94], [-.60, .78, .10], 'cup');
const key = (t, b, h) => Object.assign({ t, hold: [0, 0, 0, 0], turn: 0 }, b, h), clip = (o, ...keys) => Object.assign({ loop: true, dur: 8, breathe: 1, look: .4, minFade: .5, expr: {}, keys }, o);
const KNEEL = body([0, -.545, -.165], .02, .06, .02, .06, .06), DOWN = body([0, -.560, -.150], .62, .52, .34, .10, .16), UP = body([0, -.445, -.040], 0, .03, 0, .02, .04);
const CLIPS = {
  rite_kneel: clip({ look: .3, ground: .012 }, key(0, KNEEL, hands(REST, SEAT))),
  rite_kow: clip({ dur: 2, look: 0, breathe: .4, ground: .012 }, key(0, KNEEL, hands(REST, SEAT)), key(.62, DOWN, hands(FLOOR, SEAT)), key(1.02, DOWN, hands(FLOOR, SEAT)), key(1.72, KNEEL, hands(REST, SEAT))),
  rite_offer: clip({ look: .5, ground: .012 }, key(0, UP, hands(HOLD, UPK))),
  rite_give: clip({ look: .5 }, key(0, body([0, -.012, 0], .04, .05, .02, .02, .06), hands(HOLD, STD))),
  rite_take: clip({ look: .7 }, key(0, body([0, -.012, .01], .05, .08, .03, .04, .08), hands(TAKE, STD))),
  rite_sip: clip({ look: 0, expr: { smile: .2 } }, key(0, body([0, -.008, 0], 0, 0, 0, -.02, -.06), { L: Object.assign({}, H([.020, 1.285, .215], [.72, -.68, -.05], [-.75, .45, .48], [-.30, .92, .1], 'cup'), STD[0]), R: Object.assign({}, H([.045, 1.330, .200], [.80, -.58, -.05], [-.62, .62, .46], [-.72, -.30, -.6], 'cup'), STD[1]) })),
  rite_lift: clip({ look: .8 }, key(0, body([0, -.045, -.02], .16, .16, .08, .02, .02), hands(H([.125, 1.010, .400], [.82, -.55, -.10], [-.20, -.10, .97], [-.20, .95, .15], 'open'), STD))),
  rite_hoist: clip({ look: .6, expr: { smile: .8 } }, key(0, body([0, -.01, 0], -.04, -.03, -.04, -.08, -.10), hands(H([.170, 1.560, .300], [.90, .10, .10], [-.15, .90, .40], [-.70, .10, .60], 'open'), STD)))
};
let clipsIn = false;
function clipIn() {
  if (clipsIn) return true; if (!HERO.addClips || !HERO.addClips(CLIPS)) return false; const A = XX.heroActs, hold = c => ({ clip: c, loop: 1, once: 1, sheathe: 1 });
  for (const k of ['kneel', 'kow', 'offer', 'give']) A['rite_' + k] = hold('rite_' + k); A.rite_sit = hold('sit'); A.rite_cheer = hold('triumph');
  if (XX.fine && XX.fine.poses) Object.assign(XX.fine.poses, { take: 'rite_take', sip: 'rite_sip', lift: 'rite_lift', hoist: 'rite_hoist', crouch: 'kneel' }); return clipsIn = true;
}
R.clipIn = clipIn;
const hero = (n, sec) => { try { if (clipIn() && HERO.play) return HERO.play('rite_' + n, { hold: sec || 600 }); } catch (e) { XX.logErr('shifu.hero', e); } return false; }, stand = () => { try { if (HERO.stop) HERO.stop(); } catch (e) { /* 替身 */ } };

// =====================================================================================================
// 2. 道具：矮案、坐墩、茶壺、茶盞、玉令、玉簡、布包、三樣信物。一份網格，演出時才畫
// =====================================================================================================
const VS = 'layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aCol;uniform mat4 xrM;out vec3 vW;out vec3 vN;out vec4 vC;void main(){vec4 w=xrM*vec4(aPos,1.);vW=w.xyz;vN=mat3(xrM)*aNor;vC=aCol;gl_Position=uVP*w;}';
const FS = (window.XM_GLSL || '') + '\nin vec3 vW;in vec3 vN;in vec4 vC;out vec4 o;uniform vec4 xrG;void main(){if(vW.y<uClipY)discard;vec3 V=normalize(uCam-vW),N=normalize(vN);vec3 c=vC.rgb*(.93+.14*vnoise(vW.xz*23.+vW.y*17.));vec3 k=xmLight(c,N,V,vW,vC.a,0.,1.,treeSh(vW,N));k+=xrG.rgb*xrG.a*(.35+.65*pow(1.-max(dot(N,V),0.),2.));o=vec4(fog(k,vW),1.);}';
const G = { ready: false, bad: false, part: {} }, ITEMS = [], M16 = new Float32Array(16);
function mesh() {
  const v = []; let col = [1, 1, 1, .6], start = 0; const tri = (a, b, c, na, nb, nc) => { for (const [p, n] of [[a, na], [b, nb], [c, nc]]) v.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], col[3]); };
  const quad = (a, b, c, d, n) => { tri(a, b, c, n, n, n); tri(a, c, d, n, n, n); };
  const box = (x, y, z, w, h, d, yaw) => { const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0), X = w / 2, Z = d / 2, T = (a, b, e) => [x + a * c + e * s, y + b, z - a * s + e * c], N = (a, b, e) => [a * c + e * s, b, -a * s + e * c]; quad(T(-X, 0, Z), T(X, 0, Z), T(X, h, Z), T(-X, h, Z), N(0, 0, 1)); quad(T(X, 0, -Z), T(-X, 0, -Z), T(-X, h, -Z), T(X, h, -Z), N(0, 0, -1)); quad(T(X, 0, Z), T(X, 0, -Z), T(X, h, -Z), T(X, h, Z), N(1, 0, 0)); quad(T(-X, 0, -Z), T(-X, 0, Z), T(-X, h, Z), T(-X, h, -Z), N(-1, 0, 0)); quad(T(-X, h, Z), T(X, h, Z), T(X, h, -Z), T(-X, h, -Z), N(0, 1, 0)); quad(T(-X, 0, -Z), T(X, 0, -Z), T(X, 0, Z), T(-X, 0, Z), N(0, -1, 0)); };
  const turn = (pr, seg, ox, oy, oz) => { for (let j = 0; j < pr.length - 1; j++) { const [y0, r0] = pr[j], [y1, r1] = pr[j + 1], l = hyp(y1 - y0, r1 - r0) || 1, nr = (y1 - y0) / l, ny = (r0 - r1) / l; for (let i = 0; i < seg; i++) { const a = i / seg * PI * 2, b = (i + 1) / seg * PI * 2, p = (t, y, r) => [(ox || 0) + Math.cos(t) * r, (oy || 0) + y, (oz || 0) + Math.sin(t) * r], n = t => [Math.cos(t) * nr, ny, Math.sin(t) * nr]; tri(p(a, y0, r0), p(a, y1, r1), p(b, y1, r1), n(a), n(a), n(b)); tri(p(a, y0, r0), p(b, y1, r1), p(b, y0, r0), n(a), n(b), n(b)); } } };
  const rod = (a, b, r, seg) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hyp(...d), g = d.map(q => q / l), h = Math.abs(g[1]) > .8 ? [1, 0, 0] : [0, 1, 0]; let u = [h[1] * g[2] - h[2] * g[1], h[2] * g[0] - h[0] * g[2], h[0] * g[1] - h[1] * g[0]]; const q = hyp(...u); u = u.map(e => e / q); const w = [g[1] * u[2] - g[2] * u[1], g[2] * u[0] - g[0] * u[2], g[0] * u[1] - g[1] * u[0]], n = t => [0, 1, 2].map(k => u[k] * Math.cos(t) + w[k] * Math.sin(t)), p = (o, t) => o.map((e, k) => e + n(t)[k] * r); for (let i = 0; i < seg; i++) { const s = i / seg * PI * 2, t = (i + 1) / seg * PI * 2; tri(p(a, s), p(b, t), p(b, s), n(s), n(t), n(s)); tri(p(a, s), p(a, t), p(b, t), n(s), n(t), n(t)); } };
  const end = n => { const c = v.length / 10; G.part[n] = [start, c - start]; start = c; }, C = (r, g, b, k) => { col = [r, g, b, k == null ? .6 : k]; };
  C(.26, .15, .09, .42); box(0, .66, 0, 1.24, .05, .66); box(0, .60, 0, 1.12, .06, .54); for (const a of [-1, 1]) for (const b of [-1, 1]) box(a * .53, 0, b * .25, .065, .62, .065); for (const b of [-1, 1]) box(0, .16, b * .25, 1.02, .035, .04); C(.50, .12, .08, .8); box(0, .711, 0, .40, .006, .67); end('table');
  C(.30, .18, .11, .5); turn([[0, .15], [.03, .175], [.20, .205], [.37, .175], [.40, .15]], 16); C(.55, .17, .11, .85); turn([[.40, .16], [.425, .175], [.445, .165], [.452, 0]], 16); end('stool');
  C(.36, .25, .18, .55); turn([[0, .045], [.012, .062], [.05, .082], [.085, .074], [.112, .046], [.118, .046], [.126, .030], [.136, .012], [.146, .013], [.150, 0]], 16); rod([.07, .05, 0], [.125, .105, 0], .011, 7); rod([-.07, .04, 0], [-.112, .055, 0], .006, 5); rod([-.112, .055, 0], [-.108, .098, 0], .006, 5); rod([-.108, .098, 0], [-.055, .102, 0], .006, 5); end('pot');
  C(.58, .50, .40, .62); turn([[0, 0], [.001, .022], [.008, .024], [.014, .030], [.050, .039], [.055, .038], [.052, .034], [.020, .026]], 14); C(.36, .30, .10, .15); turn([[.043, .033], [.0431, 0]], 14); end('cup');
  C(.55, .74, .66, .22); box(0, 0, 0, .062, .098, .012); C(.72, .55, .22, .35); box(0, .098, 0, .040, .012, .014); box(0, .045, .0065, .034, .034, .002); C(.72, .16, .12, .85); rod([0, 0, 0], [0, -.075, 0], .005, 5); end('token');
  C(.62, .78, .70, .22); for (let i = 0; i < 5; i++) box((i - 2) * .021, 0, 0, .0185, .165, .011); C(.70, .20, .14, .8); box(0, .035, 0, .108, .006, .0135); box(0, .122, 0, .108, .006, .0135); end('slip');
  C(.52, .43, .31, .9); turn([[0, 0], [.004, .055], [.035, .078], [.075, .066], [.105, .026], [.118, .034], [.122, 0]], 12); C(.45, .16, .10, .8); turn([[.100, .031], [.110, .031]], 12); end('bag');
  C(.80, .66, .30, .9); box(0, 0, 0, .060, .165, .003); C(.62, .10, .07, .9); for (const [x, y, a, b] of [[0, .128, .034, .007], [0, .108, .022, .006], [0, .030, .006, .075], [.012, .052, .020, .006], [-.012, .074, .020, .006], [0, .018, .036, .007]]) box(x, y, 0, a, b, .0045); end('charm');
  C(.105, .11, .125, .35); box(-.015, 0, 0, .19, .034, .15); box(.092, 0, .022, .034, .034, .104); C(.05, .05, .06, .12); box(-.025, .0345, 0, .13, .002, .10); end('sf_yan');
  C(.86, .91, .98, .75); rod([0, .16, 0], [0, .06, 0], .004, 5); turn([[.03, 0], [.034, .014], [.05, .017], [.066, .012], [.07, 0]], 9); for (let i = 0; i < 11; i++) { const a = i * .571; rod([Math.cos(a) * .006, .034, Math.sin(a) * .006], [Math.cos(a) * .019, -.10 - (i % 3) * .010, Math.sin(a) * .019], .003, 4); } end('sf_sui');
  for (let i = 0; i < 13; i++) { const a = .12 + i * .242, c = Math.cos(a), s = Math.sin(a), b = i > 9; if (b) C(.09, .07, .055, .95); else C(.66 + (i & 1) * .05, .53, .30, .9); const r = b ? .17 + (i % 2) * .03 : .235, w = .030, n = [0, 0, 1], m = [0, 0, -1], q = [[-s * -.004, .06 + c * -.004, 0], [s * .004, .06 + c * .004, 0], [c * r + s * w, .06 + s * r - c * w, .004], [c * r - s * w, .06 + s * r + c * w, -.004]]; quad(q[0], q[1], q[2], q[3], n); quad(q[3], q[2], q[1], q[0], m); } C(.32, .20, .12, .6); rod([0, .09, 0], [0, -.13, 0], .0095, 7); end('sf_shan');
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = buf(new Float32Array(v)); attr(0, b, 3, 40, 0); attr(1, b, 3, 40, 12); attr(2, b, 4, 40, 24); gl.bindVertexArray(null); G.vao = vao; G.prog = program(VS, FS, 'xrRite'); G.sh = XX.depthProg ? XX.depthProg(VS, 'xrRiteSh') : null; G.ready = true;
}
const put = (pr, o) => { gl.uniformMatrix4fv(pr.u('xrM'), false, XX.mat.trs(o.x, o.y, o.z, o.yaw || 0, o.s || 1, undefined, undefined, M16)); };
XX.reg('draw', function riteProps() {
  if (!ITEMS.length || G.bad) return; if (!G.ready) { try { mesh(); } catch (e) { G.bad = true; XX.logErr('shifu.props', e); return; } } gl.useProgram(G.prog); setCommon(G.prog); gl.bindVertexArray(G.vao); gl.disable(gl.CULL_FACE);
  for (const o of ITEMS) { if (o.hide || !XX.sphereVisible(o.x, o.y + .3, o.z, 1)) continue; put(G.prog, o); const g = o.glow; gl.uniform4f(G.prog.u('xrG'), g ? g[0] : 0, g ? g[1] : 0, g ? g[2] : 0, g ? g[3] : 0); gl.drawArrays(gl.TRIANGLES, G.part[o.m][0], G.part[o.m][1]); } gl.enable(gl.CULL_FACE); gl.bindVertexArray(null);
}, 'riteProps');
if (XX.drawShadow) XX.reg('drawShadow', function ritePropsSh(c) { if (c.i > 1 || !ITEMS.length || !G.ready || !G.sh) return; gl.useProgram(G.sh); setCommon(G.sh); gl.bindVertexArray(G.vao); for (const o of ITEMS) if (!o.hide && c.vis(o.x, o.y + .4, o.z, 1)) { put(G.sh, o); gl.drawArrays(gl.TRIANGLES, G.part[o.m][0], G.part[o.m][1]); } gl.bindVertexArray(null); }, 'ritePropsSh');

// =====================================================================================================
// 3. 字幕與略過：遊戲時間照走，所以說話時人還在呼吸、茶還冒煙。點一下往下，右上角略過這一段
// =====================================================================================================
const KAI = '"Kaiti TC","STKaiti","KaiTi",serif', SERIF = '"Noto Serif TC","Songti TC",serif'; let el = null; const E = {};
const CSS = `#sfR{position:fixed;inset:0;z-index:45;display:none;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}#sfR.on{display:block}
#sfR i{position:absolute;left:0;right:0;height:9%;background:#0b0705;transition:transform .7s cubic-bezier(.2,.7,.2,1)}#sfR i.u{top:0;transform:translateY(-101%)}#sfR i.d{bottom:0;transform:translateY(101%)}#sfR.go i{transform:none}
#sfR::after{content:'';position:absolute;left:0;right:0;bottom:9%;height:30%;background:linear-gradient(transparent,rgba(16,10,5,.58));pointer-events:none;opacity:0;transition:opacity .5s}#sfR.go::after{opacity:1}#sfR .c{z-index:1;position:absolute;left:50%;bottom:calc(11.5% + env(safe-area-inset-bottom));width:min(720px,calc(100% - 32px));transform:translateX(-50%);box-sizing:border-box;padding:0 12px;text-align:center;color:#fff8ea;font-family:${SERIF};opacity:0;transition:opacity .35s;text-shadow:0 0 3px #120b06,0 1px 6px rgba(18,11,6,.95),0 0 22px rgba(18,11,6,.8)}#sfR .c.on{opacity:1}
#sfR .c b{display:block;font:400 19px/1.4 ${KAI};letter-spacing:.14em;color:#ffdf9a}#sfR .c p{text-wrap:balance;margin:4px 0 0;font-size:21px;font-weight:600;line-height:1.6;letter-spacing:.04em}#sfR .c p span{display:block;font-size:16.5px;font-weight:500;color:#e6d9bf}
#sfR .s{position:absolute;right:calc(14px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));min-width:84px;min-height:44px;padding:0 18px;border-radius:22px;border:1px solid rgba(240,214,160,.55);background:rgba(28,19,10,.62);color:#f6e6c2;font:500 16px/1 ${SERIF};letter-spacing:.1em;cursor:pointer}
#sfR .k{position:absolute;left:0;top:15%;opacity:0;text-align:center;padding:22px 60px;background:radial-gradient(closest-side,rgba(24,15,8,.72),rgba(24,15,8,.5) 60%,rgba(24,15,8,0));color:#ffeec4;font-family:${KAI};pointer-events:none;transition:opacity .6s;white-space:nowrap}#sfR .k.on{opacity:1}#sfR .k.mid{left:50%;top:10%;transform:translateX(-50%)}#sfR .k h2{margin:0;font-size:36px;font-weight:400;letter-spacing:.18em;text-indent:.18em}#sfR .k span{font-size:16px;letter-spacing:.12em;opacity:.9}
body.sf-rite :is(#xt,#xtStack,#xhTop,#xh,#xhMid,#vpad,#tgRet,#xpPrompt,#xhPrompt,#mjBar,#xhHint,#xhToasts,#xhQk,#fmTag,#sfCall,#xhQuickMenu){opacity:0!important;pointer-events:none!important}
@media(max-height:480px){#sfR .c{bottom:calc(10% + env(safe-area-inset-bottom))}#sfR .c b{font-size:16px}#sfR .c p{font-size:17px;line-height:1.45;margin-top:0}#sfR .c p span{font-size:14.5px}#sfR .k{top:9%;padding:8px 50px}#sfR .k h2{font-size:27px}#sfR .k span{font-size:14px}}@media(max-width:560px){#sfR .k{left:50%;top:11%;transform:translateX(-50%)}#sfR .c{padding:0}#sfR .c p{font-size:19px}#sfR .c p span{font-size:16px}#sfR .k h2{font-size:30px}#sfR .k{padding:16px 40px}}@media(prefers-reduced-motion:reduce){#sfR i{transition:none}}`;
function ui() {
  if (el) return; const st = D.createElement('style'); st.textContent = CSS; D.head.appendChild(st); el = D.createElement('div'); el.id = 'sfR'; el.innerHTML = '<i class="u"></i><i class="d"></i><div class="k"><h2></h2><span></span></div><div class="c"><b></b><p></p></div><button type="button" class="s">略過</button>'; D.body.appendChild(el);
  E.c = el.querySelector('.c'); E.b = el.querySelector('b'); E.p = el.querySelector('p'); E.k = el.querySelector('.k'); E.s = el.querySelector('.s'); E.s.addEventListener('click', e => { e.stopPropagation(); R.skip(); }); el.addEventListener('pointerdown', e => { if (e.target === E.s) return; e.preventDefault(); e.stopPropagation(); R.next(); });
}
let C = null, go = 0, capT = 0, shotNow = null; const MOVES = [], CAST = {};
R.next = () => { if (C && C.t - capT > .3) go = 1; }; R.skip = () => { if (C) C.skip(); }; R.taken = n => !!CAST[n]; SF.taken = R.taken;
addEventListener('keydown', e => { if (!C || /^F\d+$/.test(e.code) || XX.ui.talkOpen()) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'Escape') R.skip(); else R.next(); }, true);
const esc = s => s.replace(/[&<>]/g, q => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[q]));
/** 一句話：（ ）裡是動作，小一號。時間到自己往下 */
async function say(n, t, o) {
  if (C.skipped) return; o = o || {}; t = /\{/.test(t) && XX.hero && XX.hero.fmt ? XX.hero.fmt(t) : t; E.b.textContent = n || ''; for (const q in CAST) CAST[q].spk = q === n; const s = t.replace(/（[^）]*）/g, '').replace(/\s/g, ''); E.p.innerHTML = t.split('\n').map(q => { const m = /^（([^）]*)）$/.exec(q.trim()); return m ? '<span>' + esc(m[1]) + '</span>' : esc(q).replace(/（([^）]*)）/g, '<span>$1</span>'); }).join('').replace(/<\/span>(?=[^<])/g, '</span>'); E.c.classList.add('on'); R.text = (n ? n + '：' : '') + t; XX.emit('shifuSay', n, t);
  go = 0; capT = C.t; const end = C.t + (o.sec || clamp(1.5 + s.length * .135 + (t.length - s.length) * .06, 2.2, 9) * (o.slow || 1)); await C.until(() => go || C.skipped || C.t > end, 20); E.c.classList.remove('on'); if (!C.skipped) await C.wait(o.gap == null ? .3 : o.gap);
}
async function pages(n, a, f, slow) { let i = 0; for (const t of Array.isArray(a) ? a : [a]) { if (f) f(i); i++; await say(n, t, { slow }); } }
const title = (h, s, mid) => { if (h) E.k.classList.toggle('mid', !!mid); E.k.querySelector('h2').textContent = h || ''; E.k.querySelector('span').textContent = s || ''; E.k.classList.toggle('on', !!h); };

// =====================================================================================================
// 4. 場面：開場與收場、人、鏡頭、搬動
// =====================================================================================================
const DESC = { 玄松長老: 'man,old,grey,topknot', 趙小安: 'boy,young,sect', 林岫: 'woman,young,white,silver,sword', 蘇清荷: 'woman,young,sect' };
for (const n of XX.ch1._int.NPCS) if (n.look && DESC[n.name]) DESC[n.name] = n.look;
function begin(c, hour) {
  C = c; R.on = true; ui(); clipIn(); c.lock(); el.className = 'on'; void el.offsetWidth; el.classList.add('go'); title(''); E.c.classList.remove('on'); D.body.classList.add('sf-rite'); P.vx = P.vz = 0; if (P.fly) P.fly = false; if (S.horse) { S.horse = false; S.legs = []; } aside(true); stand();
  const d = XX.day, s = d && d.snap && d.snap(); if (s) { d.hold(true); d.set(hour, true); c.hour = h => d.set(h, true); } else c.hour = () => { };
  c.onEnd(() => { C = null; R.on = false; R.beat = ''; el.className = ''; D.body.classList.remove('sf-rite'); title(''); shotNow = null; MOVES.length = 0; ITEMS.length = 0; for (const k in CAST) delete CAST[k]; stand(); HERO.raise = 0; HERO.lookTarget = null; aside(false); XX.cam.stage(null); if (XX.cam.snap) XX.cam.snap(); if (s) d.restore(s); });
}
/** 同行的人、隨行的靈獸先退到鏡頭外：典禮上不會有第二個林岫，也沒有人站在鏡頭前面 */
function aside(on) { for (const f of XX.saga && XX.saga.mates || []) f.hide = on; const b = XX.home && XX.home.beast && XX.home.beast.out; if (on && b && b.o) b.o.hide = true; }
/** 放一個人；同名的平常身體先收起來。找不到樣貌的就不放 */
function man(n, x, z, yaw, pose) { const k = SF.ids.find(q => WHO[q].name === n), look = k ? WHO[k].look : DESC[n]; CAST[n] = 1; const e = C.fig({ look, x, z, yaw, who: n, name: n }); e.pose = pose || ''; e.pin = 1; return CAST[n] = e; }
const away = e => XX.route.life._int.rmFig(e), extra = (look, x, z, yaw) => C.fig({ look, x, z, yaw });
const thing = (m, x, y, z, o) => { const q = Object.assign({ m, x, y, z, yaw: 0, s: 1 }, o || {}); ITEMS.push(q); return q; }, drop = o => { const i = ITEMS.indexOf(o); if (i >= 0) ITEMS.splice(i, 1); };
/** 在 sec 秒內把 o 搬到 q（人會走路；東西可以劃一道弧 q.arc） */
const move = (o, q, sec) => { if (C.skipped) { Object.assign(o, { x: q.x, z: q.z }, q.y != null ? { y: q.y } : null, q.yaw != null ? { yaw: q.yaw } : null); return Promise.resolve(); } const m = { o, a: { x: o.x, y: o.y, z: o.z, yaw: o.yaw || 0 }, q, t: 0, d: sec || 1 }; MOVES.push(m); return C.wait(m.d); };
const place = (x, z, yaw) => { P.x = x; P.z = z; P.y = gy(x, z); P.vx = P.vy = P.vz = 0; P.yaw = yaw; };
/** 鏡頭：從 a 慢慢推到 b。看著 f=[x,y,z]，yaw 是鏡頭朝哪裡看；直立的手機退遠一點（人多的鏡頭再放寬視角，兩邊的人才進得來）、把人往上挪，讓開字幕 */
function shot(f, yaw, pitch, dist, fov, to, sec) { const k = Object.assign({ f, yaw, pitch, dist, fov: fov || 34 }, null); shotNow = { a: k, b: Object.assign({}, k, to || { dist: dist * .93 }), t: 0, d: sec || 7 }; cam(true); }
function cam(snap) { const s = shotNow; if (!s) return; const e = clamp(s.t / s.d, 0, 1), q = e * e * (3 - 2 * e), m = (a, b) => a + (b - a) * q, w = innerWidth < innerHeight, A = s.a, B = s.b, g = w ? clamp((A.dist - 2.6) / .8, 0, 1) : 0, G = A.dist > 5.5 ? 1 : 0, fv = m(A.fov, B.fov); XX.cam.stage({ focus: [0, 1, 2].map(i => m(A.f[i], B.f[i])), yaw: m(A.yaw, B.yaw), pitch: m(A.pitch, B.pitch), dist: m(A.dist, B.dist) * (w ? 1.35 + .4 * G : 1), fov: g ? Math.atan(Math.tan(fv * PI / 360) * (1 + .5 * g + .4 * G)) * 360 / PI : fv, sx: 0, sy: w ? .16 : .10, snap }); }
XX.reg('tick', function riteTick(dt) {
  if (!C) return; aside(true); if (shotNow) { shotNow.t += dt; cam(false); } if (C.cup) C.cup.sip = (C.cup.sip || 0) + ((C.cup.pose === 'sip' ? 1 : 0) - (C.cup.sip || 0)) * Math.min(1, dt * 6); P.vx = P.vz = 0;
  for (const m of MOVES.slice()) { m.t += dt; const e = clamp(m.t / m.d, 0, 1), k = e * e * (3 - 2 * e), f = (a, b) => a + (b - a) * k, o = m.o, q = m.q; if (o.T) o.mv = e < .95 && hyp(q.x - m.a.x, q.z - m.a.z) > .5 ? .35 : 0; o.x = f(m.a.x, q.x); o.z = f(m.a.z, q.z); o.y = o.T ? gy(o.x, o.z) : f(m.a.y, q.y == null ? m.a.y : q.y) + (q.arc || 0) * Math.sin(e * PI); if (q.yaw != null) o.yaw = m.a.yaw + Math.atan2(Math.sin(q.yaw - m.a.yaw), Math.cos(q.yaw - m.a.yaw)) * k + (q.spin || 0) * PI * 2 * k; if (e >= 1) MOVES.splice(MOVES.indexOf(m), 1); }
  for (const o of ITEMS) { if (o.hold) { const h = o.hold(); if (h) { o.x = h[0]; o.y = h[1]; o.z = h[2]; } } if (o.hot && !o.hide && rnd() < dt * 5) spawnPart(o.x + (rnd() - .5) * .02, o.y + .06 * (o.m === 'cup' ? 1 : 2.4), o.z, .03, .16, .02, [.80, .82, .84], .022 + rnd() * .02, .5, .9 + rnd() * .5, 4); if (o.glow && rnd() < dt * 9) spawnPart(o.x + (rnd() - .5) * .1, o.y + rnd() * .12, o.z + (rnd() - .5) * .1, 0, .12, 0, [o.glow[0] * 1.3, o.glow[1] * 1.3, o.glow[2] * 1.3], .016, 1, .7, 5); }
}, 'riteTick');
/** 主角兩手捧著的地方（右掌往身體中線挪一點） */
const palm = () => { const h = HERO.hand, s = tall() / 1.69; return h ? [h[0] + Math.cos(P.yaw) * .035 * s + Math.sin(P.yaw) * .02, h[1] + .005, h[2] - Math.sin(P.yaw) * .035 * s + Math.cos(P.yaw) * .02] : [P.x + Math.sin(P.yaw) * .35, P.y + tall() * .62, P.z + Math.cos(P.yaw) * .35]; };
/** 細做的人：杯子跟著兩隻手的中間走（高矮不同也端得住） */
const held = e => { for (const s of XX.fine ? XX.fine.slots.values() : []) if (s.o === e && s.g && s.k > .5) { const v = s.g.av.object.position.clone(), a = s.g.av.hand('L', v).toArray(), b = s.g.av.hand('R', v); return [(a[0] + b.x) / 2 + Math.sin(e.yaw) * .035, (a[1] + b.y) / 2 + .01, (a[2] + b.z) / 2 + Math.cos(e.yaw) * .035]; } return null; };
const front = (e, d, h) => [e.x + Math.sin(e.yaw) * d, e.y + h, e.z + Math.cos(e.yaw) * d], face = (e, h) => [e.x, e.y + (h || 1.42), e.z];
const petals = (x, y, z, n) => { n = low() ? n * .4 : n; for (let i = 0; i < n && parts.length < 1000; i++) spawnPart(x + (rnd() - .5) * 9, y + 3 + rnd() * 3.5, z + (rnd() - .5) * 9, .3, -.4, .15, [[1, .82, .88], [.98, .72, .80], [1, .94, .90]][i % 3], .045, .8, 4 + rnd() * 3, 1); };
const chime = (f, g) => { if (!S.sfx) return; try { AC = AC || new AudioContext(); if (AC.state !== 'running') return; const t = AC.currentTime; for (const [m, v] of [[1, 1], [2.76, .3], [5.4, .12]]) { const o = AC.createOscillator(), q = AC.createGain(); o.frequency.value = f * m; q.gain.setValueAtTime(1e-4, t); q.gain.exponentialRampToValueAtTime((g || .06) * v, t + .008); q.gain.exponentialRampToValueAtTime(1e-4, t + 1.6 / m); o.connect(q); q.connect(AC.destination); o.start(t); o.stop(t + 1.7); } } catch (e) { /* 沒有聲音 */ } };
/** 東西從一個人手上飛到主角手裡 */
async function give(m, e, sec, o) { const a = front(e, .36, 1.12), it = thing(m, a[0], a[1], a[2], Object.assign({ yaw: e.yaw + PI }, o || {})); await C.wait(.55); const h = palm(); await move(it, { x: h[0], y: h[1] + .04, z: h[2], arc: o && o.arc || .12, yaw: P.yaw, spin: o && o.spin || 0 }, sec || .9); chime(880, .04); return it; }

// =====================================================================================================
// 5. 三峰爭徒（第 200 章）
// =====================================================================================================
const TW = SF.spots.TOWER, W0 = -PI / 2;
SF.scene('claim', async c => {
  begin(c, 9.2); const me = { x: -212.7, z: -24 }; place(me.x, me.z, W0); const O = {}; for (const k of SF.ids) O[k] = man(WHO[k].name, TW[k].x, TW[k].z, at(TW[k], me)); O.old = man('玄松長老', -212.7, -20.4, at({ x: -212.7, z: -20.4 }, { x: -216, z: -25 }));
  const T = thing('table', -215.55, gy(-215.55, -26.95), -26.95, { yaw: at(TW.chiyang, me) }), ty = T.y + .717, pot = thing('pot', T.x - .1, ty, T.z + .1, { yaw: 1, hot: 1 }), cups = [[.18, .18], [.02, -.16], [-.18, -.10]].map(([a, b]) => thing('cup', T.x + a, ty, T.z + b));
  R.beat = 'claim'; shot([-215, 229.15, -24], W0 + .34, -.10, 6.2, 40, { dist: 5.5, yaw: W0 + .24 }, 5); await c.wait(1.6);
  const by = n => n === '玄松長老' ? O.old : O[SF.ids.find(k => WHO[k].name === n)]; let i = 0;
  for (const [n, t] of LN().claim) {
    if (c.skipped) break; const e = by(n), y = at(e, me) + PI, s = i++ % 2 ? .30 : -.26, X = n === WHO.xuanshuang.name; for (const k in O) O[k].pose = ''; e.pose = X ? '' : 'talk'; R.beat = 'claim' + i; HERO.lookTarget = face(e);
    shot(face(e, 1.36), y + s, X ? .02 : -.03, X ? 2.5 : 3.0, 34, { dist: X ? 2.1 : 2.7 }, 8);
    if (i === 1) { shot([(e.x + T.x) / 2, e.y + 1.12, (e.z + T.z) / 2], y + .5, -.10, 3.5, 36, { dist: 3.0 }, 7); e.pose = 'cheer'; await c.wait(.35); chime(190, .09); for (const q of cups.concat(pot)) move(q, { x: q.x, y: q.y, z: q.z, arc: q === pot ? .03 : .07, yaw: q.yaw + .3 }, .3); await c.wait(.4); e.pose = 'talk'; } await say(n, t);
  }
  for (const k in O) O[k].pose = ''; R.beat = 'claimEnd'; shot([-215.2, 229.15, -24], W0, -.09, 5.6, 40, null, 4); await c.wait(1.1);
});

// =====================================================================================================
// 6. 三叩、玉令玉簡、兩位沒選上的，然後關窗說爹娘（第 200–202 章）
// =====================================================================================================
SF.scene('bow', async c => {
  const k = c.id, w = c.who, me = { x: -213.0, z: -24 }, O = {}, side = [{ x: -215.6, z: -21.3 }, { x: -215.6, z: -26.7 }], rest = SF.ids.filter(q => q !== k); if (k === 'yunlan') rest.reverse(); let T = null;
  await c.fade(700, () => { begin(c, 9.4); place(me.x, me.z, W0); O[k] = man(w.name, -215.2, -24, PI / 2); rest.forEach((q, i) => { O[q] = man(WHO[q].name, side[i].x, side[i].z, at(side[i], me)); }); HERO.lookTarget = face(O[k]); hero('kneel'); R.beat = 'kneel'; shot([-214.1, 228.95, -24], W0 + .62, -.13, 5.4, 36, { dist: 4.7, yaw: W0 + .5 }, 6); }); const m = O[k], h = tall() / 1.69;
  await c.wait(1.0); R.beat = 'kow'; hero('kow'); for (let i = 0; i < 3; i++) { await c.wait(.65); chime(150, .035); if (i === 1) shot([-213.3, 228.5, -24], PI * .97, -.12, 3.5, 34, { dist: 3.1 }, 4); await c.wait(1.35); } hero('kneel');
  // 師父走近，托肘扶起
  R.beat = 'lift'; shot([-213.55, 229.12, -24], .18, -.05, 4.1, 34, { dist: 3.7, yaw: .05 }, 6); await move(m, { x: -213.85, z: -24, yaw: PI / 2 }, 1.1); m.pose = 'lift'; await c.wait(.8); stand(); await c.wait(.6); m.pose = ''; await say(w.name, LN().lift[k]);
  // 玉令、玉簡
  R.beat = 'token'; m.pose = 'take'; hero('give'); shot([-213.42, 228 + 1.25 * (.55 + .45 * h), -24], .5, -.05, 3.0, 32, { dist: 2.6 }, 6); if (!c.skipped) { const a = await give('token', m, .8); await c.wait(.3); drop(a); const b = await give('slip', m, .8); title('親傳玉令', w.short + '門下・師尊賜禮玉簡'); await c.wait(1.6); title(''); drop(b); }
  m.pose = ''; if (LN().giftOwn[k]) { m.pose = 'take'; const g = c.skipped ? null : await give('slip', m, .8, { glow: k === 'chiyang' ? [1, .35, .12, .5] : [.45, .9, .6, .5] }); m.pose = 'talk'; shot(face(m, 1.36), W0 + .4, -.02, 2.7, 34, null, 7); await say(w.name, LN().giftOwn[k]); if (g) drop(g); }
  // 沒選上的兩位
  for (const q of rest) { if (c.skipped) break; const e = O[q], y = at(e, me) + PI; R.beat = 'gift_' + q; m.pose = ''; HERO.lookTarget = face(e); P.yaw = at(P, e) * .5 + P.yaw * .5; const X = q === 'xuanshuang'; e.pose = X ? '' : 'talk'; shot(face(e, 1.34), y + (e.z > -24 ? -.42 : .42), -.03, 3.1, 36, { dist: 2.8 }, 7);
    if (!X) { const [a, b] = LN().gift[q].split(/\n(?=（)/); await say(WHO[q].name, a); if (c.skipped) break; shot([(e.x + P.x) / 2, 229.05, (e.z + P.z) / 2], y + (e.z > -24 ? -1.1 : 1.1), -.08, 3.8, 38, { dist: 3.5 }, 6); hero('give'); e.pose = q === 'chiyang' ? 'wave' : 'take'; const g = await give('slip', e, q === 'chiyang' ? .75 : 1.7, q === 'chiyang' ? { arc: .7, spin: 2, glow: [1, .35, .12, .5] } : { arc: .25, glow: [.45, .95, .62, .7] }), g2 = q === 'yunlan' ? give('bag', e, 1.5, { arc: .2, glow: [.45, .95, .62, .35] }) : null; e.pose = 'talk'; await say(WHO[q].name, b || a); if (g2) await g2; drop(g); } else await say(WHO[q].name, LN().gift[q]); e.pose = ''; }
  // 關窗：旁人退下，樓上只剩一盞茶
  stand(); R.beat = 'dark'; HERO.lookTarget = null; const fy = gy(-218.6, -23.2), Y = O.yunlan;
  await c.fade(1100, () => { c.hour(19.2); ITEMS.length = 0; MOVES.length = 0; E.c.classList.remove('on'); for (const q of SF.ids) if (q !== 'yunlan' && q !== k) away(O[q]); if (k !== 'yunlan') Object.assign(m, { x: -218.95, z: -21.75, y: gy(-218.95, -21.75), yaw: at({ x: -218.95, z: -21.75 }, { x: -218.5, z: -24 }), pose: '' }); Y.x = -218.62; Y.z = -25.0; Y.y = gy(Y.x, Y.z); Y.yaw = 0; Y.pose = 'pour'; place(-218.62, -22.98, PI); T = thing('table', -218.62, fy, -24, { yaw: PI / 2, s: .94 }); thing('stool', Y.x, fy, Y.z - .62); thing('stool', P.x, fy, P.z, { s: Math.max(.72, h) }); hero('sit'); HERO.lookTarget = face(Y, 1.1); shot([-218.6, fy + 1.0, -24], W0 + .12, -.10, 4.4, 34, { dist: 3.9 }, 9); });
  const ty = fy + .717 * .94, pot = thing('pot', -218.7, ty, -24.34, { yaw: PI / 2, hot: 1 }), cup = thing('cup', -218.52, ty, -23.72, { hot: 1 }); thing('cup', -218.5, ty, -24.3); void pot;
  R.beat = 'window'; if (!c.skipped) { title('入夜', '摘星樓', 1); await c.wait(1.8); title(''); const eye = 1.4;
    await pages(WHO.yunlan.name, LN().parents, i => { R.beat = 'parents' + i; if (i === 1) { Y.pose = ''; shot([Y.x, fy + eye, Y.z], -2.2, -.03, 2.7, 32, { dist: 2.35, yaw: -2.1 }, 11); } if (i === 2) shot([-218.6, fy + 1.02, -24], W0 - .5, -.12, 3.7, 34, { dist: 3.3 }, 9); if (i === 3) { HERO.lookTarget = [cup.x, cup.y, cup.z]; shot([P.x, fy + .10 + tall() * .64, P.z], -.72, -.04, 2.3, 30, { dist: 1.9 }, 6); } }, 1.3);
    if (k === 'xuanshuang' && !c.skipped) { const X = O.xuanshuang; R.beat = 'parentsX'; HERO.lookTarget = face(X); X.yaw = at(X, P); shot([(X.x * 2 + P.x) / 3, fy + 1.32, (X.z * 2 + P.z) / 3], W0 + .34, -.03, 2.6, 34, { dist: 2.3 }, 7); await pages(w.name, LN().parentsX); } await c.wait(.5); }
  // 走到廣場：在黑幕裡換地方，光線也在黑幕裡還回去
  R.beat = 'leave'; stand(); await c.fade(1000, () => { ITEMS.length = 0; const t = SF.spots.TEA.hero; XX.teleport(t.x, t.z, 0, gy(t.x, t.z)); P.yaw = 0; });
});

// =====================================================================================================
// 7. 敬茶（廣場）。mode：new 剛拜師・late 補茶（短）
// =====================================================================================================
SF.scene('tea', async c => {
  const k = c.id, w = c.who, neu = c.mode === 'new', A = { x: -1, z: -10.0 }, B = { x: -1, z: -11.12 }, O = {}, l = LN(), rest = SF.ids.filter(q => q !== k), h = tall() / 1.69, kid = c.kid;
  const set = () => {
    begin(c, 10.2); place(B.x, B.z, 0); const live = n => { const q = XX.ch1._int.NPCS.find(e => e.name === n && e.want()); return !!q; }, to = (n, x, z, p) => (O[n] = man(n, x, z, at({ x, z }, { x: -1, z: -10.8 }), p));
    O.m = c.cup = man(w.name, A.x, A.z, PI); O[rest[0]] = man(WHO[rest[0]].name, -3.5, -9.5, at({ x: -3.5, z: -9.5 }, B)); O[rest[1]] = man(WHO[rest[1]].name, 1.6, -9.5, at({ x: 1.6, z: -9.5 }, B)); to('趙小安', -4.6, -13.0); if (live('林岫')) to('林岫', 1.7, -12.0); else O.d = extra('woman,young,sect', 1.7, -12.0, at({ x: 1.7, z: -12 }, B));
    if (!low()) { if (live('蘇清荷')) to('蘇清荷', 2.9, -11.0); O.e1 = extra('man,young,sect', -5.2, -10.6, at({ x: -5.2, z: -10.6 }, B)); O.e2 = extra('woman,young,sect', -2.7, -13.2, at({ x: -2.7, z: -13.2 }, B)); }
    const t = thing('table', .28, 150, -9.75, { yaw: .5, s: .86 }); thing('pot', .16, 150 + .717 * .86, -9.68, { yaw: 2.2, hot: 1 }); thing('cup', .5, 150 + .717 * .86, -9.86); void t; HERO.lookTarget = face(O.m); shot([-1, 151.05, -10.6], .52, -.12, 6.6, 38, { dist: 5.6, yaw: .40 }, 6);
  };
  if (neu) { if (R.on) return; set(); } else await c.fade(700, set); const m = O.m, crowd = p => { for (const q in O) if (q !== 'm' && SF.ids.indexOf(q) < 0) O[q].pose = p; };
  R.beat = 'call'; if (neu && !c.skipped) title('翌日', '大殿前・敬茶', 1); await c.wait(neu ? 1.6 : .7); title(''); O.趙小安.pose = 'cheer'; await say('趙小安', l.zhao, { sec: 1.9 }); O.趙小安.pose = '';
  // 奉茶
  R.beat = 'offer'; const cup = thing('cup', B.x, 151, B.z + .3, { hot: 1, hold: palm, s: 1.25 }); let stoolY = 0, stool = null; hero('offer'); shot([-1, 150.98, -10.62], PI / 2 - .30, -.06, 4.0, 34, { dist: 3.5, yaw: PI / 2 - .12 }, 7); await c.wait(1.3);
  if (kid && !c.skipped) { R.beat = 'kid'; if (k === 'yunlan') m.pose = 'crouch'; if (k === 'xuanshuang') { await say(w.name, l.teaKid[k]); if (!c.skipped) { stool = thing('stool', B.x, 150, B.z, { s: .8 }); stoolY = .36; HERO.raise = stoolY; hero('give'); shot([-1, 151.1, -10.6], PI / 2 - .25, -.05, 3.6, 34, null, 6); await c.wait(1); } } else if (k === 'yunlan') { await c.wait(.6); await say(w.name, l.teaKid[k]); } }
  m.pose = m.pose === 'crouch' ? 'crouch' : 'take'; await c.wait(.5); cup.hold = null; const low0 = m.pose === 'crouch', cu = front(m, .33, low0 ? .80 : 1.16); await move(cup, { x: cu[0], y: cu[1], z: cu[2], arc: .03 }, .8);
  R.beat = 'drink'; if (!low0) cup.hold = () => held(m); hero('kneel'); if (stoolY) stand(); if (!low0) m.pose = 'sip'; const mo = front(m, .19, low0 ? 1.0 : 1.34); shot(face(m, low0 ? 1.0 : 1.40), .42, 0, 2.5, 32, { dist: 2.1 }, 8); await move(cup, { x: mo[0], y: mo[1], z: mo[2] }, .9); await c.wait(1.1); c.give(); chime(660, .05); move(cup, { x: cu[0], y: cu[1], z: cu[2] }, .7); if (!low0) m.pose = 'take'; await c.wait(.7); m.pose = low0 ? 'crouch' : 'take'; await say(w.name, neu && l.teaNew[k] || l.tea[k]); drop(cup);
  if (kid && k === 'chiyang' && !c.skipped) { R.beat = 'hoist'; stand(); await c.wait(.5); m.pose = 'hoist'; const y = 1.0; place(m.x + .27, m.z - .03, PI); hero('sit'); HERO.lookTarget = null; shot([-.85, 151.32, -10.1], .16, .03, 4.8, 36, { dist: 4.1 }, 6); for (let i = 0; i <= 8; i++) { HERO.raise = y * Math.sin(i / 8 * PI / 2); await c.wait(.03); } crowd('cheer'); await say(w.name, l.teaKid[k]); HERO.raise = 0; crowd(''); place(B.x, B.z, 0); }
  // 起身、信物、第一式
  R.beat = 'keep'; if (stool) drop(stool); stand(); HERO.raise = 0; place(B.x, B.z, 0); HERO.lookTarget = face(m); m.pose = 'take'; await c.wait(.7); hero('give'); shot([-1, 150 + 1.25 * (.55 + .45 * h), -10.55], PI / 2 - .42, -.05, 3.1, 32, { dist: 2.7 }, 7); let tk = null; if (!c.skipped) { tk = await give(w.token[0], m, 1, k === 'yunlan' ? null : { arc: .05 }); title(w.token[1], '收在洞府庫房'); } m.pose = ''; await say(w.name, l.token[k]); title(''); if (tk) drop(tk); stand();
  R.beat = 'art'; m.pose = 'talk'; HERO.lookTarget = face(m); shot(face(m, 1.38), -.38, -.01, 2.6, 34, { dist: 2.3 }, 8); if (!c.skipped) title(w.art, '師門絕學・第一式'); await say(w.name, l.art[k]); title(''); m.pose = '';
  // 沒選上的兩位（補茶才補給玉簡），林岫的符
  if (!neu) for (const q of ['yunlan', 'chiyang']) { if (c.skipped) break; const own = q === k, e = own ? m : O[q], y = at(e, P) + PI; R.beat = 'late_' + q; HERO.lookTarget = face(e); if (!own) P.yaw = at(P, e); shot([(e.x + P.x) / 2, 151.1, (e.z + P.z) / 2], y + (e.x < -1 ? .7 : -.7), -.07, 3.7, 36, { dist: 3.4 }, 7); hero('give'); e.pose = q === 'chiyang' && !own ? 'wave' : 'take'; const g = await give('slip', e, q === 'chiyang' && !own ? .8 : 1, q === 'chiyang' ? { arc: own ? .1 : .8, spin: own ? 0 : 2, glow: [1, .35, .12, .5] } : { arc: .15, glow: [.45, .95, .62, .6] }); e.pose = 'talk'; await say(WHO[q].name, own ? l.giftOwn[q] : l.giftLate[q]); e.pose = ''; drop(g); stand(); }
  const X = O.林岫; if (X && !c.skipped) { R.beat = 'lin'; const n = { x: -.15, z: -12.0 }; HERO.lookTarget = null; await Promise.all([move(X, { x: n.x, z: n.z, yaw: at(n, P) }, 1), (async () => { shot([-.5, 151.2, -11.6], -2.0, -.05, 3.0, 34, { dist: 2.6 }, 8); })()]); P.yaw = at(P, X); HERO.lookTarget = face(X); if (k === 'xuanshuang') await pages('林岫', l.linOwn); else { hero('give'); X.pose = 'take'; const g = await give('charm', X, .7, { arc: .06 }); X.pose = ''; await pages('林岫', l.lin); drop(g); stand(); } }
  R.beat = 'end'; HERO.lookTarget = null; P.yaw = 0; for (const q in O) if (q !== 'm') O[q].pose = q === 'xuanshuang' ? '' : /yunlan/.test(q) ? 'nod' : 'cheer'; petals(-1, 150, -11, 70); chime(523, .05); shot([-1, 151.2, -10.8], .34, -.14, 6.4, 40, { dist: 7.4, pitch: -.2 }, 5); await c.wait(2.6); 
});
