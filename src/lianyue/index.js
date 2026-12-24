// 給遊戲本體用的唯一出口（build.mjs 從這裡打包成 window.XX_LIANYUE()）。src/xx/51-hero-body.js 是唯一的使用者。
export { createAvatar, meshRole, G, OUTFITS, HAIRS, DEFAULT_LOOK, SWORDS, STANCES } from './avatar.js';
export * as GX from './gl/index.js';
export { setHost } from './gl/glsl.js';
export { cleanLook, mergeLook } from './custom/wardrobe.js';
export { SLOTS as DYES } from './custom/tint.js';
export { DETAIL, LEVELS, setDetail } from './core/detail.js';
export { CLIPS } from './anim/clips.js';
export { MOVES } from './anim/moves.js';
