/**
 * Cards shown in another collection than the product their data file comes from (prompt pack
 * 2026-11-15, 3.4). The card keeps its id (and so its card art and every saved deck entry); only
 * its `set`, which decides format legality and the set filters, changes.
 *
 * G-PR: G era promotional cards. The five 2014 PR cards with [Generation Break] (PR/0265, 0269,
 * 0270, 0272, 0273, checked against the official 【2014年度】 PR list text) were dead cards in the
 * Original Era (no G zone, UNRESOLVED_RULINGS); they belong with the G era.
 */
export const G_PROMO_SET = 'G-PR';

export const COLLECTION_OF: Readonly<Record<string, string>> = {
  'PR14-0265': G_PROMO_SET, // Extreme Leader, Raybird
  'PR14-0269': G_PROMO_SET, // Sanctuary Guard Guarantee
  'PR14-0270': G_PROMO_SET, // Magical Gambler
  'PR14-0272': G_PROMO_SET, // Hydro Lance, Tzanis
  'PR14-0273': G_PROMO_SET, // Label Pangolin
};

/**
 * The yearly PR lists of the G era (official 【2015年度】-【2018年度】PRカード, imported as PR15-PR18,
 * owner 2026-11-30): every card on them is a G era promo, shown in the G-PR collection.
 */
export const G_ERA_PR_LISTS: readonly string[] = ['PR15', 'PR16', 'PR17', 'PR18'];

/**
 * Imported but not playable yet: their scripts are `needsReview` (an ability the engine cannot do
 * exactly), so they are in no format until they are scripted (never a card with abilities missing).
 */
export const PENDING_SET = 'PR-PENDING';
export const PENDING: readonly string[] = [
  'PR16-0397', // Excite Battle Sister, Gelato
  'PR16-0400', // Duo Absolute Sister, Meer
  'PR16-0402', // Cheerfully Etoile, Olyvia
  'PR16-0433', // Steam Maiden, Kullasina
  'PR16-0479', // Furyminute Dragon
  'PR16-0480', // Arc Saver Dragon
  'PR16-0486', // Steam Soldier, Gigil
  'PR16-0521', // Supreme Time Dragon, Altered Dragon
  'PR17-0575', // Knight of Devotion, Jeanne
  'PR17-0576', // Dragwizard, Uscias
  'PR17-0651', // Battle Sister, Mont Blanc
  'PR17-0660', // Messianic Lord Blaster
  'PR17-0661', // Wandering Starhulk Ruler, Brandt
  'PR17-0662', // Time-grasping Gearcat
  'PR17-0685', // Masquerade Master, Harri
  'PR17-0686', // Pirate King of the Roseate Twilight, Nightrose
  'PR17-0688', // Knight of Trembling Prowess, Druis
  'PR18-0692', // Esteemed Champion
  'PR18-0694', // Pulsar, Poppins Pony
  'PR18-0750', // Bear Clock
];

/** The collection a card is shown in: its own set unless moved above. */
export const collectionOf = (id: string, set: string): string =>
  COLLECTION_OF[id] ??
  (PENDING.includes(id) ? PENDING_SET : G_ERA_PR_LISTS.includes(set) ? G_PROMO_SET : set);
