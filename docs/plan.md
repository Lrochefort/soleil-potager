# Plan d'implémentation — SoleilPotager

Ce document détaille les étapes pour atteindre un MVP complet, basé sur `vision.md` et `PRODUCT_BRIEF.md`, en partant de l'état actuel du code.

---

## État actuel

Le MVP technique est bien avancé :

- Vue 3 + Vite + Pinia + TypeScript ✅
- MapLibre GL JS affiche une carte OpenStreetMap ✅
- Tracé de contour de parcelle (mode dessin, points, édition) ✅
- Grille H3 hexagonale générée sur la parcelle ✅
- Simulation d'ensoleillement par cellule (SunCalc + ombres) ✅
- Exécution de simulation via Web Worker + fallback ✅
- Timeline horaire avec lecture/pause ✅
- Simulation journée complète avec prise en compte de la nuit ✅
- Heat map agrégée + vue instantanée horaire ✅
- Recommandations de cultures de base ✅
- Panneau de contrôle (date, résolution, pas de temps) ✅
- Intégration météo (couvert nuageux) avec atténuation de luminosité ✅

---

## Ce qui manque pour un MVP complet produit

### Phase 1 — Obstacles manuels complets (priorité haute)

**Problème :** il n'existe aujourd'hui qu'un obstacle de démo codé en dur. Les utilisateurs doivent pouvoir ajouter leurs propres obstacles.

**Tâches :**

1. Étendre `BuildingObstacle` dans `src/types/garden.ts` :
   - ajouter un champ `type: 'building' | 'tree' | 'fence' | 'shed' | 'pergola'`
   - ajouter un champ `radiusMeters?: number` pour les arbres (obstacle circulaire)
2. Créer un composant `ObstaclePanel.vue` dans `src/components/` :
   - liste les obstacles existants avec nom, type, hauteur, niveau de confiance
   - bouton « Ajouter un obstacle » ouvre un formulaire inline
   - chaque obstacle a un bouton Modifier / Supprimer
3. Ajouter dans `gardenStore.ts` les actions `addObstacle`, `updateObstacle`, `removeObstacle`.
4. Dans `SunMap.vue`, afficher les obstacles sur la carte sous forme de polygones semi-transparents, avec un tooltip au survol.
5. Adapter `projectBuildingShadow` dans `src/utils/geo.ts` pour gérer les obstacles circulaires (arbres) : approximer le cercle par un polygone régulier à 12 côtés.
6. Intégrer `ObstaclePanel.vue` dans `ControlPanel.vue` ou en onglet séparé.

**Fichiers concernés :** `src/types/garden.ts`, `src/stores/gardenStore.ts`, `src/utils/geo.ts`, `src/components/ControlPanel.vue`, nouveau `src/components/ObstaclePanel.vue`

---

### Phase 2 — Niveaux de confiance et corrections manuelles (priorité moyenne)

**Problème :** la vision impose d'afficher les niveaux de confiance et de permettre la correction manuelle à partir d'observations terrain.

**Tâches :**

1. Afficher le niveau de confiance (`confidence`) de chaque obstacle dans `ObstaclePanel.vue` avec un badge coloré (manuel = vert, estimé = orange, inconnu = rouge).
2. Ajouter dans `HexSunCell` un champ `manualOverride?: { sunlightMinutes: number; note: string }`.
3. Dans `SunMap.vue`, au clic sur une cellule, ouvrir un panneau latéral ou popup affichant :
   - valeur simulée
   - éventuellement la valeur manuelle
   - un champ de saisie pour entrer une mesure terrain (en heures)
4. Les cellules avec override manuel sont affichées avec un contour distinct sur la carte.
5. Dans `gardenStore.ts`, ajouter `setCellOverride(h3Index: string, sunlightMinutes: number, note: string)`.

**Fichiers concernés :** `src/types/garden.ts`, `src/stores/gardenStore.ts`, `src/components/SunMap.vue`, nouveau `src/components/CellDetailPanel.vue`

---

### Phase 3 — Import OSM des bâtiments environnants (priorité moyenne)

**Problème :** les obstacles de bâtiments sont actuellement entrés manuellement. L'import depuis OSM/Overpass permettrait l'auto-détection.

**Tâches :**

1. Créer `src/utils/osm.ts` avec une fonction `fetchBuildingsAroundPolygon(polygon: LatLng[]): Promise<BuildingObstacle[]>` :
   - Construire une requête Overpass pour récupérer les bâtiments dans un buffer autour du polygone.
   - Parser les résultats GeoJSON et extraire les footprints et la hauteur (`building:levels` × 3 m ou `height`).
   - Marquer la confiance à `'estimated'`.
2. Dans `gardenStore.ts`, ajouter une action `importOSMBuildings()` qui appelle `fetchBuildingsAroundPolygon` et pousse les résultats dans `obstacles`.
3. Dans `ControlPanel.vue`, ajouter un bouton « Importer les bâtiments OSM » (désactivé si aucun polygone valide).
4. Gérer l'état de chargement et les erreurs réseau avec un indicateur dans l'UI.

**Fichiers concernés :** nouveau `src/utils/osm.ts`, `src/stores/gardenStore.ts`, `src/components/ControlPanel.vue`

---

### Phase 4 — Comparaison saisonnière (priorité moyenne)

**Problème :** la vue actuelle est limitée à une seule date. La vision prévoit une comparaison saisonnière.

**Tâches :**

1. Ajouter dans `gardenStore.ts` un mode `seasonalMode: boolean` et un tableau `seasonalResults: Record<string, HexSunCell[]>` (clé = date ISO).
2. Créer `src/utils/seasonal.ts` avec `runSeasonalSimulation(polygon, obstacles, options, dates: string[])` qui appelle `runSunlightSimulation` pour chaque date clé (solstice été, solstice hiver, équinoxes).
3. Créer un composant `SeasonalView.vue` affichant 4 heat maps en grille ou un slider de date.
4. Intégrer le mode saisonnier en tant qu'onglet dans l'UI principale.

**Fichiers concernés :** `src/stores/gardenStore.ts`, nouveau `src/utils/seasonal.ts`, nouveau `src/components/SeasonalView.vue`

---

### Phase 5 — Recommandations de cultures enrichies (priorité basse)

**Problème :** `crops.ts` fournit des recommandations basiques. Les enrichir avec plus de cultures et des détails.

**Tâches :**

1. Étendre la base de données dans `src/utils/crops.ts` :
   - couvrir au moins 30 cultures courantes (légumes, fines herbes, petits fruits)
   - ajouter des champs : `minSunHours`, `maxSunHours`, `season`, `notes`
2. La fonction `recommendCrops` doit retourner un `matchScore` plus précis basé sur la distribution des catégories (pas seulement la moyenne).
3. Dans `ControlPanel.vue`, enrichir l'affichage des recommandations : icône, saison, lien vers une ressource externe optionnelle.

**Fichiers concernés :** `src/utils/crops.ts`, `src/components/ControlPanel.vue`

---

### Phase 6 — Export et partage (priorité basse)

**Objectif :** permettre d'exporter ou partager les résultats.

**Tâches :**

1. Export PNG de la carte via `map.getCanvas().toBlob()`.
2. Export JSON de la simulation (polygone + obstacles + résultats H3) pour sauvegarde locale.
3. Import JSON pour recharger une session précédente.
4. (optionnel) Générer un lien partageable encodant l'état minimal dans le hash de l'URL.

**Fichiers concernés :** `src/stores/gardenStore.ts`, `src/components/ControlPanel.vue`, nouveau `src/utils/export.ts`

---

### Phase 7 — PWA hors ligne (priorité basse)

**Objectif :** utiliser l'app sans connexion sur le terrain.

**Tâches :**

1. Ajouter le plugin `vite-plugin-pwa` dans `vite.config.ts`.
2. Configurer un `manifest.webmanifest` (nom, icônes, couleur thème).
3. Configurer le service worker pour mettre en cache les tuiles OSM récemment visitées et les assets de l'app.
4. Ajouter un indicateur « hors ligne » dans `AppHeader.vue`.

**Fichiers concernés :** `vite.config.ts`, nouveau `public/manifest.webmanifest`, `src/components/AppHeader.vue`

---

## Ordre de réalisation recommandé

| Priorité | Phase | Effort estimé |
| -------- | ----- | ------------- |
| 1 | Phase 1 — Obstacles manuels complets | M (2-3 jours) |
| 2 | Phase 2 — Confiance & corrections | S (1-2 jours) |
| 3 | Phase 3 — Import OSM | M (2 jours) |
| 4 | Phase 4 — Comparaison saisonnière | M (2-3 jours) |
| 5 | Phase 5 — Cultures enrichies | S (1 jour) |
| 6 | Phase 6 — Export / partage | S (1-2 jours) |
| 7 | Phase 7 — PWA hors ligne | S (1 jour) |

---

## Principes de développement à respecter

- Pas de dépendance à Google Maps ou services propriétaires payants.
- Toute donnée calculée doit afficher un niveau de confiance visible.
- Les corrections manuelles priment toujours sur les valeurs calculées.
- L'interface doit rester utilisable par une personne non technique sur mobile.
- Taille des bundles : éviter les bibliothèques lourdes inutiles (préférer `@turf/...` atomique plutôt que `@turf/turf` complet).

---

## English companion (summary)

### Current status

- Core MVP simulation stack is implemented (map drawing, H3 simulation, worker execution, hourly timeline, night-slot handling).

### Remaining roadmap priorities

1. Full manual obstacle management.
2. Confidence badges and manual cell overrides.
3. OSM/Overpass building import.
4. Seasonal comparison mode.
5. Richer crop recommendation dataset.
6. Export/share capabilities.
7. Offline PWA support.
