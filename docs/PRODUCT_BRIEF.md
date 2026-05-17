# Soleil Potager — Product Brief

## Vision

Créer un outil gratuit et open source qui aide les communautés jardinières à prendre de meilleures décisions de plantation grâce à une estimation visuelle de l’ensoleillement.

## Utilisateurs visés

- Comités de gestion de jardins collectifs
- Membres jardiniers non techniques
- Bénévoles responsables de la planification
- Écoles, ruelles vertes, petits collectifs locaux

## Problème

Les gens disent souvent qu’un endroit “a du soleil”, mais sans savoir combien d’heures de soleil direct il reçoit, ni à quel moment de la journée.

## Proposition

Une carte interactive où l’on trace le jardin, puis l’app estime les heures d’ensoleillement par zones hexagonales.

## MVP

- Tracer ou configurer une zone de jardin
- Générer une grille hexagonale
- Calculer la course du soleil pour une date
- Projeter les ombres d’obstacles simples
- Afficher une heat map agrégée par catégories
- Explorer une timeline horaire (instantané ensoleillé vs ombre/nuit)
- Proposer des recommandations de cultures de base

## État actuel (mai 2026)

- Tracé de parcelle et édition du brouillon sur carte : implémenté
- Simulation H3 + ombres : implémenté
- Calcul dans un web worker avec fallback : implémenté
- Timeline horaire avec lecture/pause : implémenté
- Prise en compte de la nuit (sun down => ombre) : implémenté
- Recommandations de cultures de base : implémenté
- Export/partage : non implémenté

## Hypothèse clé

L’outil n’a pas besoin d’être parfaitement scientifique pour être utile. Il doit être assez juste pour orienter les décisions.

## Limites assumées

- Les arbres doivent être ajoutés manuellement dans la première version
- Les hauteurs de bâtiments sont souvent estimées
- Les microclimats ne sont pas encore calculés
- La pente du terrain n’est pas encore modélisée

## Future ideas

- Mode observation terrain
- Comparaison saisonnière
- Recommandations de cultures
- Export PDF bilingue
- Mode atelier communautaire
- Import OSM/Overpass
- Support PWA hors ligne

## English companion

### Vision summary

Build a free and open-source tool that helps community gardeners make better planting decisions through visual sunlight estimation.

### MVP scope

- Draw/configure a garden area
- Generate an H3 grid
- Simulate sunlight and simple obstacle shadows for a selected date
- Show an aggregate heatmap and an hourly timeline view
- Provide basic crop recommendations

### Current state (May 2026)

- Garden drawing/editing: implemented
- H3 sunlight simulation: implemented
- Web worker simulation with fallback: implemented
- Hourly playback timeline: implemented
- Night slot handling (sun down => shaded): implemented
- Export/sharing: not implemented
