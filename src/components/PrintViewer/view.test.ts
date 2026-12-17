import {describe, expect, it} from 'vitest';
import {FITS} from './models/junctionBox';
import {fitDistance, ndcToPixels, rotatedSize} from './view';

describe('ndcToPixels', () => {
  it('maps the centre to the middle of the box', () => {
    expect(ndcToPixels({x: 0, y: 0, z: 0.5}, 400, 300)).toEqual({
      left: 200,
      top: 150,
      visible: true,
    });
  });
  it('maps the top-left corner to the origin', () => {
    expect(ndcToPixels({x: -1, y: 1, z: 0}, 400, 300)).toEqual({
      left: 0,
      top: 0,
      visible: true,
    });
  });
  it('hides points outside the frustum', () => {
    expect(ndcToPixels({x: 1.2, y: 0, z: 0}, 400, 300).visible).toBe(false);
    expect(ndcToPixels({x: 0, y: 0, z: 1.01}, 400, 300).visible).toBe(false);
  });
});

describe('fitDistance', () => {
  it('fits the bounding sphere with a 15% margin', () => {
    const expected =
      (Math.hypot(99, 99, 32) / 2 / Math.sin((17.5 * Math.PI) / 180)) * 1.15;
    expect(fitDistance([99, 99, 32], 35)).toBeCloseTo(expected, 3);
  });
  it('needs more distance for the tray than for the cap', () => {
    expect(fitDistance([99, 99, 32], 35)).toBeGreaterThan(
      fitDistance([19, 10, 2], 35),
    );
  });
});

describe('rotatedSize', () => {
  it('leaves an unrotated box as it is', () => {
    expect(rotatedSize([19, 10, 2], [0, 0, 0])).toEqual([19, 10, 2]);
  });
  it('stands the charger bar upright: length along Z, thickness along Y', () => {
    rotatedSize([30, 4.5, 2], FITS.bar.rotation).forEach((v, i) =>
      expect(v).toBeCloseTo([4.5, 2, 30][i], 6),
    );
  });
});
