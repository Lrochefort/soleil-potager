# Soleil Potager

Prototype open source pour créer une carte d’ensoleillement quotidienne d’un jardin collectif.

L’app utilise une carte, un polygone de jardin, une grille hexagonale H3, des calculs de position solaire et une simulation approximative d’ombre projetée par des obstacles.

## Objectif

Aider des membres jardiniers à comprendre où planter quoi selon l’ensoleillement réel ou estimé.

## Fonctionnalités incluses dans ce squelette

- Vue 3 + TypeScript + Vite
- Pinia
- MapLibre GL JS
- H3 hex cells
- SunCalc pour la position du soleil
- Turf.js pour les opérations géospatiales
- Simulation de base des ombres de bâtiments/obstacles
- Heat map par catégories:
	- plein soleil
	- mi-soleil
	- mi-ombre
	- ombre
- Tests Vitest de départ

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

## Prochaine étape MVP

1. Ajouter un outil de dessin de polygone sur la carte.
2. Permettre de dessiner les bâtiments, arbres, clôtures et cabanons.
3. Ajouter l’import OpenStreetMap/Overpass pour détecter les bâtiments voisins.
4. Permettre la correction manuelle des hauteurs.
5. Exporter un rapport PDF pour le comité.

## Note importante

Cette simulation est une approximation. Elle doit être validée par observation terrain, surtout pour les arbres, les haies, les clôtures, les pentes et les structures absentes des données cartographiques.
