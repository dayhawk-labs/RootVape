import { Vector3 } from 'three';

/** Fit all eight model-box corners, including horizontal field of view on phones. */
export function fitCamera(size: number[], viewport: { width: number; height: number }, fov = 38) {
  const direction = new Vector3(.95, .55, 1.25).normalize();
  const right = new Vector3().crossVectors(new Vector3(0, 1, 0), direction).normalize();
  const up = new Vector3().crossVectors(direction, right).normalize();
  const aspect = Math.max(.15, viewport.width / Math.max(1, viewport.height));
  // Reserve room for compact top controls and the collapsed sheet.
  const usableX = Math.max(.55, (viewport.width - 40) / viewport.width);
  const usableY = Math.max(.4, (viewport.height - (viewport.width <= 900 ? 208 : 240)) / viewport.height);
  const tanY = Math.tan(fov * Math.PI / 360) * usableY, tanX = Math.tan(fov * Math.PI / 360) * aspect * usableX;
  let distance = 18;
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const corner = new Vector3(x * size[0] / 2, y * size[1] / 2, z * size[2] / 2);
    distance = Math.max(distance, corner.dot(direction) + Math.max(Math.abs(corner.dot(right)) / tanX, Math.abs(corner.dot(up)) / tanY));
  }
  return direction.multiplyScalar(distance * 1.08);
}
