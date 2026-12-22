// 90-ch2-story.js — 第二、三章的入口與青州新妖怪設定。
//   章回、支線的內容與進度在 99-saga-*.js（第二章《下山任務》、第三章《青州風雲》；設定見 docs/STORY_CH2.md、docs/STORY_CH3.md）。
//   這裡只保留：何時開始（第一章完成）、XX.ch2 的對外介面、天地築基丹配方、新妖怪表。
//   ch2World.state.chapter：0 = 尚未下山；1 = 已下山（舊版 20 回的存檔數值保留在 flags.oldCh，劇情由新版第一回開始）。
const XX = window.XX; if (!XX) return;
const TL = XX.townLife, W2 = XX.ch2World;
if (!TL || !W2) { XX.logErr('ch2Story', new Error('townLife or ch2World missing — ch2Story disabled')); return; }
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
const has = id => TL.has ? TL.has(id) : 0;
const give = (id, n) => TL.give ? TL.give(id, n) : 0;
const take = (id, n) => TL.take ? TL.take(id, n) : false;
const st = () => W2.state;

// 18 種青州新妖怪設定（全數複用 70-enemies.js 既有 3D model + tint/scale）
const NEW_ENEMIES = [
  ['qingya_wolf',   '青嵐風狼',     'wood',       'greywolf', '#5da678', 1.08],
  ['iron_boar',     '鐵甲山豬',     'earth',      'boar',     '#7c7672', 1.15],
  ['moss_treant',   '千年樹妖',     'wood',       'treant',   '#3c6e45', 1.25],
  ['heisha_thug',   '黑煞礦奴頭目', 'poison_yin', 'puppet',   '#3f3246', 1.05],
  ['ore_spider',    '玄鐵噬礦蛛',   'earth',      'spider',   '#5d5952', 1.12],
  ['lava_toad',     '熔岩赤蟾',     'fire',       'toad',     '#c44b2c', 1.20],
  ['ember_fox',     '赤霞靈狐',     'fire',       'fox',      '#e06338', 1.10],
  ['lake_serpent',  '碧鱗水蟒',     'water',      'serpent',  '#2e88a6', 1.18],
  ['frost_spirit',  '寒鏡水靈',     'ice',        'icewisp',  '#8cd8f5', 1.15],
  ['bixia_guard',   '遺府青銅傀',   'metal',      'golem',    '#52786a', 1.15],
  ['valley_tiger',  '斑紋鐵虎',     'earth',      'tiger',    '#8b6f4e', 0.92],
  ['bone_puppet',   '陰煞骨傀',     'poison_yin', 'puppet',   '#c9c2b8', 1.12],
  ['corpse_spider', '腐骨血蛛',     'poison_yin', 'spider',   '#7a2c48', 1.22],
  ['sea_pirate',    '陰煞海寇',     'water',      'human',    '#2d3b4e', 1.05],
  ['reef_jiao',     '歸墟巨蛟',     'water',      'serpent',  '#1e5070', 1.45],
  ['ancient_sword', '太古劍魂',     'metal',      'leafwisp', '#e6dca8', 1.30],
  ['blood_cultist', '血魔執事',     'poison_yin', 'human',    '#59161a', 1.08],
  ['blood_golem',   '血晶鎮壇傀',   'poison_yin', 'golem',    '#6e1e26', 1.35]
];

function craftFoundationPill() {
  if (has('tr_06') < 2 || has('tr_07') < 2 || has('tr_50') < 1 || has('tr_45') < 1) {
    toast('材料不足：需紫猴花×2、玉髓天靈果×2、萬年鐘乳靈乳液×1、地肺地火火種×1');
    return false;
  }
  take('tr_06', 2); take('tr_07', 2); take('tr_50', 1); take('tr_45', 1);
  give('pill_05', 1);
  toast('地火凝丹成功！獲得「天地築基丹」×1');
  return true;
}

function start() {
  const s = st(), f = s.flags || (s.flags = {});
  if ((s.chapter | 0) > 1 && f.oldCh == null) { f.oldCh = s.chapter | 0; s.chapter = 1; W2.save(); }      // a save from the old 20-chapter version
  if ((s.chapter | 0) < 1) { s.chapter = 1; s.step = 0; W2.save(); }
  if (XX.saga && XX.saga.state.m < 0) { XX.saga.begin(); TL.refreshMarkers && TL.refreshMarkers(); }
  return s;
}
const due = () => !!(XX.ch1 && XX.ch1.state && XX.ch1.state.chapter >= 31);
function quest() { if (XX.saga && XX.saga.state.m < 0 && due()) start(); return XX.saga ? XX.saga.quest() : null; }

XX.on('ch1Chapter', ch => { try { if (ch >= 31) start(); } catch (e) { XX.logErr('ch2.ch1Chapter', e); } });
XX.on('ch1Done', () => { try { start(); } catch (e) { XX.logErr('ch2.ch1Done', e); } });

XX.ch2 = {
  get state() { return st(); },
  newEnemies: NEW_ENEMIES,
  inRealm: () => st().curNode !== 'qz_yunmeng',
  effectiveAura: () => W2.effectiveAura(st().curNode), feedbackBonus: () => W2.feedbackBonus(),
  start, quest, craftFoundationPill, openMap: W2.openMap,
  debugJump(ch, no) {
    if (has('q2_exit_pass') < 1) give('q2_exit_pass', 1);
    st().chapter = 1; const r = XX.saga.debugJump(ch, no); TL.refreshMarkers && TL.refreshMarkers(); return r;
  }
};
