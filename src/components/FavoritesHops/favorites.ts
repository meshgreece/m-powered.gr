export const CHAIN = ['A', 'R1', 'R2', 'R3', 'R4', 'B'] as const;
export type ChainId = (typeof CHAIN)[number];

export const CHAIN_ROLE: Record<ChainId, 'CLIENT' | 'ROUTER'> = {
  A: 'CLIENT',
  R1: 'ROUTER',
  R2: 'ROUTER',
  R3: 'ROUTER',
  R4: 'ROUTER',
  B: 'CLIENT',
};

export const HOP_START = 3;

export interface Lane {
  /** links[i] is the hop limit on the air from CHAIN[i] to CHAIN[i+1]; only links actually sent. */
  links: number[];
  stoppedAt: ChainId | null;
  reached: boolean;
}

// Router::shouldDecrementHopLimit: from the second relay on, a favorite router
// relaying to/from another router keeps the hop limit. The first hop (R1) always lowers it.
function keepsHopLimit(favorites: boolean, i: number): boolean {
  return (
    favorites &&
    i >= 2 &&
    CHAIN_ROLE[CHAIN[i]] === 'ROUTER' &&
    CHAIN_ROLE[CHAIN[i - 1]] === 'ROUTER'
  );
}

export function simulateLane(favorites: boolean): Lane {
  const links = [HOP_START];
  for (let i = 1; i < CHAIN.length; i++) {
    const received = links[i - 1];
    if (i === CHAIN.length - 1) return {links, stoppedAt: null, reached: true};
    if (received === 0) return {links, stoppedAt: CHAIN[i], reached: false};
    links.push(keepsHopLimit(favorites, i) ? received : received - 1);
  }
}

export function keptHop(lane: Lane, i: number): boolean {
  return i > 0 && lane.links[i] === lane.links[i - 1];
}

export const CHAIN_STEP_COUNT =
  Math.max(simulateLane(false).links.length, simulateLane(true).links.length) +
  1;

const STEP_CAPTIONS: readonly string[] = [
  'Ο A στέλνει στον B μέσω τεσσάρων router, μία φορά χωρίς και μία με Favorites. Το hop limit ξεκινά από 3.',
  'Ο A στέλνει στον R1 με hop limit 3, με ή χωρίς Favorites.',
  'Ο R1 το επαναλαμβάνει στον R2 με hop limit 2, με ή χωρίς Favorites. Το πρώτο hop μετράει πάντα και ο κανόνας των Favorites ισχύει μόνο από τον R2 και μετά.',
  'Ο R2 το επαναλαμβάνει στον R3. Χωρίς Favorites το hop limit πέφτει στο 1. Με Favorites μένει στο 2, γιατί ο R2 έχει τον R1 στα Favorites του και είναι και οι δύο router.',
  'Ο R3 το επαναλαμβάνει στον R4. Χωρίς Favorites το hop limit πέφτει στο 0. Με Favorites μένει στο 2, γιατί ο R3 έχει τον R2 στα Favorites του και είναι και οι δύο router.',
  'Χωρίς Favorites, ο R4 το λαμβάνει με hop limit 0 και δεν το επαναλαμβάνει. Με Favorites, ο B το λαμβάνει με hop limit 2.',
];

export function chainCaption(step: number): string {
  return STEP_CAPTIONS[Math.min(Math.max(step, 0), STEP_CAPTIONS.length - 1)];
}
