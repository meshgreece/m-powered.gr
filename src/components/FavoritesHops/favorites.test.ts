import {describe, expect, it} from 'vitest';

import {
  CHAIN_STEP_COUNT,
  chainCaption,
  keptHop,
  simulateLane,
} from './favorites';

describe('zero-hop favorites chain', () => {
  it('without favorites every relay lowers the hop limit and R4 stops', () => {
    expect(simulateLane(false)).toEqual({
      links: [3, 2, 1, 0],
      stoppedAt: 'R4',
      reached: false,
    });
  });
  it('with favorites only the first hop counts and B gets it with 2', () => {
    expect(simulateLane(true)).toEqual({
      links: [3, 2, 2, 2, 2],
      stoppedAt: null,
      reached: true,
    });
  });
  it('marks kept hops', () => {
    const lane = simulateLane(true);
    expect([0, 1, 2, 3, 4].map((i) => keptHop(lane, i))).toEqual([
      false,
      false,
      true,
      true,
      true,
    ]);
  });
  it('has one step per link plus the start', () =>
    expect(CHAIN_STEP_COUNT).toBe(6));
  it('step 2 caption states the Favorites condition', () =>
    expect(chainCaption(2)).toContain('Favorites'));
  it('final caption compares the lanes', () =>
    expect(chainCaption(CHAIN_STEP_COUNT - 1)).toMatch(/R4.*0.*B.*2/s));
});
