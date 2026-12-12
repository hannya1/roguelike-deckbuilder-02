// The Drowned Post — run state and screen flow.
// One state object carries the whole run; render.js draws it,
// input.js pokes it, combat.js fights with it. Districts advance
// when their boss falls, and the third boss ends the route.

import { random, shuffle } from './random.js';
import { card, starter, rewardIds, info } from './cards.js';
import { makeMap } from './map.js';
import { startCombat, play, endTurn } from './combat.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

function freshPlayer() {
  return {
    hp: 70,
    maxHp: 70,
    block: 0,
    soaked: 0,
    waterlogged: 0,
    weak: 0,
    tide: 0,
  };
}

const s = {
  seed,
  rng: random(seed),
  screen: 'title',
  district: 0,
  completed: 0,
  mapStep: -1,
  nodes: makeMap(0),
  currentNode: null,
  player: freshPlayer(),
  shells: 36,
  relics: [],
  deck: starter(),
  enemies: [],
  hand: [],
  draw: [],
  discard: [],
  exhaust: [],
  powers: { chart: 0, well: 0, first: 0 },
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
  prices: [],
  bought: [],
  message: '',
  fightType: null,
  pendingWeak: false,
  shot: null,
};

function makeOffers() {
  return shuffle(rewardIds, s.rng).slice(0, 3).map((id) => card(id));
}

// Leave the current room. A fallen district boss opens the next
// district (and a breather); the final boss ends the run in victory.
function finishNode() {
  s.overlay = null;
  s.mapView = false;
  s.selected = null;
  if (s.fightType === 'boss' && s.screen === 'reward') {
    s.completed = s.district + 1;
    if (s.district === 2) {
      s.screen = 'victory';
      s.fightType = null;
      return;
    }
    s.district += 1;
    s.nodes = makeMap(s.district);
    s.mapStep = -1;
    s.currentNode = null;
    s.player.hp = Math.min(s.player.maxHp, s.player.hp + 30);
  }
  s.screen = 'map';
  s.fightType = null;
}

function newRun() {
  s.rng = random(seed);
  s.screen = 'map';
  s.district = 0;
  s.completed = 0;
  s.mapStep = -1;
  s.nodes = makeMap(0);
  s.currentNode = null;
  s.player = freshPlayer();
  s.shells = 36;
  s.relics = ['seal'];
  s.deck = starter();
  s.enemies = [];
  s.hand = [];
  s.overlay = null;
  s.mapView = false;
  s.selected = null;
  s.cardsPlayed = 0;
  s.enemiesBeaten = 0;
  s.floaters = [];
  s.shot = null;
  s.pendingWeak = false;
  s.fightType = null;
}

function enterNode(id) {
  if (s.screen !== 'map' || s.mapView || s.overlay) return;
  const node = s.nodes.find((n) => n.id === id);
  if (!node || node.col !== s.mapStep + 1) return;
  s.mapStep = node.col;
  s.currentNode = node.id;
  node.visited = true;
  s.fightType = null;

  if (['combat', 'elite', 'boss'].includes(node.type)) {
    startCombat(s, node.type);
    if (s.pendingWeak) {
      s.player.weak = 2;
      s.pendingWeak = false;
    }
    return;
  }

  s.screen = node.type;
  s.offers = makeOffers();
  s.prices = s.offers.map((c) => (info(c).rare ? 45 : 28));
  s.bought = [];
  const unowned = ['compass', 'satchel', 'lantern', 'pearl', 'seal']
    .filter((relic) => !s.relics.includes(relic));
  s.foundRelic = unowned[Math.floor(s.rng() * unowned.length)] || 'pearl';
}

s.actions = {
  start: newRun,
  node: enterNode,
  finishNode,

  card(index) {
    if (s.mapView || s.overlay) return;
    play(s, index);
  },

  target(uid) {
    if (s.selected === null || s.mapView) return;
    play(s, s.selected, s.enemies.find((foe) => foe.uid === uid));
  },

  endTurn() {
    if (!s.mapView) endTurn(s);
  },

  toggleDeck() {
    if (s.screen === 'title') return;
    s.overlay = s.overlay === 'deck' ? null : 'deck';
  },

  toggleMap() {
    if (['title', 'victory', 'defeat'].includes(s.screen)) return;
    s.overlay = null;
    s.selected = null;
    if (s.screen === 'map') return;
    s.mapView = !s.mapView;
  },

  reward(index) {
    if (s.screen !== 'reward') return;
    if (index >= 0 && s.offers[index]) s.deck.push(s.offers[index]);
    finishNode();
  },

  rest(choice) {
    if (s.screen !== 'rest') return;
    if (choice === 'heal') {
      const mend = Math.ceil(s.player.maxHp * 0.3);
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + mend);
      finishNode();
    } else {
      s.overlay = 'upgrade';
    }
  },

  upgrade(uid) {
    const target = s.deck.find((c) => c.uid === uid);
    if (target && !target.plus) {
      target.plus = true;
      finishNode();
    }
  },

  buy(index) {
    if (s.screen !== 'shop') return;
    if (s.bought.includes(index)) return;
    if (s.shells < s.prices[index]) return;
    s.shells -= s.prices[index];
    s.deck.push(s.offers[index]);
    s.bought.push(index);
  },

  event(choice) {
    if (s.screen !== 'event') return;
    if (choice === 'open') {
      s.player.hp = Math.max(1, s.player.hp - 8);
      const rare = ['dead', 'chart', 'well', 'first'];
      s.deck.push(card(rare[Math.floor(s.rng() * rare.length)]));
    } else {
      s.shells += 18;
      s.pendingWeak = true;
    }
    finishNode();
  },

  treasure() {
    if (s.screen !== 'treasure') return;
    if (s.foundRelic === 'pearl') s.shells += 15;
    if (!s.relics.includes(s.foundRelic)) s.relics.push(s.foundRelic);
    finishNode();
  },

  score() {
    return s.completed * 100 + s.enemiesBeaten * 10 + s.cardsPlayed;
  },
};

applyShot(s, params.get('shot'));

const canvas = document.getElementById('game');

function redraw() {
  if (s.screen === 'reward' && !s.rewardReady) {
    s.offers = makeOffers();
    s.rewardReady = true;
  }
  render(canvas, s);
}

const input = bindInput(canvas, s, redraw);

// Public hooks for automated playtests and curious couriers.
window.__drownedPost = {
  state: s,
  actions: s.actions,
  getState() {
    return {
      screen: s.screen,
      hp: s.player.hp,
      wax: s.wax,
      hand: s.hand.map((c) => info(c).name),
      enemies: s.enemies.map((foe) => ({
        name: foe.name,
        hp: foe.hp,
        intent: { ...foe.intent },
        soaked: foe.soaked,
      })),
      drawCount: s.draw.length,
      discardCount: s.discard.length,
      district: s.district,
      nodeType:
        s.fightType ||
        (s.nodes.find((n) => n.id === s.currentNode) || {}).type ||
        null,
      overlay: s.overlay,
      turn: s.turn,
      tide: s.player.tide,
      selected: s.selected,
      shells: s.shells,
    };
  },
  click: input.click,
  clickAt: input.click,
  key: input.key,
  render: redraw,
};

redraw();
