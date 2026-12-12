// The drowned city's residents: species, intent patterns, encounters.
// Every enemy telegraphs its next move; the pattern cycles in order,
// so a careful courier can plan a whole fight around the badges.

function atk(amount, hits = 1) {
  return { kind: 'attack', amount, hits };
}
function act(kind, amount) {
  return { kind, amount, hits: 1 };
}

export const SPECIES = {
  squid: {
    name: 'Ink Squid',
    hp: 20,
    pattern: [atk(3, 2), act('soaked', 3), atk(6)],
  },
  crab: {
    name: 'Barnacle Crab',
    hp: 27,
    pattern: [act('block', 12), atk(12), atk(6)],
  },
  eel: {
    name: 'Gloom Eel',
    hp: 24,
    pattern: [act('weak', 2), atk(8), atk(4, 2)],
  },
  wraith: {
    name: 'Tide Wraith',
    hp: 30,
    pattern: [act('waterlogged', 2), atk(9), act('block', 9)],
  },
  angler: {
    name: 'Anglerfish',
    hp: 56,
    pattern: [act('soaked', 5), atk(14), atk(6, 2)],
  },
  leviathan: {
    name: 'Harbor Leviathan',
    hp: 72,
    pattern: [atk(9), act('block', 14), atk(7, 2), act('soaked', 4)],
  },
  warden: {
    name: 'Archive Warden',
    hp: 84,
    pattern: [act('waterlogged', 2), atk(12), act('block', 15), atk(6, 3)],
  },
  postmaster: {
    name: 'Postmaster General',
    hp: 96,
    pattern: [atk(14), act('soaked', 5), atk(6, 3), act('block', 22)],
  },
};

let serial = 0;

export function enemy(id, district = 0, offset = 0) {
  const species = SPECIES[id];
  const hp = species.hp + district * 4;
  const foe = {
    id,
    uid: ++serial,
    name: species.name,
    maxHp: hp,
    hp,
    block: 0,
    soaked: 0,
    waterlogged: 0,
    weak: 0,
    strength: 0,
    step: offset,
    summoned: false,
    intent: null,
  };
  setIntent(foe);
  return foe;
}

export function setIntent(foe) {
  const pattern = SPECIES[foe.id].pattern;
  foe.intent = { ...pattern[foe.step % pattern.length] };
}

const BOSSES = ['leviathan', 'warden', 'postmaster'];
const STREET_POOL = ['squid', 'crab', 'eel', 'wraith'];

export function encounter(district, type, rng) {
  if (type === 'boss') {
    return [enemy(BOSSES[district], district)];
  }
  if (type === 'elite') {
    const foes = [enemy('angler', district)];
    if (district > 0) foes.push(enemy('squid', district));
    return foes;
  }
  const first = STREET_POOL[Math.floor(rng() * STREET_POOL.length)];
  const second = STREET_POOL[Math.floor(rng() * STREET_POOL.length)];
  return [
    enemy(first, district),
    enemy(second, district, Math.floor(rng() * 2)),
  ];
}

// The badge above an enemy: short, loud, readable before the hit lands.
export function intentText(foe) {
  const intent = foe.intent;
  if (intent.kind === 'attack') {
    const amount = intent.amount + foe.strength;
    return intent.hits > 1
      ? 'ATK ' + amount + '×' + intent.hits + ' · Attack'
      : 'ATK ' + amount + ' · Attack';
  }
  if (intent.kind === 'block') return 'BLOCK ' + intent.amount;
  if (intent.kind === 'soaked') return 'SOAK ' + intent.amount;
  if (intent.kind === 'weak') return 'WEAK ' + intent.amount;
  return 'WATERLOGGED ' + intent.amount;
}
