// Enemy species, encounters, and visible intentions.
const attack = (amount, hits = 1) => ({
  kind: 'attack', amount, hits
});
export const SPECIES = {
  squid: {
    name: 'Ink Squid',
    hp: 20,
    pattern: [attack(3, 2), {
      kind: 'soaked', amount: 3
    }, attack(6)]
  },
  crab: {
    name: 'Barnacle Crab',
    hp: 27,
    pattern: [{
      kind: 'block', amount: 12
    }, attack(12), attack(6)]
  },
  eel: {
    name: 'Gloom Eel',
    hp: 24,
    pattern: [{
      kind: 'weak', amount: 2
    }, attack(8), attack(4, 2)]
  },
  wraith: {
    name: 'Tide Wraith',
    hp: 30,
    pattern: [
      {
        kind: 'waterlogged', amount: 2
      },
      attack(9),
      {
        kind: 'block', amount: 9
      }
    ]
  },
  angler: {
    name: 'Anglerfish',
    hp: 56,
    pattern: [{
      kind: 'soaked', amount: 5
    }, attack(14), attack(6, 2)]
  },
  leviathan: {
    name: 'Harbor Leviathan',
    hp: 72,
    pattern: [
      attack(9),
      {
        kind: 'block', amount: 14
      },
      attack(7, 2),
      {
        kind: 'soaked', amount: 4
      }
    ]
  },
  warden: {
    name: 'Archive Warden',
    hp: 84,
    pattern: [
      {
        kind: 'waterlogged', amount: 2
      },
      attack(12),
      {
        kind: 'block', amount: 15
      },
      attack(6, 3)
    ]
  },
  postmaster: {
    name: 'Postmaster General',
    hp: 96,
    pattern: [
      attack(14),
      {
        kind: 'soaked', amount: 5
      },
      attack(6, 3),
      {
        kind: 'block', amount: 22
      }
    ]
  }
};
let serial = 0;

export function enemy(
  id,
  district = 0,
  offset = 0
) {
  const d = SPECIES[id];
  const hp = d.hp + district * 4;
  const e = {
    id,
    uid: ++serial,
    name: d.name,
    maxHp: hp,
    hp,
    block: 0,
    soaked: 0,
    waterlogged: 0,
    weak: 0,
    strength: 0,
    step: offset,
    summoned: false
  };
  setIntent(e);
  return e;
}

export function setIntent(
  e
) {
  e.intent = {
    ...SPECIES[e.id].pattern[e.step % SPECIES[e.id].pattern.length]
  };
}

export function encounter(
  district,
  type,
  rng
) {
  if (type === 'boss')
    return [enemy(['leviathan', 'warden', 'postmaster'][district], district)];
  if (type === 'elite')
    return [enemy('angler', district), ...(district > 0 ? [enemy('squid', district)] : [])];
  const pool = ['squid', 'crab', 'eel', 'wraith'];
  return [
    enemy(pool[Math.floor(rng() * 4)], district),
    enemy(pool[Math.floor(rng() * 4)], district, Math.floor(rng() * 2))
  ];
}

export function intentText(
  e
) {
  const i = { ...e.intent, amount: e.intent.amount + (e.intent.kind === 'attack' ? e.strength : 0) };
  return i.kind === 'attack'
    ? `ATK ${i.hits > 1 ? i.amount + '×' + i.hits : i.amount} · Attack`
    : i.kind === 'block'
      ? `BLOCK ${i.amount}`
      : i.kind === 'soaked'
        ? `SOAK ${i.amount}`
        : i.kind === 'weak' ? `WEAK ${i.amount}` : `WATERLOGGED ${i.amount}`;
}
