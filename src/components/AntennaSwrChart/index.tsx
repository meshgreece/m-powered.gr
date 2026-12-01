import {useEffect, useRef, useState} from 'react';
import {WidgetFrame} from '@site/src/components/teaching';

import {
  COMMUNITY_BAND,
  COMMUNITY_PRESETS,
  Y_TICKS,
  chartLayout,
  curvePath,
  formatSwr,
} from './chart';
import type {AntennaId} from './chart';
import {ANTENNA_CURVES} from './curves';
import styles from './styles.module.css';

const LABEL =
  'SWR των τεσσάρων κεραιών από 850 έως 890 MHz. Οι τιμές στα 869,442 MHz (NarrowSlow) είναι στον πίνακα. Στα 869,525 MHz (LongFast), το SWR κάθε κεραίας διαφέρει κατά λιγότερο από 0,02.';

const NOTE =
  'Η σκιασμένη λωρίδα δείχνει τη ζώνη 869,4–869,65 MHz. Στη ζώνη αυτή βρίσκονται οι συχνότητες εκπομπής και των δύο preset της κοινότητας, στα 869,442 MHz για το NarrowSlow και στα 869,525 MHz για το LongFast. Όσο πιο κοντά στο 1 είναι το SWR, τόσο λιγότερη ισχύς γυρίζει πίσω. Καμπύλες από τις καταγραφές του Antonis, χωρίς εξομάλυνση.';

const BAND_LABEL = COMMUNITY_PRESETS.map((p) => p.name).join(' · ');

const TONE: Record<AntennaId, string> = {
  '35': styles.tone35,
  mikrotik: styles.toneMikrotik,
  '24': styles.tone24,
  '55': styles.tone55,
};

/** Width the server render and first paint use, before the container is measured. */
const DEFAULT_WIDTH = 640;

export default function AntennaSwrChart() {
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

  const layout = chartLayout(width);
  const {x, y} = layout;
  const [xMin, xMax] = [
    layout.xTicks[0],
    layout.xTicks[layout.xTicks.length - 1],
  ];
  const bandX = x(COMMUNITY_BAND.startMHz);
  const bandW = Math.max(3, x(COMMUNITY_BAND.endMHz) - bandX);
  const plotTop = y(2.05);
  const plotBottom = y(1);

  return (
    <WidgetFrame note={NOTE} className={styles.root}>
      <div ref={boxRef} className={styles.box}>
        <svg
          className={styles.svg}
          role="img"
          aria-label={LABEL}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          width={layout.width}
          height={layout.height}
        >
          {Y_TICKS.map((s) => (
            <g key={s}>
              <line
                className={styles.grid}
                x1={x(xMin)}
                x2={x(xMax)}
                y1={y(s)}
                y2={y(s)}
              />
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
          {ANTENNA_CURVES.map((c) => (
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
        {ANTENNA_CURVES.map((c) => (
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
