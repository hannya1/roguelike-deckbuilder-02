// The letter catalogue: every card the courier can carry.
// A card definition is plain data; combat.js interprets the fields.
// Text uses {field} placeholders that info() fills with real numbers,
// so an upgraded card always prints its upgraded values.

export const CARDS = {
  letter: {
    name: 'Registered Letter',
    cost: 1,
    type: 'Attack',
    damage: 8,
    up: 3,
    text: 'Deal {damage} damage.',
    art: 'letter',
  },
  slam: {
    name: 'Parcel Slam',
    cost: 2,
    type: 'Attack',
    damage: 16,
    up: 5,
    text: 'Deal {damage} damage.',
    art: 'parcel',
  },
  double: {
    name: 'Double Delivery',
    cost: 1,
    type: 'Attack',
    damage: 5,
    hits: 2,
    up: 2,
    text: 'Deal {damage} damage twice.',
    art: 'letter',
  },
  splash: {
    name: 'Ink Splash',
    cost: 1,
    type: 'Attack',
    damage: 6,
    soaked: 3,
    up: 3,
    text: 'Deal {damage} damage. Apply 3 Soaked.',
    art: 'ink',
  },
  dead: {
    name: 'Dead Letter',
    cost: 2,
    type: 'Attack',
    damage: 12,
    up: 4,
    text: 'Deal {damage} damage. +12 if target is Soaked.',
    art: 'dead',
    rare: true,
  },
  stamp: {
    name: 'Brass Stamp',
    cost: 0,
    type: 'Attack',
    damage: 5,
    up: 3,
    text: 'Deal {damage} damage.',
    art: 'stamp',
  },
  wax: {
    name: 'Sealed with Wax',
    cost: 1,
    type: 'Skill',
    block: 9,
    up: 3,
    text: 'Gain {block} Block.',
    art: 'seal',
  },
  due: {
    name: 'Postage Due',
    cost: 1,
    type: 'Skill',
    target: true,
    soaked: 5,
    up: 3,
    text: 'Apply {soaked} Soaked.',
    art: 'ink',
  },
  express: {
    name: 'Express Delivery',
    cost: 1,
    type: 'Skill',
    draw: 2,
    up: 1,
    text: 'Draw {draw} cards.',
    art: 'letter',
  },
  coat: {
    name: 'Waterproof Coat',
    cost: 2,
    type: 'Skill',
    block: 16,
    up: 6,
    text: 'Gain {block} Block.',
    art: 'coat',
  },
  return: {
    name: 'Return to Sender',
    cost: 1,
    type: 'Skill',
    block: 6,
    clean: true,
    up: 3,
    text: 'Clear Weak & Waterlogged. Gain {block} Block.',
    art: 'letter',
  },
  sort: {
    name: 'Sorting Frenzy',
    cost: 1,
    type: 'Skill',
    draw: 2,
    nextWax: 1,
    up: 1,
    text: 'Draw {draw}. Gain 1 extra Wax next turn.',
    art: 'parcel',
  },
  glow: {
    name: 'Lantern Glow',
    cost: 1,
    type: 'Skill',
    block: 5,
    tide: 2,
    up: 3,
    text: 'Gain {block} Block and 2 Tide.',
    art: 'lantern',
  },
  chart: {
    name: 'Tide Chart',
    cost: 1,
    type: 'Power',
    power: 'chart',
    up: 1,
    text: 'Gain 1 Tide at each turn start.',
    art: 'chart',
    rare: true,
  },
  well: {
    name: 'Ink Well',
    cost: 1,
    type: 'Power',
    power: 'well',
    up: 1,
    text: 'Double all Soaked you apply.',
    art: 'ink',
    rare: true,
  },
  first: {
    name: 'First-Class Stamp',
    cost: 1,
    type: 'Power',
    power: 'first',
    up: 1,
    text: 'First card each turn costs 0.',
    art: 'stamp',
    rare: true,
  },
};

let serial = 0;

export function card(id, plus = false) {
  serial += 1;
  return { id, plus, uid: serial };
}

// Resolve a card instance into its printed form: upgraded numbers,
// a + suffix on the name, and placeholder-free rules text.
export function info(instance) {
  const def = { ...CARDS[instance.id] };
  if (instance.plus) {
    def.name += ' +';
    if (def.type === 'Power') def.cost = 0;
    else if (def.damage) def.damage += def.up;
    else if (def.block) def.block += def.up;
    else if (def.soaked) def.soaked += def.up;
    else if (def.draw) def.draw += def.up;
  }
  def.text = def.text.replace(/\{(\w+)\}/g, (match, key) => def[key]);
  return def;
}

export function starter() {
  const deck = [];
  for (let i = 0; i < 4; i++) deck.push(card('letter'));
  for (let i = 0; i < 4; i++) deck.push(card('wax'));
  deck.push(card('splash'));
  deck.push(card('due'));
  return deck;
}

export const rewardIds = Object.keys(CARDS);
