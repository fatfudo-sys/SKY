// 長者體型（只給 NPC）：由成年體型縮成，肩線下滑、軀幹略厚、四肢細；背的彎度在動作裡做（stoop，見 anim/clips_elder.js），不改骨架。
import { mAdult } from './male.js';
import { fAdult } from './female.js';
import { applyBuild } from './builds.js';
import { elderFace } from './face_elder.js';
/** 肩頭往下放 d 公尺：鎖骨端、手臂、斜方肌外端一起 */
const slope = (F, d) => { const dn = (p) => [p[0], p[1] - d, p[2]], x0 = F.joints.L_upperArm[0]; return { ...F, joints: Object.fromEntries(Object.entries(F.joints).map(([k, p]) => [k, /Arm|arm|_hand/.test(k) ? dn(p) : p])), arm: F.arm.map(([x, y, ...r]) => [x, y - d * Math.min(1, x / x0), ...r]), trap: { ...F.trap, b: dn(F.trap.b) } }; };
const look = { outfit: 'e_daopao', hair: 'b_oldbun.f_high', colors: {}, body: {}, face: { eye: 'apricot', pts: {} } }, HAIR = { hair: '#d2d5da', hairTip: '#eceef1', brow: '#a2a4ad' };
const ELDER = { stage: 'elder', look, sliders: ['height', 'head', 'shoulder', 'slim', 'waist', 'leg'], clips: {}, hairs: { m_plain: { name: '素束髮', parts: ['hair_plain'], slots: ['silver'] } } };
export const mElder = { ...slope(applyBuild(mAdult, { s: 0.905, leg: -0.012, sh: 0.955, ch: 0.985, wa: 1.08, hp: 1.02, dp: 1.06, lm: 0.93, nk: 0.93 }), 0.012), ...ELDER, id: 'mElder', name: '男・長者', outfits: { m_plain: mAdult.outfits.m_plain }, stoop: 0.10, face: (sel) => elderFace('m', sel), colors: { ...mAdult.colors, ...HAIR, skin: '#efd0b8', iris: '#6f5238', a_main: '#f4f4ef' } };
export const fElder = { ...slope(applyBuild(fAdult, { s: 0.915, leg: -0.010, sh: 0.97, ch: 1.02, wa: 1.12, hp: 1.03, dp: 1.06, lm: 0.95 }), 0.010), ...ELDER, clips: { idle: 'e_idle_f', walk: 'e_walk_f' }, id: 'fElder', name: '女・長者', outfits: { m_plain: fAdult.outfits.m_plain }, stoop: 0.12, face: (sel) => elderFace('f', sel), colors: { ...fAdult.colors, ...HAIR, skin: '#f3d9c6', iris: '#6f5238' } };
