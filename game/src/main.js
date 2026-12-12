// Run state, screen transitions, and public playtest hooks.
import { random, shuffle } from './random.js';
import { card, starter, rewardIds, info } from './cards.js';
import { makeMap } from './map.js';
import { startCombat, play, endTurn } from './combat.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const s = {
  seed,
  rng: random(seed),
  screen: 'title',
  district: 0,
  completed: 0,
  mapStep: -1,
  nodes: makeMap(0),
  currentNode: null,
  player: {
    hp: 70, maxHp: 70, block: 0, soaked: 0, waterlogged: 0, weak: 0, tide: 0
  },
  shells: 36,
  relics: [],
  deck: starter(),
  enemies: [],
  hand: [],
  draw: [],
  discard: [],
  exhaust: [],
  powers: {
    chart: 0, well: 0, first: 0
  },
  wax: 3,
  maxWax: 3,
  turn: 1,
  cardsThisTurn: 0,
  cardsPlayed: 0,
  enemiesBeaten: 0,
  selected: null,
  overlay: null,
  mapView: false,
  hover: null,
  floaters: [],
  shake: 0,
  ui: [],
  offers: [],
  bought: [],
  message: ''
};

function offers() {
  return shuffle(rewardIds, s.rng).slice(0, 3).map(id => card(id));
}

function finishNode() {
  s.overlay = null;
  s.mapView = false;
  s.selected = null;
  if (s.fightType === 'boss' && s.screen === 'reward') {
    s.completed = s.district + 1;
    if (s.district === 2) {
      s.screen = 'victory';
      return;
    }
    s.district++;
    s.nodes = makeMap(s.district);
    s.mapStep = -1;
    s.currentNode = null;
    s.player.hp = Math.min(s.player.maxHp, s.player.hp + 30);
  }
  s.screen = 'map';
  s.fightType = null;
}

function newRun() {
  Object.assign(
    s,
    {
      rng: random(seed),
      screen: 'map',
      district: 0,
      completed: 0,
      mapStep: -1,
      nodes: makeMap(0),
      currentNode: null,
      player: {
        hp: 70, maxHp: 70, block: 0, soaked: 0, waterlogged: 0, weak: 0, tide: 0
      },
      shells: 36,
      relics: ['seal'],
      deck: starter(),
      overlay: null,
      mapView: false,
      cardsPlayed: 0,
      enemiesBeaten: 0,
      floaters: [],
      shot: null,
      pendingWeak: false,
      hand: [],
      enemies: [],
      selected: null
    }
  );
}

function node(
  id
) {
  if (s.screen !== 'map' || s.mapView || s.overlay)
    return;
  const n = s.nodes.find(n => n.id === id);
  if (!n || n.col !== s.mapStep + 1)
    return;
  s.mapStep = n.col;
  s.currentNode = n.id;
  n.visited = true;
  s.fightType = null;
  if (['combat', 'elite', 'boss'].includes(n.type)) {
    startCombat(s, n.type);
    if (s.pendingWeak) {
      s.player.weak = 2;
      s.pendingWeak = false;
    }
  }
  else {
    s.screen = n.type;
    s.offers = offers();
    s.prices = s.offers.map(c => info(c).rare ? 45 : 28);
    s.bought = [];
    const remaining = ['compass', 'satchel', 'lantern', 'pearl', 'seal'].filter(r => !s.relics.includes(r));
    s.foundRelic = remaining[Math.floor(s.rng() * remaining.length)] || 'pearl';
  }
}
s.actions
  = {
  start: newRun,
  node,
  finishNode,
  card: i => {
    if (s.mapView || s.overlay)
      return;
    play(s, i);
  },
  target:
    uid => {
      if (s.selected === null || s.mapView)
        return;
      play(s, s.selected, s.enemies.find(e => e.uid === uid));
    },
  endTurn: () => {
    if (!s.mapView)
      endTurn(s);
  },
  toggleDeck: () => {
    if (s.screen === 'title')
      return;
    s.overlay = s.overlay === 'deck' ? null : 'deck';
  },
  toggleMap: () => {
    if (['title', 'victory', 'defeat'].includes(s.screen))
      return;
    s.overlay = null;
    s.selected = null;
    if (s.screen === 'map')
      return;
    s.mapView = !s.mapView;
  },
  reward:
    i => {
      if (s.screen !== 'reward')
        return;
      if (i >= 0 && s.offers[i])
        s.deck.push(s.offers[i]);
      finishNode();
    },
  rest:
    choice => {
      if (s.screen !== 'rest')
        return;
      if (choice === 'heal') {
        s.player.hp = Math.min(s.player.maxHp, s.player.hp + Math.ceil(s.player.maxHp * .3));
        finishNode();
      }
      else
        s.overlay = 'upgrade';
    },
  upgrade:
    uid => {
      const c = s.deck.find(c => c.uid === uid);
      if (c && !c.plus) {
        c.plus = true;
        finishNode();
      }
    },
  buy:
    i => {
      if (s.screen !== 'shop' || s.bought.includes(i) || s.shells < s.prices[i])
        return;
      s.shells -= s.prices[i];
      s.deck.push(s.offers[i]);
      s.bought.push(i);
    },
  event:
    choice => {
      if (s.screen !== 'event')
        return;
      if (choice === 'open') {
        s.player.hp = Math.max(1, s.player.hp - 8);
        s.deck.push(card(['dead', 'chart', 'well', 'first'][Math.floor(s.rng() * 4)]));
      }
      else {
        s.shells += 18;
        s.pendingWeak = true;
      }
      finishNode();
    },
  treasure: () => {
    if (s.screen !== 'treasure')
      return;
    if (s.foundRelic === 'pearl')
      s.shells += 15;
    if (!s.relics.includes(s.foundRelic))
      s.relics.push(s.foundRelic);
    finishNode();
  },
  score: () => s.completed * 100 + s.enemiesBeaten * 10 + s.cardsPlayed
};
applyShot(s, params.get('shot'));
const canvas = document.getElementById('game');

function redraw() {
  if (s.screen === 'reward' && !s.rewardReady) {
    s.offers = offers();
    s.rewardReady = true;
  }
  render(canvas, s);
}
const input = bindInput(canvas, s, redraw);
window.__drownedPost
  = {
  state: s,
  actions: s.actions,
  getState: () => ({
    screen: s.screen,
    hp: s.player.hp,
    wax: s.wax,
    hand: s.hand.map(c => info(c).name),
    enemies: s.enemies.map(
      e => ({
          name: e.name, hp: e.hp, intent: {
            ...e.intent
          }, soaked: e.soaked
        })
    ),
    drawCount: s.draw.length,
    discardCount: s.discard.length,
    district: s.district,
    nodeType: s.fightType ?? s.nodes.find(n => n.id === s.currentNode)?.type ?? null,
    overlay: s.overlay,
    turn: s.turn,
    tide: s.player.tide,
    selected: s.selected,
    shells: s.shells
  }),
  click: input.click,
  clickAt: input.click,
  key: input.key,
  render: redraw
};
redraw();

function frame() {
  redraw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
