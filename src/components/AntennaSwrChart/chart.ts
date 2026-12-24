export type CurvePoint = readonly [mhz: number, swr: number];
export type AntennaId =
  | '35'
  | 'mikrotik'
  | '24'
  | '55'
  | 'ziisor-a'
  | 'ziisor-b';

export interface AntennaCurve {
  id: AntennaId;
  label: string;
  /** SVG stroke-dasharray; '' is a solid line. */
  dash: string;
  points: readonly CurvePoint[];
}

export const COMMUNITY_BAND = {startMHz: 869.4, endMHz: 869.65} as const;

/** The community's two presets and their centre frequencies (firmware 2.8.3), lowest first. */
export const COMMUNITY_PRESETS = [
  {name: 'NarrowSlow', mhz: 869.442},
  {name: 'LongFast', mhz: 869.525},
] as const;

export interface ChartAxes {
  xDomain: readonly [number, number];
  yDomain: readonly [number, number];
  yTicks: readonly number[];
  /** MHz between x ticks. */
  xStep: {wide: number; narrow: number};
}

export const COMPARISON_AXES: ChartAxes = {
  xDomain: [850, 890],
  yDomain: [1, 2.05],
  yTicks: [1, 1.25, 1.5, 1.75, 2],
  xStep: {wide: 10, narrow: 20},
};

export const ZIISOR_AXES: ChartAxes = {
  xDomain: [820, 900],
  yDomain: [1, 3],
  yTicks: [1, 1.5, 2, 2.5, 3],
  xStep: {wide: 20, narrow: 40},
};

const MARGIN = {left: 40, right: 10, top: 22, bottom: 26};
const NARROW = 500;

/** SWR at `mhz`, linearly interpolated between the neighbouring samples. */
export function swrAt(points: readonly CurvePoint[], mhz: number): number {
  if (
    points.length === 0 ||
    mhz < points[0][0] ||
    mhz > points[points.length - 1][0]
  ) {
    throw new RangeError(`${mhz} MHz is outside the recorded sweep`);
  }
  const i = points.findIndex(([f]) => f >= mhz);
  if (points[i][0] === mhz || i === 0) return points[i][1];
  const [f0, s0] = points[i - 1];
  const [f1, s1] = points[i];
  return s0 + ((mhz - f0) / (f1 - f0)) * (s1 - s0);
}

export interface ChartLayout {
  width: number;
  height: number;
  axes: ChartAxes;
  xTicks: number[];
  x(mhz: number): number;
  y(swr: number): number;
}

/** Pixel layout for a container `width` px wide; narrow screens get a shorter chart and fewer ticks. */
export function chartLayout(
  width: number,
  axes: ChartAxes = COMPARISON_AXES,
): ChartLayout {
  const [x0, x1] = axes.xDomain;
  const [y0, y1] = axes.yDomain;
  const w = Math.max(280, Math.round(width));
  const height = w < NARROW ? 220 : 280;
  const step = w < NARROW ? axes.xStep.narrow : axes.xStep.wide;
  const xTicks: number[] = [];
  for (let f = x0; f <= x1; f += step) xTicks.push(f);
  const plotW = w - MARGIN.left - MARGIN.right;
  const plotH = height - MARGIN.top - MARGIN.bottom;
  return {
    width: w,
    height,
    axes,
    xTicks,
    x: (mhz) => MARGIN.left + ((mhz - x0) / (x1 - x0)) * plotW,
    y: (swr) => MARGIN.top + (1 - (swr - y0) / (y1 - y0)) * plotH,
  };
}

/** SVG path across the x domain: interpolated end points, the samples in between, SWR clamped to the plot. */
export function curvePath(
  points: readonly CurvePoint[],
  layout: ChartLayout,
): string {
  const [lo, hi] = layout.axes.xDomain;
  const [yMin, yMax] = layout.axes.yDomain;
  const inner = points.filter(([f]) => f > lo && f < hi);
  const all: CurvePoint[] = [
    [lo, swrAt(points, lo)],
    ...inner,
    [hi, swrAt(points, hi)],
  ];
  const clamp = (s: number) => Math.min(yMax, Math.max(yMin, s));
  return all
    .map(
      ([f, s], i) =>
        `${i ? 'L' : 'M'}${layout.x(f).toFixed(1)} ${layout.y(clamp(s)).toFixed(1)}`,
    )
    .join(' ');
}

const twoDecimals = new Intl.NumberFormat('el-GR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
});

/** Greek decimal comma, two decimals: 1,25. */
export function formatSwr(value: number): string {
  return twoDecimals.format(value);
}
