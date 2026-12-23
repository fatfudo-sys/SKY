// 31-spires.js — what grows on the karst needles. A full-size conifer balanced on the tip of a spire is replaced (same place) by a small pine
// bent by the wind, with shrubs in the cracks around it. Unreachable places only; trees[] keeps its length and order. docs/modules/terra.md
const XX = window.XX; if (!XX || !XX.world || !XX.world.spires) return;
XX.onReady(() => {
  const TG = XX.treeGen; if (!XX.game || !XX.trees || !TG) return; const W = XX.world, hs = (a, b, c) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };
  const drop = (x, z, r) => { const h = hAt(x, z); let n = 0; for (let k = 0; k < 8; k++) if (h - hAt(x + Math.cos(k * .785) * r, z + Math.sin(k * .785) * r) > r * 1.3) n++; return n; };
  let bent = 0, shrubs = 0;
  for (const sp of W.spires) {
    let done = 0; for (const t of trees) {
      if (t.type !== 2 || t.hero || t.qm) continue; const dx = t.x - sp.x, dz = t.z - sp.z, d = Math.hypot(dx, dz); if (d > sp.r * 1.02 || t._sp) continue;
      const e = drop(t.x, t.z, 5); if (e < 2 && sp.r > 14) continue; const q = hs(t.x, t.z, 1), a = d > .6 ? Math.atan2(dz, dx) : q * 6.28, y = hAt(t.x, t.z);
      t._sp = true; t.s = (e > 4 ? .26 : .36) + .22 * q; t.y = y - .15 - .25 * t.s; const l = .22 + .42 * hs(t.z, t.x, 2); t.lx = Math.cos(a) * l; t.lz = Math.sin(a) * l; t._k = TG.K.pine; t._v = 0; t._kt = 2; bent++; done++;
    }
    const n = done ? 3 + Math.round(sp.r * .35) : 0; for (let k = 0, m = 0; k < 26 && m < n; k++) {      // shrubs: crowns and shoulders, wherever they find a hold
      const a = hs(sp.x, k, 3) * 6.283, r = Math.sqrt(hs(k, sp.z, 4)) * sp.r * .95, x = sp.x + Math.cos(a) * r, z = sp.z + Math.sin(a) * r, y = hAt(x, z); if (Math.abs(x) > 490 || Math.abs(z) > 490 || y < XW_CY + 26 || Math.hypot(hAt(x + 1, z) - hAt(x - 1, z), hAt(x, z + 1) - hAt(x, z - 1)) / 2 > 2.4) continue;
      if (W.padAt && W.padAt(x, z, 3)) continue; const q = hs(x, z, 5); XX.trees.add({ kind: q < .3 ? 'pine' : 'camphorB', x, y: y - .25, z, s: q < .3 ? .2 + .3 * q : .13 + .16 * q, rot: q * 40, seed: q }); m++; shrubs++;
    }
  }
  // the rock shelves of the stair face and the terrace rims: bushes along the broken edge and at the foot of the walls, single dwarf pines. Nobody walks there
  let shelf = 0; for (let z = -170; z < -28; z += 4) for (let x = -62; x < 64; x += 4) {
    const q = hs(x, z, 7), px = x + 4 * q, pz = z + 4 * hs(z, x, 8), y = hAt(px, pz); if (y < 12 || Math.hypot(px, pz) < 50 || Math.hypot(hAt(px + 1, pz) - hAt(px - 1, pz), hAt(px, pz + 1) - hAt(px, pz - 1)) / 2 > .7) continue;
    let up = 0, dn = 0; for (let k = 0; k < 8; k++) { const h = hAt(px + 3.6 * Math.cos(k * .785), pz + 3.6 * Math.sin(k * .785)) - y; if (h > 5) up++; else if (h < -5) dn++; } if (!(up || dn) || q > (up ? .62 : .5) || W.pathDist(px, pz) < 6.5 || (W.padAt && W.padAt(px, pz, 3)) || (XX.solid && XX.solid.ground && XX.solid.ground(px, pz, y + 9) > y + .3)) continue;
    const e = hs(px, pz, 9), pine = e < .14; XX.trees.add({ kind: pine ? 'pine' : 'camphorB', x: px, y: y - (pine ? .2 : .55), z: pz, s: pine ? .22 + .8 * e : .10 + .15 * e, rot: e * 40, seed: e }); shelf++;
  }
  if (XX.cliff) XX.cliff.stats.spires = [bent, shrubs, shelf];
}, 'spires');
