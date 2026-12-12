import {useState} from 'react';
import clsx from 'clsx';
import {
  MetricTile,
  SegmentedControl,
  StepCaption,
  Takeaway,
  WidgetFrame,
  formatNumber,
} from '@site/src/components/teaching';

import {
  DEFAULT_BUDGET_INPUT,
  MESSAGE_RATES,
  NODE_COUNTS,
  PACKET_S,
  airtimeBudget,
  budgetCaption,
  budgetTiles,
  minuteBlocks,
} from './budget';
import type {
  BudgetInput,
  PacketType,
  PositionOption,
  TelemetryOption,
} from './budget';
import styles from './styles.module.css';

const NOTE =
  'Υπολογισμός, όχι προσομοίωση. Όλοι οι κόμβοι γύρω σου έχουν τις ίδιες ρυθμίσεις και κάθε πακέτο ακούγεται τρεις φορές: στην αρχική εκπομπή και σε δύο αναμεταδόσεις. Στο firmware 2.8 η κοινοποίηση θέσης είναι απενεργοποιημένη από προεπιλογή στα κανάλια με το δημόσιο κλειδί και οι εκπομπές telemetry στο mesh είναι απενεργοποιημένες, ενώ με πάνω από 40 κόμβους οι περιοδικές εκπομπές θέσης και telemetry αραιώνουν αυτόματα. Όταν η χρήση του καναλιού ξεπερνά το 25%, οι κόμβοι παραλείπουν εκπομπές θέσης και telemetry και, όταν η χρήση ξεπερνά το 40%, παραλείπουν και τις εκπομπές NodeInfo. Σύμφωνα με το firmware 2.8.2.';

const TAKEAWAY =
  'ό,τι ενεργοποιείς το στέλνουν και οι γείτονές σου, και οι αναμεταδόσεις το πολλαπλασιάζουν. Ενεργοποίησε μόνο ό,τι χρειάζεσαι.';

const POSITION_OPTIONS: {value: PositionOption; label: string}[] = [
  {value: 'off', label: 'Ανενεργή'},
  {value: 'fixed', label: 'Σταθερός κόμβος'},
  {value: 'moving60', label: 'Σε κίνηση, 1 ώρα'},
  {value: 'moving15', label: 'Σε κίνηση, 15 λεπτά'},
  {value: 'moving5', label: 'Σε κίνηση, 5 λεπτά'},
];
const TELEMETRY_OPTIONS: {value: TelemetryOption; label: string}[] = [
  {value: 'off', label: 'Ανενεργό'},
  {value: '60', label: 'Κάθε 1 ώρα'},
  {value: '30', label: 'Κάθε 30 λεπτά'},
];
const NODE_OPTIONS = NODE_COUNTS.map((n) => ({value: n, label: String(n)}));
const MESSAGE_OPTIONS = MESSAGE_RATES.map((n) => ({
  value: n,
  label: String(n),
}));

const LEGEND: {type: PacketType; label: string; cls: string}[] = [
  {type: 'position', label: 'Θέση', cls: styles.position},
  {type: 'telemetry', label: 'Telemetry', cls: styles.telemetry},
  {type: 'nodeinfo', label: 'NodeInfo', cls: styles.nodeinfo},
  {type: 'messages', label: 'Μηνύματα', cls: styles.messages},
];

const ROWS = [0, 1, 2, 3, 4, 5];

export default function AirtimeBudget() {
  const [input, setInput] = useState<BudgetInput>(DEFAULT_BUDGET_INPUT);
  const set = (patch: Partial<BudgetInput>) =>
    setInput((prev) => ({...prev, ...patch}));

  const budget = airtimeBudget(input);
  const blocks = minuteBlocks(input);
  const tiles = budgetTiles(input, budget);
  const blockCls: Record<PacketType, string> = {
    position: styles.position,
    telemetry: styles.telemetry,
    nodeinfo: styles.nodeinfo,
    messages: styles.messages,
  };

  return (
    <WidgetFrame title="Ένα λεπτό στο κανάλι" note={NOTE}>
      <div className={styles.controls}>
        <SegmentedControl
          legend="Θέση"
          options={POSITION_OPTIONS}
          value={input.position}
          onChange={(position) => set({position})}
        />
        <SegmentedControl
          legend="Telemetry"
          options={TELEMETRY_OPTIONS}
          value={input.telemetry}
          onChange={(telemetry) => set({telemetry})}
        />
        <SegmentedControl
          legend="Κόμβοι που ακούς"
          options={NODE_OPTIONS}
          value={input.nodes}
          onChange={(nodes) => set({nodes})}
        />
        <SegmentedControl
          legend="Μηνύματα στο κανάλι ανά ώρα"
          options={MESSAGE_OPTIONS}
          value={input.messagesPerHour}
          onChange={(messagesPerHour) => set({messagesPerHour})}
        />
      </div>
      <div className={styles.root}>
        <div
          className={styles.strip}
          role="img"
          aria-label={`Εξήντα δευτερόλεπτα στο κανάλι: ${blocks.length} πακέτα, ${blocks.filter((b) => b.overlaps).length} σε επικάλυψη`}
        >
          {ROWS.map((row) => (
            <div key={row} className={styles.row}>
              <span className={styles.rowLabel}>{row * 10}s</span>
              <div className={styles.track}>
                {blocks
                  .filter((b) => Math.floor(b.t / 10) === row)
                  .map((b, i) => (
                    <span
                      key={i}
                      className={clsx(
                        styles.block,
                        b.overlaps ? styles.overlap : blockCls[b.type],
                      )}
                      style={{
                        left: `${Math.min((b.t - row * 10) / 10, 1 - PACKET_S / 10) * 100}%`,
                        width: `${(PACKET_S / 10) * 100}%`,
                      }}
                    />
                  ))}
              </div>
            </div>
          ))}
        </div>
        <ul className={styles.legend}>
          {LEGEND.map(({type, label, cls}) => (
            <li key={type}>
              <span className={clsx(styles.swatch, cls)} aria-hidden="true" />
              {label} {formatNumber(budget.shares[type])}%
            </li>
          ))}
          <li>
            <span
              className={clsx(styles.swatch, styles.overlap)}
              aria-hidden="true"
            />
            Επικάλυψη
          </li>
        </ul>
      </div>
      <div className={styles.metrics}>
        {tiles.map((tile, i) => (
          <MetricTile
            key={tile.label}
            label={tile.label}
            value={tile.value}
            bar={
              i === 0
                ? {
                    fraction: budget.channelPercent / 100,
                    tone: tile.tone === 'orange' ? 'orange' : 'blue',
                  }
                : undefined
            }
          >
            {tile.hint}
          </MetricTile>
        ))}
      </div>
      <StepCaption>{budgetCaption(input, budget)}</StepCaption>
      <Takeaway>{TAKEAWAY}</Takeaway>
    </WidgetFrame>
  );
}
