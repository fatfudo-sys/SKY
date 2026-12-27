// 99-rv-keep.js — 搬家或擴地以後，壓到新房子、新石階的田與設施不留在庫房裡：進門時替它們找新位子（編號、作物、品級照舊），真的沒地方才收著並說一聲。
//   HOME.laid（99-rn-home-1-core.js）把要找位子的記在 HOME.data('move').back = [[物品, 編號], …]。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, F = XX && XX.farm; if (!H || !F || !H.facSpot) return; const hyp = Math.hypot;
function fieldSpot() {
  const S_ = ((F.soilTest || {}).SPOT || {})[H.state().tier] || [], ok = (x, z) => { const c = IN.canPlace('field', x, z, 0, {}); return c.ok && IN.allReach({ k: 'field', x: c.x, z: c.z, r: 0 }) ? { x: c.x, z: c.z, r: 0 } : null; }; for (const p of S_) { const c = ok(p[0], p[1]); if (c && hyp(c.x - p[0], c.z - p[1]) < .1) return c; }
  const L = H.find('field'), cx = L.length ? L.reduce((a, o) => a + o.x, 0) / L.length : IN.room.size[0] / 2, cz = L.length ? L.reduce((a, o) => a + o.z, 0) / L.length : IN.room.size[1] / 2, R = []; for (let z = 1; z < IN.room.size[1]; z++) for (let x = 1; x < IN.room.size[0]; x++) R.push([hyp(x - cx, z - cz), x, z]); R.sort((a, b) => a[0] - b[0]); let n = 0; for (const [, x, z] of R) { if (!IN.canPlace('field', x, z, 0, {}).ok) continue; const c = ok(x, z); if (c) return c; if (++n > 60) break; } return null;
}
function put(id, uid, at) { const s = H.state(), a = s.store.furn[id] || [], i = a.indexOf(uid); if (i < 0) return null; const o = IN.add(H.items[id].k, at.x, at.z, at.r || 0, H.optOf(id, uid), true); if (!o) return null; a.splice(i, 1); if (!a.length) delete s.store.furn[id]; s.objs.push([uid, id, Math.round(o.x * 4), Math.round(o.z * 4), at.r | 0]); H.kin(o); return o; }
XX.on('interiorEnter', () => {
  if (!H.isHome()) return; const m = H.data('move'), L = m.back; if (!L) return; delete m.back; const moved = [], left = [], s = H.state();
  for (const [id, uid] of L) { const q = H.items[id]; if (!q || !(s.store.furn[id] || []).includes(uid)) continue; let at = null; try { at = id === 'field' ? fieldSpot() : H.facSpot(q.fac); } catch (e) { XX.logErr('home:keep', e); } if (at) for (const o of at.away || []) if (!o.gone) H.stowRaw(o); const o = at && put(id, uid, at); (o ? moved : left).push(q.name); }
  H.sync(); F.sync(); H.save(true); XX.emit('homeChanged'); const U = a => [...new Set(a)].join('、'); if (moved.length) H.notes.push(U(moved) + '原來的位置改了樣，替你挪到旁邊的空地'); if (left.length) H.notes.push(U(left) + '在這裡擺不下，先替你收進庫房了'); H.tell();
});
})();
