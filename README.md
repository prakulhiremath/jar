# JAR

[![CI](https://github.com/prakulhiremath/jar/actions/workflows/ci.yml/badge.svg)](https://github.com/prakulhiremath/jar/actions/workflows/ci.yml)
[![No dependencies](https://img.shields.io/badge/dependencies-none-0e8a16)](package.json)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

**Kya? Know your algae.**

An open bench for algae growth media. Put chemicals in a jar by name or by formula, and get back the pH, the nutrient balance, how far light reaches and whether anything is about to precipitate. Plus a field atlas of twenty four species.

Live: **[jar.aliensonearth.in](https://jar.aliensonearth.in)** · Bench: **[jar.aliensonearth.in/bench.html](https://jar.aliensonearth.in/bench.html)**

Built by [AOE](https://aliensonearth.in) in Belagavi, Karnataka.

---

## What this is

Anyone growing algae has the same first problem: the recipe. Media are published across scattered papers, each in its own units, each assuming you already know what the base water is. Get it wrong and you spend three weeks watching a flask do nothing.

JAR does the chemistry so you can see the answer before you weigh anything out:

- **Molar mass from a formula**, hydrates included. `MgSO4·7H2O` is 246.47 g/mol, not 120.37.
- **pH**, from carbonate equilibrium. Open system at a fixed CO₂ partial pressure, or closed and sealed. Seawater uses salinity-corrected constants, because freshwater constants put seawater half a unit out.
- **Nutrients**, elemental, with the N:P ratio against Redfield.
- **Light**, by Beer-Lambert. A culture that looks healthy can be starving in the middle.
- **Precipitation risk**, as a calcium phosphate driving force measured against a published recipe on the same base water, not against an absolute solubility product.

It is a calculator, not a database. Nothing is looked up. Every number on the screen is computed from what you put in the jar.

## What it does not do

JAR does chemistry and light. It does not do biology. It cannot tell you whether a culture will thrive, only whether the water you put it in makes sense. Read [SCOPE.md](SCOPE.md) before you open an issue, because some things are deliberately out.

## Layout

```
src/chem.js      pure chemistry, no DOM, no dependencies. the part that must be right.
src/app.js       the bench UI
data/            compounds, media recipes, species records
web/             the pages: index.html is the atlas, bench.html is the tool
test/            node test runner over src/chem.js
```

`src/chem.js` has no imports and no side effects. If you only read one file, read that one.

## Run it

No build step, no dependencies, no npm install.

```bash
git clone https://github.com/prakulhiremath/jar
cd jar
python3 -m http.server 8080
# open http://localhost:8080/web/
```

Tests need Node 18 or newer:

```bash
node --test
```

## Contributing

We are taking contributions. Start at [CONTRIBUTING.md](CONTRIBUTING.md), then look for issues labelled `good first issue`.

If you are here from the **GDG on Campus VTU Belagavi GSoC and Open Source Sprint**, read [docs/SPRINT.md](docs/SPRINT.md) first. It says exactly what we are looking for and how the contributor track is picked.

## Sources

Media recipes are cited where they are defined in `data/media.js`:

- BG-11: Rippka et al. 1979
- f/2 and f/2 + Si: Guillard and Ryther 1962; Guillard 1975
- Zarrouk: Zarrouk 1966

Species names should be checked against [AlgaeBase](https://www.algaebase.org). Strain numbers point at the real collections: [UTEX](https://utex.org), [CCAP](https://www.ccap.ac.uk), [SAG](https://sagdb.uni-goettingen.de), [NCMA](https://ncma.bigelow.org).

## Licence

MIT. See [LICENSE](LICENSE).
