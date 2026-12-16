// Owner feedback 2026-11-30: "Something went wrong on screen - Unknown card ID HIDDEN" after Dark
// Queen of Nightmareland (BT03-047) boosted, the attack hit and she Soul-Charged and went back to the
// deck. The engine was fine; the attack preview still added the booster's power while she was in
// the deck, where the viewer sees her as HIDDEN, and the card lookup threw.
import { describe, expect, it } from 'vitest';
import {
  basePower,
  currentCritical,
  getLegalActions,
  HIDDEN,
  viewFor,
  type Command,
  type GameState,
} from '../../src/engine';
import { andThen, answer, apply, ctx, scene, type Run } from '../../tests/fixtures/bt01';
import { unitAt } from '../../tests/fixtures/scenario';
import { attackPreview } from '../renderer/game/attackPreview';

const RP_G1 = 'BT01-042';
const PM_VG = 'BT03-048'; // Elephant Juggler (Pale Moon)
const CLOWN = 'BT03-049'; // Hungry Clown: hit, Pale Moon vanguard, Soul-Charge 1

const passGuard = (r: Run): Run =>
  getLegalActions(r.state, 1, ctx).some((a) => a.type === 'PASS_GUARD')
    ? andThen(r, { type: 'PASS_GUARD', player: 1 })
    : r;

const preview = (view: GameState) =>
  attackPreview(view, 0, [], null, {
    power: (id) => basePower(view, ctx, id),
    critical: (id) => currentCritical(view, ctx, id),
  });

describe.each(['BT03-047', 'BT03-054', 'BT03-061'])(
  '%s returns itself to the deck mid-battle',
  (card) => {
    it('the attack preview of the boosted attack no longer reads the hidden booster', () => {
      const s = scene({
        // Hungry Clown's own hit ability keeps the battle open after the booster's resolves
        attacker: { circles: { vanguard: PM_VG, front_left: CLOWN, back_left: card } },
        defender: { circles: { vanguard: RP_G1 }, deckTop: [RP_G1] },
      });
      const booster = unitAt(s, 0, 'back_left');
      const attacker = unitAt(s, 0, 'front_left');
      const atk: Command = {
        type: 'ATTACK',
        player: 0,
        attacker,
        target: unitAt(s, 1, 'vanguard'),
        booster,
      };
      // while the booster is on its circle the preview adds its power
      let r = passGuard(apply(s, atk));
      const before = preview(viewFor(r.state, 0)).columns[0]!;
      expect(before.attacking).toBe(true);
      expect(before.boost).toBeGreaterThan(0);

      // resolve the booster's ability first ("yes"), so Hungry Clown's is still waiting after it
      expect(r.state.pendingChoice?.kind).toBe('order_abilities');
      const firsts = r.state.pendingChoice!.options.map((o) => answer(answer(r, o), 'yes'));
      r = firsts.find((x) => x.state.players[0].deck.includes(booster) && x.state.battle)!;
      expect(r).toBeDefined();
      expect(r.state.players[0].deck).toContain(booster);
      // still the same battle, and the viewer cannot see the card in the deck
      expect(r.state.battle?.booster).toBe(booster);
      const view = viewFor(r.state, 0);
      expect(view.cards[booster]!.definitionId).toBe(HIDDEN);
      const after = preview(view).columns[0]!;
      expect(after.boost).toBe(0);
      expect(after.total).toBe(after.attack);
    });
  },
);
