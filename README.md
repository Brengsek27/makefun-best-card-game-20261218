# KIBERA RISING — Ember Court Duels

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Brengsek27/makefun-best-card-game-20261218/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Brengsek27/makefun-best-card-game-20261218/reward.svg)](https://make.fun)

An original lane-battler card game built for the [make.fun](https://make.fun)
**best-card-game** competition. Three courts, four suits, one throne of
embers: out-duel the Ember Warden before his court burns yours down.

## The game

- **Three courts** — Ember, Tide and Thorn. Each holds up to 3 of your cards
  facing up to 3 of the Warden's.
- **Life 30 vs 30**, **Aether** that refills and grows every turn (max 8),
  a 5-card opening hand and a 24-card court deck per side.
- **28 original cards** across four suits — ▲ Flame, ● Tide, ✚ Thorn,
  ★ Star — each with cost, power, health and a readable ability:
  **Guard** (lane damage hits it first, blocks Pierce), **Burst** (2 damage
  on play), **Mend** (heal 3), **Drain** (heal for combat damage dealt),
  **Surge** (draw + 1 Aether), **Shield** (absorbs 3 each combat) and
  **Pierce** (power strikes the hero directly).
- **Combat**: End Turn and your whole board attacks lane by lane. Damage
  chews through enemy cards (Guard first); overflow strikes the hero.
  Then the Warden plays and attacks the same way.
- **Suit combos**: play 2 cards of one suit in a turn for a +1/+1 chain;
  play 3 different suits to draw a card and heal 2. Watch the COMBO banner.
- **A real opponent**: the Warden evaluates lethal, blocks dangerous lanes,
  takes favourable trades and saves Burst for targets worth killing.
  Difficulty — **Story / Adept / Warden** — changes his decision quality,
  Life and Aether.
- Title, help, victory and defeat screens with full duel statistics,
  procedural WebAudio sound effects, ember particle backdrop, foiled
  3D-tilted cards and floating damage numbers. No libraries, no network
  requests — plain HTML, CSS and JavaScript modules.

## How to play

Click a card in your hand, then click a court to play it. **End Turn**
launches your attack. Keyboard: `1–5` select a card, `Q/W/E` play it to a
court, `Space` end turn, `H` help, `M` mute, `R` restart.

## Run locally

```sh
node serve.ts          # http://localhost:8418/
```

Or open `game/index.html` through any static file server. Screenshot
states are deterministic, e.g. `game/index.html?shot=cover&seed=7`
(`cover`, `title`, `combo`, `win`).

## Layout

```
game/index.html        table, overlays, HUD skeleton
game/src/cards.js      suits, courts, 28 card definitions, deck building
game/src/ai.js         opponent brain (lethal / block / trade evaluation)
game/src/main.js       state, turns, lane combat, combos, screens, shots
game/src/render.js     foiled card + board + HUD rendering
game/src/effects.js    ember canvas, floating text, sparks
game/src/audio.js      procedural WebAudio SFX
game/src/style.css     3D court table styling
main.ts                make.fun entrypoint (dossier builder)
serve.ts               tiny local static server
```

MIT licensed. Built for [make.fun](https://make.fun).
