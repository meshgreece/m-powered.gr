import {readFileSync} from 'node:fs';

import {describe, expect, it} from 'vitest';
import {allLabels, labelsFor} from '../model';
import {rotatedSize} from '../view';
import {FITS, JUNCTION_BOX} from './junctionBox';

const part = (id: string) => JUNCTION_BOX.parts.find((p) => p.id === id)!;
const LABELS = JUNCTION_BOX.views.find((v) => v.id === 'all')!.labels;

describe('VIEWS', () => {
  it('start with all parts together, then each part on its own', () => {
    expect(JUNCTION_BOX.views.map((v) => v.id)).toEqual([
      'all',
      'tray',
      'cap',
      'bar',
    ]);
  });
});

describe('LABELS', () => {
  it('are numbered 1 to 6 in order', () => {
    expect(allLabels(JUNCTION_BOX).map((l) => l.n)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(labelsFor(JUNCTION_BOX, 'all')).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it('carry only a number and a position; the page explains each part', () => {
    for (const label of LABELS) {
      expect(Object.keys(label).sort()).toEqual(['anchor', 'n']);
    }
  });
  it('each number is explained on the community page', () => {
    const page = readFileSync(
      new URL(
        '../../../../community/nodes/junction-box-node.mdx',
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
