/**
 * PR18: the official 【2018年度】PRカード list (owner 2026-11-30, OG Expanded workbook); ids use the
 * Japanese PR number. G era promos, shown in the G-PR collection (src/cards/collections.ts).
 * English: official English printings (archived G era text where the official text was later
 * updated, D-034); the 20 Japanese-only cards use data/translations/unofficial.json.
 * G guardians are called by the rules ([G Guardian] in the card text); only their [AUTO] is here.
 *
 * needsReview (imported, in no format: PR-PENDING): Esteemed Champion ("doubled when it stands due
 * to your card's effect"), Pulsar, Poppins Pony (its put-into-deck trigger from three places), Bear
 * Clock (an alternative G guardian cost).
 */
import data from '../../data/cards/PR18.json';
import translations from '../../data/translations/unofficial.json';
import { ab, type AbilityDefinition, type Step } from '../engine';
import type { SetAbilities } from './load';
import type { SetFile } from './record';
import { G_BT14 } from './G-BT14';
import { revelation } from './G-BT11';

const RECORDS = (data as SetFile).cards;
const UNOFFICIAL = (translations as { cards: Record<string, { text: string }> }).cards;
const textOf = (id: string): string => {
  const t = RECORDS.find((c) => c.id === id)?.en?.text || UNOFFICIAL[id]?.text;
  if (t === undefined) throw new Error(`PR18: no English text for ${id}`);
  return t;
};
const text = (id: string, n = 0): string => {
  const line = textOf(id).split('\n')[n];
  if (line === undefined) throw new Error(`PR18: no text line ${n} for ${id}`);
  return line;
};
const copy = (set: SetAbilities, id: string): AbilityDefinition[] => {
  const e = set[id];
  if (!Array.isArray(e)) throw new Error(`PR18: ${id} has no abilities of its own to copy`);
  return [...(e as AbilityDefinition[])];
};
const review = (why: string) => ({ needsReview: why });
/** "[AUTO](GC):When placed, …" of a G guardian */
const gGuardianPlaced = (id: string, effect: Step[]): AbilityDefinition =>
  ab.auto({ id: '1', zones: ['any'], trigger: ab.placedOn('GC'), effect, text: text(id, 1) });
/** The heal triggers: "When this card is discarded from hand for the cost of calling a [G Guardian], [bind it & another heal from the drop zone] and Counter Charge 1 or Soul Charge 1" (as G-BT14). */
const gGuardianHeal = (id: string): AbilityDefinition[] =>
  copy(G_BT14, 'G-BT14-016').map((a) => ({ ...a, text: text(id, 0) }));
const VANILLAS = ['0701', '0707', '0708', '0709', '0710', '0711', '0712', '0714', '0715'];

export const PR18: SetAbilities = {
  ...Object.fromEntries(VANILLAS.map((n) => [`PR18-${n}`, []])),
  // Stealth Beast, Musou Byakko
  'PR18-0691': [
    ab.auto({
      id: '1',
      zones: ['any'],
      trigger: ab.placedOn(['VC', 'RC']),
      cost: [ab.counterBlast(1), ab.soulBlast(1)],
      optional: true,
      effect: [
        ab.lookTop('l', 7),
        ab.choose('d', ab.bound('l', { abilityTextIncludes: 'Dominate' }), 1, { upTo: true }),
        ab.reveal(ab.bound('d')),
        ab.toHand(ab.bound('d')),
        ab.shuffle(),
      ],
      text: text('PR18-0691', 0),
    }),
    ab.auto({
      id: '2',
      zones: ['RC'],
      generationBreak: 1,
      trigger: ab.attacksVanguard(),
      condition: ab.compare(ab.cards('you', ['hand']), '>', ab.cards('opponent', ['hand'])),
      effect: [ab.power(ab.self(), 3000, 'end_of_battle')],
      text: text('PR18-0691', 1),
    }),
  ],
  'PR18-0692': review(
    'Esteemed Champion: "when this unit [Stand] due to your card\'s effect, its [Power] is doubled".',
  ),
  'PR18-0694': review(
    'Pulsar, Poppins Pony: "retired from (GC), or put from (RC) or drop zone into your deck" as one trigger.',
  ),
  // Cosmic Hero, Grandaider
  'PR18-0699': [
    ab.act({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      cost: [ab.restCost(), ab.restChosenCost(ab.units('you', ['RC'], { excludeSelf: true }))],
      effect: [ab.choose('v', ab.units('you', ['VC'])), ab.power(ab.bound('v'), 10000)],
      text: text('PR18-0699', 0),
    }),
  ],
  // Morning Timer
  'PR18-0702': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      trigger: ab.atStartOf('battle_phase'),
      cost: [ab.retireCost(ab.self())],
      optional: true,
      effect: [ab.stand(ab.units('you', ['RC']))],
      text: text('PR18-0702', 0),
    }),
  ],
  // Imbrium Dragon
  'PR18-0703': [
    ab.cont({
      id: '1',
      zones: ['RC'],
      generationBreak: 1,
      condition: ab.all(ab.yourTurn(), ab.count(ab.units('opponent', ['RC']), { max: 0 })),
      effects: [ab.gets(ab.self(), 'power', 10000)],
      text: text('PR18-0703', 0),
    }),
  ],
  // Chouchou, Parral
  'PR18-0704': [
    ab.auto({
      id: '1',
      zones: ['VC', 'RC'],
      oncePerTurn: true,
      trigger: ab.attacksVanguard(),
      cost: [ab.counterBlast(1)],
      optional: true,
      effect: [
        ab.choose('m', ab.units('you', ['RC'], { excludeSelf: true })),
        ab.toHand(ab.bound('m')),
        ab.choose('o', ab.units('opponent', ['RC'])),
        ab.toHand(ab.bound('o')),
      ],
      text: text('PR18-0704', 0),
    }),
  ],
  // Chouchou, Alim
  'PR18-0705': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      oncePerTurn: true,
      generationBreak: 1,
      trigger: {
        on: 'put_into_deck',
        who: { owner: 'you', filter: { excludeSelf: true, isVanguard: false } },
        byYourEffect: true,
      },
      cost: [ab.soulBlast(1)],
      optional: true,
      effect: ab.counterCharge(1),
      text: text('PR18-0705', 0),
    }),
  ],
  // Chouchou, Nanane
  'PR18-0706': [
    ab.auto({
      id: '1',
      zones: ['RC'],
      oncePerTurn: true,
      trigger: {
        on: 'put_into_deck',
        who: { owner: 'you', filter: { excludeSelf: true, isVanguard: false } },
      },
      effect: [ab.power(ab.self(), 3000)],
      text: text('PR18-0706', 0),
    }),
  ],
  // Felicitate Taro
  'PR18-0713': [
    revelation(text('PR18-0713', 0), ['RC']),
    ab.act({
      id: '2',
      zones: ['RC'],
      cost: [ab.counterBlast(1), ab.moveCost(ab.self(), 'deck_bottom')],
      effect: [
        ab.lookTop('t', 1),
        ab.may('Put that card into your soul? (No: it stays on top of your deck)', [
          ab.moveTo(ab.bound('t'), 'soul'),
        ]),
        ab.choose('u', ab.units('you', ['VC', 'RC'])),
        ab.power(ab.bound('u'), 5000),
      ],
      text: text('PR18-0713', 1),
    }),
  ],
  'PR18-0737': gGuardianHeal('PR18-0737'), // Battle Sister, Polvoron
  'PR18-0738': gGuardianHeal('PR18-0738'), // Fertility Eradicator, Youki
  'PR18-0739': gGuardianHeal('PR18-0739'), // Hopping Balloon
  'PR18-0740': gGuardianHeal('PR18-0740'), // Dewey the Ghostie
  // Cymbal Monkey (G guardian)
  'PR18-0749': [
    gGuardianPlaced('PR18-0749', [
      ab.power(ab.units('any', ['VC', 'RC', 'GC'], { excludeSelf: true }), -5000),
    ]),
  ],
  'PR18-0750': review(
    'Bear Clock: its alternative G guardian cost (binding rear-guards) is not supported.',
  ),
  // Ravenous Demonic Stealth Beast, Mouth (G guardian)
  'PR18-0751': [
    gGuardianPlaced('PR18-0751', [
      ab.if_(ab.count(ab.cards('you', ['hand']), { max: 2 }), [
        ab.shield(ab.self(), 15000, 'end_of_battle'),
      ]),
    ]),
  ],
};
