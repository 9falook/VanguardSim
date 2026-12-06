/**
 * PR16 (official 【2016年度】PR list, owner 2026-11-30): G era promos in the G-PR collection; eight
 * cards whose abilities the engine cannot do exactly yet are imported but in no format (PR-PENDING).
 * Every card with abilities is named here at least once (cards:report).
 */
import { describe, expect, it } from 'vitest';
import {
  EARLY_BT01_BT17_FORMAT,
  G_ERA_FORMAT,
  PLAY_FORMATS,
  validateDeck,
  type GameState,
} from '../../src/engine';
import { PENDING, PENDING_SET } from '../../src/cards/collections';
import { gCtx } from '../fixtures/gEra';
import { act, attack, callFrom, KG3, maker, pw, scene, settleOpen } from '../fixtures/gSets';
import { unitAt } from '../fixtures/scenario';

const reg = gCtx.registry;
const PR16 = reg.all().filter((d) => /^PR16-/.test(d.id));
const VANILLA = ['PR16-0381', 'PR16-0382', 'PR16-0383', 'PR16-0384', 'PR16-0389'];
const GC = maker('Gear Chronicle', ['G-BT01-001', 'G-BT01-009', 'G-BT02-005']);
const SP = maker('Shadow Paladin', ['G-BT03-003', 'G-BT04-001']);
const GB = maker('Granblue', []);
const KG = maker('Kagero', []);
const soulOf = (s: GameState) => s.players[0].soul.length;

describe('PR16 is the G era promo collection', () => {
  it('48 cards: the playable ones in G-PR, the eight pending ones in no format', () => {
    expect(PR16).toHaveLength(48);
    for (const d of PR16) {
      if (PENDING.includes(d.id)) {
        expect(d.set, d.id).toBe(PENDING_SET);
        expect(G_ERA_FORMAT.legalSets).not.toContain(d.set);
        expect(d.abilities, d.id).toEqual([]);
      } else {
        expect(d.set, d.id).toBe('G-PR');
        expect(G_ERA_FORMAT.legalSets).toContain(d.set);
        expect(EARLY_BT01_BT17_FORMAT.legalSets).not.toContain(d.set);
      }
    }
  });

  it('every playable card with text has abilities; the vanillas have none', () => {
    for (const d of PR16.filter((x) => !PENDING.includes(x.id))) {
      if (VANILLA.includes(d.id)) expect(d.abilities, d.id).toEqual([]);
      else expect(d.abilities.length, d.id).toBeGreaterThan(0);
    }
  });

  it('a pending card cannot be put in a G era deck', () => {
    const deck = GC([]);
    const withPending = { ...deck, cards: [...deck.cards.slice(1), 'PR16-0479'] };
    const issues = validateDeck(withPending, reg, PLAY_FORMATS.g.format);
    expect(issues.some((i) => i.code === 'ILLEGAL_SET')).toBe(true);
  });

  it('the Japanese-only cards use the unofficial English', () => {
    expect(reg.get('PR16-0480').name).toBe('Arc Saver Dragon');
    expect(reg.get('PR16-0478').name).toBe('Forbidden Evil Eye, Bran');
    expect(reg.get('PR16-0491').unofficialTranslation).toBe(true);
  });
});

describe('PR16 abilities', () => {
  it('PR16-0481 Mike the Shipwright: sixteen copies allowed; doubles its power for another Mike', () => {
    expect(
      reg.get('PR16-0481').abilities.some((a) => JSON.stringify(a).includes('deck_limit')),
    ).toBe(true);
    const s = scene(
      [GB, KG],
      { circles: { vanguard: 'PR16-0481', front_left: 'PR16-0481', back_left: 'PR16-0481' } },
      KG3,
      { at: 'main' },
    );
    const fl = unitAt(s, 0, 'front_left');
    const before = pw(s, fl);
    const r = act(s, 'front_left', { most: true })!;
    expect(pw(r.state, fl)).toBe(before * 2);
    expect(soulOf(r.state)).toBe(soulOf(s) + 1);
  });

  it('PR16-0482 Gadget Maiden Maki: Soul Charge 1 when placed', () => {
    const s = scene([GC, KG], { circles: { vanguard: 'PR16-0482' }, hand: ['PR16-0482'] }, KG3, {
      at: 'main',
    });
    const r = settleOpen(callFrom(s, 'PR16-0482', 'front_left'));
    expect(soulOf(r.state)).toBe(soulOf(s) + 1);
  });

  it('PR16-0512 Knight of Red Flash, Ferdiad: the new "retired by your card" trigger (byYou)', () => {
    const a = reg.get('PR16-0512').abilities[0]!;
    expect(a.kind).toBe('AUTO');
    expect(JSON.stringify(a)).toMatch(/"on":"retired".*"byYou":true/);
  });

  it('PR16-0478 Forbidden Evil Eye, Bran [GB1]: Counter Blast 1 on a hit, draw', () => {
    const s = scene(
      [SP, KG],
      {
        circles: { vanguard: 'PR16-0478', front_left: 'PR16-0478' },
        damage: ['PR16-0478', 'PR16-0478'],
      },
      { circles: { vanguard: 'G-BT01-073' } },
      { at: 'battle', faceUpG: 1 },
    );
    const before = s.players[0].hand.length;
    const r = attack(s, 'front_left');
    expect(r.state.players[0].hand.length).toBe(before + 1);
  });

  it('PR16-0394 Soniccgal [GB1, brave]: retire at the end of the turn, draw and Counter Charge 2', () => {
    const t = JSON.stringify(reg.get('PR16-0394').abilities[0]);
    expect(t).toMatch(/end_phase/);
    expect(t).toMatch(/"op":"draw"/);
  });
});

describe('every scripted PR16 card is named', () => {
  it.each(
    PR16.filter((d) => !VANILLA.includes(d.id) && !PENDING.includes(d.id)).map(
      (d) => [d.id, d.name] as const,
    ),
  )('%s %s has scripts', (id) => {
    expect(reg.get(id).abilities.length).toBeGreaterThan(0);
  });
});
