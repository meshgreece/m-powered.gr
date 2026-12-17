import {readFileSync} from 'node:fs';

import {describe, expect, it} from 'vitest';
import {allLabels, labelsFor} from '../model';
import {POLE_MOUNT} from './poleMount';

describe('VIEWS', () => {
  it('show the tray, the bracket and the fit-test tray, each on its own', () => {
    expect(POLE_MOUNT.views.map((v) => v.id)).toEqual([
      'tray',
      'bracket',
      'fit',
    ]);
    expect(POLE_MOUNT.views.map((v) => v.label)).toEqual([
      'Βάση στήριξης',
      'Στήριγμα για κοντάρι',
      'Βάση δοκιμής',
    ]);
    for (const v of POLE_MOUNT.views) {
      expect(v.parts.map((p) => p.id)).toEqual([v.id]);
      expect(v.frame).toBe(v.id);
    }
  });
});

describe('LABELS', () => {
  it('are numbered 1 to 9: 1-6 on the tray, 7-9 on the bracket, none on the fit-test tray', () => {
    expect(allLabels(POLE_MOUNT).map((l) => l.n)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9,
    ]);
    expect(labelsFor(POLE_MOUNT, 'tray')).toEqual([0, 1, 2, 3, 4, 5]);
    expect(labelsFor(POLE_MOUNT, 'bracket')).toEqual([6, 7, 8]);
    expect(labelsFor(POLE_MOUNT, 'fit')).toEqual([]);
  });
  it('carry only a number and a position; the page explains each part', () => {
    for (const v of POLE_MOUNT.views)
      for (const label of v.labels)
        expect(Object.keys(label).sort()).toEqual(['anchor', 'n']);
  });
  it('each anchor lies inside its frame part', () => {
    for (const v of POLE_MOUNT.views) {
      const [sx, sy, sz] = POLE_MOUNT.parts.find(
        (p) => p.id === v.frame,
      )!.sizeMm;
      for (const {
        anchor: [x, y, z],
      } of v.labels) {
        expect(Math.abs(x)).toBeLessThanOrEqual(sx / 2);
        expect(Math.abs(y)).toBeLessThanOrEqual(sy / 2);
        expect(z).toBeGreaterThanOrEqual(0);
        expect(z).toBeLessThanOrEqual(sz);
      }
    }
  });
  it('each number is explained on the community page', () => {
    const page = readFileSync(
      new URL(
        '../../../../community/nodes/pole-mount-node.mdx',
        import.meta.url,
      ),
      'utf8',
    );
    for (const {n} of allLabels(POLE_MOUNT)) expect(page).toContain(`(${n})`);
  });
});
