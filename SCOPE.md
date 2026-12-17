# Scope

Read this before opening an issue or starting work. It saves everybody a wasted afternoon.

JAR is one layer of a larger system. Only this layer is open.

## In scope

Generic, published, textbook chemistry and the interface around it.

- Formula parsing and molar mass, including hydrates, charges and nested groups
- Carbonate equilibrium, pH, alkalinity, dissolved inorganic carbon
- Elemental breakdown of a recipe, nutrient ratios
- Solubility and precipitation driving forces
- Light attenuation through a suspension
- Published media recipes with a citation
- Species reference records with a strain number from a real collection
- The bench UI and the atlas: accessibility, mobile layout, charts, search, performance
- Tests, documentation, and anything that makes a wrong answer easier to spot

If you can find it in an undergraduate physical chemistry text or a published paper, and it takes the jar's contents as its only input, it belongs here.

## Out of scope

These are not missing features and they are not up for discussion. They sit in AOE's commercial system, some of them inside filed patent applications, and a pull request that adds them cannot be merged no matter how good the code is.

- **Siting, scoring or allocation.** Anything that ranks or matches locations, plants or sites.
- **Batch routing.** Deciding where a harvest goes, food against non-food.
- **Waste heat and water integration.** Coupling a reactor to an industrial process.
- **Reactor control.** Setpoints, dosing schedules, feedback loops, anything that drives real hardware.
- **Hardware and firmware.** Sensor boards, probes, device drivers.
- **Yield or economic prediction.** Models that output tonnes, rupees or payback periods.

The line is simple. JAR answers "does this water make sense". It does not answer "what should I build, where, and will it pay".

If you are unsure which side of the line an idea sits on, open a discussion and ask before you write code. Asking is free. Writing a feature that cannot be merged is not.

## Scientific standards

This is the part that matters most, because a phycologist will be the first person to try it, and a wrong number lands on AOE's name.

1. **Every number is computed, never looked up.** If a value cannot be derived from what is in the jar, it does not go on the screen.
2. **Every recipe carries a citation.** Author and year, in `data/media.js`, next to the recipe.
3. **Every measured value carries its provenance and its scale.** A flask figure and an outdoor annual average are different measurements. They never share an axis and they are always labelled `Lab` or `Pilot`.
4. **No invented data.** If a field is unknown, it says so. `data/species.json` currently has no temperature or salinity values, and the interface prints "not supplied" rather than a plausible guess. Keep it that way until someone supplies a sourced number.
5. **New physics comes with a test.** A hand-checked case in `test/`, with the expected value and where it came from. See the existing cases for the shape.
