// 幼年體格（約 10 歲，1.36 公尺，約 5.7 頭身）：小曦（男童）與小月（女童），軀幹、四肢同一張表。
// 固定規則：軀幹是直筒，沒有胸、腰、臀的塑形，滑桿只有身高；衣服一律是領口合攏、長袖長褲、鞋襪齊全的童裝；
// stage 是 'child'，遊戲端據此關閉全部道侶與情緣功能。
import { FACE_CHILD } from './face_child.js';

/** 手：k 相對漣月的長度、fat 指粗、palm 掌寬（同 male.js） */
const HR = { thumb: [9.2, 6.2, 5.0, 2.8], index: [6.0, 4.7, 4.0, 2.4], middle: [6.1, 4.8, 4.1, 2.5], ring: [5.9, 4.6, 3.9, 2.4], pinky: [5.2, 4.0, 3.4, 2.1] }, HT = { thumb: 0.0187, index: 0.0156, middle: 0.0179, ring: 0.0166, pinky: 0.0134 };
const hand = (k, fat, palm) => ({ k, fat, palm, rad: Object.fromEntries(Object.entries(HR).map(([n, r]) => [n, r.map((v) => v * k * fat)])), tip: Object.fromEntries(Object.entries(HT).map(([n, v]) => [n, v * k])) });

const KID = { stage: 'child', parts: ['head_men', 'hands_kit'], sliders: ['height'], headK: 1.06, weaponK: 0.78, // 頭相對身體再大一點（以頭關節為中心放大），約 5.4 頭身
  hand: hand(0.84, 1.10, 1.05), foot: { ankleY: 0.072, ankleZ: -0.022, ballZ: 0.040, heelZ: -0.056 },
  clips: { idle: 'c_idle', walk: 'c_walk', run: 'c_run', brake: 'c_brake', portrait: 'c_portrait' },
  joints: { hips: [0, 0.725, 0], spine: [0, 0.812, 0.004], chest: [0, 0.905, 0.004], neck: [0, 1.082, -0.014], head: [0, 1.138, -0.010], headTop: [0, 1.360, -0.012],
    L_shoulder: [0.028, 1.054, -0.016], L_upperArm: [0.098, 1.040, -0.018], L_forearm: [0.273, 1.033, -0.018], L_hand: [0.418, 1.027, -0.016], L_handEnd: [0.532, 1.021, -0.011],
    L_thigh: [0.056, 0.675, 0], L_calf: [0.056, 0.375, -0.006], L_foot: [0.054, 0.072, -0.022], L_toe: [0.055, 0.020, 0.050], L_toeEnd: [0.055, 0.014, 0.104] },
  torso: [[0.625, 0.082, 0.048, -0.052], [0.67, 0.095, 0.064, -0.066], [0.72, 0.099, 0.070, -0.068], [0.77, 0.099, 0.072, -0.065], [0.82, 0.099, 0.073, -0.061], [0.87, 0.099, 0.073, -0.059], [0.92, 0.099, 0.071, -0.059], [0.965, 0.100, 0.067, -0.061], [1.000, 0.098, 0.059, -0.061], [1.030, 0.084, 0.045, -0.056], [1.058, 0.054, 0.030, -0.047], [1.080, 0.036, 0.022, -0.040], [1.100, 0.031, 0.019, -0.036]],
  leg: [[0.04, 0.054, -0.022, 0.023, 0.027], [0.08, 0.054, -0.022, 0.025, 0.029], [0.14, 0.054, -0.022, 0.028, 0.032], [0.22, 0.055, -0.021, 0.035, 0.039], [0.28, 0.055, -0.018, 0.038, 0.042], [0.335, 0.056, -0.011, 0.037, 0.040], [0.375, 0.056, -0.006, 0.038, 0.041], [0.43, 0.057, -0.003, 0.041, 0.045], [0.50, 0.058, 0, 0.047, 0.051], [0.59, 0.056, 0.002, 0.053, 0.058], [0.645, 0.050, 0, 0.054, 0.060], [0.70, 0.042, 0.002, 0.042, 0.050], [0.75, 0.034, 0.005, 0.023, 0.030]],
  arm: [[0.055, 1.036, -0.018, 0.035, 0.035], [0.098, 1.040, -0.018, 0.035, 0.034], [0.134, 1.039, -0.018, 0.031, 0.031], [0.185, 1.037, -0.018, 0.028, 0.028], [0.243, 1.034, -0.018, 0.025, 0.026], [0.273, 1.033, -0.018, 0.0245, 0.0255], [0.315, 1.031, -0.017, 0.025, 0.026], [0.367, 1.029, -0.016, 0.0215, 0.0225], [0.418, 1.027, -0.016, 0.0165, 0.0195]],
  neck: { y: [1.055, 1.172], z: [-0.016, -0.006], rx: 0.0300, rz: 0.0310 }, trap: { a: [0.016, 1.080, -0.018], b: [0.080, 1.050, -0.018], r: 0.018, k: 0.040 }, blend: 0.8,
  head: { c: [0, 1.2615, -0.012], r: [0.0825, 0.0985, 0.0965], chin: [0, 1.1215, 0.064], eyeY: 1.196, eyeX: 0.0386, noseTip: [0, 1.1716, 0.087], mouth: [0, 1.1462, 0.079], browY: 1.219, hairlineY: 1.281, earY: 1.178, earX: 0.073, earZ: -0.012 } };
const HAIR = { c_crop: { name: '短束髮', parts: ['hair_child:c_crop'], slots: ['hairband'] }, c_knot: { name: '沖天小髻', parts: ['hair_child:c_knot'], slots: ['hairband'] }, c_buns: { name: '雙丫髻', parts: ['hair_child:c_buns'], slots: ['hairband'] }, c_braids: { name: '小雙辮', parts: ['hair_child:c_braids'], slots: ['hairband'] } };
const WEAR = { c_duanhe: { name: '交領短褐', parts: ['robe_child:c_duanhe'], slots: ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold', 'jade'] }, c_jiaao: { name: '夾襖束腳褲', parts: ['robe_child:c_jiaao'], slots: ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold', 'jade'] } };
const pick = (o, ...k) => Object.fromEntries([...k, ...Object.keys(o).filter((x) => !k.includes(x))].map((x) => [x, o[x]]));
const look = (hair, outfit) => ({ outfit, hair, colors: {}, body: {}, face: { eye: 'apricot', pts: {} } });

export const mChild = { ...KID, id: 'mChild', name: '男・幼年', sex: 'm', H: 1.36, face: FACE_CHILD.mChild, hairs: pick(HAIR, 'c_crop', 'c_knot'), outfits: pick(WEAR, 'c_duanhe'), look: look('c_crop', 'c_duanhe'),
  colors: { skin: '#fde5d6', hair: '#2b2d38', hairTip: '#3d4150', iris: '#d9922e', a_main: '#f3efe6', a_teal: '#3f6f7a', a_navy: '#2b3947', gold: '#d8b77a', hairband: '#e7a57c', jade: '#a9d6c3' } };
export const fChild = { ...KID, id: 'fChild', name: '女・幼年', sex: 'f', H: 1.36, face: FACE_CHILD.fChild, hairs: pick(HAIR, 'c_buns', 'c_braids'), outfits: pick(WEAR, 'c_jiaao'), look: look('c_buns', 'c_jiaao'),
  colors: { skin: '#ffeadd', iris: '#e0982f', a_main: '#f6f3ee', a_teal: '#5b9fa3', a_navy: '#474b6e', gold: '#d8b77a', hairband: '#5aa3a6', jade: '#74cfaa' } };
