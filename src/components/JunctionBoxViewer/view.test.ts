import {readFileSync} from 'node:fs';

import {describe, expect, it} from 'vitest';
import {FITS, LABELS, PRINT_PARTS, VIEWS} from './parts';
import {fitDistance, ndcToPixels, rotatedSize} from './view';

const part = (id: string) => PRINT_PARTS.find((p) => p.id === id)!;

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
    expect(fitDistance(part('tray').sizeMm, 35)).toBeGreaterThan(
      fitDistance(part('cap').sizeMm, 35),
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

describe('VIEWS', () => {
  it('start with all parts together, then each part on its own', () => {
    expect(VIEWS.map((v) => v.id)).toEqual(['all', 'tray', 'cap', 'bar']);
  });
});

describe('LABELS', () => {
  it('are numbered 1 to 6 in order', () => {
    expect(LABELS.map((l) => l.n)).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('carry only a number and a position; the page explains each part', () => {
    for (const label of LABELS) {
      expect(Object.keys(label).sort()).toEqual(['anchor', 'n']);
    }
  });
  it('each number is explained on the community page', () => {
    const page = readFileSync(
      new URL(
        '../../../community/nodes/junction-box-node.mdx',
        import.meta.url,
      ),
      'utf8',
    );
    for (const {n} of LABELS) expect(page).toContain(`(${n})`);
  });
  it('walk the side strip from the USB-C end to the switch, then the tall wall', () => {
    const [cap, xiao, sw, charger, bar] = LABELS.slice(1).map((l) => l.anchor);
    for (const [x] of [cap, xiao, sw])
      expect(Math.abs(x + 40)).toBeLessThanOrEqual(1);
    expect(cap[1]).toBeLessThan(xiao[1]);
    expect(xiao[1]).toBeLessThan(sw[1]);
    expect(charger[1]).toBeGreaterThan(sw[1]);
    expect(bar[1]).toBeGreaterThan(sw[1]);
  });
  it('have anchors inside the tray bounding box', () => {
    const [sx, sy, sz] = part('tray').sizeMm;
    for (const {
      anchor: [x, y, z],
    } of LABELS) {
      expect(Math.abs(x)).toBeLessThanOrEqual(sx / 2);
      expect(Math.abs(y)).toBeLessThanOrEqual(sy / 2);
      expect(Math.abs(z)).toBeLessThanOrEqual(sz / 2);
    }
  });
});

describe('FITS', () => {
  for (const id of ['cap', 'bar'] as const) {
    it(`keeps the fitted ${id} inside the base plate's bounding box`, () => {
      const tray = part('tray').sizeMm;
      const size = rotatedSize(part(id).sizeMm, FITS[id].rotation);
      FITS[id].position.forEach((c, i) =>
        expect(Math.abs(c) + size[i] / 2).toBeLessThanOrEqual(
          tray[i] / 2 + 1e-9,
        ),
      );
    });
  }
});
