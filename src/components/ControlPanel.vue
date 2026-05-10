<script setup lang="ts">
import { computed } from 'vue';
import { useGardenStore } from '../stores/gardenStore';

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
        max="13"
        :value="store.options.h3Resolution"
        @input="store.updateResolution(Number(($event.target as HTMLInputElement).value))"
      />
      <span>{{ store.options.h3Resolution }}</span>
    </label>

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

    <button type="button" @click="store.simulate">Recalculer</button>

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

    <section class="legend">
      <h3>Légende</h3>
      <p><span class="swatch full-sun"></span> Plein soleil · 6h+</p>
      <p><span class="swatch partial-sun"></span> Mi-soleil · 4h–6h</p>
      <p><span class="swatch partial-shade"></span> Mi-ombre · 2h–4h</p>
      <p><span class="swatch shade"></span> Ombre · moins de 2h</p>
    </section>

    <p class="note">
      Prototype: les bâtiments sont des obstacles de démonstration. La prochaine étape est l’import OSM/Overpass.
    </p>
  </aside>
</template>
