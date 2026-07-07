import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { Card } from '@/game/cards'
import { ELIMINATION_SCORE, KNOCK_SCORE } from '@/game/rules'

export interface Player {
  id: string
  name: string
  isHuman: boolean
  /** Accumulated penalty points across rounds. */
  score: number
  hand: Card[]
}

export type GamePhase = 'idle' | 'playing' | 'roundOver' | 'gameOver'

export const useGameStore = defineStore('game', () => {
  const players = ref<Player[]>([])
  const phase = ref<GamePhase>('idle')
  const round = ref(0)

  const activePlayers = computed(() => players.value.filter((p) => p.score < ELIMINATION_SCORE))
  const eliminatedPlayers = computed(() => players.value.filter((p) => p.score >= ELIMINATION_SCORE))
  const winner = computed(() =>
    phase.value === 'gameOver' && activePlayers.value.length === 1 ? activePlayers.value[0] : null,
  )

  function newGame(opponentCount = 1) {
    players.value = [
      { id: 'you', name: 'You', isHuman: true, score: 0, hand: [] },
      ...Array.from({ length: opponentCount }, (_, i): Player => ({
        id: `cpu-${i + 1}`,
        name: opponentCount === 1 ? 'Computer' : `Computer ${i + 1}`,
        isHuman: false,
        score: 0,
        hand: [],
      })),
    ]
    round.value = 1
    phase.value = 'playing'
  }

  /**
   * Score the end of a round: the knocker scores 0, everyone else adds
   * the penalty points passed in. Players reaching the elimination score
   * are out; the game ends when a single player remains.
   */
  function endRound(knockerId: string, penalties: Record<string, number>) {
    for (const player of players.value) {
      player.score += player.id === knockerId ? KNOCK_SCORE : (penalties[player.id] ?? 0)
    }
    if (activePlayers.value.length <= 1) {
      phase.value = 'gameOver'
    } else {
      phase.value = 'roundOver'
    }
  }

  function nextRound() {
    if (phase.value !== 'roundOver') return
    round.value += 1
    phase.value = 'playing'
  }

  return {
    players,
    phase,
    round,
    activePlayers,
    eliminatedPlayers,
    winner,
    newGame,
    endRound,
    nextRound,
  }
})
