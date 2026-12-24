import {readFileSync} from 'node:fs';

import {describe, expect, it} from 'vitest';

import {
  COMMUNITY_BAND,
  COMMUNITY_PRESETS,
  ZIISOR_AXES,
  chartLayout,
  curvePath,
  formatSwr,
  swrAt,
} from './chart';
import {ANTENNA_CURVES} from './curves';
import {ZIISOR_CURVES} from './ziisorCurves';

const byId = Object.fromEntries(ANTENNA_CURVES.map((c) => [c.id, c]));

describe('antenna curves', () => {
  it('match the published table at 869.442 MHz', () => {
    expect(swrAt(byId['35'].points, 869.442)).toBeCloseTo(1.21, 2);
    expect(swrAt(byId.mikrotik.points, 869.442)).toBeCloseTo(1.228, 2);
    expect(swrAt(byId['24'].points, 869.442)).toBeCloseTo(1.289, 2);
    expect(swrAt(byId['55'].points, 869.442)).toBeCloseTo(1.499, 2);
  });
  it('are flat across the community band', () => {
    for (const c of ANTENNA_CURVES) {
      const change = Math.abs(
        swrAt(c.points, COMMUNITY_BAND.startMHz) -
          swrAt(c.points, COMMUNITY_BAND.endMHz),
      );
      expect(change).toBeLessThan(0.02);
    }
  });
  it('cover 850–890 MHz in ascending order', () => {
    for (const c of ANTENNA_CURVES) {
      expect(c.points[0][0]).toBeLessThanOrEqual(850);
      expect(c.points.at(-1)![0]).toBeGreaterThanOrEqual(890);
      for (let i = 1; i < c.points.length; i++)
        expect(c.points[i][0]).toBeGreaterThan(c.points[i - 1][0]);
    }
  });
  it('keep table order and have a distinct dash each', () => {
    expect(ANTENNA_CURVES.map((c) => c.id)).toEqual([
      '35',
      'mikrotik',
      '24',
      '55',
    ]);
    expect(new Set(ANTENNA_CURVES.map((c) => c.dash)).size).toBe(4);
  });
  it('name the 35 and 55 cm antennas by their maker, Gizont', () => {
    expect(ANTENNA_CURVES.map((c) => c.label)).toEqual([
      'Gizont 35 cm',
      'MikroTik Omni',
      'Ali 24 cm',
      'Gizont 55 cm',
    ]);
  });
});

describe('community presets', () => {
  // Firmware 2.8.2 RadioInterface.cpp: EU_868 LONG_FAST is one 250 kHz slot; EU_N_868 NARROW_SLOW is
  // 62.5 kHz with 10.4 kHz padding, slot 0: 869.4 + 0.03125 + 0.0104.
  it('use the firmware centre frequencies, lowest first', () => {
    expect(COMMUNITY_PRESETS.map((p) => p.name)).toEqual([
      'NarrowSlow',
      'LongFast',
    ]);
    expect(COMMUNITY_PRESETS[0].mhz).toBeCloseTo(869.442, 3);
    expect(COMMUNITY_PRESETS[1].mhz).toBeCloseTo(869.525, 3);
  });
  it('sit inside the shaded band', () => {
    for (const p of COMMUNITY_PRESETS) {
      expect(p.mhz).toBeGreaterThan(COMMUNITY_BAND.startMHz);
      expect(p.mhz).toBeLessThan(COMMUNITY_BAND.endMHz);
    }
  });
});

describe('chart geometry', () => {
  it('swrAt refuses frequencies outside the data', () => {
    expect(() => swrAt(byId['35'].points, 700)).toThrow(RangeError);
  });
  it('desktop layout', () => {
    const l = chartLayout(640);
    expect(l.height).toBe(280);
    expect(l.xTicks).toEqual([850, 860, 870, 880, 890]);
    expect(l.x(850)).toBe(40);
    expect(l.x(890)).toBe(630);
    expect(l.y(1)).toBe(254);
    expect(l.y(2.05)).toBe(22);
  });
  it('phone layout re-lays out instead of scaling', () => {
    const l = chartLayout(360);
    expect(l.width).toBe(360);
    expect(l.height).toBe(220);
    expect(l.xTicks).toEqual([850, 870, 890]);
  });
  it('narrow widths floor at 280', () =>
    expect(chartLayout(100).width).toBe(280));
  it('curvePath spans exactly 850–890 and clamps to the plot', () => {
    expect(
      curvePath(
        [
          [840, 1.5],
          [850, 3],
          [890, 1],
          [900, 1],
        ],
        chartLayout(640),
      ),
    ).toBe('M40.0 22.0 L630.0 254.0');
  });
  it('formats ticks with a Greek decimal comma', () =>
    expect(formatSwr(1.25)).toBe('1,25'));
});

describe('ZIISOR antennas', () => {
  it('match the published table at 869.442 MHz', () => {
    const [a, b] = ZIISOR_CURVES;
    expect([a.id, b.id]).toEqual(['ziisor-a', 'ziisor-b']);
    expect(swrAt(a.points, 869.442)).toBeCloseTo(2.27, 2);
    expect(swrAt(b.points, 869.442)).toBeCloseTo(2.28, 2);
  });
  it('match the table on their page', () => {
    const page = readFileSync(
      new URL(
        '../../../community/antennas/ziisor-tx868-blg-40.mdx',
        import.meta.url,
      ),
      'utf8',
    );
    for (const c of ZIISOR_CURVES) {
      // The table's first column is just the letter: «Κεραία Α» → «Α».
      const row = page
        .split('\n')
        .find((line) => line.startsWith(`| ${c.label.slice(-1)} |`));
      const inLabelRange = c.points
        .filter(([mhz]) => mhz >= 826 && mhz <= 898)
        .map(([, swr]) => swr);
      expect(row).toContain(`\`${formatSwr(swrAt(c.points, 869.442))}\``);
      expect(row).toContain(
        `\`${formatSwr(Math.min(...inLabelRange))}–${formatSwr(Math.max(...inLabelRange))}\``,
      );
    }
  });
  it('run from 820 to 900 MHz inside the plot', () => {
    const [yMin, yMax] = ZIISOR_AXES.yDomain;
    for (const c of ZIISOR_CURVES) {
      expect(c.points[0][0]).toBe(820);
      expect(c.points.at(-1)![0]).toBe(900);
      for (const [, swr] of c.points) {
        expect(swr).toBeGreaterThanOrEqual(yMin);
        expect(swr).toBeLessThanOrEqual(yMax);
      }
    }
  });
  it('tick every 20 MHz, every 40 on a phone', () => {
    expect(chartLayout(640, ZIISOR_AXES).xTicks).toEqual([
      820, 840, 860, 880, 900,
    ]);
    expect(chartLayout(360, ZIISOR_AXES).xTicks).toEqual([820, 860, 900]);
  });
});
