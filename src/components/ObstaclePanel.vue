<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import type { BuildingObstacle, ObstacleType } from "../types/garden";
import { useGardenStore } from "../stores/gardenStore";
import { centroid } from "../utils/geo";

const store = useGardenStore();

const OBSTACLE_LABELS: Record<ObstacleType, string> = {
  building: "Bâtiment",
  tree: "Arbre",
  fence: "Clôture",
  shed: "Cabane",
  pergola: "Pergola",
};

const CONFIDENCE_LABELS: Record<BuildingObstacle["confidence"], string> = {
  manual: "Manuel",
  estimated: "Estimé",
  unknown: "Inconnu",
};

// --- Form state ---
const isFormOpen = ref(false);
const editingId = ref<string | null>(null);

const defaultCenter = computed(() => {
  if (store.gardenPolygon.length >= 3) return centroid(store.gardenPolygon);
  return { lat: 45.5277, lng: -73.5916 };
});

const form = reactive({
  name: "",
  type: "building" as ObstacleType,
  heightMeters: 5,
  radiusMeters: 3,
  sizeMeters: 5,
  centerLat: 0,
  centerLng: 0,
  confidence: "manual" as BuildingObstacle["confidence"],
});

function resetForm(): void {
  const c = defaultCenter.value;
  form.name = "";
  form.type = "building";
  form.heightMeters = 5;
  form.radiusMeters = 3;
  form.sizeMeters = 5;
  form.centerLat = Number(c.lat.toFixed(6));
  form.centerLng = Number(c.lng.toFixed(6));
  form.confidence = "manual";
}

function openAdd(): void {
  editingId.value = null;
  resetForm();
  isFormOpen.value = true;
}

function openEdit(obstacle: BuildingObstacle): void {
  editingId.value = obstacle.id;
  form.name = obstacle.name;
  form.type = obstacle.type;
  form.heightMeters = obstacle.heightMeters;
  form.confidence = obstacle.confidence;
  if (obstacle.type === "tree" && obstacle.footprint[0]) {
    form.radiusMeters = obstacle.radiusMeters ?? 3;
    form.centerLat = obstacle.footprint[0].lat;
    form.centerLng = obstacle.footprint[0].lng;
  } else {
    // Approximate centre from footprint centroid
    if (obstacle.footprint.length >= 3) {
      const c = centroid(obstacle.footprint);
      form.centerLat = Number(c.lat.toFixed(6));
      form.centerLng = Number(c.lng.toFixed(6));
    }
    // Estimate size from footprint bounding box diagonal
    const lats = obstacle.footprint.map((p) => p.lat);
    const lngs = obstacle.footprint.map((p) => p.lng);
    const dlat = (Math.max(...lats) - Math.min(...lats)) * 111_320;
    form.sizeMeters = Math.round(dlat) || 5;
  }
  isFormOpen.value = true;
}

function cancelForm(): void {
  isFormOpen.value = false;
  editingId.value = null;
}

function buildFootprint(): BuildingObstacle["footprint"] {
  const lat = Number(form.centerLat);
  const lng = Number(form.centerLng);
  if (form.type === "tree") {
    return [{ lat, lng }];
  }
  // Square footprint centred at the given point
  const halfDegLat = Number(form.sizeMeters) / 2 / 111_320;
  const halfDegLng =
    Number(form.sizeMeters) / 2 / (111_320 * Math.cos((lat * Math.PI) / 180));
  return [
    { lat: lat + halfDegLat, lng: lng - halfDegLng },
    { lat: lat + halfDegLat, lng: lng + halfDegLng },
    { lat: lat - halfDegLat, lng: lng + halfDegLng },
    { lat: lat - halfDegLat, lng: lng - halfDegLng },
  ];
}

function isFormValid(): boolean {
  return (
    form.name.trim().length > 0 &&
    Number.isFinite(Number(form.centerLat)) &&
    Number.isFinite(Number(form.centerLng)) &&
    Number(form.heightMeters) > 0
  );
}

function submitForm(): void {
  if (!isFormValid()) return;
  const base = {
    name: form.name.trim(),
    type: form.type,
    heightMeters: Number(form.heightMeters),
    confidence: form.confidence,
    footprint: buildFootprint(),
    ...(form.type === "tree"
      ? { radiusMeters: Number(form.radiusMeters) }
      : {}),
  };
  if (editingId.value) {
    store.updateObstacle({ ...base, id: editingId.value });
  } else {
    store.addObstacle(base);
  }
  cancelForm();
}
</script>

<template>
  <section class="obstacle-panel">
    <div class="obstacle-panel-header">
      <h3>Obstacles</h3>
      <button
        type="button"
        class="obstacle-add-btn"
        @click="openAdd"
        :disabled="isFormOpen"
      >
        + Ajouter
      </button>
    </div>

    <!-- Form: add or edit -->
    <div v-if="isFormOpen" class="obstacle-form">
      <h4>{{ editingId ? "Modifier" : "Nouvel obstacle" }}</h4>

      <label>
        Nom
        <input v-model="form.name" type="text" placeholder="ex. Sapin nord" />
      </label>

      <label>
        Type
        <select v-model="form.type">
          <option
            v-for="(label, key) in OBSTACLE_LABELS"
            :key="key"
            :value="key"
          >
            {{ label }}
          </option>
        </select>
      </label>

      <label>
        Hauteur (m)
        <input
          v-model.number="form.heightMeters"
          type="number"
          min="0.5"
          step="0.5"
        />
      </label>

      <label>
        Centre — Latitude
        <input v-model.number="form.centerLat" type="number" step="0.000001" />
      </label>

      <label>
        Centre — Longitude
        <input v-model.number="form.centerLng" type="number" step="0.000001" />
      </label>

      <label v-if="form.type === 'tree'">
        Rayon (m)
        <input
          v-model.number="form.radiusMeters"
          type="number"
          min="0.5"
          step="0.5"
        />
      </label>
      <label v-else>
        Taille (m)
        <input
          v-model.number="form.sizeMeters"
          type="number"
          min="1"
          step="1"
        />
      </label>

      <label>
        Confiance
        <select v-model="form.confidence">
          <option
            v-for="(label, key) in CONFIDENCE_LABELS"
            :key="key"
            :value="key"
          >
            {{ label }}
          </option>
        </select>
      </label>

      <div class="obstacle-form-actions">
        <button type="button" @click="submitForm" :disabled="!isFormValid()">
          {{ editingId ? "Mettre à jour" : "Ajouter" }}
        </button>
        <button type="button" class="secondary" @click="cancelForm">
          Annuler
        </button>
      </div>
    </div>

    <!-- List -->
    <p v-if="!store.obstacles.length" class="note">Aucun obstacle défini.</p>
    <ul v-else class="obstacle-list">
      <li v-for="obs in store.obstacles" :key="obs.id" class="obstacle-item">
        <div class="obstacle-item-info">
          <span class="obstacle-name">{{ obs.name }}</span>
          <span class="obstacle-meta">
            {{ OBSTACLE_LABELS[obs.type] }} · {{ obs.heightMeters }} m ·
            <span :class="`confidence confidence-${obs.confidence}`">{{
              CONFIDENCE_LABELS[obs.confidence]
            }}</span>
          </span>
        </div>
        <div class="obstacle-item-actions">
          <button
            type="button"
            class="secondary icon-btn"
            title="Modifier"
            @click="openEdit(obs)"
          >
            ✎
          </button>
          <button
            type="button"
            class="danger icon-btn"
            title="Supprimer"
            @click="store.removeObstacle(obs.id)"
          >
            ✕
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>
