// tools/test-greet-lines.mjs — 檢查 src/xx/99-zr-greet-1-lines.js：長度、稱呼標記、條件名、人名、重複、簡體字。node tools/test-greet-lines.mjs [--list 人名或類別]
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), D = path.join(R, 'src/xx'), rd = f => fs.readFileSync(path.join(D, f), 'utf8'), MY = '99-zr-greet-1-lines.js', src = rd(MY);
const hs = rd('52-hero.js'), ADDR = vm.runInNewContext('(' + hs.match(/const ADDR = (\{.*?\});/s)[1] + ')'), XX = { player: {} };
vm.runInNewContext('(function(){' + src + '\n})()', { window: { XX } });
const G = XX.greetLines, done = new Set(), bad = [], seen = new Map(), len = s => [...s].length; let n = 0, max = 0;
const worst = s => { for (const T of [G.addr, ADDR]) s = s.replace(/\{([^}]+)\}/g, (m, k) => T[k] ? T[k].reduce((a, b) => len(b) > len(a) ? b : a) : m); return s.replace(/\{you\}/g, '小傢伙'); };
// 只有簡體才用的字（常用的）
const SIMP = '爱碍罢备贝笔毕边变标别冰并补参残灿层产长尝场车彻陈称惩迟冲丑处触传创纯从丛达带单担胆弹当挡党导灯邓敌递点电东动独读对队吨夺堕恶儿尔发罚范飞坟奋风妇复盖赶个给构购顾刮关观归龟过还汉号喝黑红后胡护华画话怀坏欢环还回会获击机鸡积极际继家价艰监见荐将讲奖浆酱胶阶节结洁紧进惊竞旧举剧据惧卷觉军开壳课恳夸块矿亏扩来兰拦栏蓝篮览劳乐类离礼丽厉励历连联怜莲脸恋练炼粮两辆疗辽猎临邻灵龄领刘龙楼录陆驴吕虑绿乱伦轮论罗妈马买卖满猫么没门们梦谜绵灭鸣难脑闹鸟宁农浓怒盘庞赔喷骗飘贫凭苹扑铺齐骑岂气弃迁签谦钱浅枪强墙抢桥轻倾请庆穷区驱权劝确让扰热认荣赛伞丧扫晒闪伤赏烧绍设审声胜圣师诗时识实势适释寿书术树帅双谁说丝松苏诉岁孙损缩锁台态谈叹汤讨腾体铁听厅头图团湾万网围为伟伪温闻问稳无务雾误牺习戏虾吓显险现献乡详响向项协写谢兴选学寻训压鸦亚烟盐严颜艳扬阳养样药爷业页医仪义艺忆议异阴银饮隐应营拥优邮犹游鱼渔与语誉预园员圆远愿约阅越云运杂灾赞脏枣则择泽责怎赠张涨帐账这针阵镇争证郑织执纸质终种众昼猪烛嘱专砖转妆装壮状准资总纵钻';
// 上表含繁簡同形字，先用原始碼裡本來就大量使用的字排除：凡其他模組的玩家文字出現過 5 次以上的，視為繁體也用
const freq = {}; for (const f of fs.readdirSync(D)) if (f !== MY) for (const c of rd(f)) if (c > '\u4e00') freq[c] = (freq[c] || 0) + 1;
const simp = new Set([...SIMP].filter(c => (freq[c] || 0) < 5));
const all = fs.readdirSync(D).filter(f => !/^99-zr/.test(f)).map(rd).join('\n');
function line(w, t) {
  const L = Array.isArray(t) ? t : [t]; if (L.length > 3) bad.push(w + ' 泡泡太多'); n++;
  for (const s of L) { if (!s) bad.push(w + ' 空句'); const k = len(worst(s)); max = Math.max(max, k); if (k > 26) bad.push(w + ' 太長 ' + k + '：' + s);
    for (const m of s.matchAll(/\{([^}]*)\}/g)) if (m[1] !== 'you' && !G.addr[m[1]] && !ADDR[m[1]]) bad.push(w + ' 不認得的標記 ' + m[0]);
    if (/師弟|小兄弟|小哥哥/.test(s.replace(/\{[^}]*\}/g, ''))) bad.push(w + ' 會被 52-hero 整段替換：' + s);
    for (const c of s) { if (simp.has(c)) bad.push(w + ' 疑似簡體 ' + c + '：' + s); if (/[a-zA-Z,.!?;:()"']/.test(c) && !/\{you\}/.test(s)) bad.push(w + ' 半形字元 ' + c + '：' + s); else if (c > '\u4e00' && c < '\u9fff' && !freq[c]) console.log('生僻字（請看一眼）', c, s); } }
  const key = L.join('>'); if (seen.has(key)) bad.push(w + ' 與 ' + seen.get(key) + ' 重複：' + key); seen.set(key, w); if (L.length === 1 && len(key) > 7 && all.includes(key)) bad.push(w + ' 遊戲裡已有：' + key);
}
for (const [T, nm] of [[G.of, ''], [G.kinds, '類 ']]) for (const k in T) { const o = T[k]; if (done.has(o)) continue; done.add(o); for (const lv of [1, 2, 3, 'love']) (o[lv] || []).forEach(t => line(nm + k + '.' + lv, t)); for (const m of o.more) { line(nm + k + '.' + (typeof m.if === 'string' ? m.if : 'wed'), m.t); if (!(m.lv >= 1 && m.lv <= 3)) bad.push(k + ' lv'); if (typeof m.if === 'function') { if (!m.love) bad.push(k + ' 道侶的話沒有標 love'); } else for (const c of m.if.split(/[&+,\s]+/)) if (!G.conds.includes(c.replace('!', ''))) bad.push(k + ' 沒有這個條件 ' + c); } }
const names = new Set([...Object.keys(G.of).filter(k => k !== 'bond'), ...Object.keys(G.kind)]);
for (const k of names) if (!all.includes("'" + k + "'") && !all.includes(k + ':')) bad.push('找不到這個人：' + k);
for (const k in G.kind) { if (!G.kinds[G.kind[k]]) bad.push('沒有這一類：' + k); }
for (const k in G.of) if (k !== 'bond' && !G.kind[k]) bad.push('有自己的話的人也要寫明共用哪一類（不共用寫 none）：' + k);
for (const t of G.nokid) if (!seen.has(t.split('|').join('>'))) bad.push('nokid 裡沒有這句：' + t);
for (const [w, t] of [['elder', /老夫/], ['town_merchant', /吃！/]]) if (t.test(JSON.stringify(G.kinds[w]))) bad.push(w + ' 有不合全類人的話');
for (const k of ['visitor', 'town_young']) { if (/看著.*長大|老鄰居|抱過你/.test(JSON.stringify(G.kinds[k]))) bad.push(k + ' 不該有看著主角長大的話'); } if (G.next.visitor) bad.push('遊人不接鎮上的總表');
for (const m of rd('99-zp-2-cast.js').matchAll(/^(?:p|T)\('([^']+)'(?:, '([^']+)')?/gm)) { const k = m[0][0] === 'T' ? m[2] : m[1]; if (!names.has(k)) bad.push('名冊裡的人沒有分類：' + k); }
for (const m of rd('05-world-early.js').matchAll(/F\('\w+', '([^']+)'/g)) if (!names.has(m[1])) bad.push('鎮上的人沒有分類：' + m[1]);
const town = [...new Set(Object.keys(G.kinds).filter(k => /^town/.test(k)).map(k => G.kinds[k]))], cnt = o => [1, 2, 3].reduce((a, l) => a + o[l].length, 0) + o.more.length;
const q = process.argv.indexOf('--list'); if (q > 0) console.log(JSON.stringify(G.of[process.argv[q + 1]] || G.kinds[process.argv[q + 1]], null, 1));
const core = path.join(D, '99-zr-greet-2-core.js'); if (fs.existsSync(core)) { const c = fs.readFileSync(core, 'utf8'); for (const k of G.conds) if (!new RegExp('\\b' + k + '\\b').test(c)) bad.push('行為檔沒有這個條件：' + k); }
console.log(Object.keys(G.of).length + ' 人、' + Object.keys(G.kinds).length + ' 類、' + n + ' 句（鎮上通用 ' + town.reduce((a, k) => a + cnt(k), 0) + ' 句），最長 ' + max + ' 字，' + (Buffer.byteLength(src) / 1024).toFixed(1) + ' KB');
console.log(bad.length ? bad.join('\n') : 'OK'); process.exit(bad.length ? 1 : 0);
