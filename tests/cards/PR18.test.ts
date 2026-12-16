/**
 * PR18 (official 【2018年度】PR list, owner 2026-11-30): G era promos in the G-PR collection; three
 * cards are imported but in no format (PR-PENDING). Every card with abilities is named here at least
 * once (cards:report).
 */
import { describe, expect, it } from 'vitest';
import { G_ERA_FORMAT } from '../../src/engine';
import { PENDING, PENDING_SET } from '../../src/cards/collections';
import { gCtx } from '../fixtures/gEra';
import { act, KG3, maker, pw, scene } from '../fixtures/gSets';
import { unitAt } from '../fixtures/scenario';

const reg = gCtx.registry;
const PR18 = reg.all().filter((d) => /^PR18-/.test(d.id));
const playable = PR18.filter((d) => !PENDING.includes(d.id));
const DP = maker('Dimension Police', ['G-BT07-006', 'G-BT07-018', 'G-BT07-035']);
const KG = maker('Kagero', []);

describe('PR18 is the G era promo collection', () => {
  it('26 cards: 23 in G-PR (9 vanillas), three pending in no format', () => {
    expect(PR18).toHaveLength(26);
    expect(PR18.filter((d) => d.set === PENDING_SET).map((d) => d.id)).toEqual([
      'PR18-0692',
      'PR18-0694',
      'PR18-0750',
    ]);
    for (const d of playable) {
      expect(d.set, d.id).toBe('G-PR');
      expect(G_ERA_FORMAT.legalSets).toContain(d.set);
    }
    expect(playable.filter((d) => d.abilities.length === 0)).toHaveLength(9);
  });

  it('the four heal triggers keep their G era text (the official text was updated later)', () => {
    for (const id of ['PR18-0737', 'PR18-0738', 'PR18-0739', 'PR18-0740']) {
      expect(reg.get(id).trigger, id).toBe('heal');
      expect(reg.get(id).abilities[0]!.kind).toBe('AUTO');
    }
  });

  it('the six 333-power Etranger grade 3s are vanillas', () => {
    for (const n of ['0707', '0708', '0709', '0710', '0711', '0712']) {
      const d = reg.get(`PR18-${n}`);
      expect([d.grade, d.power, d.abilities.length]).toEqual([3, 333, 0]);
    }
  });
});

describe('PR18 abilities', () => {
  it('PR18-0699 Cosmic Hero, Grandaider [GB1 ACT]: rest it and another rear-guard, vanguard +10000', () => {
    const s = scene(
      [DP, KG],
      { circles: { vanguard: 'PR18-0699', front_left: 'PR18-0699', back_left: 'PR18-0699' } },
      KG3,
      { at: 'main', faceUpG: 1 },
    );
    const vg = unitAt(s, 0, 'vanguard');
    const before = pw(s, vg);
    const r = act(s, 'front_left', { most: true })!;
    expect(pw(r.state, vg)).toBe(before + 10000);
  });
});

describe('every scripted PR18 card is named', () => {
  it.each(playable.filter((d) => d.abilities.length > 0).map((d) => [d.id, d.name] as const))(
    '%s %s has scripts',
    (id) => {
      expect(reg.get(id).abilities.length).toBeGreaterThan(0);
    },
  );
});
