// 給遊戲本體用的唯一出口（build.mjs 從這裡打包成 window.XX_LIANYUE()）。src/xx/51-hero-body.js 是唯一的使用者。
export { createAvatar, meshRole, G, OUTFITS, HAIRS, DEFAULT_LOOK, SWORDS, STANCES } from './avatar.js';
export { setSlice } from './character.js';
export * as GX from './gl/index.js';
export { setHost } from './gl/glsl.js';
export { cleanLook, mergeLook, RANGE } from './custom/wardrobe.js';
export { BODY, HANDLES } from './custom/shape.js';
export { EYES, FACES, MOUTHS } from './custom/faces.js';
export { DYES as PALETTE, dyesOf, SCHEMES, LOOKS } from './custom/dyes.js';
export { ELEMENTS, TIERS, affinity } from './sword/index.js';
export { cacheStats } from './sword/index.js';
export { SLOTS as DYES } from './custom/tint.js';
export { FORMS, FACES_M, FACES_F, FACES_C, FACES_E, FACES as FACE_TYPES, PARTS, SKINS, BUILDS, fits, faceChoices, formOf, PEOPLE } from './forms/index.js';
export { OUTFIT_TABLE, OUTFIT_SCHEMES, outfitChoices } from './custom/outfit_table.js';
export { FRONTS as HAIR_FRONTS, BACKS as HAIR_BACKS, hairChoices, hairId, hairParts } from './custom/hair_table.js';
export { IDLES } from './anim/clips_forms.js';
export { DETAIL, LEVELS, setDetail } from './core/detail.js';
export { CLIPS, addClips } from './anim/clips.js';
export { MOVES } from './anim/moves.js';
