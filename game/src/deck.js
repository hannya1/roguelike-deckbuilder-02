// The courier's satchel in combat: draw pile, hand, and discard pile.
// When the draw pile runs dry the discard is shuffled back in, so a long
// fight never runs out of letters.

import { shuffle } from './random.js';

export const HAND_LIMIT = 7;
export const OPENING_HAND = 5;

export function draw(s, count) {
  for (let n = 0; n < count; n++) {
    if (s.hand.length >= HAND_LIMIT) return;
    if (s.draw.length === 0) {
      if (s.discard.length === 0) return;
      s.draw = shuffle(s.discard, s.rng);
      s.discard = [];
    }
    s.hand.push(s.draw.pop());
  }
}

export function prepare(s) {
  // Combat uses copies, so upgrading a card mid-run never mutates a
  // card that is already sitting in a pile.
  s.draw = shuffle(s.deck.map((c) => ({ ...c })), s.rng);
  s.hand = [];
  s.discard = [];
  s.exhaust = [];
  draw(s, OPENING_HAND);
}

export function discardHand(s) {
  s.discard.push(...s.hand);
  s.hand = [];
}
