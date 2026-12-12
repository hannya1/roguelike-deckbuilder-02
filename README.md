# The Drowned Post

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/hannya1/roguelike-deckbuilder-02/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/hannya1/roguelike-deckbuilder-02/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder set in a sunken post office. You are the last courier,
carrying cursed letters through three drowned districts to the Postmaster
General. Soak your foes, then deliver the Dead Letter. Spend Wax, read enemy
intents, choose your road on the district map, rest, shop, and collect relics.

Built for [make.fun](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
Plain static files, no network, no libraries — canvas art drawn in code.

## Run

```sh
node serve.ts        # then open http://localhost:8080
```

Hand in (writes game/, screenshots/ and dossier.json to the output dir):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

Click a card, then click its target (skills target you). Keys 1-9 play cards,
Space / Enter ends the turn, M opens the map, D shows your deck. Enemy intent
icons above each foe tell you what happens next turn — plan around them.
