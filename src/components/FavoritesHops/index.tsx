import clsx from 'clsx';
import {
  LinkLine,
  NodeToken,
  PlayControls,
  StepCaption,
  StepDots,
  Takeaway,
  WidgetFrame,
  type NodeTokenState,
} from '@site/src/components/teaching';
import {useReducedMotion} from '@site/src/lib/useReducedMotion';
import {useStepPlayer} from '@site/src/lib/useStepPlayer';

import {
  CHAIN,
  CHAIN_ROLE,
  CHAIN_STEP_COUNT,
  chainCaption,
  keptHop,
  simulateLane,
} from './favorites';
import type {Lane} from './favorites';
import styles from './styles.module.css';

const STEP_MS = 1600;

const NOTE =
  'Ένας ROUTER, ROUTER_LATE ή CLIENT_BASE δεν μειώνει το hop limit όταν ακούει το πακέτο από ROUTER, ROUTER_LATE ή CLIENT_BASE που έχει στα Favorites του. Το πρώτο hop μετράει πάντα. Σύμφωνα με το firmware 2.8.2.';

const TAKEAWAY =
  'σε κάθε backbone router, βάλε στα Favorites τους γειτονικούς router της διαδρομής. Έτσι το backbone δεν μειώνει το hop limit των μηνυμάτων.';

const LANE_TITLES = [
  'Χωρίς Favorites',
  'Κάθε router έχει τον προηγούμενο στα Favorites',
] as const;

type Layout = {w: number; h: number; pos: (i: number) => [number, number]};

const WIDE: Layout = {w: 700, h: 120, pos: (i) => [40 + i * 120, 40]};
const NARROW: Layout = {w: 130, h: 515, pos: (i) => [34, 30 + i * 82]};

const LANES: Lane[] = [simulateLane(false), simulateLane(true)];

function nodeState(
  lane: Lane,
  i: number,
  step: number,
  final: boolean,
): NodeTokenState {
  if (i === 0) return 'origin';
  if (i > lane.links.length || i > step) return 'idle';
  if (final && lane.stoppedAt === CHAIN[i]) return 'silenced';
  return 'received';
}

function EndLabel({
  bad,
  x,
  y,
  lines,
}: {
  bad: boolean;
  x: number;
  y: number;
  lines: string[];
}) {
  return (
    <text
      x={x}
      y={y}
      className={clsx(styles.end, bad ? styles.endBad : styles.endGood)}
    >
      {lines.map((line, k) => (
        <tspan key={line} x={x} dy={k === 0 ? 0 : 14}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function LaneBoard({
  lane,
  step,
  layout,
  narrow,
  label,
}: {
  lane: Lane;
  step: number;
  layout: Layout;
  narrow: boolean;
  label: string;
}) {
  const final = step >= CHAIN_STEP_COUNT - 1;
  const endIndex = lane.stoppedAt
    ? CHAIN.indexOf(lane.stoppedAt)
    : CHAIN.length - 1;
  const endText = lane.reached ? 'έφτασε με 2' : 'έφτασε με 0, σταματά';

  return (
    <svg
      className={clsx(styles.board, narrow ? styles.narrow : styles.wide)}
      viewBox={`0 0 ${layout.w} ${layout.h}`}
      role="img"
      aria-label={label}
    >
      {CHAIN.slice(0, -1).map((id, i) => {
        const from = layout.pos(i);
        const to = layout.pos(i + 1);
        const sent = i < lane.links.length;
        const shown = sent && i < step;
        const kind = !shown ? 'weak' : i === step - 1 ? 'active' : 'strong';
        const mx = (from[0] + to[0]) / 2;
        const my = (from[1] + to[1]) / 2;
        const px = narrow ? mx + 24 : mx;
        const py = narrow ? my : my - 18;
        return (
          <g key={id}>
            <LinkLine from={from} to={to} kind={kind} />
            {shown && (
              <g
                className={clsx(
                  styles.pill,
                  keptHop(lane, i) ? styles.pillKept : styles.pillLowered,
                )}
                transform={`translate(${px} ${py})`}
              >
                <rect x={-14} y={-11} width={28} height={22} rx={11} />
                <text dominantBaseline="central">{lane.links[i]}</text>
              </g>
            )}
          </g>
        );
      })}
      {CHAIN.map((id, i) => {
        const [x, y] = layout.pos(i);
        const state = nodeState(lane, i, step, final);
        const showEnd = final && i === endIndex;
        return (
          <g key={id}>
            <NodeToken
              x={x}
              y={y}
              id={id}
              state={state}
              below={narrow ? undefined : CHAIN_ROLE[id]}
              title={showEnd ? `${id}: ${endText}` : undefined}
            />
            {narrow && (
              <text
                x={x + 32}
                y={y}
                className={styles.role}
                dominantBaseline="central"
              >
                {CHAIN_ROLE[id]}
              </text>
            )}
            {showEnd &&
              (narrow ? (
                <EndLabel
                  bad={!lane.reached}
                  x={x + 32}
                  y={y + 30}
                  lines={
                    lane.reached
                      ? ['έφτασε', 'με 2']
                      : ['έφτασε', 'με 0,', 'σταματά']
                  }
                />
              ) : (
                <EndLabel
                  bad={!lane.reached}
                  x={x}
                  y={y + 56}
                  lines={[endText]}
                />
              ))}
          </g>
        );
      })}
    </svg>
  );
}

export default function FavoritesHops() {
  const reducedMotion = useReducedMotion();
  const {step, done, playing, play, pause, next, reset} = useStepPlayer(
    CHAIN_STEP_COUNT,
    STEP_MS,
    reducedMotion,
  );

  return (
    <WidgetFrame title="Favorites ανάμεσα σε router" note={NOTE}>
      <div className={styles.lanes}>
        {LANES.map((lane, k) => (
          <div key={LANE_TITLES[k]} className={styles.lane}>
            <h4 className={styles.laneTitle}>{LANE_TITLES[k]}</h4>
            <LaneBoard
              lane={lane}
              step={step}
              layout={WIDE}
              narrow={false}
              label={`${LANE_TITLES[k]}: διαδρομή A προς B`}
            />
            <LaneBoard
              lane={lane}
              step={step}
              layout={NARROW}
              narrow
              label={`${LANE_TITLES[k]}: διαδρομή A προς B`}
            />
          </div>
        ))}
      </div>
      <PlayControls
        playing={playing}
        done={done}
        onPlay={play}
        onPause={pause}
        onNext={next}
        onReset={reset}
      >
        <StepDots step={step} count={CHAIN_STEP_COUNT} />
      </PlayControls>
      <StepCaption number={step + 1}>{chainCaption(step)}</StepCaption>
      {done && <Takeaway>{TAKEAWAY}</Takeaway>}
    </WidgetFrame>
  );
}
