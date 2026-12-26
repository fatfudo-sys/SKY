// 赤陽長老、玄霜仙子、白衣女子、柳青霜的佩劍：同一把漢劍的底子（太素），換配色與鞘。只在人物表裡用，不列進玩家的目錄。
import { DESIGNS } from '../sword/forge.js';
const make = (name, own, t, pal, style, cord, tassel = true) => ({ name, cat: 'jian', kind: '佩劍', steps: [name, '', '', '', ''], hold: { carry: 'hip', draw: 'swordhip' }, own, design: () => { const d = DESIGNS.taisu(t); return Object.assign(d, { pal: { ...d.pal, ...pal }, cord, style: { n: 2.4, deco: 'cloud', ...style } }, !tassel && { tassel: null }); } });
export const ZONGJIAN = {
  chiyangjian: make('赤陽劍', 'chiyang', 1, { blade: ['#e0a07c', '#7a2c1c'], metal: ['#c07a42', '#5a2c16'], grip: ['#5a2a22', '#2a1412'] }, { skin: [['blacklacquer', '#2a1a18']], metal: ['bronze'], wrap: ['leather', '#5a2a22'] }, '#a8321e'),
  xuanshuangjian: make('玄霜劍', 'xuanshuang', 0, { blade: ['#e6f3fb', '#5f88b0'], metal: ['#c3d2e0', '#4a5c74'], grip: ['#3c4c68', '#1c2434'] }, { skin: [['lacquer', '#2c3a54']], metal: ['silver'], wrap: ['silk', '#8fb0cc'] }, '#dbe8f2'),
  jiubaijian: make('舊白劍', 'baiyi', 0, { blade: ['#dfe4e6', '#7b858c'], metal: ['#a59b88', '#4f483e'], grip: ['#e6dfcf', '#a59b88'] }, { skin: [['lacquer', '#e8e2d2']], metal: ['bronze'], wrap: ['hemp', '#cfc5ae'] }, '#c9a0a0'),
  qingdaijian: make('青黛劍', 'liu', 0, { blade: ['#dfe9ea', '#5d7f88'], metal: ['#c9d3d6', '#4c5f66'], grip: ['#2f4a55', '#18262e'] }, { skin: [['lacquer', '#21414c']], metal: ['iron'], wrap: ['silk', '#d4552c'], notch: 23 }, '#d4552c'),
};
