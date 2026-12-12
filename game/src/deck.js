// Draw piles and discard reshuffling.
import { shuffle } from './random.js';

export function draw(
  s,
  count
) {
  for (let n = 0;n < count;n++) {
    if (s.hand.length >= 7)
      return;
    if (!s.draw.length) {
      s.draw = shuffle(s.discard, s.rng);
      s.discard = [];
    }
    if (s.draw.length)
      s.hand.push(s.draw.pop());
  }
}

export function prepare(
  s
) {
  s.draw = shuffle(s.deck.map(c => ({
    ...c
  })), s.rng);
  s.hand = [];
  s.discard = [];
  s.exhaust = [];
  draw(s, 5);
}
