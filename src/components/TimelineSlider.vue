<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue';
import { useGardenStore } from '../stores/gardenStore';

const store = useGardenStore();

const isPlaying = ref(false);
let playInterval: ReturnType<typeof setInterval> | null = null;

const totalSlots = computed(() => store.slotTimes.length);

/** Format an ISO string as local HH:MM for the user */
function formatSlot(isoString: string): string {
  const d = new Date(isoString);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const firstLabel = computed(() => {
  const s = store.slotTimes[0];
  return s ? formatSlot(s) : '';
});

const lastLabel = computed(() => {
  const s = store.slotTimes[store.slotTimes.length - 1];
  return s ? formatSlot(s) : '';
});

function onSliderInput(event: Event): void {
  const index = Number((event.target as HTMLInputElement).value);
  store.setTimeIndex(index);
}

function togglePlay(): void {
  if (isPlaying.value) {
    stop();
  } else {
    play();
  }
}

function play(): void {
  isPlaying.value = true;
  // If at the end, restart from -1 (aggregate) → slot 0
  if (store.currentTimeIndex >= totalSlots.value - 1) {
    store.setTimeIndex(0);
  } else if (store.currentTimeIndex < 0) {
    store.setTimeIndex(0);
  }
  playInterval = setInterval(() => {
    const next = store.currentTimeIndex + 1;
    if (next >= totalSlots.value) {
      stop();
    } else {
      store.setTimeIndex(next);
    }
  }, 400);
}

function stop(): void {
  isPlaying.value = false;
  if (playInterval !== null) {
    clearInterval(playInterval);
    playInterval = null;
  }
}

function resetToAggregate(): void {
  stop();
  store.setTimeIndex(-1);
}

onUnmounted(() => {
  stop();
});
</script>

<template>
  <section v-if="totalSlots > 0" class="timeline-section">
    <h3>Ensoleillement horaire</h3>
    <div class="timeline-controls">
      <button type="button" class="secondary timeline-btn" @click="togglePlay" :title="isPlaying ? 'Pause' : 'Lecture'">
        {{ isPlaying ? '⏸' : '▶' }}
      </button>
      <div class="timeline-slider-wrap">
        <span class="timeline-label">{{ firstLabel }}</span>
        <input
          type="range"
          class="timeline-range"
          min="0"
          :max="totalSlots - 1"
          :value="store.currentTimeIndex < 0 ? 0 : store.currentTimeIndex"
          @input="onSliderInput"
          @mousedown="stop"
          @touchstart="stop"
        />
        <span class="timeline-label">{{ lastLabel }}</span>
      </div>
    </div>
    <div class="timeline-status">
      <span v-if="store.isTimelineMode">{{ store.currentTimeLabel }}</span>
      <span v-else class="note">Vue journée (agrégé)</span>
      <button type="button" class="timeline-reset" @click="resetToAggregate" v-if="store.isTimelineMode">
        Retour vue journée
      </button>
    </div>
  </section>
  <p v-else-if="store.isSimulating" class="note">Calcul en cours…</p>
</template>
