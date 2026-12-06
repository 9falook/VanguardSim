/**
 * OU, Original Era Usable (six-workstream brief W1, W2; docs/design/SIX_WORKSTREAMS_AUDIT.md):
 * the list, the blocker check, and the three formats' deck validation.
 */
import { describe, expect, it } from 'vitest';
import { BasicController } from '../../src/ai/basicController';
import { cardRegistry } from '../../src/cards';
import { STARTER_DECKS } from '../../src/decks/starters';
import {
  EARLY_BT01_BT17_FORMAT,
  EARLY_VANGUARD_RULES,
  G_ERA_FORMAT,
  OU_LIST,
  PLAY_FORMATS,
  originalExpandedFormat,
  ouApproved,
  ouBlockers,
  parseOuList,
  validateDeck,
  type DeckList,
  type EngineContext,
} from '../../src/engine';
import { runMatch } from '../../src/sim/runMatch';

const registry = cardRegistry();
const OU_CARD = 'G-BT04-020'; // Maiden of Rambling Rose: no G mechanics (proposed in list v1.0)

/** A legal Original Era deck with one non-trigger card swapped for `id`. */
function withCard(id: string): DeckList {
  const deck = STARTER_DECKS[0]!.deck;
  const i = deck.cards.findIndex(
    (c) =>
      c !== deck.firstVanguard && registry.get(c).trigger === null && registry.get(c).grade === 3,
  );
  const cards = [...deck.cards];
  cards[i] = id;
  return { ...deck, cards };
}

describe('the OU list', () => {
  // v1.2 (owner 2026-11-30, OG_Expanded_Era_Consolidated_Card_Pool.xlsx): every "Yes" / "Auto
  // Included" card that is in the game is approved; the "No" cards Claude reviewed are proposed or
  // rejected (never legal until the owner approves); the held cards stay held.
  it('v1.2/v1.3: the workbook pool is approved, six cards are held, reviewed "No" cards are not legal', () => {
    expect(OU_LIST.version).toBe('1.3');
    const approved = ouApproved();
    // v1.3 (2026-11-30): + the workbook's Yes cards imported with PR15-PR18, + the owner's go-ahead
    // for Claude's Include picks (Aethonic, Paccgal, Training Therapist, Nina)
    expect(approved).toHaveLength(377);
    expect(approved.filter((id) => id.startsWith('G-BT01-'))).toHaveLength(43);
    // the brief's examples: two are in the workbook's pool now; Vollmond stays proposed
    expect(approved).toEqual(expect.arrayContaining(['G-BT04-020', 'G-BT03-001']));
    const status = (id: string) => OU_LIST.cards.find((c) => c.id === id)?.status;
    expect(status('G-BT10-022')).toBe('proposed');
    // the owner said No: Claude recommends some, but none is legal without the owner's approval
    for (const id of ['G-CMB01-031', 'G-BT01-031', 'G-BT06-076', 'PR15-0321'])
      expect(approved).toContain(id);
    for (const id of ['G-BT05-051', 'G-BT05-072', 'G-BT02-102', 'G-BT02-014'])
      expect(approved).not.toContain(id);
    expect(status('G-BT02-014')).toBe('rejected');
    // Witch / Liberator count cards on (VC) as a G unit's heart: blocked, left for the owner
    for (const id of ['G-FC02-028', 'G-FC02-029']) expect(status(id)).toBe('proposed');
    const held = ['G-BT01-011', 'G-BT01-013', 'G-BT01-016', 'G-BT01-018', 'G-BT01-021'];
    // Aethonic (G-BT01-031) was approved on 2026-11-30; Anna stays held
    held.push('G-BT01-074');
    expect(OU_LIST.cards.filter((c) => c.status === 'held').map((c) => c.id)).toEqual(held);
    for (const id of held) expect(approved).not.toContain(id);
    expect(ouApproved(OU_LIST, { includeHeld: true })).toEqual(
      expect.arrayContaining([...approved, ...held]),
    );
  });

  it('every approved card exists and needs no G era rule', () => {
    for (const id of ouApproved()) {
      expect(registry.has(id), id).toBe(true);
      expect(ouBlockers(registry.get(id)), id).toEqual([]);
    }
  });

  it('reads a damaged list safely: bad entries and duplicates are dropped', () => {
    const l = parseOuList({
      version: '2.0',
      cards: [
        { id: 'A', status: 'approved' },
        { id: 'A', status: 'rejected' },
        { id: 'B', status: 'maybe' },
        { status: 'approved' },
      ],
    });
    expect(l.cards).toEqual([{ id: 'A', status: 'approved', since: '2.0' }]);
  });
});

describe('cards that need G era rules are never OU', () => {
  it('flags G units, Stride and Generation Break', () => {
    const all = registry.all();
    const gUnit = all.find((d) => d.cardType === 'g_unit')!;
    expect(ouBlockers(gUnit)).toContain('it is a G unit');
    const gb = all.find((d) => JSON.stringify(d.abilities).includes('"generationBreak"'))!;
    expect(ouBlockers(gb).join(' ')).toMatch(/Generation Break/);
  });

  it('finds nothing in an Original Era card or the brief example Maiden of Rambling Rose', () => {
    expect(ouBlockers(registry.get('BT01-001'))).toEqual([]);
    expect(ouBlockers(registry.get(OU_CARD))).toEqual([]);
  });
});

describe('formats', () => {
  const expanded = originalExpandedFormat([OU_CARD], 'test');

  it('Original Era — Strict refuses a G era card and says where it would be legal', () => {
    const issues = validateDeck(withCard(OU_CARD), registry, EARLY_BT01_BT17_FORMAT);
    expect(issues.map((i) => i.code)).toEqual(['ILLEGAL_SET']);
    expect(issues[0]!.message).toMatch(/G era card: not legal in Original Era — Strict/);
    expect(issues[0]!.message).toMatch(/Original Era — Expanded/);
  });

  it('Original Era — Expanded allows an approved OU card, nothing else from the G era', () => {
    expect(validateDeck(withCard(OU_CARD), registry, expanded)).toEqual([]);
    const other = registry.all().find((d) => d.set === 'G-BT01' && d.cardType === 'normal_unit')!;
    const issues = validateDeck(withCard(other.id), registry, expanded);
    expect(issues.map((i) => i.code)).toEqual(['NOT_ON_OU_LIST']);
    expect(issues[0]!.message).toMatch(/not approved on the OU list vtest/);
  });

  it('the G Era is unchanged by the OU list, and Original Era decks stay legal everywhere', () => {
    expect(validateDeck(withCard(OU_CARD), registry, G_ERA_FORMAT)).toEqual([]);
    const plain = STARTER_DECKS[0]!.deck;
    for (const f of [EARLY_BT01_BT17_FORMAT, expanded, G_ERA_FORMAT])
      expect(validateDeck(plain, registry, f)).toEqual([]);
  });

  it('the three play formats: two with the Original Era rules, one with the G era rules', () => {
    expect(PLAY_FORMATS.classic.label).toBe('Original Era — Strict');
    expect(PLAY_FORMATS.classic_ou.label).toBe('Original Era — Expanded');
    expect(PLAY_FORMATS.g.label).toBe('G Era');
    expect(PLAY_FORMATS.classic_ou.ruleset).toBe(PLAY_FORMATS.classic.ruleset);
    expect(PLAY_FORMATS.classic_ou.format.ouListVersion).toBe(OU_LIST.version);
  });

  it('an OU card plays a whole game under the Original Era rules', () => {
    const c: EngineContext = { registry, ruleset: EARLY_VANGUARD_RULES, format: expanded };
    const deck = withCard(OU_CARD);
    const r = runMatch({ seed: 3, decks: [deck, deck] }, c, [
      new BasicController(c),
      new BasicController(c),
    ]);
    expect(r.truncated).toBe(false);
    expect(r.finalState.status).toBe('finished');
  });
});
