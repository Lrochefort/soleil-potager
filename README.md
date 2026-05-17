# Soleil Potager

## English summary

Open-source prototype to generate a daily sunlight map for a community garden.

Current app includes: garden drawing/editing, H3 grid simulation, worker-based compute with fallback, hourly timeline playback, full-day sampling including night slots, aggregate and instant map views, and basic crop recommendations.

Roadmap focuses on richer obstacle management, OSM import, confidence/manual overrides, seasonal comparison, and export features.

Prototype open source pour créer une carte d’ensoleillement quotidienne d’un jardin collectif.

L’app utilise une carte, un polygone de jardin, une grille hexagonale H3, des calculs de position solaire et une simulation approximative d’ombre projetée par des obstacles.

## Objectif

Aider des membres jardiniers à comprendre où planter quoi selon l’ensoleillement réel ou estimé.

## Fonctionnalités actuellement disponibles

- Vue 3 + TypeScript + Vite
- Pinia
- MapLibre GL JS
- H3 hex cells
- SunCalc pour la position du soleil
- Turf.js pour les opérations géospatiales
- Tracé de parcelle sur carte (mode dessin, points éditables)
- Réorganisation/suppression des points du brouillon
- Simulation par worker web avec fallback synchrone
- Timeline horaire avec lecture/pause et vue agrégée
- Simulation journée complète (inclut les créneaux de nuit)
- Heat map agrégée par catégories :
  - plein soleil
  - mi-soleil
  - mi-ombre
  - ombre
- Vue horaire instantanée : ensoleillé vs ombre/nuit
- Recommandations de cultures de base
- Tests Vitest (store et simulation)

## Installation

```bash
pnpm install
pnpm dev
```

Puis ouvrir l’URL affichée par Vite.

## Build

```bash
pnpm build
```

## Tests

```bash
pnpm test
```

## Prochaines étapes

1. Ajouter une gestion complète des obstacles manuels (types, ajout/édition/suppression).
2. Ajouter l’import OpenStreetMap/Overpass des bâtiments voisins.
3. Ajouter les corrections manuelles et niveaux de confiance par cellule.
4. Ajouter export/import JSON et export image.
5. Ajouter une comparaison saisonnière.

## Note importante

Cette simulation est une approximation. Elle doit être validée par observation terrain, surtout pour les arbres, les haies, les clôtures, les pentes et les structures absentes des données cartographiques.
