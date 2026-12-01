import {useMemo, useState} from 'react';
import clsx from 'clsx';
import {
  LinkLine,
  MetricTile,
  NodeToken,
  PlayControls,
  SegmentedControl,
  StateLegend,
  StepCaption,
  StepDots,
  Takeaway,
  WidgetFrame,
  formatOneDecimal,
  type NodeTokenState,
} from '@site/src/components/teaching';
import {
  airtimeMs,
  COMMUNITY_SETTING,
} from '@site/src/components/AirtimeExplorer/airtime';
import {useReducedMotion} from '@site/src/lib/useReducedMotion';
import {useStepPlayer} from '@site/src/lib/useStepPlayer';

import {
  ROLES,
  ROLE_LINKS,
  relayOutcome,
  roleSteps,
  roleTakeaway,
} from './roles';
import type {
  RelayOutcome,
  RelayWindow,
  Role,
  RoleNodeId,
  RoleStep,
} from './roles';
import styles from './styles.module.css';

const STEP_MS = 1600;

const NOTE =
  'Ο S στέλνει τη θέση του. Εσύ είσαι σε ταράτσα κοντά στον S, ο N πιο μακριά. Ο T ακούει μόνο τον N και ο M μόνο εσένα. Σύμφωνα με το firmware 2.8.2.';

const LEGEND: NodeTokenState[] = [
  'idle',
  'waiting',
  'transmitting',
  'received',
  'silenced',
  'ignored',
];

const NODES: RoleNodeId[] = ['S', 'Y', 'N', 'T', 'M'];

type Layout = {w: number; h: number; pos: Record<RoleNodeId, [number, number]>};

const WIDE: Layout = {
  w: 690,
  h: 270,
  pos: {
    S: [70, 120],
    Y: [250, 70],
    N: [420, 130],
    T: [620, 130],
    M: [150, 215],
  },
};
const NARROW: Layout = {
  w: 300,
  h: 440,
  pos: {S: [70, 60], Y: [220, 140], N: [80, 240], T: [80, 390], M: [220, 300]},
};

const roleOptions = ROLES.map((value) => ({value, label: value}));
const favoriteOptions = [
  {value: 'yes', label: 'Ναι'},
  {value: 'no', label: 'Όχι'},
] as const;

const BANDS: {id: RelayWindow; label: string; flex: number}[] = [
  {id: 'router', label: 'ROUTER', flex: 2},
  {id: 'client', label: 'CLIENT', flex: 3},
  {id: 'late', label: 'late', flex: 2},
];

function nodeState(
  id: RoleNodeId,
  step: number,
  current: RoleStep,
  full: RelayOutcome,
): NodeTokenState {
  const {outcomeSoFar: sofar, transmitter} = current;
  if (transmitter === id) return 'transmitting';
  if (id === 'S') return 'origin';
  if (sofar.cancelled.includes(id)) return 'silenced';
  if (sofar.order.includes(id)) return 'received';
  if (id === 'T' || id === 'M') return sofar.received[id] ? 'received' : 'idle';
  if (step >= 1 && full.neverRelays.includes(id)) return 'ignored';
  if (step >= 1 && full.order.includes(id)) return 'waiting';
  return 'idle';
}

function Board({
  layout,
  className,
  role,
  step,
  last,
  current,
  full,
}: {
  layout: Layout;
  className: string;
  role: Role;
  step: number;
  last: boolean;
  current: RoleStep;
  full: RelayOutcome;
}) {
  const {pos} = layout;
  const {order, received} = current.outcomeSoFar;
  return (
    <svg
      className={clsx(styles.board, className)}
      viewBox={`0 0 ${layout.w} ${layout.h}`}
      role="img"
      aria-label="Χάρτης: ο S στέλνει. Εσύ και ο N μπορείτε να το επαναλάβετε. Ο T ακούει μόνο τον N και ο M μόνο εσένα."
    >
      {ROLE_LINKS.map(([a, b]) => {
        const active = current.transmitter === a || current.transmitter === b;
        const weak = a === 'S' && b === 'N';
        return (
          <LinkLine
            key={`${a}${b}`}
            from={pos[a]}
            to={pos[b]}
            kind={active ? 'active' : weak ? 'weak' : 'strong'}
          />
        );
      })}
      {NODES.map((id) => {
        const [x, y] = pos[id];
        const state = nodeState(id, step, current, full);
        const isEnd = id === 'T' || id === 'M';
        const got = isEnd && received[id];
        const missed = isEnd && last && !received[id];
        const n = order.indexOf(id) + 1;
        return (
          <g key={id}>
            <NodeToken
              x={x}
              y={y}
              id={id}
              state={state}
              ring={id === 'Y'}
              above={id === 'Y' ? `Εσύ: ${role}` : undefined}
              aboveTone="blue"
              below={got ? 'το έλαβε' : missed ? 'δεν το έλαβε' : undefined}
              belowTone={got ? 'green' : 'muted'}
              title={id === 'Y' ? `Εσύ: ${role}` : undefined}
            />
            {n > 0 && (
              <g
                className={styles.order}
                transform={`translate(${x - 17} ${y - 17})`}
              >
                <circle r="9" />
                <text dominantBaseline="central">{n}</text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function TimingStrip({
  step,
  current,
  full,
}: {
  step: number;
  current: RoleStep;
  full: RelayOutcome;
}) {
  const sofar = current.outcomeSoFar;
  const rows: {id: 'Y' | 'N'; label: string}[] = [
    {id: 'Y', label: 'Εσύ'},
    {id: 'N', label: 'N'},
  ];
  return (
    <div
      className={styles.strip}
      role="group"
      aria-label="Χρονισμός αναμετάδοσης"
    >
      <div className={styles.stripRow}>
        <span />
        <div className={styles.bands}>
          {BANDS.map((b) => (
            <span
              key={b.id}
              className={clsx(styles.band, styles.bandHead)}
              style={{flex: b.flex}}
            >
              {b.label}
            </span>
          ))}
        </div>
      </div>
      {rows.map(({id, label}) => {
        const idx = sofar.order.indexOf(id);
        const win = full.window[id];
        const cancelled = sofar.cancelled.includes(id);
        const mutes = step >= 1 && full.neverRelays.includes(id);
        return (
          <div key={id} className={styles.stripRow}>
            <span className={styles.stripLabel}>{label}</span>
            <div className={styles.bands}>
              {BANDS.map((b) => {
                let pill: {text: string; cls?: string; short?: string} | null =
                  null;
                if (idx > 0 && win === b.id)
                  pill = {text: `${idx + 1}. εκπέμπει`, short: `${idx + 1}.`};
                else if (cancelled && win === b.id)
                  pill = {text: 'ακυρώθηκε', cls: styles.pillCancelled};
                else if (mutes && b.id === 'client')
                  pill = {text: 'δεν αναμεταδίδει', cls: styles.pillMuted};
                return (
                  <span
                    key={b.id}
                    className={styles.band}
                    style={{flex: b.flex}}
                  >
                    {pill && (
                      <span
                        className={clsx(styles.pill, pill.cls)}
                        title={pill.text}
                      >
                        {pill.short ? (
                          <>
                            {pill.short}
                            <span className={styles.pillRest}> εκπέμπει</span>
                          </>
                        ) : (
                          pill.text
                        )}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function RoleRelay() {
  const [role, setRole] = useState<Role>('CLIENT');
  const [favorite, setFavorite] = useState(true);
  const reducedMotion = useReducedMotion();
  const steps = useMemo(() => roleSteps(role, favorite), [role, favorite]);
  const full = useMemo(() => relayOutcome(role, favorite), [role, favorite]);
  const {step, done, playing, play, pause, next, reset} = useStepPlayer(
    steps.length,
    STEP_MS,
    reducedMotion,
  );
  const index = Math.min(step, steps.length - 1);
  const current = steps[index];
  const sofar = current.outcomeSoFar;
  const transmissions = sofar.order.length;
  const reached = 2 + Number(sofar.received.T) + Number(sofar.received.M);
  const seconds = (transmissions * airtimeMs(COMMUNITY_SETTING)) / 1000;
  const last = index === steps.length - 1;

  return (
    <WidgetFrame title="Τι αλλάζει ο ρόλος του κόμβου σου" note={NOTE}>
      <div className={styles.controls}>
        <SegmentedControl
          legend="Ο ρόλος σου"
          options={roleOptions}
          value={role}
          onChange={(value) => {
            setRole(value);
            reset();
          }}
        />
        <fieldset className={styles.toggle} disabled={role !== 'CLIENT_BASE'}>
          <SegmentedControl
            legend="Ο S είναι δικός σου κόμβος (στα Favorites)"
            options={favoriteOptions}
            value={favorite ? 'yes' : 'no'}
            onChange={(value) => {
              setFavorite(value === 'yes');
              reset();
            }}
          />
        </fieldset>
      </div>
      <Board
        layout={WIDE}
        className={styles.wide}
        role={role}
        step={index}
        last={last}
        current={current}
        full={full}
      />
      <Board
        layout={NARROW}
        className={styles.narrow}
        role={role}
        step={index}
        last={last}
        current={current}
        full={full}
      />
      <TimingStrip step={index} current={current} full={full} />
      <StateLegend states={LEGEND} />
      <PlayControls
        playing={playing}
        done={done}
        onPlay={play}
        onPause={pause}
        onNext={next}
        onReset={reset}
      >
        <StepDots step={step} count={steps.length} />
      </PlayControls>
      <StepCaption number={index + 1}>{current.caption}</StepCaption>
      <div className={styles.metrics}>
        <MetricTile label="Εκπομπές" value={transmissions} />
        <MetricTile label="Το έλαβαν" value={`${reached} / 4`} />
        <MetricTile
          label="Airtime"
          value={formatOneDecimal(seconds)}
          unit="s"
          bar={{fraction: transmissions / 4}}
        />
      </div>
      {done && <Takeaway>{roleTakeaway()}</Takeaway>}
    </WidgetFrame>
  );
}
