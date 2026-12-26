export type Role =
  | 'CLIENT'
  | 'CLIENT_MUTE'
  | 'CLIENT_BASE'
  | 'ROUTER'
  | 'ROUTER_LATE';
export const ROLES: readonly Role[] = [
  'CLIENT',
  'CLIENT_MUTE',
  'CLIENT_BASE',
  'ROUTER',
  'ROUTER_LATE',
];

/** `Y` is "Εσύ". */
export type RoleNodeId = 'S' | 'Y' | 'N' | 'T' | 'M';

export const ROLE_LINKS: readonly [RoleNodeId, RoleNodeId][] = [
  ['S', 'Y'],
  ['S', 'N'],
  ['Y', 'N'],
  ['N', 'T'],
  ['Y', 'M'],
];

export type RelayWindow = 'router' | 'client' | 'late';

export interface RelayOutcome {
  /** Transmitters in order, starting with 'S'. */
  order: RoleNodeId[];
  cancelled: RoleNodeId[];
  neverRelays: RoleNodeId[];
  window: Partial<Record<'Y' | 'N', RelayWindow>>;
  received: Record<'T' | 'M', boolean>;
}

export interface RoleStep {
  transmitter: RoleNodeId | null;
  outcomeSoFar: RelayOutcome;
  caption: string;
}

// Firmware 2.8.4: shouldRebroadcastEarlyLikeRouter (ROUTER, and CLIENT_BASE for a
// packet heard straight from a favorite that is not infrastructure), roleAllowsCancelingDupe /
// perhapsCancelDupe, isRebroadcaster. S sends position (one duplicate cancels;
// RepeatScalingModule only raises that for text). S is the only favorite.
// N is a CLIENT farther from S, so it always relays in the client window.
export function relayOutcome(role: Role, sIsFavorite: boolean): RelayOutcome {
  const favoriteBase = role === 'CLIENT_BASE' && sIsFavorite;
  let order: RoleNodeId[];
  let cancelled: RoleNodeId[] = [];
  let neverRelays: RoleNodeId[] = [];
  let windowY: RelayWindow | undefined;

  if (role === 'ROUTER' || favoriteBase) {
    order = ['S', 'Y'];
    cancelled = ['N'];
    windowY = 'router';
  } else if (role === 'ROUTER_LATE') {
    order = ['S', 'N', 'Y'];
    windowY = 'late';
  } else if (role === 'CLIENT_MUTE') {
    order = ['S', 'N'];
    neverRelays = ['Y'];
  } else {
    order = ['S', 'N'];
    cancelled = ['Y'];
    windowY = 'client';
  }

  const window: RelayOutcome['window'] = {N: 'client'};
  if (windowY) window.Y = windowY;
  return {
    order,
    cancelled,
    neverRelays,
    window,
    received: {T: order.includes('N'), M: order.includes('Y')},
  };
}

function finalCaption(role: Role, sIsFavorite: boolean): string {
  switch (role) {
    case 'CLIENT':
      return 'Ως CLIENT ακούς τον N να το επαναλαμβάνει πριν έρθει η σειρά σου, οπότε ακυρώνεις τη δική σου αναμετάδοση. Ο T το λαμβάνει μέσω του N, ενώ ο M, που ακούει μόνο εσένα, δεν το λαμβάνει.';
    case 'CLIENT_MUTE':
      return 'Ως CLIENT_MUTE δεν επαναλαμβάνεις πακέτα άλλων κόμβων. Ο T το λαμβάνει μέσω του N, ενώ ο M δεν το λαμβάνει. Αν ο N δεν ήταν εκεί, κανείς δεν θα το είχε αναμεταδώσει.';
    case 'CLIENT_BASE':
      return sIsFavorite
        ? 'Ο S είναι ο φορητός κόμβος σου και βρίσκεται στα Favorites σου. Επειδή έχεις ρόλο CLIENT_BASE και τον ακούς απευθείας, αναμεταδίδεις αμέσως, όπως ένας ROUTER, και ο S ακούει γρήγορα την αναμετάδοση του πακέτου του. Ο N σε ακούει και σωπαίνει, οπότε ο M το λαμβάνει, ενώ ο T όχι.'
        : 'Ο S δεν είναι στα Favorites σου, οπότε ως CLIENT_BASE συμπεριφέρεσαι όπως ένας CLIENT: ακούς τον N να το επαναλαμβάνει και ακυρώνεις τη δική σου αναμετάδοση. Ο T το λαμβάνει, ο M όχι.';
    case 'ROUTER':
      return 'Ως ROUTER αναμεταδίδεις πρώτος. Σε καλή θέση για backbone, αυτό βοηθά. Εδώ ο N σε ακούει και σωπαίνει, οπότε ο T, που ακούει μόνο τον N, δεν το λαμβάνει.';
    case 'ROUTER_LATE':
      return 'Ως ROUTER_LATE δεν ακυρώνεις ποτέ και επαναλαμβάνεις στο late rebroadcast window, δηλαδή μετά τον N. Το λαμβάνουν και ο T και ο M, με μία εκπομπή παραπάνω.';
  }
}

const WINDOW_NAME: Record<RelayWindow, string> = {
  router: 'early rebroadcast window των ROUTER',
  client: 'rebroadcast window των CLIENT',
  late: 'late rebroadcast window',
};

export function roleSteps(role: Role, sIsFavorite: boolean): RoleStep[] {
  const full = relayOutcome(role, sIsFavorite);
  const outcomeAt = (
    txCount: number,
    cancelledSoFar: RoleNodeId[],
  ): RelayOutcome => {
    const order = full.order.slice(0, txCount);
    return {
      ...full,
      order,
      cancelled: cancelledSoFar,
      received: {T: order.includes('N'), M: order.includes('Y')},
    };
  };

  const steps: RoleStep[] = [
    {
      transmitter: 'S',
      outcomeSoFar: outcomeAt(1, []),
      caption:
        'Ο S εκπέμπει ένα πακέτο θέσης (broadcast). Εσύ είσαι κοντά του και λαμβάνεις δυνατό σήμα, ενώ ο N είναι πιο μακριά.',
    },
  ];

  for (let i = 1; i < full.order.length; i++) {
    const who = full.order[i];
    const win = full.window[who as 'Y' | 'N'];
    const label = who === 'Y' ? 'Εσύ' : who;
    steps.push({
      transmitter: who,
      outcomeSoFar: outcomeAt(i + 1, []),
      caption: `${who === 'Y' ? 'Εσύ επαναλαμβάνεις' : `Ο ${label} επαναλαμβάνει`} το πακέτο στο ${WINDOW_NAME[win!]}.`,
    });
  }

  if (full.cancelled.length > 0) {
    const who = full.cancelled[0];
    steps.push({
      transmitter: null,
      outcomeSoFar: outcomeAt(full.order.length, full.cancelled),
      caption:
        who === 'Y'
          ? 'Εσύ ακούς το διπλότυπο από τον N και ακυρώνεις την αναμετάδοσή σου.'
          : 'Ο N ακούει το διπλότυπο από εσένα και ακυρώνει την αναμετάδοσή του.',
    });
  }

  steps.push({
    transmitter: null,
    outcomeSoFar: full,
    caption: finalCaption(role, sIsFavorite),
  });
  return steps;
}
