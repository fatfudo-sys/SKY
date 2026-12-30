// 肌膚的光（半寫實柔光）：全遊戲共用的一段 GLSL 與它的三個 uniform。說明與接法見 docs/modules/skinlook.md。
// 主角與精緻人物由 core/skinlook.js 接上；build.mjs 另外把這兩樣放到 XX.SKIN = { glsl, light }，給 src/xx 裡別的人物著色器用。
export const SKIN_GLSL = /* glsl */`
uniform vec3 uLkKey, uLkSky, uLkGnd; // 線性值：日光直射的那一份、朝上的天光、朝下的地面反光
/** base 膚色（線性）；d 受光 -1..1（一般就是 dot(N,L)）；sh 陰影 0..1；ao 凹處 1＝沒有；sheen 額外的油亮處 0..1；fill 背光時由天光塑形的倍率（不用就給 1）→ 線性顏色 */
vec3 skinLit(vec3 base, vec3 N, vec3 V, vec3 L, float d, float sh, float ao, float sheen, float fill){
  float pale = smoothstep(.08,.55,base.g);                                       // 深膚色本來就飽和，血色要少給，否則暗處會變橘
  vec3 lt = smoothstep(vec3(-.43,-.43+.14*pale,-.43+.18*pale), vec3(.52,.52+.10*pale,.52+.12*pale), vec3(d)) * sh;   // 寬而軟的交界；紅光在皮裡走得最遠，所以交界是暖的
  vec3 oc = mix(mix(vec3(.60), vec3(.64,.45,.41), pale), vec3(1.), ao);                                // 凹處帶血色，不是灰黑
  vec3 am = mix(uLkGnd, uLkSky, smoothstep(-.95,.95,N.y)) * fill;
  float h = pow(max(dot(N,normalize(L+V)),0.), 12.), f = pow(1.-clamp(dot(N,V),0.,1.), 3.5);
  return base*(am*oc + uLkKey*lt*mix(vec3(1.),oc,.55)) + (uLkKey*lt + uLkSky*.42)*(.030*h + .085*sheen*ao + .030*(1.-pale)*h) + uLkSky*(.055*f*ao);
}`;
/** 這一幀的三份光。sun 受光面、amb 天光（顯示值 0..1 的 [r,g,b]）；night 0..1；k 整體倍率。回傳 { key, sky, gnd }（線性，沿用同一組陣列）。
 *  亮度夾在上下限之間：正午不死白，夜裡與背光不發黑；色調跟著現場走，但只跟一部分，所以不會變綠、變藍、變泥。 */
export function skinLight(sun, amb, night, k) {
  const O = skinLight.out || (skinLight.out = { key: [0, 0, 0], sky: [0, 0, 0], gnd: [0, 0, 0] }), C = skinLight.cfg || (skinLight.cfg = { lit: [.69, .92], dim: .07, shade: [.80, .90], tint: [.60, .32], gnd: .88, warm: [1.055, .985, .955], bounce: [1.09, .98, .91] });
  const lin = x => x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4), cl = (x, a, b) => Math.min(b, Math.max(a, x)), lum = c => Math.max(.02, c[0] * .3 + c[1] * .59 + c[2] * .11), ls = lum(sun), la = lum(amb), n = night || 0;
  const E = cl(.10 + .94 * ls, C.lit[0], C.lit[1]) * (1 - C.dim * n) * (k || 1), H = E * (C.shade[0] + (C.shade[1] - C.shade[0]) * n), at = C.tint[1] * (1 - .35 * n);
  for (let i = 0; i < 3; i++) {
    const s = 1 + (cl(sun[i] / ls, .70, 1.22) - 1) * C.tint[0], a = (1 + (cl(amb[i] / la, .80, 1.22) - 1) * at) * (1 + (C.warm[i] - 1) * (1 - .6 * n));
    O.sky[i] = lin(H * a); O.gnd[i] = lin(H * C.gnd * C.bounce[i] * (.5 + .5 * a)); O.key[i] = Math.max(.02, lin(E * s) - lin(H * (.96 + .04 * a)) * .97);
  }
  return O;
}
