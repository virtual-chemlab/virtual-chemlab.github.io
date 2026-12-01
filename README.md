# ChemLab Virtual

A free, web virtual chemistry laboratory for secondary and high school students.
Pure HTML, CSS and JavaScript: no build step, no frameworks, no external files.
Sounds are synthesised with the Web Audio API and every animation is SVG or canvas.

## What is inside

**Virtual Lab**
- Chemical bank with 57 elements, gases, acids, alkalis, salts, oxides, organics and indicators, each with colour, state and hazard pictograms
- Glassware: test tube, beaker, conical flask, round-bottom flask, crucible
- Correct tools per state: pipette (or single drops) for liquids, digital balance (weigh, tare, transfer by spatula) for solids, gas jar and delivery tube for gases, dropper for indicators
- 120+ reactions, all auto-checked to balance: neutralisation, metal + acid, carbonates, precipitation tests, displacement, combustion, thermal decomposition, halogen displacement, catalysis and dangerous mixtures
- Effects: fizzing, foam, precipitates settling, colour changes, coloured gases, flames, sparks, glow, blinding light, explosions that shatter the glass, toxic gas alarms, carbon snake
- Live pH model with universal indicator, phenolphthalein, methyl orange, litmus and bromothymol blue (titrations work drop by drop)
- Bunsen burner with temperature, fume hood that extracts toxic gas, safety gear (goggles, gloves, lab coat)
- "Predict before mixing" mode: type the products, press Mix, earn points
- Observation report: balanced equation with state symbols, what you see, why, safety, stoichiometry (limiting reagent, mass formed) and an atom rearrangement animation
- Lab notebook of every experiment

**Equation Balancer**
- Build equations with coefficient and formula inputs, or type a whole equation
- Live atom tally for each element, hints, auto-solve, and an animation of atoms moving from reactants to products
- Challenge mode with three levels and streaks

**Industrial Chemistry** (step-by-step animated flow diagrams)
- Sulfuric acid (Contact process)
- Nitric acid (Ostwald process)
- Ammonia and fertilisers (Haber process to NPK)
- Sulfur extraction (Frasch process)
- Aluminium (Hall-Heroult electrolysis)
- Cracking crude oil (fractional distillation and catalytic cracking)

**Lab card**: name, class level, country and a short bio, stored only in `sessionStorage` for the current tab.

## Run it locally

Just open `index.html` in a browser. Or serve the folder:

```
python3 -m http.server 8000
# then visit http://localhost:8000
```


## Project structure

```
index.html          page layout
css/style.css       all styling and CSS animations
js/chem.js          formula parser, molar masses, exact equation balancer
js/data.js          chemical bank, reactions, indicators, glassware
js/audio.js         synthesised sound effects
js/fx.js            canvas particle effects (bubbles, smoke, flames, sparks, foam)
js/molecules.js     atom rearrangement animation
js/ui.js            shared helpers, hazard pictograms, storage
js/lab.js           the virtual lab
js/balancer.js      equation balancer and challenges
js/industry.js      industrial process animations
js/app.js           navigation and lab card
tests/check_data.js node script that checks every reaction balances
```

## Adding a chemical or reaction

Chemicals live in `CHEM` in `js/data.js`. Reactions use `R({...})` with reactant ids in `r`, product ids in `p` and visual effects in `fx`. Coefficients are worked out automatically. After editing, run:

```
node tests/check_data.js
```

It reports any reaction that does not balance or refers to a missing chemical.

## Safety note

This is a learning simulation. Colours, speeds and hazards are simplified. Real practical work must only be done with a teacher and proper safety equipment.

_With love, Brandone Fonya!_
