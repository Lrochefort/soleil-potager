<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import Tag from 'primevue/tag'

import { ELIMINATION_SCORE } from '@/game/rules'
import { useGameStore } from '@/stores/game'

const game = useGameStore()
// @ts-expect-error - version injected by Vite define
const version = __APP_VERSION__
</script>

<template>
  <main class="app">
    <header class="app-header">
      <h1>🃏 Floune</h1>
      <Tag v-if="game.phase === 'playing'" :value="`Round ${game.round}`" />
    </header>

    <Card v-if="game.phase === 'idle'" class="welcome">
      <template #title>Welcome to Floune</template>
      <template #content>
        <p>
          Knock on the table before your opponent to win the round and score 0.
          Cards left in hand count as penalty points — reach
          {{ ELIMINATION_SCORE }} and you're eliminated. Last player standing wins.
        </p>
      </template>
      <template #footer>
        <div class="welcome-footer">
          <Button label="New game" icon="pi pi-play" @click="game.newGame()" />
          <span class="version">v{{ version }}</span>
        </div>
      </template>
    </Card>

    <section v-else class="scoreboard">
      <Card v-for="player in game.players" :key="player.id">
        <template #title>{{ player.name }}</template>
        <template #content>
          <p class="score">{{ player.score }} / {{ ELIMINATION_SCORE }}</p>
        </template>
      </Card>
    </section>
  </main>
</template>

<style scoped>
.app {
  max-width: 60rem;
  margin: 0 auto;
  padding: 1rem;
}

.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.welcome {
  max-width: 28rem;
  margin: 10vh auto 0;
}

.scoreboard {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 1rem;
}

.score {
  font-size: 2rem;
  font-weight: 700;
  margin: 0;
}

.welcome-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.version {
  font-size: 0.75rem;
  color: var(--surface-500);
  opacity: 0.6;
}
</style>
