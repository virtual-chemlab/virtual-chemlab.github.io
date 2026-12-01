/* ChemLab Virtual - chemical bank, reactions and indicator data.
 * Everything here is a teaching simulation. Colours and behaviour are
 * simplified versions of what students see in school practicals.
 */
(function (global) {
  'use strict';

  /* ----------------------------------------------------------------
   * Chemical bank
   * st: s solid | l pure liquid | aq solution | g gas
   * conc: mol/L for solutions and concentrated acids
   * dens: g/mL for pure liquids
   * col: colour (null = colourless), cs: colour strength
   * haz: corrosive, toxic, flammable, oxidizer, explosive, harmful, irritant, water
   * acid: strong acid protons, base: strong base OH count
   * pKa / pKb for weak acids / bases, ph: fixed pH of a salt solution
   * look: how a solid appears (powder, crystals, lump, ribbon, granules, chips, turnings)
   * ---------------------------------------------------------------- */
  var CHEM = {
    /* ---------- Elements ---------- */
    Na: { n: 'Sodium', f: 'Na', cat: 'element', st: 's', col: '#c9ccd1', look: 'lump', haz: ['water', 'corrosive', 'flammable'],
      desc: 'Soft, silvery alkali metal stored under oil. Reacts vigorously with water.' },
    K: { n: 'Potassium', f: 'K', cat: 'element', st: 's', col: '#bfc3cc', look: 'lump', haz: ['water', 'corrosive', 'flammable'],
      desc: 'Very reactive alkali metal. Even more violent with water than sodium.' },
    Li: { n: 'Lithium', f: 'Li', cat: 'element', st: 's', col: '#b8bcc4', look: 'lump', haz: ['water', 'flammable'],
      desc: 'The least reactive alkali metal. Floats and fizzes steadily on water.' },
    Mg: { n: 'Magnesium ribbon', f: 'Mg', cat: 'element', st: 's', col: '#d8dbe0', look: 'ribbon', haz: ['flammable'],
      desc: 'Light grey metal ribbon. Burns with a blinding white flame.' },
    Zn: { n: 'Zinc granules', f: 'Zn', cat: 'element', st: 's', col: '#9ea6ae', look: 'granules', haz: [],
      desc: 'Bluish-grey metal. Classic choice for making hydrogen with dilute acid.' },
    Fe: { n: 'Iron filings', f: 'Fe', cat: 'element', st: 's', col: '#4d4d52', look: 'powder', haz: [],
      desc: 'Dark grey magnetic metal powder.' },
    Cu: { n: 'Copper turnings', f: 'Cu', cat: 'element', st: 's', col: '#c8743c', look: 'turnings', haz: [],
      desc: 'Reddish-brown metal. Sits below hydrogen in the reactivity series.' },
    Al: { n: 'Aluminium powder', f: 'Al', cat: 'element', st: 's', col: '#cfd3d8', look: 'powder', haz: ['flammable'],
      desc: 'Light silvery metal protected by a thin oxide layer.' },
    S: { n: 'Sulfur powder', f: 'S', cat: 'element', st: 's', col: '#f2dc2e', look: 'powder', haz: ['flammable'],
      desc: 'Yellow non-metal. Burns with a blue flame forming choking sulfur dioxide.' },
    C: { n: 'Carbon (charcoal)', f: 'C', cat: 'element', st: 's', col: '#1f1f1f', look: 'lump', haz: [],
      desc: 'Black non-metal. Glows red and burns to carbon dioxide.' },
    I2: { n: 'Iodine crystals', f: 'I2', cat: 'element', st: 's', col: '#3b2a4f', look: 'crystals', haz: ['harmful'],
      desc: 'Shiny grey-black crystals that sublime into a purple vapour when warmed.' },
    H2: { n: 'Hydrogen gas', f: 'H2', cat: 'gas', st: 'g', col: null, haz: ['flammable'],
      desc: 'Lightest gas. Burns with a squeaky pop: the classic test for hydrogen.' },
    O2: { n: 'Oxygen gas', f: 'O2', cat: 'gas', st: 'g', col: null, haz: ['oxidizer'],
      desc: 'Supports combustion. Relights a glowing splint.' },
    Cl2: { n: 'Chlorine gas', f: 'Cl2', cat: 'gas', st: 'g', col: '#c6e34a', haz: ['toxic', 'oxidizer'],
      desc: 'Toxic yellow-green gas. Bleaches damp litmus paper.' },
    CO2: { n: 'Carbon dioxide gas', f: 'CO2', cat: 'gas', st: 'g', col: null, haz: [],
      desc: 'Turns limewater milky: the test for carbon dioxide.' },
    CH4: { n: 'Methane (natural gas)', f: 'CH4', cat: 'gas', st: 'g', col: null, haz: ['flammable'],
      desc: 'Main component of natural gas. Burns with a clean blue flame.' },

    /* ---------- Acids ---------- */
    HCl: { n: 'Hydrochloric acid (dilute)', f: 'HCl', cat: 'acid', st: 'aq', conc: 1.0, acid: 1, haz: ['corrosive'],
      desc: 'Strong acid. 1.0 mol/L.' },
    H2SO4: { n: 'Sulfuric acid (dilute)', f: 'H2SO4', cat: 'acid', st: 'aq', conc: 0.5, acid: 2, haz: ['corrosive'],
      desc: 'Strong diprotic acid. 0.5 mol/L.' },
    H2SO4c: { n: 'Sulfuric acid (concentrated)', f: 'H2SO4', cat: 'acid', st: 'l', conc: 18.4, acid: 2, haz: ['corrosive'],
      desc: 'Oily, dense, powerful dehydrating agent. Always add acid to water, never water to acid.' },
    HNO3: { n: 'Nitric acid (dilute)', f: 'HNO3', cat: 'acid', st: 'aq', conc: 1.0, acid: 1, haz: ['corrosive'],
      desc: 'Strong acid. 1.0 mol/L.' },
    HNO3c: { n: 'Nitric acid (concentrated)', f: 'HNO3', cat: 'acid', st: 'l', conc: 15.8, acid: 1, haz: ['corrosive', 'oxidizer'],
      desc: 'Strong oxidising acid. Attacks copper releasing toxic brown nitrogen dioxide.' },
    CH3COOH: { n: 'Ethanoic acid (vinegar)', f: 'CH3COOH', cat: 'acid', st: 'aq', conc: 1.0, pKa: 4.76, haz: ['irritant'],
      desc: 'Weak organic acid found in vinegar. 1.0 mol/L.' },

    /* ---------- Bases / alkalis ---------- */
    NaOH: { n: 'Sodium hydroxide', f: 'NaOH', cat: 'base', st: 'aq', conc: 1.0, base: 1, haz: ['corrosive'],
      desc: 'Strong alkali. 1.0 mol/L. Used to test for metal ions by precipitation.' },
    KOH: { n: 'Potassium hydroxide', f: 'KOH', cat: 'base', st: 'aq', conc: 1.0, base: 1, haz: ['corrosive'],
      desc: 'Strong alkali. 1.0 mol/L.' },
    'Ca(OH)2': { n: 'Limewater (calcium hydroxide)', f: 'Ca(OH)2', cat: 'base', st: 'aq', conc: 0.02, base: 2, haz: ['irritant'],
      desc: 'Saturated calcium hydroxide. Turns milky with carbon dioxide.' },
    NH3: { n: 'Ammonia solution', f: 'NH3', cat: 'base', st: 'aq', conc: 1.0, pKb: 4.75, haz: ['irritant', 'harmful'],
      desc: 'Weak alkali with a sharp smell. Never mix with bleach.' },

    /* ---------- Salts and other compounds ---------- */
    H2O: { n: 'Distilled water', f: 'H2O', cat: 'compound', st: 'l', dens: 1.0, haz: [],
      desc: 'Pure water. Neutral, pH 7.' },
    NaCl: { n: 'Sodium chloride', f: 'NaCl', cat: 'salt', st: 'aq', conc: 1.0, haz: [],
      desc: 'Common salt solution. 1.0 mol/L.' },
    AgNO3: { n: 'Silver nitrate', f: 'AgNO3', cat: 'salt', st: 'aq', conc: 0.1, haz: ['corrosive', 'oxidizer'],
      desc: 'Tests for halide ions by forming coloured precipitates.' },
    'Pb(NO3)2': { n: 'Lead(II) nitrate', f: 'Pb(NO3)2', cat: 'salt', st: 'aq', conc: 0.5, haz: ['toxic', 'oxidizer'],
      desc: 'Toxic lead salt. Forms bright yellow lead iodide with iodides.' },
    KI: { n: 'Potassium iodide', f: 'KI', cat: 'salt', st: 'aq', conc: 0.5, haz: [],
      desc: 'Source of iodide ions. Also a catalyst for decomposing hydrogen peroxide.' },
    CuSO4: { n: 'Copper(II) sulfate', f: 'CuSO4', cat: 'salt', st: 'aq', conc: 0.5, col: '#1e88e5', cs: 2.2, ph: 4.5, haz: ['harmful'],
      desc: 'Bright blue solution of copper(II) ions.' },
    FeCl3: { n: 'Iron(III) chloride', f: 'FeCl3', cat: 'salt', st: 'aq', conc: 0.5, col: '#c88a1a', cs: 3, ph: 2.5, haz: ['corrosive'],
      desc: 'Yellow-brown solution of iron(III) ions.' },
    FeSO4: { n: 'Iron(II) sulfate', f: 'FeSO4', cat: 'salt', st: 'aq', conc: 0.5, col: '#a9cf8a', cs: 1, ph: 4, haz: ['harmful'],
      desc: 'Pale green solution of iron(II) ions.' },
    BaCl2: { n: 'Barium chloride', f: 'BaCl2', cat: 'salt', st: 'aq', conc: 0.5, haz: ['toxic'],
      desc: 'Tests for sulfate ions by forming a white precipitate.' },
    Na2CO3: { n: 'Sodium carbonate', f: 'Na2CO3', cat: 'salt', st: 'aq', conc: 1.0, ph: 11.5, haz: ['irritant'],
      desc: 'Washing soda solution. Alkaline.' },
    KMnO4: { n: 'Potassium manganate(VII)', f: 'KMnO4', cat: 'salt', st: 'aq', conc: 0.02, col: '#7b1fa2', cs: 60, haz: ['oxidizer', 'harmful'],
      desc: 'Intense purple oxidising agent. Decolourises when reduced.' },
    K2Cr2O7: { n: 'Potassium dichromate(VI)', f: 'K2Cr2O7', cat: 'salt', st: 'aq', conc: 0.1, col: '#ff8a00', cs: 12, haz: ['toxic', 'oxidizer'],
      desc: 'Orange oxidising agent. Turns green when it oxidises alcohols.' },
    NaClO: { n: 'Sodium hypochlorite (bleach)', f: 'NaClO', cat: 'salt', st: 'aq', conc: 0.7, col: '#eef3b8', cs: 0.4, ph: 12, haz: ['corrosive', 'oxidizer'],
      desc: 'Household bleach. Releases toxic gases with acids or ammonia.' },
    H2O2: { n: 'Hydrogen peroxide', f: 'H2O2', cat: 'compound', st: 'aq', conc: 3.0, haz: ['oxidizer', 'corrosive'],
      desc: 'Decomposes into water and oxygen. Fast with a catalyst.' },
    C2H5OH: { n: 'Ethanol', f: 'C2H5OH', cat: 'organic', st: 'l', dens: 0.789, haz: ['flammable'],
      desc: 'Alcohol. Burns with a clean blue flame.' },
    starch: { n: 'Starch solution', f: null, cat: 'indicator', st: 'aq', col: '#f4f1e6', cs: 0.2, haz: [],
      desc: 'Turns blue-black with iodine. The test for starch.' },

    /* ---------- Solids that must be weighed ---------- */
    CaCO3: { n: 'Calcium carbonate (marble chips)', f: 'CaCO3', cat: 'salt', st: 's', col: '#f4f1ea', look: 'chips', haz: [],
      desc: 'Marble or limestone. Fizzes with acids.' },
    NaHCO3: { n: 'Sodium hydrogencarbonate', f: 'NaHCO3', cat: 'salt', st: 's', col: '#ffffff', look: 'powder', ph: 8.3, haz: [],
      desc: 'Baking soda. Foams with vinegar.' },
    CuCO3: { n: 'Copper(II) carbonate', f: 'CuCO3', cat: 'salt', st: 's', col: '#3fa877', look: 'powder', haz: ['harmful'],
      desc: 'Green powder. Turns black when heated.' },
    'CuSO4.5H2O': { n: 'Hydrated copper(II) sulfate', f: 'CuSO4.5H2O', cat: 'salt', st: 's', col: '#1f74d1', look: 'crystals', haz: ['harmful'],
      desc: 'Blue crystals. Heating drives off the water of crystallisation.' },
    CuO: { n: 'Copper(II) oxide', f: 'CuO', cat: 'oxide', st: 's', col: '#1b1b1b', look: 'powder', haz: ['harmful'],
      desc: 'Black basic oxide. Dissolves in warm acid to give a blue solution.' },
    MgO: { n: 'Magnesium oxide', f: 'MgO', cat: 'oxide', st: 's', col: '#fafafa', look: 'powder', haz: [],
      desc: 'White basic oxide.' },
    Fe2O3: { n: 'Iron(III) oxide', f: 'Fe2O3', cat: 'oxide', st: 's', col: '#8e3a1c', look: 'powder', haz: [],
      desc: 'Rust-red powder. Ingredient of the thermite reaction.' },
    NH4Cl: { n: 'Ammonium chloride', f: 'NH4Cl', cat: 'salt', st: 's', col: '#ffffff', look: 'crystals', ph: 5.5, haz: ['harmful'],
      desc: 'White crystals. Releases ammonia when warmed with an alkali.' },
    C12H22O11: { n: 'Sucrose (table sugar)', f: 'C12H22O11', cat: 'organic', st: 's', col: '#fbfbf7', look: 'crystals', haz: [],
      desc: 'Sugar. Concentrated sulfuric acid pulls the water out of it.' },
    NaOHs: { n: 'Sodium hydroxide pellets', f: 'NaOH', cat: 'base', st: 's', col: '#ffffff', look: 'granules', base: 1, haz: ['corrosive'],
      desc: 'Solid alkali. Dissolving it releases a lot of heat.' },

    /* ---------- Indicators ---------- */
    univ: { n: 'Universal indicator', f: null, cat: 'indicator', st: 'aq', ind: 'univ', haz: ['flammable'],
      desc: 'Shows the full pH range: red, orange, yellow, green, blue, purple.' },
    phph: { n: 'Phenolphthalein', f: null, cat: 'indicator', st: 'aq', ind: 'phph', haz: ['flammable'],
      desc: 'Colourless in acid, pink in alkali (above about pH 8.3).' },
    mo: { n: 'Methyl orange', f: null, cat: 'indicator', st: 'aq', ind: 'mo', haz: ['toxic'],
      desc: 'Red in acid, yellow in alkali (changes around pH 3.1 to 4.4).' },
    litmus: { n: 'Litmus solution', f: null, cat: 'indicator', st: 'aq', ind: 'litmus', haz: [],
      desc: 'Red in acid, blue in alkali, purple near neutral.' },
    btb: { n: 'Bromothymol blue', f: null, cat: 'indicator', st: 'aq', ind: 'btb', haz: [],
      desc: 'Yellow in acid, green at neutral, blue in alkali.' }
  };

  /* Products that are not on the shelf */
  var PRODUCTS = {
    H2Og: { n: 'Steam', f: 'H2O', st: 'g', col: '#ffffff' },
    NO2: { n: 'Nitrogen dioxide', f: 'NO2', st: 'g', col: '#8b3a0e', haz: ['toxic'] },
    SO2: { n: 'Sulfur dioxide', f: 'SO2', st: 'g', col: '#e9e6c8', haz: ['toxic'] },
    NH3g: { n: 'Ammonia gas', f: 'NH3', st: 'g', col: '#f2f2f2', haz: ['toxic'] },
    HClg: { n: 'Hydrogen chloride gas', f: 'HCl', st: 'g', col: '#f2f2f2', haz: ['corrosive'] },
    NH2Cl: { n: 'Chloramine', f: 'NH2Cl', st: 'g', col: '#e8f1c8', haz: ['toxic'] },
    I2g: { n: 'Iodine vapour', f: 'I2', st: 'g', col: '#8e2bd1' },
    I2aq: { n: 'Iodine solution', f: 'I2', st: 'aq', col: '#8b4513', cs: 20 },
    AgCl: { n: 'Silver chloride', f: 'AgCl', st: 's', col: '#fbfbfb', ppt: true },
    AgI: { n: 'Silver iodide', f: 'AgI', st: 's', col: '#f5e88a', ppt: true },
    PbI2: { n: 'Lead(II) iodide', f: 'PbI2', st: 's', col: '#ffd400', ppt: true, haz: ['toxic'] },
    'Cu(OH)2': { n: 'Copper(II) hydroxide', f: 'Cu(OH)2', st: 's', col: '#3d8fe0', ppt: true },
    'Fe(OH)3': { n: 'Iron(III) hydroxide', f: 'Fe(OH)3', st: 's', col: '#9a4a12', ppt: true },
    'Fe(OH)2': { n: 'Iron(II) hydroxide', f: 'Fe(OH)2', st: 's', col: '#4f7d3a', ppt: true },
    BaSO4: { n: 'Barium sulfate', f: 'BaSO4', st: 's', col: '#ffffff', ppt: true },
    CaCO3p: { n: 'Calcium carbonate', f: 'CaCO3', st: 's', col: '#ffffff', ppt: true },
    CuCO3p: { n: 'Copper(II) carbonate', f: 'CuCO3', st: 's', col: '#4fb08a', ppt: true },
    CuSO4s: { n: 'Anhydrous copper(II) sulfate', f: 'CuSO4', st: 's', col: '#f2f2ee', look: 'powder' },
    CuSO4aq: { n: 'Copper(II) sulfate', f: 'CuSO4.5H2O', st: 'aq', col: '#1e88e5', cs: 2.2 },
    CaO: { n: 'Calcium oxide (quicklime)', f: 'CaO', st: 's', col: '#fafafa', look: 'chips' },
    FeS: { n: 'Iron(II) sulfide', f: 'FeS', st: 's', col: '#2b2622', look: 'lump' },
    Al2O3: { n: 'Aluminium oxide', f: 'Al2O3', st: 's', col: '#ece8e0', look: 'powder' },
    Fel: { n: 'Iron (from molten iron)', f: 'Fe', st: 's', col: '#6d6d72', look: 'lump' },
    Csnake: { n: 'Carbon (black foam)', f: 'C', st: 's', col: '#121212', look: 'lump' },
    Ag: { n: 'Silver', f: 'Ag', st: 's', col: '#d9dde2', look: 'crystals', deposit: true },
    Pb: { n: 'Lead', f: 'Pb', st: 's', col: '#6b6e75', look: 'powder', deposit: true },
    Cudep: { n: 'Copper', f: 'Cu', st: 's', col: '#b5562d', look: 'powder', deposit: true },
    Fedep: { n: 'Iron', f: 'Fe', st: 's', col: '#3c3c3c', look: 'powder', deposit: true },
    MgOs: { n: 'Magnesium oxide', f: 'MgO', st: 's', col: '#ffffff', look: 'powder' },
    CuOs: { n: 'Copper(II) oxide', f: 'CuO', st: 's', col: '#1b1b1b', look: 'powder' },
    'Cr2(SO4)3': { n: 'Chromium(III) sulfate', f: 'Cr2(SO4)3', st: 'aq', col: '#2e7d32', cs: 4 },
    MnSO4: { n: 'Manganese(II) sulfate', f: 'MnSO4', st: 'aq', col: '#f7d5e0', cs: 0.3 },
    KCl: { n: 'Potassium chloride', f: 'KCl', st: 'aq' },
    LiOH: { n: 'Lithium hydroxide', f: 'LiOH', st: 'aq', base: 1 },
    NaOHaq: { n: 'Sodium hydroxide', f: 'NaOH', st: 'aq', base: 1 },
    KOHaq: { n: 'Potassium hydroxide', f: 'KOH', st: 'aq', base: 1 },
    NaNO3: { n: 'Sodium nitrate', f: 'NaNO3', st: 'aq' },
    KNO3: { n: 'Potassium nitrate', f: 'KNO3', st: 'aq' },
    Na2SO4: { n: 'Sodium sulfate', f: 'Na2SO4', st: 'aq' },
    K2SO4: { n: 'Potassium sulfate', f: 'K2SO4', st: 'aq' },
    CuCl2: { n: 'Copper(II) chloride', f: 'CuCl2', st: 'aq', col: '#2a9d8f', cs: 2 },
    'Cu(NO3)2': { n: 'Copper(II) nitrate', f: 'Cu(NO3)2', st: 'aq', col: '#1aa39a', cs: 2 },
    HNO3p: { n: 'Nitric acid', f: 'HNO3', st: 'aq', acid: 1 },
    HClp: { n: 'Hydrochloric acid', f: 'HCl', st: 'aq', acid: 1 },
    CH3COOHp: { n: 'Ethanoic acid', f: 'CH3COOH', st: 'aq', pKa: 4.76 },
    NaClp: { n: 'Sodium chloride', f: 'NaCl', st: 'aq' }
  };
  for (var pk in PRODUCTS) {
    if (PRODUCTS.hasOwnProperty(pk)) { PRODUCTS[pk].shelf = false; PRODUCTS[pk].haz = PRODUCTS[pk].haz || []; PRODUCTS[pk].cat = 'product'; CHEM[pk] = PRODUCTS[pk]; }
  }

  /* ----------------------------------------------------------------
   * Ion tables used to generate families of reactions
   * ---------------------------------------------------------------- */
  var CATIONS = {
    Na: { q: 1, name: 'sodium' }, K: { q: 1, name: 'potassium' }, Li: { q: 1, name: 'lithium' },
    Ca: { q: 2, name: 'calcium' }, Mg: { q: 2, name: 'magnesium' }, Zn: { q: 2, name: 'zinc' },
    Fe: { q: 2, name: 'iron(II)', col: '#a9cf8a', cs: 1, ph: 4 }, Cu: { q: 2, name: 'copper(II)', col: '#1e88e5', cs: 2.2, ph: 4.5 },
    Al: { q: 3, name: 'aluminium', ph: 3.5 }, NH4: { q: 1, name: 'ammonium', ph: 5.5 }, Pb: { q: 2, name: 'lead(II)' },
    Ag: { q: 1, name: 'silver' }
  };
  var ANIONS = {
    Cl: { q: 1, name: 'chloride', poly: false }, NO3: { q: 1, name: 'nitrate', poly: true },
    SO4: { q: 2, name: 'sulfate', poly: true }, CH3COO: { q: 1, name: 'ethanoate', poly: true, ph: 8.5 }
  };
  var CUSTOM_COLOR = { CuCl2: '#2a9d8f', 'Cu(NO3)2': '#1aa39a', 'Cu(CH3COO)2': '#2b7fc0' };
  var INSOLUBLE = { CaSO4: '#ffffff', PbSO4: '#ffffff', PbCl2: '#ffffff' };

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function saltFormula(cat, an) {
    var c = CATIONS[cat], a = ANIONS[an];
    var L = global.Chem.lcm(c.q, a.q), nc = L / c.q, na = L / a.q;
    var cpart = cat === 'NH4' ? (nc > 1 ? '(NH4)' + nc : 'NH4') : cat + (nc > 1 ? nc : '');
    var apart = (a.poly && na > 1) ? '(' + an + ')' + na : an + (na > 1 ? na : '');
    if (an === 'CH3COO') return apart + cpart;
    return cpart + apart;
  }

  /* Get (or create) the id of a salt product */
  function saltId(cat, an) {
    var f = saltFormula(cat, an);
    var existing = null;
    Object.keys(CHEM).forEach(function (k) {
      if (!existing && CHEM[k].f === f && CHEM[k].st === 'aq' && !CHEM[k].acid && !CHEM[k].base) existing = k;
    });
    if (existing) return existing;
    var id = f + '_salt';
    if (!CHEM[id]) {
      var c = CATIONS[cat], a = ANIONS[an];
      var insol = INSOLUBLE[f];
      CHEM[id] = {
        n: cap(c.name) + ' ' + a.name, f: f, cat: 'product', shelf: false, haz: [],
        st: insol ? 's' : 'aq', ppt: !!insol,
        col: insol ? insol : (CUSTOM_COLOR[f] || c.col || null), cs: c.cs || 0,
        ph: c.ph || a.ph || undefined
      };
    }
    return id;
  }

  /* ----------------------------------------------------------------
   * Reactions
   * r: reactant ids, p: product ids, cat: catalysts (not consumed)
   * coef: optional explicit coefficients (else auto-balanced)
   * heat: needs the Bunsen burner, air: oxygen comes from the air
   * vessel: recommended glassware
   * hazard: 0 safe, 1 caution, 2 danger, 3 extreme / lethal
   * fx: visual effects
   * ---------------------------------------------------------------- */
  var REACTIONS = [];
  function R(o) { REACTIONS.push(o); }

  /* ---- Special reactions ---- */
  R({ id: 'na_water', name: 'Sodium meets water', type: 'Redox (metal + water)', r: ['Na', 'H2O'], p: ['NaOHaq', 'H2'], vessel: 'beaker', hazard: 2,
    fx: { dart: '#c9ccd1', fizz: 0.8, flame: '#ffb300', pop: 1, steam: 0.3 },
    obs: 'The sodium melts into a silvery ball, fizzes and darts around on the surface. Sometimes the hydrogen catches fire with an orange flame.',
    explain: 'Sodium gives away its outer electron easily, reducing water to hydrogen gas and leaving sodium hydroxide, so the solution becomes alkaline.',
    safety: 'Use a rice-grain sized piece behind a safety screen. Goggles are essential.' });
  R({ id: 'k_water', name: 'Potassium meets water', type: 'Redox (metal + water)', r: ['K', 'H2O'], p: ['KOHaq', 'H2'], vessel: 'beaker', hazard: 3,
    fx: { dart: '#bfc3cc', fizz: 1, flame: '#b57bff', explosion: 1, steam: 0.4 },
    obs: 'Instant lilac flame. The potassium skates violently across the surface and may explode with a crack.',
    explain: 'Potassium is lower in group 1 than sodium. Its outer electron is further from the nucleus, so it is lost even more easily and the reaction is faster.',
    safety: 'Teacher demonstration only, behind a screen. Fragments of molten metal can fly.' });
  R({ id: 'li_water', name: 'Lithium meets water', type: 'Redox (metal + water)', r: ['Li', 'H2O'], p: ['LiOH', 'H2'], vessel: 'beaker', hazard: 1,
    fx: { dart: '#b8bcc4', fizz: 0.6 },
    obs: 'Lithium floats and fizzes steadily until it disappears. No flame.',
    explain: 'Lithium is the least reactive alkali metal. It still produces hydrogen and an alkaline solution.' });

  R({ id: 'agcl', name: 'Silver nitrate test for chloride', type: 'Precipitation', r: ['AgNO3', 'NaCl'], p: ['AgCl', 'NaNO3'], vessel: 'testtube', hazard: 0,
    fx: { ppt: '#fbfbfb' }, obs: 'A thick white precipitate forms instantly.',
    explain: 'Silver ions and chloride ions form insoluble silver chloride: Ag+ + Cl- -> AgCl.' });
  R({ id: 'agcl2', name: 'Silver nitrate and hydrochloric acid', type: 'Precipitation', r: ['AgNO3', 'HCl'], p: ['AgCl', 'HNO3p'], vessel: 'testtube', hazard: 1,
    fx: { ppt: '#fbfbfb' }, obs: 'A white precipitate of silver chloride forms.',
    explain: 'Any soluble chloride gives this white precipitate with acidified silver nitrate.' });
  R({ id: 'agi', name: 'Silver nitrate test for iodide', type: 'Precipitation', r: ['AgNO3', 'KI'], p: ['AgI', 'KNO3'], vessel: 'testtube', hazard: 0,
    fx: { ppt: '#f5e88a' }, obs: 'A pale yellow precipitate forms.',
    explain: 'Silver iodide is insoluble and pale yellow. Chloride gives white, bromide cream, iodide yellow.' });
  R({ id: 'pbi2', name: 'Golden rain', type: 'Precipitation', r: ['Pb(NO3)2', 'KI'], p: ['PbI2', 'KNO3'], vessel: 'testtube', hazard: 1,
    fx: { ppt: '#ffd400', sparkle: 1 }, obs: 'A brilliant yellow precipitate of lead(II) iodide swirls through the liquid.',
    explain: 'Pb2+ + 2I- -> PbI2. Lead iodide is insoluble in cold water. In hot water it dissolves and recrystallises as glittering golden plates.',
    safety: 'Lead compounds are toxic. Wear gloves and dispose of waste properly.' });
  R({ id: 'cuoh2', name: 'Copper(II) ions with sodium hydroxide', type: 'Precipitation', r: ['CuSO4', 'NaOH'], p: ['Cu(OH)2', 'Na2SO4'], vessel: 'testtube', hazard: 0,
    fx: { ppt: '#3d8fe0' }, obs: 'A pale blue jelly-like precipitate forms.',
    explain: 'Cu2+ + 2OH- -> Cu(OH)2. A blue precipitate with NaOH identifies copper(II) ions.' });
  R({ id: 'feoh3', name: 'Iron(III) ions with sodium hydroxide', type: 'Precipitation', r: ['FeCl3', 'NaOH'], p: ['Fe(OH)3', 'NaClp'], vessel: 'testtube', hazard: 0,
    fx: { ppt: '#9a4a12' }, obs: 'An orange-brown (rust coloured) precipitate forms.',
    explain: 'Fe3+ + 3OH- -> Fe(OH)3. Orange-brown identifies iron(III).' });
  R({ id: 'feoh2', name: 'Iron(II) ions with sodium hydroxide', type: 'Precipitation', r: ['FeSO4', 'NaOH'], p: ['Fe(OH)2', 'Na2SO4'], vessel: 'testtube', hazard: 0,
    fx: { ppt: '#4f7d3a' }, obs: 'A dirty green precipitate forms, slowly turning brown at the surface.',
    explain: 'Fe2+ + 2OH- -> Fe(OH)2. Air slowly oxidises it to iron(III) hydroxide.' });
  R({ id: 'baso4', name: 'Barium chloride test for sulfate', type: 'Precipitation', r: ['BaCl2', 'H2SO4'], p: ['BaSO4', 'HClp'], vessel: 'testtube', hazard: 1,
    fx: { ppt: '#ffffff' }, obs: 'A dense white precipitate forms.',
    explain: 'Ba2+ + SO4 2- -> BaSO4, which is extremely insoluble.' });
  R({ id: 'baso4b', name: 'Barium chloride with copper(II) sulfate', type: 'Precipitation', r: ['BaCl2', 'CuSO4'], p: ['BaSO4', 'CuCl2'], vessel: 'testtube', hazard: 1,
    fx: { ppt: '#ffffff' }, obs: 'A white precipitate forms in the blue solution.',
    explain: 'The sulfate ions are removed as barium sulfate. Copper(II) chloride stays in solution.' });
  R({ id: 'cuco3p', name: 'Sodium carbonate with copper(II) sulfate', type: 'Precipitation', r: ['Na2CO3', 'CuSO4'], p: ['CuCO3p', 'Na2SO4'], vessel: 'testtube', hazard: 0,
    fx: { ppt: '#4fb08a' }, obs: 'A blue-green precipitate of copper(II) carbonate forms and the blue colour fades.',
    explain: 'Cu2+ + CO3 2- -> CuCO3.' });

  R({ id: 'cu_hno3c', name: 'Copper with concentrated nitric acid', type: 'Redox', r: ['Cu', 'HNO3c'], p: ['Cu(NO3)2', 'NO2', 'H2O'], vessel: 'conical', hazard: 3,
    fx: { fizz: 0.9, gas: '#8b3a0e', toxic: 'Nitrogen dioxide (NO2)', heat: 1 },
    obs: 'Choking red-brown fumes pour out of the flask and the liquid turns green then blue.',
    explain: 'Concentrated nitric acid is a strong oxidiser. Copper is oxidised to Cu2+ and the nitrate is reduced to nitrogen dioxide.',
    safety: 'NO2 is highly toxic. Only ever in a working fume cupboard.' });
  R({ id: 'bleach_acid', name: 'Bleach mixed with acid', type: 'Redox (dangerous mixture)', r: ['NaClO', 'HCl'], p: ['NaClp', 'Cl2', 'H2O'], vessel: 'beaker', hazard: 3,
    fx: { fizz: 0.6, gas: '#c6e34a', toxic: 'Chlorine (Cl2)' },
    obs: 'A choking yellow-green gas bubbles out: chlorine.',
    explain: 'Hypochlorite and chloride react in acid to make chlorine gas. This is why bleach must never be mixed with acidic toilet cleaners.',
    safety: 'Chlorine was used as a chemical weapon. Never mix bleach with other cleaning products.' });
  R({ id: 'bleach_ammonia', name: 'Bleach mixed with ammonia', type: 'Dangerous mixture', r: ['NaClO', 'NH3'], p: ['NH2Cl', 'NaOHaq'], vessel: 'beaker', hazard: 3,
    fx: { gas: '#e8f1c8', toxic: 'Chloramine vapours' },
    obs: 'Pungent, irritating vapours rise from the mixture.',
    explain: 'Hypochlorite chlorinates ammonia to form chloramines, which attack the lungs.',
    safety: 'A common cause of accidental poisoning at home. Never mix bleach with ammonia-based cleaners.' });
  R({ id: 'toothpaste', name: 'Elephant toothpaste', type: 'Catalytic decomposition', r: ['H2O2'], cat: ['KI'], p: ['H2O', 'O2'], vessel: 'conical', hazard: 1,
    fx: { foam: '#fdfdfd', heat: 1, steam: 0.4 },
    obs: 'A huge column of warm foam erupts out of the flask.',
    explain: 'Iodide ions catalyse the decomposition of hydrogen peroxide. The oxygen gas released is trapped as foam. The catalyst is not used up.',
    safety: 'The foam is hot and contains peroxide. Wear gloves and goggles.' });
  R({ id: 'mno4_h2o2', name: 'Manganate(VII) decolourised by peroxide', type: 'Redox', r: ['KMnO4', 'H2O2', 'H2SO4'], p: ['K2SO4', 'MnSO4', 'O2', 'H2O'],
    coef: [2, 5, 3, 1, 2, 5, 8], vessel: 'conical', hazard: 1,
    fx: { fizz: 0.5 }, obs: 'The deep purple colour vanishes and the solution fizzes with oxygen.',
    explain: 'MnO4- is reduced to almost colourless Mn2+ while hydrogen peroxide is oxidised to oxygen.' });
  R({ id: 'breathalyser', name: 'Dichromate oxidises ethanol', type: 'Redox (oxidation of an alcohol)', r: ['K2Cr2O7', 'C2H5OH', 'H2SO4'], p: ['Cr2(SO4)3', 'K2SO4', 'CH3COOHp', 'H2O'],
    coef: [2, 3, 8, 2, 2, 3, 11], heat: true, vessel: 'rbf', hazard: 2,
    fx: { steam: 0.5 }, obs: 'On warming, the orange solution turns green and smells of vinegar.',
    explain: 'Orange Cr2O7 2- is reduced to green Cr3+ as ethanol is oxidised to ethanoic acid. Old roadside breathalysers used this colour change.',
    safety: 'Dichromate is toxic and carcinogenic. Heat under reflux in a round-bottom flask.' });

  R({ id: 'h2_pop', name: 'Squeaky pop test', type: 'Combustion', r: ['H2', 'O2'], p: ['H2O'], heat: true, air: true, vessel: 'testtube', hazard: 1,
    fx: { pop: 1, flame: '#ffd27a' }, obs: 'A sharp squeaky pop.',
    explain: 'Hydrogen burns rapidly in oxygen to form water. A lit splint makes the hydrogen-air mixture explode on a tiny scale.' });
  R({ id: 'ch4_burn', name: 'Burning methane', type: 'Combustion', r: ['CH4', 'O2'], p: ['CO2', 'H2Og'], heat: true, air: true, vessel: 'beaker', hazard: 1,
    fx: { flame: '#4aa3ff', steam: 0.3 }, obs: 'A steady blue flame. Condensation forms on cool glass.',
    explain: 'Complete combustion of a hydrocarbon gives carbon dioxide and water.' });
  R({ id: 'eth_burn', name: 'Burning ethanol', type: 'Combustion', r: ['C2H5OH', 'O2'], p: ['CO2', 'H2Og'], heat: true, air: true, vessel: 'crucible', hazard: 2,
    fx: { flame: '#5aa8ff' }, obs: 'Ethanol burns with a clean, almost invisible blue flame.',
    explain: 'Ethanol is a fuel. Complete combustion releases carbon dioxide and water.',
    safety: 'Ethanol flames are hard to see in daylight. Keep the bottle well away.' });
  R({ id: 'mg_burn', name: 'Burning magnesium', type: 'Combustion (oxidation)', r: ['Mg', 'O2'], p: ['MgOs'], heat: true, air: true, vessel: 'crucible', hazard: 1,
    fx: { light: 1, flame: '#ffffff', smoke: '#f4f4f4', sparks: 0.5 }, obs: 'A blinding white light and clouds of white smoke. A white ash is left.',
    explain: 'Magnesium combines with oxygen in a very exothermic reaction to form magnesium oxide.',
    safety: 'Do not look directly at the flame. It contains ultraviolet light.' });
  R({ id: 's_burn', name: 'Burning sulfur', type: 'Combustion', r: ['S', 'O2'], p: ['SO2'], heat: true, air: true, vessel: 'crucible', hazard: 2,
    fx: { flame: '#3c6cff', gas: '#e9e6c8', toxic: 'Sulfur dioxide (SO2)' }, obs: 'Sulfur melts to a red-brown liquid and burns with a pale blue flame, releasing a choking gas.',
    explain: 'Sulfur dioxide is an acidic oxide and one cause of acid rain. It is also the first step in making sulfuric acid.' });
  R({ id: 'c_burn', name: 'Burning carbon', type: 'Combustion', r: ['C', 'O2'], p: ['CO2'], heat: true, air: true, vessel: 'crucible', hazard: 0,
    fx: { glow: '#ff5a1f', sparks: 0.3 }, obs: 'The charcoal glows bright orange-red.',
    explain: 'Carbon combines with oxygen to make carbon dioxide.' });
  R({ id: 'cu_oxid', name: 'Heating copper in air', type: 'Oxidation', r: ['Cu', 'O2'], p: ['CuOs'], heat: true, air: true, vessel: 'crucible', hazard: 0,
    fx: { glow: '#ff7a2a' }, obs: 'The shiny copper is coated with black copper(II) oxide.',
    explain: 'Copper reacts with oxygen when heated. The mass increases because oxygen is gained.' });
  R({ id: 'thermite', name: 'Thermite reaction', type: 'Redox (displacement)', r: ['Fe2O3', 'Al'], p: ['Al2O3', 'Fel'], heat: true, vessel: 'crucible', hazard: 3,
    fx: { light: 1, sparks: 1, flame: '#ffcf4a', explosion: 2, smoke: '#d9d4cc' },
    obs: 'A shower of white-hot sparks. Molten iron forms at around 2500 C.',
    explain: 'Aluminium is more reactive than iron, so it takes the oxygen. Railway workers use this reaction to weld tracks together.',
    safety: 'Teacher demonstration outdoors only.' });
  R({ id: 'fe_s', name: 'Iron and sulfur', type: 'Synthesis', r: ['Fe', 'S'], p: ['FeS'], heat: true, vessel: 'testtube', hazard: 1,
    fx: { glow: '#ff6a00' }, obs: 'The mixture glows red and the glow spreads by itself. A black solid forms.',
    explain: 'Unlike the mixture, iron(II) sulfide is a new compound: it is no longer magnetic.' });
  R({ id: 'na_cl2', name: 'Sodium burning in chlorine', type: 'Synthesis', r: ['Na', 'Cl2'], p: ['NaClp'], heat: true, vessel: 'beaker', hazard: 3,
    fx: { flame: '#ffb300', light: 0.6, smoke: '#ffffff', toxic: 'Excess chlorine' }, obs: 'A brilliant yellow flame and clouds of white sodium chloride smoke.',
    explain: 'A toxic metal and a toxic gas combine to make table salt: 2Na + Cl2 -> 2NaCl.' });

  R({ id: 'cuso4_dehyd', name: 'Dehydrating blue copper sulfate', type: 'Thermal decomposition', r: ['CuSO4.5H2O'], p: ['CuSO4s', 'H2Og'], heat: true, vessel: 'testtube', hazard: 0,
    fx: { steam: 0.8 }, obs: 'The blue crystals turn to a white powder and steam condenses near the mouth of the tube.',
    explain: 'Heating removes the water of crystallisation. The reaction is reversible.' });
  R({ id: 'cuso4_rehyd', name: 'Rehydrating anhydrous copper sulfate', type: 'Hydration (test for water)', r: ['CuSO4s', 'H2O'], p: ['CuSO4aq'], coef: [1, 5, 1], vessel: 'testtube', hazard: 0,
    fx: { heat: 1 }, obs: 'The white powder turns blue and the tube gets warm.',
    explain: 'White anhydrous copper sulfate turning blue is the chemical test for water.' });
  R({ id: 'cuco3_heat', name: 'Heating copper(II) carbonate', type: 'Thermal decomposition', r: ['CuCO3'], p: ['CuOs', 'CO2'], heat: true, vessel: 'testtube', hazard: 0,
    fx: { fizz: 0.2 }, obs: 'The green powder turns black. The gas given off turns limewater milky.',
    explain: 'Metal carbonates break down on heating into the metal oxide and carbon dioxide.' });
  R({ id: 'caco3_heat', name: 'Heating limestone', type: 'Thermal decomposition', r: ['CaCO3'], p: ['CaO', 'CO2'], heat: true, vessel: 'crucible', hazard: 0,
    fx: { glow: '#fff1c4' }, obs: 'The chips glow with a bright white light (limelight) and crumble.',
    explain: 'Calcium carbonate needs strong heating to decompose into quicklime and carbon dioxide.' });
  R({ id: 'nh4cl_naoh', name: 'Ammonium salt with alkali', type: 'Acid-base (test for NH4+)', r: ['NH4Cl', 'NaOH'], p: ['NaClp', 'NH3g', 'H2O'], heat: true, vessel: 'testtube', hazard: 1,
    fx: { gas: '#f2f2f2', smell: 'Sharp, pungent smell of ammonia' }, obs: 'A pungent gas is released that turns damp red litmus paper blue.',
    explain: 'Warming any ammonium compound with an alkali releases ammonia gas.' });
  R({ id: 'nh4cl_heat', name: 'Heating ammonium chloride', type: 'Reversible thermal decomposition', r: ['NH4Cl'], p: ['NH3g', 'HClg'], heat: true, vessel: 'testtube', hazard: 1,
    fx: { smoke: '#ffffff' }, obs: 'The white solid disappears at the bottom and white smoke reforms near the cool top of the tube.',
    explain: 'NH4Cl <=> NH3 + HCl. On cooling the gases recombine into white ammonium chloride.' });
  R({ id: 'sugar_snake', name: 'Carbon snake', type: 'Dehydration', r: ['C12H22O11'], cat: ['H2SO4c'], p: ['Csnake', 'H2Og'], vessel: 'beaker', hazard: 2,
    fx: { snake: 1, steam: 1, heat: 1, smell: 'Sharp smell of burnt sugar and acid fumes' },
    obs: 'The sugar turns yellow, brown, then black. A steaming column of black carbon rises out of the beaker.',
    explain: 'Concentrated sulfuric acid removes hydrogen and oxygen as water, leaving carbon. The heat released turns the water to steam, which puffs the carbon up.',
    safety: 'Very hot and releases acid fumes. Fume cupboard only.' });
  R({ id: 'limewater', name: 'Limewater test for carbon dioxide', type: 'Precipitation', r: ['Ca(OH)2', 'CO2'], p: ['CaCO3p', 'H2O'], vessel: 'testtube', hazard: 0,
    fx: { ppt: '#ffffff' }, obs: 'The clear limewater turns milky (cloudy white).',
    explain: 'Carbon dioxide reacts with calcium hydroxide to form insoluble calcium carbonate.' });
  R({ id: 'i2_sublime', name: 'Iodine sublimes', type: 'Physical change (sublimation)', r: ['I2'], p: ['I2g'], heat: true, vessel: 'rbf', hazard: 1,
    fx: { gas: '#8e2bd1' }, obs: 'A beautiful violet vapour fills the flask. Crystals reform on cold glass.',
    explain: 'Iodine goes straight from solid to gas without melting at normal pressure. No new substance is made.' });
  R({ id: 'cl2_ki', name: 'Chlorine displaces iodine', type: 'Halogen displacement', r: ['Cl2', 'KI'], p: ['KCl', 'I2aq'], vessel: 'testtube', hazard: 2,
    fx: {}, obs: 'The colourless solution turns brown as iodine is released.',
    explain: 'Chlorine is more reactive than iodine, so it oxidises iodide ions to iodine: Cl2 + 2I- -> 2Cl- + I2.' });

  /* Reactions that only happen in a dry vessel (no liquid covering the solid) */
  ['cuso4_dehyd', 'cuco3_heat', 'caco3_heat', 'nh4cl_heat', 'i2_sublime', 'fe_s', 'thermite'].forEach(function (id) {
    REACTIONS.forEach(function (r) { if (r.id === id) r.dry = true; });
  });

  /* ---- Generated families ---- */
  var ACIDS = [
    { id: 'HCl', an: 'Cl' }, { id: 'HNO3', an: 'NO3' }, { id: 'H2SO4', an: 'SO4' }, { id: 'CH3COOH', an: 'CH3COO' },
    { id: 'H2SO4c', an: 'SO4', conc: true }, { id: 'HNO3c', an: 'NO3', conc: true }
  ];
  var BASES = [{ id: 'NaOH', cat: 'Na' }, { id: 'KOH', cat: 'K' }, { id: 'Ca(OH)2', cat: 'Ca' }, { id: 'NH3', cat: 'NH4' }, { id: 'NaOHs', cat: 'Na' }];

  ACIDS.forEach(function (a) {
    BASES.forEach(function (b) {
      var salt = saltId(b.cat, a.an);
      var p = b.cat === 'NH4' ? [salt] : [salt, 'H2O'];
      var hot = a.conc || b.id === 'NaOHs';
      R({ id: 'neut_' + a.id + '_' + b.id, gen: 'neut', name: CHEM[a.id].n + ' + ' + CHEM[b.id].n, type: 'Neutralisation',
        r: [a.id, b.id], p: p, vessel: 'conical', hazard: hot ? 2 : 0,
        fx: hot ? { heat: 2, steam: 0.8, spit: 1 } : { heat: 0.5 },
        obs: hot ? 'The mixture gets very hot, may boil and spit.' : 'No dramatic change, but the flask gets slightly warm. Add an indicator to watch the pH change.',
        explain: 'Acid + alkali -> salt + water. The H+ ions from the acid and OH- ions from the alkali combine: H+ + OH- -> H2O.' +
          (b.cat === 'NH4' ? ' With ammonia, the NH3 accepts the H+ to make an ammonium salt.' : '') + ' Titrations are done in a conical flask so it can be swirled without splashing.',
        safety: hot ? 'Concentrated acids and solid alkalis release a lot of heat when they neutralise.' : '' });
    });
  });

  var METALS = [
    { id: 'Mg', cat: 'Mg', fizz: 0.9, heat: 1 }, { id: 'Zn', cat: 'Zn', fizz: 0.55 }, { id: 'Fe', cat: 'Fe', fizz: 0.3 }, { id: 'Al', cat: 'Al', fizz: 0.35 }
  ];
  ['HCl', 'H2SO4', 'CH3COOH'].forEach(function (aid) {
    var a = ACIDS.filter(function (x) { return x.id === aid; })[0];
    METALS.forEach(function (m) {
      var salt = saltId(m.cat, a.an);
      var weak = aid === 'CH3COOH';
      R({ id: 'metal_' + m.id + '_' + aid, gen: 'metal', name: CHEM[m.id].n + ' + ' + CHEM[aid].n, type: 'Metal + acid (redox)',
        r: [m.id, aid], p: [salt, 'H2'], vessel: 'testtube', hazard: 1,
        fx: { fizz: weak ? m.fizz * 0.4 : m.fizz, heat: m.heat || 0 },
        obs: (m.fizz > 0.8 ? 'Vigorous fizzing' : (m.fizz > 0.5 ? 'Steady fizzing' : 'Slow bubbling')) + ' as hydrogen is given off. The metal slowly dissolves.' +
          (m.cat === 'Fe' ? ' The solution turns pale green (iron(II) ions).' : '') + (m.cat === 'Al' ? ' It starts slowly because of the protective oxide layer.' : ''),
        explain: 'Metal + acid -> salt + hydrogen. Only metals above hydrogen in the reactivity series do this. Test the gas with a lit splint: squeaky pop.' +
          (weak ? ' Ethanoic acid is weak, so the reaction is slower.' : '') });
    });
  });
  [{ id: 'Na', cat: 'Na', fl: '#ffb300' }, { id: 'K', cat: 'K', fl: '#b57bff' }, { id: 'Li', cat: 'Li', fl: '#ff3355' }].forEach(function (m) {
    R({ id: 'alk_' + m.id + '_HCl', gen: 'alk', name: CHEM[m.id].n + ' + hydrochloric acid', type: 'Metal + acid (violent)', r: [m.id, 'HCl'],
      p: [saltId(m.cat, 'Cl'), 'H2'], vessel: 'beaker', hazard: 3, priority: 5,
      fx: { dart: '#cccccc', fizz: 1, flame: m.fl, explosion: 2, steam: 0.5 },
      obs: 'An extremely violent reaction. The metal bursts into flame and may explode, spraying acid.',
      explain: 'Group 1 metals react with the water already, and acid makes it even faster. Schools never do this experiment.',
      safety: 'Never add alkali metals to acids.' });
  });

  var CARBONATES = [{ id: 'CaCO3', cat: 'Ca', fizz: 0.7 }, { id: 'Na2CO3', cat: 'Na', fizz: 0.8 }, { id: 'NaHCO3', cat: 'Na', fizz: 1, foam: 1 }, { id: 'CuCO3', cat: 'Cu', fizz: 0.6 }];
  ['HCl', 'HNO3', 'H2SO4', 'CH3COOH'].forEach(function (aid) {
    var a = ACIDS.filter(function (x) { return x.id === aid; })[0];
    CARBONATES.forEach(function (c) {
      var salt = saltId(c.cat, a.an);
      var isFoam = c.foam && aid === 'CH3COOH';
      var fx = isFoam ? { foam: '#fff8e6', fizz: 1 } : { fizz: c.fizz };
      R({ id: 'carb_' + c.id + '_' + aid, gen: 'carb', name: CHEM[c.id].n + ' + ' + CHEM[aid].n, type: 'Acid + carbonate',
        r: [c.id, aid], p: [salt, 'H2O', 'CO2'], vessel: isFoam ? 'conical' : 'conical', hazard: 0, fx: fx,
        obs: (isFoam ? 'A volcano of foam rushes up and out of the flask.' : 'Lots of fizzing as a colourless gas is produced.') +
          (c.cat === 'Cu' ? ' The green solid dissolves to give a blue solution.' : '') +
          (c.id === 'CaCO3' && aid === 'H2SO4' ? ' The fizzing soon stops because insoluble calcium sulfate coats the chips.' : ''),
        explain: 'Acid + carbonate -> salt + water + carbon dioxide. Bubble the gas through limewater to prove it is CO2.' });
    });
  });

  [{ id: 'CuO', cat: 'Cu' }, { id: 'MgO', cat: 'Mg' }].forEach(function (o) {
    ['HCl', 'HNO3', 'H2SO4'].forEach(function (aid) {
      var a = ACIDS.filter(function (x) { return x.id === aid; })[0];
      R({ id: 'oxide_' + o.id + '_' + aid, gen: 'oxide', name: CHEM[o.id].n + ' + ' + CHEM[aid].n, type: 'Acid + metal oxide',
        r: [o.id, aid], p: [saltId(o.cat, a.an), 'H2O'], vessel: 'beaker', hazard: 0, fx: {},
        obs: o.cat === 'Cu' ? 'The black powder disappears and the solution turns blue.' : 'The white powder dissolves to give a colourless solution.',
        explain: 'Acid + metal oxide -> salt + water. Warming speeds it up. Filter off excess oxide and evaporate to grow salt crystals.' });
    });
  });

  /* Metal displacement from salt solutions */
  var SALT_SOLS = [{ id: 'CuSO4', metal: 'Cu', an: 'SO4', dep: 'Cudep', depName: 'reddish-brown copper' },
    { id: 'AgNO3', metal: 'Ag', an: 'NO3', dep: 'Ag', depName: 'glittering silver crystals' },
    { id: 'FeSO4', metal: 'Fe', an: 'SO4', dep: 'Fedep', depName: 'dark grey iron' },
    { id: 'Pb(NO3)2', metal: 'Pb', an: 'NO3', dep: 'Pb', depName: 'grey lead' }];
  var SERIES = ['K', 'Na', 'Li', 'Ca', 'Mg', 'Al', 'Zn', 'Fe', 'Pb', 'H', 'Cu', 'Ag', 'Au'];
  [{ id: 'Mg', cat: 'Mg' }, { id: 'Zn', cat: 'Zn' }, { id: 'Fe', cat: 'Fe' }, { id: 'Cu', cat: 'Cu' }, { id: 'Al', cat: 'Al' }].forEach(function (m) {
    SALT_SOLS.forEach(function (s) {
      if (SERIES.indexOf(m.cat) >= SERIES.indexOf(s.metal)) return;
      var salt = saltId(m.cat, s.an);
      R({ id: 'disp_' + m.id + '_' + s.id, gen: 'disp', name: CHEM[m.id].n + ' in ' + CHEM[s.id].n, type: 'Displacement (redox)',
        r: [m.id, s.id], p: [salt, s.dep], vessel: 'beaker', hazard: 0,
        fx: { deposit: CHEM[s.dep].col, heat: m.cat === 'Mg' ? 1 : 0.3 },
        obs: 'A coating of ' + s.depName + ' forms on the ' + CHEM[m.id].n.toLowerCase() + '.' +
          (s.metal === 'Cu' ? ' The blue colour of the solution fades.' : '') + (m.cat === 'Cu' ? ' The solution slowly turns blue.' : '') +
          (m.cat === 'Fe' && s.metal === 'Cu' ? ' The solution turns pale green.' : ''),
        explain: CHEM[m.id].n.split(' ')[0] + ' is more reactive than ' + s.metal + ', so it gives electrons to the ' + s.metal + ' ions and pushes the metal out of solution.' });
    });
  });

  /* Hints when nothing happens */
  var HINTS = [
    { has: ['Cu', 'HCl'], msg: 'Copper is below hydrogen in the reactivity series, so it cannot displace hydrogen from dilute acids.' },
    { has: ['Cu', 'H2SO4'], msg: 'Copper is below hydrogen in the reactivity series, so dilute sulfuric acid does not attack it.' },
    { has: ['Cu', 'HNO3'], msg: 'Dilute nitric acid attacks copper only slowly. Try the concentrated acid (in a fume cupboard!).' },
    { has: ['CuO'], heatless: true, msg: 'Copper(II) oxide reacts faster with warm acid. Did you add an acid?' },
    { has: ['H2O2'], msg: 'Hydrogen peroxide decomposes very slowly by itself. Try adding a catalyst such as potassium iodide.' },
    { has: ['C12H22O11', 'H2SO4'], msg: 'Dilute sulfuric acid just dissolves sugar. The dehydration needs the concentrated acid.' },
    { has: ['Mg'], needsHeatFor: 'O2', msg: 'Magnesium needs a flame to start burning. Put it in a crucible and turn on the Bunsen burner.' },
    { has: ['C2H5OH'], needsHeatFor: 'O2', msg: 'Ethanol needs a flame to ignite. Try heating it in a crucible.' },
    { has: ['H2'], needsHeatFor: 'O2', msg: 'Hydrogen needs a lit splint. Turn on the burner to test it.' }
  ];

  /* Indicator colour functions */
  function lerpHex(a, b, t) {
    t = Math.max(0, Math.min(1, t));
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
    var g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
    var bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }
  function scale(stops, x) {
    for (var i = 0; i < stops.length - 1; i++) {
      if (x <= stops[i + 1][0]) return lerpHex(stops[i][1], stops[i + 1][1], (x - stops[i][0]) / (stops[i + 1][0] - stops[i][0]));
    }
    return stops[stops.length - 1][1];
  }
  var INDICATORS = {
    univ: function (pH) { return { c: scale([[0, '#d50000'], [2, '#ff3d00'], [4, '#ff9100'], [5.5, '#ffd600'], [7, '#2fbf3a'], [8.5, '#1e88e5'], [10, '#3949ab'], [12, '#6a1b9a'], [14, '#4a0072']], pH), a: 0.85 }; },
    phph: function (pH) { return pH < 8.2 ? null : { c: scale([[8.2, '#ffd1ea'], [9.5, '#ff2fa8'], [14, '#d4007a']], pH), a: Math.min(0.9, 0.3 + (pH - 8.2) * 0.4) }; },
    mo: function (pH) { return { c: scale([[0, '#e5282b'], [3.1, '#ef3b2c'], [4.4, '#ffb300'], [14, '#ffd54f']], pH), a: 0.75 }; },
    litmus: function (pH) { return { c: scale([[0, '#d32f2f'], [5, '#d32f2f'], [6.5, '#8e44ad'], [8, '#1e4fd8'], [14, '#1e4fd8']], pH), a: 0.8 }; },
    btb: function (pH) { return { c: scale([[0, '#f6d32d'], [6, '#f6d32d'], [7, '#3ca24b'], [7.6, '#1f62c9'], [14, '#1f62c9']], pH), a: 0.8 }; }
  };

  var VESSELS = {
    testtube: { name: 'Test tube', cap: 20 },
    beaker: { name: 'Beaker', cap: 250 },
    conical: { name: 'Conical flask', cap: 250 },
    rbf: { name: 'Round-bottom flask', cap: 250 },
    crucible: { name: 'Crucible', cap: 30 }
  };

  var CATEGORIES = [
    { id: 'all', name: 'All' }, { id: 'element', name: 'Elements' }, { id: 'gas', name: 'Gases' },
    { id: 'acid', name: 'Acids' }, { id: 'base', name: 'Alkalis' }, { id: 'salt', name: 'Salts' },
    { id: 'oxide', name: 'Oxides' }, { id: 'organic', name: 'Organic' }, { id: 'compound', name: 'Other' },
    { id: 'indicator', name: 'Indicators' }
  ];

  var HAZARD_INFO = {
    corrosive: { label: 'Corrosive', tip: 'Destroys skin and eyes. Wear gloves and goggles.' },
    toxic: { label: 'Toxic', tip: 'Harmful or fatal if inhaled, swallowed or absorbed.' },
    flammable: { label: 'Flammable', tip: 'Catches fire easily. Keep away from flames.' },
    oxidizer: { label: 'Oxidiser', tip: 'Makes other materials burn more fiercely.' },
    explosive: { label: 'Explosive', tip: 'Can explode.' },
    harmful: { label: 'Harmful', tip: 'May cause harm. Handle with care.' },
    irritant: { label: 'Irritant', tip: 'Irritates skin, eyes or lungs.' },
    water: { label: 'Reacts with water', tip: 'Releases flammable gas on contact with water.' }
  };

  global.LabData = {
    CHEM: CHEM, REACTIONS: REACTIONS, HINTS: HINTS, INDICATORS: INDICATORS, VESSELS: VESSELS,
    CATEGORIES: CATEGORIES, HAZARD_INFO: HAZARD_INFO, SERIES: SERIES, lerpHex: lerpHex
  };
})(typeof window !== 'undefined' ? window : globalThis);
