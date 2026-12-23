// 只供測試：由 SDF 直接長出的素體，用來核對比例與衣物是否穿模。
export function build({ rig, kit, anat, toon, PAL }) {
  const m = toon({ name: 'mannequin', kind: 'skin', color: '#e9cdbd' });
  const g = kit.fromSDF((p) => Math.min(anat.bodySDF(p), anat.headSDF(p)), [[-0.55, 0.0, -0.16], [0.55, 1.72, 0.16]], 0.008);
  rig.add(g, m, { skin: 'body', name: 'mannequin' });
}
