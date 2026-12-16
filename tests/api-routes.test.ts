import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const mockGetOrCreateTodayChallenge = vi.fn()
const mockGetYesterdayCharacter = vi.fn()
const mockSearchActiveCharacters = vi.fn()
const mockSubmitGuess = vi.fn()
const mockRevealHint = vi.fn()

vi.mock('@/services/daily-challenge-service', async importOriginal => {
  const actual = await importOriginal<typeof import('@/services/daily-challenge-service')>()

  return {
    ...actual,
    getOrCreateTodayChallenge: (...args: unknown[]) => mockGetOrCreateTodayChallenge(...args),
    getYesterdayCharacter: (...args: unknown[]) => mockGetYesterdayCharacter(...args),
  }
})

vi.mock('@/services/character-service', async importOriginal => {
  const actual = await importOriginal<typeof import('@/services/character-service')>()

  return {
    ...actual,
    searchActiveCharacters: (...args: unknown[]) => mockSearchActiveCharacters(...args),
  }
})

vi.mock('@/services/guess-service', async importOriginal => {
  const actual = await importOriginal<typeof import('@/services/guess-service')>()

  return {
    ...actual,
    submitGuess: (...args: unknown[]) => mockSubmitGuess(...args),
  }
})

vi.mock('@/services/hint-service', async importOriginal => {
  const actual = await importOriginal<typeof import('@/services/hint-service')>()

  return {
    ...actual,
    revealHint: (...args: unknown[]) => mockRevealHint(...args),
  }
})

import { ChallengeExpiredError } from '@/services/guess-service'
import { GET as getCharacters } from '@/app/api/characters/route'
import { GET as getToday } from '@/app/api/game/today/route'
import { POST as postGuess } from '@/app/api/game/guess/route'
import { POST as postHint } from '@/app/api/game/hint/route'
import { HintLockedError } from '@/services/hint-service'

describe('API route contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('GET /api/game/today never exposes target character and sets no-store', async () => {
    mockGetOrCreateTodayChallenge.mockResolvedValue({
      challengeDate: '2026-12-16',
      nextResetAt: '2026-12-17T03:00:00.000Z',
      character: { id: 1, name: 'Monkey D. Luffy' },
    })
    mockGetYesterdayCharacter.mockResolvedValue(null)

    const response = await getToday()
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(body).toEqual({
      challengeDate: '2026-12-16',
      nextResetAt: '2026-12-17T03:00:00.000Z',
      yesterdayCharacter: null,
    })
    expect(JSON.stringify(body)).not.toContain('Luffy')
  })

  it('GET /api/characters parses excludeIds and forwards search', async () => {
    mockSearchActiveCharacters.mockResolvedValue([
      { id: 2, name: 'Roronoa Zoro', imageUrl: '/characters/roronoa-zoro.jpg' },
    ])

    const request = new NextRequest('http://localhost/api/characters?search=zoro&excludeIds=1,abc,3')
    const response = await getCharacters(request)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(mockSearchActiveCharacters).toHaveBeenCalledWith('zoro', [1, 3])
    expect(body.characters).toHaveLength(1)
  })

  it('POST /api/game/guess returns 400 on invalid payload and 409 on expired date', async () => {
    const badReq = new NextRequest('http://localhost/api/game/guess', {
      method: 'POST',
      body: JSON.stringify({ characterId: -1, challengeDate: 'invalid' }),
    })
    const badRes = await postGuess(badReq)

    expect(badRes.status).toBe(400)

    mockSubmitGuess.mockRejectedValue(new ChallengeExpiredError('2026-12-17'))

    const expiredReq = new NextRequest('http://localhost/api/game/guess', {
      method: 'POST',
      body: JSON.stringify({ characterId: 2, challengeDate: '2026-12-16' }),
    })
    const expiredRes = await postGuess(expiredReq)
    const expiredBody = await expiredRes.json()

    expect(expiredRes.status).toBe(409)
    expect(expiredBody).toEqual({
      error: 'CHALLENGE_EXPIRED',
      currentChallengeDate: '2026-12-17',
    })
  })

  it('POST /api/game/hint returns 403 HINT_LOCKED when threshold not met', async () => {
    mockRevealHint.mockRejectedValue(new HintLockedError(5, 2))

    const req = new NextRequest('http://localhost/api/game/hint', {
      method: 'POST',
      body: JSON.stringify({
        type: 'first_appearance',
        guessedIds: [1, 2],
        challengeDate: '2026-12-16',
      }),
    })
    const res = await postHint(req)
    const body = await res.json()

    expect(res.status).toBe(403)
    expect(body).toEqual({
      error: 'HINT_LOCKED',
      requiredAttempts: 5,
      currentAttempts: 2,
    })
  })
})
