import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  molarMass, parseFormula, pHOpen, pHClosed, phosphateAlpha3,
  calciumPhosphateIAP, meanIrradiance, selfTest, SEAWATER
} from '../src/chem.js';

/* The built-in self test also runs in the browser, on the bench page, so the
   same checks a contributor sees in CI are the ones a user sees on screen. */
test('built-in self test passes every case', () => {
  const r = selfTest();
  const failed = r.rows.filter(x => !x[1]).map(x => x[0]);
  assert.deepEqual(failed, [], 'failing cases: ' + failed.join('; '));
  assert.equal(r.pass, r.total);
});

/* Molar mass. Values hand-checked against standard atomic weights.
   The hydrate cases are here because dropping the water of crystallisation is
   the single most common way to get a medium wrong: MgSO4 alone is 120.37, and
   weighing that out gives you twice the magnesium you wanted. */
test('molar mass handles hydrates, nested groups and charges', () => {
  const cases = [
    ['H2O', 18.015], ['NaNO3', 84.995], ['K2HPO4', 174.18],
    ['MgSO4·7H2O', 246.47], ['CaCl2·2H2O', 147.01],
    ['Co(NO3)2·6H2O', 291.03], ['C10H14N2Na2O8·2H2O', 372.24],
    ['Na2SiO3·9H2O', 284.19], ['CuSO4·5H2O', 249.68],
  ];
  for (const [f, want] of cases) {
    const got = molarMass(f);
    assert.ok(got !== null, `${f} did not parse`);
    assert.ok(Math.abs(got - want) < 0.05, `${f}: got ${got}, want ${want}`);
  }
});

test('an unknown element is null, not a silent zero', () => {
  assert.equal(molarMass('XyNO3'), null);
  assert.equal(molarMass('Qq2O'), null);
});

test('parseFormula multiplies groups and hydrates through', () => {
  assert.equal(parseFormula('Co(NO3)2·6H2O').N, 2);
  assert.equal(parseFormula('Co(NO3)2·6H2O').O, 12);
  assert.equal(parseFormula('CaCl2·2H2O').H, 4);
});

/* Carbonate chemistry. Seawater uses salinity-corrected apparent constants.
   Using freshwater constants here gives pH 8.57, which is half a unit out and
   would make every marine medium look wrong. */
test('seawater at present-day CO2 lands near pH 8.1', () => {
  const p = pHOpen(SEAWATER.alk, 4.0e-4, true);
  assert.ok(p > 7.95 && p < 8.2, `got pH ${p}`);
});

test('freshwater and seawater constants give different answers', () => {
  const fresh = pHOpen(SEAWATER.alk, 4.0e-4, false);
  const sea = pHOpen(SEAWATER.alk, 4.0e-4, true);
  assert.ok(Math.abs(fresh - sea) > 0.3, 'the salinity correction is not being applied');
});

test('0.2 M sodium bicarbonate sealed is pH 8.34', () => {
  assert.ok(Math.abs(pHClosed(0.2, 0.2, false) - 8.34) < 0.05);
});

test('more CO2 means lower pH, open and closed', () => {
  assert.ok(pHOpen(0.2, 0.05, false) < pHOpen(0.2, 4.0e-4, false));
  assert.ok(pHClosed(0.2, 0.4, false) < pHClosed(0.2, 0.2, false));
});

test('phosphate speciation follows its pKa values', () => {
  assert.ok(phosphateAlpha3(13.5) > 0.9, 'should be almost all PO4 3- above pH 13');
  assert.ok(phosphateAlpha3(7) < 1e-5, 'should be negligible at pH 7');
  assert.ok(phosphateAlpha3(9) > phosphateAlpha3(8), 'should rise with pH');
});

test('calcium phosphate driving force rises with pH', () => {
  const low = calciumPhosphateIAP(1e-3, 1e-4, 7);
  const high = calciumPhosphateIAP(1e-3, 1e-4, 9);
  assert.ok(high > low, 'a more alkaline medium should be closer to precipitating');
});

/* Beer-Lambert. This is the law the atlas dive is built on: nine tenths of the
   light is gone 50 mm into a dense culture. */
test('light attenuation through a suspension', () => {
  assert.ok(Math.abs(meanIrradiance(100, 0.2, 0, 0.05) - 100) < 0.01,
    'clear water should pass all of it');
  assert.ok(meanIrradiance(100, 0.2, 2, 0.05) < 10,
    'a dense culture should pass under a tenth');
  assert.ok(meanIrradiance(100, 0.2, 1, 0.05) > meanIrradiance(100, 0.2, 1, 0.20),
    'a deeper vessel should see less mean light');
});
