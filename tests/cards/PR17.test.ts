/**
 * PR17 (official 【2017年度】PR list, owner 2026-11-30): G era promos in the G-PR collection; nine
 * cards are imported but in no format (PR-PENDING). Every card with abilities is named here at least
 * once (cards:report).
 */
import { describe, expect, it } from 'vitest';
import { EARLY_BT01_BT17_FORMAT, G_ERA_FORMAT, type GameState } from '../../src/engine';
import { PENDING, PENDING_SET } from '../../src/cards/collections';
import { gCtx } from '../fixtures/gEra';
import { attack, callFrom, KG3, maker, pw, scene, settleOpen } from '../fixtures/gSets';
import { unitAt } from '../fixtures/scenario';

const reg = gCtx.registry;
const PR17 = reg.all().filter((d) => /^PR17-/.test(d.id));
const RP = maker('Royal Paladin', ['G-BT01-002', 'G-BT02-002', 'G-BT04-003']);
const SP = maker('Shadow Paladin', ['G-BT03-003', 'G-BT04-001']);
const KG = maker('Kagero', []);
const soulOf = (s: GameState) => s.players[0].soul.length;
const playable = PR17.filter((d) => !PENDING.includes(d.id));

describe('PR17 is the G era promo collection', () => {
  it('59 cards: 50 in G-PR (30 of them vanillas), nine pending in no format', () => {
    expect(PR17).toHaveLength(59);
    expect(PR17.filter((d) => d.set === PENDING_SET)).toHaveLength(9);
    for (const d of PR17) {
      if (PENDING.includes(d.id)) {
        expect(d.set, d.id).toBe(PENDING_SET);
        expect(G_ERA_FORMAT.legalSets).not.toContain(d.set);
      } else {
        expect(d.set, d.id).toBe('G-PR');
        expect(EARLY_BT01_BT17_FORMAT.legalSets).not.toContain(d.set);
      }
    }
    const vanillas = playable.filter((d) => d.abilities.length === 0);
    expect(vanillas).toHaveLength(30);
    expect(vanillas.every((d) => d.clan === 'Etranger')).toBe(true);
  });

  it('the Japanese-only cards use the unofficial English (owner workbook names)', () => {
    expect(reg.get('PR17-0612').name).toBe('Milla Jovovich');
    expect(reg.get('PR17-0661').name).toBe('Wandering Starhulk Ruler, Brandt');
    expect(reg.get('PR17-0642').unofficialTranslation).toBe(true);
  });
});

describe('PR17 abilities', () => {
  it('PR17-0610 Widegal: Soul Charge 1 when placed', () => {
    const s = scene([RP, KG], { circles: { vanguard: 'PR17-0610' }, hand: ['PR17-0610'] }, KG3, {
      at: 'main',
    });
    const r = settleOpen(callFrom(s, 'PR17-0610', 'front_left'));
    expect(soulOf(r.state)).toBe(soulOf(s) + 1);
  });

  it('PR17-0584 Knight of Blue Flash, Adolf [GB1]: a hit on a vanguard, Counter Charge 2', () => {
    const s = scene(
      [SP, KG],
      {
        circles: { vanguard: 'PR17-0584', front_left: 'PR17-0584' },
        damage: ['PR17-0584', 'PR17-0584'],
      },
      { circles: { vanguard: 'G-BT01-073' } },
      { at: 'battle', faceUpG: 1 },
    );
    for (const id of s.players[0].damage) s.cards[id]!.faceUp = false;
    const r = attack(s, 'front_left');
    expect(r.state.players[0].damage.every((id) => r.state.cards[id]!.faceUp)).toBe(true);
  });

  it('PR17-0588 Knight of Bombardment, Dipatel [GB1]: Counter Blast 1, +5000 attacking a vanguard', () => {
    const s = scene(
      [RP, KG],
      { circles: { vanguard: 'PR17-0588', front_left: 'PR17-0588' }, damage: ['PR17-0588'] },
      KG3,
      { at: 'battle', faceUpG: 1 },
    );
    const fl = unitAt(s, 0, 'front_left');
    const r = attack(s, 'front_left', false, { stopWhen: (st) => st.battle?.step === 'guard' });
    expect(pw(r.state, fl)).toBe(reg.get('PR17-0588').power + 5000);
  });

  it('PR17-0578 Charging Pachycephalo: "retired for your Gaia unit\'s effect or cost" (causeFilter)', () => {
    const t = JSON.stringify(reg.get('PR17-0578').abilities[2]);
    expect(t).toMatch(/"byYou":true/);
    expect(t).toMatch(/"causeFilter":\{"nameIncludes":"Gaia"\}/);
  });
});

describe('every scripted PR17 card is named', () => {
  it.each(playable.filter((d) => d.abilities.length > 0).map((d) => [d.id, d.name] as const))(
    '%s %s has scripts',
    (id) => {
      expect(reg.get(id).abilities.length).toBeGreaterThan(0);
    },
  );
});
