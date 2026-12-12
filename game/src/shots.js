// Deterministic screenshot fixtures.
import { card } from './cards.js';
import { enemy } from './enemies.js';
import { makeMap } from './map.js';
import { startCombat } from './combat.js';

export function applyShot(
  s,
  shot
) {
  if (!['combat', 'map', 'deck', 'boss'].includes(shot))
    return false;
  s.shot = shot;
  s.district = shot === 'boss' ? 2 : 1;
  s.nodes = makeMap(s.district);
  s.mapStep = 2;
  s.currentNode = s.nodes.find(n => n.col === 2 && n.lane === 0).id;
  s.nodes.forEach(n => n.visited = n.col <= 2 && (n.col === 0 || n.lane === 0));
  s.deck
    = [
      'letter',
      'letter',
      'letter',
      'wax',
      'wax',
      'wax',
      'splash',
      'due',
      'dead',
      'glow',
      'double',
      'coat',
      'chart',
      'return'
    ].map(
      id => card(id)
    );
  s.shells = 84;
  s.relics = ['compass'];
  startCombat(s, shot === 'boss' ? 'boss' : 'combat');
  s.player.hp = 52;
  s.player.block = 8;
  s.player.tide = 2;
  s.turn = 3;
  s.wax = shot === 'boss' ? 3 : 2;
  s.enemies
    = shot === 'boss'
      ? [enemy('postmaster', 2), enemy('squid', 2)]
      : [enemy('crab', 1, 1), enemy('squid', 1)];
  s.enemies[0].hp = shot === 'boss' ? 76 : 28;
  s.enemies[0].soaked = shot === 'boss' ? 4 : 5;
  if (shot === 'combat' || shot === 'deck')
    s.enemies[0].intent.amount = 14;
  if (shot === 'boss')
    s.enemies[0].summoned = true;
  s.hand = ['dead', 'due', 'wax', 'splash', 'glow'].map(id => card(id));
  s.draw = ['letter', 'wax', 'double', 'coat', 'letter', 'chart'].map(id => card(id));
  s.discard = ['letter', 'wax', 'return', 'splash'].map(id => card(id));
  s.message
    = shot === 'boss'
      ? 'THE FINAL DELIVERY · The Postmaster is expecting you.'
      : 'SOAKED 5 · A Dead Letter finds its mark beneath the waves.';
  if (shot === 'map')
    s.screen = 'map';
  if (shot === 'deck')
    s.overlay = 'deck';
  return true;
}
