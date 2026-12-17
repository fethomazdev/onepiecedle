import {
  STATS_STORAGE_KEY,
  createEmptyStats,
  getAttemptBucket,
  loadStats,
  recordWin,
  saveStats,
  summarizeStats,
} from '@/lib/stats'
import { afterEach, describe, expect, it, vi } from 'vitest'

function createMemoryStorage() {
  const store = new Map<string, string>()

  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => {
      store.clear()
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('game stats domain logic', () => {
  it('creates an empty stats snapshot with zeroed distribution', () => {
    const empty = createEmptyStats()

    expect(empty).toEqual({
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
    })
    expect(summarizeStats(empty)).toEqual({
      gamesWon: 0,
      averageAttempts: 0,
      currentStreak: 0,
      maxStreak: 0,
      maxBucketCount: 0,
    })
  })

  it('records the first win and is idempotent for the same challengeDate', () => {
    const first = recordWin(createEmptyStats(), '2026-12-16', 3)
    const repeated = recordWin(first, '2026-12-16', 1)

    expect(first.gamesWon).toBe(1)
    expect(first.totalAttempts).toBe(3)
    expect(first.currentStreak).toBe(1)
    expect(first.maxStreak).toBe(1)
    expect(first.lastWonDate).toBe('2026-12-16')
    expect(first.distribution['3']).toBe(1)
    expect(repeated).toBe(first)
  })

  it('increments streak across consecutive days including month and year rollovers', () => {
    let stats = createEmptyStats()

    stats = recordWin(stats, '2026-12-30', 2)
    stats = recordWin(stats, '2026-12-31', 4)
    stats = recordWin(stats, '2027-01-01', 1)
    stats = recordWin(stats, '2027-01-02', 5)

    expect(stats.gamesWon).toBe(4)
    expect(stats.currentStreak).toBe(4)
    expect(stats.maxStreak).toBe(4)
    expect(stats.totalAttempts).toBe(12)
    expect(summarizeStats(stats).averageAttempts).toBe(3)
  })

  it('resets currentStreak when a day is skipped while preserving maxStreak', () => {
    let stats = createEmptyStats()

    stats = recordWin(stats, '2026-02-27', 2)
    stats = recordWin(stats, '2026-02-28', 3)
    stats = recordWin(stats, '2026-03-01', 4)
    stats = recordWin(stats, '2026-03-03', 7)

    expect(stats.gamesWon).toBe(4)
    expect(stats.currentStreak).toBe(1)
    expect(stats.maxStreak).toBe(3)
    expect(stats.distribution['6+']).toBe(1)
  })

  it('maps buckets 1..5 and 6+ and normalizes invalid attempt counts', () => {
    expect(getAttemptBucket(0)).toBe('1')
    expect(getAttemptBucket(1)).toBe('1')
    expect(getAttemptBucket(5)).toBe('5')
    expect(getAttemptBucket(6)).toBe('6+')
    expect(getAttemptBucket(14)).toBe('6+')

    const normalized = recordWin(createEmptyStats(), '2026-12-16', 0)

    expect(normalized.totalAttempts).toBe(1)
    expect(normalized.distribution['1']).toBe(1)

    const ignoredInvalidDate = recordWin(normalized, 'invalid-date', 2)

    expect(ignoredInvalidDate).toBe(normalized)
  })

  it('persists valid stats and safely recovers from corrupted localStorage', () => {
    const localStorage = createMemoryStorage()

    vi.stubGlobal('window', { localStorage })

    const saved = recordWin(createEmptyStats(), '2026-12-16', 4)

    saveStats(saved)
    expect(loadStats()).toEqual(saved)

    localStorage.setItem(STATS_STORAGE_KEY, '{not-json')
    expect(loadStats()).toEqual(createEmptyStats())
    expect(localStorage.getItem(STATS_STORAGE_KEY)).toBeNull()

    localStorage.setItem(
      STATS_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        gamesWon: -1,
        totalAttempts: 3,
        currentStreak: 1,
        maxStreak: 1,
        lastWonDate: '2026-12-16',
        distribution: { '1': 0, '2': 0, '3': 1, '4': 0, '5': 0 },
      }),
    )
    expect(loadStats()).toEqual(createEmptyStats())
    expect(localStorage.getItem(STATS_STORAGE_KEY)).toBeNull()
  })
})
