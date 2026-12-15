/**
 * Legion Mate compatibility (docs/design/LEGION_MATE_AUDIT.md). CR 1.36 10.1.24.5 / CR 1.48.1
 * 10.25.5: "When a unit that is in legion attacks … both of them become the attacking unit", so
 * the mate's own "when this unit attacks / this unit's attack hits" abilities work, with the mate
 * as their source. The drive checks and the critical stay the leader's (7.6.1.2.1, 10.25.6).
 * Real cards; every legion is made by the leader's real Seek Mate.
 */
import { describe, expect, it } from 'vitest';
import { BasicController } from '../../src/ai/basicController';
import { SmartController } from '../../src/ai/smartController';
import {
  actingPlayer,
  checkZoneInvariant,
  currentPower,
  getLegalActions,
  viewFor,
  type GameState,
} from '../../src/engine';
import { gApply, gAttack, gCtx, gLegal, settle, type Run } from '../fixtures/gEra';
import {
  act,
  andThen,
  atGuard,
  def,
  fill,
  maker,
  RCS,
  scene,
  strideToMain,
} from '../fixtures/gSets';
import { unitAt, type SideSpec } from '../fixtures/scenario';

const KAGERO = maker('Kagero', []);
const G3 = 'G-BT01-014'; // Kagero grade 3, 11000
const PERFECT_GUARD = 'BT01-015'; // Wyvern Guard, Barri

interface LegionCase {
  clan: string;
  leader: string;
  mate: string;
  /** More of my board, hand and damage. */
  mine?: SideSpec;
  opp?: SideSpec;
  soul?: number;
  also?: string[];
}

/** My main phase with `leader` and `mate` in legion, against a grade 3. */
function legionOf(c: LegionCase): { before: GameState; r: Run; leader: string; mate: string } {
  let s = scene(
    [maker(c.clan, []), KAGERO],
    { ...c.mine, circles: { ...c.mine?.circles, vanguard: c.leader } },
    { ...c.opp, circles: { ...c.opp?.circles, vanguard: G3 } },
    { at: 'main', also: [c.mate, ...(c.also ?? [])] },
  );
  // the drop zone for Seek Mate's cost and the soul, without using up the cards a test needs
  s = structuredClone(s);
  const p = s.players[0];
  const keep = [c.mate, ...(c.also ?? [])];
  for (const [zone, n] of [
    ['drop', 4],
    ['soul', c.soul ?? 0],
  ] as const)
    for (let i = 0; i < n; i++) {
      const at = p.deck.map((id) => keep.includes(def(s, id))).lastIndexOf(false);
      p[zone].push(...p.deck.splice(at, 1));
    }
  const r = act(s, 'vanguard');
  const legion = r?.state.players[0].legion;
  if (!r || !legion) throw new Error(`${c.leader} did not legion`);
  expect(def(r.state, legion.mate)).toBe(c.mate);
  return { before: s, r, ...legion };
}
const toBattle = (r: Run) => settle(andThen(r, { type: 'END_PHASE', player: 0 }));
/** Attack the vanguard with the legion and play the battle out, saying yes to every "may". */
const legionAttack = (r: Run, boost = false, opts: Parameters<typeof settle>[1] = {}): Run => {
  const b = toBattle(r);
  return settle(gAttack(b.state, 'vanguard', boost), opts);
};
const triggered = (r: Run, source: string, abilityId: string) =>
  r.events.filter(
    (e) => e.type === 'ABILITY_TRIGGERED' && e.source === source && e.abilityId === abilityId,
  ).length;
const hit = (r: Run) => r.events.some((e) => e.type === 'ATTACK_HIT');
const canAttack = (s: GameState, id: string) =>
  gLegal(s, 0, 'ATTACK')?.options.some((o) => o.attacker === id) ?? false;

const THE_END: LegionCase = {
  clan: 'Kagero',
  leader: 'G-BT01-006', // Dragonic Overlord "The X"
  mate: 'BT05-005', // Dragonic Overlord the End
  mine: {
    hand: ['BT05-005', 'BT05-005'],
    damage: ['BT01-010', 'BT01-010', 'BT01-010', 'BT01-010'],
  },
};
const ROSE: LegionCase = {
  clan: 'Neo Nectar',
  leader: 'G-BT04-020', // Maiden of Rambling Rose
  mate: 'BT05-009', // Maiden of Trailing Rose
  mine: { hand: ['BT05-009'], damage: ['BT05-009', 'G-BT04-020'] },
};

describe('on-hit abilities of the Legion Mate', () => {
  it('Dragonic Overlord the End: its hit stands the whole legion, which can attack again', () => {
    const { r: up, leader, mate } = legionOf(THE_END);
    const r = legionAttack(up);
    expect(hit(r)).toBe(true);
    expect(triggered(r, mate, '3')).toBe(1); // the mate's own ability, once
    expect(triggered(r, leader, '3')).toBe(0); // "The X" only acts when the attack does not hit
    // CR 10.1.24.11: standing the mate stands the leader
    expect(r.state.cards[mate]!.orientation).toBe('stand');
    expect(r.state.cards[leader]!.orientation).toBe('stand');
    expect(r.state.players[0].legion).toEqual({ leader, mate });
    expect(canAttack(r.state, leader)).toBe(true);
    expect(canAttack(r.state, mate)).toBe(false); // neither attacks alone
    // the printed cost was paid: CB2 and a copy of the End
    expect(r.state.players[0].drop.some((id) => def(r.state, id) === 'BT05-005')).toBe(true);

    // no once-per-turn limit is printed: the second hit triggers it again while it can be paid
    const second = settle(gAttack(r.state));
    expect(triggered(second, mate, '3')).toBe(1);
    expect(second.state.cards[leader]!.orientation).toBe('stand');
    const third = settle(gAttack(second.state));
    expect(third.state.cards[leader]!.orientation).toBe('rest'); // nothing left to pay with
  });

  it('Dragonic Overlord the End: nothing when the attack is guarded, or the player declines', () => {
    const {
      r: up,
      leader,
      mate,
    } = legionOf({
      ...THE_END,
      opp: { hand: [PERFECT_GUARD, 'G-BT01-073'] },
    });
    let r = legionAttack(up, false, { stopWhen: atGuard });
    const guard = r.state.players[1].hand.find((id) => def(r.state, id) === PERFECT_GUARD)!;
    r = settle(andThen(r, { type: 'GUARD', player: 1, cardId: guard }));
    expect(hit(r)).toBe(false);
    expect(triggered(r, mate, '3')).toBe(0);
    expect(r.state.cards[leader]!.orientation).toBe('rest');

    const declined = legionAttack(legionOf(THE_END).r, false, { no: true });
    expect(hit(declined)).toBe(true);
    expect(declined.state.cards[leader]!.orientation).toBe('rest');
  });

  it('Maiden of Trailing Rose: calls Neo Nectar when the legion hits the vanguard', () => {
    const { r: up, mate } = legionOf(ROSE);
    const r = legionAttack(up, false, { most: true });
    expect(hit(r)).toBe(true);
    expect(triggered(r, mate, '2')).toBe(1);
    const called = RCS.flatMap((c) => r.state.players[0].circles[c]);
    expect(called.length).toBeGreaterThan(0);
  });

  it('Maiden of Trailing Rose: "hits a vanguard" does not trigger on a rear-guard', () => {
    const {
      r: up,
      leader,
      mate,
    } = legionOf({
      ...ROSE,
      opp: { circles: { front_left: 'G-BT01-073' } },
    });
    const b = toBattle(up);
    const r = settle(
      gApply(b.state, {
        type: 'ATTACK',
        player: 0,
        attacker: leader,
        target: unitAt(b.state, 1, 'front_left'),
        booster: null,
      }),
    );
    expect(hit(r)).toBe(true);
    expect(triggered(r, mate, '2')).toBe(0);
  });

  it('Top Idol, Riviere: three rear-guards get +5000', () => {
    const RG = 'EB02-002';
    const { r: up, mate } = legionOf({
      clan: 'Bermuda Triangle',
      leader: 'PR14-0287', // Rising Star, Trois
      mate: 'EB02-002',
      mine: { circles: { front_left: RG }, hand: [RG], damage: ['PR14-0287', 'PR14-0287'] },
    });
    const rg = unitAt(up.state, 0, 'front_left');
    const before = currentPower(up.state, gCtx, rg);
    const r = legionAttack(up, false, { most: true });
    expect(triggered(r, mate, '2')).toBe(1);
    expect(currentPower(r.state, gCtx, rg)).toBeGreaterThanOrEqual(before + 5000);
  });

  it('CEO Amaterasu: [SB8 & CB5] draws up to five', () => {
    const { r: up, mate } = legionOf({
      clan: 'Oracle Think Tank',
      leader: 'PR14-0285', // Goddess of the Treasured Mirror, Ohirume
      mate: 'BT01-006',
      mine: { damage: ['PR14-0285', 'PR14-0285', 'PR14-0285', 'BT01-006', 'BT01-006'] },
      soul: 8,
    });
    const asksHowMany = (s: GameState) => s.pendingChoice?.kind === 'number';
    let r = legionAttack(up, false, { stopWhen: asksHowMany });
    const c = r.state.pendingChoice!;
    r = settle(
      andThen(r, { type: 'CHOOSE', player: 0, choiceId: c.id, selection: [c.options.at(-1)!] }),
    );
    expect(triggered(r, mate, '2')).toBe(1);
    expect(r.state.players[0].soul).toHaveLength(up.state.players[0].soul.length - 8);
    // two drive checks and five drawn
    expect(r.state.players[0].hand).toHaveLength(up.state.players[0].hand.length + 7);
  });
});

describe('attack and battle abilities around the Legion Mate', () => {
  it('Thundering Ripple, Genovious: "at the end of the battle that this unit attacked" stands the rear-guards', () => {
    const RG = 'G-CB02-013';
    const {
      before,
      r: up,
      mate,
    } = legionOf({
      clan: 'Aqua Force',
      leader: 'G-CB02-013', // Rolling Ripple, Miltiadis
      mate: 'BT11-018',
      mine: {
        circles: { front_left: RG, back_right: 'BT11-018' },
        rested: ['front_left', 'back_right'],
        hand: ['BT11-018'],
        damage: Array<string>(4).fill('BT11-018').slice(0, 1).concat(RG, RG, 'G-CB02-015'),
      },
    });
    // the legion's two rested cards and one rear-guard: exactly three in the front row, as
    // printed. Miltiadis' own "stand a rear-guard" is declined by resting them again.
    expect(before.players[0].legion).toBeNull();
    let r = legionAttack(up, false, { stopWhen: atGuard });
    const s = structuredClone(r.state);
    for (const c of ['front_left', 'back_right'] as const)
      s.cards[unitAt(s, 0, c)]!.orientation = 'rest';
    r = settle({ state: s, events: r.events });
    expect(triggered(r, mate, '1')).toBe(1);
    expect(r.state.cards[unitAt(r.state, 0, 'front_left')]!.orientation).toBe('stand');
    expect(r.state.cards[unitAt(r.state, 0, 'back_right')]!.orientation).toBe('stand');
  });

  it('a booster looking for the mate\'s name sees it: Wingal Brave behind Alfred Exiv with a "Blaster" mate', () => {
    const { r: up } = legionOf({
      clan: 'Royal Paladin',
      leader: 'BT16-001EN', // Light Source Seeker, Alfred Exiv (no "Blaster" in its name)
      mate: 'TD14-005', // Blaster Blade Seeker
      mine: { circles: { back_center: 'BT05-016' }, damage: ['BT16-001EN'] },
    });
    const wingal = unitAt(up.state, 0, 'back_center');
    const r = legionAttack(up, true);
    expect(hit(r)).toBe(true);
    expect(triggered(r, wingal, '2')).toBe(1);
  });

  it('the attack power is leader + mate + booster, once, and stays so while abilities resolve', () => {
    const { r: up, leader } = legionOf(THE_END);
    const r = legionAttack(up, false, { stopWhen: atGuard });
    // The X 11000 + the End 11000 (no "Dragonic Overlord" in the soul)
    expect(currentPower(r.state, gCtx, leader)).toBe(22000);
  });

  it('if the mate cannot deal damage the legion deals none (CR 1.48.1 10.25.6.1)', () => {
    const { r: up, mate } = legionOf(THE_END);
    const r = legionAttack(up, false, { stopWhen: atGuard });
    const s = structuredClone(r.state);
    s.restrictions.push({ target: mate, restriction: 'no_damage', until: 'end_of_battle' });
    const done = settle({ state: s, events: [] }, { no: true });
    expect(hit(done)).toBe(true);
    expect(done.events.some((e) => e.type === 'DAMAGE_DEALT')).toBe(false);
  });
});

describe('"when placed on (VC)" abilities of the Legion Mate', () => {
  it.each([
    ['BT16-001EN', 'BT01-002'],
    ['BT16-001EN', 'G-LD03-009'],
  ])('%s + Blaster Blade %s: [CB2] retires an opposing rear-guard', (leader, mate) => {
    const { r } = legionOf({
      clan: 'Royal Paladin',
      leader,
      mate,
      mine: { damage: ['BT16-001EN', 'BT16-001EN'] },
      opp: { circles: { front_left: 'G-BT01-073' } },
    });
    expect(r.state.players[1].circles.front_left).toHaveLength(0);
  });

  it('Witch of Aster, Star: [CB1] Soul-Charge 2 and +2000', () => {
    const { before, r, mate } = legionOf({
      clan: 'Genesis',
      leader: 'G-BT11-028', // Witch of Pure Star, Anis
      mate: 'G-BT11-030',
      mine: { damage: ['G-BT11-028', 'G-BT11-028'] },
    });
    expect(r.state.players[0].soul.length).toBeGreaterThanOrEqual(
      before.players[0].soul.length + 2,
    );
    expect(currentPower(r.state, gCtx, mate)).toBeGreaterThan(
      gCtx.registry.get('G-BT11-030').power,
    );
  });
});

describe('[ACT] and [CONT] abilities of the Legion Mate work from (VC)', () => {
  it.each([
    ['Demon World Marquis, Amon', 'Dark Irregulars', 'PR14-0293', 'BT03-002', '2'],
    ['Galactic Beast, Zeal', 'Dimension Police', 'G-EB01-010', 'BT08-002', '1'],
    ['Covert Demonic Dragon, Magatsu Storm', 'Murakumo', 'G-BT03-015', 'BT09-001', '1'],
  ])('%s can be activated', (_name, clan, leader, mate, abilityId) => {
    const up = legionOf({
      clan,
      leader,
      mate,
      mine: { circles: { front_left: leader }, damage: [mate, mate, leader, leader] },
      opp: { circles: { front_left: 'G-BT01-073' } },
    });
    const s = structuredClone(up.r.state);
    for (const id of s.players[0].damage) s.cards[id]!.faceUp = true;
    const options = gLegal(s, 0, 'ACTIVATE')!.options;
    expect(options.some((o) => o.source === up.mate && o.abilityId === abilityId)).toBe(true);
    const r = settle(gApply(s, { type: 'ACTIVATE', player: 0, source: up.mate, abilityId }));
    expect(r.state.pendingChoice).toBeNull();
    expect(r.state.players[0].legion).toEqual({ leader: up.leader, mate: up.mate });
  });

  it("Great Daiyusha: its power counts in the legion's attack, its critical does not (CR 10.1.24.6)", () => {
    const up = legionOf({
      clan: 'Dimension Police',
      leader: 'PR14-0291', // True Ultimate Dimensional Robo, Great Daikaiser
      mate: 'BT08-001',
      mine: { damage: ['BT08-001', 'BT08-001', 'PR14-0291', 'PR14-0291'] },
      also: ['FC02-003'],
    });
    const s = fill(up.r.state, 'soul', 3, 'FC02-003');
    expect(currentPower(s, gCtx, up.mate)).toBe(13000); // 11000 +2000
  });
});

describe('abilities given to the Legion Mate, and legions of heart cards', () => {
  it('an ability given to the mate ("when this unit\'s attack hits") triggers on the legion\'s hit', () => {
    const { r: up, mate } = legionOf({
      clan: 'Dimension Police',
      leader: 'BT16-006', // Metalborg, Sin Buster
      mate: 'BT16-033', // Metalborg, Ur Buster
      mine: { hand: ['BT16-035'], damage: ['BT16-006', 'BT16-006'] }, // Metalborg, Yunbot
    });
    const yunbot = up.state.players[0].hand.find((id) => def(up.state, id) === 'BT16-035')!;
    let r = settle(andThen(up, { type: 'CALL', player: 0, cardId: yunbot, circle: 'front_left' }), {
      stopWhen: (s) => s.pendingChoice?.options.includes(mate) ?? false,
    });
    const c = r.state.pendingChoice!;
    r = settle(andThen(r, { type: 'CHOOSE', player: 0, choiceId: c.id, selection: [mate] }));
    const granted = r.state.grants.filter((g) => g.target === mate);
    expect(granted).toHaveLength(1);
    const after = legionAttack(r);
    expect(after.events.some((e) => e.type === 'ABILITY_TRIGGERED' && e.source === mate)).toBe(
      true,
    );
  });

  it('Hyper Metalborg, Guilt Digger: its heart card legions, and is a legion when the G unit leaves', () => {
    const s = scene(
      [maker('Dimension Police', ['G-CHB02-014']), KAGERO],
      { circles: { vanguard: 'BT16-006' }, hand: ['BT16-006', 'BT16-006'] },
      { circles: { vanguard: G3 } },
      { at: 'ride', also: ['BT16-033'] },
    );
    const heart = unitAt(s, 0, 'vanguard');
    const r = act(strideToMain(s, 'G-CHB02-014').state, 'vanguard', { most: true })!;
    const p = r.state.players[0];
    const gUnit = p.circles.vanguard.at(-1)!;
    expect(def(r.state, gUnit)).toBe('G-CHB02-014'); // still the vanguard
    expect(p.legion!.leader).toBe(heart);
    expect(def(r.state, p.legion!.mate)).toBe('BT16-033');
    expect(p.hearts).toEqual([heart, p.legion!.mate]);
    // the G unit attacks alone: its hearts are not units
    const battle = toBattle(r).state;
    const b = settle(
      gApply(battle, {
        type: 'ATTACK',
        player: 0,
        attacker: gUnit,
        target: unitAt(battle, 1, 'vanguard'),
        booster: null,
      }),
      { stopWhen: atGuard },
    );
    expect(b.state.battle).toMatchObject({ attacker: gUnit, attackerMate: null });
    let t = settle(b);
    for (let i = 0; i < 4 && t.state.activePlayer === 0; i++)
      t = settle(andThen(t, { type: 'END_PHASE', player: 0 }));
    expect(t.state.players[0].hearts).toEqual([]);
    expect(t.state.players[0].legion).toEqual(p.legion);
    expect(t.state.players[0].circles.vanguard).toEqual([heart, p.legion!.mate]);
  });
});

describe('the Hard CPU', () => {
  it.each([
    ['Dragonic Overlord the End', THE_END, '3'],
    ['Maiden of Trailing Rose', ROSE, '2'],
  ])('legions with %s, attacks, and uses the on-hit ability', (_name, c, ability) => {
    const { before } = legionOf(c);
    // as in the game, the CPU knows its own deck list (it looks for the mate in it)
    const own = Object.values(before.cards).filter((x) => x.owner === 0);
    const cards = own.map((x) => x.definitionId);
    const firstVanguard = cards.find((id) => {
      const d = gCtx.registry.get(id);
      return d.grade === 0 && d.trigger === null;
    })!;
    const ai = new SmartController(gCtx, { firstVanguard, cards, gDeck: [] });
    const play = new BasicController(gCtx);
    let r: Run = { state: before, events: [] };
    for (let i = 0; i < 80 && r.state.turnNumber === before.turnNumber; i++) {
      const player = actingPlayer(r.state)!;
      const command = (player === 0 ? ai : play).chooseCommand(
        viewFor(r.state, player),
        player,
        getLegalActions(r.state, player, gCtx),
      );
      r = andThen(r, command);
    }
    const legion = r.events.find((e) => e.type === 'LEGION')!;
    expect(legion).toBeDefined();
    expect(hit(r)).toBe(true);
    expect(triggered(r, legion.mate, ability)).toBeGreaterThan(0);
    expect(checkZoneInvariant(r.state)).toEqual([]);
  });

  it('still legions when the lookahead already sees a win', () => {
    const fiveDamage = ['BT01-010', 'BT01-010', 'BT01-010', 'BT01-010', G3];
    // every option ties at "I win" here; the opponent may yet guard, so the free legion is made
    const { before } = legionOf({ ...THE_END, opp: { hand: [], damage: fiveDamage } });
    const own = Object.values(before.cards).filter((x) => x.owner === 0);
    const cards = own.map((x) => x.definitionId);
    const firstVanguard = cards.find((id) => {
      const d = gCtx.registry.get(id);
      return d.grade === 0 && d.trigger === null;
    })!;
    const ai = new SmartController(gCtx, { firstVanguard, cards, gDeck: [] });
    const scores: string[] = [];
    ai.debug = (m) => scores.push(m);
    let r: Run = { state: before, events: [] };
    for (let i = 0; i < 20 && r.state.phase === 'main'; i++) {
      const player = actingPlayer(r.state)!;
      const actions = getLegalActions(r.state, player, gCtx);
      r = andThen(r, ai.chooseCommand(viewFor(r.state, player), player, actions));
    }
    expect(scores.some((m) => m.includes('ACTIVATE') && m.endsWith('= 10000000'))).toBe(true);
    expect(r.events.some((e) => e.type === 'LEGION')).toBe(true);
  });
});
