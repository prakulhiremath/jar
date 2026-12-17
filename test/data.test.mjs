import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MEDIA } from '../data/media.js';
import { COMPOUNDS } from '../data/compounds.js';
import { molarMass } from '../src/chem.js';

const species = JSON.parse(readFileSync(new URL('../data/species.json', import.meta.url)));

/* Rule 2 of SCOPE.md: every recipe carries a citation. */
test('every medium names its source', () => {
  for (const [name, m] of Object.entries(MEDIA)) {
    if (name === 'Empty jar') continue;
    assert.ok(m.cite && m.cite.length > 4, `${name} has no citation`);
    assert.ok(m.base === 'di' || m.base === 'seawater', `${name} has no base water`);
  }
});

/* Every formula in a recipe and in the compound list must actually parse.
   A typo here is a silent wrong answer, not an error. */
test('every formula used anywhere parses', () => {
  for (const c of COMPOUNDS) {
    assert.ok(molarMass(c.f) !== null, `compound ${c.n}: ${c.f} does not parse`);
  }
  for (const [name, m] of Object.entries(MEDIA)) {
    for (const row of (m.r || [])) {
      assert.ok(molarMass(row[0]) !== null, `${name}: ${row[0]} does not parse`);
    }
  }
});

test('recipe amounts are positive numbers in a known unit', () => {
  const units = new Set(['g/L', 'mg/L', 'ug/L', 'mL/L']);
  for (const [name, m] of Object.entries(MEDIA)) {
    for (const [f, amt, unit] of (m.r || [])) {
      assert.ok(Number.isFinite(amt) && amt > 0, `${name}/${f}: amount is ${amt}`);
      assert.ok(units.has(unit), `${name}/${f}: unknown unit ${unit}`);
    }
  }
});

/* Rule 3 of SCOPE.md: a lab figure and a field figure are different
   measurements and must never be mixed. */
test('every species growth figure is labelled Lab or Pilot', () => {
  for (const s of species) {
    assert.ok(['Lab', 'Pilot'].includes(s.prod.scale), `${s.sci}: scale is ${s.prod.scale}`);
    assert.ok(['g/L/d', 't/ha/yr'].includes(s.prod.u), `${s.sci}: unit is ${s.prod.u}`);
    assert.ok(s.prod.v > 0, `${s.sci}: growth is ${s.prod.v}`);
  }
});

/* Rule 4 of SCOPE.md: no invented data. Temperature and salinity were not
   supplied with these records. If this test starts failing because someone
   added them, that is fine, as long as the pull request says where they came
   from. Delete this test in the same commit. */
test('no temperature or salinity has been invented', () => {
  for (const s of species) {
    assert.ok(!('temp_c' in s), `${s.sci} gained a temperature with no source`);
    assert.ok(!('salinity_ppt' in s), `${s.sci} gained a salinity with no source`);
  }
});

test('species records are complete and internally consistent', () => {
  const slugs = new Set();
  for (const s of species) {
    assert.ok(!slugs.has(s.slug), `duplicate slug ${s.slug}`);
    slugs.add(s.slug);
    assert.ok(s.ph[0] < s.ph[1], `${s.sci}: pH range is backwards`);
    assert.ok(s.ph[0] >= 0 && s.ph[1] <= 14, `${s.sci}: pH outside 0 to 14`);
    const c = s.comp;
    assert.ok(c.protein + c.lipid + c.carb <= 100,
      `${s.sci}: protein, lipid and carbohydrate sum over 100%`);
    assert.ok(s.cc && s.cc.id, `${s.sci}: no strain number`);
    assert.ok(s.products.length > 0, `${s.sci}: no products listed`);
  }
  assert.equal(species.length, 24);
});
