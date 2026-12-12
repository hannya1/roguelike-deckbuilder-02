// District routes and node accessibility.

export function makeMap(
  district
) {
  const types = [['combat'], ['event', 'combat'], ['rest', 'treasure'], ['elite', 'shop'], ['boss']];
  return types.flatMap(
    (
      row,
      col
    ) => row.map(
      (
        type,
        lane
      ) => ({
        id: `${district}-${col}-${lane}`,
        col,
        lane,
        type,
        x: 140 + col * 244,
        y: row.length === 1 ? 252 : lane === 0 ? 188 : 328,
        visited: false
      })
    )
  );
}

export function reachable(s, n) {
  return !s.mapView && n.col === s.mapStep + 1;
}

export function bossName(
  d
) {
  return ['Harbor Leviathan', 'Archive Warden', 'Postmaster General'][d];
}
