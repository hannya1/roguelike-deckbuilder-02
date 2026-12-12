// Combat: the turn machine. The courier spends Wax on letters, then
// every enemy carries out the intent it telegraphed. Statuses tick at
// the start of their owner's turn: Soaked burns like drowned ink,
// Waterlogged makes every hit land half again as hard, Weak dulls
// attacks, and Tide adds weight to every letter the courier sends.

import { info } from './cards.js';
import { prepare, draw, discardHand } from './deck.js';
import { encounter, enemy, setIntent } from './enemies.js';
import { blip } from './audio.js';

export function startCombat(s, type = 'combat') {
  s.screen = 'combat';
  s.fightType = type;
  s.enemies = encounter(s.district, type, s.rng);
  s.turn = 1;
  s.player.block = s.relics.includes('lantern') ? 6 : 0;
  s.player.soaked = 0;
  s.player.waterlogged = 0;
  s.player.weak = 0;
  s.player.tide = 0;
  s.powers = { chart: 0, well: 0, first: 0 };
  s.firstAttack = true;
  s.cardsThisTurn = 0;
  s.nextWax = 0;
  s.maxWax = 3;
  s.wax = s.maxWax + (s.relics.includes('seal') ? 1 : 0);
  s.selected = null;
  s.floaters = [];
  prepare(s);
  s.message = 'Choose a letter. Choose its recipient.';
}

export function cost(s, instance) {
  if (s.powers.first && s.cardsThisTurn === 0) return 0;
  return info(instance).cost;
}

function float(s, target, text) {
  s.floaters.push({
    text,
    target: target.uid || 'player',
    born: performance.now(),
  });
  s.shake = performance.now();
}

// One hit against Block first, then health. Waterlogged amplifies.
function hit(s, target, amount) {
  let damage = Math.floor(amount * (target.waterlogged ? 1.5 : 1));
  damage = Math.max(0, damage);
  const absorbed = Math.min(target.block, damage);
  target.block -= absorbed;
  damage -= absorbed;
  target.hp = Math.max(0, target.hp - damage);
  float(s, target, damage > 0 ? '−' + damage : 'BLOCK');
  if (damage > 0) blip(target.uid ? 180 : 110, 0.08);
}

function tickStatuses(s, who) {
  if (who.soaked > 0) {
    hit(s, who, who.soaked);
    who.soaked -= 1;
  }
  if (who.weak > 0) who.weak -= 1;
  if (who.waterlogged > 0) who.waterlogged -= 1;
}

// Remove the fallen, spring the Postmaster's assistant, and settle
// victory or defeat. Returns true when the fight is over.
export function check(s) {
  const before = s.enemies.length;
  s.enemies = s.enemies.filter((foe) => foe.hp > 0);
  s.enemiesBeaten += before - s.enemies.length;

  const boss = s.enemies.find((foe) => foe.id === 'postmaster');
  if (boss && !boss.summoned && boss.hp <= boss.maxHp / 2) {
    boss.summoned = true;
    s.enemies.push(enemy('squid', 2));
    s.message = 'The Postmaster calls for an assistant.';
  }

  if (s.player.hp <= 0) {
    s.screen = 'defeat';
    return true;
  }
  if (s.enemies.length === 0) {
    s.shells += s.fightType === 'boss' ? 45 : s.fightType === 'elite' ? 32 : 22;
    if (s.relics.includes('satchel')) {
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + 4);
    }
    s.screen = 'reward';
    s.rewardReady = false;
    s.selected = null;
    blip(660, 0.15);
    return true;
  }
  return false;
}

function needsTarget(def) {
  return Boolean(def.damage || def.target);
}

// Play the hand card at index. Targeted cards first select, then a
// second call with the chosen enemy delivers them.
export function play(s, index, target) {
  if (s.screen !== 'combat' || s.overlay) return;
  const instance = s.hand[index];
  if (!instance) return;
  const def = info(instance);

  if (cost(s, instance) > s.wax) {
    s.message = 'Not enough Wax for this letter.';
    return;
  }
  if (needsTarget(def) && !target) {
    s.selected = s.selected === index ? null : index;
    return;
  }

  s.wax -= cost(s, instance);
  s.hand.splice(index, 1);
  s.selected = null;
  s.cardsPlayed += 1;
  s.cardsThisTurn += 1;

  if (def.damage) {
    const compass = s.firstAttack && s.relics.includes('compass') ? 3 : 0;
    s.firstAttack = false;
    const soakedBonus = instance.id === 'dead' && target.soaked ? 12 : 0;
    const perHit = Math.floor(
      (def.damage + soakedBonus + s.player.tide + compass) *
        (s.player.weak ? 0.75 : 1),
    );
    for (let n = 0; n < (def.hits || 1); n++) hit(s, target, perHit);
  }
  if (def.soaked && target) {
    target.soaked += def.soaked * (s.powers.well ? 2 : 1);
  }
  if (def.block) s.player.block += def.block;
  if (def.tide) s.player.tide += def.tide;
  if (def.clean) {
    s.player.weak = 0;
    s.player.waterlogged = 0;
  }
  if (def.nextWax) s.nextWax += def.nextWax;
  if (def.power) {
    s.powers[def.power] += 1;
    s.exhaust.push(instance);
  } else {
    s.discard.push(instance);
  }
  if (def.draw) draw(s, def.draw);

  s.message = def.name + ' delivered.';
  blip(def.type === 'Attack' ? 320 : 440, 0.05);
  check(s);
}

function enemyActs(s, foe) {
  foe.block = 0;
  tickStatuses(s, foe);
  if (foe.hp <= 0) return;
  const intent = foe.intent;
  if (intent.kind === 'attack') {
    const amount = Math.floor(
      (intent.amount + foe.strength) * (foe.weak ? 0.75 : 1),
    );
    for (let n = 0; n < intent.hits; n++) hit(s, s.player, amount);
  } else if (intent.kind === 'block') {
    foe.block += intent.amount;
  } else {
    s.player[intent.kind] += intent.amount;
  }
  foe.step += 1;
  setIntent(foe);
}

export function endTurn(s) {
  if (s.screen !== 'combat' || s.overlay) return;
  s.selected = null;
  discardHand(s);
  for (const foe of [...s.enemies]) enemyActs(s, foe);
  if (check(s)) return;

  s.turn += 1;
  s.player.block = 0;
  tickStatuses(s, s.player);
  if (check(s)) return;

  s.player.tide += s.powers.chart;
  s.wax = s.maxWax + s.nextWax;
  s.nextWax = 0;
  s.cardsThisTurn = 0;
  draw(s, 5);
  s.message = 'Turn ' + s.turn + ' · The tide carries another hand.';
}
