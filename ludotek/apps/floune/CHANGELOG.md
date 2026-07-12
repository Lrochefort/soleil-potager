# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] — 2026-07-10

### Added

- **Complete rules engine**: Full implementation of rummy-style knockdown rules with meld validation (sets of 3+, runs of 3+, wild 2s), ace-high and ace-low run support, and automatic hand-split calculation for optimal scoring.
- **1–2 computer opponents**: Configurable gameplay against 1 or 2 AI players using heuristic-based decision-making for draw source selection and discard strategy.
- **Hand arrangement UI**: Drag & drop card grouping with keyboard alternative (move-to-group buttons) for organizing melds before knocking.
- **Knock mechanics**: Visual knock banner overlay with animated fist icon to announce when a player knocks, ending the round.
- **Draw-source intelligence**: Opponent panels displaying what card each opponent drew (from discard or stock) and tracking publicly-visible cards picked up from discard.
- **Visual card design**: Rider-style card backs with filigree frame and dotted field pattern; detailed two-headed court faces (J/Q/K) with gold crowns and suit accents.
- **Ghost-card display option**: Optional overlay showing what wild 2s represent inside melds (e.g., "(Q)" in a Q-K-A run), accessible as a learning aid in settings.
- **Settings panel**: Toggles for held-cards display (showing opponent intel) and ghost-card overlay.
- **WCAG 2.2 AA accessibility**: Semantic HTML, screen-reader announcements via aria-live region, keyboard navigation, focus indicators, and AA-compliant color contrast throughout.

### Technical

- Built with Vue 3, TypeScript, Pinia, PrimeVue, and Vite.
- Comprehensive Vitest unit test suite covering meld logic, round flow, AI decisions, and end-to-end game scenarios.
- Type-safe game state management with immutable round snapshots.
- Responsive design for mobile and desktop.
