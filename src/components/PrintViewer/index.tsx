import {useEffect, useRef, useState} from 'react';
import clsx from 'clsx';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {useColorMode} from '@docusaurus/theme-common';
import ThemedImage from '@theme/ThemedImage';
import {SegmentedControl, WidgetFrame} from '@site/src/components/teaching';

import {allLabels} from './model';
import type {ModelPart, PrintModel} from './model';
import {createViewerScene} from './scene';
import type {ViewerScene} from './scene';
import styles from './styles.module.css';

const FAILED =
  'Η τρισδιάστατη προβολή δεν φορτώθηκε. Μπορείς να κατεβάσεις τα αρχεία STL από την ενότητα «Αρχεία εκτύπωσης».';
const HINT_COARSE = 'Με δύο δάχτυλα περιστρέφεις και μεγεθύνεις.';
const HINT_FINE = 'Σύρε για περιστροφή, Ctrl (ή ⌘) + ροδέλα για μεγέθυνση.';

function colorsFor(
  model: PrintModel,
  mode: 'light' | 'dark',
): Record<string, string> {
  return Object.fromEntries(model.parts.map((p) => [p.id, p.color[mode]]));
}

type Status = 'loading' | 'ready' | 'failed';

export default function PrintViewer({model}: {model: PrintModel}) {
  const {colorMode} = useColorMode();
  const stillLight = useBaseUrl(model.filesBase + model.stills.light);
  const stillDark = useBaseUrl(model.filesBase + model.stills.dark);
  const stlBase = useBaseUrl(model.filesBase);

  const [view, setView] = useState<string>(model.views[0].id);
  const [status, setStatus] = useState<Status>('loading');
  const hostRef = useRef<HTMLDivElement>(null);
  const pinRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const sceneRef = useRef<ViewerScene | null>(null);
  const viewRef = useRef<string>(view);
  const shownRef = useRef<string | null>(null);
  const modeRef = useRef(colorMode);

  // Swaps the still for the canvas once the first frame of a view is drawn.
  function display(id: string) {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.showView(id).then(
      (drawn) => {
        if (!drawn) return;
        shownRef.current = id;
        // Labelled once drawn, so the canvas never names a view it isn't showing.
        scene.canvas.setAttribute(
          'aria-label',
          model.canvasLabel(model.views.find((v) => v.id === id)!),
        );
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
      model,
      host,
      pins: () => pinRefs.current,
      stlBase,
      colors: colorsFor(model, modeRef.current),
    }).then(
      (scene) => {
        if (cancelled) {
          scene.dispose();
          return;
        }
        scene.canvas.setAttribute('role', 'img');
        // The colour mode can settle while the scene loads (hydration starts in the default mode).
        scene.setColors(colorsFor(model, modeRef.current));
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
    // Built once per model and base URL; view and colour changes reach the scene through display() and setColors().
  }, [model, stlBase]);

  useEffect(() => {
    modeRef.current = colorMode;
    sceneRef.current?.setColors(colorsFor(model, colorMode));
  }, [model, colorMode]);

  function choose(id: string) {
    viewRef.current = id;
    setView(id);
    display(id);
  }

  return (
    <WidgetFrame>
      <SegmentedControl
        legend="Προβολή"
        options={model.views.map((v) => ({value: v.id, label: v.label}))}
        value={view}
        onChange={choose}
        disabled={status === 'failed'}
      />
      <div className={styles.box}>
        {status !== 'ready' && (
          <ThemedImage
            className={styles.still}
            alt={model.stillAlt}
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
          {allLabels(model).map((label, i) => (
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
    </WidgetFrame>
  );
}

function DownloadLink({filesBase, part}: {filesBase: string; part: ModelPart}) {
  const href = useBaseUrl(filesBase + part.file);
  return (
    <a href={href} download>
      {part.label} (STL)
    </a>
  );
}

export function PrintDownloads({model}: {model: PrintModel}) {
  return (
    <ul className={styles.downloads}>
      {model.parts.map((part) => (
        <li key={part.id}>
          <DownloadLink filesBase={model.filesBase} part={part} />
        </li>
      ))}
    </ul>
  );
}
