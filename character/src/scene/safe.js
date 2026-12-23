// 手機顯卡防黑屏。部分手機 GPU 會在著色器裡算出 NaN／Inf（模擬器不會），泛光的模糊會把一個壞像素抹成一大片黑。
// 1) makeSanitizePass：泛光之前把無效值歸零；2) makeGuard：畫面仍全黑時逐級關掉特效，最後直接渲染。
import { ShaderPass } from '../gl/index.js';

/** 以位元判斷指數全 1（NaN 或 Inf），不會像 isnan() 那樣被某些驅動最佳化掉 */
export const makeSanitizePass = () => new ShaderPass({ name: 'sanitize', uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `precision highp float; uniform highp sampler2D tDiffuse; varying vec2 vUv;
    float ok(float x){ return (floatBitsToUint(x)&0x7f800000u)==0x7f800000u ? 0. : clamp(x,0.,16.); }
    void main(){ vec4 c=texture2D(tDiffuse,vUv); gl_FragColor=vec4(ok(c.r),ok(c.g),ok(c.b),1.); }` });

/** R: WebGLRenderer；steps: 由輕到重的降級動作。check() 要在剛畫完的同一個工作裡呼叫 */
export function makeGuard(R, steps, onStep) {
  let level = 0, n = 0, next = 3, buf = new Uint8Array(4);
  // 由下到上掃 9 條水平線、每線 5 點；有兩條整線純黑就算異常（本場景正常時不會出現）
  const black = () => { const gl = R.getContext(); if (gl.isContextLost()) return false; const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; if (buf.length < w * 4) buf = new Uint8Array(w * 4); R.setRenderTarget(null); let rows = 0;
    for (let j = 0; j < 9; j++) { gl.readPixels(0, h * (.08 + j * .105) | 0, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, buf); if ([.08, .25, .5, .75, .92].every((x) => { const i = (w * x | 0) * 4; return buf[i] + buf[i + 1] + buf[i + 2] < 4; })) rows++; }
    return rows >= 2; };
  const down = () => { if (level >= steps.length) return; steps[level++](); onStep?.(level); };
  return { get level() { return level; }, down,
    check() { if (++n < next) return; next = n + (n < 40 ? 12 : n < 400 ? 90 : 600); if (black()) { down(); next = n + 4; } } };
}
