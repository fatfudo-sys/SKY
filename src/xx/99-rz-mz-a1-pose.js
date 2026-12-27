// 99-rz-mz-a1-pose.js — 魔宗人物的動作。手臂用兩節 IK：寫的是「手在哪裡、兵器指哪裡」，不是一節一節的角度。
//   一個姿態（key）：{ h 髖轉, m 髖移, w 腰, c 胸, hd 頭, R 右手 [x, y, z], D 右手兵器的方向, L 左手, E 左手兵器的方向, f [左腳 x, 左腳 z, 右腳 x, 右腳 z] 的增量, g 左手握在桿上離右手多遠（0 = 不握）, u 1 = 兵器的方向以天地為準、不跟著胸口轉 }
//   座標是站直時的身體座標（胸口怎麼動，手就跟著怎麼動）。招式的進度只看 A.pull / A.hit，所以預警時間不變。
//   F.pose(style, P) 回傳 mobKit 的 pose 函數；style 在 STY。說明：docs/modules/demon-folk.md
const XX = window.XX, KIT = XX && XX.mobKit, F = XX && XX.mz && XX.mz.folk; if (!F || !F.kit) return;
const { sst, clamp, norm3, cross3 } = KIT.math, AN = KIT.anim, { tipUp, gaze } = KIT.arm, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot;
const N = 32, OF = { h: [0, 3], m: [3, 3], w: [6, 3], c: [9, 3], hd: [12, 3], R: [15, 3], D: [18, 3], L: [21, 3], E: [24, 3], f: [27, 4] };       // 31：g；u 另記
const mk = (base, k) => { const v = base ? Float32Array.from(base) : new Float32Array(N + 1); for (const n in k) if (OF[n]) for (let i = 0; i < OF[n][1]; i++) v[OF[n][0] + i] = k[n][i]; if (k.g != null) v[31] = k.g; if (k.u != null) v[32] = k.u; return v; };
const V = new Float32Array(N + 1), add = (k, w) => { if (w !== 0) for (let i = 0; i <= N; i++) V[i] += k[i] * w; };

// ===============================================================================================================
// 姿態表。R 的 x 為負（右手在他的右邊）。i 站、a 戒備、r 跑（沒給就用 a）；招式 [蓄, 途中, 出]
// ===============================================================================================================
const STY = F.styles = {};
const style = (n, o) => { const i = mk(null, o.i), S = { i, a: mk(i, o.a || {}), r: mk(i, o.r || o.a || {}), k: {} }; for (const q in o.k) S.k[q] = o.k[q].map(e => mk(S.a, e)); for (const [a, c] of Object.entries(o.as || {})) S.k[a] = S.k[c]; S.any = S.k[o.any || 'sweep']; S.o = o; return STY[n] = S; };
const FT = { sweep: [.04, .16, -.02, -.14], thrust: [.02, .30, -.02, -.20] };
// 單刀
style('dao', {
  i: { R: [-.245, .93, .06], D: [-.10, -.62, .78], L: [.235, .93, .05], E: [0, -.3, 1], c: [.03, .05, 0], f: [.02, .05, -.03, -.05] },
  a: { R: [-.25, 1.10, .26], D: [.16, .55, .82], L: [.16, 1.14, .24], c: [.10, -.22, 0], w: [.05, -.10, 0], hd: [-.08, .28, 0], m: [0, -.055, 0], f: [.05, .15, -.05, -.15] },
  r: { R: [-.26, 1.06, .02], D: [-.05, -.10, -1], L: [.18, 1.12, .20], c: [.22, 0, 0], w: [.06, 0, 0], hd: [-.20, 0, 0] },
  k: {
    sweep: [{ R: [-.30, 1.50, -.10], D: [-.35, .62, -.70], L: [.10, 1.22, .34], c: [.02, -.62, .04], w: [0, -.30, 0], hd: [0, .75, 0], m: [-.03, -.05, -.07], f: FT.sweep }, { R: [-.10, 1.32, .50], D: [-.10, .35, .93], L: [.22, 1.10, .06], c: [.12, .1, 0] }, { R: [.10, 1.02, .40], D: [.86, -.36, .38], L: [.30, 1.12, -.18], c: [.26, .62, -.05], w: [.10, .28, 0], hd: [-.12, -.70, 0], m: [.03, -.12, .12], f: [.04, .30, -.03, -.20] }],
    bite: [{ R: [-.24, 1.14, -.20], D: [0, .06, 1], L: [.10, 1.26, .38], c: [.04, -.55, 0], w: [0, -.24, 0], hd: [0, .7, 0], m: [0, -.06, -.10], f: FT.sweep }, { R: [-.16, 1.28, .30], D: [0, .04, 1] }, { R: [-.08, 1.34, .56], D: [.03, -.02, 1], L: [.30, 1.12, -.26], c: [.22, .55, 0], w: [.10, .24, 0], hd: [-.18, -.66, 0], m: [0, -.13, .17], f: FT.thrust }],
    slam: [{ R: [-.12, 1.78, -.02], D: [0, .35, -.94], L: [-.02, 1.70, .02], c: [-.20, -.10, 0], w: [-.12, 0, 0], hd: [.10, .1, 0], m: [0, .02, -.06], f: FT.sweep }, { R: [-.08, 1.66, .46], D: [0, .80, .60], L: [0, 1.58, .42] }, { R: [-.06, .96, .46], D: [.02, -.42, .90], L: [.10, 1.0, .36], c: [.46, .06, 0], w: [.22, 0, 0], hd: [-.42, 0, 0], m: [0, -.17, .13], f: FT.thrust }],
    cast: [{ L: [.13, 1.10, .16], R: [-.30, 1.02, -.02], D: [-.2, -.3, .9], c: [.10, .42, 0], w: [.05, .2, 0], hd: [-.05, -.5, 0], m: [0, -.07, -.05] }, { L: [.10, 1.34, .44] }, { L: [.24, 1.36, .54], R: [-.34, 1.08, -.16], D: [-.4, .1, .8], c: [.14, -.42, 0], w: [.04, -.2, 0], hd: [-.05, .5, 0], m: [0, -.08, .08], f: FT.thrust }]
  }, as: { dash: 'sweep', leap: 'slam', roar: 'cast', breath: 'cast', summon: 'cast', rain: 'cast', whirl: 'sweep' }
});
// 雙短刃
style('twin', {
  i: { R: [-.235, .93, .07], D: [.05, -.55, .83], L: [.235, .93, .07], E: [-.05, -.55, .83], c: [.04, 0, 0], f: [.0, .06, -.0, -.05] },
  a: { R: [-.20, 1.08, .28], D: [.35, .45, .80], L: [.20, 1.24, .30], E: [-.55, .35, .74], c: [.16, -.12, 0], w: [.08, 0, 0], hd: [-.14, .12, 0], m: [0, -.09, 0], f: [.06, .16, -.06, -.16] },
  r: { R: [-.28, 1.06, -.12], D: [-.15, .1, -1], L: [.28, 1.06, -.12], E: [.15, .1, -1], c: [.30, 0, 0], w: [.10, 0, 0], hd: [-.30, 0, 0] },
  k: {
    sweep: [{ R: [-.34, 1.42, -.02], D: [-.5, .7, -.2], L: [.34, 1.42, -.02], E: [.5, .7, -.2], c: [-.06, 0, 0], m: [0, -.08, -.08], hd: [.05, 0, 0], f: FT.sweep }, { R: [-.12, 1.30, .48], D: [.1, .1, 1], L: [.12, 1.36, .48], E: [-.1, .1, 1] }, { R: [.16, 1.04, .38], D: [.86, -.2, .4], L: [-.16, 1.16, .38], E: [-.86, -.1, .4], c: [.30, 0, 0], w: [.12, 0, 0], hd: [-.25, 0, 0], m: [0, -.15, .14], f: FT.thrust }],
    bite: [{ R: [-.26, 1.16, -.16], D: [.0, .1, 1], L: [.10, 1.30, .34], E: [-.6, .2, .7], c: [.08, -.5, 0], w: [0, -.2, 0], hd: [0, .6, 0], m: [0, -.10, -.08], f: FT.sweep }, { R: [-.14, 1.30, .36] }, { R: [-.05, 1.32, .54], D: [0, 0, 1], L: [.30, 1.06, -.20], E: [.3, .1, -.9], c: [.24, .5, 0], w: [.1, .2, 0], hd: [-.2, -.6, 0], m: [0, -.16, .16], f: FT.thrust }],
    cast: [{ L: [.12, 1.10, .14], E: [0, .8, .5], c: [.10, .35, 0], hd: [-.05, -.4, 0], m: [0, -.09, -.05] }, { L: [.12, 1.36, .44] }, { L: [.24, 1.34, .52], E: [.3, .5, .8], c: [.14, -.35, 0], hd: [-.05, .42, 0], m: [0, -.1, .08], f: FT.thrust }]
  }, as: { dash: 'bite', slam: 'sweep', leap: 'sweep', roar: 'cast', breath: 'cast', summon: 'cast', rain: 'cast', whirl: 'sweep' }
});
// 長槍、鉤槍：兩手
style('spear', {
  i: { R: [-.27, 1.02, .10], D: [-.02, 1, .03], L: [.235, .93, .05], u: 1, c: [.02, .06, 0], f: [.02, .05, -.03, -.04] },
  a: { R: [-.24, 1.06, -.08], D: [.66, .14, .74], L: [.04, 1.12, .24], g: .40, u: 0, c: [.10, -.52, 0], w: [.05, -.20, 0], h: [0, -.15, 0], hd: [-.10, .80, 0], m: [0, -.09, 0], f: [.05, .20, -.07, -.18] },
  r: { R: [-.24, 1.04, -.06], D: [.42, .14, .90], L: [.02, 1.10, .28], g: .38, u: 0, c: [.24, -.2, 0], w: [.06, 0, 0], hd: [-.20, .25, 0] },
  k: {
    bite: [{ R: [-.26, 1.10, -.22], D: [.85, .08, .52], g: .44, c: [.02, -.75, 0], w: [0, -.3, 0], hd: [0, 1.0, 0], m: [0, -.10, -.14], f: FT.sweep }, { R: [-.18, 1.16, .10], D: [.55, .06, .84], g: .30 }, { R: [-.06, 1.23, .29], D: [0, .02, 1], g: .13, c: [.24, 0, 0], w: [.1, 0, 0], hd: [-.18, 0, 0], m: [0, -.16, .22], f: [.04, .38, -.04, -.26] }],
    sweep: [{ R: [-.34, 1.30, -.06], D: [-.80, .35, -.35], g: -.30, c: [0, -.72, 0], w: [0, -.32, 0], hd: [0, .95, 0], m: [0, -.07, -.06], f: FT.sweep }, { R: [-.18, 1.18, .34], D: [0, .12, 1], g: -.28 }, { R: [.06, 1.08, .34], D: [.90, -.12, .40], g: -.20, c: [.18, .66, 0], w: [.06, .3, 0], hd: [-.1, -.85, 0], m: [0, -.13, .12], f: [.04, .28, -.04, -.18] }],
    slam: [{ R: [-.14, 1.66, -.02], D: [0, .62, -.6], g: -.24, c: [-.18, -.1, 0], w: [-.12, 0, 0], hd: [.08, .1, 0], m: [0, .02, -.05], f: FT.sweep }, { R: [-.10, 1.56, .40], D: [0, .7, .7], g: -.24 }, { R: [-.08, 1.02, .40], D: [0, -.22, 1], g: -.24, c: [.44, .05, 0], w: [.2, 0, 0], hd: [-.4, 0, 0], m: [0, -.18, .12], f: FT.thrust }]
  }, as: { dash: 'bite', leap: 'slam', roar: 'slam', cast: 'slam', breath: 'slam', summon: 'slam', rain: 'slam', whirl: 'sweep' }
});
// 九環大刀：肩扛、兩手
style('great', {
  i: { R: [-.20, 1.24, .20], D: [-.22, .55, -.80], L: [.235, .93, .05], c: [.0, .08, 0], f: [.05, .05, -.05, -.04] },
  a: { R: [-.20, 1.06, .20], D: [.08, .72, .62], L: [.02, .98, .14], g: -.11, c: [.12, -.35, 0], w: [.05, -.12, 0], hd: [-.08, .45, 0], m: [0, -.10, 0], f: [.08, .18, -.08, -.18] },
  r: { R: [-.24, 1.16, .10], D: [-.25, .35, -.90], L: [.20, 1.10, .22], g: 0, c: [.26, 0, 0], w: [.08, 0, 0], hd: [-.22, 0, 0] },
  k: {
    sweep: [{ R: [-.36, 1.34, -.12], D: [-.70, .42, -.50], g: 0, L: [-.02, 1.28, .22], c: [0, -.85, .04], w: [0, -.36, 0], hd: [0, 1.0, 0], m: [-.04, -.10, -.08], f: FT.sweep }, { R: [-.12, 1.20, .48], D: [-.05, .08, 1], g: -.11 }, { R: [.14, 1.08, .36], D: [.93, -.10, .10], g: -.11, c: [.22, .80, -.06], w: [.08, .34, 0], hd: [-.08, -.95, 0], m: [.05, -.16, .12], f: [.06, .34, -.06, -.22] }],
    slam: [{ R: [-.10, 1.76, -.04], D: [.02, .10, -1], g: -.11, c: [-.24, 0, 0], w: [-.16, 0, 0], hd: [.12, 0, 0], m: [0, .03, -.08], f: FT.sweep }, { R: [-.06, 1.68, .44], D: [0, .72, .70], g: -.11 }, { R: [-.04, .84, .46], D: [.02, -.30, .95], g: -.11, c: [.56, 0, 0], w: [.26, 0, 0], hd: [-.48, 0, 0], m: [0, -.24, .14], f: [.06, .36, -.06, -.26] }],
    whirl: [{ R: [-.36, 1.20, .02], D: [-.90, .06, -.2], g: 0, L: [.26, 1.22, .22], c: [.08, -.9, 0], w: [0, -.4, 0], hd: [0, .9, 0], m: [0, -.17, 0], f: [.10, .10, -.10, -.10] }, { R: [-.22, 1.18, .38], D: [-.5, .02, .8], g: 0, L: [.40, 1.26, -.05] }, { R: [-.24, 1.18, .36], D: [-.55, 0, .8], g: 0, L: [.42, 1.28, -.10], c: [.12, .3, 0], w: [.0, .1, 0], hd: [0, 0, 0], m: [0, -.16, 0], f: [.10, .10, -.10, -.10] }]
  }, as: { bite: 'sweep', dash: 'slam', leap: 'slam', roar: 'slam', cast: 'slam', breath: 'slam', summon: 'slam', rain: 'slam' }
});
// 提燈：右手舉鉤桿，燈在頭側；左手按袖
style('lamp', {
  i: { R: [-.33, 1.16, .20], D: [-.22, .955, .15], L: [.10, 1.04, .19], u: 1, c: [.02, .04, 0], hd: [.04, 0, 0], f: [.0, .04, -.0, -.03] },
  a: { R: [-.33, 1.22, .24], D: [-.20, .93, .28], L: [.17, 1.10, .24], c: [.08, -.24, 0], w: [.04, -.1, 0], hd: [-.05, .30, 0], m: [0, -.05, 0], f: [.04, .14, -.04, -.14] },
  k: {
    bite: [{ R: [-.28, 1.18, -.12], D: [.68, .30, .67], g: .34, u: 0, c: [.02, -.6, 0], w: [0, -.24, 0], hd: [0, .8, 0], m: [0, -.07, -.10], f: FT.sweep }, { R: [-.16, 1.20, .16], D: [.3, .18, .95], g: .26, u: 0 }, { R: [-.06, 1.21, .29], D: [0, .06, 1], g: .14, u: 0, c: [.24, 0, 0], w: [.1, 0, 0], hd: [-.18, 0, 0], m: [0, -.14, .18], f: FT.thrust }],
    sweep: [{ R: [-.34, 1.34, -.04], D: [-.7, .6, -.2], g: -.28, u: 0, c: [0, -.62, 0], w: [0, -.28, 0], hd: [0, .8, 0], m: [0, -.06, -.05], f: FT.sweep }, { R: [-.16, 1.22, .36], D: [0, .3, 1], g: -.26, u: 0 }, { R: [.06, 1.12, .33], D: [.86, .06, .45], g: -.20, u: 0, c: [.16, .6, 0], w: [.05, .28, 0], hd: [-.1, -.75, 0], m: [0, -.12, .10], f: FT.thrust }],
    cast: [{ R: [-.30, 1.34, .02], D: [-.20, .92, -.20], L: [.14, 1.12, .22], c: [-.06, -.35, 0], hd: [.02, .4, 0], m: [0, -.03, -.06], f: FT.sweep }, { R: [-.22, 1.48, .34], D: [0, .85, .5] }, { R: [-.18, 1.26, .46], D: [.05, .40, .90], L: [.26, 1.16, .10], c: [.20, .32, 0], w: [.08, .1, 0], hd: [-.12, -.36, 0], m: [0, -.10, .12], f: FT.thrust }],
    raise: [{ R: [-.22, 1.90, .10], D: [-.05, 1, .06], L: [.32, 1.10, .16], u: 1, c: [-.12, 0, 0], w: [-.08, 0, 0], hd: [-.18, 0, 0], m: [0, .015, 0], f: [.06, .02, -.06, -.02] }, { R: [-.22, 1.94, .12], D: [0, 1, .1], L: [.42, 1.24, .12] }, { R: [-.22, 1.72, .30], D: [0, .94, .34], L: [.36, 1.56, .10], c: [.06, 0, 0], hd: [-.10, 0, 0], m: [0, -.03, 0] }]
  }, as: { summon: 'raise', roar: 'raise', dash: 'bite', slam: 'cast', leap: 'cast', breath: 'cast', rain: 'raise', whirl: 'sweep' }
});
// 執幡：桿身靠右肩直立，兩手一高一低
style('flag', {
  i: { R: [-.17, 1.22, .22], D: [-.05, 1, .05], L: [.02, .98, .22], g: -.26, u: 1, c: [.02, -.10, 0], hd: [0, .12, 0], f: [.03, .04, -.03, -.03] },
  a: { R: [-.17, 1.28, .26], D: [-.10, .97, .20], g: -.32, u: 1, c: [.08, -.30, 0], w: [.03, -.1, 0], hd: [-.05, .38, 0], m: [0, -.06, 0], f: [.06, .16, -.06, -.16] },
  k: {
    sweep: [{ R: [-.32, 1.36, -.02], D: [-.82, .52, -.25], g: -.34, u: 0, c: [0, -.72, .05], w: [0, -.32, 0], hd: [0, .92, 0], m: [-.03, -.08, -.06], f: FT.sweep }, { R: [-.14, 1.24, .38], D: [-.05, .30, .95], g: -.34, u: 0 }, { R: [.08, 1.14, .32], D: [.88, .20, .38], g: -.24, u: 0, c: [.18, .70, -.05], w: [.06, .32, 0], hd: [-.1, -.85, 0], m: [.03, -.15, .12], f: [.05, .30, -.05, -.20] }],
    slam: [{ R: [-.14, 1.66, .16], D: [0, 1, 0], g: -.34, u: 1, c: [-.12, 0, 0], w: [-.08, 0, 0], hd: [.02, 0, 0], m: [0, .02, 0], f: [.07, .03, -.07, -.03] }, { R: [-.14, 1.50, .24], D: [0, 1, .04], u: 1 }, { R: [-.14, 1.14, .30], D: [0, 1, .06], g: -.30, u: 1, c: [.26, 0, 0], w: [.12, 0, 0], hd: [-.20, 0, 0], m: [0, -.14, .04], f: [.09, .10, -.09, -.12] }],
    cast: [{ R: [-.22, 1.40, -.02], D: [-.20, .80, -.55], g: -.32, u: 0, c: [-.10, -.4, 0], w: [-.05, -.1, 0], hd: [.04, .5, 0], m: [0, -.04, -.08], f: FT.sweep }, { R: [-.12, 1.44, .40], D: [0, .80, .60], g: -.32, u: 0 }, { R: [-.10, 1.12, .44], D: [.02, .30, .95], g: -.32, u: 0, c: [.32, .15, 0], w: [.14, 0, 0], hd: [-.28, -.15, 0], m: [0, -.16, .16], f: FT.thrust }]
  }, as: { bite: 'cast', dash: 'cast', leap: 'slam', roar: 'slam', summon: 'slam', breath: 'cast', rain: 'slam', whirl: 'sweep' }
});
// 血符師：左手捏訣，右手執筆
style('seal', {
  i: { R: [-.12, 1.10, .23], D: [.55, .60, .55], L: [.12, 1.06, .22], E: [0, 1, .2], c: [.0, 0, 0], hd: [.06, 0, 0], f: [-.01, .03, .01, -.02] },
  a: { R: [-.24, 1.18, .30], D: [.20, .75, .62], L: [.17, 1.26, .34], c: [.06, -.10, 0], hd: [-.02, .1, 0], m: [0, -.03, 0], f: [.02, .10, -.02, -.10] },
  k: {
    cast: [{ R: [-.30, 1.46, .10], D: [-.1, .9, -.1], L: [.10, 1.22, .36], c: [-.06, -.45, 0], w: [0, -.15, 0], hd: [.02, .5, 0], m: [0, -.02, -.05], f: FT.sweep }, { R: [-.10, 1.46, .46], D: [.2, .5, .8] }, { R: [-.04, 1.28, .52], D: [.35, .10, .92], L: [.26, 1.20, .08], c: [.12, .35, 0], w: [.05, .1, 0], hd: [-.08, -.36, 0], m: [0, -.07, .10], f: FT.thrust }],
    rain: [{ R: [-.36, 1.84, .10], D: [-.2, .97, .1], L: [.36, 1.84, .10], c: [-.12, 0, 0], w: [-.06, 0, 0], hd: [-.12, 0, 0], m: [0, .02, -.03] }, { R: [-.22, 1.56, .40], D: [0, .6, .8], L: [.22, 1.56, .40] }, { R: [-.17, .98, .42], D: [.15, -.45, .88], L: [.17, .98, .42], c: [.26, 0, 0], w: [.12, 0, 0], hd: [-.22, 0, 0], m: [0, -.13, .05], f: [.04, .12, -.04, -.12] }],
    slam: [{ R: [-.20, 1.18, .12], D: [.5, .7, .3], L: [.20, 1.18, .12], c: [.10, 0, 0], w: [.06, 0, 0], hd: [.02, 0, 0], m: [0, -.07, -.06] }, { R: [-.22, 1.24, .42], L: [.22, 1.24, .42] }, { R: [-.36, 1.28, .40], D: [-.5, .4, .75], L: [.36, 1.28, .40], c: [-.02, 0, 0], hd: [-.06, 0, 0], m: [0, -.06, .06], f: [.05, .16, -.05, -.14] }]
  }, any: 'cast', as: { sweep: 'slam', bite: 'slam', dash: 'cast', leap: 'slam', roar: 'rain', breath: 'cast', summon: 'rain', whirl: 'slam' }
});
// 殿前血衛：左手大盾在身前，右手短戟
style('guard', {
  i: { R: [-.29, 1.04, .14], D: [-.03, 1, .03], u: 1, L: [.215, .90, .27], E: [0, 1, 0], c: [.0, .04, 0], f: [.06, .06, -.05, -.05] },
  a: { R: [-.30, 1.16, .02], D: [.10, .35, .92], u: 0, L: [.07, 1.16, .40], c: [.12, -.42, 0], w: [.04, -.15, 0], hd: [-.08, .55, 0], m: [0, -.12, 0], f: [.09, .20, -.09, -.18] },
  k: {
    bite: [{ L: [.12, 1.12, .18], R: [-.32, 1.10, -.10], D: [0, .3, .95], c: [.02, .35, 0], w: [0, .15, 0], hd: [0, -.4, 0], m: [0, -.12, -.12], f: FT.sweep }, { L: [.04, 1.18, .44] }, { L: [.02, 1.22, .56], R: [-.34, 1.06, -.22], D: [-.1, .3, .9], c: [.28, -.40, 0], w: [.1, -.15, 0], hd: [-.18, .5, 0], m: [0, -.15, .22], f: [.05, .36, -.05, -.24] }],
    sweep: [{ R: [-.40, 1.42, -.10], D: [-.72, .60, -.35], L: [.24, 1.10, .30], c: [0, -.80, .04], w: [0, -.34, 0], hd: [0, 1.0, 0], m: [0, -.10, -.08], f: FT.sweep }, { R: [-.16, 1.30, .48], D: [-.05, .15, 1], L: [.32, 1.08, .20] }, { R: [.10, 1.12, .40], D: [.92, -.14, .28], L: [.36, 1.08, .02], c: [.22, .72, -.05], w: [.08, .32, 0], hd: [-.1, -.9, 0], m: [.04, -.17, .14], f: [.06, .32, -.06, -.22] }],
    slam: [{ R: [-.16, 1.78, .0], D: [0, .3, -.9], L: [.22, 1.14, .30], c: [-.20, -.1, 0], w: [-.12, 0, 0], hd: [.08, .1, 0], m: [0, .02, -.06], f: FT.sweep }, { R: [-.12, 1.66, .44], D: [0, .75, .65] }, { R: [-.08, 1.0, .48], D: [0, -.32, .95], L: [.30, 1.02, .16], c: [.46, .05, 0], w: [.22, 0, 0], hd: [-.42, 0, 0], m: [0, -.2, .14], f: FT.thrust }],
    dash: [{ L: [.05, 1.14, .30], R: [-.32, 1.10, -.12], D: [0, .1, 1], c: [.22, -.2, 0], w: [.08, 0, 0], hd: [-.16, .3, 0], m: [0, -.20, -.12], f: FT.sweep }, { L: [.02, 1.20, .44] }, { L: [.02, 1.20, .50], R: [-.34, 1.10, -.16], D: [0, .1, 1], c: [.34, -.25, 0], w: [.12, 0, 0], hd: [-.26, .3, 0], m: [0, -.16, .16] }]
  }, as: { leap: 'slam', roar: 'slam', cast: 'slam', breath: 'slam', summon: 'slam', rain: 'slam', whirl: 'sweep' }
});

// ===============================================================================================================
// 兩節手臂、垂掛
// ===============================================================================================================
const Q3 = (r, i, x, y, z, o) => { const R = r.R, P = r.P, q = i * 9, p = i * 3, a = r.rest; x -= a[p]; y -= a[p + 1]; z -= a[p + 2]; o[0] = P[p] + R[q] * x + R[q + 1] * y + R[q + 2] * z; o[1] = P[p + 1] + R[q + 3] * x + R[q + 4] * y + R[q + 5] * z; o[2] = P[p + 2] + R[q + 6] * x + R[q + 7] * y + R[q + 8] * z; return o; };
const rotV = (r, i, x, y, z, o) => { const R = r.R, q = i * 9; o[0] = R[q] * x + R[q + 1] * y + R[q + 2] * z; o[1] = R[q + 3] * x + R[q + 4] * y + R[q + 5] * z; o[2] = R[q + 6] * x + R[q + 7] * y + R[q + 8] * z; return o; };
const setR = (r, i, X, Y, Z) => { const R = r.R, o = i * 9; for (let k = 0; k < 3; k++) { R[o + k * 3] = X[k]; R[o + k * 3 + 1] = Y[k]; R[o + k * 3 + 2] = Z[k]; } r.done[i] = 1; };
const child = (r, i) => { const p = r.par[i], a = i * 3, o = r.off; const R = r.R, q = p * 9, P = r.P, x = o[a], y = o[a + 1], z = o[a + 2]; P[a] = P[p * 3] + R[q] * x + R[q + 1] * y + R[q + 2] * z; P[a + 1] = P[p * 3 + 1] + R[q + 3] * x + R[q + 4] * y + R[q + 5] * z; P[a + 2] = P[p * 3 + 2] + R[q + 6] * x + R[q + 7] * y + R[q + 8] * z; };
const armRig = (r, s) => { const L = r.addLeg('arm' + s, 'fore' + s, null, 'hand' + s, { pole: [s === 'L' ? .35 : -.35, -.1, -1] }); r.legs.pop(); r.ikOf[L.a] = -1; return L; };
const FD = [0, 0, 0], T1 = [0, 0, 0], T2 = [0, 0, 0], HX = [0, 0, 0], HY = [0, 0, 0], HZ = [0, 0, 0];
// 手腕到 (tx, ty, tz)，肘朝 (px, py, pz)。前臂方向留在 FD
function reach(r, L, tx, ty, tz, px, py, pz) {
  const P = r.P, a = L.a * 3, sx = P[a], sy = P[a + 1], sz = P[a + 2]; let dx = tx - sx, dy = ty - sy, dz = tz - sz, d = hyp(dx, dy, dz) || 1e-5; const mx = L.reach * .992, mn = abs(L.l1 - L.l2) + .06, k = d > mx ? mx / d : d < mn ? mn / d : 1; dx *= k; dy *= k; dz *= k; d *= k; tx = sx + dx; ty = sy + dy; tz = sz + dz;
  const ux = dx / d, uy = dy / d, uz = dz / d, q = px * ux + py * uy + pz * uz; let vx = px - ux * q, vy = py - uy * q, vz = pz - uz * q; const l = hyp(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l; const x1 = clamp((L.l1 * L.l1 - L.l2 * L.l2 + d * d) / (2 * d), -L.l1, L.l1), y1 = Math.sqrt(max(0, L.l1 * L.l1 - x1 * x1)), kx = sx + ux * x1 + vx * y1, ky = sy + uy * x1 + vy * y1, kz = sz + uz * x1 + vz * y1;
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, aim = (i, bs, x, y, z) => r._aim(i, bs, x, y, z, ny * z - nz * y, nz * x - nx * z, nx * y - ny * x); aim(L.a, L.b1, (kx - sx) / L.l1, (ky - sy) / L.l1, (kz - sz) / L.l1); FD[0] = (tx - kx) / L.l2; FD[1] = (ty - ky) / L.l2; FD[2] = (tz - kz) / L.l2; aim(L.b, L.b2, FD[0], FD[1], FD[2]); const b = L.b * 3, f = L.f * 3; P[b] = kx; P[b + 1] = ky; P[b + 2] = kz; P[f] = tx; P[f + 1] = ty; P[f + 2] = tz;
}
// 手掌：兵器軸 = Z，拳面順著前臂
function grip(r, L, Z) { const l = hyp(Z[0], Z[1], Z[2]) || 1; HZ[0] = Z[0] / l; HZ[1] = Z[1] / l; HZ[2] = Z[2] / l; let q = FD[0] * HZ[0] + FD[1] * HZ[1] + FD[2] * HZ[2], w = -HZ[1] * .30; HY[0] = -(FD[0] - HZ[0] * q) + (0 - HZ[0] * w) * 0; HY[1] = -(FD[1] - HZ[1] * q) + .28 * (1 - HZ[1] * HZ[1]); HY[2] = -(FD[2] - HZ[2] * q) - .28 * HZ[1] * HZ[2]; HY[0] -= .28 * HZ[1] * HZ[0]; const m = hyp(HY[0], HY[1], HY[2]) || 1; HY[0] /= m; HY[1] /= m; HY[2] /= m; HX[0] = HY[1] * HZ[2] - HY[2] * HZ[1]; HX[1] = HY[2] * HZ[0] - HY[0] * HZ[2]; HX[2] = HY[0] * HZ[1] - HY[1] * HZ[0]; setR(r, L.f, HX, HY, HZ); }
const E9 = new Float64Array(9), eul = KIT.math.eul;
// 掛著的東西：朝下垂，只跟著上一節轉身（yaw），再加擺動
function plumb(r, i, ax, az, yw) { child(r, i); const o = r.par[i] * 9, R = r.R; const y = yw != null ? yw : Math.atan2(R[o + 2], R[o + 8]); eul(ax, y, az, E9); const q = i * 9; for (let k = 0; k < 9; k++) R[q + k] = E9[k]; r.done[i] = 1; }
const chain = (r, n) => { const o = []; for (let i = 0; r.B[n + i] != null; i++) o.push(r.B[n + i]); return o; };
F.ik = { reach, grip, plumb, armRig, Q3, rotV };

// ===============================================================================================================
// 一個人
// ===============================================================================================================
F.pose = function (name, P) {
  const S = STY[name]; const gx = P.G[0] - P.J.hand[0], gy = P.G[1] - P.J.hand[1], gz = P.G[2] - P.J.hand[2], old = P.old || 0, heavy = P.heavy || 0, sway = P.sway == null ? 1 : P.sway;
  return function (r, A, e) {
    if (e.mime && !(A.die > 0)) { const m = e.mime; A.ak = m.ak || ''; A.pull = m.pull || 0; A.hit = m.hit || 0; A.wp = m.wp != null ? m.wp : A.pull; }      // 操練、念咒：不是真的出手，借同一套動作（99-rz-mz-c1-posts.js）
    const B = r.B, t = A.t, d = A.die, fl = A.fl || 0; if (!r.aL) { r.aL = armRig(r, 'L'); r.aR = armRig(r, 'R'); r.cs = {}; for (const n of ['kl', 'kr', 'kc', 'kd', 'kb', 'hr', 'cp', 'ss', 'lm', 'fl']) r.cs[n] = chain(r, n); }
    const s = AN.biped(r, A, e, { stride: .90 - .12 * old, lift: .115 }), p = s.ph * TAU, run = s.run, w = s.arm, v = s.v, fast = sst(2.0, 3.6, v), k = S.k[A.ak] || S.any, pl = d > 0 ? 0 : A.pull, ht = d > 0 ? 0 : A.hit, act = min(1, pl + ht);
    const al = r.spring(e.aggro || e.state === 'windup' || act > .3 ? 1 : 0, 1.6, .85) * (1 - sst(0, .12, d)), rn = fast * (1 - act);
    // 姿態混合：站 → 戒備 → 跑，再蓋上招式
    V.fill(0); { const q = 1 - act, a = clamp(al, 0, 1) * (1 - rn); add(S.i, q * (1 - a - rn)); add(S.a, q * a); add(S.r, q * rn); if (act > 0) { const m = ht > 0 && pl > 0 ? 4 * pl * ht : 0, n = act / (pl + ht + m); add(k[0], pl * n); add(k[1], m * n); add(k[2], ht * n); } }
    const br = A.br, lim = old * sin(p) * run, gF = 1 - .8 * sst(0, .2, d), idl = (1 - act) * (1 - run), sh = sin(t * .43 + 2) * sin(t * .19), whirl = A.ak === 'whirl' && d <= 0 ? ht : 0;
    // 腳
    const st = (1 - run) * gF; for (const L of r.legs) { const l = L.side > 0; L.tx += V[l ? 27 : 29] * st + L.side * (.012 + .03 * heavy) * st; L.tz += V[l ? 28 : 30] * st; L.fy = L.side * (.16 + .12 * heavy) * (1 - run * .7); if (act > 0 && st > 0) { const q = sin(PI * clamp(ht, 0, 1)); if (l && pl > 0) L.ty += q * .05; if (!l && V[30] < -.12) { L.fp += clamp((-V[30] - .12) * 3, 0, .6) * st; L.ty += clamp((-V[30] - .12) * .35, 0, .06) * st; } } }
    // 軀幹
    const by = s.bob * (1.1 + heavy * .5) - .016 - .030 * fast + br * .003 - .02 * old; r.mov(B.hips, V[3] + .014 * sin(p) * run * (1 + heavy) + .012 * sh * idl, by + V[4], V[5] - fl * .06); r.rot(B.hips, V[0] + .05 * run + .07 * fast, V[1] + w * .13 + (whirl ? TAU * sst(0, 1, A.hit < 1 && e.state === 'strike' ? e.stT / (e.actDur || .5) : 0) : 0), V[2] + .045 * sin(p) * run + .02 * sh * idl); r.rot(B.waist, V[6] + .03 * run + .10 * old, V[7] - w * .08, V[8] - .03 * sin(p) * run); r.rot(B.chest, V[9] + br * .012 + .05 * fast + .12 * old - fl * .34, V[10] - w * .20 * (1 - act) + fl * .22 * (e.seed > .5 ? 1 : -1), V[11] - .035 * sin(p) * run + fl * .10); r.scl(B.chest, 1 + br * .006, 1, 1 + br * .010);
    r.rot(B.neck, V[12] * .4 + .05 * old + fl * .10, V[13] * .4, V[14] * .4); r.rot(B.head, V[12] * .6 - .10 * old - .05 * fast + fl * .22 + sin(p * 2) * .012 * run, V[13] * .6 + sh * .30 * idl * (1 - A.look), V[14] * .6 + .03 * sin(t * .7) * idl); if (d <= 0) { gaze(r, A, B.neck, .30 * (1 - act * .6)); gaze(r, A, B.head, .42 * (1 - act * .6)); }
    // 倒下：先跪，再仰倒（s.side > 0）或側撲
    let dn = 0, back = s.side > 0; if (d > 0) { const kn = sst(0, .16, d), g = sst(.09, .34, d), q = g * g; dn = g; r.lying = d > .05; r.mov(B.hips, 0, -.36 * kn * (1 - q) - (back ? .855 : .80) * q, (back ? -.22 : .16) * q); r.rot(B.hips, back ? -1.42 * q : .25 * kn * (1 - q) + 1.63 * q, (back ? .25 : .9) * q, back ? 0 : .30 * q); r.rot(B.waist, back ? .10 * q : .25 * kn - .30 * q, .1 * q, 0); r.rot(B.chest, back ? .06 * q : .30 * kn - .38 * q, .12 * q, 0); r.rot(B.head, back ? .10 * q : .3 * kn, .55 * q, .18 * q); for (const L of r.legs) { const l = L.side > 0; L.follow = q * .92; L.tz += (back ? .16 : -.18) * kn * (l ? 1 : .6); L.tx += L.side * .05 * kn; L.fy = L.side * .5 * q; if (!back) { const o = L.p0 || (L.p0 = Float32Array.from(L.pole)), u = sst(0, .5, q); L.pole[0] = o[0] + (L.side * .9 - o[0]) * u; L.pole[1] = o[1] * (1 - u); L.pole[2] = o[2] + (-.5 - o[2]) * u; } } }      // 側撲時膝往外、往上攤開，不會折進地裡
    else for (const L of r.legs) if (L.p0) L.pole.set(L.p0);
    for (const [i, o] of [[B.armL, 22], [B.armR, 16]]) r.mov(i, 0, .055 * sst(1.38, 1.80, V[o]), .02 * sst(.35, .6, V[o + 1]));      // 舉手時肩跟著起
    r.solve();
    // 右手與兵器
    const W = V[32], arm = (L, o, od, sd) => {
      let x = V[o], y = V[o + 1], z = V[o + 2]; const sw = (1 - act) * (1 - al * .6) * run; z += sd * w * .20 * sw * (V[31] ? .15 : 1); y += abs(w) * .05 * sw + .006 * br; x += .01 * sin(t * .9 + sd) * idl;
      if (dn > 0) { x += (sd * .46 - x) * dn; y += ((back ? 1.36 : 1.62) - y) * dn; z += ((back ? .02 : .20) - z) * dn; }
      Q3(r, B.chest, x, y, z, T1); if (d > 0) T1[1] = max(T1[1], r.floor(T1[0], T1[2]) + .05); const c = r.R, q = B.chest * 9, ex = sd * (.55 + .5 * sst(1.3, 1.7, y)), ey = -.75 + .3 * sst(1.4, 1.75, y), ez = -.72 * (1 - dn * (back ? 0 : 1)); rotV(r, B.chest, ex, ey, ez, T2); reach(r, L, T1[0], T1[1], T1[2], T2[0], T2[1], T2[2]); if (od < 0) return;
      const X = V[od], Y = V[od + 1], Z = V[od + 2], l = hyp(X, Y, Z) || 1; rotV(r, B.chest, X / l, Y / l, Z / l, T2); const wd = sd < 0 ? W : 0; if (wd > 0) { const yw = B.hips * 9, cy = r.R[yw + 8], sy = r.R[yw + 2], m = hyp(cy, sy) || 1; T2[0] += ((X * cy + Z * sy) / m / l - T2[0]) * wd; T2[1] += (Y / l - T2[1]) * wd; T2[2] += ((-X * sy + Z * cy) / m / l - T2[2]) * wd; } if (dn > 0) { T2[1] *= 1 - dn; T2[0] += -.4 * dn; } grip(r, L, T2); };
    arm(r.aR, 15, 18, -1); child(r, B.wp); { const o = B.handR * 9, q = B.wp * 9; for (let i = 0; i < 9; i++) r.R[q + i] = r.R[o + i]; r.done[B.wp] = 1; }
    const g = V[31] * (1 - dn); if (abs(g) > .03 && d <= 0) { const Z = [r.R[B.wp * 9 + 2], r.R[B.wp * 9 + 5], r.R[B.wp * 9 + 8]], w3 = B.wp * 3, kk = sst(.03, .10, abs(g)); Q3(r, B.chest, V[21], V[22], V[23], T1); const hx = r.P[w3] + Z[0] * g, hy = r.P[w3 + 1] + Z[1] * g, hz = r.P[w3 + 2] + Z[2] * g; let fx = hx - r.P[r.aL.a * 3], fy = hy - r.P[r.aL.a * 3 + 1], fz = hz - r.P[r.aL.a * 3 + 2]; const fq = fx * Z[0] + fy * Z[1] + fz * Z[2]; fx -= Z[0] * fq; fy -= Z[1] * fq; fz -= Z[2] * fq; const fm = hyp(fx, fy, fz) || 1; const px = hx - fx / fm * .060, py = hy - fy / fm * .060, pz = hz - fz / fm * .060; rotV(r, B.chest, .6, -.7, -.5, T2); reach(r, r.aL, T1[0] + (px - T1[0]) * kk, T1[1] + (py - T1[1]) * kk, T1[2] + (pz - T1[2]) * kk, T2[0], T2[1], T2[2]); grip(r, r.aL, Z); }
    else arm(r.aL, 21, P.dual || P.shield ? 24 : -1, 1);
    if (!(P.dual || P.shield) && abs(g) <= .03) r.rot(B.handL, -.12, 0, .10); if (B.wq != null) { child(r, B.wq); const o = B.handL * 9, q = B.wq * 9; for (let i = 0; i < 9; i++) r.R[q + i] = r.R[o + i]; r.done[B.wq] = 1; }
    if (P.tip) { if (d > .05 || !W) for (const l of P.tip) tipUp(r, B.wp, l, .03); if (d > .05 && B.wq != null) tipUp(r, B.wq, P.tip[0], .03); }
    if (B.sh != null) { child(r, B.sh); const o = B.chest * 9, R = r.R, yw = Math.atan2(R[o + 2], R[o + 8]), a = act * (A.ak === 'bite' || A.ak === 'dash' ? 0 : .6); eul(d > 0 ? -1.45 * dn : -.10 - .10 * al, yw * (d > 0 ? 1 : .55) + a, 0, E9); for (let i = 0; i < 9; i++) R[B.sh * 9 + i] = E9[i]; if (d > 0) r.P[B.sh * 3 + 1] = max(r.P[B.sh * 3 + 1] * (1 - dn), r.floor(r.P[B.sh * 3], r.P[B.sh * 3 + 2]) + .10); r.done[B.sh] = 1; }
    // 布：速度拖曳、起伏、風；裙片讓出膝蓋
    const dz = r.spring(clamp(s.vz * .11, -.35, .55), 1.2, .36), dx = r.spring(clamp(-s.vx * .10 + s.turn * .05 + (whirl ? .5 : 0), -.5, .5), 1.2, .34), sp = r.spring((by + V[4]) * 1.5, 2.1, .30), wd = (i, q) => (sin(t * 1.55 + i) * .030 + sin(t * 3.3 + i * 2.1) * .012) * sway * q, tw = r.spring(r.e[B.chest * 3 + 1] + r.e[B.waist * 3 + 1], 1.5, .45), C = r.cs, pt = r.e[B.hips * 3], lay = d > 0 ? sst(.1, .34, d) : 0;
    const hp = B.hips * 3, hipZ = r.P[hp + 2], hipY = r.P[hp + 1], kL = B.shinL * 3, kR = B.shinR * 3, fL = B.footL * 3, fR = B.footR * 3, front = (kk, o) => { const z = r.P[kk + 2] - hipZ - .010, h = max(.25, hipY - r.P[kk + 1]); return max(0, Math.atan2(z, h) + o); }, rear = kk => max(0, Math.atan2(-(r.P[kk + 2] - hipZ) - .10, .80));
    const a1 = front(kL, .02), a2 = front(kR, .02), b1 = rear(fL), b2 = rear(fR), bb = max(b1, b2), out = max(0, -(by + V[4]) - .05) * .9;
    const panel = (c, ax, az, i) => { const n = c.length; for (let j = 0; j < n; j++) { const q = (j + 1) / n; r.rot(c[j], (j ? -ax * .62 / (n - 1) : ax - pt * .8 * (1 - lay)) + (dz * .55 * (i === 4 ? 1 : i > 1 ? .7 : .25) + sp * .35) * q * (1 - lay) + wd(i * 1.9 - j * .9, q), 0, (j ? -az * .4 / (n - 1) : az) + dx * .55 * q + wd(i * 1.3 - j, q) * .8); } };
    if (lay > 0) { panel(C.kl, -.10 * lay, .06, 0); panel(C.kr, -.10 * lay, -.06, 1); panel(C.kc, 0, .10, 2); panel(C.kd, 0, -.10, 3); panel(C.kb, .10 * lay, 0, 4); } else { panel(C.kl, -a1, .05 + out, 0); panel(C.kr, -a2, -.05 - out, 1); panel(C.kc, (bb - max(a1, a2)) * .35, .07 + out, 2); panel(C.kd, (bb - max(a1, a2)) * .35, -.07 - out, 3); panel(C.kb, bb * .95 + .03, 0, 4); }
    const hd = r.e[B.head * 3] + r.e[B.neck * 3] + r.e[B.chest * 3] + r.e[B.waist * 3] + pt; for (let i = 0; i < C.hr.length; i++) { const q = (i + 1) / C.hr.length; r.rot(C.hr[i], (i ? 0 : -clamp(hd, -.6, 1.2) * .85 * (1 - lay)) + (dz * .7 + sp * .5) * q + wd(i * -.9 + 3, 1.3), 0, (dx * .7 - tw * .10) * q + wd(i + 1, 1.2)); }
    for (let i = 0; i < C.cp.length; i++) { const q = (i + 1) / C.cp.length; r.rot(C.cp[i], (i ? 0 : -clamp(hd - r.e[B.head * 3] - r.e[B.neck * 3], -.5, .9) * .9 * (1 - lay) + .05) + (dz * .75 + sp * .5) * (.4 + q) * (1 - lay) + bb * .25 * q + wd(i * -.8 + 5, 1.4), 0, dx * .6 * q - tw * .10 * q + wd(i * -.8 + 2, 1)); }
    for (let i = 0; i < C.ss.length; i++) r.rot(C.ss[i], (i ? .1 : -max(a1, a2) * .8 - pt * .7) + dz * .6 + wd(i + 7, 1.6), 0, dx * .8 + wd(i + 4, 1.4));
    if (B.slvL != null) for (const [i, o] of [[B.slvL, B.foreL], [B.slvR, B.foreR]]) r.rot(i, sp * .5 + dz * .2 + wd(o, 1.6), 0, dx * .3 + wd(o + 2, 1.2));
    // 燈與幡：永遠直垂
    if (C.lm.length || C.fl.length) { const vx = r.spring(clamp(s.vz, -3, 5) * .07 + (r.P[B.wp * 3 + 2] - .1) * .25 * act, 1.0, .22), vz2 = r.spring(clamp(-s.vx, -3, 3) * .06 + (r.P[B.wp * 3] + .2) * .4 * act, .9, .22), R = r.R, o = B.hips * 9, yw = Math.atan2(R[o + 2], R[o + 8]);
      if (C.lm.length) { plumb(r, C.lm[0], vx + .05 * sin(t * 1.6), vz2 + .04 * sin(t * 1.3 + 1), yw); plumb(r, C.lm[1], vx * 1.3 + .07 * sin(t * 1.6 - .7), vz2 * 1.3 + .05 * sin(t * 1.3 + .3), yw); if (lay > 0) { const i = C.lm[1] * 3, y = r.floor(r.P[i], r.P[i + 2]) + .32; if (r.P[i + 1] < y) r.P[i + 1] = y; } }
      for (let i = 0; i < C.fl.length; i++) { const q = i / 3, u = p * .5; plumb(r, C.fl[i], (vx * (1 + q) + .06 * sin(t * 1.9 - i * .9) + .05 * sin(t * 3.7 - i * 1.6)) * (1 - .6 * lay), (vz2 * (1 + q) + .05 * sin(t * 1.5 - i * .8 + 1) + .03 * sin(u - i) * run) * (1 - .6 * lay), yw + .10 * sin(t * 1.1 - i * .7)); if (lay > 0) { const j = C.fl[i] * 3, y = r.floor(r.P[j], r.P[j + 2]) + .05; if (r.P[j + 1] < y) r.P[j + 1] = y; } } }
    s.gk = d > 0 ? 0 : (max(pl, ht) * 1.6 + .15 * sin(t * 7.1) + .10 * sin(t * 12.7) + .2) * (1 - lay); if (P.glow) P.glow(s, A, e);
  };
};
