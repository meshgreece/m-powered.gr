import {useEffect, useRef, useState} from 'react';
import clsx from 'clsx';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {useColorMode} from '@docusaurus/theme-common';
import ThemedImage from '@theme/ThemedImage';
import {SegmentedControl, WidgetFrame} from '@site/src/components/teaching';

import {
  FILES_BASE,
  LABELS,
  PART_COLORS,
  PRINT_PARTS,
  STILLS,
  VIEWS,
} from './parts';
import type {PartId, PrintPart, ViewId} from './parts';
import {createViewerScene} from './scene';
import type {ViewerScene} from './scene';
import styles from './styles.module.css';

const STILL_ALT =
  'Τρισδιάστατη απεικόνιση της βάσης στήριξης με θήκη για τέσσερις μπαταρίες 18650. Το μπλε καπάκι USB-C βρίσκεται οριζόντια στη στενή πλαϊνή λωρίδα. Η πορτοκαλί μπάρα φορτιστή είναι όρθια στην εξωτερική πλευρά του ψηλού τοίχου της θήκης.';
const FAILED =
  'Η τρισδιάστατη προβολή δεν φορτώθηκε. Μπορείς να κατεβάσεις τα STL από την ενότητα «Αρχεία εκτύπωσης».';
const HINT_COARSE = 'Με δύο δάχτυλα περιστρέφεις και μεγεθύνεις.';
const HINT_FINE = 'Σύρε για περιστροφή, Ctrl (ή ⌘) + ροδέλα για μεγέθυνση.';

const VIEW_OPTIONS = VIEWS.map((v) => ({value: v.id, label: v.label}));

function colorsFor(mode: 'light' | 'dark'): Record<PartId, string> {
  return {
    tray: PART_COLORS.tray[mode],
    cap: PART_COLORS.cap[mode],
    bar: PART_COLORS.bar[mode],
  };
}

function canvasLabel(id: ViewId): string {
  const label = VIEWS.find((v) => v.id === id)?.label ?? '';
  return `Τρισδιάστατη προβολή: ${label}. Κάτω από το μοντέλο θα βρεις έξι αριθμημένες επεξηγήσεις.`;
}

type Status = 'loading' | 'ready' | 'failed';

export default function JunctionBoxViewer() {
  const {colorMode} = useColorMode();
  const stillLight = useBaseUrl(FILES_BASE + STILLS.light);
  const stillDark = useBaseUrl(FILES_BASE + STILLS.dark);
  const stlBase = useBaseUrl(FILES_BASE);

  const [view, setView] = useState<ViewId>('all');
  const [status, setStatus] = useState<Status>('loading');
  const hostRef = useRef<HTMLDivElement>(null);
  const pinRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const sceneRef = useRef<ViewerScene | null>(null);
  const viewRef = useRef<ViewId>(view);
  const shownRef = useRef<ViewId | null>(null);
  const modeRef = useRef(colorMode);

  // Swaps the still for the canvas once the first frame of a view is drawn.
  function display(id: ViewId) {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.showView(id).then(
      (drawn) => {
        if (!drawn) return;
        shownRef.current = id;
        // Labelled once drawn, so the canvas never names a view it isn't showing.
        scene.canvas.setAttribute('aria-label', canvasLabel(id));
        setStatus((s) => (s === 'loading' ? 'ready' : s));
      },
      () => {
        const shown = shownRef.current;
        if (shown === null) {
          // Nothing can be shown any more (the control is disabled), so free the WebGL context now.
          if (sceneRef.current === scene) {
            scene.dispose();
            sceneRef.current = null;
          }
          setStatus('failed');
        } else if (viewRef.current === id) {
          // A later view failed to load: keep the one on screen and point the control back at it.
          viewRef.current = shown;
          setView(shown);
        }
      },
    );
  }

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let cancelled = false;
    createViewerScene({
      host,
      pins: () => pinRefs.current,
      stlBase,
      colors: colorsFor(modeRef.current),
    }).then(
      (scene) => {
        if (cancelled) {
          scene.dispose();
          return;
        }
        scene.canvas.setAttribute('role', 'img');
        // The colour mode can settle while the scene loads (hydration starts in the default mode).
        scene.setColors(colorsFor(modeRef.current));
        sceneRef.current = scene;
        display(viewRef.current);
      },
      () => {
        if (!cancelled) setStatus('failed');
      },
    );
    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
    // Built once per base URL; view and colour changes reach the scene through display() and setColors().
  }, [stlBase]);

  useEffect(() => {
    modeRef.current = colorMode;
    sceneRef.current?.setColors(colorsFor(colorMode));
  }, [colorMode]);

  function choose(id: ViewId) {
    viewRef.current = id;
    setView(id);
    display(id);
  }

  return (
    <WidgetFrame>
      <SegmentedControl
        legend="Προβολή"
        options={VIEW_OPTIONS}
        value={view}
        onChange={choose}
        disabled={status === 'failed'}
      />
      <div className={styles.box}>
        {status !== 'ready' && (
          <ThemedImage
            className={styles.still}
            alt={STILL_ALT}
            sources={{light: stillLight, dark: stillDark}}
          />
        )}
        <div
          className={clsx(
            styles.stage,
            status === 'ready' && styles.stageReady,
          )}
        >
          <div ref={hostRef} className={styles.host} />
          {LABELS.map((label, i) => (
            <span
              key={label.n}
              ref={(el) => {
                pinRefs.current[i] = el;
              }}
              className={styles.pin}
              aria-hidden="true"
            >
              {label.n}
            </span>
          ))}
        </div>
      </div>
      {status === 'failed' ? (
        <p className={styles.hint}>{FAILED}</p>
      ) : (
        <p
          className={clsx(
            styles.hint,
            status !== 'ready' && styles.hintPending,
          )}
        >
          <span className={styles.hintCoarse}>{HINT_COARSE}</span>
          <span className={styles.hintFine}>{HINT_FINE}</span>
        </p>
      )}
      <ol className={styles.labels}>
        {LABELS.map((label) => (
          <li key={label.n}>{label.text}</li>
        ))}
      </ol>
    </WidgetFrame>
  );
}

function DownloadLink({part}: {part: PrintPart}) {
  const href = useBaseUrl(FILES_BASE + part.file);
  return (
    <a href={href} download>
      {part.label} (STL)
    </a>
  );
}

export function JunctionBoxDownloads() {
  return (
    <ul className={styles.downloads}>
      {PRINT_PARTS.map((part) => (
        <li key={part.id}>
          <DownloadLink part={part} />
        </li>
      ))}
    </ul>
  );
}
