import {COMMUNITY_SETTING, airtimeMs} from '../AirtimeExplorer/airtime';
import {formatNumber, formatOneDecimal} from '../teaching/format';

export const PACKET_S = airtimeMs(COMMUNITY_SETTING) / 1000;
/** Every packet is heard about three times: the original plus relays. */
export const COPIES = 3;

export type PositionOption =
  | 'off'
  | 'fixed'
  | 'moving60'
  | 'moving15'
  | 'moving5';
export type TelemetryOption = 'off' | '60' | '30';
export const NODE_COUNTS = [10, 30, 60] as const;
export const MESSAGE_RATES = [0, 10, 40] as const;

export interface BudgetInput {
  position: PositionOption;
  telemetry: TelemetryOption;
  nodes: number;
  messagesPerHour: number;
}

export const DEFAULT_BUDGET_INPUT: BudgetInput = {
  position: 'off',
  telemetry: 'off',
  nodes: 30,
  messagesPerHour: 10,
};

export type PacketType = 'position' | 'telemetry' | 'nodeinfo' | 'messages';
const TYPE_ORDER: PacketType[] = [
  'position',
  'telemetry',
  'nodeinfo',
  'messages',
];

export interface Budget {
  /** Share of the channel actually used, after the 25% polite limit. */
  channelPercent: number;
  /** What the nodes would use without the limit. */
  demandPercent: number;
  capped: boolean;
  shares: Record<PacketType, number>;
  perNodePercent: number;
  ownSecondsPerHour: number;
}

const NODEINFO_INTERVAL_MIN = 180;
const FIXED_POSITION_PER_HOUR = 60 / 366;
const POLITE_LIMIT_PERCENT = 25;
const SYMBOL_MS = 2 ** COMMUNITY_SETTING.sf / COMMUNITY_SETTING.bwKhz;

/** Firmware stretches broadcast intervals above 40 heard nodes. */
export function congestionCoefficient(nodes: number): number {
  return nodes > 40 ? 1 + ((nodes - 40) * SYMBOL_MS) / 100 : 1;
}

/**
 * Packets per hour that ONE node sends, by type (messages excluded).
 * Only the 1 h periodic position and telemetry are stretched by congestion;
 * NodeInfo, fixed positions and Smart Broadcast (15 and 5 min) are not.
 */
function perNodeRates(
  input: BudgetInput,
): Record<'position' | 'telemetry' | 'nodeinfo', number> {
  const coef = congestionCoefficient(input.nodes);
  const positionPerHour: Record<PositionOption, number> = {
    off: 0,
    fixed: FIXED_POSITION_PER_HOUR,
    moving60: 60 / (60 * coef),
    moving15: 60 / 15,
    moving5: 60 / 5,
  };
  const telemetry =
    input.telemetry === 'off' ? 0 : 60 / (Number(input.telemetry) * coef);
  return {
    position: positionPerHour[input.position],
    telemetry,
    nodeinfo: 60 / NODEINFO_INTERVAL_MIN,
  };
}

export function airtimeBudget(input: BudgetInput): Budget {
  const rates = perNodeRates(input);
  const toShare = (packetsPerHour: number) =>
    (packetsPerHour * COPIES * PACKET_S) / 36;
  const shares: Record<PacketType, number> = {
    position: toShare(input.nodes * rates.position),
    telemetry: toShare(input.nodes * rates.telemetry),
    nodeinfo: toShare(input.nodes * rates.nodeinfo),
    messages: toShare(input.messagesPerHour),
  };
  const demandPercent = TYPE_ORDER.reduce((sum, type) => sum + shares[type], 0);
  // Above 25% the firmware skips position and telemetry broadcasts.
  const fixedShare = shares.nodeinfo + shares.messages;
  const optional = shares.position + shares.telemetry;
  const capped =
    demandPercent > POLITE_LIMIT_PERCENT && fixedShare < POLITE_LIMIT_PERCENT;
  if (capped) {
    const f = (POLITE_LIMIT_PERCENT - fixedShare) / optional;
    shares.position *= f;
    shares.telemetry *= f;
  }
  const ownPackets = rates.position + rates.telemetry + rates.nodeinfo;
  return {
    channelPercent: capped ? POLITE_LIMIT_PERCENT : demandPercent,
    demandPercent,
    capped,
    shares,
    perNodePercent: toShare(ownPackets),
    ownSecondsPerHour: ownPackets * PACKET_S,
  };
}

export interface Block {
  t: number;
  type: PacketType;
  overlaps: boolean;
}

/** One minute on the channel: a fixed-seed Park-Miller layout of the hourly rate. */
export function minuteBlocks(input: BudgetInput): Block[] {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const {shares, channelPercent} = airtimeBudget(input);
  const exact = TYPE_ORDER.map((type) => (shares[type] * 36) / PACKET_S / 60);
  const total = Math.round((channelPercent * 36) / PACKET_S / 60);
  // Largest remainder; ties go to the earlier type in TYPE_ORDER.
  const counts = exact.map(Math.floor);
  const order = exact
    .map((x, i) => ({i, rem: x - Math.floor(x)}))
    .sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (let k = 0; counts.reduce((a, c) => a + c, 0) < total; k++)
    counts[order[k % order.length].i]++;
  const blocks: {t: number; type: PacketType}[] = [];
  TYPE_ORDER.forEach((type, ti) => {
    for (let i = 0; i < counts[ti]; i++) blocks.push({t: rnd() * 60, type});
  });
  blocks.sort((a, b) => a.t - b.t);
  return blocks.map((b) => ({
    ...b,
    overlaps: blocks.some((o) => o !== b && Math.abs(o.t - b.t) < PACKET_S),
  }));
}

const twoDecimals = new Intl.NumberFormat('el-GR', {
  maximumFractionDigits: 2,
  useGrouping: false,
});

export function budgetCaption(_input: BudgetInput, budget: Budget): string {
  const perNode = twoDecimals.format(budget.perNodePercent);
  if (budget.channelPercent < 15) {
    return `Το κανάλι είναι ελεύθερο το μεγαλύτερο μέρος του χρόνου. Κάθε κόμβος σαν τον δικό σου προσθέτει περίπου ${perNode}%.`;
  }
  if (budget.capped) {
    return `Χωρίς το όριο, το κανάλι θα ήταν κατειλημμένο ${formatNumber(budget.demandPercent)}% του χρόνου. Όταν η χρήση του καναλιού ξεπερνά το 25%, το firmware παραλείπει εκπομπές θέσης και telemetry, οπότε το κανάλι μένει κοντά στο 25% και οι ενημερώσεις θέσης φτάνουν πιο αραιά.`;
  }
  return `Το κανάλι είναι κατειλημμένο ${formatNumber(budget.channelPercent)}% του χρόνου. Οι συγκρούσεις γίνονται συχνότερες, και κάθε κόμβος σαν τον δικό σου προσθέτει περίπου ${perNode}%.`;
}

export function budgetTiles(
  _input: BudgetInput,
  budget: Budget,
): {label: string; value: string; tone?: 'orange'; hint?: string}[] {
  return [
    {
      label: 'Χρήση καναλιού',
      value: `${formatNumber(budget.channelPercent)}%`,
      ...(budget.channelPercent >= 15 ? {tone: 'orange' as const} : {}),
      ...(budget.capped
        ? {hint: `χωρίς το όριο θα ήταν ${formatNumber(budget.demandPercent)}%`}
        : {}),
    },
    {
      label: 'Κάθε κόμβος σαν τον δικό σου προσθέτει',
      value: `${twoDecimals.format(budget.perNodePercent)}%`,
    },
    {
      label: 'Ο κόμβος σου εκπέμπει ανά ώρα',
      value: `${formatOneDecimal(budget.ownSecondsPerHour)} s`,
      hint: 'χωρίς τις αναμεταδόσεις',
    },
  ];
}
