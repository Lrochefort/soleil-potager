<script setup lang="ts">
import { computed } from 'vue';
import { useGardenStore } from '../stores/gardenStore';
import TimelineSlider from './TimelineSlider.vue';
import ObstaclePanel from './ObstaclePanel.vue';

const store = useGardenStore();
const totalCells = computed(() => store.cells.length);
const averageSun = computed(() => {
  if (!store.cells.length) return 0;
  return Math.round(store.cells.reduce((sum, cell) => sum + cell.sunlightMinutes, 0) / store.cells.length);
});
</script>

<template>
  <aside class="panel">
    <h2>Simulation</h2>
    <section class="drawing-tools">
      <h3>Parcelle</h3>
      <p class="note">Activez le trace puis touchez la carte pour poser des points du contour.</p>
      <button
        type="button"
        class="secondary"
        v-if="!store.drawingMode"
        @click="store.startDrawingPolygon"
      >
        Commencer le trace
      </button>
      <div v-else class="draw-actions">
        <button type="button" class="secondary" @click="store.removeLastDraftPoint">Retirer le dernier point</button>
        <button type="button" @click="store.commitDraftPolygon" :disabled="!store.hasValidDraftPolygon">
          Terminer le trace
        </button>
        <button type="button" class="secondary" @click="store.cancelDrawingPolygon">Annuler</button>
        <p class="draft-status">{{ store.draftPolygon.length }} point(s) places</p>
      </div>
    </section>

    <label>
      Date
      <input
        type="date"
        :value="store.options.date"
        @input="store.updateDate(($event.target as HTMLInputElement).value)"
      />
    </label>

    <label>
      Résolution H3
      <input
        type="range"
        min="10"
        max="15"
        :value="store.options.h3Resolution"
        @input="store.updateResolution(Number(($event.target as HTMLInputElement).value))"
      />
      <span>{{ store.options.h3Resolution }}</span>
    </label>
    <p v-if="store.options.h3Resolution >= 14" class="note">
      ⚠︎ Résolution élevée — le calcul peut prendre quelques secondes.
    </p>

    <label>
      Pas de temps
      <select
        :value="store.options.stepMinutes"
        @change="store.updateStepMinutes(Number(($event.target as HTMLSelectElement).value))"
      >
        <option :value="5">5 minutes</option>
        <option :value="10">10 minutes</option>
        <option :value="15">15 minutes</option>
        <option :value="30">30 minutes</option>
      </select>
    </label>

    <div class="simulate-actions">
      <button type="button" @click="store.simulate" :disabled="store.isSimulating || store.isLoadingWeather">
        {{ store.isLoadingWeather ? 'Météo…' : store.isSimulating ? 'Calcul…' : 'Recalculer' }}
      </button>
      <button type="button" class="secondary" @click="store.abortSimulation" :disabled="!store.isSimulating">
        Arrêter
      </button>
    </div>

    <div class="weather-status">
      <span v-if="store.isLoadingWeather" class="weather-loading">⏳ Récupération de la météo…</span>
      <span v-else-if="store.weatherError" class="weather-error" :title="store.weatherError">
        ⚠ Météo indisponible — simulation géométrique
      </span>
      <span v-else-if="store.options.weatherHourly" class="weather-ok">
        ☁ Couvert nuageux inclus
      </span>
    </div>

    <TimelineSlider />

    <ObstaclePanel />

    <div class="stats">
      <div>
        <strong>{{ totalCells }}</strong>
        <span>cellules</span>
      </div>
      <div>
        <strong>{{ Math.floor(averageSun / 60) }}h{{ String(averageSun % 60).padStart(2, '0') }}</strong>
        <span>soleil moyen</span>
      </div>
    </div>

    <section class="recommendations">
      <h3>Cultures recommandees</h3>
      <p class="note" v-if="!store.cropRecommendations.length">Lancez une simulation pour voir les recommandations.</p>
      <ul v-else>
        <li v-for="item in store.cropRecommendations" :key="item.crop">
          <strong>{{ item.crop }}</strong>
          <span>{{ item.reason }}</span>
        </li>
      </ul>
    </section>
  </aside>
</template>
