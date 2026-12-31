import { INDIA_MODEL_PAGES } from './india-model-pages';

/**
 * The spelling a make is known by, taken from the lookup tables themselves.
 *
 * A make typed as "tata" used to be stored exactly that way, and showed as
 * "tata" everywhere the catalogue was read. Title-casing the words is not
 * enough — it would turn "bmw" into "Bmw" and "MG Motor" into "Mg Motor".
 *
 * The one list that already holds every make in its proper spelling is the
 * India model page index, which is keyed "\${make}|\${model}". Those keys
 * are also what the variant, photo and specification lookups match on, so
 * taking the spelling from there keeps a brand's name and its auto-fill in
 * step by construction: a brand named anything else would quietly stop
 * matching its own lookups.
 */
const CANONICAL_MAKES = new Map<string, string>();
for (const key of Object.keys(INDIA_MODEL_PAGES)) {
  const make = key.split('|')[0]?.trim();
  if (make) CANONICAL_MAKES.set(make.toLowerCase(), make);
}

/** The known spelling of this make, or the name as given, tidied of stray spacing. */
export function canonicalMakeName(name: string) {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  return CANONICAL_MAKES.get(trimmed.toLowerCase()) ?? trimmed;
}

/** Every make the lookups know, in their proper spelling. */
export function knownMakeNames() {
  return [...CANONICAL_MAKES.values()].sort((a, b) => a.localeCompare(b));
}
