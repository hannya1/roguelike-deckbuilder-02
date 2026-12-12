// Combat lifecycle, card effects, and enemy turns.
import { info } from './cards.js';
import { prepare, draw } from './deck.js';
import { encounter, enemy, setIntent } from './enemies.js';

export function startCombat(
  s,
  type = 'combat'
) {
  s.screen = 'combat';
  s.fightType = type;
  s.enemies = encounter(s.district, type, s.rng);
  s.turn = 1;
  s.player.block = s.relics.includes('lantern') ? 6 : 0;
  Object.assign(s.player, {
    soaked: 0, waterlogged: 0, weak: 0, tide: 0
  });
  s.powers = {
    chart: 0, well: 0, first: 0
  };
  s.firstAttack = true;
  s.cardsThisTurn = 0;
  s.nextWax = 0;
  s.wax = 3 + (s.relics.includes('seal') ? 1 : 0);
  s.maxWax = 3;
  prepare(s);
  s.selected = null;
  s.message = 'Choose a letter. Choose its recipient.';
}

export function cost(
  s,
  c
) {
  return s.powers.first && s.cardsThisTurn === 0 ? 0 : info(c).cost;
}

function hit(
  s,
  target,
  amount
) {
  let d = Math.max(0, Math.floor(amount * (target.waterlogged ? 1.5 : 1)));
  const absorbed = Math.min(target.block, d);
  target.block -= absorbed;
  d -= absorbed;
  target.hp = Math.max(0, target.hp - d);
  s.floaters.push(
    {
      text: d ? `−${d}` : 'BLOCK', target: target.uid || 'player', born: performance.now()
    }
  );
  s.shake = performance.now();
}

function tick(
  s,
  t
) {
  if (t.soaked > 0) {
    hit(s, t, t.soaked);
    t.soaked--;
  }
  if (t.weak > 0)
    t.weak--;
  if (t.waterlogged > 0)
    t.waterlogged--;
}

export function check(
  s
) {
  s.enemies
    = s.enemies.filter(
      e => {
        if (e.hp <= 0) {
          s.enemiesBeaten++;
          return false;
        }
        return true;
      }
    );
  const boss = s.enemies.find(e => e.id === 'postmaster');
  if (boss && boss.hp <= boss.maxHp / 2 && !boss.summoned) {
    boss.summoned = true;
    s.enemies.push(enemy('squid', 2));
    s.message = 'The Postmaster calls for an assistant.';
  }
  if (s.player.hp <= 0) {
    s.screen = 'defeat';
    return true;
  }
  if (!s.enemies.length) {
    s.shells += s.fightType === 'boss' ? 45 : s.fightType === 'elite' ? 32 : 22;
    if (s.relics.includes('satchel'))
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + 4);
    s.screen = 'reward';
    s.rewardReady = false;
    s.selected = null;
    return true;
  }
  return false;
}

export function play(
  s,
  index,
  target
) {
  if (s.screen !== 'combat' || s.overlay)
    return;
  const c = s.hand[index];
  if (!c)
    return;
  const d = info(c);
  if (cost(s, c) > s.wax) {
    s.message = 'Not enough Wax for this letter.';
    return;
  }
  if ((d.damage || d.target) && !target) {
    s.selected = s.selected === index ? null : index;
    return;
  }
  s.wax -= cost(s, c);
  s.hand.splice(index, 1);
  s.selected = null;
  s.cardsPlayed++;
  s.cardsThisTurn++;
  if (d.damage) {
    let bonus = s.firstAttack && s.relics.includes('compass') ? 3 : 0;
    s.firstAttack = false;
    for (let j = 0;j < (d.hits || 1);j++)
      hit(
        s,
        target,
        Math.floor(
          (d.damage + (c.id === 'dead' && target.soaked ? 12 : 0) + s.player.tide + bonus)
          * (s.player.weak ? .75 : 1)
        )
      );
  }
  if (d.soaked)
    target.soaked += d.soaked * (s.powers.well ? 2 : 1);
  if (d.block)
    s.player.block += d.block;
  if (d.tide)
    s.player.tide += d.tide;
  if (d.clean) {
    s.player.weak = 0;
    s.player.waterlogged = 0;
  }
  if (d.nextWax)
    s.nextWax += d.nextWax;
  if (d.power) {
    s.powers[d.power]++;
    s.exhaust.push(c);
  }
  else
    s.discard.push(c);
  if (d.draw)
    draw(s, d.draw);
  s.message = d.name + ' delivered.';
  check(s);
}

export function endTurn(
  s
) {
  if (s.screen !== 'combat' || s.overlay)
    return;
  s.selected = null;
  s.discard.push(...s.hand);
  s.hand = [];
  for (const e of [...s.enemies]) {
    e.block = 0;
    tick(s, e);
    if (e.hp <= 0)
      continue;
    const i = e.intent;
    if (i.kind === 'attack') {
      for (let n = 0;n < i.hits;n++)
        hit(s, s.player, Math.floor((i.amount + e.strength) * (e.weak ? .75 : 1)));
    }
    else if (i.kind === 'block')
        e.block += i.amount;
      else
        s.player[i.kind] += i.amount;
    e.step++;
    setIntent(e);
  }
  if (check(s))
    return;
  s.turn++;
  s.player.block = 0;
  tick(s, s.player);
  if (check(s))
    return;
  s.player.tide += s.powers.chart;
  s.wax = 3 + s.nextWax;
  s.nextWax = 0;
  s.cardsThisTurn = 0;
  draw(s, 5);
  s.message = `Turn ${s.turn} · The tide carries another hand.`;
}
