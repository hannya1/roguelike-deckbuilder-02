// District routes: five columns of rooms ending in the district boss.
// The courier may only step into the next column, so the map always
// shows the road ahead and the choice is which lane to take.

const ROUTE = [
  ['combat'],
  ['event', 'combat'],
  ['rest', 'treasure'],
  ['elite', 'shop'],
  ['boss'],
];

const BOSS_NAMES = [
  'Harbor Leviathan',
  'Archive Warden',
  'Postmaster General',
];

export function makeMap(district) {
  const nodes = [];
  ROUTE.forEach((column, col) => {
    column.forEach((type, lane) => {
      nodes.push({
        id: district + '-' + col + '-' + lane,
        col,
        lane,
        type,
        x: 140 + col * 244,
        y: column.length === 1 ? 252 : lane === 0 ? 188 : 328,
        visited: false,
      });
    });
  });
  return nodes;
}

export function reachable(s, node) {
  return !s.mapView && node.col === s.mapStep + 1;
}

export function bossName(district) {
  return BOSS_NAMES[district] || BOSS_NAMES[2];
}
