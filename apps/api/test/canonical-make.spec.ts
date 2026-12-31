import {
  canonicalMakeName,
  knownMakeNames,
} from '../src/modules/configurator/discovery/canonical-make';
import { INDIA_MODEL_PAGES } from '../src/modules/configurator/discovery/india-model-pages';

describe('Make names', () => {
  it('stores a make under the spelling the lookups use', () => {
    expect(canonicalMakeName('tata')).toBe('Tata');
    expect(canonicalMakeName('TATA')).toBe('Tata');
    expect(canonicalMakeName('  tata  ')).toBe('Tata');
  });

  it('does not mangle makes that are not plain words', () => {
    // Title-casing would give "Bmw" and "Mg Motor".
    expect(canonicalMakeName('bmw')).toBe('BMW');
    expect(canonicalMakeName('mg motor')).toBe('MG Motor');
    expect(canonicalMakeName('maruti suzuki')).toBe('Maruti Suzuki');
  });

  it('leaves an unknown make as typed, tidied of stray spacing', () => {
    expect(canonicalMakeName('  Rolls   Royce ')).toBe('Rolls Royce');
  });

  it('keeps every known make able to find its own lookup entries', () => {
    // The invariant that matters: a brand stored under its canonical name
    // must still match the keys the photo and specification lookups use,
    // which are compared lowercased.
    for (const key of Object.keys(INDIA_MODEL_PAGES)) {
      const [make, model] = key.split('|');
      const stored = canonicalMakeName(make);
      expect(`${stored}|${model}`.toLowerCase()).toBe(key.toLowerCase());
    }
  });

  it('knows the makes the catalogue can look up', () => {
    expect(knownMakeNames()).toContain('Tata');
    expect(knownMakeNames().length).toBeGreaterThan(30);
  });
});
