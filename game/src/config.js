// Shared constants for The Drowned Post: stage size, district names,
// the relic catalogue, and the palette every screen draws from.

export const W = 1280;
export const H = 480;

export const DISTRICTS = [
  'The Shallows',
  'The Sunken Streets',
  'The Drowned Archive',
];

export const RELICS = {
  seal: {
    name: 'Wax Seal',
    text: '+1 Wax on the first turn',
  },
  compass: {
    name: 'Brass Compass',
    text: 'First attack deals +3 damage',
  },
  satchel: {
    name: 'Waterproof Satchel',
    text: 'Heal 4 after combat',
  },
  pearl: {
    name: 'Pearl Abacus',
    text: 'Gain 15 Shells when found',
  },
  lantern: {
    name: 'Storm Lantern',
    text: 'Start combat with 6 Block',
  },
};

export const COLORS = {
  ink: '#061a25',
  deep: '#092d39',
  cyan: '#7ef6e2',
  gold: '#e8be70',
  paper: '#f0dfb8',
  text: '#e8f3e9',
};
