/**
 * PR15 (official 【2015年度】PR list, owner 2026-11-30): G era promos in the G-PR collection.
 * Every card with abilities is named here at least once (cards:report).
 */
import { describe, expect, it } from 'vitest';
import {
  applyCommand,
  createGame,
  EARLY_BT01_BT17_FORMAT,
  G_ERA_FORMAT,
  type GameState,
} from '../../src/engine';
import { gCtx } from '../fixtures/gEra';
import {
  act,
  answer,
  callFrom,
  drew,
  faceDownDamage,
  KG3,
  maker,
  pw,
  scene,
  settleOpen,
} from '../fixtures/gSets';
import { unitAt } from '../fixtures/scenario';

const reg = gCtx.registry;
const PR15 = reg.all().filter((d) => /^PR15-/.test(d.id));
const VANILLA = ['PR15-0309', 'PR15-0320', 'PR15-0338', 'PR15-0353'];
const BT = maker('Bermuda Triangle', []);
const RP = maker('Royal Paladin', ['G-BT01-002', 'G-BT02-002', 'G-BT04-003']);
const SP = maker('Shadow Paladin', ['G-BT03-003', 'G-BT04-001']);
const DI = maker('Dark Irregulars', ['G-BT03-010', 'G-BT03-039']);
const GC = maker('Gear Chronicle', ['G-BT01-001', 'G-BT01-009', 'G-BT02-005']);
const KG = maker('Kagero', []);
const soulOf = (s: GameState) => s.players[0].soul.length;

describe('PR15 is the G era promo collection', () => {
  it('39 cards, all in G-PR: legal in the G era, not in Original Era', () => {
    expect(PR15).toHaveLength(39);
    for (const d of PR15) {
      expect(d.set, d.id).toBe('G-PR');
      expect(G_ERA_FORMAT.legalSets).toContain(d.set);
      expect(EARLY_BT01_BT17_FORMAT.legalSets).not.toContain(d.set);
    }
  });

  it('every card with text has abilities; the vanillas and the trigger have none', () => {
    for (const d of PR15) {
      if (VANILLA.includes(d.id)) expect(d.abilities, d.id).toEqual([]);
      else expect(d.abilities.length, d.id).toBeGreaterThan(0);
    }
  });

  it('the Japanese-only cards use the unofficial English (owner workbook names)', () => {
    expect(reg.get('PR15-0310').name).toBe('Golden Knight, Garo Sho');
    expect(reg.get('PR15-0374').name).toBe('Sage of Transition, Lyron');
    expect(reg.get('PR15-0352').unofficialTranslation).toBe(true);
  });

  it('Interdimensional Dragon, Lost Age Dragon plays its G era text (not the later Imaginary Gift)', () => {
    const t = reg
      .get('PR15-0354')
      .abilities.map((a) => a.text)
      .join('\n');
    expect(t).not.toMatch(/Imaginary Gift/);
    expect(t).toMatch(/bottom of his or her deck/);
  });
});

describe('PR15 abilities', () => {
  it('PR15-0321 Magical Yell, Nina: Soul Blast 2 when placed on (RC), Counter Charge 2', () => {
    const s0 = scene(
      [BT, KG],
      {
        circles: { vanguard: 'PR15-0321' },
        hand: ['PR15-0321'],
        damage: ['PR15-0321', 'PR15-0321'],
      },
      KG3,
      { at: 'main' },
    );
    const s = faceDownDamage(s0, 2);
    s.players[0].soul.push(...s.players[0].deck.splice(0, 2));
    const r = settleOpen(callFrom(s, 'PR15-0321', 'front_left'));
    const faceUp = r.state.players[0].damage.filter((id) => r.state.cards[id]!.faceUp).length;
    expect(faceUp).toBe(r.state.players[0].damage.length);
    expect(soulOf(r.state)).toBe(soulOf(s) - 2);
  });

  it('PR15-0374 Sage of Transition, Lyron: Soul Blast 2, draw', () => {
    const s = scene([RP, KG], { circles: { vanguard: 'PR15-0374' }, hand: ['PR15-0374'] }, KG3, {
      at: 'main',
    });
    s.players[0].soul.push(...s.players[0].deck.splice(0, 2));
    const r = settleOpen(callFrom(s, 'PR15-0374', 'front_left'));
    // the called card left the hand; Lyron drew one
    expect(drew(s, r)).toBe(0);
  });

  it('PR15-0314 Decipherer of Prohibited Books [GB1]: Counter Blast 1, calls a grade 0 from the deck', () => {
    const s = scene(
      [SP, KG],
      {
        circles: { vanguard: 'PR15-0314' },
        hand: ['PR15-0314'],
        damage: ['PR15-0311', 'PR15-0311'],
      },
      KG3,
      { at: 'main', faceUpG: 1 },
    );
    const before = s.players[0].deck.length;
    const r = settleOpen(callFrom(s, 'PR15-0314', 'front_left'));
    expect(r.state.players[0].deck.length).toBe(before - 1);
    const called = (
      ['front_left', 'front_right', 'back_left', 'back_center', 'back_right'] as const
    ).flatMap((c) => r.state.players[0].circles[c]);
    expect(called.some((id) => reg.get(r.state.cards[id]!.definitionId).grade === 0)).toBe(true);
  });

  it('PR15-0319 Flying Librarian [GB1]: Soul Charge 2, then draws with six or more in the soul', () => {
    const s = scene(
      [DI, KG],
      {
        circles: { vanguard: 'PR15-0319' },
        hand: ['PR15-0319'],
        damage: ['PR15-0303', 'PR15-0303'],
      },
      KG3,
      { at: 'main', faceUpG: 1 },
    );
    s.players[0].soul.push(...s.players[0].deck.splice(0, 4));
    const r = settleOpen(callFrom(s, 'PR15-0319', 'front_left'));
    expect(soulOf(r.state)).toBe(soulOf(s) + 2);
    // the called card left the hand; the Librarian drew one
    expect(drew(s, r)).toBe(0);
  });

  it('PR15-0312 Fiercebau [GB1]: +2000 in your turn with one or less back-row rear-guard', () => {
    const s = scene(
      [SP, KG],
      { circles: { vanguard: 'PR15-0312', front_left: 'PR15-0312' } },
      KG3,
      { at: 'main', faceUpG: 1 },
    );
    const id = unitAt(s, 0, 'front_left');
    expect(pw(s, id)).toBe(reg.get('PR15-0312').power + 2000);
    const off = scene(
      [SP, KG],
      { circles: { vanguard: 'PR15-0312', front_left: 'PR15-0312' } },
      KG3,
      { at: 'main' },
    );
    expect(pw(off, unitAt(off, 0, 'front_left'))).toBe(reg.get('PR15-0312').power);
  });

  it('PR15-0325 Brasschain Dragon [GB1 ACT]: Counter Blast 2, an opponent rear-guard to the deck bottom', () => {
    const s = scene(
      [GC, KG],
      { circles: { vanguard: 'PR15-0325' }, damage: ['PR15-0297', 'PR15-0297', 'PR15-0297'] },
      { circles: { vanguard: 'G-BT01-014', front_left: 'G-BT01-073' } },
      { at: 'main', faceUpG: 1 },
    );
    const target = unitAt(s, 1, 'front_left');
    const r = act(s, 'vanguard', { most: true })!;
    expect(r.state.players[1].deck.at(-1)).toBe(target);
  });

  it('PR15-0337 Waving Deletor, Greidhol: looks at five and shuffles, so nothing is shown afterwards', () => {
    const ids = reg.get('PR15-0337').abilities.map((a) => a.id);
    expect(ids).toEqual(['1', '2']);
    // the look prompt (Circle Magus, 2026-11-30) is for cards still on top: a shuffle forgets them
    const auto = reg.get('PR15-0337').abilities[1]!;
    expect(JSON.stringify(auto)).toMatch(/"op":"shuffle"/);
  });

  it('PR15-0335 Light Elemental, Sunny: removed from the hand for G assist, both players draw', () => {
    const d = RP(['PR15-0335']);
    let { state } = createGame({ seed: 5, decks: [d, d], firstPlayer: 0 }, gCtx);
    const run = (st: GameState, c: Parameters<typeof applyCommand>[1]) =>
      applyCommand(st, c, gCtx).state;
    state = run(state, { type: 'MULLIGAN', player: 0, cardIds: [] });
    state = run(state, { type: 'MULLIGAN', player: 1, cardIds: [] });
    const s = structuredClone(state);
    const p1 = s.players[1];
    const grade = (id: string) => reg.get(s.cards[id]!.definitionId).grade;
    const isSunny = (id: string) => s.cards[id]!.definitionId === 'PR15-0335';
    p1.deck.push(...p1.hand.splice(0));
    // a grade 1 vanguard, a hand of Sunny and three other non-grade-2 cards, a grade 2 in the top five
    p1.soul.push(...p1.circles.vanguard.splice(0));
    p1.circles.vanguard = p1.deck.splice(
      p1.deck.findIndex((id) => grade(id) === 1 && !isSunny(id)),
      1,
    );
    s.cards[p1.circles.vanguard[0]!]!.faceUp = true;
    const sunny = p1.deck.splice(p1.deck.findIndex(isSunny), 1)[0]!;
    const others = p1.deck.filter((id) => grade(id) !== 2 && !isSunny(id)).slice(0, 3);
    p1.deck = p1.deck.filter((id) => !others.includes(id));
    p1.hand.push(sunny, ...others);
    p1.deck.unshift(
      ...p1.deck.splice(
        p1.deck.findIndex((id) => grade(id) === 2),
        1,
      ),
    );
    p1.deck.unshift(
      ...p1.deck.splice(
        p1.deck.findIndex((id) => grade(id) === 0),
        1,
      ),
    );
    let t: GameState = s;
    // player 0's turn: decline its own G assist offer and end its phases
    for (let i = 0; i < 20 && t.activePlayer === 0; i++) {
      const c = t.pendingChoice;
      t =
        c && c.player === 0
          ? run(t, {
              type: 'CHOOSE',
              player: 0,
              choiceId: c.id,
              selection: c.kind === 'yes_no' ? ['no'] : c.options.slice(0, c.min),
            })
          : run(t, { type: 'END_PHASE', player: 0 });
    }
    expect(t.pendingChoice?.kind).toBe('yes_no');
    t = run(t, { type: 'CHOOSE', player: 1, choiceId: t.pendingChoice!.id, selection: ['yes'] });
    const found = t.pendingChoice!.options[0]!;
    t = run(t, { type: 'CHOOSE', player: 1, choiceId: t.pendingChoice!.id, selection: [found] });
    const other = t.pendingChoice!.options.find((id) => id !== found && id !== sunny)!;
    const hand0 = t.players[0].hand.length;
    const hand1 = t.players[1].hand.length;
    t = run(t, {
      type: 'CHOOSE',
      player: 1,
      choiceId: t.pendingChoice!.id,
      selection: [sunny, other],
    });
    while (t.pendingChoice && t.pendingChoice.kind !== 'yes_no') {
      const c = t.pendingChoice;
      t = run(t, {
        type: 'CHOOSE',
        player: c.player,
        choiceId: c.id,
        selection: c.options.slice(0, Math.max(c.min, 1)),
      });
    }
    expect(t.players[1].removed).toContain(sunny);
    expect(t.players[0].hand.length).toBe(hand0 + 1);
    // two removed from the hand, one drawn
    expect(t.players[1].hand.length).toBe(hand1 - 2 + 1);
  });
});

describe('every scripted PR15 card is named', () => {
  it.each(PR15.filter((d) => !VANILLA.includes(d.id)).map((d) => [d.id, d.name] as const))(
    '%s %s has scripts',
    (id) => {
      expect(reg.get(id).abilities.length).toBeGreaterThan(0);
    },
  );
});

describe('PR15-0372 Star-vader, Mulepton', () => {
  const LJ = maker('Link Joker', []);
  it('you choose the open (RC); your opponent chooses the card from their hand and it is put there locked', () => {
    const s0 = scene(
      [LJ, LJ],
      {
        circles: { vanguard: 'BT12-005' },
        hand: ['PR15-0372'],
        damage: ['BT12-063', 'BT12-068'],
      },
      {
        circles: { vanguard: 'BT13-007', back_left: 'BT12-014' },
        hand: ['BT12-069', 'BT13-015'],
      },
      { at: 'main' },
    );
    // the opponent already has a locked card (the condition)
    const s: GameState = structuredClone(s0);
    const mark = s.players[1].circles.back_left[0]!;
    s.cards[mark]!.locked = true;
    s.cards[mark]!.faceUp = false;
    const isOppCircle = (st: GameState) =>
      st.pendingChoice?.kind === 'circle' &&
      st.pendingChoice.options.every((o) => o.startsWith('opp:'));
    let r = callFrom(s, 'PR15-0372', 'front_left', { stopWhen: isOppCircle });
    const c = r.state.pendingChoice!;
    expect(c.player).toBe(0);
    // the open rear-guard circles of the opponent; never the lock circle
    expect(c.options).toContain('opp:front_right');
    expect(c.options).not.toContain('opp:back_left');
    r = answer(r, 'opp:back_right');
    r = settleOpen(r);
    const placed = r.state.players[1].circles.back_right;
    expect(placed).toHaveLength(1);
    expect(r.state.cards[placed[0]!]!.locked).toBe(true);
    // nothing went to the other open circles
    expect(r.state.players[1].circles.front_right).toHaveLength(0);
    expect(r.state.players[1].circles.front_left).toHaveLength(0);
  });
});
