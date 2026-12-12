import {describe, expect, it} from 'vitest';

import {
  ROLES,
  relayOutcome,
  roleSteps,
  type Role,
  type RoleNodeId,
} from './roles';

const cases: [Role, boolean, RoleNodeId[], {T: boolean; M: boolean}][] = [
  ['CLIENT', false, ['S', 'N'], {T: true, M: false}],
  ['CLIENT_MUTE', false, ['S', 'N'], {T: true, M: false}],
  ['CLIENT_BASE', false, ['S', 'N'], {T: true, M: false}],
  ['CLIENT_BASE', true, ['S', 'Y'], {T: false, M: true}],
  ['ROUTER', false, ['S', 'Y'], {T: false, M: true}],
  ['ROUTER_LATE', false, ['S', 'N', 'Y'], {T: true, M: true}],
];

describe('role relay scenario', () => {
  it.each(cases)('%s (S favorite: %s)', (role, fav, order, received) => {
    const out = relayOutcome(role, fav);
    expect(out.order).toEqual(order);
    expect(out.received).toEqual(received);
  });

  it('CLIENT cancels, CLIENT_MUTE never relays', () => {
    expect(relayOutcome('CLIENT', false).cancelled).toEqual(['Y']);
    expect(relayOutcome('CLIENT_MUTE', false).neverRelays).toEqual(['Y']);
  });
  it('ROUTER relays early and N cancels', () => {
    const out = relayOutcome('ROUTER', false);
    expect(out.cancelled).toEqual(['N']);
    expect(out.window.Y).toBe('router');
  });
  it('ROUTER_LATE uses the late window and never cancels', () => {
    const out = relayOutcome('ROUTER_LATE', false);
    expect(out.window.Y).toBe('late');
    expect(out.cancelled).toEqual([]);
  });
  it('favorite CLIENT_BASE hears S directly, so it relays early like a ROUTER (2.8.3)', () => {
    const out = relayOutcome('CLIENT_BASE', true);
    expect(out.window.Y).toBe('router');
    expect(out.cancelled).toEqual(['N']);
  });
  it('the favorite toggle only matters for CLIENT_BASE', () => {
    for (const r of ROLES) {
      if (r === 'CLIENT_BASE') continue;
      expect(relayOutcome(r, true)).toEqual(relayOutcome(r, false));
    }
    expect(relayOutcome('CLIENT_BASE', true)).not.toEqual(
      relayOutcome('CLIENT_BASE', false),
    );
  });
  it('has roles in order', () =>
    expect(ROLES).toEqual([
      'CLIENT',
      'CLIENT_MUTE',
      'CLIENT_BASE',
      'ROUTER',
      'ROUTER_LATE',
    ]));

  describe('steps', () => {
    for (const r of ROLES) {
      for (const f of [false, true]) {
        it(`${r}/${f}: starts with S, ends with the final outcome`, () => {
          const steps = roleSteps(r, f);
          expect(steps[0].outcomeSoFar.order).toEqual(['S']);
          expect(steps[0].transmitter).toBe('S');
          expect(steps.at(-1)!.outcomeSoFar).toEqual(relayOutcome(r, f));
          expect(steps.at(-1)!.transmitter).toBeNull();
          for (const s of steps) {
            expect(s.outcomeSoFar.order[0]).toBe('S');
            expect(s.caption.length).toBeGreaterThan(0);
          }
          const tx = steps
            .filter((s) => s.transmitter !== null)
            .map((s) => s.transmitter);
          expect(tx).toEqual(relayOutcome(r, f).order);
        });
      }
    }
    it('ROUTER final caption is the neutral one', () =>
      expect(roleSteps('ROUTER', false).at(-1)!.caption).toContain(
        'Σε καλή θέση για backbone',
      ));
    it('CLIENT_MUTE says nobody would have forwarded it', () =>
      expect(roleSteps('CLIENT_MUTE', false).at(-1)!.caption).toContain(
        'κανείς',
      ));
    it('favorite CLIENT_BASE calls S ο φορητός κόμβος σου', () =>
      expect(roleSteps('CLIENT_BASE', true).at(-1)!.caption).toContain(
        'ο φορητός κόμβος σου',
      ));
  });
});
