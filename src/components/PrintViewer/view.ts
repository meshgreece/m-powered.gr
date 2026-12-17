export function ndcToPixels(
  ndc: {x: number; y: number; z: number},
  width: number,
  height: number,
): {left: number; top: number; visible: boolean} {
  return {
    left: ((ndc.x + 1) / 2) * width,
    top: ((1 - ndc.y) / 2) * height,
    visible:
      ndc.x >= -1 && ndc.x <= 1 && ndc.y >= -1 && ndc.y <= 1 && ndc.z < 1,
  };
}

export function fitDistance(
  sizeMm: readonly [number, number, number],
  fovDeg: number,
): number {
  const radius = Math.hypot(...sizeMm) / 2;
  return (radius / Math.sin((fovDeg / 2) * (Math.PI / 180))) * 1.15;
}

/**
 * Axis-aligned size of a box after an Euler XYZ rotation (three.js order: R = Rx · Ry · Rz).
 * Checks that a fitted part stays inside the base plate.
 */
export function rotatedSize(
  sizeMm: readonly [number, number, number],
  rotation: readonly [number, number, number],
): [number, number, number] {
  return rotationMatrix(rotation).map((row) =>
    row.reduce((sum, r, i) => sum + Math.abs(r) * sizeMm[i], 0),
  ) as [number, number, number];
}

/** Rotation matrix (rows) of an Euler XYZ rotation, three.js order: R = Rx · Ry · Rz. */
export function rotationMatrix([x, y, z]: readonly [
  number,
  number,
  number,
]): number[][] {
  const [cx, sx, cy, sy, cz, sz] = [
    Math.cos(x),
    Math.sin(x),
    Math.cos(y),
    Math.sin(y),
    Math.cos(z),
    Math.sin(z),
  ];
  return [
    [cy * cz, -cy * sz, sy],
    [cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy],
    [sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy],
  ];
}
