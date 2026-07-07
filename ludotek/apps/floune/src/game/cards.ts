export const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'] as const
export type Suit = (typeof SUITS)[number]

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const
export type Rank = (typeof RANKS)[number]

export interface Card {
  suit: Suit
  rank: Rank
}

/** 2s can be added to any meld as a wild card. */
export function isWild(card: Card): boolean {
  return card.rank === '2'
}

/**
 * Penalty value of a card left in hand at the end of a round:
 * aces are worth 1, face cards (J, Q, K) are worth 10,
 * every other card is worth its face value.
 */
export function penaltyValue(card: Card): number {
  switch (card.rank) {
    case 'A':
      return 1
    case 'J':
    case 'Q':
    case 'K':
      return 10
    default:
      return Number(card.rank)
  }
}

export function handPenalty(hand: readonly Card[]): number {
  return hand.reduce((total, card) => total + penaltyValue(card), 0)
}

/** Build a standard, ordered 52-card deck. */
export function buildDeck(): Card[] {
  return SUITS.flatMap((suit) => RANKS.map((rank): Card => ({ suit, rank })))
}

/** Fisher–Yates shuffle; returns a new array. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
