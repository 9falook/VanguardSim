/**
 * PR16: the official 【2016年度】PRカード list (owner 2026-11-30, OG Expanded workbook); ids use the
 * Japanese PR number. G era promos, shown in the G-PR collection (src/cards/collections.ts).
 * English: official English printings (PR/0xxxEN) where they exist; the 24 Japanese-only cards use
 * data/translations/unofficial.json (the owner's workbook names and texts where it has them,
 * otherwise translated from the Japanese text).
 *
 * needsReview (abilities the engine cannot do exactly yet; not scripted rather than guessed): Duo
 * Absolute Sister, Meer; Cheerfully Etoile, Olyvia ("if all revealed cards have different names");
 * Excite Battle Sister, Gelato (look at as many cards as your units); Steam Maiden, Kullasina (both
 * fighters may return a card); Furyminute Dragon and Steam Soldier, Gigil (time leap onto this
 * unit's circle); Arc Saver Dragon (calls from four zones); Supreme Time Dragon, Altered Dragon (an
 * alternative Stride cost).
 */
import data from '../../data/cards/PR16.json';
import translations from '../../data/translations/unofficial.json';
import { ab, type AbilityDefinition, type CardFilter, type Condition, type Step } from '../engine';
import type { SetAbilities } from './load';
import type { SetFile } from './record';
import { BT01 } from './BT01';
import { BT05 } from './BT05';
import { G_BT03 } from './G-BT03';
import { allClans, gFaceUpAny } from './gShapes';

const RECORDS = (data as SetFile).cards;
const UNOFFICIAL = (translations as { cards: Record<string, { text: string }> }).cards;
const textOf = (id: string): string => {
  const t = RECORDS.find((c) => c.id === id)?.en?.text || UNOFFICIAL[id]?.text;
  if (t === undefined) throw new Error(`PR16: no English text for ${id}`);
  return t;
};
const text = (id: string, n = 0): string => {
  const line = textOf(id).split('\n')[n];
  if (line === undefined) throw new Error(`PR16: no text line ${n} for ${id}`);
  return line;
};
/** A different card with the same text (its abilities do not name their own card). */
const copy = (set: SetAbilities, id: string): AbilityDefinition[] => {
  const e = set[id];
  if (!Array.isArray(e)) throw new Error(`PR16: ${id} has no abilities of its own to copy`);
  return [...(e as AbilityDefinition[])];
};
const review = (why: string) => ({ needsReview: why });

// --- keywords (as in the G sets) ------------------------------------------------------------------
const withAbility = (k: string): CardFilter => ({ abilityTextIncludes: k });
const brave: Condition = ab.count(ab.cards('you', ['hand']), { max: 3 });
const unite: Condition = { cond: 'unite' };
const blazing: Condition = { cond: 'blazing' };
const inHarmony: Condition = ab.is(ab.self(), { inHarmony: true });
const ritual = (n: number): Condition =>
  ab.count(ab.cards('you', ['drop'], { grade: { min: 1, max: 1 } }), { min: n });
const wave = (min: number, max = 99): Condition => ({ cond: 'battle_number', range: { min, max } });
const darkDeviceAbility = withAbility('Dark Device');
const harmony = (id: string, line = 0): AbilityDefinition => ab.harmonyKeyword(text(id, line));
const blaze = (id: string, line = 0): AbilityDefinition =>
  ab.auto({
    id: 'blaze',
    zones: ['VC', 'RC'],
    trigger: ab.atStartOf('attack_step'),
    effect: [ab.blaze()],
    text: text(id, line),
  });
const hollow = (id: string, line: number): AbilityDefinition =>
  ab.auto({
    id: 'hollow',
    zones: ['any'],
    trigger: ab.placedOn('RC'),
    effect: [
      ab.may('Hollow this unit? (It is retired at the end of the turn.)', [ab.hollow(ab.self())]),
    ],
    text: text(id, line),
  });
/** The Bellog/Rulen gift: "[AUTO](VC):At the end of the battle that this unit was attacked, if the attack did not hit, choose one of your opponent's rear-guards at [Rest], and retire it." */
const retireRestedIfNotHit = (): AbilityDefinition =>
  ab.auto({
    id: 'not_hit_retire',
    zones: ['VC'],
    trigger: ab.atStartOf('close_step', 'opponent'),
    triggerIf: ab.all(ab.is(ab.self(), { beingAttacked: true }), ab.battleHit(false)),
    effect: [
      ab.choose('r', ab.units('opponent', ['RC'], { orientation: 'rest' })),
      ab.retire(ab.bound('r')),
    ],
    text: "[AUTO](VC):At the end of the battle that this unit was attacked, if the attack did not hit, choose one of your opponent's rear-guards at [Rest], and retire it.",
  });
const placedSoulCharge = (id: string, circles: ('VC' | 'RC')[]): AbilityDefinition =>
  ab.auto({
    id: '1',
    zones: ['any'],
    trigger: ab.placedOn(circles),
    effect: [ab.soulCharge(1)],
    text: text(id, 0),
  });
const atEndOfBattleToBottom = (who: ReturnType<typeof ab.self>): Step =>
  ab.atNextOn(
    who,
    'close_step',
    [ab.moveTo(ab.self(), 'deck_bottom')],
    'end_of_battle',
    'At the end of that battle, put this unit on the bottom of your deck.',
  );

export const PR16: SetAbilities = {
  // Chocolatier, Ronne
  'PR16-0369': [
    ab.auto({
      id: '1',
      zones: ['any'],
      trigger: { on: 'returned_to_hand', who: 'self' },
      condition: ab.vanguardIs({ clan: 'Bermuda Triangle' }),
      cost: [ab.counterBlast(1), ab.soulBlast(1)],
      optional: true,
      effect: [ab.draw(1)],
      text: text('PR16-0369', 0),
    }),
  ],
  // Cheer Girl, Lucy
  'PR16-0373': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.boosts({ ...withAbility('Charge'), isVanguard: false }),
      effect: [
        ab.power(ab.boostedUnit(), 5000, 'end_of_battle'),
        atEndOfBattleToBottom(ab.boostedUnit()),
      ],
      text: text('PR16-0373', 0),
    }),
  ],
  // Stealth Rogue of Running Off, Ichinose
  'PR16-0375': copy(G_BT03, 'G-BT03-073'),
  // Savage Foxy
  'PR16-0376': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.boosts(),
      condition: ab.compare(ab.units('you', ['RC']), '<', ab.units('opponent', ['RC'])),
      effect: [ab.power(ab.boostedUnit(), 2000, 'end_of_battle')],
      text: text('PR16-0376', 0),
    }),
  ],
  // Golden Dragon, Rising Shine Dragon (G unit)
  'PR16-0378': [
    ab.auto({
      id: '1',
      zones: ['VC'],
      trigger: ab.attackHits('vanguard'),
      cost: [ab.counterBlast(1), gFaceUpAny()],
      optional: true,
      effect: [
        ab.lookTop('look', 3),
        ab.choose('c', ab.bound('look'), 2, { upTo: true }),
        ab.superiorCall(ab.bound('c'), { separate: true }),
        ab.bottomInOrder(ab.bound('look', { zone: 'deck' })),
      ],
      text: text('PR16-0378', 1).slice(text('PR16-0378', 1).indexOf('[AUTO]')),
    }),
  ],
  // Dragon Knight, Rulen
  'PR16-0379': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.intercepts(),
      effect: [
        ab.choose('v', ab.units('you', ['VC'])),
        ab.grant(ab.bound('v'), retireRestedIfNotHit(), 'end_of_battle'),
      ],
      text: text('PR16-0379', 0),
    }),
  ],
  'PR16-0381': [], // Role of Aichi Sendou, Shunya Ohira
  'PR16-0382': [], // Role of Toshiki Kai, Kento
  'PR16-0383': [], // Role of Ren Suzugamori, Toshiyuki Someya
  'PR16-0384': [], // Role of Kourin Tatsunagi, Suzuko Mimori
  // Devildom Chemist
  'PR16-0388': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      trigger: ab.attacksVanguard(),
      cost: [ab.soulBlast(1)],
      optional: true,
      effect: [
        {
          op: 'modify',
          target: ab.self(),
          stat: 'power',
          amount: 0,
          duration: 'end_of_battle',
          byPowerOf: ab.self(),
        },
        atEndOfBattleToBottom(ab.self()),
      ],
      text: text('PR16-0388', 0),
    }),
  ],
  'PR16-0389': [], // Sanctuary Guard, DAIGO (G unit: Stride only)
  // Soniccgal
  'PR16-0394': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.atStartOf('end_phase'),
      condition: brave,
      cost: [ab.retireCost(ab.self())],
      optional: true,
      effect: [ab.draw(1), ...ab.counterCharge(2)],
      text: text('PR16-0394', 0),
    }),
  ],
  // Raven-haired Ezel
  'PR16-0396': [
    ab.auto({
      id: '1',
      zones: ['VC'],
      limitBreak: 5,
      trigger: {
        on: 'ridden',
        who: { owner: 'you', filter: { grade: { min: 3 }, nameIncludes: 'Ezel' } },
        bySelf: true,
      },
      effect: [
        ab.power(ab.self(), 10000),
        ab.grant(
          ab.self(),
          ab.cont({
            id: 'ezel_guard',
            zones: ['VC'],
            effects: [ab.forbidGuard('opponent', { notGrade: 1 })],
            text: 'Your opponent cannot call cards other than grade 1 from hand to (GC).',
          }),
          'end_of_turn',
        ),
      ],
      text: text('PR16-0396', 0),
    }),
  ],
  'PR16-0397': review(
    'Excite Battle Sister, Gelato: "look at the same number of cards as your Battle Sister units" (a variable look count).',
  ),
  'PR16-0400': review(
    'Duo Absolute Sister, Meer: return, search, then reveal three cards and compare their names.',
  ),
  // Dreaming Step, Shizuku
  'PR16-0401': [
    harmony('PR16-0401'),
    ab.auto({
      id: '2',
      zones: ['VC', 'RC'],
      trigger: ab.attacksVanguard(),
      cost: [ab.discard(1, { grade: { min: 3, max: 3 } })],
      optional: true,
      effect: [
        ab.power(ab.self(), 5000, 'end_of_battle'),
        ab.if_(inHarmony, [
          ab.lookTop('l', 5),
          ab.choose('g', ab.bound('l', { grade: { min: 3, max: 3 } }), 1, { upTo: true }),
          ab.reveal(ab.bound('g')),
          ab.toHand(ab.bound('g')),
          ab.shuffle(),
        ]),
      ],
      text: text('PR16-0401', 1),
    }),
  ],
  'PR16-0402': review(
    'Cheerfully Etoile, Olyvia: "if all the revealed cards have different card names" is not an engine condition yet.',
  ),
  // Dragon Dancer, Karin
  'PR16-0404': [
    blaze('PR16-0404', 0),
    ab.auto({
      id: '2',
      zones: ['RC'],
      trigger: ab.boosts(),
      condition: blazing,
      cost: [ab.soulBlast(1)],
      optional: true,
      effect: [ab.power(ab.boostedUnit(), 4000, 'end_of_battle')],
      text: text('PR16-0404', 1),
    }),
  ],
  // Zippy Zippy Worker
  'PR16-0432': [-1, 1].map((amount, i): AbilityDefinition =>
    ab.auto({
      id: String(i + 1),
      zones: ['any'],
      trigger: ab.placedOn('RC'),
      effect: [
        ab.may(`Have this unit get grade ${amount > 0 ? '+1' : '-1'} until end of turn?`, [
          { op: 'modify', target: ab.self(), stat: 'grade', amount, duration: 'end_of_turn' },
        ]),
      ],
      text: text('PR16-0432', i),
    }),
  ),
  'PR16-0433': review(
    'Steam Maiden, Kullasina: both fighters may return a card, and the Counter Charge needs both to have done it.',
  ),
  // Knight of Morning Sun, Edadus
  'PR16-0434': [
    ab.cont({
      id: '1',
      zones: ['RC'],
      condition: unite,
      effects: [ab.gets(ab.self(), 'power', 2000)],
      text: text('PR16-0434', 0),
    }),
  ],
  // Cosmic Hero, Grandlady
  'PR16-0438': [
    ab.act({
      id: '1',
      zones: ['RC'],
      cost: [ab.restCost()],
      effect: [
        ab.choose('v', ab.units('you', ['VC'])),
        ab.power(ab.bound('v'), 4000),
        ab.if_(ab.exists(ab.units('you', ['VC'], withAbility('Burst'))), [
          ab.choose('r', ab.units('you', ['RC'], { excludeSelf: true })),
          ab.power(ab.bound('r'), 4000),
        ]),
      ],
      text: text('PR16-0438', 0),
    }),
  ],
  // Eccentric Dissector
  'PR16-0439': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      trigger: ab.atStartOf('main_phase'),
      effect: [ab.may('[Soul-Charge 1]?', [ab.soulCharge(1)])],
      text: text('PR16-0439', 0),
    }),
  ],
  // Spacetime Colossus of Heavenly Thunder Impact (G unit)
  'PR16-0440': [
    ab.auto({
      id: '1',
      zones: ['any'],
      trigger: { on: 'put_into_gzone', who: 'self', from: 'VC' },
      cost: [ab.counterBlast(1)],
      optional: true,
      effect: [
        ab.choose('f', ab.cards('you', ['gzone'], { faceUp: true, excludeSelf: true }), 1, {
          upTo: true,
        }),
        { op: 'turn_face', target: ab.bound('f'), faceUp: false },
      ],
      text: text('PR16-0440', 1),
    }),
  ],
  // Wonder Frill, Nanoka
  'PR16-0441': [
    harmony('PR16-0441'),
    ab.auto({
      id: '2',
      zones: ['RC'],
      trigger: ab.attackHits('vanguard'),
      condition: inHarmony,
      effect: [
        ...ab.counterCharge(1),
        ab.may('Return this unit to your hand?', [ab.toHand(ab.self())]),
      ],
      text: text('PR16-0441', 1),
    }),
  ],
  // Steam Fighter, Mesh-he
  'PR16-0442': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      oncePerTurn: true,
      generationBreak: 1,
      trigger: {
        on: 'put_into_deck',
        who: { owner: 'opponent' },
        byYourEffect: true,
        otherCause: true,
      },
      cost: [ab.soulBlast(1)],
      optional: true,
      effect: ab.counterCharge(1),
      text: text('PR16-0442', 0),
    }),
  ],
  // Player of the Holy Harp, Nimane
  'PR16-0444': [
    ab.cont({
      id: '1',
      zones: ['GC'],
      condition: unite,
      effects: [ab.gets(ab.self(), 'shield', 5000)],
      text: text('PR16-0444', 0),
    }),
  ],
  // Resounding Koto Melody, Mikoto
  'PR16-0445': [
    ab.auto({
      id: '1',
      zones: ['any'],
      generationBreak: 1,
      trigger: ab.placedOn('RC'),
      effect: [
        ab.choose('h', ab.cards('you', ['hand'], { grade: { max: 1 } }), 1, { upTo: true }),
        ab.superiorCall(ab.bound('h'), { sameColumn: true }),
      ],
      text: text('PR16-0445', 0),
    }),
    ab.auto({
      id: '2',
      zones: ['any'],
      trigger: { on: 'returned_to_hand', who: 'self' },
      cost: [ab.counterBlast(1)],
      optional: true,
      effect: [ab.choose('b', ab.units('you', ['back_RC'])), ab.toHand(ab.bound('b'))],
      text: text('PR16-0445', 1),
    }),
  ],
  // Wind-slicing Stealth Rogue, Arashima
  'PR16-0446': [
    ab.auto({
      id: 'shadowstitch',
      zones: ['RC'],
      trigger: ab.atStartOf('close_step'),
      triggerIf: ab.all(ab.is(ab.self(), { attacking: true }), ab.battleTarget(true)),
      condition: ab.battleHit(false),
      cost: [ab.counterBlast(1), ab.soulBlast(1)],
      optional: true,
      effect: [ab.toHand(ab.self())],
      text: text('PR16-0446', 0),
    }),
  ],
  // Black-spotted Flash Gun, Papilrae
  'PR16-0447': [
    ab.auto({
      id: '1',
      zones: ['any'],
      trigger: ab.placedOn('RC'),
      effect: [
        ab.choose(
          'c',
          ab.units('you', ['VC', 'RC'], { sameColumnAsSource: true, excludeSelf: true }),
        ),
        ab.power(ab.bound('c'), 2000),
        ab.if_(ab.exists(ab.bound('c', darkDeviceAbility)), [
          ab.choose('u', ab.units('you', ['VC', 'RC'])),
          ab.power(ab.bound('u'), 2000),
        ]),
      ],
      text: text('PR16-0447', 0),
    }),
  ],
  // Thunder Elemental, Gororo (critical trigger)
  'PR16-0448': [
    ab.cont({
      id: '1',
      zones: ['hand'],
      generationBreak: 1,
      effects: [{ ce: 'stride_grade', amount: 2 }],
      text: text('PR16-0448', 0),
    }),
    ab.cont({
      id: '2',
      zones: ['hand'],
      condition: ab.count(ab.units('you', ['GC']), { max: 0 }),
      effects: [ab.forbidGuard('you', { isSource: true })],
      text: text('PR16-0448', 1),
    }),
    allClans(text('PR16-0448', 2)),
  ],
  // Stripping Shadow: +1000 for any unit from the soul, and another +1000 when the card whose effect
  // placed it has the magia ability (the "then" part, as a second trigger on the same event)
  'PR16-0477': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      trigger: ab.placedOn('RC', { owner: 'you', filter: { excludeSelf: true } }, 'soul'),
      effect: [ab.power(ab.self(), 1000)],
      text: text('PR16-0477', 0),
    }),
    ab.auto({
      id: '1b',
      zones: ['RC'],
      trigger: {
        on: 'placed',
        who: { owner: 'you', filter: { excludeSelf: true } },
        circle: 'RC',
        from: 'soul',
        causeFilter: withAbility('Magia'),
      },
      effect: [ab.power(ab.self(), 1000)],
      text: text('PR16-0477', 0),
    }),
  ],
  // Forbidden Evil Eye, Bran
  'PR16-0478': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.attackHits('vanguard'),
      cost: [ab.counterBlast(1)],
      optional: true,
      effect: [ab.draw(1)],
      text: text('PR16-0478', 0),
    }),
  ],
  'PR16-0479': review(
    "Furyminute Dragon: the time leap must call onto this unit's circle; the engine calls onto the bound unit's.",
  ),
  'PR16-0480': review(
    'Arc Saver Dragon: "up to one card each from your deck, soul, drop zone and damage zone, up to three" in one call.',
  ),
  // Mike the Shipwright
  'PR16-0481': [
    ab.deckLimit(16, text('PR16-0481', 0)),
    ab.act({
      id: '2',
      zones: ['VC', 'RC'],
      cost: [
        ab.moveChosenCost(
          ab.units('you', ['RC'], { name: 'Mike the Shipwright', excludeSelf: true }),
          'soul',
        ),
      ],
      effect: [
        {
          op: 'modify',
          target: ab.self(),
          stat: 'power',
          amount: 0,
          duration: 'end_of_turn',
          byPowerOf: ab.self(),
        },
      ],
      text: text('PR16-0481', 1),
    }),
  ],
  // Gadget Maiden Maki
  'PR16-0482': [placedSoulCharge('PR16-0482', ['VC', 'RC'])],
  'PR16-0486': review(
    "Steam Soldier, Gigil: the time leap must call onto this unit's circle; the engine calls onto the bound unit's.",
  ),
  // Dragwizard, Cian
  'PR16-0489': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.boosts(withAbility('Ritual')),
      condition: ritual(3),
      effect: [ab.power(ab.boostedUnit(), 2000, 'end_of_battle')],
      text: text('PR16-0489', 0),
    }),
  ],
  'PR16-0490': copy(BT01, 'BT01-073'), // Aisai-san
  'PR16-0491': copy(BT05, 'BT05-045'), // Aisai-chan
  // Knight of Red Flash, Ferdiad
  'PR16-0512': [
    ab.auto({
      id: '1',
      zones: ['any'],
      trigger: { on: 'retired', who: 'self', byYou: true },
      condition: ritual(3),
      effect: [ab.choose('u', ab.units('you', ['VC', 'RC'])), ab.power(ab.bound('u'), 5000)],
      text: text('PR16-0512', 0),
    }),
  ],
  // Demonic Sword Pirate, Dianne
  'PR16-0513': [
    ab.forerunner(),
    hollow('PR16-0513', 1),
    ab.auto({
      id: '3',
      zones: ['drop'],
      generationBreak: 1,
      trigger: ab.strides(),
      triggerIf: ab.yourTurn(),
      cost: [ab.counterBlast(1)],
      optional: true,
      effect: [
        ab.superiorCall(ab.self()),
        ab.grant(
          ab.self(),
          ab.cont({
            id: 'dianne',
            zones: ['RC'],
            condition: ab.all(ab.yourTurn(), ab.is(ab.self(), { hollowed: true })),
            effects: [ab.gets(ab.self(), 'power', 5000)],
            text: '[CONT]:During your turn, if this unit is hollowed, this unit gets [Power] +5000.',
          }),
          'end_of_turn',
        ),
      ],
      text: text('PR16-0513', 2),
    }),
  ],
  // Battle Siren, Pantea
  'PR16-0514': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.attacksVanguard(),
      condition: wave(1, 2),
      cost: [ab.counterBlast(1)],
      optional: true,
      effect: [ab.power(ab.self(), 5000)],
      text: text('PR16-0514', 0),
    }),
  ],
  'PR16-0521': review(
    'Supreme Time Dragon, Altered Dragon: its alternative Stride cost (Counter Blast 1 and binding a card) is not supported.',
  ),
  // Catharsis Vivid
  'PR16-0525': [
    ab.cont({
      id: '1',
      zones: ['RC'],
      condition: brave,
      effects: [ab.gets(ab.self(), 'power', 2000)],
      text: text('PR16-0525', 0),
    }),
    ab.auto({
      id: '2',
      zones: ['GC'],
      trigger: ab.intercepts(),
      condition: brave,
      cost: [ab.soulBlast(1)],
      optional: true,
      effect: [ab.shield(ab.self(), 5000, 'end_of_battle')],
      text: text('PR16-0525', 0),
    }),
  ],
  // Black Mixer, Hiniel
  'PR16-0526': [
    ab.auto({
      id: '1',
      zones: ['any'],
      trigger: ab.placedOn('GC', 'self', 'hand'),
      condition: ab.compare(ab.cards('you', ['damage']), '>=', ab.cards('opponent', ['damage'])),
      cost: [ab.counterBlast(1), ab.soulBlast(1)],
      optional: true,
      effect: ab.rescue(1),
      text: text('PR16-0526', 0),
    }),
  ],
};
