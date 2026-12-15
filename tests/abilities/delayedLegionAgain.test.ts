/**
 * Delayed Legion (house rule) with a second legion in the same turn: Seeker, Thing Saver Dragon
 * rides a new Thing Saver at the end of its battle and legions again with the Blaster Blade Seeker
 * in the soul. That legion is made by the card's own effect, not by Seek Mate; its mate leaves at
 * the next stand phase too (owner's report 2026-12-15).
 */
import { describe, expect, it } from 'vitest';
import type { GameState } from '../../src/engine';
import { andThen as then, answer, find, vanilla, type Run } from '../fixtures/bt01';
import { attack, defOf, legal } from '../fixtures/cardTest';
import { fillSoul, legionUp, OPP, unitAt } from '../fixtures/shapeChecks';
import { settle, stock } from '../fixtures/setHelpers';

const THING_SAVER = 'BT16-001';
const MATE = 'BT16-009'; // Blaster Blade Seeker

/** Seek Mate, attack, then the second skill: ride a new Thing Saver and legion again. */
function legionTwice(rule: boolean) {
  const { s, r: first } = legionUp(THING_SAVER, MATE, {
    extra: [THING_SAVER],
    before: (st) => {
      if (rule) (st as { customRules?: object }).customRules = { delayedLegion: true };
      // Seek Mate's cost under the rule: four normal units
      for (const id of st.players[0].drop)
        (st.cards[id] as { definitionId: string }).definitionId = vanilla(1)[0]!;
      stock(st, 'damage', OPP, 2);
      stock(st, 'hand', OPP, 2);
      fillSoul(st, 0, 3);
    },
  });
  const one = first.state.players[0].legion!;
  const r = settle(
    then(
      then(first, { type: 'END_PHASE', player: 0 }),
      attack(one.leader, unitAt(s, 1, 'vanguard')),
    ),
  );
  const two = r.state.players[0].legion!;
  expect(defOf(r.state, two.leader)).toBe(THING_SAVER);
  expect(defOf(r.state, two.mate)).toBe(MATE);
  expect(two.leader).not.toBe(one.leader);
  return { r, one, two };
}
/** Pass phases until player 0's next turn starts (or its first choice). */
function toMyNextTurn(r: Run): Run {
  const turn = r.state.turnNumber;
  for (let i = 0; i < 30 && r.state.turnNumber < turn + 2; i++) {
    const p = r.state.activePlayer;
    if (r.state.pendingChoice) r = settle(r);
    else if (legal(r.state, p, 'END_PHASE')) r = then(r, { type: 'END_PHASE', player: p });
  }
  expect(r.state.turnNumber).toBe(turn + 2);
  return r;
}
const mateZone = (s: GameState, id: string) =>
  s.players[0].soul.includes(id) ? 'soul' : s.players[0].drop.includes(id) ? 'drop' : 'elsewhere';

describe('Delayed Legion and a second legion (Seeker, Thing Saver Dragon)', () => {
  it.each(['soul', 'drop'] as const)(
    'asks once about the new mate, which goes to the %s',
    (zone) => {
      const { r, two } = legionTwice(true);
      expect(r.state.delayedLegions).toContainEqual({ player: 0, ...two });
      let next = toMyNextTurn(r);
      expect(next.state.pendingChoice).toMatchObject({
        player: 0,
        kind: 'soul_or_drop',
        options: ['soul', 'drop'],
      });
      next = answer(next, zone);
      expect(next.state.players[0].legion).toBeNull();
      expect(next.state.players[0].circles.vanguard).toEqual([two.leader]);
      expect(mateZone(next.state, two.mate)).toBe(zone);
      expect(next.state.delayedLegions).toEqual([]);
      const asked = find(next.events, 'CHOICE_REQUESTED').filter(
        (e) => e.choice.kind === 'soul_or_drop',
      );
      expect(asked).toHaveLength(1); // the first legion ended when it was ridden over
    },
  );

  it('without the house rule the second legion stays', () => {
    const { r, two } = legionTwice(false);
    expect(r.state.delayedLegions ?? []).toEqual([]);
    const next = toMyNextTurn(r);
    expect(next.state.pendingChoice).toBeNull();
    expect(next.state.players[0].legion).toEqual(two);
  });
});
