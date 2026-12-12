// Card definitions and resolved upgrade descriptions.
export const CARDS = {
  letter: {
    name: 'Registered Letter',
    cost: 1,
    type: 'Attack',
    damage: 8,
    up: 3,
    text: 'Deal {damage} damage.',
    art: 'letter'
  },
  slam: {
    name: 'Parcel Slam',
    cost: 2,
    type: 'Attack',
    damage: 16,
    up: 5,
    text: 'Deal {damage} damage.',
    art: 'parcel'
  },
  double: {
    name: 'Double Delivery',
    cost: 1,
    type: 'Attack',
    damage: 5,
    hits: 2,
    up: 2,
    text: 'Deal {damage} damage twice.',
    art: 'letter'
  },
  splash: {
    name: 'Ink Splash',
    cost: 1,
    type: 'Attack',
    damage: 6,
    soaked: 3,
    up: 3,
    text: 'Deal {damage} damage. Apply 3 Soaked.',
    art: 'ink'
  },
  dead: {
    name: 'Dead Letter',
    cost: 2,
    type: 'Attack',
    damage: 12,
    up: 4,
    text: 'Deal {damage} damage. +12 if target is Soaked.',
    art: 'dead',
    rare: true
  },
  stamp: {
    name: 'Brass Stamp',
    cost: 0,
    type: 'Attack',
    damage: 5,
    up: 3,
    text: 'Deal {damage} damage.',
    art: 'stamp'
  },
  wax: {
    name: 'Sealed with Wax',
    cost: 1,
    type: 'Skill',
    block: 9,
    up: 3,
    text: 'Gain {block} Block.',
    art: 'seal'
  },
  due: {
    name: 'Postage Due',
    cost: 1,
    type: 'Skill',
    target: true,
    soaked: 5,
    up: 3,
    text: 'Apply {soaked} Soaked.',
    art: 'ink'
  },
  express: {
    name: 'Express Delivery',
    cost: 1,
    type: 'Skill',
    draw: 2,
    up: 1,
    text: 'Draw {draw} cards.',
    art: 'letter'
  },
  coat: {
    name: 'Waterproof Coat',
    cost: 2,
    type: 'Skill',
    block: 16,
    up: 6,
    text: 'Gain {block} Block.',
    art: 'coat'
  },
  return: {
    name: 'Return to Sender',
    cost: 1,
    type: 'Skill',
    block: 6,
    clean: true,
    up: 3,
    text: 'Clear Weak & Waterlogged. Gain {block} Block.',
    art: 'letter'
  },
  sort: {
    name: 'Sorting Frenzy',
    cost: 1,
    type: 'Skill',
    draw: 2,
    nextWax: 1,
    up: 1,
    text: 'Draw {draw}. Gain 1 extra Wax next turn.',
    art: 'parcel'
  },
  glow: {
    name: 'Lantern Glow',
    cost: 1,
    type: 'Skill',
    block: 5,
    tide: 2,
    up: 3,
    text: 'Gain {block} Block and 2 Tide.',
    art: 'lantern'
  },
  chart: {
    name: 'Tide Chart',
    cost: 1,
    type: 'Power',
    power: 'chart',
    up: 1,
    text: 'Gain 1 Tide at each turn start.',
    art: 'chart',
    rare: true
  },
  well: {
    name: 'Ink Well',
    cost: 1,
    type: 'Power',
    power: 'well',
    up: 1,
    text: 'Double all Soaked you apply.',
    art: 'ink',
    rare: true
  },
  first: {
    name: 'First-Class Stamp',
    cost: 1,
    type: 'Power',
    power: 'first',
    up: 1,
    text: 'First card each turn costs 0.',
    art: 'stamp',
    rare: true
  }
};
let serial = 0;

export function card(id, plus = false) {
  return {
    id, plus, uid: ++serial
  };
}

export function info(
  c
) {
  const d = {
    ...CARDS[c.id]
  };
  d.name += c.plus ? ' +' : '';
  if (c.plus) {
    if (d.type === 'Power')
      d.cost = 0;
    else if (d.damage)
        d.damage += d.up;
      else if (d.block)
          d.block += d.up;
        else if (d.soaked)
            d.soaked += d.up;
          else if (d.draw)
              d.draw += d.up;
  }
  d.text = d.text.replace(/{(\w+)}/g, (_, k) => d[k]);
  return d;
}

export function starter() {
  return [
    ...Array.from({
      length: 4
    }, () => card('letter')),
    ...Array.from({
      length: 4
    }, () => card('wax')),
    card('splash'),
    card('due')
  ];
}
export const rewardIds = Object.keys(CARDS);
