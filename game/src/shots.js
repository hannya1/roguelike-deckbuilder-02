// Deterministic screenshot fixtures: ?shot=combat|map|deck|boss
// builds a real mid-run state through the same code paths a player
// reaches, so the screenshots are honest renders of the game.

import { card } from './cards.js';
import { enemy } from './enemies.js';
import { makeMap } from './map.js';
import { startCombat } from './combat.js';

const SHOT_DECK = [
  'letter', 'letter', 'letter',
  'wax', 'wax', 'wax',
  'splash', 'due', 'dead', 'glow',
  'double', 'coat', 'chart', 'return',
];

export function applyShot(s, shot) {
  if (!['combat', 'map', 'deck', 'boss'].includes(shot)) return false;
  s.shot = shot;
  s.district = shot === 'boss' ? 2 : 1;
  s.nodes = makeMap(s.district);
  s.mapStep = 2;
  s.currentNode = s.nodes.find((n) => n.col === 2 && n.lane === 0).id;
  for (const node of s.nodes) {
    node.visited = node.col <= 2 && (node.col === 0 || node.lane === 0);
  }
  s.deck = SHOT_DECK.map((id) => card(id));
  s.shells = 84;
  s.relics = ['compass'];

  startCombat(s, shot === 'boss' ? 'boss' : 'combat');
  s.player.hp = 52;
  s.player.block = 8;
  s.player.tide = 2;
  s.turn = 3;
  s.wax = shot === 'boss' ? 3 : 2;

  if (shot === 'boss') {
    s.enemies = [enemy('postmaster', 2), enemy('squid', 2)];
    s.enemies[0].hp = 76;
    s.enemies[0].soaked = 4;
    s.enemies[0].summoned = true;
    s.message = 'THE FINAL DELIVERY · The Postmaster is expecting you.';
  } else {
    s.enemies = [enemy('crab', 1, 1), enemy('squid', 1)];
    s.enemies[0].hp = 28;
    s.enemies[0].soaked = 5;
    s.enemies[0].intent.amount = 14;
    s.message = 'SOAKED 5 · A Dead Letter finds its mark beneath the waves.';
  }

  s.hand = ['dead', 'due', 'wax', 'splash', 'glow'].map((id) => card(id));
  s.draw = ['letter', 'wax', 'double', 'coat', 'letter', 'chart']
    .map((id) => card(id));
  s.discard = ['letter', 'wax', 'return', 'splash'].map((id) => card(id));

  if (shot === 'map') s.screen = 'map';
  if (shot === 'deck') s.overlay = 'deck';
  return true;
}
