/** The battle log's lines (play test 2026-12-15): what an ability did, perfect guards, seats. */
import { describe as suite, expect, it } from 'vitest';
import { describe } from '../renderer/game/describe';
import type { GameEvent } from '../../src/engine';
import { scene, maker } from '../../tests/fixtures/gSets';

const s = scene([maker('Kagero', []), maker('Kagero', [])], {}, {}, { at: 'main' });
const mine = s.players[0].hand[0] ?? s.players[0].deck[0]!;
const theirs = s.players[1].deck[0]!;
const text = (e: GameEvent, seats: readonly [string, string] | null = null) =>
  describe(s, e, seats)?.text ?? null;
const power = (target: string, amount: number): GameEvent => ({
  type: 'MODIFIER_ADDED',
  modifier: { target, stat: 'power', amount, until: 'end_of_battle' } as never,
});

suite('battle log lines', () => {
  it('says what a power change does, and to which card', () => {
    expect(text(power(mine, 2000))).toMatch(/.+: \+2000 power$/);
    expect(text(power(mine, -5000))).toMatch(/−5000 power$/);
  });

  it('explains a miss that had enough power', () => {
    const at = (attackPower: number, defensePower: number, hit: boolean) =>
      text({ type: 'ATTACK_RESOLVED', target: mine, hit, attackPower, defensePower });
    expect(at(33000, 11000, false)).toBe('33000 vs 11000 — no hit (it cannot be hit)');
    expect(at(9000, 11000, false)).toBe('9000 vs 11000 — no hit');
    expect(at(0, 0, false)).toBe('0 vs 0 — no hit');
    expect(at(11000, 11000, true)).toBe('11000 vs 11000 — HIT');
  });

  it('stands only named when an effect did it', () => {
    const stood = { type: 'UNIT_STOOD', player: 0, instanceId: mine } as const;
    expect(text(stood)).toBeNull();
    expect(text({ ...stood, by: 0 })).toMatch(/ stood$/);
  });

  it('never names a card the opponent takes from their deck', () => {
    const moved = (player: 0 | 1, instanceId: string): GameEvent => ({
      type: 'CARD_MOVED',
      instanceId,
      from: { player, zone: 'deck' },
      to: { player, zone: 'hand' },
      reason: 'effect',
    });
    expect(text(moved(1, theirs))).toBe('Opponent put a card into their hand');
    expect(text(moved(0, mine))).toMatch(/^You put .+ into your hand$/);
  });

  it('a demonstration has no "your"', () => {
    const e: GameEvent = {
      type: 'CARD_MOVED',
      instanceId: mine,
      from: { player: 0, zone: 'drop' },
      to: { player: 0, zone: 'deck' },
      reason: 'effect',
      position: 'bottom',
    };
    expect(text(e, ['CPU 1', 'CPU 2'])).toMatch(/^CPU 1 put .+ on the bottom of their deck$/);
    expect(text(e)).toMatch(/of your deck$/);
  });
});
