# Vision SoleilPotager

SoleilPotager est une application web open source pour les jardins communautaires.

L'objectif est d'aider des membres jardiniers non techniques a comprendre l'exposition solaire sur une parcelle partagee.

## Idee centrale

Les utilisateurs peuvent tracer ou selectionner une zone de jardin sur une carte, puis generer une estimation quotidienne de l'ensoleillement.

L'application doit prendre en charge :

- le trace d'une parcelle ;
- la generation de cellules hexagonales sur la zone ;
- l'estimation de l'ensoleillement par cellule ;
- l'affichage d'une heat map quotidienne et d'une lecture horaire ;
- l'estimation des ombres de batiments proches ;
- l'ajout manuel d'obstacles (arbres, clotures, cabanons, pergolas) dans la feuille de route ;
- des recommandations de cultures selon l'ensoleillement.

## Principes de design

- Open source d'abord.
- Eviter le verrouillage fournisseur.
- Privilegier OpenStreetMap / MapLibre plutot que Google Maps.
- Preferer des approximations explicables a une precision opaque.
- Garder une interface utilisable par des personnes non techniques.
- Afficher un niveau de confiance pour les resultats calcules.
- Permettre la correction manuelle depuis les observations terrain.

## Direction technique

Frontend :

- Vue 3
- TypeScript
- Vite
- Pinia

Cartographie :

- MapLibre GL JS
- Tuiles OpenStreetMap

Geospatial :

- Turf.js
- Grille hexagonale H3

Calcul solaire :

- SunCalc

Simulation d'ombres :

- Estimer la position solaire selon date/heure.
- Estimer les hauteurs de batiments a partir de tags OpenStreetMap.
- Projeter des ombres approximatives au sol.
- Intersecter les ombres avec les cellules hex.
- Accumuler les minutes d'ensoleillement par cellule.

## Objectif MVP

Le premier MVP doit permettre de :

1. ouvrir une carte ;
2. tracer une parcelle ;
   - Le trace au doigt doit etre possible ;
3. generer des cellules hexagonales ;
4. choisir une date ;
5. simuler l'exposition solaire ;
6. afficher une heat map ;
7. parcourir les horaires via une timeline ;
8. afficher des recommandations de cultures de base.

## Limitation importante

L'application n'a pas besoin d'etre scientifiquement parfaite.

Elle doit etre suffisamment utile pour aider a la decision.

## English companion

SoleilPotager is an open-source web app for community gardeners.

It helps non-technical users estimate sunlight by hex cell across a garden area, with map drawing, daily aggregate heatmap, and hourly timeline playback.

Current roadmap items include richer obstacle management, OSM imports, manual confidence/override workflows, seasonal comparison, and exports.
