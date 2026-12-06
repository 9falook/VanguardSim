/**
 * PR15: the official 【2015年度】PRカード list (owner 2026-11-30: the OG Expanded workbook's G era PR
 * cards); ids use the Japanese PR number. Every card is a G era promo, shown in the G-PR collection
 * (src/cards/collections.ts). Reprints in the list are recorded in the data file, not repeated here.
 * English text: the official English printings (PR/0xxxEN), archived pages where the official text
 * was later updated (D-034), and data/translations/unofficial.json for the nine Japanese-only cards
 * (names and texts from the owner's workbook, checked against the Japanese text).
 *
 * Not exact: Star-vader, Mulepton lets your opponent choose the open (RC) for the locked card (the
 * engine cannot hand the opponent a circle you chose; KNOWN_ISSUES).
 */
import data from '../../data/cards/PR15.json';
import translations from '../../data/translations/unofficial.json';
import { ab, type AbilityDefinition, type Cost, type Step } from '../engine';
import type { SetAbilities } from './load';
import type { SetFile } from './record';
import { gPerfectGuard } from './G-TD01';
import { allClans, opponentToBottom } from './gShapes';
import { lbAttackVanguard, soulNamedBonus } from './shapes';
import { BT01 } from './BT01';
import { BT04 } from './BT04';
import { BT16 } from './BT16';
import { G_BT01 } from './G-BT01';
import { G_BT03 } from './G-BT03';
import { G_CMB01 } from './G-CMB01';

const RECORDS = (data as SetFile).cards;
const UNOFFICIAL = (translations as { cards: Record<string, { text: string }> }).cards;
const textOf = (id: string): string => {
  const t = RECORDS.find((c) => c.id === id)?.en?.text || UNOFFICIAL[id]?.text;
  if (t === undefined) throw new Error(`PR15: no English text for ${id}`);
  return t;
};
const text = (id: string, n = 0): string => {
  const line = textOf(id).split('\n')[n];
  if (line === undefined) throw new Error(`PR15: no text line ${n} for ${id}`);
  return line;
};

const searchCall = (filter: Parameters<typeof ab.search>[1]): Step[] => [
  ab.search('c', filter),
  ab.superiorCall(ab.bound('c')),
  ab.shuffle(),
];
/** "[AUTO](VC):During your turn, when your G unit [Stride], choose one of your vanguards, and it gets [Power] +5000 until end of turn." */
const onStride5000 = (id: string, line: number): AbilityDefinition =>
  ab.auto({
    id: String(line + 1),
    zones: ['VC'],
    trigger: ab.strides(),
    triggerIf: ab.yourTurn(),
    effect: [ab.choose('v', ab.units('you', ['VC'])), ab.power(ab.bound('v'), 5000)],
    text: text(id, line),
  });
/** "[AUTO](VC)[GB1]:[Counter-Blast 1] When this unit's attack hits a vanguard, you may pay the cost. If you do, …" */
const gbHitCB1 = (id: string, effect: Step[]): AbilityDefinition =>
  ab.auto({
    id: '1',
    zones: ['VC'],
    generationBreak: 1,
    trigger: ab.attackHits('vanguard'),
    cost: [ab.counterBlast(1)],
    optional: true,
    effect,
    text: text(id, 0),
  });
/** "[AUTO][GB1]:[cost] When this unit is placed on (RC), you may pay the cost. If you do, …" */
const gbPlacedRC = (id: string, cost: Cost[], effect: Step[], from?: 'deck'): AbilityDefinition =>
  ab.auto({
    id: '1',
    zones: ['any'],
    generationBreak: 1,
    trigger: ab.placedOn('RC', 'self', from),
    ...(cost.length ? { cost, optional: true } : {}),
    effect,
    text: text(id, 0),
  });
/** "bind it face down (vanish delete)": the opponent chooses a card from their drop zone */
const vanishDelete: Step[] = [
  ab.choose('vd', ab.cards('opponent', ['drop']), 1, { chooser: 'opponent' }),
  ...ab.bindFaceDown(ab.bound('vd')),
];
/** "…choose one of your rear-guards, search your deck for up to n cards with the same card name as that unit, call them (to separate (RC)), shuffle your deck, and at the end of that turn, put the units called with this effect on the bottom of your deck" */
const copiesTillEnd = (n: number, maxGrade?: number): Step[] => [
  ab.choose(
    'r',
    ab.units('you', ['RC'], maxGrade === undefined ? {} : { grade: { max: maxGrade } }),
  ),
  ab.search('s', { sameNameAsBound: 'r' }, n),
  ab.superiorCall(ab.bound('s'), { separate: true }),
  ab.shuffle(),
  ab.atNextOn(
    ab.bound('s'),
    'end_phase',
    [ab.moveTo(ab.self(), 'deck_bottom')],
    'end_of_turn',
    'At the end of that turn, put this unit on the bottom of your deck.',
  ),
];
const GREION = 'Docking Deletor, Greion';
/** Fiercebau: "During your turn, if the number of rear-guards in your back row is one or less" */
const fewInBackRow = ab.all(ab.yourTurn(), ab.count(ab.units('you', ['back_RC']), { max: 1 }));
/**
 * A different card with the same text: its abilities (they do not mention their own card's name).
 * Not `sameAs`, which is for reprints of one card (cards:validate checks the names).
 */
const copy = (set: SetAbilities, id: string): AbilityDefinition[] => {
  const e = set[id];
  if (!Array.isArray(e)) throw new Error(`PR15: ${id} has no abilities of its own to copy`);
  return [...(e as AbilityDefinition[])];
};
const vanillaGuardToSoul = copy(BT01, 'BT01-073');

export const PR15: SetAbilities = {
  // Knight of Sincerity
  'PR15-0278': [
    gbHitCB1('PR15-0278', searchCall({ grade: { min: 2, max: 2 } })),
    onStride5000('PR15-0278', 1),
  ],
  // Desert Gunner, Shoran
  'PR15-0280': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: { on: 'put_into_bind', who: { owner: 'any' }, byYourEffect: true },
      effect: [ab.power(ab.self(), 3000)],
      text: text('PR15-0280', 0),
    }),
  ],
  // Divergence Dragon
  'PR15-0281': [gbHitCB1('PR15-0281', opponentToBottom(2)), onStride5000('PR15-0281', 1)],
  // Steam Soldier, Alu
  'PR15-0297': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.atStartOf('close_step'),
      triggerIf: ab.is(ab.self(), { boosting: true }),
      cost: [ab.discard(1)],
      optional: true,
      effect: [ab.draw(1)],
      text: text('PR15-0297', 0),
    }),
  ],
  // Coolgal
  'PR15-0298': [gbPlacedRC('PR15-0298', [], [ab.draw(1)], 'deck')],
  'PR15-0299': copy(G_BT01, 'G-BT01-054'), // Knight of Solemnity, Balberith
  // Stealth Fiend, Nyudo Cloud
  'PR15-0300': [
    ab.auto({
      id: '1',
      zones: ['VC'],
      generationBreak: 1,
      trigger: ab.atStartOf('main_phase'),
      effect: copiesTillEnd(1),
      text: text('PR15-0300', 0),
    }),
    ab.auto({
      id: '2',
      zones: ['any'],
      trigger: ab.placedOn('VC'),
      cost: [ab.counterBlast(1), ab.soulBlast(1)],
      optional: true,
      effect: copiesTillEnd(2, 2),
      text: text('PR15-0300', 1),
    }),
  ],
  // Dimensional Robo Operator, Yuka
  'PR15-0301': [
    gbPlacedRC(
      'PR15-0301',
      [],
      [
        ab.choose(
          'u',
          ab.units('you', ['VC', 'RC'], { nameIncludes: 'Dimensional Robo', excludeSelf: true }),
        ),
        ab.power(ab.bound('u'), 4000),
      ],
    ),
  ],
  // Blast Monk of the Thundering Foot
  'PR15-0302': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.attacks(),
      effect: [
        ab.choose('u', ab.cards('any', ['locked']), 1, {
          upTo: true,
          prompt: 'You may unlock a locked card',
        }),
        ab.if_(ab.exists(ab.bound('u')), [
          ab.unlock(ab.bound('u')),
          ab.power(ab.self(), 4000, 'end_of_battle'),
        ]),
      ],
      text: text('PR15-0302', 0),
    }),
  ],
  // Visionary Gemini
  'PR15-0303': [
    ab.auto({
      id: '1',
      zones: ['any'],
      generationBreak: 1,
      trigger: ab.placedOn('GC'),
      triggerIf: ab.exists(ab.units('you', ['VC'], { beingAttacked: true })),
      effect: [
        ab.if_(ab.soulCountAtLeast(6), [ab.shield(ab.self(), 5000, 'end_of_battle')]),
        ab.if_(ab.soulCountAtLeast(10), [ab.shield(ab.self(), 5000, 'end_of_battle')]),
      ],
      text: text('PR15-0303', 0),
    }),
  ],
  // Dark Knight, Grim Recruiter (G unit)
  'PR15-0304': [
    ab.auto({
      id: '1',
      zones: ['VC'],
      trigger: ab.attackHits('vanguard'),
      effect: searchCall({ grade: { max: 1 } }),
      text: text('PR15-0304', 1),
    }),
  ],
  'PR15-0308': copy(BT04, 'BT04-021'), // Demonic Beast, Degoru
  'PR15-0309': [], // Humanoid Magical Tool, Ago
  // Golden Knight, Garo Sho
  'PR15-0310': [
    lbAttackVanguard(text('PR15-0310', 0)),
    soulNamedBonus('Golden Knight, Garo', 1000, text('PR15-0310', 1)),
  ],
  'PR15-0311': copy(G_BT03, 'G-BT03-073'), // Sabmyu
  // Fiercebau
  'PR15-0312': [
    ab.cont({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      condition: fewInBackRow,
      effects: [ab.gets(ab.self(), 'power', 2000)],
      text: text('PR15-0312', 0),
    }),
    ab.auto({
      id: '2',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.attackHits('vanguard'),
      condition: fewInBackRow,
      effect: [ab.soulCharge(1), ...ab.counterCharge(1)],
      text: text('PR15-0312', 0),
    }),
  ],
  // Decipherer of Prohibited Books
  'PR15-0314': [gbPlacedRC('PR15-0314', [ab.counterBlast(1)], searchCall({ grade: { max: 0 } }))],
  // Fhamgal
  'PR15-0315': [
    gbPlacedRC(
      'PR15-0315',
      [],
      [
        ab.lookTop('l', 3),
        ab.choose('c', ab.bound('l'), 1, { upTo: true }),
        ab.superiorCall(ab.bound('c')),
        ab.shuffle(),
      ],
      'deck',
    ),
  ],
  // Lizard Soldier, Bellog
  'PR15-0316': [
    ab.auto({
      id: '1',
      zones: ['any'],
      generationBreak: 1,
      trigger: ab.placedOn('GC'),
      effect: [
        ab.choose('v', ab.units('you', ['VC'])),
        ab.grant(
          ab.bound('v'),
          ab.auto({
            id: 'bellog',
            zones: ['VC'],
            trigger: ab.atStartOf('close_step', 'opponent'),
            triggerIf: ab.all(ab.is(ab.self(), { beingAttacked: true }), ab.battleHit(false)),
            effect: [
              ab.choose('r', ab.units('opponent', ['RC'], { orientation: 'rest' })),
              ab.retire(ab.bound('r')),
            ],
            text: "[AUTO](VC):At the end of the battle that this unit was attacked, if the attack did not hit during that battle, choose one of your opponent's rear-guards at [Rest], and retire it.",
          }),
          'end_of_battle',
        ),
      ],
      text: text('PR15-0316', 0),
    }),
  ],
  // Flying Librarian
  'PR15-0319': [
    gbPlacedRC(
      'PR15-0319',
      [ab.counterBlast(1)],
      [
        ab.soulCharge(2),
        ab.if_(ab.soulCountAtLeast(6), [ab.draw(1)]),
        ab.if_(ab.soulCountAtLeast(10), ab.counterCharge(1)),
      ],
    ),
  ],
  'PR15-0320': [], // Mikazuki Munechika
  'PR15-0321': copy(G_CMB01, 'G-CMB01-031'), // Magical Yell, Nina
  // Medical Bomber Nurse
  'PR15-0322': [
    ab.auto({
      id: '1',
      zones: ['damage'],
      generationBreak: 1,
      trigger: ab.placedOn('RC', { owner: 'you', filter: { excludeSelf: true } }, 'damage'),
      cost: [ab.counterBlast(1)],
      optional: true,
      effect: [
        ab.topTo(1, 'damage'),
        ab.if_(ab.is(ab.self(), { faceUp: true }), [ab.superiorCall(ab.self())]),
      ],
      text: text('PR15-0322', 0),
    }),
  ],
  // Deity of Smithing, Hephaestus
  'PR15-0323': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.boosts(),
      effect: [ab.soulCharge(1)],
      text: text('PR15-0323', 0),
    }),
  ],
  'PR15-0324': copy(G_BT03, 'G-BT03-073'), // Cosmic Hero, Grandranger
  // Brasschain Dragon
  'PR15-0325': [
    ab.act({
      id: '1',
      zones: ['VC'],
      generationBreak: 1,
      cost: [ab.counterBlast(2)],
      effect: opponentToBottom(),
      text: text('PR15-0325', 0),
    }),
    ab.auto({
      id: '2',
      zones: ['VC'],
      trigger: ab.attacksVanguard(),
      effect: [ab.power(ab.self(), 2000, 'end_of_battle')],
      text: text('PR15-0325', 1),
    }),
  ],
  // Brillian Blister
  'PR15-0326': [
    ab.auto({
      id: '1',
      zones: ['any'],
      trigger: ab.placedOn('GC', 'self', 'hand'),
      effect: [
        ab.choose('v', ab.units('opponent', ['VC'])),
        ab.restrict(ab.bound('v'), 'cannot_stand', 'end_of_turn'),
      ],
      text: text('PR15-0326', 0),
    }),
  ],
  'PR15-0334': vanillaGuardToSoul, // Osaka Spokesman Lieutenant Governor Mozuyan
  // Light Elemental, Sunny
  'PR15-0335': [
    ab.auto({
      id: '2',
      zones: ['any'],
      trigger: { on: 'removed_for_g_assist', who: 'self' },
      effect: [ab.draw(1), ab.asOpponent([ab.draw(1)])],
      text: text('PR15-0335', 1),
    }),
    { ...gPerfectGuard(text('PR15-0335', 2)), id: '3' },
    allClans(text('PR15-0335', 3)),
  ],
  // Waving Deletor, Greidhol
  'PR15-0337': [
    ab.act({
      id: '1',
      zones: ['VC'],
      oncePerTurn: true,
      cost: [
        ab.soulBlast(1, { name: GREION }),
        ab.retireCost(ab.units('you', ['RC'], { nameIncludes: 'Deletor' })),
      ],
      effect: [ab.del(ab.units('opponent', ['VC'])), ...vanishDelete],
      text: text('PR15-0337', 0),
    }),
    ab.auto({
      id: '2',
      zones: ['VC'],
      trigger: ab.attackHits('vanguard'),
      cost: [ab.counterBlast(1)],
      optional: true,
      effect: [
        ab.lookTop('l', 5),
        ab.choose('g', ab.bound('l', { name: GREION }), 1, { upTo: true }),
        ab.moveTo(ab.bound('g'), 'soul'),
        ab.shuffle(),
        ab.choose('f', ab.units('opponent', ['front_RC'])),
        ab.retire(ab.bound('f')),
        ...vanishDelete,
      ],
      text: text('PR15-0337', 1),
    }),
  ],
  'PR15-0338': [], // Geisharaizer (draw trigger)
  // Blue Storm Battle Princess, Koralia
  'PR15-0343': [
    ab.auto({
      id: '1',
      zones: ['any'],
      trigger: ab.placedOn('RC'),
      cost: [ab.discard(1, { grade: { min: 3, max: 3 } })],
      optional: true,
      effect: [
        ab.search('m', { name: 'Blue Storm Dragon, Maelstrom' }),
        ab.reveal(ab.bound('m')),
        ab.toHand(ab.bound('m')),
        ab.shuffle(),
      ],
      text: text('PR15-0343', 0),
    }),
  ],
  // Daydream Tone, Arny
  'PR15-0344': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.attackHits('vanguard'),
      effect: ab.counterCharge(2),
      text: text('PR15-0344', 0),
    }),
  ],
  'PR15-0346': vanillaGuardToSoul, // A (Daily) Blue Vote! Vangaro
  'PR15-0352': vanillaGuardToSoul, // KIRIMI-chan.
  'PR15-0353': [], // Escort Ship "Izumo"
  // Interdimensional Dragon, Lost Age Dragon (G unit)
  'PR15-0354': [
    ab.auto({
      id: '1',
      zones: ['VC'],
      trigger: ab.attackHits('vanguard'),
      effect: opponentToBottom(),
      text: text('PR15-0354', 1),
    }),
  ],
  // Star-vader, Mulepton
  'PR15-0372': [
    ab.auto({
      id: '1',
      zones: ['any'],
      trigger: ab.placedOn('RC'),
      condition: ab.all(
        ab.vanguardIs({ nameIncludes: 'Star-vader' }),
        ab.exists(ab.cards('opponent', ['locked'])),
      ),
      cost: [ab.counterBlast(2, { nameIncludes: 'Star-vader' })],
      optional: true,
      effect: [
        ab.asOpponent([
          ab.choose('h', ab.cards('you', ['hand']), 1, {
            prompt: 'Choose a card from your hand to put on an open (RC) as a locked card',
          }),
          ab.superiorCall(ab.bound('h'), { open: true }),
          ab.lock(ab.bound('h')),
        ]),
      ],
      text: text('PR15-0372', 0),
    }),
  ],
  'PR15-0374': copy(BT16, 'BT16-049EN'), // Sage of Transition, Lyron
};
