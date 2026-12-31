import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { fitCamera } from '../src/ui/cameraFit';
import { settleSheet, sheetStops } from '../src/ui/sheetMotion';

describe('bottom sheet gesture stops', () => {
  it('supports collapse, partial expansion and full expansion at short viewport heights', () => {
    expect(sheetStops(500, 76)).toEqual([76, 315, 500]);
    expect(sheetStops(60, 76)).toEqual([76, 76, 76]);
  });
  it('settles slow drags at the nearest stop', () => {
    const stops = [76, 315, 500];
    expect(settleSheet(stops, 80, 0)).toBe(0); expect(settleSheet(stops, 280, .1)).toBe(1); expect(settleSheet(stops, 470, -.1)).toBe(2);
  });
  it('lets flicks advance and collapse without overshooting the available stops', () => {
    const stops = [76, 315, 500];
    expect(settleSheet(stops, 100, -.8)).toBe(1); expect(settleSheet(stops, 340, -.8)).toBe(2);
    expect(settleSheet(stops, 480, .8)).toBe(1); expect(settleSheet(stops, 200, .8)).toBe(0);
    expect(settleSheet(stops, 500, -2)).toBe(2); expect(settleSheet(stops, 76, 2)).toBe(0);
  });
});
describe('camera framing across screen shapes', () => {
  it.each([{width:360,height:740}, {width:393,height:700}, {width:844,height:390}, {width:1024,height:700}])('keeps every head-box corner inside the padded $width × $height view', (viewport) => {
    const size = [26, 36, 26], camera = fitCamera(size, viewport), direction = camera.clone().normalize();
    const right = new Vector3().crossVectors(new Vector3(0, 1, 0), direction).normalize(), up = new Vector3().crossVectors(direction, right).normalize();
    const tan = Math.tan(38 * Math.PI / 360), aspect = viewport.width / viewport.height;
    for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1]) {
      const p = new Vector3(x*size[0]/2, y*size[1]/2, z*size[2]/2), depth = camera.length() - p.dot(direction);
      expect(Math.abs(p.dot(right) / depth / tan / aspect)).toBeLessThan(.95);
      expect(Math.abs(p.dot(up) / depth / tan)).toBeLessThan(.8);
    }
  });
});
