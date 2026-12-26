'use strict';
/* ================= Core: helpers, data, state ================= */
const V3 = THREE.Vector3, MU = THREE.MathUtils;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const C = h => new THREE.Color(h).convertSRGBToLinear();
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FH = 3.5, TOP = 47, AED_PER_USD = 3.6725;

const TYPES = {
  '1br':  { label: '1 Bedroom', short: '1 BR', beds: 1, baths: 1, rate: 2450 },
  '2br':  { label: '2 Bedroom', short: '2 BR', beds: 2, baths: 2, rate: 2520 },
  '3br':  { label: '3 Bedroom', short: '3 BR', beds: 3, baths: 2, rate: 2600 },
  'villa':{ label: 'Sky Villa', short: 'Sky Villa', beds: 3, baths: 2, rate: 3350, note: '3 bedrooms and a study' }
};

/* Layouts in metres. x runs along the facade, z from the corridor (0) to the facade (d). Rooms: id, name, kind, x0, z0, x1, z1, view [camX, camZ, lookX, lookZ]. */
const LAYOUTS = {
  '1br': { w: 8, d: 10, facades: ['S'],
    rooms: [
      ['hall', 'Entrance', 'hall', 0, 0, 2, 3, [1, .6, 1.6, 6]],
      ['living', 'Living & kitchen', 'living', 0, 3, 4.5, 10, [2.3, 3.7, 2.2, 10]],
      ['bed', 'Bedroom', 'bed', 4.5, 4, 8, 10, [5.1, 4.7, 7.2, 9]],
      ['dress', 'Dressing', 'dress', 4.5, 0, 8, 4, [6.3, 3.2, 6.2, 0]],
      ['bath', 'Bathroom', 'bath', 2, 0, 4.5, 3, [2.5, 1.5, 4.2, .7]]
    ],
    doors: [{ a: 'hall', b: 'living', open: 1 }, { a: 'hall', b: 'bath', at: 1.5 }, { a: 'living', b: 'bed', at: 5 }, { a: 'bed', b: 'dress', at: 6.9 }],
    items: [
      ['console', 0, 1.5, 'w'], ['kitchen', 0, 4.9, 'w', { len: 3.2 }], ['dining', 2.9, 6.5, 'n', { round: 1 }],
      ['sofa', 0, 8.4, 'w', { len: 2.2 }], ['rug', 2.1, 8.4, 'n', { w: 2.4, d: 2.6 }], ['coffee', 2.05, 8.4, 'w'], ['tv', 4.5, 8.4, 'e', { len: 1.8 }], ['plant', 4.0, 9.5],
      ['bed', 8, 7.2, 'e'], ['armchair', 5.3, 9.2, 's'], ['wardrobe', 6.25, 0, 'n', { len: 3 }], ['wardrobe', 4.5, 2.6, 'w', { len: 1.8 }],
      ['vanity', 3.3, 0, 'n', { len: 1.3 }], ['wc', 4.5, 1.5, 'e'], ['shower', 3.95, 2.45]
    ] },
  '2br': { w: 11, d: 10, facades: ['S'],
    rooms: [
      ['hall', 'Entrance', 'hall', 4.5, 0, 6.5, 3, [5.5, .6, 5.5, 6]],
      ['living', 'Living & kitchen', 'living', 3.5, 3, 8, 10, [5.6, 3.5, 5.6, 10]],
      ['master', 'Main bedroom', 'bed', 8, 4, 11, 10, [8.5, 9.1, 10.3, 6]],
      ['ens', 'Ensuite', 'bath', 8, 0, 11, 4, [10.2, 3.5, 9.4, .5]],
      ['bed2', 'Bedroom 2', 'bed', 0, 3, 3.5, 10, [3, 4.2, 1.2, 8.6]],
      ['bath2', 'Bathroom', 'bath', 0, 0, 4.5, 3, [4, 1.5, 2.2, .5]],
      ['store', 'Storage', 'store', 6.5, 0, 8, 3, null]
    ],
    doors: [{ a: 'hall', b: 'living', open: 1 }, { a: 'hall', b: 'bath2', at: 1.5 }, { a: 'hall', b: 'store', at: 1.5 }, { a: 'living', b: 'bed2', at: 4.2 }, { a: 'living', b: 'master', at: 9.1 }, { a: 'master', b: 'ens', at: 10.2 }],
    items: [
      ['kitchen', 8, 5, 'e', { len: 3.4 }], ['dining', 5.1, 5.3, 'e', { len: 1.5, seats: 4 }], ['tv', 3.5, 8.1, 'w', { len: 2 }],
      ['sofa', 7.0, 8.1, 'e', { len: 2.4 }], ['rug', 5.4, 8.1, 'n', { w: 2.6, d: 2.8 }], ['coffee', 5.4, 8.1, 'w'], ['plant', 3.95, 9.5],
      ['bed', 11, 6.5, 'e'], ['wardrobe', 8.85, 4, 'n', { len: 1.5 }], ['armchair', 10.3, 9.3, 's'],
      ['vanity', 9.4, 0, 'n', { len: 1.6 }], ['tub', 10.5, 1.9, 'e'], ['wc', 8, 1.3, 'w'],
      ['bed', 0, 7.6, 'w', { w: 1.5 }], ['wardrobe', 1.3, 3, 'n', { len: 2.2 }],
      ['vanity', 2.6, 0, 'n', { len: 1.4 }], ['wc', 0, 1.1, 'w'], ['shower', .55, 2.45], ['shelf', 8, 1.5, 'e', { len: 2.4 }]
    ] },
  '3br': { w: 14, d: 10, facades: ['S', 'W'],
    rooms: [
      ['hall', 'Entrance', 'hall', 6, 0, 8, 3, [7, .6, 7, 6]],
      ['living', 'Living & kitchen', 'living', 4, 3, 10, 10, [6.9, 3.5, 6.8, 10]],
      ['master', 'Main bedroom', 'bed', 10, 4.5, 14, 10, [10.5, 9.1, 12.8, 6.4]],
      ['ens', 'Ensuite', 'bath', 10, 0, 14, 4.5, [13, 4, 12, .5]],
      ['bed2', 'Bedroom 2', 'bed', 0, 5.5, 4, 10, [3.5, 6.3, 1.2, 9]],
      ['bed3', 'Bedroom 3', 'bed', 0, 0, 4, 5.5, [3.5, 4.3, 1.2, 1.2]],
      ['bath2', 'Bathroom', 'bath', 4, 0, 6, 3, [5.6, 1.5, 4.8, .5]],
      ['util', 'Utility', 'store', 8, 0, 10, 3, null]
    ],
    doors: [{ a: 'hall', b: 'living', open: 1 }, { a: 'hall', b: 'bath2', at: 1.5 }, { a: 'hall', b: 'util', at: 1.5 }, { a: 'living', b: 'bed3', at: 4.3 }, { a: 'living', b: 'bed2', at: 6.3 }, { a: 'living', b: 'master', at: 9.1 }, { a: 'master', b: 'ens', at: 13 }],
    items: [
      ['kitchen', 10, 5.3, 'e', { len: 4 }], ['island', 8.4, 5.3, 'e', { len: 2.2 }], ['dining', 5.9, 5, 'e', { len: 1.9, seats: 6 }],
      ['tv', 4, 8.5, 'w', { len: 2.2 }], ['sofa', 8.0, 8.5, 'e', { len: 2.7 }], ['rug', 6.3, 8.5, 'n', { w: 3, d: 2.8 }], ['coffee', 6.3, 8.5, 'w'], ['plant', 9.5, 9.5], ['armchair', 5.3, 9.5, 's'],
      ['bed', 14, 7, 'e'], ['wardrobe', 11.2, 4.5, 'n', { len: 2.2 }], ['armchair', 10.9, 6.6, 'w'],
      ['vanity', 12, 0, 'n', { len: 2.2 }], ['tub', 10.55, 2.6, 'w'], ['wc', 14, 1.4, 'e'], ['shower', 13.5, .55],
      ['bed', 1.7, 5.5, 'n', { w: 1.6 }], ['wardrobe', 4, 8.6, 'e', { len: 2 }],
      ['bed', 2, 0, 'n', { w: 1.6 }], ['wardrobe', 4, 1.5, 'e', { len: 2.2 }],
      ['vanity', 5, 0, 'n', { len: 1.2 }], ['wc', 4, 1.6, 'w'], ['shower', 4.5, 2.5], ['shelf', 10, 1.6, 'e', { len: 2.2 }], ['washer', 8.42, .42]
    ] },
  'villa': { w: 22, d: 10, facades: ['S', 'W', 'E'],
    rooms: [
      ['hall', 'Entrance gallery', 'hall', 10, 0, 12.5, 3, [11.2, .6, 11.2, 6]],
      ['living', 'Great room', 'living', 6.5, 3, 16, 10, [11.3, 3.6, 10.9, 10]],
      ['master', 'Main suite', 'bed', 16, 4, 22, 10, [16.6, 9.1, 19.6, 6]],
      ['mbath', 'Main bathroom', 'bath', 16, 0, 22, 4, [20.8, 3.5, 19, .5]],
      ['bed2', 'Bedroom 2', 'bed', 0, 5, 6.5, 10, [6, 5.9, 2.2, 9]],
      ['bed3', 'Bedroom 3', 'bed', 0, 0, 6.5, 5, [6, 4, 2.4, 1.4]],
      ['study', 'Study', 'study', 12.5, 0, 16, 3, [13, 1.7, 14.8, .6]],
      ['bath2', 'Bathroom', 'bath', 6.5, 0, 10, 3, [9.6, 1.5, 8, .5]]
    ],
    doors: [{ a: 'hall', b: 'living', open: 1 }, { a: 'hall', b: 'bath2', at: 1.5 }, { a: 'hall', b: 'study', at: 1.5 }, { a: 'living', b: 'bed3', at: 4 }, { a: 'living', b: 'bed2', at: 5.9 }, { a: 'living', b: 'master', at: 9.1 }, { a: 'master', b: 'mbath', at: 20.8 }],
    items: [
      ['kitchen', 16, 5.7, 'e', { len: 4.8 }], ['island', 14, 5.6, 'e', { len: 2.8 }], ['dining', 9.2, 5, 'e', { len: 2.5, seats: 8 }],
      ['tv', 6.5, 8.3, 'w', { len: 2.6 }], ['sofa', 11.2, 8.3, 'e', { len: 3.1 }], ['rug', 9.1, 8.3, 'n', { w: 4.2, d: 3.2 }], ['coffee', 9.1, 8.3, 'w'],
      ['armchair', 8.7, 6.9, 'n'], ['armchair', 9.5, 9.5, 's'], ['plant', 15.4, 9.5], ['plant', 7, 9.5],
      ['bed', 18.8, 4, 'n', { w: 2 }], ['wardrobe', 16, 6.2, 'w', { len: 2.6 }], ['armchair', 20.7, 8.9, 's'], ['armchair', 19.3, 8.9, 's'],
      ['vanity', 19, 0, 'n', { len: 2.6 }], ['tub', 18, 2.9, 'n'], ['wc', 22, 1, 'e'], ['shower', 16.55, .55],
      ['bed', 2.6, 5, 'n'], ['wardrobe', 6.5, 8.4, 'e', { len: 2.4 }], ['armchair', 1, 9.2, 's'],
      ['bed', 2.6, 0, 'n'], ['wardrobe', 6.5, 1.6, 'e', { len: 2.6 }],
      ['desk', 14.4, 0, 'n'], ['shelf', 16, 1.9, 'e', { len: 1.8 }],
      ['vanity', 8.2, 0, 'n', { len: 1.6 }], ['wc', 6.5, 1.4, 'w'], ['shower', 7, 2.5]
    ] }
};

const SLOTS = {
  typ: [['A', '3br', 'S', -22, -8], ['B', '1br', 'S', -8, 0], ['C', '1br', 'S', 0, 8], ['D', '3br', 'S', 8, 22],
        ['E', '2br', 'N', -22, -11], ['F', '2br', 'N', -11, 0], ['G', '2br', 'N', 0, 11], ['H', '2br', 'N', 11, 22]],
  sky: [['A', 'villa', 'S', -22, 0], ['B', 'villa', 'S', 0, 22], ['C', 'villa', 'N', -22, 0], ['D', 'villa', 'N', 0, 22]]
};
const floorKind = f => f <= 3 ? 'podium' : f === 25 ? 'pool' : f === TOP ? 'crown' : f >= 40 ? 'sky' : 'typ';
const floorRot = f => Math.max(0, f - 4) * 0.016;
const floorY = f => (f - 1) * FH;
const VIEWS = { S: 'South, creek and skyline', N: 'North, park and city' };
function rnd(seed) { let t = seed + 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const unitCache = {};
function unitsOf(f) {
  if (unitCache[f]) return unitCache[f];
  const sl = SLOTS[floorKind(f)] || [];
  return unitCache[f] = sl.map((s, i) => {
    const [letter, type, face, x0, x1] = s, L = LAYOUTS[type];
    const m2 = L.w * L.d, balc = L.w * 1.8, sqft = Math.round(m2 * 10.7639), corner = x0 === -22 || x1 === 22;
    const r = rnd(f * 97 + i * 13 + 5), status = r < .56 ? 'available' : r < .72 ? 'reserved' : 'sold';
    const price = Math.round(sqft * TYPES[type].rate * (1 + .006 * (f - 4)) * (face === 'S' ? 1.08 : 1) * (corner ? 1.03 : 1) / 1000) * 1000;
    return { id: f + letter, floor: f, letter, type, face, x0, x1, z0: face === 'S' ? 1 : -11, z1: face === 'S' ? 11 : -1, m2, balc, sqft, status, price, corner };
  });
}
const RES_FLOORS = []; for (let f = 4; f < TOP; f++) if (unitsOf(f).length) RES_FLOORS.push(f);
const ALL_UNITS = RES_FLOORS.flatMap(unitsOf);
const findUnit = id => ALL_UNITS.find(u => u.id === String(id).toUpperCase());
const MIN_PRICE = Math.min(...ALL_UNITS.filter(u => u.status === 'available').map(u => u.price));
const MAX_PRICE = Math.max(...ALL_UNITS.map(u => u.price));

const AMENITIES = [
  { id: 'obs', name: 'Observatory lounge', where: 'Level 47', text: 'A double-height residents’ lounge under the lantern, open until midnight, with a full circle of terrace.', p: [0, 168, 0], cam: [0, 150, 0, 150, 1.25, .5] },
  { id: 'pool', name: 'Sky pool deck', where: 'Level 25', text: 'A 38 m lap pool cut through the tower, 84 m above the creek, with cabanas on the south edge.', p: [0, 87, 13], cam: [0, 86, 0, 120, 1.2, .25] },
  { id: 'garden', name: 'Podium gardens', where: 'Level 4 terrace', text: 'Shaded lawns, a family pool and a running loop on the podium roof.', p: [-24, 12, 14], cam: [0, 12, 0, 150, 1.0, -.5] },
  { id: 'lobby', name: 'Arrival court', where: 'Ground', text: 'A covered drop-off with valet, a staffed lobby and a residents’ café that opens to the park.', p: [0, 4, -22], cam: [0, 8, -10, 130, 1.3, 3.0] },
  { id: 'prom', name: 'Creek promenade', where: 'Waterfront', text: 'A palm-lined boardwalk with cafés and a water-taxi pier, two minutes from the lobby.', p: [26, 2, 52], cam: [10, 6, 40, 150, 1.25, .2] }
];

const PALETTES = {
  dune:   { name: 'Dune',   wall: '#efe7da', floor: 'oak',    kitchen: 'sand',     accent: 'terracotta', metal: '#b08d57', fabric: '#d9d0c1', wood: '#a67c52', counter: '#f3efe9' },
  tide:   { name: 'Tide',   wall: '#f1f3f2', floor: 'ash',    kitchen: 'sea',      accent: 'teal',       metal: '#aab1b4', fabric: '#cbd3d5', wood: '#bfa98a', counter: '#ffffff' },
  basalt: { name: 'Basalt', wall: '#d8d4cd', floor: 'walnut', kitchen: 'graphite', accent: 'ochre',      metal: '#2a2a2a', fabric: '#8e877d', wood: '#4e382a', counter: '#45423f' }
};
const FLOORS_OPT = { oak: ['Oak', '#c69c6d'], ash: ['Ash', '#dccdb5'], walnut: ['Walnut', '#6e4c37'], marble: ['Marble', '#eceae6'] };
const KITCHEN_OPT = { sand: ['Sand', '#d9cdb8'], sea: ['Sea', '#5e7c85'], graphite: ['Graphite', '#2f2d2c'], olive: ['Olive', '#6f7355'] };
const ACCENT_OPT = { terracotta: ['Terracotta', '#b5654a'], teal: ['Teal', '#2f6f7e'], ochre: ['Ochre', '#c9a227'], blush: ['Blush', '#d7a7a0'], ink: ['Ink', '#2b3654'] };
const PLANS = {
  '6040': { name: '60 / 40', rows: [['On booking', .2, ''], ['During construction', .4, '8 quarterly instalments of 5%'], ['On handover', .4, 'Q4 2029']] },
  '7030': { name: '70 / 30', rows: [['On booking', .1, ''], ['During construction', .6, '12 quarterly instalments of 5%'], ['On handover', .3, 'Q4 2029']] },
  'post': { name: 'Post-handover', rows: [['On booking', .2, ''], ['During construction', .3, '6 quarterly instalments of 5%'], ['On handover', .1, 'Q4 2029'], ['After handover', .4, '36 monthly instalments']] }
};

/* State. Everything the page needs to restore itself after a reload. */
const S = { view: 'tower', floor: 18, unit: null, hour: 17.4, type: 'all', budget: 0, mode: 'doll', cur: 'AED', areaUnit: 'sqft', plan: '6040',
  finish: { palette: 'dune', floor: null, kitchen: null, accent: null }, furniture: true, labels: true, shortlist: [], amen: null,
  form: { name: '', phone: '', email: '', note: '' } };
try { const sl = JSON.parse(localStorage.getItem('altaira.shortlist') || '[]'); if (Array.isArray(sl)) S.shortlist = sl.filter(findUnit); } catch (e) {}
const saveShortlist = () => { try { localStorage.setItem('altaira.shortlist', JSON.stringify(S.shortlist)); } catch (e) {} };

const money = (aed, short) => { const v = S.cur === 'USD' ? aed / AED_PER_USD : aed;
  return S.cur + ' ' + (short ? (v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : Math.round(v / 1e3) + 'K') : Math.round(v).toLocaleString('en-US')); };
const area = m2 => S.areaUnit === 'sqft' ? Math.round(m2 * 10.7639).toLocaleString('en-US') + ' sq ft' : Math.round(m2) + ' m²';
const perArea = u => S.areaUnit === 'sqft' ? money(u.price / u.sqft) + ' / sq ft' : money(u.price / u.m2) + ' / m²';
const matches = u => (S.type === 'all' || u.type === S.type) && (!S.budget || u.price <= S.budget);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
