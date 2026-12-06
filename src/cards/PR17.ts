/**
 * PR17: the official 【2017年度】PRカード list (owner 2026-11-30, OG Expanded workbook); ids use the
 * Japanese PR number. G era promos, shown in the G-PR collection (src/cards/collections.ts).
 * English: official English printings where they exist; the 42 Japanese-only cards use
 * data/translations/unofficial.json (the owner's workbook names, otherwise translated).
 *
 * needsReview (imported, in no format: PR-PENDING) where the engine cannot do the ability exactly:
 * Knight of Devotion, Jeanne (intercept from the back row, end-of-turn move); Dragwizard, Uscias
 * (power taken from a chosen drop-zone card); Battle Sister, Mont Blanc (a draw per different
 * grade); Messianic Lord Blaster (calls the drive-checked card and gains its original power);
 * Wandering Starhulk Ruler, Brandt (rewrites the opponent's trigger effects); Time-grasping Gearcat
 * (changes time leap); Masquerade Master, Harri and Pirate King of the Roseate Twilight, Nightrose
 * (variable-count calls); Knight of Trembling Prowess, Druis (grants Boost to rear-guards).
 */
import data from '../../data/cards/PR17.json';
import translations from '../../data/translations/unofficial.json';
import { ab, type AbilityDefinition, type CardFilter, type Condition } from '../engine';
import type { SetAbilities } from './load';
import type { SetFile } from './record';
import { BT16 } from './BT16';
import { PR15 } from './PR15';
import { PR16 } from './PR16';

const RECORDS = (data as SetFile).cards;
const UNOFFICIAL = (translations as { cards: Record<string, { text: string }> }).cards;
const textOf = (id: string): string => {
  const t = RECORDS.find((c) => c.id === id)?.en?.text || UNOFFICIAL[id]?.text;
  if (t === undefined) throw new Error(`PR17: no English text for ${id}`);
  return t;
};
const text = (id: string, n = 0): string => {
  const line = textOf(id).split('\n')[n];
  if (line === undefined) throw new Error(`PR17: no text line ${n} for ${id}`);
  return line;
};
const copy = (set: SetAbilities, id: string): AbilityDefinition[] => {
  const e = set[id];
  if (!Array.isArray(e)) throw new Error(`PR17: ${id} has no abilities of its own to copy`);
  return [...(e as AbilityDefinition[])];
};
const review = (why: string) => ({ needsReview: why });

const withAbility = (k: string): CardFilter => ({ abilityTextIncludes: k });
const unite: Condition = { cond: 'unite' };
const inHarmony: Condition = ab.is(ab.self(), { inHarmony: true });

/** The 30 Etranger vanillas (actors, collaborations). */
const VANILLAS = [
  '0585',
  '0587',
  '0592',
  '0593',
  '0594',
  '0595',
  '0596',
  '0597',
  '0598',
  '0599',
  '0600',
  '0601',
  '0602',
  '0603',
  '0606',
  '0607',
  '0608',
  '0609',
  '0612',
  '0613',
  '0675',
  '0676',
  '0677',
  '0678',
  '0679',
  '0680',
  '0681',
  '0682',
  '0683',
  '0684',
];

export const PR17: SetAbilities = {
  ...Object.fromEntries(VANILLAS.map((n) => [`PR17-${n}`, []])),
  // Hidden Edge Crow
  'PR17-0393': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.boosts(),
      condition: ab.compare(ab.units('you', ['RC']), '<', ab.units('opponent', ['RC'])),
      effect: [ab.power(ab.boostedUnit(), 4000, 'end_of_battle')],
      text: text('PR17-0393', 0),
    }),
  ],
  // Endless Flare Dragon
  'PR17-0395': [
    ab.auto({
      id: '1',
      zones: ['VC', 'RC'],
      trigger: ab.attacks(),
      cost: [ab.revealCost(ab.cards('you', ['hand'], { grade: { min: 3 }, race: 'Flame Dragon' }))],
      optional: true,
      effect: [ab.power(ab.self(), 3000, 'end_of_battle')],
      text: text('PR17-0395', 0),
    }),
  ],
  // Mini Recital, Nakuru
  'PR17-0443': [
    ab.harmonyKeyword(text('PR17-0443', 0)),
    ab.act({
      id: '2',
      zones: ['VC', 'RC'],
      requires: inHarmony,
      cost: [ab.counterBlast(1)],
      effect: [ab.power(ab.self(), 2000)],
      text: text('PR17-0443', 1),
    }),
  ],
  'PR17-0575': review(
    'Knight of Devotion, Jeanne: intercepting from the back row and the end-of-turn move to an open back-row (RC).',
  ),
  'PR17-0576': review(
    'Dragwizard, Uscias: "increase this unit\'s [Power] by the chosen card\'s [Power]" (a drop-zone card).',
  ),
  // Knight of Spring Sun, Conanus
  'PR17-0577': [
    ab.cont({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      condition: unite,
      effects: [
        ab.gets(ab.self(), 'power', 1000, ab.units('you', ['VC', 'RC'], withAbility('Unite'))),
      ],
      text: text('PR17-0577', 0),
    }),
  ],
  // Collision Dragon, Charging Pachycephalo
  'PR17-0578': [
    ab.engorgeKeyword(text('PR17-0578', 0)),
    ab.cont({
      id: '2',
      zones: ['RC'],
      condition: ab.is(ab.self(), { engorged: true }),
      effects: [ab.gets(ab.self(), 'power', 2000)],
      text: text('PR17-0578', 1),
    }),
    ab.auto({
      id: '3',
      zones: ['any'],
      trigger: { on: 'retired', who: 'self', byYou: true, causeFilter: { nameIncludes: 'Gaia' } },
      cost: [ab.soulBlast(1)],
      optional: true,
      effect: [ab.draw(1)],
      text: text('PR17-0578', 2),
    }),
  ],
  // Stealth Rogue of Concealment, Tanba
  'PR17-0579': [
    ab.auto({
      id: 'shadowstitch',
      zones: ['RC'],
      trigger: ab.atStartOf('close_step'),
      triggerIf: ab.all(
        ab.exists(ab.units('you', ['VC', 'RC'], { attacking: true })),
        ab.battleTarget(true),
      ),
      condition: ab.battleHit(false),
      cost: [ab.moveChosenCost(ab.cards('you', ['drop'], { trigger: 'none' }), 'deck_bottom')],
      optional: true,
      effect: [ab.power(ab.self(), 3000)],
      text: text('PR17-0579', 0),
    }),
  ],
  // Sprinkling Maiden, Starsha
  'PR17-0581': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      trigger: ab.placedOn('RC', {
        owner: 'you',
        filter: { sameNameAsSource: true, excludeSelf: true },
      }),
      cost: [ab.soulBlast(1), ab.restCost()],
      optional: true,
      effect: [
        ...ab.counterCharge(1),
        ab.choose('u', ab.units('you', ['VC', 'RC']), 2, { upTo: true }),
        ab.power(ab.bound('u'), 4000),
      ],
      text: text('PR17-0581', 0),
    }),
    ab.cont({
      id: '2',
      zones: ['RC'],
      generationBreak: 1,
      condition: ab.all(
        ab.any(
          ...(['front_left', 'front_right'] as const).map((c) => ab.is(ab.self(), { onCircle: c })),
        ),
        ab.vanguardIs({ nameIncludes: 'Ranunculus' }),
      ),
      effects: [ab.gets(ab.self(), 'power', 2000)],
      text: text('PR17-0581', 1),
    }),
  ],
  // Tapering Beaver
  'PR17-0582': [
    ab.cont({
      id: 'success',
      zones: ['RC'],
      effects: [{ ce: 'success', threshold: 20000 }],
      text: text('PR17-0582', 0),
    }),
    ab.auto({
      id: '2',
      zones: ['RC'],
      trigger: { on: 'becomes_successful', who: 'self' },
      cost: [ab.soulBlast(1)],
      optional: true,
      effect: [
        {
          op: 'modify',
          target: ab.self(),
          stat: 'power',
          amount: 0,
          duration: 'end_of_turn',
          byPowerOf: ab.self(),
        },
        ab.atNext(
          'end_phase',
          [ab.retire(ab.self())],
          'end_of_turn',
          'At the end of that turn, retire this unit.',
        ),
      ],
      text: text('PR17-0582', 1),
    }),
  ],
  // Sage of Plans, Mail
  'PR17-0583': [
    ab.act({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      cost: [ab.restCost(), ab.discard(1)],
      effect: [
        ab.choose('r', ab.units('you', ['RC'])),
        ab.power(ab.bound('r'), 4000),
        ab.grant(
          ab.bound('r'),
          ab.auto({
            id: 'mail_draw',
            zones: ['RC'],
            trigger: ab.atStartOf('end_phase'),
            effect: [ab.draw(1)],
            text: '[AUTO](RC):At the end of your turn, draw a card.',
          }),
        ),
      ],
      text: text('PR17-0583', 0),
    }),
  ],
  'PR17-0584': copy(PR15, 'PR15-0344'), // Knight of Blue Flash, Adolf
  // Knight of Bombardment, Dipatel
  'PR17-0588': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.attacksVanguard(),
      cost: [ab.counterBlast(1)],
      optional: true,
      effect: [ab.power(ab.self(), 5000, 'end_of_battle')],
      text: text('PR17-0588', 0),
    }),
  ],
  'PR17-0610': copy(PR16, 'PR16-0482'), // Widegal
  'PR17-0642': copy(BT16, 'BT16-049EN'), // Steam Scalar, Sin-magir
  // Sweetie Thirteen
  'PR17-0649': [
    ab.cont({
      id: '1',
      zones: ['VC', 'RC'],
      condition: ab.all({ cond: 'darkness' }, ab.yourTurn()),
      effects: [ab.gets(ab.self(), 'power', 1000, ab.cards('you', ['soul']))],
      text: text('PR17-0649', 0),
    }),
    ab.auto({
      id: '2',
      zones: ['RC'],
      trigger: ab.atStartOf('end_phase'),
      condition: ab.soulCountAtLeast(13),
      effect: [ab.retire(ab.self())],
      text: text('PR17-0649', 1),
    }),
  ],
  // Marine Athlete, Larraya
  'PR17-0650': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.attacksVanguard(),
      effect: [
        ab.power(ab.self(), 2000),
        ab.atNext(
          'end_phase',
          [ab.toHand(ab.self())],
          'end_of_turn',
          'At the end of that turn, return this unit to your hand.',
        ),
      ],
      text: text('PR17-0650', 0),
    }),
  ],
  'PR17-0651': review(
    'Battle Sister, Mont Blanc: "draw a card for each different grade among them" is not an engine step yet.',
  ),
  // Deimos Bear
  'PR17-0653': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.attacks({ owner: 'you', filter: { excludeSelf: true } }),
      cost: [ab.restCost(), ab.lockCost(ab.self())],
      optional: true,
      effect: [ab.power(ab.eventCard(), 5000, 'end_of_battle')],
      text: text('PR17-0653', 0),
    }),
  ],
  'PR17-0660': review(
    "Messianic Lord Blaster: calls the drive-checked card and gains that unit's original [Power].",
  ),
  'PR17-0661': review(
    "Wandering Starhulk Ruler, Brandt: changes the opponent's trigger effects for the battle.",
  ),
  'PR17-0662': review('Time-grasping Gearcat: changes how time leap calls and returns it.'),
  // Flame Chef, Dee
  'PR17-0663': [
    ab.auto({
      id: '1',
      zones: ['any'],
      generationBreak: 1,
      trigger: { on: 'retired', who: 'self', byYou: true },
      cost: [ab.counterBlast(1), ab.discard(1)],
      optional: true,
      effect: [ab.draw(1), ab.choose('r', ab.units('you', ['RC'])), ab.power(ab.bound('r'), 2000)],
      text: text('PR17-0663', 0),
    }),
  ],
  // Brisk Medical, Iruel
  'PR17-0668': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.attacks(),
      condition: ab.exists(ab.boostingUnit()),
      cost: [ab.counterBlast(1), ab.moveChosenCost(ab.cards('you', ['hand']), 'damage')],
      optional: true,
      effect: [ab.choose('d', ab.cards('you', ['damage'])), ab.toHand(ab.bound('d'))],
      text: text('PR17-0668', 0),
    }),
  ],
  // Blue Wave Soldier, Scope Sailor
  'PR17-0672': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.stands({ owner: 'you', filter: { isVanguard: true, nameIncludes: 'Blue Wave' } }),
      cost: [ab.soulBlast(1), ab.moveCost(ab.self(), 'hand')],
      optional: true,
      effect: [
        ab.choose('b', ab.units('you', ['VC', 'RC'], { nameIncludes: 'Blue Wave' })),
        ab.power(ab.bound('b'), 4000),
      ],
      text: text('PR17-0672', 0),
    }),
  ],
  // Brilliant Honey
  'PR17-0673': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.attacks(),
      cost: [ab.soulBlast(1)],
      optional: true,
      effect: [
        ab.power(
          ab.self(),
          2000,
          'end_of_battle',
          ab.units('you', ['RC'], { ...withAbility('Bloom'), excludeSelf: true }),
        ),
        ab.if_(
          ab.count(ab.units('you', ['RC'], withAbility('Bloom')), { min: 3 }),
          ab.counterCharge(1),
        ),
      ],
      text: text('PR17-0673', 0),
    }),
  ],
  'PR17-0685': review(
    'Masquerade Master, Harri: its Magia call of up to three units and the per-Harri bonus need checking against the engine.',
  ),
  'PR17-0686': review(
    'Pirate King of the Roseate Twilight, Nightrose: "up to the number of face up G zone cards +1" calls.',
  ),
  'PR17-0688': review(
    'Knight of Trembling Prowess, Druis: grants "Boost" to all other rear-guards.',
  ),
};
