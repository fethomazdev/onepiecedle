import { ATTEMPT_BUCKETS } from '@/types/stats'
import { subtractDays } from './date'

import type { AttemptBucket, GameStats, StatsSummary } from '@/types/stats'

export const STATS_STORAGE_KEY = 'onepiecedle:stats:v1'

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) {
    return false
  }

  const parsed = new Date(`${value}T00:00:00.000Z`)

  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function isValidDistribution(value: unknown): value is Record<AttemptBucket, number> {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<string, unknown>

  return ATTEMPT_BUCKETS.every(bucket => isNonNegativeInteger(candidate[bucket]))
}

function isValidStats(value: unknown): value is GameStats {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<string, unknown>
  const validLastDate = candidate.lastWonDate === null || isValidIsoDate(candidate.lastWonDate)

  return (
    candidate.version === 1
    && isNonNegativeInteger(candidate.gamesWon)
    && isNonNegativeInteger(candidate.totalAttempts)
    && isNonNegativeInteger(candidate.currentStreak)
    && isNonNegativeInteger(candidate.maxStreak)
    && validLastDate
    && isValidDistribution(candidate.distribution)
  )
}

export function createEmptyStats(): GameStats {
  return {
    version: 1,
    gamesWon: 0,
    totalAttempts: 0,
    currentStreak: 0,
    maxStreak: 0,
    lastWonDate: null,
    distribution: {
      '1': 0,
      '2': 0,
      '3': 0,
      '4': 0,
      '5': 0,
      '6+': 0,
    },
  }
}

export function getAttemptBucket(attempts: number): AttemptBucket {
  const normalized = Math.max(1, Math.floor(attempts))

  if (normalized >= 6) {
    return '6+'
  }

  return String(normalized) as AttemptBucket
}

export function recordWin(
  current: GameStats,
  challengeDate: string,
  attempts: number,
): GameStats {
  if (!isValidIsoDate(challengeDate) || current.lastWonDate === challengeDate) {
    return current
  }

  const safeAttempts = Number.isFinite(attempts) ? Math.max(1, Math.floor(attempts)) : 1
  const isConsecutiveDay =
    current.lastWonDate !== null && subtractDays(challengeDate, 1) === current.lastWonDate
  const nextStreak = isConsecutiveDay ? current.currentStreak + 1 : 1
  const bucket = getAttemptBucket(safeAttempts)

  return {
    version: 1,
    gamesWon: current.gamesWon + 1,
    totalAttempts: current.totalAttempts + safeAttempts,
    currentStreak: nextStreak,
    maxStreak: Math.max(current.maxStreak, nextStreak),
    lastWonDate: challengeDate,
    distribution: {
      ...current.distribution,
      [bucket]: current.distribution[bucket] + 1,
    },
  }
}

export function summarizeStats(stats: GameStats): StatsSummary {
  const counts = ATTEMPT_BUCKETS.map(bucket => stats.distribution[bucket])
  const averageAttempts =
    stats.gamesWon > 0 ? Number((stats.totalAttempts / stats.gamesWon).toFixed(1)) : 0

  return {
    gamesWon: stats.gamesWon,
    averageAttempts,
    currentStreak: stats.currentStreak,
    maxStreak: stats.maxStreak,
    maxBucketCount: Math.max(0, ...counts),
  }
}

export function loadStats(): GameStats {
  if (typeof window === 'undefined') {
    return createEmptyStats()
  }

  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY)

    if (!raw) {
      return createEmptyStats()
    }

    const parsed: unknown = JSON.parse(raw)

    if (!isValidStats(parsed)) {
      window.localStorage.removeItem(STATS_STORAGE_KEY)
      return createEmptyStats()
    }

    return parsed
  } catch {
    window.localStorage.removeItem(STATS_STORAGE_KEY)
    return createEmptyStats()
  }
}

export function saveStats(stats: GameStats): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats))
  } catch {
    // Ignore storage quota errors so gameplay continues uninterrupted.
  }
}
