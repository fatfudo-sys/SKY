// src/xx/51-hero-body.js — 漣月：主角的身體。把 src/lianyue（打包成 window.XX_LIANYUE）接到引擎的 HERO 介面上。
// 這是唯一碰得到漣月內部的檔案；其他模組一律透過 XX.heroBody（＝引擎的 HERO）。說明見 docs/modules/lianyue.md。
//   1 光與著色器掛勾   2 分段建立   3 狀態 → 動作   4 位置   5 繪製   6 快照與殘影   7 造型與兵器   8 替身   9 場上其他精緻人物（HERO.guests；由 49-fine-people.js 管理）
const XX = window.XX; if (!XX || typeof HERO === 'undefined') return;
XX.heroBody = HERO;
const P = S.player, PL = XX.player, CFG = HERO.cfg = {
  outline: { low: 1, med: 1, high: 1, ultra: 1 },     // 描邊；低階機真的不夠快時把 low 設成 0
  settle: 1.5, settleUp: 12, settleLite: 6, settleBack: 45,   // 畫質改變後等幾秒才換一副身體（往上調時等久一點，免得自動畫質來回跳）；顯示卡太弱而改用輕量身體、恢復後換回來各等幾秒
  budget: 5, budgetTitle: 28, share: .22, shareTitle: .6,   // 建立時每一幀最多花幾毫秒（遊戲中／標題畫面，後者不超過 50 毫秒就不覺得卡）；機器很慢時放寬到幀時間的 share
  face: .57, shade: .54, sunMax: .84, skin: .88, skinShade: .92, folkSkin: .92, folkShade: .86, hairShade: .80, shadeK: 1.10, cool: .72, rim: .85, rimFar: .22                 // 夜裡受光面與陰影面的最低亮度（顯示值），白天的上限；肌膚受光的最低亮度、肌膚與頭髮的背光至少是受光的幾倍；背光＝天光的幾倍、往灰靠多少（她的陰影色本身已偏藍，再乘藍天光會變成一身藍白）；輪廓光隨日光的比例、遠看時剩多少
};
// 其他人物（開發中，還沒有接上創角）：網址加 #cast=mYouth（或 mAdult、fYouth、fAdult、mChild、fChild、mElder、fElder），可再加 &hair=b_tail.f_mid&outfit=xingbiao&build=m_tall&type=m_refined&lids=…&brow=…&nose=…&lips=…&beard=…&mark=k_tear+k_dimple&age=…。
// 只在這次開啟時有效：不看也不寫存檔裡的造型。沒有這一段就是漣月，走原本的路
const CAST = (() => { const h = location.hash || '', g = k => { const m = new RegExp('[#&]' + k + '=([\\w.+]+)').exec(h); return m ? m[1] : undefined; }, form = g('cast'); if (!/^[mf](Youth|Adult|Child|Elder)$/.test(form || '')) return null; const l = { form }, f = {}; for (const k of ['hair', 'outfit', 'build']) if (g(k)) l[k] = g(k); for (const k of ['type', 'lids', 'brow', 'nose', 'lips', 'beard', 'mark', 'age']) if (g(k)) f[k] = g(k); if (Object.keys(f).length) l.face = f; return { form, stage: form.slice(1).toLowerCase(), look: l }; })();
HERO.cast = CAST ? { form: CAST.form, stage: CAST.stage } : null;
/** 主角現在是不是幼年。情緣、道侶的一切功能都要先問這一句（98-bond、99-daolv） */
XX.heroIsChild = () => { if (HERO.cast) return HERO.cast.stage === 'child'; const X = XX.hero, h = X && X.get && X.get(); return !!(h && X.formInfo && X.formInfo(h.look).stage === 'child'); };      // 看存下來的主角，不看創角頁正在試的樣子
let LY = null, av = null, R = null, scene = null, gen = null, dead = false, fails = 0;
HERO.kind = 'none'; HERO.progress = 0; HERO.stage = '';
let sayReady; HERO.whenReady = new Promise(r => { sayReady = r; });
const now = () => performance.now(), clamp = XX.clamp, frame = () => new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(f); setTimeout(f, 60); });

// =====================================================================================================
// 1. 光：她用自己的卡通著色，陰影、霧、水面剪裁用 SKY 的（同一份 COMMON，識別字加 hk_ 前綴）
// =====================================================================================================
const U = {}, UN = ['uTSM', 'uSMat', 'uSMOn', 'uSMTex', 'uSMC', 'uSMP', 'uSMH', 'uSMH2', 'uL', 'uHor', 'uZen', 'uHorSun', 'uSunDir', 'uNight', 'uFogD', 'uXA', 'uXAMist', 'uCS', 'uCS0', 'uCam', 'uClipY', 'uTime', 'uSceneD', 'uLate', 'uWatY', 'uShow', 'uNear'];
for (const n of UN) U['hk_' + n] = { value: null };
function hostGLSL() {
  let src = COMMON.split('\n').slice(1).join('\n'); const names = new Set();
  for (const m of src.matchAll(/(?:^|\n|\}|;)\s*(?:float|vec[234]|mat[234]|int|bool)\s+(\w+)\s*\(/g)) names.add(m[1]);
  for (const m of src.matchAll(/const\s+\w+\s+(\w+)\s*=/g)) names.add(m[1]);
  for (const m of src.matchAll(/#define (\w+)/g)) names.add(m[1]);
  src = src.replace(/\b[A-Za-z_]\w*\b/g, w => names.has(w) || /^u[A-Z]/.test(w) ? 'hk_' + w : w).replace(/#ifdef XX_FS/g, '#if 1');
  return src + `
uniform highp sampler2D hk_uSceneD; uniform float hk_uLate, hk_uWatY, hk_uNear; uniform vec3 hk_uShow; // uShow：現身的進度（1 以上＝平常）、腳底高度、身高
vec3 hk_enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
float hostShadow(vec3 wp,vec3 n){return hk_treeSh1(wp,normalize(n+1e-6));}
vec3 hostLight(vec3 c,vec3 wp){if(wp.y<hk_uClipY)discard;
 if(hk_uLate>.5&&gl_FragCoord.z>texelFetch(hk_uSceneD,ivec2(gl_FragCoord.xy),0).r+2e-6)discard; // 水面之後才畫的薄紗：自己跟場景深度比
 if(hk_uLate>.5&&wp.y<hk_uWatY)discard; // 涉水時水面下的那一截已由水面蓋過（內裙仍透過水看得到），不可再疊到水上
 if(hk_uNear<.99&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>hk_uNear)discard; // 鏡頭被擠到身邊：她變稀疏，看得到四周（50-player.js 給 HERO.near）
 if(hk_uShow.z<0.){if(hk_uShow.x<1.&&hk_hash12(floor(gl_FragCoord.xy)+7.)<=1.-hk_uShow.x)discard;} // 其他人物：和輕量人偶用同一張網點，一邊退一邊進，兩者剛好互補
 else if(hk_uShow.x<1.){float q=(wp.y-hk_uShow.y)/hk_uShow.z,n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),e=hk_uShow.x*1.35-q-.28*n;if(e<0.)discard;c+=vec3(.62,.78,1.)*smoothstep(.16,0.,e)*.8;} // 從腳往上凝成，邊緣一圈靈光
 return hk_fog(hk_enc(c),wp);}`;
}
const lin = x => x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4), CS0 = new Float32Array(64), Z4 = [0, 0, 0, 0], sunV = [0, 0, 0], shV = [0, 0, 0], smTex = [0, 0], LMP = [0, 0, 0];
const showV = [1, 0, 1]; let tsm = null, sdt = null, showK = 1;
const WARM = [1.0, 1, 1.0], COOL = [1.02, 1, .97], WARMS = [1.05, 1, .93], lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
/** 肌膚的光（半寫實柔光，src/lianyue/core/skinlight.js）。XX.skinLook('old') 換回以前的著色，只供拍對照圖；'new' 換回來 */
let oldSkin = false; XX.skinLook = k => { if (k) oldSkin = k === 'old'; return oldSkin ? 'old' : 'new'; };
const LINE_NEW = [.35, .55, .75], LINE_OLD = [1, 1, 0];
function skinFeed(sun, amb, night, mark, k) { const G = LY.G, q = XX.SKIN.light(sun, amb, night, k || (BX ? .97 : 1)); G.uLkMark.value = mark; G.uLook.value = oldSkin ? 0 : 1; G.uLkLine.value = oldSkin ? LINE_OLD : LINE_NEW; G.uLkKey.value.setRGB(...q.key); G.uLkSky.value.setRGB(...q.sky); G.uLkGnd.value.setRGB(...q.gnd); }
// o（可省略）：快照用的打光 { dir, sun:[r,g,b], shade:[r,g,b] }，同時關掉陰影、霧與剪裁
let BX = null;                          // 正在畫的是別人（guests 的一位）；null＝主角
function feed(o, late) {
  const s = (n, v) => { U['hk_' + n].value = v; }, G = LY.G, W = BX || P, am = BX && BX.amb || L.amb;
  tsm.handle = SM.tex; sdt.handle = SF.dt || R.blankDepth;
  smTex[0] = 1 / Math.max(SM.size, 1); smTex[1] = SM.texel || .05;
  s('uTSM', tsm); s('uSceneD', sdt); s('uLate', late ? 1 : 0); { const wy = late ? waterH(W.x, W.z) : -1e9; s('uWatY', wy > hAt(W.x, W.z) + .03 ? wy : -1e9); } s('uSMat', SM.mats); s('uSMOn', o || !SM.on ? 0 : SM.n); s('uSMTex', smTex); s('uSMC', SM.uC); s('uSMP', SM.uP); s('uSMH', SM.uH); s('uSMH2', SM.uH2);
  showV[0] = o ? 1 : showK; showV[1] = P.y + (HERO.lift || 0); showV[2] = HERO.height * 1.12; if (BX) { showV[0] = BX.k; showV[1] = BX.y; showV[2] = -1; } s('uShow', showV); s('uNear', o || BX || HERO.near == null ? 1 : HERO.near); s('uL', L.dir); s('uHor', L.hor); s('uZen', L.zen); s('uHorSun', L.horSun); s('uSunDir', L.sunDir); s('uNight', L.night); s('uFogD', o ? 0 : .0021 * S.aer * (L.fogK == null ? 1 : L.fogK));
  s('uXA', o ? Z4 : L.xa); s('uXAMist', L.mist); s('uCS', L.cs || CS0); s('uCS0', o || !L.cs0 ? Z4 : L.cs0); s('uCam', S.cam.pos); s('uClipY', o ? -1e9 : CLIPY); s('uTime', time);
  const lt = o || HERO.light;                                                      // HERO.light：展示時改用自己的主光（創角、裝備頁）
  if (lt) { G.uLightDir.value.set(...lt.dir).normalize(); G.uSun.value.setRGB(...(lt.sun || [1, 1, 1]).map(lin)); G.uShadeTint.value.setRGB(...(lt.shade || [.9, .9, .94]).map(lin)); G.uSkinSun.value.copy(G.uSun.value); G.uSkinShade.value.copy(G.uShadeTint.value); G.uHairShade.value.copy(G.uShadeTint.value); G.uRimPower.value = .4; G.uRim.value.setRGB(.95, .98, 1); skinFeed(lt.sun || [1, 1, 1], lt.shade || [.9, .9, .94], 0, o || HERO.studio || !SF.ct ? 1 : .97, 1.05); }
  else {
    // 白天跟著太陽與天光走；入夜後兩者都很暗，保留色調、只把亮度墊到看得清臉的程度
    for (let i = 0; i < 3; i++) { sunV[i] = am[i] * .42 + L.sun[i] * .8; shV[i] = am[i] * CFG.shadeK; }
    const a = lum(sunV), b = lum(shV), ka = Math.max(1, CFG.face / Math.max(a, .02)) * Math.min(1, CFG.sunMax / Math.max(a, .02)), kb = Math.max(1, CFG.shade / Math.max(b, .02));
    const soft = (v, k, l, t) => { const x = v * k; return k > 1.01 ? x + (l * k - x) * t : x; };                 // 墊亮時略往灰靠，月光才不會變成藍臉
    for (let i = 0; i < 3; i++) { sunV[i] = Math.min(1.35, soft(sunV[i], ka, a, .35)); shV[i] = Math.min(1.02, soft(shV[i] + (b * WARMS[i] - shV[i]) * CFG.cool, kb, b, .30)); }
    { const FI = XX.modi && XX.modi.fires; if (FI && FI.on && FI.on3(W.x, W.y + 1.1, W.z, LMP)) { const m = LMP[0] * .3 + LMP[1] * .5 + LMP[2] * .2 + 1e-4, q = Math.min(1, m * 1.6), l = Math.min(1, .55 + m); for (let i = 0; i < 3; i++) { const c = Math.sqrt(Math.min(2.2, LMP[i] / m)); sunV[i] = Math.min(1.3, sunV[i] * (1 - q) + q * l * (.55 + .45 * c)); shV[i] = Math.min(1, shV[i] * (1 - .5 * q) + .5 * q * l * .72 * (.6 + .4 * c)); } } }      // [modi] 洞裡的燈照在身上
    G.uSun.value.setRGB(...sunV.map(lin)); G.uShadeTint.value.setRGB(...shV.map(lin));
    // 肌膚：受光與背光都往自然色靠，背光至少有受光的 CFG.skinShade 倍；頭髮的陰影也收斂一點，銀髮才不會變成藍灰
    const ls = Math.max(lum(sunV), .02), lh = Math.max(lum(shV), .02), Ls = Math.max(ls, CFG.skin), Lh = Math.max(lh, Ls * CFG.skinShade), Lr = Math.max(lh, ls * CFG.hairShade), tone = (c, l, L1, k, w) => c.setRGB(lin((v => v + (w[0] - v) * k)(c0(0, l)) * L1), lin((v => v + (w[1] - v) * k)(c0(1, l)) * L1), lin((v => v + (w[2] - v) * k)(c0(2, l)) * L1)); let src = sunV; const c0 = (i, l) => src[i] / l;
    const kN = BX ? 1 - .12 * (L.night || 0) : 1, kF = BX ? CFG.folkSkin * kN : 1, kS = BX ? CFG.folkShade * kN : 1; tone(G.uSkinSun.value, ls, Ls * kF, .4, WARM); src = shV; tone(G.uSkinShade.value, lh, Lh * kS, .7, WARM); tone(G.uHairShade.value, lh, Lr, .5, COOL);
    G.uLightDir.value.set(L.dir[0], L.dir[1], L.dir[2]).normalize(); G.uRimPower.value = .55 * (1 - .45 * (L.night || 0));
    skinFeed(sunV, am, L.night || 0, SF.ct ? .97 : 1);
    // 輪廓光跟著日光的顏色與亮度；她在畫面上只有幾十個像素高時，髮絲與衣褶處處都是邊緣，整個人會被洗白，所以遠了就收掉
    const c = S.cam.pos, px = (SF.h || 900) * (XX.lensK || 1) / (1.109 * Math.max(.5, Math.hypot(c[0] - W.x, c[1] - W.y - 1, c[2] - W.z))), n = clamp((px - 60) / 160, 0, 1), rk = CFG.rim * (CFG.rimFar + (1 - CFG.rimFar) * n * n * (3 - 2 * n)); G.uRim.value.setRGB(lin(sunV[0]) * rk, lin(sunV[1]) * rk, lin(sunV[2]) * rk);
  }
}

// =====================================================================================================
// 2. 建立：世界準備好才開始，分散到許多幀。著色器先交給驅動並行編譯，問到「好了」才取用
// =====================================================================================================
const tier = t => t[qName] != null ? t[qName] : t.high;
// 自動畫質退到 R7 以下（顯示卡很弱）：不論選了哪一級都用最輕的身體；回到 R4 以上才換回來。近看她的畫面（創角、裝備頁）不換
let weak = false, weakQ = false; const level = () => { if (!HERO.light) weak = AQ.on && (AQ.rung >= 7 || weakQ && AQ.rung > 4); return weak ? 'low' : XX.ultraBig() ? 'max' : LY.LEVELS[qName] ? qName : 'high'; }, soon = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
// 放棄她、換替身：每幀的更新與繪製都停掉，等在暖機隊伍裡的人放行，資源只釋放一次
let sayFail = null; XX.on('state', s => { if (s === 'play' && sayFail) { sayFail(); sayFail = null; } });      // 進到遊戲才說
function fail(e, l) {              // 有替身頂著，遊戲照玩：不在玩家畫面上攤開錯誤訊息（XX.errors 與主控台仍有）
  if (dead) return; { const q = window.XX_quietErr; window.XX_quietErr = true; try { XX.logErr('heroBody.' + l, e); } finally { window.XX_quietErr = q; } } dead = true; gen = null; if (onGen) { const f = onGen; onGen = null; f([]); } for (const q of queue.splice(0)) q.done([]);
  HERO.ready = false; HERO.kind = 'fallback'; HERO.stage = 'failed'; HERO.tick = HERO.draw = null; HERO.play = () => false; HERO.stop = () => { }; HERO.clipDur = () => 1; HERO.blade = HERO.streak = HERO.hand = HERO.matrix = HERO.cut = null; HERO.trail = HERO.hold = 0; HERO.board.w = 0; HERO.board.tip = null;
  const a = av; av = null; if (a) try { if (scene) scene.remove(a.object); a.dispose(); } catch (x) { XX.logErr('heroBody.dispose', x); } sayReady(false);
  sayFail = () => { if (XX.ui && XX.ui.toast) XX.ui.toast('主角的模型這次沒有建好，先由簡單的人物代替。重新整理網頁可以再試一次'); }; if (XX.state === 'play') { sayFail(); sayFail = null; }
}
/** 驅動不接受的程式。身體（臉、衣、髮的本體）畫不出來＝不能用她；描邊、光環、兵器光效少了就算了，只記一筆 */
function broken(list, root) {
  const bad = []; for (const p of list || []) {
    const need = p.objects.some(o => { const r = LY.meshRole(o); if (r !== 'solid' && r !== 'sheer' && r !== 'prepass' || o.material.isEffect) return false; for (let q = o; q; q = q.parent) if (q === root.fairy.rig.root) return !/halo/.test(o.name + o.material.name); return false; });
    if (need) bad.push(p.name + '：' + (p.log || '').trim().slice(0, 300)); else if (!broken[p.name]) { broken[p.name] = 1; console.warn('[漣月] 這個裝飾用的著色器不能用，略過：' + p.name); }
  }
  return bad.length ? new Error('著色器不被接受：' + bad.join('｜')) : null;
}
async function start() {
  if (av || dead || HERO.stage) return;
  let woke; HERO.woken = new Promise(r => { woke = r; }); HERO.stage = 'parts'; const t0 = now(); let worst = 0, last = now();
  try {
    if (!window.XX_LIANYUE) throw new Error('漣月未打包進這個版本');
    LY = window.XX_LIANYUE(); woke(); await frame();
    HERO.level = level(); LY.setDetail(HERO.level); LY.setHost({ glsl: hostGLSL(), uniforms: U });   // 網格、貼圖、布料的精細度依畫質（src/lianyue/core/detail.js）
    const mark = () => { worst = Math.max(worst, now() - Math.max(last, frT || 0)); };   // 等背景執行緒時畫面照跑，不算停頓
    const h = XX.hero && XX.hero.get ? XX.hero.get() : null;
    av = await LY.createAvatar({ look: LY.cleanLook(CAST ? CAST.look : h && h.look ? h.look : LOOK0), weapon: { id: 'mujian' }, stance: 'sheathed', onProgress: async (n, k) => { HERO.progress = .7 * k; }, onPause: async () => { mark(); if (now() - last > allow()) await frame(); else await soon(); last = Math.max(last, now() - allow()); } });
    tall(); mark(); HERO.stage = 'gpu'; await frame();
    const GX = LY.GX; R = new GX.WebGLRenderer({ gl }); R.hostState = HS.def; R.info.autoReset = false; scene = new GX.Scene(); scene.add(av.object); tsm = new GX.ExternalTexture(SM.tex, 0x8C1A); sdt = new GX.ExternalTexture(SF.dt);
    M4a = new GX.Matrix4(); q1 = new GX.Quaternion(); q2 = new GX.Quaternion(); q3 = new GX.Quaternion(); v1 = new GX.Vector3(); v2 = new GX.Vector3();
    av.on('equip', () => { tagT = 0; }); tag(); wantWeapon(true);
    HERO.stats = { create: Math.round(now() - t0), worst: Math.round(worst), modules: 0, gpu: 0, gpuWorst: 0 }; gpuT0 = now(); av.beforeShow = dress; gen = R.warm(av.object); steps = 0;
  } catch (e) { fail(e, 'create'); } finally { woke(); }
}
// 已經在場上之後的暖機（新衣、新兵器、新的一副身體）：排隊，一次一件；done 之後才露面，第一次畫就不會停頓
const queue = []; let onGen = null, genG = false, genRoot = null;
function warmUp(root, g) { return new Promise(done => { if (dead) done([]); else queue.push({ root, done, g }); }); }
/** 換裝時新衣露面之前：暖機，有身體用的程式不能用就丟例外，舊衣留著 */
const dress = async root => { const x = broken(await warmUp(root), av); if (x && !dead) throw x; };
/** 這一副要丟了：排著的、正在做的暖機都取消（不然會把丟掉的模型又送上顯示卡） */
function unwarm(root) { for (let i = queue.length; i--;) if (queue[i].root === root) queue.splice(i, 1)[0].done([]); if (onGen && genRoot === root) { const f = onGen; onGen = null; gen = null; genRoot = null; f([]); } }
let steps = 0, gpuT0 = 0, frT = 0, frMs = 16;
function allow(g) { if (g && XX.state === 'play') return Math.max(HERO.guests.budget, Math.min(90, frMs * .15)); const t = XX.state === 'title' || XX.state === 'menu' || !HERO.ready && XX.state !== 'play'; return Math.max(t ? CFG.budgetTitle : CFG.budget, Math.min(t ? 400 : 150, frMs * (t ? CFG.shareTitle : CFG.share))); }
function pump() {                       // 每一幀做幾步暖機
  const nw = now(); if (frT) frMs += (Math.min(nw - frT, 2000) - frMs) * .3; frT = nw;
  if (!gen && !dead && queue.length) { const q = queue.shift(); gen = R.warm(q.root); onGen = q.done; genG = q.g; genRoot = q.root; }
  if (!gen || dead) return;
  const t0 = now(), max = allow(onGen && genG);
  try {
    if (SM.tex) { feed(null, 0); }
    for (;;) {
      const a = now(), r = gen.next(), d = now() - a; HERO.stats.gpuWorst = Math.max(HERO.stats.gpuWorst, Math.round(d));
      if (r.done) { gen = null; if (onGen) { const f = onGen; onGen = null; f(r.value); return; } if (!HERO.ready) { const x = broken(r.value, av); if (x) return fail(x, 'shader'); HERO.stats.gpu = Math.round(now() - gpuT0); up(); } return; }
      steps++; HERO.progress = Math.max(HERO.progress, Math.min(.99, .7 + steps * .0011));
      if (r.value === 'wait' || now() - t0 > max) return;
    }
  } catch (e) { if (onGen) { const f = onGen; onGen = null; gen = null; XX.logErr('heroBody.warm', e); f([]); } else fail(e, 'warm'); }
}
// 畫質改變：照新的精細度在背後另建一副身體，造型、兵器、姿態照舊，備妥才換上，舊的整副釋放
let chain = Promise.resolve(), swapT = 0, swapQ = '', swapping = false;
const serial = f => { const p = chain.then(f, f); chain = p.catch(() => { }); return p; };       // 換裝與換身體一件一件來
let wantQ = '';           // weakQ：這副身體是不是因為顯示卡太弱才換的（只在 R7 以下閃一下、還沒換就回到 R5～R6 的不算）。wantQ：最近一次要求的級別（建失敗也記著，不會一直重試）；HERO.level 是畫面上這副身體的級別
function watchLevel() {
  const q = level(); if (q === (wantQ || HERO.level) || swapping) { swapQ = ''; if (!swapping) weakQ = weak; return; }
  if (swapQ !== q) { swapQ = q; const wasWeak = weakQ; const O = ['low', 'med', 'high', 'ultra', 'max']; swapT = now() + 1000 * (O.indexOf(q) > O.indexOf(HERO.level) && typeof AQ !== 'undefined' && AQ.on && XX.qualityAuto !== false ? CFG.settleUp : CFG.settle); if (weak !== wasWeak) swapT = now() + 1000 * (weak ? CFG.settleLite : CFG.settleBack); }
  if (now() > swapT) { swapping = true; weakQ = weak; serial(() => rebuild(q)).catch(e => XX.logErr('heroBody.level', e)).then(() => { swapping = false; swapQ = ''; }); }
}
async function rebuild(q) {
  if (dead || q !== level()) return; const was = HERO.level; wantQ = q; dropSpare();
  const a = await make(av.look, q);
  await calm0(); if (dead) { a.dispose(); return; }
  if (q !== level()) { a.dispose(); LY.setDetail(was); wantQ = ''; return; }      // 建好時已經不要這一級了（自動畫質又調回來）：不換
  const t0 = now(); swapIn(a).dispose(); HERO.level = q; HERO.stats.swap = Math.round(now() - t0); XX.emit('charLevel', q);
}
/** 另建一副身體並暖機，不上場。stopIf() 為真就半途作廢（丟 STOP）；q 是精細度，建不成會還原 */
const STOP = new Error('不要了');
async function make(look, q, o) {
  o = o || {}; const was = HERO.level; let a = null, last = now(), late = false; LY.setDetail(q);
  try {
    a = await LY.createAvatar({ look, weapon: o.bare ? null : o.weapon !== undefined ? o.weapon : av.weapon ? av.weapon.state : null, stance: o.guest ? 'sheathed' : av.stance, onProgress: (n, k) => { late = k > .9; if (o.progress) o.progress(k); }, onPause: async () => { if (!a && !late && o.stopIf && o.stopIf()) throw STOP;      // 只有建造途中能打斷；建好之後換衣髮不行（會停在半套）
      if (o.guest) await frame(); else if (now() - last > allow()) await frame(); else await soon(); last = Math.max(last, now() - allow()); } });
    a.beforeShow = dress; if (o.guest) tagOf(a); const x = broken(await warmUp(a.object, o.guest), a); if (x && !dead) throw x; if (o.keepDetail) LY.setDetail(was); return a;
  } catch (e) { if (a) a.dispose(); LY.setDetail(was); throw e; }                 // 建不成就留著原來那一副
}
const calm0 = async () => { for (const lim = now() + 8000; !dead && (PL.dead || (ONE.act || ONE.lay || PEND) && now() < lim);) await frame(); };          // 倒地或招式進行中不換身，免得動作斷掉
/** 換上新的一副，回傳下來的那一副 */
function swapIn(a) { const old = av; stop(); scene.remove(old.object); av = a; scene.add(a.object); a.on('equip', () => { tagT = 0; }); loopK = ''; wpnK = ''; tintK = ''; warp = true; tall(); tag(); wantWeapon(false); return old; }
// 換體格、身型、臉型要換一副身體。創角頁開著時（HERO.keepSpare）留著上一副：來回比較、復原都是立刻
let spare = null; const dropSpare = () => { const x = spare; spare = null; if (x) x.a.dispose(); };
Object.defineProperty(HERO, 'keepSpare', { get: () => keepOn, set: v => { keepOn = !!v; if (!keepOn) serial(async () => { if (!keepOn) dropSpare(); }); } }); let keepOn = false;
const FK = ['type', 'lids', 'brow', 'nose', 'lips', 'beard', 'mark', 'age'], bodyKey = l => l && l.form ? JSON.stringify([l.form, l.build || '', FK.map(k => l.face && l.face[k] || '')]) : '';
function up() { HERO.progress = 1; HERO.stage = 'ready'; HERO.kind = 'lianyue'; warp = true; HERO.tick = tick; HERO.draw = draw; HERO.play = play; HERO.debug = () => (av ? av.fairy.anim.clip.name + '@' + av.fairy.anim.time.toFixed(2) + (av.layered ? '+' + av.layered : '') : ''); HERO.stop = stop; HERO.clipDur = clipDur; tick(1 / 60); HERO.ready = true; if (fig && !fig.hide && XX.state !== 'title' && HERO.standin === 'fig') { showK = 0; } else standin(false); sayReady(true); XX.emit('charReady', HERO); }
// 描邊放在第 1 層：倒影與投影不畫它
let tagT = 0;
const tagOf = a => a.object.traverse(o => { if (o.geometry && LY.meshRole(o) === 'outline') o.layers.set(1); });
function tag() { av.object.traverse(o => { if (o.geometry && LY.meshRole(o) === 'outline') o.layers.set(1); }); }

// =====================================================================================================
// 3. 狀態 → 動作（對照表在 51-hero-acts.js）。連段序號、命中時刻、走跑速度都由遊戲決定
// =====================================================================================================
const ONE = { act: null, k: '', until: 0, hold: 0, force: false, hit: 0, out: 0, pri: 0 }, E = { atk: 0, dodge: 0, jumps: 0, air: false, dead: false, combo: 0, comboT: -9, airT: 0, hurtT: 0, fall: 0, yaw: 0, keep: 0, keepT: 0, back: false, off: 0, runT: -9, deadT: 0, talkT: 0, talk0: 0 };
let loopK = '', fightT = -99, M4a, q1, q2, q3, v1, v2;
const acts = () => XX.heroActs, tune = () => XX.heroTune, T0 = () => XX.time || time;
function resolve(a) {                   // → 片段名稱
  if (!a.move) return a.clip;
  const W = av.weapon, k = W && W.grip && W.grip.kind, M = !P.fly && k && LY.MOVES[k];
  return M && M.length ? M[(a.move - 1) % M.length].name : 'attack' + a.move;
}
const info = a => { const c = LY.CLIPS[resolve(a)]; if (!c) return null; const sp = a.speed || 1, hit = c.events && (c.events.find(e => e[0] && /hit|release/.test(e[1])) || [0])[0], t0 = a.hitAt && hit ? Math.max(0, hit - a.hitAt * sp) : a.t0 || 0; return { c, sp, t0, hit, end: a.end || c.dur }; };
function clipDur(n) { const a = acts()[n], i = a && info(a); return i ? Math.max(.2, (i.end - i.t0) / i.sp) : 1; }     // 倍率 1 時演幾秒
// 播一個單次動作。t0 是 0..1 的起點比例；hold 秒內不讓走跑搶走身體
const LAY = { k: '', a: null, hit: 0, out: 0 }, upper = () => P.fly || P.air || Math.hypot(P.vx, P.vz) > (tune().runTop || 3);
function play(name, o) {
  if (dead || P.swim && !/^(dead|rise)$/.test(name)) return false; o = o || {}; let a = acts()[name]; if (!a) return false;
  if (o.hit != null && XX.heroBeat && !a.freeze && !a.loop) { const j = info(a); return j ? beat(name, a, j, o) : false; }
  ONE.path = null; ONE.lay = false; SEQ = null; if (!/^dodge/.test(name)) face0();
  const up = (P.fly ? a.fly : a.layer) && upper() && (a = acts()[P.fly ? a.fly : a.layer]), i = a && info(a); if (!i) return false;
  if (a.loop && !a.once) { loopK = ''; return true; }
  const rate = o.rate > 0 && !a.once ? o.rate : 1, sp = i.sp * rate, len = i.end - i.t0, hold = o.hold != null ? +o.hold : a.freeze ? .4 : a.free ? 0 : Math.min(len / sp * .7, .6);
  const t0 = i.t0 + (a.hitAt || a.once ? 0 : clamp(+o.t0 || 0, 0, .9) * len);
  if (a.move || a.grip) { if (!P.swim) fightT = T0() - (a.free ? tune().combatHold - 1.6 : 0); if (!P.fly && av.holding !== 'hand') av.grip(); }        // 要用兵器的動作：兵器直接到手
  if (up) {                                                                                                     // 邊跑、騰空、飛行：只有上半身出招，腳照走
    if (ONE.act) { ONE.act = null; av.cancel(); loopK = ''; }
    if (!av.layer(resolve(a), { speed: sp, t0: Math.max(t0, 1e-3) })) return false;
    LAY.k = name; LAY.a = a; LAY.hit = a.out ? i.hit + .1 : 0; LAY.out = a.out ? a.out * rate : 0; LAY.until = a.once ? T0() + hold : 0; return true;
  }
  av.unlayer(); av.cancel(); if (!av.play(resolve(a), { speed: sp, fade: Math.min(.14, .2 / sp), t0: Math.max(t0, 1e-3), lift: a.lift != null ? a.lift : 1 })) return false;
  ONE.act = a; ONE.k = name; ONE.until = T0() + hold; ONE.end = Math.max(.05, i.end - (a.once ? 0 : .02)); ONE.hit = a.out ? i.hit + .1 : 0; ONE.out = a.out ? a.out * rate : 0; ONE.loop = !!a.once; loopK = ''; HERO.hold = hold;
  return true;
}
// 照節奏出招（51-hero-beat.js）：o.hit 幾秒後命中、o.len 幾秒後可接招、o.hold 佔住雙腳幾秒、o.delay 先等幾秒再起手（前面留給蓄力）
//   o.clock 'atk'＝跟著 P.atk 走（頓幀、攻速都已算在內）｜{cast:sk}＝施法放出之前跟著詠唱走，保證命中幀對上
//   o.n／o.gap 多段：每一擊揮一次；片段自己有夠多的命中事件（flurry）就只播一次
let SEQ = null, PEND = null;
const face0 = () => { if (E.back) { E.keepT = 0; E.back = false; } };      // 後閃收步時不轉身；一出招就把朝向還給遊戲
const casting = sk => { const c = XX.combat && XX.combat.casting && XX.combat.casting(); return c && c.sk === sk && !c.fired ? c : null; };
function beat(name, a, i, o) {
  if (!/^dodge/.test(name)) face0();
  if (o.delay > 0) { PEND = { name, o: Object.assign({}, o, { delay: 0, e0: o.delay }), sk: o.clock && o.clock.cast, t: o.delay }; return true; }
  // 邊跑、騰空、飛行：對照表有 layer／fly 欄、avatar 有 layer() 時只動上半身，節奏照樣對上
  const lk = av.layer && (P.fly ? a.fly : upper() && a.layer), la = lk && acts()[lk], li = la && info(la); if (li) { a = la; i = li; }
  const BT = XX.heroBeat, nm = resolve(a), m = BT.marks(nm, i.c, a), n = o.n || 1, own = n > 1 && m.hits && m.hits.length >= n, at = own ? Array.from({ length: n }, (_, j) => o.hit + j * o.gap) : null;
  const pt = BT.path(m, { hit: o.hit, len: n > 1 && !own ? o.hit + o.gap : o.len, tight: o.tight, at, out: a.out });
  if ((a.move || a.grip) && !P.swim) fightT = T0(); const armed = a.move || a.grip; LAY.k = ''; LAY.a = null; LAY.hit = 0;
  av.unlayer(); av.cancel(); if (!(li ? av.layer(nm, { speed: 1, t0: Math.max(pt.at(0), 1e-3) }) : av.play(nm, { speed: 1, fade: pt.fade, t0: Math.max(pt.at(0), 1e-3), lift: a.lift != null ? a.lift : 1 }))) return false;
  if (armed && av.holding !== 'hand' && !P.fly && !P.swim) av.draw(o.hit * .7);     // 拔劍出招：命中之前劍已在手
  const last = o.hit + (n - 1) * (o.gap || 0);
  ONE.act = li ? null : a; ONE.lay = !!li; ONE.la = a; ONE.k = name; ONE.path = pt; ONE.e = 0; ONE.t0 = T0(); ONE.clk = o.clock || null; ONE.e0 = o.e0 || 0; ONE.until = T0() + (o.hold != null ? o.hold : last + .12); ONE.end = i.end; ONE.hit = 0; ONE.loop = false; ONE.run = n > 1; loopK = ''; HERO.hold = ONE.until - T0();
  if (!o.seq) SEQ = n > 1 && !own ? { n, i: 0, gap: o.gap, names: o.names || ['atk1', 'atk2'], t: o.clock && o.clock.cast ? 0 : T0() + o.hit, first: o.hit - (o.clock && o.clock.cast ? o.castT - (o.e0 || 0) : 0), until: ONE.until, hold: o.hold } : null;
  return true;
}
function beatTick(dt) {
  if (PEND) { const c = casting(PEND.sk); if (!c) PEND = null; else if (c.t >= PEND.t) { const p = PEND; PEND = null; play(p.name, p.o); } }
  if (!ONE.path || !(ONE.act || ONE.lay)) return; const q = ONE.lay && av.fairy.anim.over; if (ONE.lay && !(q && q.upper)) { ONE.lay = false; ONE.path = null; return; }
  const a = av.fairy.anim, c = ONE.clk; let e = ONE.e + clamp(T0() - ONE.t0, 0, .1); ONE.t0 = T0();      // XX.time：頓幀時跟著慢下來，多段傷害也照它排
  if (c === 'atk') { if (P.atk > 0) e = P.atkLen - P.atk; else ONE.clk = null; }
  else if (c && c.cast) { const k = casting(c.cast); if (k) e = k.t - ONE.e0; else { ONE.clk = null; if (SEQ && !SEQ.t) SEQ.t = T0() + SEQ.first; } }
  ONE.e = e = Math.max(ONE.e, e); const sp = Math.max(1e-4, ONE.path.at(e) - (q ? q.t : a.time)) / Math.max(1e-4, Math.min(dt, 1 / 15)); if (q) q.speed = sp; else a.speed = sp;
  const S0 = SEQ; if (S0 && S0.t && T0() >= S0.t + Math.min(.035, S0.gap * .28)) {      // 這一擊到了（命中的姿勢留一兩格）→ 起下一擊
    S0.i++; if (S0.i >= S0.n) { SEQ = null; return; } S0.t += S0.gap; const left = S0.t - T0(), lastOne = S0.i === S0.n - 1;
    if (left > .02) { const u = ONE.until; play(S0.names[S0.i % S0.names.length], { hit: left, len: left + (lastOne ? .22 : 0), tight: S0.gap < .13, seq: 1, hold: Math.max(u - T0(), left + (lastOne ? .10 : .02)) }); SEQ = S0; ONE.run = !lastOne; beatTick0(); }
  }
}
const beatTick0 = () => { if (ONE.lay) { if (av.fairy.anim.over) av.fairy.anim.over.speed = 1e-4; } else av.fairy.anim.speed = 1e-4; };
function stop() { SEQ = PEND = null; ONE.path = null; ONE.lay = false; if (av.layered) av.unlayer(); LAY.k = ''; if (ONE.act) { ONE.act = null; av.cancel(); loopK = ''; HERO.hold = 0; } }
function loop(k) {
  const a = acts()[k]; if (!a) return; if (a.pace && loopK === k) av.fairy.anim.speed = clamp(Math.hypot(P.vx, P.vz) / a.pace, .7, 1.45);
  if (loopK === k) return; const was = loopK; loopK = k;
  if (a.ride) { if (!PL.dead) av.ride(true); return; } if (av.riding) av.ride(false);
  av.play(a.clip, { fade: k === 'run' || k === 'walk' || k === 'wade' ? .2 : was === 'fly' ? .35 : .3 });
}
// 閃避：鎖定對手時身體保持面向他，依方向選前、後、左、右；沒有目標就是轉身往前閃
function dodge() {
  const tg = XX.target ? XX.target() : null, face = tg ? Math.atan2(tg.x - P.x, tg.z - P.z) : E.yaw;
  if (P.dback) { E.keep = E.yaw; E.keepT = P.dodge + .2; E.back = true; play('dodgeB', { hold: P.dodge + .12 }); return; } E.back = false;
  const d = P.ddir, w = d && tg ? wrap(Math.atan2(d[0], d[1]) - face) : 0, side = Math.abs(w); let k = 'dodge';
  if (side > .9) { k = side > 2.3 ? 'dodgeB' : w > 0 ? 'dodgeL' : 'dodgeR'; E.keep = face; E.keepT = P.dodge + .06; }
  play(k, { hold: P.dodge });
}
const inputs = () => S.keys.has('KeyW') || S.keys.has('KeyA') || S.keys.has('KeyS') || S.keys.has('KeyD') || S.keys.has('ArrowUp') || S.keys.has('ArrowDown') || S.keys.has('ArrowLeft') || S.keys.has('ArrowRight') || typeof VPAD !== 'undefined' && VPAD.act && VPAD.m > 0;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// 想走多快（公尺／秒，0＝放開）：要慢跑的人起步、急轉彎時速度會經過「走」的範圍一兩幀，動作不必跟著換來換去
const wish = () => { if (P.lock || !XX.canMove()) return 0; if (!inputs()) return XX.nav && XX.nav.wish || 0; /* 自動走路：搖桿是借來的，這時已經還回去了 */ const pad = typeof VPAD !== 'undefined' && VPAD.act && VPAD.m > 0, run = S.keys.has('ShiftLeft') || S.keys.has('ShiftRight') || pad && VPAD.m > .92; return (run ? MOVE.run : MOVE.walk) * (typeof window.XX_speedMul === 'function' ? +window.XX_speedMul() || 1 : 1) * (pad ? Math.max(.35, Math.min(1, VPAD.m / .85)) : 1); };
// 腳下的地面：跟主角站的是同一個（地形、石階、橋面、屋裡的地板），動畫每幀只問幾次
const footGround = (x, z) => XX.solid && XX.solid.heroGround ? XX.solid.heroGround(x, z, P.y) : XX.groundY(x, z, P.y);
// 閒站著：偶爾看看身邊的人。鎖定對手、劇情、對話時不插手
const GL = { t: 3, o: null, p: [0, 0, 0] };
function glance(dt) {
  if (loopK !== 'idle' || ONE.act || av.layered || T0() - fightT < tune().combatHold || inputs()) { GL.o = null; GL.t = 2.2; return null; }
  const at = o => { const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz); return !o.hide && !o.dead && !o.hidden && isFinite(d) && d > .9 && d < 7 && Math.abs((o.y || 0) - P.y) < 2.5 && Math.abs(wrap(Math.atan2(dx, dz) - P.yaw)) < 1.25 ? d : 0; };
  if ((GL.t -= dt) <= 0) {
    if (GL.o) { GL.o = null; GL.t = 4 + Math.random() * 6; } else { const L = []; for (const A of [XX.enemySys && XX.enemySys.figures, XX.town && XX.town.npcs]) if (A) for (const o of A) if (at(o)) L.push(o); GL.o = L.length ? L[Math.random() * L.length | 0] : null; GL.t = GL.o ? 1.6 + Math.random() * 1.8 : 2.5; } }
  const o = GL.o; if (!o || !at(o)) { GL.o = null; return null; } GL.p[0] = o.x; GL.p[1] = o.y + 1.5 * (o.scale || o.sc || 1); GL.p[2] = o.z; return GL.p;
}
function drive() {
  const t = T0(), sp = Math.hypot(P.vx, P.vz), Tn = tune(), swim = P.swim && !P.onRaft;
  // ---- 邊緣觸發 ----
  if (P.atk > E.atk + 1e-4 || (P.atk > 0 && E.atk <= 0)) { E.combo = t - E.comboT > .9 ? 0 : (E.combo + 1) % 3; E.comboT = t; const n = XX.combat && XX.combat.comboIdx ? XX.combat.comboIdx() : E.combo; const Q = P.swing; if (Q) play('basic' + ((n % 3) + 1), { hit: Q.hit, len: Q.len, clock: 'atk', hold: Math.min(Q.len, XX.heroBeat.LEGLOCK) / Q.rate }); else play('basic' + ((n % 3) + 1), { hold: P.atk }); }
  if (P.dodge > 0 && E.dodge <= 0 && !swim && !P.fly) dodge(); if (!(P.dodge > 0) && !(E.keepT > 0)) E.yaw = P.yaw;
  if (P.air && !P.fly && !swim) {
    if ((P.jumps | 0) === 1 && E.jumps !== 1 && P.vy > 0 && !(P.atk > 0)) play('jump', { hold: .24 });
    if ((P.jumps | 0) === 2 && E.jumps === 1) play('jump2', { hold: .46 });
    E.airT += dtN;
  } else { if (E.air && E.airT > .22 && !PL.dead && !P.fly && !swim && !av.layered && !(P.dodge > 0) && (!ONE.act || /^jump/.test(ONE.k))) { if (E.fall > 13) play('landHard', { hold: .34 }); else if (sp < 1.2) play('land', { hold: 0 }); } E.airT = 0; } if (P.air) E.fall = Math.max(0, -P.vy);
  if (PL.dead && !(ONE.act && ONE.k === 'dead')) {                 // 倒下：先離開飛劍；人在高處就先往下掉，碰到地面（或水面）才倒。動作被別的事收掉時也會再補上
    if (!E.dead) { stop(); E.deadT = t; } if (av.riding) av.ride(false);
    if (!(P.air && !swim && t - E.deadT < 8 && P.y - ground() > 1.2) && play('dead', { hold: 1e9 }) && av.holding !== 'body') av.sheathe();       // 兵器一併收回鞘裡，不懸在身旁
  }
  if (!PL.dead && E.dead) { stop(); play('rise', { hold: .9 }); }
  E.atk = P.atk; E.dodge = P.dodge; E.jumps = P.air ? P.jumps | 0 : 0; E.air = P.air; E.dead = !!PL.dead;
  if (CHG.on && !(ONE.act && ONE.k === 'charge')) { if (!(LAY.k === 'charge' && av.layered)) play('charge', { hold: 1e9 }); } else if (!CHG.on && (ONE.act && ONE.k === 'charge' && ONE.until > t + 1e8 || LAY.k === 'charge' && av.layered && LAY.until > t + 1e8)) stop();
  // ---- 進行中的單次動作 ----
  if (ONE.act) {
    if (ONE.k === 'stop' && inputs()) ONE.until = 0;                  // 又要走了：立刻讓開
    const a = av.fairy.anim, busy = !!av.busy, tm = a.time;
    if (busy && ONE.act.freeze && tm >= ONE.act.freeze) a.speed = t < ONE.until ? 1e-4 : Math.max(a.speed, 1.4);     // 停住，等換動作
    if (busy && ONE.hit && tm > ONE.hit) a.speed = ONE.out * (HIT.stop > 0 ? .06 : 1);
    const move = sp > Tn.moveMin && !P.fly || P.air || swim;
    if (ONE.loop ? t >= ONE.until || P.dodge > 0 : !busy || (t >= ONE.until && (move || tm >= ONE.end || P.fly && ONE.act.move)) || (swim && !/^(dead|rise)$/.test(ONE.k))) { const nx = !swim && !P.air && !PL.dead && ONE.act.next, mv = sp > Tn.moveMin; ONE.act = null; av.cancel(); loopK = ''; if (nx && nx !== 'idle' && !mv) play(nx, { hold: .5 }); }
  }
  if (av.layered) { const q = av.fairy.anim.over; if (LAY.hit && q.t > LAY.hit) q.speed = LAY.out; if (LAY.a && LAY.a.once) { if (q.t > 1.2) q.t = q.t0 = q.t - 1.2; if (t >= LAY.until) av.unlayer(); } if (swim || PL.dead) av.unlayer(); } else LAY.k = '';
  beatTick(dtN);
  // ---- 循環 ----
  const idle = !P.fly && !swim && !P.air && sp <= Tn.moveMin, tk = t < E.talkT && idle && !PL.meditating; if (tk && t > E.talk0 + .5 && !(XX.ui && XX.ui.talkOpen && XX.ui.talkOpen())) E.talkT = 0;
  // 急停：跑著放開方向鍵。減速只有約 0.2 秒，等到完全停住就太晚，所以掉到走路的速度就開始（腳只剩十公分左右的滑行）
  if (loopK === 'run' && sp > 2.5) { E.runT = t; } const brk = t - E.runT < .3 && sp < Tn.walkMax && !inputs();
  if (!ONE.act && brk && (loopK === 'run' || loopK === 'walk') && !P.air && !P.fly && !swim && !PL.dead && !PL.meditating && !P.onRaft && !S.horse && !av.layered) { E.runT = -9; play('stop', { hold: .26 }); }
  if (!ONE.act) loop(P.fly ? 'fly' : swim ? (sp > .4 ? 'swim' : 'swimIdle') : P.air ? 'fall' : S.horse ? 'ride' : P.onRaft ? 'raft' : PL.meditating ? 'meditate' : sp > Tn.moveMin ? (wading() ? 'wade' : wish() < Tn.walkMax && sp < Tn.walkMax * (loopK === 'walk' ? 1.1 : .9) ? 'walk' : 'run') : tk ? 'talk' : 'idle');
  else if (P.fly !== av.riding && !swim && !PL.dead) av.ride(!!P.fly);
  // ---- 兵器：戰鬥中握在手上，平時收在背後 ----
  let fight = false; try { fight = !!(XX.enemySys && XX.enemySys.inCombat > 0); } catch (e) { /* optional */ } if (fight) fightT = t;
  const la = acts()[loopK], want = la && la.sheathe || ONE.act && ONE.act.sheathe ? 'sheathed' : t - fightT < Tn.combatHold ? 'drawn' : 'sheathed';
  if (av.stance !== want && (!ONE.act || ONE.act.sheathe && ONE.act.freeze == null) && !av.layered && !P.air && !P.fly && !PL.meditating) want === 'drawn' ? av.draw() : av.sheathe();
}
const ground = () => { let y = hAt(P.x, P.z); try { if (XX.groundY) y = Math.max(y, XX.groundY(P.x, P.z, P.y + .5)); } catch (e) { /* 只用地形 */ } return y; };
const wading = () => { const w = waterH(P.x, P.z); return w > P.y + .12 && w - hAt(P.x, P.z) > .12; };
XX.on('playerHit', (left, o) => {
  if (!av || !HERO.ready || PL.dead || o && o.dot) return; const t = T0(), kb = o && +o.kb || 0, Tn = tune(), hard = kb >= Tn.heavy || o && o.interrupt; if (t - E.hurtT < (hard ? .5 : .9) || P.air || P.fly || P.swim || P.dodge > 0) return;
  if (/^(knock|getup|rise)$/.test(ONE.act ? ONE.k : '') || !hard && (ONE.act || P.atk > 0 || PL.castLock > 0 || Math.hypot(P.vx, P.vz) > Tn.runTop)) return;
  E.hurtT = t; if (kb >= Tn.floor && !(PL.castLock > 0)) play('knock', { hold: .5 }); else if (hard) play('hurtHard', { hold: .3 }); else play('hurt', { hold: .22 });
});
// 採集、交談、升級：站著的時候才演；一走動就收
const free = () => av && HERO.ready && !PL.dead && !P.air && !P.fly && !P.swim && !(P.dodge > 0) && !(P.atk > 0) && !(PL.castLock > 0), calm = () => free() && Math.hypot(P.vx, P.vz) < 1.2, turnTo = (x, z) => { if (isFinite(x) && isFinite(z) && Math.hypot(x - P.x, z - P.z) > .3) P.yaw = Math.atan2(x - P.x, z - P.z); };
XX.on('gatherXp', g => { if (!g || !free()) return; const m = g.meta || {}; if (calm()) turnTo(m.x, m.z);      /* 跑著經過時邊跑邊採：只動上半身 */ const pond = isFinite(m.x) && waterH(m.x, m.z) > hAt(m.x, m.z) + .05; play(g.src === 'rock' ? 'mine' : g.src === 'tree' ? 'chop' : g.src === 'node' ? (pond ? 'fish' : 'gather') : 'gather', { hold: .3 }); });
XX.on('rockProspect', r => { if (r && ONE.k === 'mine') turnTo(r.x, r.z); }); XX.on('treeTrain', r => { if (r && ONE.k === 'chop') turnTo(r.x, r.z); });
for (const e of ['farmHarvest']) XX.on(e, r => { if (!(r && r.puppet) && calm() && !ONE.act) play('gather', { hold: .3 }); });
for (const e of ['townTalk', 'peopleTalk']) XX.on(e, () => { E.talkT = T0() + 600; E.talk0 = T0(); });
XX.on('levelup', () => { if (calm() && !(ONE.act && !ONE.act.free) && !(XX.enemySys && XX.enemySys.inCombat > 0)) play('triumph', { hold: .6 }); });

// =====================================================================================================
// 4. 每幀：位置、身體、對外的量測點
// =====================================================================================================
const eA = [0, 0, 0], eB = [0, 0, 0], hnd = [0, 0, 0], base = [0, 0, 0], tip = [0, 0, 0], blade = { base, tip }, bH = [0, 0, 0], bT = [0, 0, 0], mat = new Float32Array(16), vel = [0, 0, 0], wnd = [0, 0, 0];
const streak = { base: [0, 0, 0], tip: [0, 0, 0] }, cutP = [0, 0, 0], cut = [1, 0, 0]; let cutOn = false;
// 兵器尖端正往哪裡走（單位向量，扣掉身體的移動）：受擊的火花與刀痕順著它
function cutDir(p, dt) {
  if (p && cutOn && dt > 0) { const x = p[0] - cutP[0] - P.vx * dt, y = p[1] - cutP[1], z = p[2] - cutP[2] - P.vz * dt, l = Math.hypot(x, y, z); if (l / dt > 3) { cut[0] = x / l; cut[1] = y / l; cut[2] = z / l; } }
  cutOn = !!p; if (p) { cutP[0] = p[0]; cutP[1] = p[1]; cutP[2] = p[2]; } HERO.cut = p ? cut : null;
}
let va, vb, dtN = 0, warp = true, lx = 0, ly = 0, lz = 0, swimK = 0;
function place(dt) {
  const pn = HERO.pin; if (pn) { P.x = pn[0]; P.z = pn[1]; P.y = pn[2]; P.yaw = pn[3]; P.vx = P.vz = 0; }      // 坐在椅子上的場面：位置定住，碰撞不把人推開
  const o = av.object, swim = P.swim && !P.onRaft, sp = Math.hypot(P.vx, P.vz); swimK += ((swim ? 1 : 0) - swimK) * (1 - Math.exp(-dt * 5)); if (swimK < .003) swimK = 0;
  let y = P.y + (HERO.lift || 0) + (P.fly ? Math.sin(time * 2.2) * .06 : 0) + (S.horse ? 1.18 : 0), pitch = P.fly ? HERO.pitch : 0, pv = .9;
  if (E.keepT > 0 && E.back && !(P.dodge > 0)) { if (inputs() || P.atk > 0 || PL.castLock > 0 || CHG.on) face0(); else P.yaw = E.keep; }      // 後閃收步時不轉身
  if (E.keepT > 0) { E.keepT -= dt; E.off = wrap(E.keep - P.yaw); } else E.off *= Math.exp(-dt * 12);      // 側閃：身體仍面向對手，閃完再轉回來
  if (swimK) y += swimK * Math.sin(time * 1.9) * .02;      // 游泳的姿勢在片段裡（原點在水面下 1.15 公尺），這裡只有水波的浮沉
  // 先繞胸口俯仰，再繞前進軸側傾
  q1.setFromAxisAngle(v1.set(0, 1, 0), P.yaw + E.off); q2.setFromAxisAngle(v1.set(1, 0, 0), pitch); q1.multiply(q2); v2.set(0, -pv, 0).applyQuaternion(q1); v2.x += P.x; v2.y += y + pv; v2.z += P.z;
  if (Math.abs(HERO.roll) > .004) { const py = P.y + (P.fly ? .25 : .9); q3.setFromAxisAngle(v1.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), HERO.roll); v2.x -= P.x; v2.y -= py; v2.z -= P.z; v2.applyQuaternion(q3); v2.x += P.x; v2.y += py; v2.z += P.z; q1.premultiply(q3); }
  o.position.copy(v2); o.quaternion.copy(q1); o.updateMatrixWorld(true);
  const d = Math.hypot(P.x - lx, P.y - ly, P.z - lz); lx = P.x; ly = P.y; lz = P.z; if (warp || d > 2.5 + Math.hypot(sp, P.vy || 0) * Math.max(dt, .05) * 2) { warp = false; av.reset(); }      // 傳送：衣髮重新垂好
}
// 更新出錯：先把動作與姿勢清乾淨再試；連續二十次都不行才換替身
function heal() { ONE.act = null; ONE.path = null; ONE.lay = false; SEQ = PEND = null; LAY.k = ''; LAY.a = null; loopK = ''; try { av.heal(); } catch (e) { /* 下一輪再試 */ } }
function tick(dt) {
  if (!dt && HERO.guests.awake) dt = Math.min(.1, XX.rawDt || 0);      // 對話鏡頭裡（遊戲時間停著）：她和對方都還在呼吸
  dtN = dt; if (!va) { va = new LY.GX.Vector3(); vb = new LY.GX.Vector3(); }
  try {
    drive(); place(dt); if (showK < 1) { showK = Math.min(1, showK + Math.min(dt, .1) / .9); if (showK >= 1) standin(false); else if (fig) { standin(true); fig.fade = 1 - clamp((showK - .1) / .6, 0, 1); } }      // 接替身：她從腳往上凝成，替身同時淡去
    // 表情、視線
    const x = HERO.expr, k = x.kiri > .15 ? 1 : 0; av.setExpression('smile', Math.min(1, x.smile)); av.setExpression('angry', k ? .45 * x.kiri : 0); av.setExpression('blink', HERO.blink > 0 ? 1 : 0);
    const st = XX.cam && XX.cam.staged, tg = !st && XX.target ? XX.target() : null, c = S.cam.pos;
    av.lookAt(HERO.lookTarget || (st ? [c[0], c[1], c[2]] : tg ? [tg.x, (tg.y || P.y) + (tg.h || 1.6) * .8, tg.z] : glance(dt)));
    vel[0] = P.vx; vel[1] = P.vy || 0; vel[2] = P.vz; const w = S.wind ? S.wind.s * 1.3 : .2, wd = S.wind ? S.wind.d : 0; wnd[0] = Math.cos(wd) * w; wnd[2] = Math.sin(wd) * w;
    av.update(dt, { velocity: vel, wind: wnd, wish: wish(), groundAt: P.onRaft || S.horse ? null : footGround }); av.distance(Math.hypot(c[0] - P.x, c[1] - P.y - 1, c[2] - P.z) / (XX.lensK || 1)); R.frameToken = FRAME_N;
    // 對外的量測點
    mat.set(av.object.matrixWorld.elements); HERO.matrix = mat; av.hand('R', va); hnd[0] = va.x; hnd[1] = va.y; hnd[2] = va.z; HERO.hand = hnd;
    const ok = av.edge(va, vb), held = ok && !av.riding && av.weapon && !av.weapon.worn && av.holding === 'hand'; if (ok) { base[0] = va.x; base[1] = va.y; base[2] = va.z; tip[0] = vb.x; tip[1] = vb.y; tip[2] = vb.z; }
    HERO.blade = held ? blade : null; const sw = (ONE.act || ONE.lay) && (ONE.path ? ONE.path.trail(ONE.e) : (ONE.act.move || ONE.act.swing) && av.swing), A = ONE.act || ONE.lay && ONE.la;
    HERO.trail = held && sw ? 1 : 0; HERO.weaponKind = av.weapon && av.weapon.grip ? av.weapon.grip.kind : null;
    if (sw && !held && A && (A.move || A.swing) && av.weapon && av.weapon.worn) {                // 拳套：拳風跟著出拳的那隻手
      const cl = LY.CLIPS[resolve(A)], s = cl && cl.hand === 'L' ? 'L' : 'R'; av.hand(s, va); const f = streak; f.base[0] = f.tip[0] = va.x; f.base[2] = f.tip[2] = va.z; f.base[1] = va.y - .10; f.tip[1] = va.y + .09; HERO.streak = f;
    } else HERO.streak = null;
    cutDir(held ? tip : HERO.streak ? HERO.streak.tip : null, dt);
    const b = HERO.board; b.w += ((av.riding ? 1 : 0) - b.w) * (1 - Math.exp(-dt * 5)); if (av.board(va, vb)) { b.hilt = bH; b.tip = bT; bH[0] = va.x; bH[1] = va.y; bH[2] = va.z; bT[0] = vb.x; bT[1] = vb.y; bT[2] = vb.z; } else b.tip = null;
    if (now() > tagT) { tagT = now() + 700; tag(); if (!HERO.guests.busy) wantWeapon(false); watchLevel(); }
    fails = 0; const g = HERO.guests; if (g.tick) try { g.tick(dt); } catch (e) { XX.logErr('heroBody.guests', e); }
  } catch (e) { if (++fails > 20) fail(e, 'tick'); else { if (fails % 5 === 1) heal(); throw e; } }
}

// =====================================================================================================
// 5. 繪製（引擎的 heroDraw 呼叫；GL 狀態由渲染器自己保存與還原）
// =====================================================================================================
const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], cam = { view: null, projection: null }, req = { framebuffer: null, viewport: [0, 0, 1, 1], camera: cam, scene: null, layersMask: 1, pass: 'opaque', srgb: false };
let mv = null, mp = null, late = false, lateFB = null, lateRB = null, lateK = '';
// 引擎在六個呼叫點上的固定狀態（量過：低、中畫質，日夜、陸上、水上、出招）。讓渲染器不必向顯示卡程序逐項讀回來再還原，每幀省下約百次等待
const HS = { def: {}, shadow: { polygonOffset: [1, 1] }, reflection: { frontFace: 0x0900 } };
function into(pass, fb, w, h, mask, view, proj, hs) {
  mv = mv || new LY.GX.Matrix4(); mp = mp || new LY.GX.Matrix4(); mv.fromArray(view); mp.fromArray(proj); cam.view = mv; cam.projection = mp;
  req.framebuffer = fb; req.viewport[2] = w; req.viewport[3] = h; req.scene = scene; req.layersMask = mask; LY.G.uView.value.set(w, h); req.pass = pass; req.state = hs || HS.def; const c = R.info.render.calls;
  flatFirst(true); try { R.renderInto(req); } finally { flatFirst(false); }     // 她的 flat 值（材質格號、描邊色）在同一個三角形裡都相同：取第一個頂點，Direct3D 就不必多一道幾何著色器
  R.hostState = HS.def; const n = R.info.render.calls - c; stats.draws += n; HERO.draws[pass] = n;
}
HERO.draws = {};
// 描邊的粗細照畫面高度等比，平常不到一個像素，靠多重取樣才畫得勻。沒有多重取樣時（R8）那樣的線會斷成一點一點，改成正好一個像素
const ink = h => { const G = LY.G, one = h > 0 && !(SF.samples > 1); G.uRes.value.y = one ? h : 1000; G.uLinePx.value = one ? 1000 / h : 1.35; };
const proj = () => M4.persp(58 * Math.PI / 180, rndW() / rndH(), .08, 5000);
// 她身後看得到水面嗎：水面在場景之後才畫，先畫好的薄紗會把它擋掉一塊 → 這時改在水之後畫
function waterBehind(b) {
  const P = b || S.player; if (P.swim) return false;
  const c = S.cam.pos, wy = WO.o[1]; if (c[1] <= wy + .05) return false;
  for (const h of [.1, .8, 1.5]) for (const s of [-.45, .45]) {
    const x = P.x + Math.cos(S.cam.yaw) * s, z = P.z - Math.sin(S.cam.yaw) * s, y = P.y + h, dy = y - c[1]; if (dy > -.01) continue;
    const t = (wy - c[1]) / dy; if (t < 1 || t > 60) continue; const X = c[0] + (x - c[0]) * t, Z = c[2] + (z - c[2]) * t; if (hAt(X, Z) < wy - .02) return true;
  }
  return false;
}
const whole1 = (o, f) => { const keep = scene; BX = o; scene = o ? o.scene : keep; try { f(o); } finally { BX = null; scene = keep; } };
const seen = b => (XX.sphereVisible || sphereVis)(b.x, b.y + .95, b.z, 1.5);
// 畫面上只有幾十個像素高時（洞府鏡頭拉遠）：改畫第 3 層那副輕網格，不描邊——看不出差別，繪製次數與面數都剩四分之一左右。門檻留一點寬度，來回縮放不會閃
const tiny = b => { const o = b || HERO, q = b || P, c = S.cam.pos, px = (b ? 1.7 : HERO.height || 1.7) * (SF.h || 720) * (XX.lensK || 1) / (1.109 * Math.max(.5, Math.hypot(c[0] - q.x, c[1] - q.y - 1, c[2] - q.z))); return o.tiny = !HERO.studio && !HERO.light && px < (o.tiny ? 60 : 54); };
function draw(pass, target) {
  if (!SM.tex && pass !== 'opaque') return;
  const w = SF.w, h = SF.h, mask = tier(CFG.outline) && !(AQ.lite && !HERO.light) ? 3 : 1;     // 第 0 層本體、第 1 層描邊（R8 輕量不畫）；第 2、3 層是投影與倒影專用的輕網格
  const me = HERO.visible, GL = HERO.guests, others = HERO.studio ? GL.list.filter(g => g.on && g.studio) : GL.list.filter(g => g.on && g.k > 0);
  if (pass === 'shadow') { if (!me) return; feed(null, 0); into('shadow', SM.fbs[SM.cur.slot], SM.size, SM.size, 4, I4, VP, HS.shadow); return; }
  if (!me && !others.length) { late = false; return; }
  const pr = proj(), view = M4.mul(invert(pr), VP); ink(h);
  // 由遠到近，主角也排在裡面（薄紗要從遠的先疊）。others 通常 0～2 位
  const L0 = GL.tmp; L0.length = 0; if (me) L0.push(null); for (const g of others) L0.push(g); if (L0.length > 1) { const c = S.cam.pos, d = b => { const q = b || P; return (q.x - c[0]) ** 2 + (q.z - c[2]) ** 2; }; L0.sort((a, b) => d(b) - d(a)); }
  const each = (p, fb, W, H, m, st, lt) => { for (const b of L0) { if (b && p !== 'late' && !b.vis) continue; whole1(b, () => { feed(HERO.studio ? HERO.light : null, lt); const c0 = R.info.render.calls, t1 = R.info.render.triangles; into(p, fb, W, H, m !== 8 && (p === 'opaque' && !lt ? tiny(b) : (b || HERO).tiny) ? 8 : m, view, pr, st); if (b) { b.draws[pass] = R.info.render.calls - c0; b.tris[pass] = R.info.render.triangles - t1; } }); } };
  if (pass === 'reflection') { if (GQ.q('water') === 'low' || GQ.q('water') === 'med') { L0.length = 0; if (me) L0.push(null); }      // 中低畫質：倒影裡只有主角，和輕量人偶相同
    each('opaque', RFL.fb, RFL.w, RFL.h, 8, HS.reflection, 0); return; }
  if (pass === 'opaque') { for (const g of others) g.vis = seen(g); each('opaque', SF.ms, w, h, mask, undefined, 0); return; }
  if (pass === 'sheer') { late = !HERO.studio && L0.some(b => (!b || b.vis) && waterBehind(b)); if (late) return; each('transparent', SF.ms, w, h, mask, undefined, 0); return; }
  if (pass === 'sheerLate' && late) {
    let fb = target || null;
    if (fb) { const k = w + 'x' + h; if (lateK !== k || lateC !== SF.color) { lateK = k; lateC = SF.color; if (!lateFB) { lateFB = gl.createFramebuffer(); lateRB = gl.createRenderbuffer(); } gl.bindRenderbuffer(gl.RENDERBUFFER, lateRB); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, lateFB); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, SF.color, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, lateRB); } fb = lateFB; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);     // 只給薄紗自己用的深度；跟場景的遮擋在著色器裡比 SF.dt
    each('transparent', fb, w, h, mask, undefined, 1); feed(null, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target || null); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.colorMask(false, false, false, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true);
  }
}
let lateC = null;

// =====================================================================================================
// 6. 快照：把她單獨畫進一張透明底的小圖（頭像、紙娃娃、殘影都用它）
// =====================================================================================================
const SN = { fb: null, rb: null, w: 0, h: 0 };
function target(tex, w, h) { if (!SN.fb) { SN.fb = gl.createFramebuffer(); SN.rb = gl.createRenderbuffer(); } gl.bindRenderbuffer(gl.RENDERBUFFER, SN.rb); if (SN.w !== w || SN.h !== h) { SN.w = w; SN.h = h; gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); } gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, SN.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, SN.rb); gl.viewport(0, 0, w, h); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); return SN.fb; }
const STUDIO = yaw => ({ dir: [Math.sin(yaw + .5), .75, Math.cos(yaw + .5)], sun: [1.02, 1, .98], shade: [.90, .89, .94] });
/** HERO.snapshot({ w, h, focus:.5（身高比例）, size:1.9（畫面高幾公尺）, yaw:0（0＝正面）, pitch:0, light, ss:2 }) → 透明底 canvas；還沒準備好時為 null。在 XX.drawUI／事件裡呼叫都可以 */
HERO.snapshot = o => HERO.ready ? shoot(av, null, o) : null;
function shoot(who, sc, o) {
  if (gl.isContextLost()) return null; const hgt = o && o.height || HERO.height, keep = scene; o = Object.assign({ w: 256, h: 256, focus: .5, size: 1.9, yaw: 0, pitch: 0, ss: 2 }, o); const w = Math.round(o.w * o.ss), h = Math.round(o.h * o.ss);
  const fb0 = gl.getParameter(gl.FRAMEBUFFER_BINDING), vp0 = gl.getParameter(gl.VIEWPORT), tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  const fb = target(tex, w, h), cy = P.y + (HERO.lift || 0) + hgt * o.focus, f = 22 * Math.PI / 180, D = o.size / (2 * Math.tan(f / 2)), a = P.yaw + o.yaw, cp = Math.cos(o.pitch), eye = [P.x + Math.sin(a) * cp * D, cy + Math.sin(o.pitch) * D, P.z + Math.cos(a) * cp * D];
  const pr = M4.persp(f, w / h, D * .2, D * 3), vw = M4.lookAt(eye, [P.x, cy, P.z], [0, 1, 0]); feed(o.light || STUDIO(a), 0); ink(0); who.distance(0); if (sc) scene = sc; try { into('opaque', fb, w, h, 3, vw, pr); into('transparent', fb, w, h, 3, vw, pr); } finally { scene = keep; } feed(null, 0);
  const px = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, fb0); gl.viewport(...vp0); gl.deleteTexture(tex);
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; const id = x.createImageData(w, h); for (let y = 0; y < h; y++) id.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(id, 0, 0);
  const r = document.createElement('canvas'); r.width = o.w; r.height = o.h; const rx = r.getContext('2d'); rx.imageSmoothingQuality = 'high'; rx.drawImage(c, 0, 0, o.w, o.h); return r;
}
// 卡片上的小圖：背後養一個最輕的模特兒，換上指定的造型拍一張。一次一件、排在主角換裝的隊伍裡，不搶畫面；model(null) 收掉
let mdl = null, mdlScene = null, mdlWant = 0;      // mdlWant：創角、裝備頁在等替身，場上人物的製作先讓路
/** HERO.model(look, opts) → canvas｜null（被 stopIf() 或主角的新要求打斷）。opts 同 snapshot；look 是整套造型 */
HERO.model = (look, opts) => { mdlWant++; return serial(async () => {
  if (!look) { if (mdl) mdl.dispose(); mdl = null; return null; }
  const o = Object.assign({}, opts), off = () => dead || lookQ || o.stopIf && o.stopIf(); if (!HERO.ready || off()) return null;
  try {
    const c = clean(look);
    if (!mdl || bodyKey(mdl.look) !== bodyKey(c)) { if (mdl) { mdl.dispose(); mdl = null; } mdl = await make(c, 'low', { bare: true, keepDetail: true, stopIf: off }); tagOf(mdl); mdlScene = new LY.GX.Scene(); mdlScene.add(mdl.object); }
    else { LY.setDetail('low'); try { await mdl.setLook(whole(look, mdl)); } finally { LY.setDetail(HERO.level); } tagOf(mdl); }
    if (dead) return null; const a = mdl, F = a.fairy.rig.form, ob = a.object;
    ob.position.set(P.x, P.y + (HERO.lift || 0), P.z); ob.rotation.set(0, P.yaw, 0); ob.updateMatrixWorld(true); a.reset(); for (let i = 0; i < 14; i++) { a.update(1 / 20, { velocity: [0, 0, 0], wind: [0, 0, 0] }); if (i % 5 === 4) await soon(); }
    ob.position.set(P.x, P.y + (HERO.lift || 0), P.z); ob.rotation.set(0, P.yaw, 0); ob.updateMatrixWorld(true);
    return shoot(a, mdlScene, Object.assign({ height: (F ? F.H : 1.69) * (1 + .075 * ((a.look.body && a.look.body.height) || 0)) }, o));
  } catch (e) { if (e !== STOP) XX.logErr('heroBody.model', e); return null; }
}).finally(() => { mdlWant--; }); };
// ---- 素景攝影棚：創角頁開著時不畫世界，只有主角、柔光背景與腳下的影子（render() 在 HERO.studio 有值時走短路） ----
const ST_VS = 'out vec2 vN;void main(){vN=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(vN,.99999,1.);}';
const ST_FS = `in vec2 vN;out vec4 o;uniform mat4 sI;uniform vec4 sF,sP;uniform vec3 sA,sB,sC,sD;
float hs(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec4 a=sI*vec4(vN,-1.,1.),b=sI*vec4(vN,1.,1.);vec3 p=a.xyz/a.w,d=normalize(b.xyz/b.w-p);
 vec2 q=(vN-sP.xy)*vec2(sP.z,1.);float l=length(q-vec2(0.,.10));
 vec3 c=mix(sA,sB,exp(-l*l*.62));c=mix(c,sB*1.03,.30*smoothstep(.905,.885,l));c=mix(c,sD,.32*smoothstep(.016,.004,abs(l-.90)));
 for(int i=0;i<3;i++){float f=float(i),h=-.36-.15*f+.10*sin(q.x*(1.5+.5*f)+f*2.1+.6)+.045*sin(q.x*(4.1+f)+f*5.)+.012*sin(q.x*13.+f*3.);c=mix(c,mix(sB,sD,.13+.10*f),smoothstep(.02,-.02,q.y-h)*smoothstep(-.42,.02,q.y-h)*.62);}
 float e=max(-d.y,1e-4),t=(p.y-sF.y)/e;vec2 g=(p+d*t).xz-sF.xz;float r=length(g),k=step(d.y,0.)*smoothstep(6.5,1.6,r);
 vec3 fl=mix(sC,sB,.55*exp(-r*r*.35));fl=mix(fl,sD,.16*smoothstep(.020,.006,abs(r-1.02))+.10*smoothstep(.016,.006,abs(r-1.10)));
 float s=.50*exp(-dot(g,g)/.050)+.30*exp(-dot(g-sF.w*vec2(0.,1.),g)/.26);c=mix(c,fl,k);c=mix(c,sD*.72,clamp(s,0.,.62)*step(d.y,0.));
 c*=1.-.20*smoothstep(.75,1.75,length(vN*vec2(.95,1.)));o=vec4(c+(hs(gl_FragCoord.xy)-.5)/255.,1.);}`;
const ST_TONE = { morning: ['#a9b7b4', '#eee6d3', '#c9c5b4', '#6d7f7e'], day: ['#93aeb9', '#e3ece9', '#bccac9', '#54727e'], dusk: ['#a88a86', '#f1d8bd', '#cdaf9d', '#7a4f50'], night: ['#1e2638', '#4c5d7c', '#2f3a52', '#8fa3c4'] }, stH = {};
const stC = h => stH[h] || (stH[h] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
let stP = null, stOk = null;
/** 開關攝影棚：{ tone:'morning'|'day'|'dusk'|'night', cx, cy }（cx、cy 是人物在畫面上的位置，-1..1）；null 關掉 */
HERO.setStudio = o => {
  if (!o) { HERO.studio = null; return; } if (HERO.studio) { Object.assign(HERO.studio, o); return; }
  HERO.studio = Object.assign({ tone: 'morning', cx: 0, cy: 0, draw() {
    const T = ST_TONE[this.tone] || ST_TONE.morning; if (!stP) { stOk = stOk || progLate(ST_VS, ST_FS); if (!stOk()) { gl.clearColor(...stC(T[0]), 1); gl.clear(gl.COLOR_BUFFER_BIT); return; } stP = program(ST_VS, ST_FS, 'heroStudio'); }
    const p = stP; gl.useProgram(p); gl.uniformMatrix4fv(p.u('sI'), false, invVP); gl.uniform4f(p.u('sF'), P.x, P.y + (HERO.lift || 0), P.z, 0); gl.uniform4f(p.u('sP'), this.cx, this.cy, SF.w / Math.max(1, SF.h), 0);
    gl.uniform3fv(p.u('sA'), stC(T[0])); gl.uniform3fv(p.u('sB'), stC(T[1])); gl.uniform3fv(p.u('sC'), stC(T[2])); gl.uniform3fv(p.u('sD'), stC(T[3])); gl.depthMask(false); gl.bindVertexArray(fsVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.depthMask(true); stats.draws++;
  } }, o);
};
// ---- 殘影：拍一張面向鏡頭的剪影，立成一片加亮的看板（不必重畫十幾萬個三角形） ----
const GH = { list: [], max: 5, w: 192, h: 256, prog: null, ok: null, size: 2.5 };
const GVS = 'uniform vec4 gA;uniform vec4 gR;uniform vec3 gU;out vec2 vUV;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vUV=q;q=q*2.-1.;gl_Position=uVP*vec4(gA.xyz+gR.xyz*q.x*gR.w+gU*q.y*gA.w,1.);}';
const GFS = 'in vec2 vUV;out vec4 o;uniform sampler2D gT;uniform vec3 gC;uniform float gK;uniform highp sampler2D uSceneD;void main(){if(gl_FragCoord.z>texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)discard;vec4 t=texture(gT,vUV);if(t.a<.05)discard;float l=dot(t.rgb,vec3(.3,.59,.11));o=vec4(gC*(.10+.55*l*l)*gK,1.);}';
HERO.ghost = function () {               // 拍下現在的姿勢（下一次 drawGhosts 之前）
  if (!HERO.ready) return false; let g = GH.list.find(q => !q.on); if (!g) { if (GH.list.length < GH.max) { g = { on: false, tex: XX.makeTex(GH.w, GH.h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR), p: [0, 0, 0] }; GH.list.push(g); } else g = GH.list.reduce((a, b) => a.t < b.t ? a : b); }
  const fb0 = gl.getParameter(gl.FRAMEBUFFER_BINDING), vp0 = gl.getParameter(gl.VIEWPORT), c = S.cam.pos, m = g.p; m[0] = P.x; m[1] = P.y + (HERO.lift || 0) + .92; m[2] = P.z; const D = Math.max(1, Math.hypot(c[0] - m[0], c[1] - m[1], c[2] - m[2])), f = 2 * Math.atan(GH.size / 2 / D);
  const fb = target(g.tex, GH.w, GH.h), pr = M4.persp(f, GH.w / GH.h, Math.max(.05, D - 2.5), D + 3), vw = M4.lookAt(c.slice(), m, [0, 1, 0]); /* 要用複本：鏡頭模組認得 S.cam.pos 這個陣列，會把目標換成鏡頭自己的注視點 */ feed(null, 0); U.hk_uSMOn.value = 0; into('opaque', fb, GH.w, GH.h, 1, vw, pr); feed(null, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, fb0); gl.viewport(...vp0);
  g.r = [vw[0], vw[4], vw[8]]; g.u = [vw[1], vw[5], vw[9]]; g.t = XX.time; g.on = true; return true;
};
HERO.drawGhosts = function (life, cA, cB) {     // 在 XX.drawFxLate 裡呼叫（混合加亮、對 SF.dt 比深度）
  let any = false; const t = XX.time; for (const g of GH.list) { if (g.on && (t - g.t > life || t < g.t)) g.on = false; any = any || g.on; } if (!any) return;
  if (!GH.prog) { if (!GH.ok) GH.ok = progLate(GVS, GFS); if (!GH.ok()) return; GH.prog = program(GVS, GFS, 'heroGhost'); }
  const p = GH.prog; gl.useProgram(p); setCommon(p); gl.uniform1i(p.u('gT'), 7); gl.bindVertexArray(fsVAO); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
  for (const g of GH.list) { if (!g.on) continue; const k = 1 - (t - g.t) / life; XX.bindTex(g.tex); gl.uniform4f(p.u('gA'), g.p[0], g.p[1], g.p[2], GH.size / 2); gl.uniform4f(p.u('gR'), g.r[0], g.r[1], g.r[2], GH.size / 2 * GH.w / GH.h); gl.uniform3fv(p.u('gU'), g.u); gl.uniform3f(p.u('gC'), lerp(cB[0], cA[0], k), lerp(cB[1], cA[1], k), lerp(cB[2], cA[2], k)); gl.uniform1f(p.u('gK'), k * k * 1.5); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); stats.draws++; }
  gl.bindVertexArray(null);
};

// =====================================================================================================
// 7. 造型與兵器
// =====================================================================================================
const LOOK0 = { outfit: 'shuangyue', hair: 'yunfeng' };
/** 目錄與色票（創角、工具用）；漣月的程式還沒載入時會先載入 */
HERO.lookTables = () => { LY = LY || (window.XX_LIANYUE ? window.XX_LIANYUE() : null); return LY ? { OUTFITS: LY.OUTFITS, HAIRS: LY.HAIRS, DYES: LY.DYES, SWORDS: LY.SWORDS, DEFAULT: LY.DEFAULT_LOOK, clean: LY.cleanLook, EYES: LY.EYES, FACES: LY.FACES, MOUTHS: LY.MOUTHS, BODY: LY.BODY, HANDLES: LY.HANDLES, RANGE: LY.RANGE, PALETTE: LY.PALETTE, dyesOf: LY.dyesOf, SCHEMES: LY.SCHEMES, LOOKS: LY.LOOKS, ELEMENTS: LY.ELEMENTS, TIERS: LY.TIERS, FORMS: LY.FORMS, faceChoices: LY.faceChoices, hairChoices: LY.hairChoices, outfitChoices: LY.outfitChoices, PARTS: LY.PARTS, FACE_TYPES: LY.FACE_TYPES, BUILDS: LY.BUILDS, formOf: LY.formOf } : null; };
Object.defineProperty(HERO, 'look', { get: () => av ? av.look : null, configurable: true });
// 「整套換成 l」：漣月的 setLook 是局部合併，這裡把 l 沒提到、身上卻有的欄位補成 null（＝還原）
function whole(l, who) {
  const c = LY.cleanLook(l || LOOK0), n = (who || av).look, d = c.form ? LY.FORMS[c.form].look : LOOK0, o = { outfit: c.outfit || d.outfit, hair: c.hair || d.hair }, g = (a, b) => { const r = {}; for (const k in a || {}) r[k] = null; for (const k in b || {}) r[k] = b[k]; return r; }, f = c.face || {};
  o.colors = g(n.colors, c.colors); o.body = g(n.body, c.body); o.face = g(n.face, f); o.face.eye = f.eye || 'apricot'; o.face.pts = g(n.face && n.face.pts, f.pts); if (!f.pts && (f.shape || f.mouth)) delete o.face.pts; if (c.form) o.form = c.form; return o;
}
let lookQ = null, lookBusy = null;
const clean = l => LY.cleanLook(l || LOOK0);
/** 換成另一副身體。備妥之前舊的留在場上；途中又要別的就作廢 */
async function otherBody(l) {
  const c = clean(l), k = bodyKey(c), q = HERO.level, t0 = now(); if (lookQ && lookQ.l === l) lookQ = null;
  HERO.forming = { k: 0 }; XX.emit('charForming', true);
  try {
    let a = spare && spare.k === k && spare.q === q ? spare.a : null; if (a) spare = null;
    else a = await make(c, q, { progress: v => { if (HERO.forming) HERO.forming.k = v; }, stopIf: () => dead || lookQ && bodyKey(clean(lookQ.l)) !== k });
    if (XX.state === 'play') await calm0(); if (dead) { a.dispose(); return; }
    const was = bodyKey(av.look), old = swapIn(a); stale = false; if (keepOn) { dropSpare(); spare = { k: was, q, a: old }; } else old.dispose();
    HERO.stats.body = Math.round(now() - t0); if (!lookQ) lookQ = { l, live: false };          // 髮、衣、顏色由平常那條路補齊（同一副備用的身體可能穿著別的）
  } catch (e) { if (e !== STOP) { if (!lookQ) throw e; XX.logErr('heroBody.form', e); } }
  finally { if (!lookQ || bodyKey(clean(lookQ.l)) === bodyKey(av && av.look)) { HERO.forming = null; XX.emit('charForming', false); } }
}
/** 換成這個造型（整套取代；null＝她原本的樣子）。建立前呼叫會等建立完再套用；連續呼叫只做最後一次。
 *  opts.live：拖曳中，只動顏色、骨架與輪廓，放手後要再不帶 live 呼叫一次。回傳 Promise */
HERO.setLook = async function (l, opts) {
  if (CAST) return HERO.whenReady;                                                                 // 指定了人物：造型不跟著存檔走
  if (!await HERO.whenReady || dead) return false; lookQ = { l, live: !!(opts && opts.live) }; if (lookBusy) return lookBusy;
  return lookBusy = serial(async () => {
    try {
      while (lookQ && !dead) {
        if (bodyKey(clean(lookQ.l)) !== bodyKey(av.look)) { await otherBody(lookQ.l); continue; }
        const q = lookQ, p = whole(q.l), n = av.look, swap = p.outfit !== n.outfit || p.hair !== n.hair; lookQ = null;
        const nz = o => { const r = {}; for (const k in o) if (o[k] != null) r[k] = o[k]; return r; }, st = o => JSON.stringify(Object.entries(nz(o)).sort());
        if (st(p.colors) === st(n.colors)) delete p.colors; if (st(p.body) === st(n.body) && (q.live || !stale)) delete p.body;          // 沒變的不送：身形會重建布料，臉會重算表情
        if (p.face.pts !== undefined && st(Object.assign({}, p.face, { pts: null })) === st(Object.assign({}, n.face, { pts: null })) && st(p.face.pts) === st(n.face.pts) && (q.live || !stale)) delete p.face;
        if (!q.live) stale = false; else if (p.body || p.face) stale = true;
        await av.setLook(p, { live: q.live }); tall(); if (swap) { tag(); warp = true; }
      }
      return true;
    } catch (e) { XX.logErr('heroBody.setLook', e); return false; } finally { lookBusy = null; }
  });
};
const tall = () => { if (!av) return; HERO.height = (av.fairy.rig.form ? av.fairy.rig.form.H : 1.69) * (1 + .075 * ((av.look.body && av.look.body.height) || 0)); };   // 身高跟著體型滑桿
let stale = false;                      // 拖曳過、還沒重算表情
/** 先把一套衣服／髮型建好但不穿上（創角頁閒著時做，點下去就不必等） */
HERO.lookBusy = () => lookBusy || lookQ;      // 換裝還沒做完時是 Promise
HERO.bone = n => (av && HERO.kind === 'lianyue' && av.bone ? av.bone(n) : null);      // 骨頭現在的世界矩陣（綁東西在身上）
HERO.addClips = L => !!LY && (LY.addClips(L), true);      // 別的檔加動作（拜師的跪、叩、奉茶：99-zs-shifu-1b-rite.js）
HERO.preloadLook = l => !av || dead || CAST ? Promise.resolve(false) : serial(async () => { try { await av.fairy.preload(l); tag(); await warmUp(av.object); return true; } catch (e) { XX.logErr('heroBody.preload', e); return false; } });
// ---- 臉上的拉點（創角「描容」用）：世界座標與反解 ----
const HV = { a: null, r: null, q: null };
HERO.faceDot = (id, side) => { const h = av && LY.HANDLES[id]; if (!h) return null; HV.a = HV.a || new LY.GX.Vector3(); const v = av.fairy.handlePos(h, side, HV.a); return [v.x, v.y, v.z]; };
/** 頭的朝向：f 正面、r 角色左側（世界座標單位向量） */
HERO.faceAxes = () => { if (!av) return null; const V = LY.GX.Vector3, q = (HV.q = HV.q || new LY.GX.Quaternion()); av.fairy.bone('head').getWorldQuaternion(q); const f = new V(0, 0, 1).applyQuaternion(q), r = new V(1, 0, 0).applyQuaternion(q); return { f: [f.x, f.y, f.z], r: [r.x, r.y, r.z] }; };
/** 在畫面上把拉點拖了世界向量 d（公尺），鏡頭看出去的方向 eye → 新的位移 [x,y,z] 公釐 */
HERO.facePull = (id, side, v0, d, eye) => {
  const h = av && LY.HANDLES[id]; if (!h) return null; const V = LY.GX.Vector3, q = (HV.q = HV.q || new LY.GX.Quaternion()); av.fairy.bone('head').getWorldQuaternion(q).invert(); const s = 1000 / (1 + .075 * ((av.look.body && av.look.body.height) || 0));
  const a = new V(d[0], d[1], d[2]).applyQuaternion(q).multiplyScalar(s), e = new V(eye[0], eye[1], eye[2]).applyQuaternion(q).normalize(); if (side < 0) { a.x = -a.x; e.x = -e.x; } const m = h.max, lim = v => v.map(x => Math.round(clamp(x, -m, m) * 100) / 100);
  return lim(av.fairy.solveHandle(id, v0, [h.mid ? 0 : a.x, a.y, a.z], [e.x, e.y, e.z], lim));
};
// ---- 兵器與法衣：對照表在 51-hero-gear.js ----
let wpnK = '', tintK = '';
function wantWeapon(first) {
  let o = null, tint = null;
  av.quiet = !!(XX.hush && XX.hush.on);
  try { const T = tune().weapon, w = XX.heroGear ? XX.heroGear.now() : { weapon: null }; o = HERO.weaponOverride || w.weapon || T.none; tint = w.tint || null; } catch (e) { o = 'mujian'; }
  o = typeof o === 'object' ? o : { id: o }; const tk = JSON.stringify(tint); if (tk !== tintK) { tintK = tk; av.setOverlay(tint); }
  const k = JSON.stringify(o); if (k === wpnK) return; const mesh = !wpnK || JSON.parse(wpnK).id !== o.id || JSON.parse(wpnK).tier !== o.tier; wpnK = k;
  av.equip(Object.assign({ tier: 0, elements: [] }, o)).then(() => { tag(); if (!first && mesh) warmUp(av.object); }).catch(e => XX.logErr('heroBody.equip', e));
}
/** 指定兵器 { id, tier, elements } 或名稱；null 回到依裝備自動選 */
HERO.setWeapon = o => { HERO.weaponOverride = o || null; if (av) wantWeapon(false); };
HERO.weaponCache = () => LY && LY.cacheStats ? LY.cacheStats() : null;      // 給量測：{ live, idle, bytes }；閒置的最多留 4 份
XX.on('hush', on => { if (av) av.quiet = !!on; });
XX.on('equipChanged', () => { if (av && !dead && HERO.ready && !HERO.guests.busy) wantWeapon(false); });      // 正在用較低的精細度做別人：等他做完（tick 會再問）
Object.defineProperty(HERO, 'renderer', { get: () => R, configurable: true });    // 給量測：renderer.info.programs / memory / render
Object.defineProperty(HERO, 'avatar', { get: () => av, configurable: true });      // 給測試與工具；遊戲模組不要用

// =====================================================================================================
// 8. 替身：她還沒好（或失敗）時，場上由 figKit 的人物頂著，絕不會看不見主角
// =====================================================================================================
let fig = null;
function standin(on) {
  const E2 = XX.enemySys && XX.enemySys.figures;
  if (!on || !E2) { if (fig) { fig.hide = true; const i = E2 ? E2.indexOf(fig) : -1; if (i >= 0) E2.splice(i, 1); fig.dead = true; fig = null; } HERO.standin = on ? 'kid' : null; return; }
  if (!fig) { fig = { T: { model: 'human' }, who: '沈家姑娘', name: '', look: ((av && av.look.form) || CAST && CAST.form || (XX.hero && XX.hero.get && XX.hero.get() && XX.hero.get().look || {}).form || '')[0] === 'm' ? 'man,young,teal,topknot,sword' : 'woman,young,white,sword', x: P.x, y: P.y, z: P.z, yaw: P.yaw, mv: 0, seed: .3, state: 'idle' }; E2.push(fig); }
  const sp = Math.hypot(P.vx, P.vz); fig.x = P.x; fig.y = P.y + (HERO.lift || 0); fig.z = P.z; fig.yaw = P.yaw; fig.mv = P.air || P.fly ? 0 : clamp(sp / 5, 0, 1); fig.pose = PL.meditating ? 'sit' : PL.dead ? 'kneel' : P.fly ? 'guard' : ''; fig.state = P.dodge > 0 ? 'dodge' : P.atk > 0 ? 'strike' : 'idle'; fig.cur = P.atk > 0 ? { anim: 'slash' } : null; fig.hide = !HERO.visible;
  HERO.standin = 'fig';
}
HERO.tick = null;
XX.reg('lateTick', function heroStandin() { if (!HERO.ready) standin(XX.state !== 'title' || HERO.kind === 'fallback'); if (frT && now() - frT > 400) pump(); }, 'heroStandin');   // drawUI 停著時（拍照工具）仍把排隊的暖機做完
XX.reg('drawUI', function heroPump() { pump(); }, 'heroPump');
// 載入畫面還在的時候先把她的程式叫醒（這一段會卡住主執行緒，寫在載入畫面上）；其餘的部件、著色器照舊一幀一幀做，不讓玩家等
window.XX_heroBoot = async () => { start(); if (HERO.woken) await HERO.woken; };
XX.onReady(function heroBodyInit() { setTimeout(start, 4000); });      // 萬一載入流程沒有叫（工具頁），自己開始
XX.playClip = function (name, rate, opts) { return HERO.play(name, Object.assign({ rate: rate || 1 }, opts || null)); };
XX.stopClip = function () { HERO.stop(); };
XX.hasClips = () => HERO.ready;

// =====================================================================================================
// 9. 場上其他精緻人物。這裡只管「做一副、畫一副、收一副」；誰在什麼時候出現由 49-fine-people.js 決定
//    一位 g：{ av, scene, x, y, z（腳底）, on, k 0..1（網點淡入）, amb（室內燈光下的天光，可省）, flash [r,g,b,強度], vis, studio }
// =====================================================================================================
const GS = HERO.guests = { hero: () => av, list: [], tmp: [], budget: 3, busy: false, awake: false, tick: null,
  /** 另做一位。o：{ look, weapon（省略＝空手）, level, stopIf, progress }；主角要換裝時會讓路，回傳 null（之後再試） */
  make: o => serial(async () => {
    const off = () => dead || !!lookQ || swapping || mdlWant > 0 || !!(o.stopIf && o.stopIf()); if (!HERO.ready || off()) return null; GS.busy = true; const t0 = now(), n0 = FRAME_N, f0 = LY.setSlice(GS.budget); let a = null;
    try { a = await make(clean(o.look), o.level || 'low', { guest: true, weapon: o.weapon || null, keepDetail: true, stopIf: off, progress: o.progress }); } catch (e) { if (e !== STOP) throw e; return null; } finally { LY.setSlice(f0); GS.busy = false; }
    const g = { av: a, scene: new LY.GX.Scene(), x: 0, y: 0, z: 0, on: false, k: 1, amb: null, flash: null, vis: true, studio: false, draws: {}, tris: {}, ms: Math.round(now() - t0), frames: FRAME_N - n0, height: a.fairy.rig.form ? a.fairy.rig.form.H : 1.69 }; g.scene.add(a.object); GS.list.push(g); try { await rehearse(g); } catch (e) { XX.logErr('heroBody.rehearse', e); } g.ms = Math.round(now() - t0); g.frames = FRAME_N - n0; return g;
  }),
  drop(g) { const i = GS.list.indexOf(g); if (i >= 0) GS.list.splice(i, 1); g.on = false; unwarm(g.av.object); try { g.av.dispose(); } catch (e) { XX.logErr('heroBody.guestDrop', e); } },
  /** 只換兵器：照這一副自己的精細度做，不跟著主角的 */
  equip: (g, w, level) => serial(async () => { if (dead || GS.list.indexOf(g) < 0) return; const f0 = HERO.level; LY.setDetail(level || 'low'); let p; try { p = g.av.equip(w); } finally { LY.setDetail(f0); } await p; if (GS.list.indexOf(g) >= 0) await GS.refresh(g); }),
  /** 換了兵器、衣服之後：描邊歸層、暖機 */
  refresh(g) { tagOf(g.av); return warmUp(g.av.object, true); },
  get lib() { return LY; }
};
/** 排練：第一次算姿勢、第一次畫都特別慢。露面之前先算一次，再把部件分幾幀各畫一次（網點濃度趨近 0，一個像素也不留），真的出場那一幀就不會頓 */
async function rehearse(g) {
  const drawn = async () => { const n = FRAME_N, t = now(); do await frame(); while (FRAME_N < n + 2 && now() - t < 4000 && !dead); };      // 等真的畫過（frame() 在很慢的機器上會提早回來）
  const P = S.player, a = g.av, L = [], put = () => { g.x = P.x; g.y = P.y; g.z = P.z; a.object.position.set(g.x, g.y, g.z); a.object.updateMatrixWorld(true); }; await frame(); put(); a.reset(); a.distance(5); a.update(1 / 60);
  a.object.traverse(o => { if (o.material && o.geometry) L.push([o, o.layers.mask]); }); g.k = 1e-5; await frame();
  try { for (let i = 0; i < L.length && !dead; i += 3) { L.forEach(([o, m], j) => { o.layers.mask = j >= i && j < i + 3 ? m : 0; }); put(); g.on = true; await drawn(); } } finally { g.on = false; g.k = 1; for (const [o, m] of L) o.layers.mask = m; }
}
function guestShadow(c) { if (!HERO.ready || dead || HERO.studio || c.i !== 0 && !(XX.interior && XX.interior.active)) return; for (const g of GS.list) if (g.on && g.k > .65 && c.vis(g.x, g.y + .9, g.z, 1.3)) { const late = lagging(g); try { whole1(g, () => { feed(null, 0); into('shadow', SM.fbs[SM.cur.slot], SM.size, SM.size, 4, I4, VP, HS.shadow); }); } finally { if (late) { g.lagOn = false; R.frameToken = FRAME_N; } } } }
/** 慢半拍的影子（體格寫了 lag 秒數的人：血煞真人）：骨架留一小串過去的矩陣，畫投影時換上 lag 秒前的那一份，畫完再換回來。一個人、每幀多傳一次骨骼貼圖 */
function lagging(g) {
  const rig = g.av.fairy.rig, sec = rig.form && rig.form.lag, sk = rig.skeleton; if (!sec || !sk) return false;
  if (g.lagOf !== sk) { g.lagOf = sk; const Q = g.lagQ = [], up = sk.update; sk.update = function () {
    if (g.lagOn) { const t = now() / 1e3 - sec, M = this.boneMatrices; let i = 0; while (i < Q.length - 2 && Q[i + 1].t < t) i++; const a = Q[i], b = Q[i + 1] || a, f = b === a ? 0 : clamp((t - a.t) / (b.t - a.t), 0, 1); for (let j = 0; j < M.length; j++) M[j] = a.m[j] + (b.m[j] - a.m[j]) * f; return; }
    up.call(this); const t = now() / 1e3, z = Q[Q.length - 1]; if (z && (t < z.t || t - z.t > 1.2)) Q.length = 0; else if (z && t - z.t < .03) return; Q.push({ t, m: Q.length > 2 && Q[1].t < t - sec - .1 ? (r => (r.set(this.boneMatrices), r))(Q.shift().m) : this.boneMatrices.slice() }); }; }
  if (g.lagQ.length < 2 || now() / 1e3 - g.lagQ[g.lagQ.length - 1].t > 1.2) return false; R.frameToken = FRAME_N + .5; return g.lagOn = true;
}
guestShadow.interior = true; XX.reg('drawShadow', guestShadow, 'fine:shadow');
