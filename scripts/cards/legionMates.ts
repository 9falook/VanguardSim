/**
 * Every card that some Seek Mate can name (a possible Legion Mate), with its abilities sorted by
 * how they depend on the legion's attack: `npx tsx scripts/cards/legionMates.ts [--json]`.
 * Used for docs/design/LEGION_MATE_AUDIT.md.
 */
import { cardRegistry, SETS } from '../../src/cards';
import type { AbilityDefinition } from '../../src/engine';

const registry = cardRegistry();
const defs = SETS.flatMap((s) => s.file.cards.map((c) => c.id))
  .filter((id) => registry.has(id))
  .map((id) => registry.get(id));

const leaders = new Map<string, Set<string>>(); // mate name -> leader names
for (const d of defs)
  for (const a of d.abilities)
    if (a.kind === 'ACT')
      for (const step of a.effect)
        if (step.op === 'search' && step.as === '__seek_mate')
          for (const n of step.filter.nameIn ?? [])
            leaders.set(n, (leaders.get(n) ?? new Set()).add(d.name));

const has = (a: unknown, re: RegExp) => re.test(JSON.stringify(a));
const self = (a: AbilityDefinition) => a.kind === 'AUTO' && has(a.trigger, /"who":"self"/);
function classify(a: AbilityDefinition): string {
  if (!a.zones.some((z) => z === 'VC' || z === 'any')) return '-';
  if (a.kind === 'AUTO') {
    const on = a.trigger.on;
    const who = self(a) ? 'self' : 'other';
    if (on === 'attacks' || on === 'boosted') return `A attack (${on}, ${who})`;
    if (on === 'attack_hits') return `B hit (${who})`;
    if (on === 'placed') return has(a.trigger, /VC/) ? 'C placed on VC' : '-';
    if (on === 'check_reveals') return `E ${on} (${who})`;
    if (has([a.triggerIf, a.condition], /"attacking"|"role"/)) return `E ${on} + attacking`;
    return `other ${on}`;
  }
  if (has(a, /"attacking"|"role":"(attacker|boosted)"/)) return `E ${a.kind} while attacking`;
  return has(a, /attack_|drive|twin|critical|hit_regard/)
    ? `E ${a.kind} attack/drive/critical`
    : `other ${a.kind}`;
}

const rows = defs
  .filter((d) => leaders.has(d.name))
  .map((d) => ({
    id: d.id,
    name: d.name,
    grade: d.grade,
    leaders: [...leaders.get(d.name)!],
    abilities: d.abilities.map((a) => ({ id: a.id, cls: classify(a), text: a.text })),
  }));
const missing = [...leaders.keys()].filter((n) => !defs.some((d) => d.name === n));
if (process.argv.includes('--json')) console.log(JSON.stringify({ rows, missing }, null, 1));
else {
  for (const r of rows) {
    console.log(`\n${r.id} ${r.name} (G${r.grade}) <- ${r.leaders.join(' / ')}`);
    for (const a of r.abilities) if (a.cls !== '-') console.log(`   [${a.cls}] ${a.id}: ${a.text}`);
  }
  console.log(
    `\n${leaders.size} mate names, ${rows.length} cards; not in the game: ${missing.join(', ') || 'none'}`,
  );
}
