// 99-zp-5-realm.js — 人物的境界：名冊、主線人物、掌門長老與青州群雄各是什麼修為
//   定準：記名弟子煉氣初期、守道弟子煉氣中期、內門首席築基、長老築基後期至金丹初期、大長老玄松與掌門金丹圓滿；同輩之間依比試強弱（duel[0]）排，
//   劇情說過的照劇情（半步先天的慕容凌霄、「還缺一個築基的」厲無魂……）。鎮上百姓是凡人，不顯示。
//   練武的人（武館、鏢局、州府）用武道境界：後天、先天、宗師。會隨劇情變的寫成函式。
//   API XX.people：realmOf(name) → 「築基中期」／「凡人」／''（沒有定）　realmText(name) 顯示用，凡人不顯示　realmP(name) 約當的內部戰力 P
//     holdsBack(name, p) 境界遠高於 p，出手時壓低了境界　realmTag(d, el) 對話標題的小籤（80-hud talkShow 呼叫）
//   名冊條目自帶 realm 欄位的，以表為先、欄位為後。新增人物不必改本檔，在條目上寫 realm: '煉氣中期' 即可。
const XX = window.XX; if (!XX || !XX.people || !XX.saga) return;
const PP = XX.people, G = XX.saga;
const main = () => { const z = G.state; return z && typeof z.m === 'number' ? z.m : -1; };              // 主線回數：16 起為第三章
const done = id => { const z = G.state; return !!(z && z.done && z.done[id]); };
const joined = () => { try { return !!G.joined(); } catch (e) { return false; } };

const RL = {}, set = (realm, names) => { for (const n of names.split(' ')) { if (RL[n]) XX.logErr('people.realm', new Error('duplicate ' + n)); RL[n] = realm; } };
// ---- 雲夢宗：弟子
set('煉氣初期', '杜小七 石敢言 沈半夏 容若川 蒙薇 趙鐵柱 蕭十里 許長風 賀三斤 丁巧兒 柏青 葉紅箋 田七 趙小安 雲裳');
set('煉氣中期', '陸青禾 秦無咎 葉小舟 柳如眉 韓石 顧南星 溫硯 梅婆婆 莫聞 司徒炭 聞人書 白露 蕭逐浪 燕歸 金不換 柳拂衣 胡巡山 孟採薇 星闌 方遠 白芷 蘇清荷');
set('煉氣後期', '裴行遠 連翹 盧雁 雷鳴 唐小棠 陶然 玉衡 霜兒 漁隱 周執事 陸景行 桑榆');
set('煉氣圓滿', '洪鎮山 洪鎮海 冷千秋 寧不語 宋千鈞 葛藤婆');
set('築基初期', '阮星河 鐵無鋒');
set('築基中期', '傅雲深');
// ---- 雲夢宗：長老、峰主、掌門
set('築基後期', '鍾離火 衛玄');
set('築基圓滿', '墨長老');
set('金丹初期', '赤陽長老');
set('金丹巔峰', '玄霜仙子');
set('金丹圓滿', '雲嵐真人 玄松長老');
set('後天境', '小饅頭 蘇木');                       // 還沒引氣入體
set('先天境', '木犀');
RL.石滿倉 = '煉氣中期';
RL.甄有財 = '凡人';
RL.方老 = () => (done('p_t4') ? '金丹後期' : '看不透');                    // 〈無名〉之後才肯讓人看見
RL.林岫 = () => (main() >= 16 ? '煉氣圓滿' : '煉氣後期');
RL.慕容凌霄 = () => (main() >= 16 ? '煉氣圓滿' : joined() ? '煉氣後期' : '半步先天');
RL.韓厲 = () => (main() >= 16 ? '築基中期' : '煉氣後期');                  // 入血魔殿後以血祭衝關
RL.白衣女子 = '金丹後期';
// ---- 煙雨鎮、千級天梯：練武的人
set('後天境', '阿翠 石磊 陳大壯 羅小武 阿武 石小虎 柳三刀 靜音 趙大 趙二 夜梟 何青 何紫 何素 藍鳳兒 慧明 鐵頭陀');
set('後天圓滿', '柳青 顧長風');
set('先天境', '秦岳');
set('先天圓滿', '秦師父');
// ---- 青州：州府、鏢局、演武島
set('先天境', '韓鎮 馬六 鏢師老趙');
set('先天圓滿', '褚烈');
set('武道宗師', '褚紅纓 鐵寒山 雷振');
set('煉氣圓滿', '洛輕鴻');
set('築基初期', '衛不群');
set('煉氣後期', '無面客');
set('先天境', '覺明');
// ---- 青州：各宗
set('煉氣初期', '御靈弟子');
set('煉氣中期', '秦芷 劍閣守山');
set('煉氣後期', '劍閣叛徒');
set('煉氣圓滿', '馴獸使 藥獸使');
set('築基初期', '柳青霜 石破天 顏如雨 慕容三叔');
set('築基中期', '洛清漪 葉驚鴻 白玉衡 蕭無痕 鐵無雙');
set('築基後期', '赤爐 顏如霧 虎嘯天');
set('築基圓滿', '陸星河 鍾離衡');
set('金丹初期', '滄溟散人 御靈長老 玄機子');
set('金丹後期', '沈青冥');
// ---- 黑煞門、赤砂幫、陰煞谷、血魔殿
set('煉氣後期', '水寨二當家 骨面人');
set('煉氣圓滿', '馮岩 黑煞左護法 黑煞右護法 水寨頭目 骨面左使 骨面右使');
set('築基初期', '黑煞三當家 黑煞四當家 黑煞五當家');
set('半步築基', '黑袍影使（沈墨）');
set('築基圓滿', '畫皮使 血符使 斬龍使');
set('金丹初期', '屠烈 沙無忌');
set('金丹中期', '厲無魂');
set('金丹圓滿', '血煞真人');

function realmOf(name) {
  if (!name) return '';
  const v = RL[name]; if (v) return typeof v === 'function' ? v() : v;
  const n = PP.of(name); if (!n) return '';
  if (n.realm) return typeof n.realm === 'function' ? n.realm() : String(n.realm);
  return n.area === 'town' || n.area === 'city' ? '凡人' : '';
}
const realmText = name => { const r = realmOf(name); return r === '凡人' ? '' : r; };
// 約當的內部戰力：[起, 迄]，初中後圓滿各取一段
const BAND = { 後天: [2, 9], 先天: [8, 14], 宗師: [13, 25], 煉氣: [14, 23], 築基: [25.7, 34.4], 金丹: [35, 48.2], 元嬰: [49, 65] };
function realmP(name) {
  const r = realmOf(name); if (!r) return 0; if (r === '看不透') return realmPof('金丹後期'); return realmPof(r);
}
function realmPof(r) {
  for (const k in BAND) if (r.indexOf(k) >= 0) { const b = BAND[k]; if (/半步/.test(r)) return b[0] - .6; const f = /初/.test(r) ? .12 : /中/.test(r) ? .4 : /後期/.test(r) ? .68 : /圓滿|巔峰/.test(r) ? .95 : .5; return b[0] + (b[1] - b[0]) * f; }
  return 1;
}
const holdsBack = (name, p) => realmP(name) > p + 2;
const HAS = /凡人|後天|先天|宗師|煉氣|築基|金丹|元嬰/;                     // 標題自己寫了境界的，不再重複
function realmTag(d, el) {
  try {
    const t = d && d.name && !HAS.test(d.title || '') ? realmText(d.name) : ''; if (!t || !el) return;
    const s = document.createElement('span'); s.className = 'tk-rl'; s.textContent = t; el.append(' ', s);
  } catch (e) { XX.logErr('people.realmTag', e); }
}
try {
  const st = document.createElement('style'); st.id = 'xx-zp-realm';
  st.textContent = '#xhTalk .tk-ti .tk-rl{display:inline-block;padding:3px 6px 3px 7px;border:1px solid rgba(140,58,44,.45);border-radius:3px;color:#8c3a2c;font-size:12px;line-height:1;letter-spacing:.1em;white-space:nowrap;vertical-align:1px}' +
    '@media (max-width:760px){#xhTalk .tk-ti{line-height:1.6;letter-spacing:.1em}#xhTalk .tk-nm{white-space:nowrap}#xhTalk .tk-ti .tk-rl{padding:2px 5px;font-size:11px}}';
  document.head.appendChild(st);
} catch (e) { XX.logErr('people.realmCss', e); }

Object.assign(PP, { realmOf, realmText, realmP, holdsBack, realmTag, realms: RL });
