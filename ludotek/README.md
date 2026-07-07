# Ludotek

A pnpm monorepo of web games. Each game lives in `apps/`, and code shared
between games (card engines, UI kits, utilities) lives in `packages/`.

## Structure

```
ludotek/
├── apps/
│   └── floune/     # Card game — knock before your opponents, avoid 100 penalty points
├── packages/       # Shared libraries (empty for now)
├── pnpm-workspace.yaml
└── README.md
```

## Apps

### Floune

A single-player card game (player vs. computer) played with a standard
52-card deck, on mobile or desktop.

- Played in rounds; the player who **knocks** on the table wins the round and scores 0.
- The other players count **penalty points** from the cards left in hand:
  - Aces are worth **1** point
  - Jacks, Queens, and Kings are worth **10** points
  - Other cards are worth their face value
- **2s are wild**: they can be added to any meld.
- A player reaching **100 penalty points is eliminated**. Last player standing wins.

Built with Vue 3, TypeScript, Pinia, PrimeVue, and Vite.

## Getting started

Requirements: Node.js ≥ 22 and [pnpm](https://pnpm.io).

```sh
pnpm install

# Run floune in dev mode
pnpm dev

# Build every app
pnpm build

# Typecheck every package
pnpm typecheck
```

## Adding a new game

1. Create a new directory under `apps/` (e.g. `apps/my-game`).
2. Give it a `package.json` with a unique `name` — it is picked up
   automatically by `pnpm-workspace.yaml`.
3. Put any code you want to share with other games in a package under
   `packages/` and depend on it with `"workspace:*"`.
