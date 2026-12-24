import {useEffect, useRef, useState} from 'react';
import {WidgetFrame} from '@site/src/components/teaching';

import {
  COMMUNITY_BAND,
  COMMUNITY_PRESETS,
  chartLayout,
  curvePath,
  formatSwr,
} from './chart';
import type {AntennaId} from './chart';
import {CHARTS} from './charts';
import type {ChartId} from './charts';
import styles from './styles.module.css';

const BAND_LABEL = COMMUNITY_PRESETS.map((p) => p.name).join(' · ');

const TONE: Record<AntennaId, string> = {
  '35': styles.tone35,
  mikrotik: styles.toneMikrotik,
  '24': styles.tone24,
  '55': styles.tone55,
  'ziisor-a': styles.toneZiisorA,
  'ziisor-b': styles.toneZiisorB,
};

/** Width the server render and first paint use, before the container is measured. */
const DEFAULT_WIDTH = 640;

export default function AntennaSwrChart({
  chart = 'comparison',
}: {
  chart?: ChartId;
}) {
  const {axes, curves, label, note, sellerLimit} = CHARTS[chart];
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(DEFAULT_WIDTH);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const layout = chartLayout(width, axes);
  const {x, y} = layout;
  const [xMin, xMax] = [
    layout.xTicks[0],
    layout.xTicks[layout.xTicks.length - 1],
  ];
  const bandX = x(COMMUNITY_BAND.startMHz);
  const bandW = Math.max(3, x(COMMUNITY_BAND.endMHz) - bandX);
  const plotTop = y(axes.yDomain[1]);
  const plotBottom = y(axes.yDomain[0]);

  return (
    <WidgetFrame note={note} className={styles.root}>
      <div ref={boxRef} className={styles.box}>
        <svg
          className={styles.svg}
          role="img"
          aria-label={label}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          width={layout.width}
          height={layout.height}
        >
          {axes.yTicks.map((s) => (
            <g key={s}>
              {/* The grid leaves a gap where the seller's limit is drawn. */}
              {(s === sellerLimit?.swr
                ? [
                    [xMin, sellerLimit.fromMHz],
                    [sellerLimit.toMHz, xMax],
                  ]
                : [[xMin, xMax]]
              ).map(([from, to]) => (
                <line
                  key={from}
                  className={styles.grid}
                  x1={x(from)}
                  x2={x(to)}
                  y1={y(s)}
                  y2={y(s)}
                />
              ))}
              <text
                className={styles.tick}
                x={x(xMin) - 6}
                y={y(s) + 4}
                textAnchor="end"
              >
                {formatSwr(s)}
              </text>
            </g>
          ))}
          {layout.xTicks.map((f) => (
            <text
              key={f}
              className={styles.tick}
              x={x(f)}
              y={layout.height - 6}
              textAnchor={f === xMin ? 'start' : f === xMax ? 'end' : 'middle'}
            >
              {f === xMax ? `${f} MHz` : f}
            </text>
          ))}
          <rect
            className={styles.band}
            x={bandX}
            y={plotTop}
            width={bandW}
            height={plotBottom - plotTop}
          />
          <text
            className={styles.bandLabel}
            x={bandX + bandW / 2}
            y={plotTop - 8}
            textAnchor="middle"
          >
            {BAND_LABEL}
          </text>
          {sellerLimit && (
            <>
              <line
                className={styles.sellerLimit}
                x1={x(sellerLimit.fromMHz)}
                x2={x(sellerLimit.toMHz)}
                y1={y(sellerLimit.swr)}
                y2={y(sellerLimit.swr)}
              />
              <text
                className={styles.sellerLimitLabel}
                x={x(sellerLimit.fromMHz)}
                y={y(sellerLimit.swr) - 6}
              >
                όριο πωλητή
              </text>
            </>
          )}
          {curves.map((c) => (
            <path
              key={c.id}
              className={`${styles.curve} ${TONE[c.id]}`}
              d={curvePath(c.points, layout)}
              strokeDasharray={c.dash || undefined}
            />
          ))}
        </svg>
      </div>
      <ul className={styles.legend}>
        {curves.map((c) => (
          <li key={c.id}>
            <svg width="28" height="10" aria-hidden="true">
              <line
                className={`${styles.curve} ${TONE[c.id]}`}
                x1="1"
                x2="27"
                y1="5"
                y2="5"
                strokeDasharray={c.dash || undefined}
              />
            </svg>
            {c.label}
          </li>
        ))}
      </ul>
    </WidgetFrame>
  );
}
