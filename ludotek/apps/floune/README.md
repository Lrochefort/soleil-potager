# Floune

A single-player card game (player vs. computer) for mobile and desktop,
played with a standard 52-card deck.

## Rules

- The game is played in rounds. The player who **knocks** on the table wins
  the round and scores 0 penalty points.
- The other players count the penalty points left in their hand:
  - Aces: **1** point
  - Jacks, Queens, Kings: **10** points
  - Other cards: face value
- **2s are wild** — they can be added to any meld.
- Reaching **100 penalty points eliminates a player**. The last player
  standing wins the game.

## Stack

- [Vue 3](https://vuejs.org) + TypeScript
- [Pinia](https://pinia.vuejs.org) for state management
- [PrimeVue](https://primevue.org) for UI components
- [Vite](https://vite.dev) for the build tool

## Development

From the monorepo root:

```sh
pnpm install
pnpm dev          # start the dev server
pnpm build        # typecheck and build all apps
```

Or from this directory: `pnpm dev`, `pnpm build`, `pnpm typecheck`.

## Layout

```
src/
├── game/      # Pure game logic: cards, deck, scoring rules
├── stores/    # Pinia stores (game state: players, rounds, elimination)
├── assets/    # Global styles
├── App.vue    # Root component
└── main.ts    # App entry: Pinia + PrimeVue setup
```
