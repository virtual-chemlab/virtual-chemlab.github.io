/* ChemLab Virtual - animated industrial chemistry processes */
(function (global) {
  'use strict';
  var UI = global.UI, $ = UI.$, esc = UI.esc, Chem = global.Chem, SND = global.LabAudio;
  var NS = 'http://www.w3.org/2000/svg';

  /* ------------------------------------------------------------
   * Process definitions. Coordinates use a 900 x 420 canvas.
   * units: k = kind (source, product, furnace, tower, reactor, tank, cooler,
   *        compressor, column, cell, layer, well, pool, gauze, power, rig)
   * pipes: d = SVG path, c = colour of the moving material
   * ------------------------------------------------------------ */
  var PROCESSES = [
    {
      id: 'contact', name: 'Sulfuric acid', sub: 'The Contact process', icon: '#f2dc2e',
      intro: 'Sulfuric acid is made from sulfur, air and water. More of it is made than any other chemical, which is why its output is used to judge how industrialised a country is.',
      units: [
        { id: 'srcS', k: 'source', x: 20, y: 60, w: 110, h: 50, label: 'Molten sulfur', col: '#f2dc2e' },
        { id: 'srcAir', k: 'source', x: 20, y: 300, w: 110, h: 50, label: 'Dry air', col: '#cfe8ff' },
        { id: 'burner', k: 'furnace', x: 170, y: 40, w: 130, h: 110, label: 'Sulfur burner' },
        { id: 'purifier', k: 'tower', x: 170, y: 250, w: 130, h: 110, label: 'Purifier & dryer' },
        { id: 'conv', k: 'reactor', x: 360, y: 60, w: 140, h: 300, label: 'Converter', sub: 'V2O5 catalyst beds' },
        { id: 'abs', k: 'tower', x: 570, y: 60, w: 120, h: 300, label: 'Absorption tower' },
        { id: 'dil', k: 'tank', x: 760, y: 200, w: 120, h: 130, label: 'Dilution tank', col: '#e8d9a8' },
        { id: 'prod', k: 'product', x: 760, y: 50, w: 120, h: 70, label: 'Sulfuric acid 98%', col: '#e8d9a8' }
      ],
      pipes: [
        { id: 'p1', d: 'M130 85 H170', c: '#f2dc2e' },
        { id: 'p2', d: 'M130 325 H150 V130 H170', c: '#cfe8ff' },
        { id: 'p3', d: 'M235 150 V250', c: '#e9e6c8' },
        { id: 'p4', d: 'M300 305 H360', c: '#e9e6c8' },
        { id: 'p5', d: 'M500 90 H535 V330 H570', c: '#ffffff' },
        { id: 'p9', d: 'M760 230 H730 V30 H630 V60', c: '#e8d9a8' },
        { id: 'p6', d: 'M630 360 V395 H820 V330', c: '#c9a227' },
        { id: 'p7', d: 'M900 265 H880', c: '#7fd3ff', label: 'water' },
        { id: 'p8', d: 'M820 200 V120', c: '#e8d9a8' }
      ],
      steps: [
        { t: 'Burning sulfur', u: ['srcS', 'srcAir', 'burner'], p: ['p1', 'p2'], eq: 'S + O2 -> SO2', cond: { Temperature: 'about 1000 C', Energy: 'exothermic' },
          txt: 'Molten sulfur is sprayed into a furnace and burned in excess dry air. Each sulfur atom picks up two oxygen atoms to make sulfur dioxide gas.' },
        { t: 'Cleaning the gas', u: ['purifier'], p: ['p3'], cond: { Why: 'protects the catalyst' },
          txt: 'The hot gas is cooled, dust is removed and it is dried by bubbling through concentrated sulfuric acid. Dust and arsenic impurities would poison the catalyst in the next stage.' },
        { t: 'The converter', u: ['conv'], p: ['p4'], eq: '2SO2 + O2 <=> 2SO3', cond: { Temperature: '450 C', Pressure: '1 to 2 atm', Catalyst: 'vanadium(V) oxide' },
          txt: 'Sulfur dioxide and oxygen pass over layers of catalyst. The reaction is reversible and exothermic. A lower temperature would give more SO3 but too slowly, so 450 C is a compromise. Conversion already reaches about 99.5%, so high pressure is not worth the cost. The gas is cooled between the catalyst beds.' },
        { t: 'Absorption', u: ['abs'], p: ['p5', 'p9'], eq: 'SO3 + H2SO4 -> H2S2O7', cond: { Absorber: '98% sulfuric acid' },
          txt: 'Sulfur trioxide is absorbed into concentrated sulfuric acid, forming oleum (fuming sulfuric acid). It is not dissolved straight into water because that reaction is so exothermic it makes a dangerous acid mist that is hard to collect.' },
        { t: 'Dilution', u: ['dil', 'prod'], p: ['p6', 'p7', 'p8'], eq: 'H2S2O7 + H2O -> 2H2SO4', cond: { Uses: 'fertilisers, detergents, paints, car batteries' },
          txt: 'The oleum is carefully diluted with water to give sulfuric acid of the required concentration. Most of it goes into making fertilisers such as ammonium sulfate and superphosphate.' }
      ]
    },
    {
      id: 'ostwald', name: 'Nitric acid', sub: 'The Ostwald process', icon: '#8b3a0e',
      intro: 'Nitric acid is made by oxidising ammonia from the Haber process. It is used to make fertilisers such as ammonium nitrate, and also nylon and dyes.',
      units: [
        { id: 'srcN', k: 'source', x: 20, y: 60, w: 110, h: 50, label: 'Ammonia gas', col: '#f2f2f2' },
        { id: 'srcAir', k: 'source', x: 20, y: 300, w: 110, h: 50, label: 'Air', col: '#cfe8ff' },
        { id: 'conv', k: 'gauze', x: 180, y: 60, w: 150, h: 200, label: 'Catalytic converter', sub: 'Pt/Rh gauze' },
        { id: 'cool', k: 'cooler', x: 400, y: 60, w: 140, h: 160, label: 'Cooler / oxidiser' },
        { id: 'abs', k: 'tower', x: 610, y: 60, w: 120, h: 300, label: 'Absorption tower' },
        { id: 'water', k: 'source', x: 770, y: 50, w: 110, h: 50, label: 'Water', col: '#7fd3ff' },
        { id: 'prod', k: 'product', x: 770, y: 300, w: 110, h: 60, label: 'Nitric acid ~60%', col: '#f5f1c8' }
      ],
      pipes: [
        { id: 'p1', d: 'M130 85 H180', c: '#f2f2f2' },
        { id: 'p2', d: 'M130 325 H155 V200 H180', c: '#cfe8ff' },
        { id: 'p3', d: 'M330 120 H400', c: '#f0f0f0' },
        { id: 'p4', d: 'M540 140 H575 V330 H610', c: '#a0461a' },
        { id: 'p5', d: 'M770 75 H670 V60', c: '#7fd3ff' },
        { id: 'p7', d: 'M650 60 V28 H470 V60', c: '#f0f0f0' },
        { id: 'p6', d: 'M730 330 H770', c: '#f5f1c8' }
      ],
      steps: [
        { t: 'Ammonia meets air', u: ['srcN', 'srcAir'], p: ['p1', 'p2'], cond: { Ratio: 'about 1 part ammonia to 10 parts air' },
          txt: 'Ammonia gas from the Haber process is mixed with plenty of air, which supplies the oxygen.' },
        { t: 'Catalytic oxidation', u: ['conv'], p: ['p1', 'p2', 'p3'], eq: '4NH3 + 5O2 -> 4NO + 6H2O', cond: { Temperature: 'about 900 C', Pressure: '4 to 10 atm', Catalyst: 'platinum-rhodium gauze' },
          txt: 'The mixture is blown through a fine gauze of platinum and rhodium. The reaction is so exothermic that once started it keeps the gauze glowing red hot without extra heating. Contact time is a fraction of a millisecond.' },
        { t: 'Oxidising nitrogen monoxide', u: ['cool'], p: ['p3', 'p4'], eq: '2NO + O2 -> 2NO2', cond: { Colour: 'colourless NO turns brown' },
          txt: 'The gases are cooled and the colourless nitrogen monoxide reacts with more oxygen to form brown nitrogen dioxide.' },
        { t: 'Absorption in water', u: ['abs', 'water'], p: ['p4', 'p5', 'p7'], eq: '3NO2 + H2O -> 2HNO3 + NO', cond: { Recycling: 'NO is sent back' },
          txt: 'Nitrogen dioxide is absorbed in water flowing down the tower. Nitric acid forms and the nitrogen monoxide released is recycled to be oxidised again.' },
        { t: 'Overall', u: ['prod'], p: ['p6'], eq: '4NO2 + O2 + 2H2O -> 4HNO3', cond: { Product: 'about 60% nitric acid' },
          txt: 'With enough oxygen, all of the nitrogen dioxide ends up as nitric acid. Most is reacted with ammonia to make ammonium nitrate fertiliser.' }
      ]
    },
    {
      id: 'haber', name: 'Ammonia & fertilisers', sub: 'Haber process to NPK', icon: '#3050f8',
      intro: 'Plants need nitrogen but cannot use the N2 in air. The Haber process fixes nitrogen as ammonia, which is turned into fertilisers that feed about half of the people on Earth.',
      units: [
        { id: 'srcN', k: 'source', x: 20, y: 40, w: 120, h: 50, label: 'N2 from air', col: '#9fb3ff' },
        { id: 'srcH', k: 'source', x: 20, y: 140, w: 120, h: 50, label: 'H2 from natural gas', col: '#ffffff' },
        { id: 'comp', k: 'compressor', x: 180, y: 80, w: 90, h: 90, label: 'Compressor' },
        { id: 'reac', k: 'reactor', x: 320, y: 40, w: 130, h: 230, label: 'Reactor', sub: 'iron catalyst' },
        { id: 'cond', k: 'cooler', x: 500, y: 60, w: 130, h: 120, label: 'Condenser' },
        { id: 'tank', k: 'tank', x: 500, y: 260, w: 130, h: 100, label: 'Liquid ammonia', col: '#e6ecff' },
        { id: 'acid', k: 'source', x: 670, y: 270, w: 110, h: 50, label: 'HNO3 / H2SO4', col: '#f5f1c8' },
        { id: 'neut', k: 'tank', x: 670, y: 60, w: 110, h: 130, label: 'Neutraliser', col: '#ffffff' },
        { id: 'gran', k: 'compressor', x: 805, y: 70, w: 85, h: 85, label: 'Granulator' },
        { id: 'prod', k: 'product', x: 795, y: 280, w: 100, h: 70, label: 'NPK fertiliser', col: '#9ccf6a' }
      ],
      pipes: [
        { id: 'p1', d: 'M140 65 H160 V110 H180', c: '#9fb3ff' },
        { id: 'p2', d: 'M140 165 H160 V140 H180', c: '#ffffff' },
        { id: 'p3', d: 'M270 125 H320', c: '#c9d4ff' },
        { id: 'p4', d: 'M450 100 H500', c: '#c9d4ff' },
        { id: 'p5', d: 'M565 60 V20 H225 V80', c: '#9fb3ff' },
        { id: 'p6', d: 'M565 180 V260', c: '#e6ecff' },
        { id: 'p7', d: 'M630 310 H650 V150 H670', c: '#e6ecff' },
        { id: 'p8', d: 'M725 270 V190', c: '#f5f1c8' },
        { id: 'p9', d: 'M780 110 H805', c: '#ffffff' },
        { id: 'p10', d: 'M848 155 V280', c: '#9ccf6a' }
      ],
      steps: [
        { t: 'Raw materials', u: ['srcN', 'srcH'], p: ['p1', 'p2'], eq: 'CH4 + H2O -> CO + 3H2', cond: { Nitrogen: 'fractional distillation of liquid air', Hydrogen: 'steam reforming of methane' },
          txt: 'Nitrogen comes from the air. Hydrogen is made by reacting natural gas with steam. The gases are purified because sulfur compounds would poison the catalyst.' },
        { t: 'Compression', u: ['comp'], p: ['p1', 'p2', 'p3'], cond: { Pressure: 'about 200 atm', Ratio: '1 N2 : 3 H2' },
          txt: 'The gases are mixed in a 1 to 3 ratio and compressed. Four molecules of gas become two molecules of ammonia, so high pressure pushes the equilibrium to the right.' },
        { t: 'The reactor', u: ['reac'], p: ['p3', 'p4'], eq: 'N2 + 3H2 <=> 2NH3', cond: { Temperature: '400 to 450 C', Pressure: '200 atm', Catalyst: 'iron' },
          txt: 'The forward reaction is exothermic, so low temperature would give a better yield but would be far too slow. 450 C with an iron catalyst is the compromise. Only about 15% turns into ammonia on each pass.' },
        { t: 'Condense and recycle', u: ['cond', 'tank'], p: ['p4', 'p5', 'p6'], cond: { 'Boiling point of NH3': '-33 C', 'Overall yield': 'about 98%' },
          txt: 'Ammonia condenses to a liquid at a much higher temperature than nitrogen or hydrogen, so cooling separates it. The unreacted gases are pumped back to the reactor, so almost nothing is wasted.' },
        { t: 'Making fertiliser salts', u: ['neut', 'acid'], p: ['p7', 'p8'], eq: 'NH3 + HNO3 -> NH4NO3', cond: { Also: '2NH3 + H2SO4 -> (NH4)2SO4' },
          txt: 'Ammonia is neutralised with nitric acid (from the Ostwald process) to make ammonium nitrate, or with sulfuric acid (from the Contact process) to make ammonium sulfate. Both are rich in nitrogen.' },
        { t: 'NPK blending', u: ['gran', 'prod'], p: ['p9', 'p10'], eq: 'Ca3(PO4)2 + 2H2SO4 -> Ca(H2PO4)2 + 2CaSO4', cond: { N: 'ammonium salts', P: 'superphosphate from phosphate rock', K: 'potash (KCl)' },
          txt: 'Nitrogen, phosphorus and potassium compounds are blended and rolled into granules. Phosphate rock is insoluble, so it is treated with sulfuric acid to make soluble superphosphate that plant roots can absorb.' }
      ]
    },
    {
      id: 'frasch', name: 'Sulfur extraction', sub: 'The Frasch process', icon: '#c9b228', vertical: true,
      intro: 'Some sulfur lies in deep underground deposits under quicksand, where mining is impossible. Herman Frasch melted it in place and pumped it up as a liquid.',
      units: [
        { id: 'soil', k: 'layer', x: 0, y: 100, w: 900, h: 70, label: 'Soil and sand', col: '#6b4f2a' },
        { id: 'clay', k: 'layer', x: 0, y: 170, w: 900, h: 70, label: 'Quicksand and clay', col: '#7f6440' },
        { id: 'rock', k: 'layer', x: 0, y: 240, w: 900, h: 70, label: 'Limestone cap rock', col: '#5f5a55' },
        { id: 'deposit', k: 'layer', x: 0, y: 310, w: 900, h: 110, label: 'Sulfur-bearing rock (150 to 750 m deep)', col: '#a99a2e' },
        { id: 'boiler', k: 'furnace', x: 30, y: 10, w: 130, h: 80, label: 'Water heater' },
        { id: 'comp', k: 'compressor', x: 220, y: 18, w: 70, h: 70, label: 'Air' },
        { id: 'rig', k: 'rig', x: 380, y: 20, w: 140, h: 80, label: 'Well head' },
        { id: 'well', k: 'well', x: 400, y: 100, w: 100, h: 290 },
        { id: 'pool', k: 'pool', x: 360, y: 340, w: 180, h: 70, label: 'Molten sulfur' },
        { id: 'prod', k: 'product', x: 640, y: 15, w: 230, h: 70, label: 'Sulfur solidifies: 99.5% pure', col: '#f2dc2e' }
      ],
      pipes: [
        { id: 'pW', d: 'M160 50 H410 V385', c: '#7fd3ff', w: 4 },
        { id: 'pW2', d: 'M490 385 V110', c: '#7fd3ff', w: 4, rev: true },
        { id: 'pA', d: 'M290 55 H450 V370', c: '#ffffff', w: 3 },
        { id: 'pS', d: 'M432 380 V40 H640', c: '#f2dc2e', w: 4 }
      ],
      steps: [
        { t: 'Drilling', u: ['rig', 'well', 'deposit'], p: [], cond: { Pipes: 'three concentric tubes' },
          txt: 'A hole is drilled down to the sulfur deposit. Three pipes, one inside the other, are lowered into it: an outer pipe about 15 cm wide, a middle pipe and a narrow inner pipe.' },
        { t: 'Superheated water', u: ['boiler', 'pool'], p: ['pW'], cond: { 'Water temperature': '165 C (kept liquid by pressure)', 'Sulfur melts at': '115 C' },
          txt: 'Water heated to about 165 C under pressure is pumped down the outer pipe. It is hot enough to melt the sulfur around the bottom of the pipe, forming a pool of molten sulfur.' },
        { t: 'Compressed air', u: ['comp'], p: ['pA', 'pW'], cond: { Air: 'hot, compressed' },
          txt: 'Hot compressed air is blown down the inner pipe. It mixes with the molten sulfur to make a light froth of sulfur, water and air.' },
        { t: 'Froth rises', u: ['well', 'pool'], p: ['pS', 'pA', 'pW'], cond: { Mixture: 'sulfur + water + air' },
          txt: 'The froth is less dense, so it is pushed up the middle pipe to the surface.' },
        { t: 'Collection', u: ['prod'], p: ['pS'], cond: { Purity: 'about 99.5%', Uses: 'Contact process, rubber vulcanising, fungicides' },
          txt: 'The molten sulfur is run into large tanks where it cools and solidifies. It is so pure that no further refining is needed. Today most sulfur is also recovered from natural gas and crude oil, which removes it before burning.' }
      ]
    },
    {
      id: 'aluminium', name: 'Aluminium', sub: 'Hall-Heroult electrolysis', icon: '#bfa6a6',
      intro: 'Aluminium is too reactive to be extracted with carbon, so it is pulled out of its oxide using electricity. Smelters use so much power that they are often built next to hydroelectric dams, such as the Volta smelter at Akosombo in Ghana.',
      units: [
        { id: 'baux', k: 'source', x: 20, y: 30, w: 140, h: 50, label: 'Bauxite ore', col: '#b0553a' },
        { id: 'bayer', k: 'tank', x: 20, y: 130, w: 140, h: 110, label: 'Bayer process', col: '#f3f3f3' },
        { id: 'cryo', k: 'source', x: 20, y: 300, w: 140, h: 50, label: 'Cryolite Na3AlF6', col: '#e8f0ff' },
        { id: 'cell', k: 'cell', x: 220, y: 70, w: 460, h: 300, label: 'Electrolysis cell' },
        { id: 'power', k: 'power', x: 720, y: 30, w: 160, h: 60, label: 'DC supply' },
        { id: 'co2', k: 'source', x: 720, y: 170, w: 160, h: 50, label: 'CO2 waste gas', col: '#d0d0d0' },
        { id: 'prod', k: 'product', x: 720, y: 300, w: 160, h: 60, label: 'Molten aluminium', col: '#d9dde2' }
      ],
      pipes: [
        { id: 'p1', d: 'M90 80 V130', c: '#b0553a' },
        { id: 'p2', d: 'M160 185 H190 V60 H300 V95', c: '#ffffff' },
        { id: 'p3', d: 'M160 325 H200 V110 H240', c: '#e8f0ff' },
        { id: 'p4', d: 'M720 55 H330 V75', c: '#ffe066', label: 'e-' },
        { id: 'p5', d: 'M685 345 H700 V100 H780 V90', c: '#ffe066', rev: true },
        { id: 'p7', d: 'M620 75 V45 H700 V195 H720', c: '#d0d0d0' },
        { id: 'p6', d: 'M660 335 H720', c: '#d9dde2' }
      ],
      steps: [
        { t: 'Purifying bauxite', u: ['baux', 'bayer'], p: ['p1'], eq: '2Al(OH)3 -> Al2O3 + 3H2O', cond: { Product: 'pure white alumina (Al2O3)' },
          txt: 'Bauxite contains aluminium oxide mixed with iron oxide (which makes it red) and sand. In the Bayer process it is dissolved in hot sodium hydroxide, filtered, and pure aluminium hydroxide is heated to give alumina.' },
        { t: 'Dissolving in cryolite', u: ['cryo', 'cell'], p: ['p2', 'p3'], cond: { 'Alumina melts at': '2050 C', 'Cell runs at': 'about 950 C' },
          txt: 'Alumina is dissolved in molten cryolite. This lowers the operating temperature by about 1100 C, saving a huge amount of energy, and makes the electrolyte conduct better.' },
        { t: 'At the cathode (-)', u: ['cell', 'power'], p: ['p4', 'p5'], eq: '2Al2O3 -> 4Al + 3O2', cond: { 'Cathode half-equation': 'Al3+ + 3e- -> Al', Supply: 'about 5 V, very high current' },
          txt: 'Electrons flow into the carbon lining of the cell. Aluminium ions gain three electrons each and become aluminium atoms. Molten aluminium is denser than the electrolyte, so it sinks to the bottom.' },
        { t: 'At the anode (+)', u: ['cell', 'co2'], p: ['p7'], eq: 'C + O2 -> CO2', cond: { 'Anode half-equation': '2O2- -> O2 + 4e-' },
          txt: 'Oxide ions lose electrons at the carbon anodes and form oxygen. At 950 C the oxygen burns the carbon anodes away as carbon dioxide, so the anodes have to be replaced every few weeks.' },
        { t: 'Tapping the metal', u: ['prod'], p: ['p6'], cond: { Uses: 'drinks cans, aircraft, power cables, window frames', Recycling: 'uses only 5% of the energy' },
          txt: 'The molten aluminium is siphoned off and cast into blocks. Because extraction uses so much electricity, recycling aluminium saves both energy and money.' }
      ]
    },
    {
      id: 'cracking', name: 'Cracking crude oil', sub: 'Distillation and catalytic cracking', icon: '#3b3b3b',
      intro: 'Crude oil is a mixture of hydrocarbons. Distillation separates it by boiling point, then cracking breaks the long, less useful molecules into short ones we need more of.',
      units: [
        { id: 'crude', k: 'source', x: 20, y: 330, w: 110, h: 50, label: 'Crude oil', col: '#2b2118' },
        { id: 'furn', k: 'furnace', x: 150, y: 300, w: 110, h: 90, label: 'Furnace' },
        { id: 'col', k: 'column', x: 300, y: 30, w: 110, h: 360, label: 'Fractionating column' },
        { id: 'crack', k: 'reactor', x: 560, y: 150, w: 150, h: 140, label: 'Catalytic cracker', sub: 'zeolite catalyst' },
        { id: 'petrol', k: 'product', x: 745, y: 60, w: 145, h: 60, label: 'Petrol (short alkanes)', col: '#ffd27a' },
        { id: 'alkene', k: 'product', x: 745, y: 320, w: 145, h: 60, label: 'Alkenes for plastics', col: '#9fe0c0' }
      ],
      pipes: [
        { id: 'p1', d: 'M130 355 H150', c: '#2b2118' },
        { id: 'p2', d: 'M260 345 H300', c: '#8a6a3a' },
        { id: 'pV', d: 'M355 370 V45', c: '#f0c070' },
        { id: 'p3', d: 'M410 310 H500 V220 H560', c: '#8a6a3a' },
        { id: 'p4', d: 'M710 190 H725 V90 H745', c: '#ffd27a' },
        { id: 'p5', d: 'M710 250 H725 V350 H745', c: '#9fe0c0' }
      ],
      steps: [
        { t: 'Heating crude oil', u: ['crude', 'furn'], p: ['p1', 'p2'], cond: { Temperature: 'about 350 C' },
          txt: 'Crude oil is pumped through a furnace and heated until most of it turns into vapour.' },
        { t: 'Fractional distillation', u: ['col'], p: ['p2', 'pV'], cond: { Bottom: 'hot (about 350 C)', Top: 'cool (about 25 C)' },
          txt: 'The vapour rises up the column, which is hot at the bottom and cool at the top. Each fraction condenses on the tray where the temperature drops below its boiling point. Small molecules with low boiling points reach the top; long chains condense near the bottom. Uses: refinery gas for bottled gas, petrol for cars, naphtha for chemicals, kerosene for jet fuel, diesel for lorries, fuel oil for ships, bitumen for roads.' },
        { t: 'Supply and demand', u: ['col'], p: ['p3'], cond: { Problem: 'too many long chains, not enough petrol' },
          txt: 'Crude oil contains more heavy fractions (diesel, fuel oil) than people want, and less petrol than they need. The surplus heavy fractions are sent for cracking.' },
        { t: 'Cracking', u: ['crack'], p: ['p3'], eq: 'C10H22 -> C8H18 + C2H4', cond: { Temperature: 'about 500 C', Catalyst: 'zeolite (aluminosilicate)', Type: 'thermal decomposition' },
          txt: 'The vapour of long-chain alkanes is passed over a hot catalyst. Carbon-carbon bonds break and the chain splits into a shorter alkane (for petrol) and an alkene. Steam cracking at about 800 C without a catalyst is another method.' },
        { t: 'Useful products', u: ['petrol', 'alkene'], p: ['p4', 'p5'], eq: 'C2H4 + Br2 -> C2H4Br2', cond: { 'Test for alkenes': 'orange bromine water turns colourless' },
          txt: 'The short alkanes are blended into petrol. The alkenes, such as ethene and propene, have a reactive double bond. They are made into plastics like poly(ethene) and poly(propene), and into ethanol.' }
      ]
    }
  ];

  var cur = null, step = 0, playing = false, playTimer = null, raf = null, active = [];

  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function drawUnit(svg, u) {
    var g = el('g', { id: 'u-' + u.id, class: 'unit k-' + u.k }, svg);
    var x = u.x, y = u.y, w = u.w, h = u.h;
    switch (u.k) {
      case 'source':
      case 'product':
        el('rect', { x: x, y: y, width: w, height: h, rx: 12, class: 'box' }, g);
        el('rect', { x: x + 8, y: y + h / 2 - 7, width: 14, height: 14, rx: 7, fill: u.col || '#fff', stroke: 'rgba(0,0,0,.3)' }, g);
        el('text', { x: x + 28, y: y + h / 2 + 4, class: 'u-label left' }, g, u.label);
        return g;
      case 'layer':
        el('rect', { x: x, y: y, width: w, height: h, fill: u.col, class: 'layer' }, g);
        for (var i = 0; i < 40; i++) el('circle', { cx: (i * 97) % w, cy: y + 8 + ((i * 53) % (h - 12)), r: 1.5 + (i % 3), fill: 'rgba(0,0,0,.18)' }, g);
        el('text', { x: 14, y: y + 22, class: 'u-label left light' }, g, u.label);
        return g;
      case 'well':
        el('rect', { x: x, y: y, width: w, height: h, fill: 'rgba(30,30,40,.55)', stroke: '#9ca3af', 'stroke-width': 2 }, g);
        el('rect', { x: x + 20, y: y, width: w - 40, height: h - 10, fill: 'none', stroke: '#cbd5e1', 'stroke-width': 1.5 }, g);
        el('rect', { x: x + 42, y: y, width: w - 84, height: h - 20, fill: 'none', stroke: '#e5e7eb', 'stroke-width': 1.2 }, g);
        return g;
      case 'pool':
        el('ellipse', { cx: x + w / 2, cy: y + h / 2, rx: w / 2, ry: h / 2, class: 'pool-fill' }, g);
        el('text', { x: x + w / 2, y: y + h / 2 + 4, class: 'u-label' }, g, u.label);
        return g;
      case 'rig':
        el('path', { d: 'M' + (x + 20) + ' ' + (y + h) + ' L' + (x + w / 2) + ' ' + y + ' L' + (x + w - 20) + ' ' + (y + h) + ' M' + (x + 35) + ' ' + (y + h * 0.6) + ' H' + (x + w - 35), class: 'rig' }, g);
        el('text', { x: x + w / 2, y: y - 4, class: 'u-label' }, g, u.label);
        return g;
      case 'power':
        el('rect', { x: x, y: y, width: w, height: h, rx: 8, class: 'box' }, g);
        el('text', { x: x + w / 2, y: y + 24, class: 'u-label' }, g, u.label);
        el('text', { x: x + 30, y: y + 46, class: 'u-sub big' }, g, '+');
        el('text', { x: x + w - 30, y: y + 46, class: 'u-sub big' }, g, '-');
        return g;
    }
    // generic vessel body
    el('rect', { x: x, y: y, width: w, height: h, rx: u.k === 'tank' ? 16 : 8, class: 'body' }, g);
    if (u.k === 'furnace') {
      var fl = el('g', { class: 'flames' }, g);
      for (var f = 0; f < 4; f++) {
        var fx = x + 18 + f * (w - 36) / 3;
        el('path', { d: 'M' + fx + ' ' + (y + h - 8) + ' c-8 -10 -4 -20 0 -30 c4 10 8 20 0 30z', class: 'fl' }, fl);
      }
    } else if (u.k === 'tower') {
      for (var t = y + 20; t < y + h - 10; t += 14) el('path', { d: 'M' + (x + 8) + ' ' + t + ' l' + (w - 16) + ' 10', class: 'packing' }, g);
      var dr = el('g', { class: 'drips' }, g);
      for (var d2 = 0; d2 < 5; d2++) el('circle', { cx: x + 15 + d2 * (w - 30) / 4, cy: y + 12, r: 2.4, style: 'animation-delay:' + (d2 * 0.3) + 's' }, dr);
    } else if (u.k === 'reactor') {
      for (var b = 0; b < 4; b++) el('rect', { x: x + 10, y: y + 30 + b * (h - 50) / 4, width: w - 20, height: 12, rx: 3, class: 'bed' }, g);
    } else if (u.k === 'gauze') {
      for (var gz = 0; gz < 9; gz++) el('line', { x1: x + 15 + gz * (w - 30) / 8, y1: y + h / 2 - 10, x2: x + 15 + gz * (w - 30) / 8, y2: y + h / 2 + 10, class: 'gz' }, g);
      el('rect', { x: x + 10, y: y + h / 2 - 3, width: w - 20, height: 6, class: 'gauze-bar' }, g);
    } else if (u.k === 'cooler') {
      var dpath = 'M' + (x + 14) + ' ' + (y + 30);
      for (var c = 0; c < 6; c++) dpath += ' h' + (w - 28) + ' v' + ((h - 50) / 6) + ' h-' + (w - 28) + ' v' + ((h - 50) / 6 / 2);
      el('path', { d: dpath, class: 'coil' }, g);
    } else if (u.k === 'tank') {
      el('rect', { x: x + 6, y: y + h * 0.45, width: w - 12, height: h * 0.55 - 6, rx: 10, fill: u.col || '#ddd', class: 'tank-liq' }, g);
      var bb = el('g', { class: 'bubbles' }, g);
      for (var q = 0; q < 6; q++) el('circle', { cx: x + 16 + q * (w - 32) / 5, cy: y + h - 12, r: 2.5, style: 'animation-delay:' + (q * 0.25) + 's' }, bb);
    } else if (u.k === 'compressor') {
      var cx = x + w / 2, cy = y + h / 2 + 6;
      el('circle', { cx: cx, cy: cy, r: Math.min(w, h) / 2 - 10, class: 'fanring' }, g);
      var bl = el('g', { class: 'spin', style: 'transform-origin:' + cx + 'px ' + cy + 'px' }, g);
      for (var k = 0; k < 4; k++) el('path', { d: 'M' + cx + ' ' + cy + ' l6 -' + (Math.min(w, h) / 2 - 14) + ' h-12z', transform: 'rotate(' + (k * 90) + ' ' + cx + ' ' + cy + ')', class: 'blade' }, bl);
    } else if (u.k === 'column') {
      var grd = 'colgrad';
      var defs = svg.querySelector('defs');
      var lg = el('linearGradient', { id: grd, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      el('stop', { offset: 0, 'stop-color': '#3b82f6', 'stop-opacity': 0.35 }, lg);
      el('stop', { offset: 1, 'stop-color': '#ef4444', 'stop-opacity': 0.45 }, lg);
      el('rect', { x: x + 4, y: y + 4, width: w - 8, height: h - 8, rx: 6, fill: 'url(#' + grd + ')' }, g);
      var fr = [['Refinery gas', '#e5e7eb', 'bottled gas'], ['Petrol', '#ffd27a', 'cars'], ['Naphtha', '#f6c453', 'chemicals'], ['Kerosene', '#f2a93b', 'jet fuel'],
        ['Diesel', '#d98a2b', 'lorries, buses'], ['Fuel oil', '#8a5a2b', 'ships'], ['Bitumen', '#2b2118', 'roads']];
      fr.forEach(function (f, i) {
        var ty = y + 40 + i * (h - 70) / 6;
        el('line', { x1: x + 6, x2: x + w - 6, y1: ty + 8, y2: ty + 8, class: 'tray' }, g);
        el('line', { x1: x + w, x2: x + w + 16, y1: ty, y2: ty, stroke: f[1], 'stroke-width': 5 }, g);
        el('text', { x: x + w + 20, y: ty + 4, class: 'u-sub left' }, g, f[0]);
      });
    } else if (u.k === 'cell') {
      el('rect', { x: x + 12, y: y + 60, width: w - 24, height: h - 72, rx: 6, class: 'lining' }, g);
      el('rect', { x: x + 22, y: y + 80, width: w - 44, height: h - 140, class: 'melt' }, g);
      el('rect', { x: x + 22, y: y + h - 62, width: w - 44, height: 40, class: 'alu' }, g);
      el('rect', { x: x + 40, y: y + 2, width: w - 80, height: 10, class: 'busbar' }, g);
      var bubbles = el('g', { class: 'cell-bubbles' }, g);
      var drops = el('g', { class: 'cell-drops' }, g);
      for (var a = 0; a < 4; a++) {
        var ax = x + 60 + a * (w - 120) / 3 - 25;
        el('rect', { x: ax + 20, y: y + 12, width: 10, height: 30, class: 'busbar' }, g);
        el('rect', { x: ax, y: y + 40, width: 50, height: 95, rx: 3, class: 'anode' }, g);
        for (var bq = 0; bq < 3; bq++) el('circle', { cx: ax + 10 + bq * 15, cy: y + 140, r: 3, style: 'animation-delay:' + (bq * 0.4 + a * 0.2) + 's' }, bubbles);
        el('circle', { cx: ax + 25, cy: y + 150, r: 3, style: 'animation-delay:' + (a * 0.35) + 's' }, drops);
      }
      el('text', { x: x + 30, y: y + 102, class: 'u-sub left light' }, g, 'Al2O3 in molten cryolite (950 C)');
      el('text', { x: x + 30, y: y + h - 38, class: 'u-sub left dark' }, g, 'molten aluminium');
      el('text', { x: x + w - 18, y: y + 30, class: 'u-sub', 'text-anchor': 'end' }, g, '+ carbon anodes');
      el('text', { x: x + w - 18, y: y + h - 2, class: 'u-sub', 'text-anchor': 'end' }, g, '- carbon lining (cathode)');
    }
    if (u.k !== 'cell' && u.k !== 'column') {
      el('text', { x: x + w / 2, y: y + (u.k === 'compressor' ? 14 : 18), class: 'u-label' }, g, u.label);
      if (u.sub) el('text', { x: x + w / 2, y: y + h - 8, class: 'u-sub' }, g, u.sub);
    } else {
      el('text', { x: x + w / 2, y: y - 6, class: 'u-label' }, g, u.label);
    }
    return g;
  }

  function render(proc) {
    var stage = $('#procStage');
    stage.innerHTML = '';
    var svg = el('svg', { viewBox: '0 0 900 420', class: 'proc-svg' + (proc.vertical ? ' vertical' : '') }, stage);
    el('defs', {}, svg);
    if (proc.vertical) el('rect', { x: 0, y: 0, width: 900, height: 100, fill: '#2a2d33' }, svg);
    var BACK = { layer: 1, well: 1, pool: 1 };
    var unitsBack = el('g', {}, svg);
    proc.units.filter(function (u) { return BACK[u.k]; }).forEach(function (u) { drawUnit(unitsBack, u); });
    var pipeG = el('g', { class: 'pipes' }, svg);
    proc.pipes.forEach(function (p) {
      var g = el('g', { id: 'p-' + p.id, class: 'pipe' }, pipeG);
      el('path', { d: p.d, class: 'pipe-outer', 'stroke-width': (p.w || 6) + 4 }, g);
      el('path', { d: p.d, class: 'pipe-inner', 'stroke-width': p.w || 6, id: 'pp-' + p.id }, g);
      el('g', { class: 'flow' }, g);
      if (p.label) { var m = p.d.match(/M(\d+) (\d+)/); el('text', { x: +m[1] - 6, y: +m[2] - 8, class: 'u-sub', 'text-anchor': 'end' }, g, p.label); }
    });
    var unitsFront = el('g', {}, svg);
    proc.units.filter(function (u) { return !BACK[u.k]; }).forEach(function (u) { drawUnit(unitsFront, u); });
  }

  function setStep(i) {
    var proc = cur;
    step = Math.max(0, Math.min(proc.steps.length - 1, i));
    var s = proc.steps[step];
    $('#procStage').querySelectorAll('.unit').forEach(function (u) { u.classList.remove('active'); });
    $('#procStage').querySelectorAll('.pipe').forEach(function (p) { p.classList.remove('active'); p.querySelector('.flow').innerHTML = ''; });
    s.u.forEach(function (id) { var u = $('#u-' + id); if (u) u.classList.add('active'); });
    // things that appear and stay once reached
    proc.steps.slice(0, step + 1).forEach(function (st) { st.u.forEach(function (id) { var u = $('#u-' + id); if (u) u.classList.add('seen'); }); });
    proc.steps.slice(step + 1).forEach(function (st) { st.u.forEach(function (id) { var u = $('#u-' + id); if (u && !proc.steps.slice(0, step + 1).some(function (z) { return z.u.indexOf(id) >= 0; })) u.classList.remove('seen'); }); });
    active = [];
    s.p.forEach(function (id) {
      var g = $('#p-' + id); if (!g) return;
      g.classList.add('active');
      var path = $('#pp-' + id), len = path.getTotalLength();
      var def = proc.pipes.filter(function (p) { return p.id === id; })[0];
      var n = Math.max(3, Math.round(len / 26)), dots = [];
      for (var k = 0; k < n; k++) dots.push(el('circle', { r: (def.w || 6) / 2 - 0.3, fill: def.c }, g.querySelector('.flow')));
      active.push({ path: path, len: len, dots: dots, rev: def.rev });
    });
    $('#stepTitle').textContent = (step + 1) + '. ' + s.t;
    $('#stepText').innerHTML = '<p>' + esc(s.txt) + '</p>';
    $('#stepCond').innerHTML = s.cond ? Object.keys(s.cond).map(function (k) { return '<div><span>' + esc(k) + '</span><b>' + formatInline(s.cond[k]) + '</b></div>'; }).join('') : '';
    if (s.eq) {
      var rev = s.eq.indexOf('<=>') >= 0;
      try {
        var e = Chem.parseEquation(s.eq);
        $('#stepEq').innerHTML = Chem.equationHTML(e.reactants.map(function (t) { return t.formula; }), e.products.map(function (t) { return t.formula; }),
          e.reactants.map(function (t) { return t.coef; }), e.products.map(function (t) { return t.coef; }), rev ? '&#8652;' : '&rarr;');
        $('#stepEq').style.display = '';
        $('#stepMolBtn').style.display = '';
        var a = global.MolAnim.create($('#stepMol'), e.reactants, e.products, { width: 340, height: 200 });
        $('#stepMolBtn').onclick = function () { a.play(); };
        $('#stepMol').style.display = '';
      } catch (err) { $('#stepEq').textContent = s.eq; }
    } else {
      $('#stepEq').style.display = 'none'; $('#stepMol').style.display = 'none'; $('#stepMolBtn').style.display = 'none';
    }
    $('#stepDots').innerHTML = proc.steps.map(function (st, k) {
      return '<button class="sdot' + (k === step ? ' active' : '') + (k < step ? ' done' : '') + '" data-s="' + k + '" title="' + esc(st.t) + '">' + (k + 1) + '</button>';
    }).join('');
    $('#procPrev').disabled = step === 0;
    $('#procNext').disabled = step === proc.steps.length - 1;
    SND.bubble(2);
  }
  function formatInline(s) {
    return esc(s).replace(/[A-Z(][A-Za-z0-9()]*\d[A-Za-z0-9()]*(?![+\-\w])/g, function (m) {
      try { Chem.parseFormula(m); return Chem.fmt(m); } catch (e) { return m; }
    });
  }

  function loop(now) {
    raf = global.requestAnimationFrame(loop);
    active.forEach(function (a) {
      var n = a.dots.length, speed = 45;
      a.dots.forEach(function (d, k) {
        var s = ((now / 1000) * speed + k * a.len / n) % a.len;
        if (a.rev) s = a.len - s;
        var p = a.path.getPointAtLength(s);
        d.setAttribute('cx', p.x.toFixed(1)); d.setAttribute('cy', p.y.toFixed(1));
      });
    });
  }

  function select(id) {
    cur = PROCESSES.filter(function (p) { return p.id === id; })[0];
    $('#processList').querySelectorAll('.proc-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-p') === id); });
    $('#procTitle').textContent = cur.name;
    $('#procSubtitle').textContent = cur.sub + '. ' + cur.intro;
    render(cur);
    setStep(0);
    stopPlay();
  }
  function stopPlay() { playing = false; clearInterval(playTimer); $('#procPlay').textContent = 'Play'; }
  function togglePlay() {
    if (playing) { stopPlay(); return; }
    playing = true; $('#procPlay').textContent = 'Pause';
    if (step === cur.steps.length - 1) setStep(0);
    playTimer = setInterval(function () {
      if (step >= cur.steps.length - 1) { stopPlay(); return; }
      setStep(step + 1);
    }, 7000);
  }

  function init() {
    $('#processList').innerHTML = PROCESSES.map(function (p) {
      return '<button class="proc-btn" data-p="' + p.id + '"><span class="pdot" style="background:' + p.icon + '"></span><span><b>' + esc(p.name) + '</b><br><span class="muted small">' + esc(p.sub) + '</span></span></button>';
    }).join('');
    $('#processList').onclick = function (e) { var b = e.target.closest('[data-p]'); if (b) { SND.unlock(); select(b.getAttribute('data-p')); } };
    $('#procNext').onclick = function () { stopPlay(); setStep(step + 1); };
    $('#procPrev').onclick = function () { stopPlay(); setStep(step - 1); };
    $('#procPlay').onclick = function () { SND.unlock(); togglePlay(); };
    $('#stepDots').onclick = function (e) { var b = e.target.closest('[data-s]'); if (b) { stopPlay(); setStep(+b.getAttribute('data-s')); } };
    select('contact');
    if (!raf) raf = global.requestAnimationFrame(loop);
  }

  global.Industry = { init: init, PROCESSES: PROCESSES, stop: stopPlay };
})(window);
