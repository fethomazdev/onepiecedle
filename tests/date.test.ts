import {
  formatChallengeDatePtBr,
  getChallengeDateString,
  getNextResetIso,
  parseChallengeDateToUtc,
  subtractDays,
} from '@/lib/date'
import { describe, expect, it } from 'vitest'

describe('date utilities (America/Sao_Paulo)', () => {
  it('rolls over the challenge date at midnight BRT (03:00Z)', () => {
    const beforeMidnightBrt = new Date('2026-12-16T02:59:59.000Z')
    const afterMidnightBrt = new Date('2026-12-16T03:00:00.000Z')

    expect(getChallengeDateString(beforeMidnightBrt)).toBe('2026-12-15')
    expect(getChallengeDateString(afterMidnightBrt)).toBe('2026-12-16')
  })

  it('computes nextResetAt as next 00:00 America/Sao_Paulo in UTC ISO', () => {
    const middayBrt = new Date('2026-12-16T15:30:00.000Z')

    expect(getNextResetIso(middayBrt)).toBe('2026-12-17T03:00:00.000Z')
  })

  it('subtracts calendar days and formats pt-BR dates', () => {
    expect(subtractDays('2026-03-01', 1)).toBe('2026-02-28')
    expect(subtractDays('2026-12-16', 30)).toBe('2026-11-16')
    expect(parseChallengeDateToUtc('2026-12-16').toISOString()).toBe('2026-12-16T00:00:00.000Z')
    expect(formatChallengeDatePtBr('2026-12-16')).toBe('16/12/2026')
  })
})
