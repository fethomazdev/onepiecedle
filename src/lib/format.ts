import { formatChallengeDatePtBr } from './date'

import type { ComparisonStatus, StoredGuess } from '@/types/game'
import type { HakiType } from '@/types/character'

export const HAKI_EMOJI: Record<HakiType, string> = {
  Kenbunshoku: '👀',
  Busoshoku: '💪🏼',
  Haoshoku: '👑',
}

const STATUS_SQUARE: Record<ComparisonStatus, string> = {
  correct: '🟩',
  partial: '🟨',
  wrong: '🟥',
}

function trimTrailingZero(formatted: string): string {
  return formatted.endsWith('.0') ? formatted.slice(0, -2) : formatted
}

export function formatBounty(value: number): string {
  if (value >= 1_000_000_000) {
    return `${trimTrailingZero((value / 1_000_000_000).toFixed(1))}bi`
  }

  if (value >= 1_000_000) {
    return `${trimTrailingZero((value / 1_000_000).toFixed(1))}mi`
  }

  if (value >= 1_000) {
    return `${trimTrailingZero((value / 1_000).toFixed(1))}k`
  }

  return String(value)
}

export function formatHeight(heightCm: number): string {
  return `${heightCm}cm`
}

export function formatHakiEmojis(haki: HakiType[]): string {
  if (haki.length === 0) {
    return 'Não tem'
  }

  return haki.map(type => HAKI_EMOJI[type]).join(' ')
}

export function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000))
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const hours = Math.floor(totalSeconds / 3600)
  const seconds = totalSeconds % 60

  return [hours, minutes, seconds]
    .map(unit => String(unit).padStart(2, '0'))
    .join(':')
}

function formatComparisonRow(guess: StoredGuess): string {
  const statuses: ComparisonStatus[] = [
    guess.comparison.gender.status,
    guess.comparison.affiliation.status,
    guess.comparison.devilFruit.status,
    guess.comparison.haki.status,
    guess.comparison.bounty.status,
    guess.comparison.height.status,
    guess.comparison.originArc.status,
  ]

  return statuses.map(status => STATUS_SQUARE[status]).join('')
}

export function buildShareText(
  challengeDate: string,
  guessesNewestFirst: StoredGuess[],
): string {
  const chronological = [...guessesNewestFirst].reverse()
  const rows = chronological.map(formatComparisonRow).join('\n')
  const dateLabel = formatChallengeDatePtBr(challengeDate)
  const count = chronological.length
  const label = count === 1 ? 'tentativa' : 'tentativas'

  return `Onepiecedle — ${dateLabel}\nAcertei em ${count} ${label}! 🏴‍☠️\n\n${rows}`
}
