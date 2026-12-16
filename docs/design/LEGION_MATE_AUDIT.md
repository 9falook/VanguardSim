# Legion Mate audit (2026-12-15)

Owner's brief: abilities of a Legion Mate did not work while it was in Legion. List every possible
mate with `npx tsx scripts/cards/legionMates.ts`.

## Root causes

1. **Only the Legion Leader was the attacking unit.** The battle stored the mate only to add its power.
   Triggers ("attacks", "attack hits", "boosts …"), the "is attacking" check and the attack
   restrictions compared with the leader. The rules say "both of them become the attacking unit"
   (CR 1.36 10.1.24.5, CR 1.48.1 10.25.5). The End, Trailing Rose and the Vermillion bug of
   2026-12-11 share this cause; Vermillion's fix had covered attack shapes only.
2. **Delayed Legion recorded only Seek Mate's legions** (separate bug). Thing Saver's second skill
   legions by its own effect, so the record still named the old leader and the new mate stayed.
3. **Guilt Digger searched for the wrong card** (separate bug): one that can Legion with the G unit.

## The rule in the engine

`attackersOf(battle)` (state/types.ts) is the one definition: leader, then mate. Each card keeps its own
identity: an ability triggers with the card that has it as its source and only if its printed
conditions hold. Leader only: drive checks, critical, the summed power, being attacked.

| Type                                             | Status                                                                      |
| ------------------------------------------------ | --------------------------------------------------------------------------- |
| A. Attack abilities                              | fixed; also "when your X attacks" and boosters that look for X              |
| B. On-hit abilities                              | fixed, including abilities given to the mate for the turn                   |
| C. Placed on (VC)                                | already worked                                                              |
| D. Name, clan and grade checks on your vanguards | already looked at both cards; the attacking / boosted unit checks are fixed |
| E. "The battle that this unit attacked"          | fixed                                                                       |
| E. Standing                                      | already worked: standing one card stands both                               |

## The owner's list

| Card                                 | Ability that matters                           | Status                                                                    |
| ------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------- |
| Dragonic Kaiser Vermillion           | [ACT] battles the whole front row              | Confirmed working (fix of 2026-12-11 kept)                                |
| Dragonic Overlord the End            | on hit: [Stand]                                | Confirmed fixed                                                           |
| Maiden of Trailing Rose              | on hitting a vanguard: call up to two          | Confirmed fixed                                                           |
| Top Idol, Riviere                    | on hitting a vanguard: three rear-guards +5000 | Confirmed fixed                                                           |
| CEO Amaterasu                        | on hit: draw up to five                        | Confirmed fixed                                                           |
| Thundering Ripple, Genovious         | end of its battle: [Stand] rear-guards         | Confirmed fixed                                                           |
| Demon World Marquis, Amon            | [ACT](VC)                                      | Confirmed working                                                         |
| Galactic Beast, Zeal                 | [ACT](VC)                                      | Confirmed working                                                         |
| Covert Demonic Dragon, Magatsu Storm | [ACT](VC)                                      | Confirmed working                                                         |
| Great Daiyusha                       | [CONT](VC) +2000 / critical +1                 | Confirmed working: the power counts, the critical does not (CR 10.1.24.6) |
| Blaster Blade                        | placed on (VC): retire                         | Confirmed working                                                         |
| Witch of Aster, Star                 | placed on (VC) or (RC)                         | Confirmed working                                                         |
| Blaster Blade Seeker                 | placed on (RC) only                            | Not applicable: no ability that works on (VC)                             |

Tests: tests/abilities/legionMate.test.ts, tests/abilities/delayedLegionAgain.test.ts; Vermillion in
tests/cards/G-BT02.test.ts and BT06.test.ts.

Two mates are not in the game: Psychic of Dust, Izaya and Shura Stealth Dragon, Daranicongo.
