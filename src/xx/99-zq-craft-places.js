// 99-zq-craft-places.js — 煉丹與煉器在世上的位置：宗門丹房（丹峰）與煉器坊（鐵無鋒）是兩個地方，各開各的爐（docs/modules/craftui.md §7）
//   · 丹爐前按互動直接開爐：丹峰丹房、青州城丹師公會。煉器坊的大爐在 93-b-forge-ui.js。
//   · 輿圖與小地圖在這一帶標出兩處；拜入宗門後第一次走近，說一句這裡做什麼。
//   · 執火的人與打鐵的人（鍾離火、連翹、柏青、盧雁、司徒炭）也能指路或借爐。
//   API XX.craftPlaces { spots, at() }
const XX = window.XX; if (!XX || !XX.game || !XX.craft || !XX.dan || !XX.townLife) return;
const TL = XX.townLife, CR = XX.craft, P = S.player, F = XX.playerFx, hyp = Math.hypot, V = XX.dan.venues, inside = () => !!(XX.interior && XX.interior.active);
const say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } }, joined = () => { try { return !!TL.joined(); } catch (e) { return false; } };
const later = (t, id) => { setTimeout(() => { try { CR.open(t, id); } catch (e) { XX.logErr('craftPlaces.open', e); } }, 60); return null; };
const SPOTS = {
  dan: { name: '丹峰丹房', type: 'alchemy', x: V.peak.x, z: V.peak.z, r: 13, tip: '丹峰丹房：爐前可煉到玄品丹。青藜長老收丹單、賣藥材。' },
  forge: { name: '煉器坊', type: 'forging', x: 43.9, z: -13, r: 11, tip: '煉器坊：大爐旁打造裝備，成器 +5%。淬鍊、重鑄在「精修」。' }
};
const up = () => P.y > 130 && !inside();

// ---- 爐前直接開 ----
/** 丹房本地座標 (lx, lz) → 世界座標（建築見 99-zdan.js：爐在 (0, −.5)，正面朝 +z） */
const at = (v, lx, lz) => { const s = Math.sin(v.yaw || 0), c = Math.cos(v.yaw || 0); return { x: v.x + lz * s + lx * c, z: v.z + lz * c - lx * s }; };
XX.onReady(function craftSpots() {
  if (F && F.addInteractable) for (const id of ['peak', 'guild']) {
    const v = V[id]; if (!v || Math.abs(v.x) > 1e5) continue; const p = at(v, 0, 1.25);
    F.addInteractable({ id: 'dan_stove_' + id, x: p.x, y: null, z: p.z, r: 1.9, prio: .8, label: '開爐煉丹', onInteract: () => { if (id === 'peak' && !joined()) { say('丹峰的爐子只借給宗門弟子。'); return; } later('alchemy'); } });
  }
  // 兩處的人：丹房的人說丹房，煉器坊的人說煉器坊
  const PPL = XX.people && XX.people.of; if (PPL) for (const [n, t, l] of [['鍾離火', 'alchemy', '借丹爐煉丹'], ['連翹', 'alchemy', '借丹爐煉丹'], ['柏青', 'alchemy', '借丹爐煉丹'], ['盧雁', 'forging', '借大爐煉器'], ['司徒炭', 'forging', '借大爐煉器']]) {
    const q = PPL(n); if (!q || q.uiCraft) continue; q.uiCraft = 1; const m = q.more;
    q.more = function (add) { const s = t === 'alchemy' ? SPOTS.dan : SPOTS.forge, near = hyp(P.x - s.x, P.z - s.z) < s.r; add(l, () => later(t), { note: near ? (t === 'alchemy' ? '可煉至玄品' : '成器 +5%') : '先到' + s.name, disabled: !near, reason: '離爐子太遠了' }); if (m) m.apply(this, arguments); };
  }
}, 'craftPlaces');

// ---- 輿圖與小地圖：人在山上才標 ----
const m0 = TL.markers, OUT = [];
TL.markers = function () {
  const b = m0.apply(this, arguments); if (!joined() || !up()) return b; OUT.length = 0; for (const m of b) OUT.push(m);
  for (const k in SPOTS) { const s = SPOTS[k], d = hyp(P.x - s.x, P.z - s.z); if (d < 9 || d > 420 || b.some(m => hyp(m.x - s.x, m.z - s.z) < 4)) continue; OUT.push({ kind: 'place', x: s.x, z: s.z, name: s.name }); } return OUT;
};

// ---- 第一次走近 ----
let t = 0;
XX.tick.push(function craftPlaceTip(dt) {
  if ((t += dt) < 1) return; t = 0; if (XX.state !== 'play' || XX.fight && XX.fight.on || !up() || !joined()) return;
  for (const k in SPOTS) { const s = SPOTS[k]; if (hyp(P.x - s.x, P.z - s.z) > s.r) continue; let u = null; try { u = XX.save.get('craftui', null); } catch (e) { return; } u = Object.assign({}, u); const g = Object.assign({}, u.at); if (g[k]) continue; g[k] = 1; u.at = g; XX.save.set('craftui', u); say(s.tip); return; }
});
XX.craftPlaces = { spots: SPOTS, at: () => { if (!up()) return ''; for (const k in SPOTS) if (hyp(P.x - SPOTS[k].x, P.z - SPOTS[k].z) < SPOTS[k].r) return k; return ''; } };
