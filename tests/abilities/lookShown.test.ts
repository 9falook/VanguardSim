/**
 * Owner feedback 2026-11-30: Circle Magus (EB05-012 / EB07-022) "activates, but I don't get to see
 * the top card". `look_top` only remembered the cards; they were shown only when a later "you may"
 * question carried them (Revelation, 2026-11-18). Now an ability that ends with looked-at cards
 * still hidden on top of its master's deck, never shown by one of its prompts, shows them first
 * (choice kind `look`, to its master only).
 */
import { describe, expect, it } from 'vitest';
import { HIDDEN, viewFor } from '../../src/engine';
import { answer, apply, scene } from '../fixtures/bt01';
import { call, drain } from '../fixtures/cardTest';
import { callFrom, maker, scene as gScene } from '../fixtures/gSets';

const OTT_G2 = 'BT01-026'; // Oracle Guardian, Wiseman
const OPP = 'BT01-038';

function callMagus(card: string, vanguard = OTT_G2) {
  const s = scene({
    at: 'main',
    attacker: { circles: { vanguard }, hand: [card] },
    defender: { circles: { vanguard: OPP } },
  });
  const id = s.players[0].hand.find((x) => s.cards[x]!.definitionId === card)!;
  return { s, r: apply(s, call(id, 'front_left')) };
}

describe('Circle Magus shows the top card it looks at', () => {
  it.each(['EB05-012', 'EB07-022'])(
    '%s: its master sees the card, the opponent does not',
    (card) => {
      const { s, r } = callMagus(card);
      const top = s.players[0].deck[0]!;
      const c = r.state.pendingChoice!;
      expect(c.kind).toBe('look');
      expect(c.player).toBe(0);
      expect(c.shown).toEqual([top]);
      expect(c.options).toEqual(['ok']);
      expect(viewFor(r.state, 0).cards[top]!.definitionId).toBe(s.cards[top]!.definitionId);
      expect(viewFor(r.state, 1).cards[top]!.definitionId).toBe(HIDDEN);
      // OK: the card stays on top, the deck is the same size, the ability ends
      const done = answer(r, 'ok');
      expect(done.state.pendingChoice).toBeNull();
      expect(done.state.players[0].deck[0]).toBe(top);
      expect(done.state.players[0].deck).toHaveLength(s.players[0].deck.length);
      expect(done.state.frames).toEqual([]);
      expect(viewFor(done.state, 0).cards[top]!.definitionId).toBe(HIDDEN);
    },
  );

  it('without an Oracle Think Tank vanguard nothing is looked at, nothing is shown', () => {
    const { r } = callMagus('EB05-012', OPP);
    expect(r.state.pendingChoice).toBeNull();
  });

  it('the CPU answers it (drain stands in for any controller)', () => {
    const { r } = callMagus('EB05-012');
    expect(drain(r).state.pendingChoice).toBeNull();
  });
});

describe('Revelation cards that already ask about the card are not shown it twice', () => {
  it('G-BT08-029: the "put it into your soul?" question shows it; no extra look prompt', () => {
    const GEN = maker('Genesis', ['G-BT08-001']);
    const s = gScene(
      [GEN, maker('Kagero', ['G-BT01-005'])],
      { circles: { vanguard: 'G-BT08-028' }, hand: ['G-BT08-029'] },
      { circles: { vanguard: 'G-BT01-014' } },
      { at: 'main' },
    );
    const r = callFrom(s, 'G-BT08-029', 'front_left', {
      stopWhen: (st) => st.pendingChoice?.kind === 'yes_no',
    });
    expect(r.state.pendingChoice?.shown).toHaveLength(1);
    for (const reply of ['yes', 'no']) {
      const after = answer(r, reply);
      expect(after.state.pendingChoice?.kind).not.toBe('look');
    }
  });
});
