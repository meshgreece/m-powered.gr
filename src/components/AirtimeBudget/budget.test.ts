import {describe, expect, it} from 'vitest';

import {
  COPIES,
  DEFAULT_BUDGET_INPUT,
  PACKET_S,
  airtimeBudget,
  budgetCaption,
  budgetTiles,
  congestionCoefficient,
  minuteBlocks,
} from './budget';

describe('airtime budget model', () => {
  it('NarrowSlow packet is about 0.509 s', () =>
    expect(PACKET_S).toBeCloseTo(0.5089, 3));
  it('interval stretching starts above 40 nodes', () => {
    expect(congestionCoefficient(30)).toBe(1);
    expect(congestionCoefficient(60)).toBeCloseTo(1.8192, 4); // 1 + 20 * 2^8 / (62.5 * 100)
  });
  it('2.8 defaults leave only NodeInfo and messages', () => {
    const b = airtimeBudget(DEFAULT_BUDGET_INPUT);
    expect(b.shares.position).toBe(0);
    expect(b.shares.telemetry).toBe(0);
    expect(b.channelPercent).toBeCloseTo(0.848, 2);
  });
  it('NodeInfo is not stretched by congestion', () => {
    const b = airtimeBudget({...DEFAULT_BUDGET_INPUT, nodes: 60});
    expect(b.shares.nodeinfo).toBeCloseTo(
      (60 * (60 / 180) * COPIES * PACKET_S) / 36,
      4,
    );
    expect(b.shares.nodeinfo).toBeCloseTo(0.848, 2);
  });
  it('moving15 position is not stretched by congestion', () => {
    const b = airtimeBudget({
      ...DEFAULT_BUDGET_INPUT,
      position: 'moving15',
      nodes: 60,
    });
    expect(b.shares.position).toBeCloseTo((60 * 4 * COPIES * PACKET_S) / 36, 4);
  });
  it('moving60 position is still stretched', () => {
    const b = airtimeBudget({
      ...DEFAULT_BUDGET_INPUT,
      position: 'moving60',
      nodes: 60,
    });
    expect(b.shares.position).toBeCloseTo(
      (60 * (60 / (60 * congestionCoefficient(60))) * COPIES * PACKET_S) / 36,
      4,
    );
  });
  it('the busiest setting hits the 25% polite limit and is capped', () => {
    const input = {
      position: 'moving5',
      telemetry: '30',
      nodes: 60,
      messagesPerHour: 40,
    } as const;
    const b = airtimeBudget(input);
    expect(b.demandPercent).toBeCloseTo(35.87, 1);
    expect(b.capped).toBe(true);
    expect(b.channelPercent).toBeCloseTo(25, 5);
    const uncapped = (60 * (60 / 180) * COPIES * PACKET_S) / 36;
    expect(b.shares.nodeinfo).toBeCloseTo(uncapped, 6);
    expect(b.shares.messages).toBeCloseTo((40 * COPIES * PACKET_S) / 36, 6);
  });
  it('moving15 with telemetry 30 is busy but not capped', () => {
    const input = {
      position: 'moving15',
      telemetry: '30',
      nodes: 60,
      messagesPerHour: 40,
    } as const;
    const b = airtimeBudget(input);
    expect(b.channelPercent).toBeCloseTo(15.52, 1);
    expect(b.capped).toBe(false);
    expect(b.demandPercent).toBeCloseTo(b.channelPercent, 8);
    expect(budgetTiles(input, b)[0].tone).toBe('orange');
  });
  it('fixed nodes send position about every 6 h 6 min, not stretched', () => {
    const b = airtimeBudget({
      ...DEFAULT_BUDGET_INPUT,
      position: 'fixed',
      nodes: 60,
    });
    expect(b.shares.position).toBeCloseTo(
      (60 * (60 / 366) * COPIES * PACKET_S) / 36,
      4,
    );
  });
  it('minute blocks are deterministic and match the capped hourly rate', () => {
    const input = {
      position: 'moving5',
      telemetry: '30',
      nodes: 60,
      messagesPerHour: 40,
    } as const;
    const blocks = minuteBlocks(input);
    expect(blocks).toEqual(minuteBlocks(input));
    const b = airtimeBudget(input);
    expect(blocks.length).toBe(
      Math.round((b.channelPercent * 36) / PACKET_S / 60),
    );
    const count = (t: string) => blocks.filter((x) => x.type === t).length;
    // largest remainder: counts stay within one block of each exact share
    (['position', 'telemetry', 'nodeinfo', 'messages'] as const).forEach((t) =>
      expect(
        Math.abs(count(t) - (b.shares[t] * 36) / PACKET_S / 60),
      ).toBeLessThan(1),
    );
  });
  it('defaults draw a single block', () => {
    expect(minuteBlocks(DEFAULT_BUDGET_INPUT).length).toBe(1);
  });
  it('flags overlapping blocks', () => {
    const blocks = minuteBlocks({
      position: 'moving5',
      telemetry: '30',
      nodes: 60,
      messagesPerHour: 40,
    });
    blocks.forEach((b) =>
      expect(b.overlaps).toBe(
        blocks.some((o) => o !== b && Math.abs(o.t - b.t) < PACKET_S),
      ),
    );
  });
  it('tiles use the Greek decimal comma', () => {
    const t = budgetTiles(
      DEFAULT_BUDGET_INPUT,
      airtimeBudget(DEFAULT_BUDGET_INPUT),
    );
    expect(t[0].value).toBe('0,8%');
    t.forEach((tile) => expect(tile.value).not.toMatch(/\d\.\d/));
  });
  it('busy tile is orange and the caption switches at 15%', () => {
    const busy = {
      position: 'moving15',
      telemetry: '30',
      nodes: 60,
      messagesPerHour: 40,
    } as const;
    const t = budgetTiles(busy, airtimeBudget(busy));
    expect(t[0].tone).toBe('orange');
    expect(t[0].value).toBe('15,5%');
    expect(budgetCaption(busy, airtimeBudget(busy))).toContain(
      'κατειλημμένο 15,5%',
    );
    expect(
      budgetCaption(DEFAULT_BUDGET_INPUT, airtimeBudget(DEFAULT_BUDGET_INPUT)),
    ).toContain('ελεύθερο');
  });
  it('capped tile and caption show the demand with decimal commas', () => {
    const busiest = {
      position: 'moving5',
      telemetry: '30',
      nodes: 60,
      messagesPerHour: 40,
    } as const;
    const b = airtimeBudget(busiest);
    const t = budgetTiles(busiest, b);
    expect(t[0].value).toBe('25%');
    expect(t[0].tone).toBe('orange');
    expect(t[0].hint).toBe('χωρίς το όριο θα ήταν 35,9%');
    t.forEach((tile) => {
      expect(tile.value).not.toMatch(/\d\.\d/);
      expect(tile.hint ?? '').not.toMatch(/\d\.\d/);
    });
    const cap = budgetCaption(busiest, b);
    expect(cap).toContain('35,9% του χρόνου');
    expect(cap).toContain('το κανάλι μένει κοντά στο 25%');
  });
});
