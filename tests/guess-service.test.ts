import {
  ChallengeExpiredError,
  CharacterNotFoundError,
  evaluateGuess,
  submitGuess,
} from '@/services/guess-service'
import { describe, expect, it, vi } from 'vitest'

import type { CharacterDomain } from '@/types/character'
import type { Character, PrismaClient } from '@prisma/client'

const luffy: CharacterDomain = {
  id: 1,
  slug: 'monkey-d-luffy',
  wikiTitle: 'Monkey D. Luffy',
  name: 'Monkey D. Luffy',
  gender: 'Masculino',
  affiliation: 'Piratas do Chapéu de Palha',
  devilFruitName: 'Gomu Gomu no Mi / Hito Hito no Mi, Modelo: Nika',
  devilFruitType: 'Zoan Mítica',
  haki: ['Kenbunshoku', 'Busoshoku', 'Haoshoku'],
  bounty: BigInt(3_000_000_000),
  height: 174,
  originArc: 'Romance Dawn',
  firstAppearance: 'Capítulo 1 / Episódio 1',
  imageUrl: '/characters/monkey-d-luffy.jpg',
  isActive: true,
}

const zoro: CharacterDomain = {
  ...luffy,
  id: 2,
  slug: 'roronoa-zoro',
  wikiTitle: 'Roronoa Zoro',
  name: 'Roronoa Zoro',
  devilFruitName: null,
  devilFruitType: null,
  haki: ['Kenbunshoku', 'Busoshoku'],
  bounty: BigInt(1_111_000_000),
  height: 181,
  originArc: 'Orange Town',
}

function toPrismaRow(domain: CharacterDomain): Character {
  return {
    id: domain.id,
    slug: domain.slug,
    wikiTitle: domain.wikiTitle,
    name: domain.name,
    gender: domain.gender === 'Masculino' ? 'MASCULINO' : 'FEMININO',
    affiliation: domain.affiliation,
    devilFruitName: domain.devilFruitName,
    devilFruitType: domain.devilFruitType,
    haki: [...domain.haki],
    bounty: domain.bounty,
    height: domain.height,
    originArc: domain.originArc,
    firstAppearance: domain.firstAppearance,
    imageUrl: domain.imageUrl,
    isActive: domain.isActive,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  }
}

describe('evaluateGuess', () => {
  it('compares all 7 attributes with partial haki and ordered directions', () => {
    const { comparison, won } = evaluateGuess(zoro, luffy)

    expect(won).toBe(false)
    expect(comparison).toEqual({
      gender: { status: 'correct' },
      affiliation: { status: 'correct' },
      devilFruit: { status: 'wrong' },
      haki: { status: 'partial' },
      bounty: { status: 'wrong', direction: 'higher' },
      height: { status: 'wrong', direction: 'lower' },
      originArc: { status: 'wrong', direction: 'lower' },
    })
  })

  it('treats both empty haki and both null devil fruits as correct', () => {
    const nami: CharacterDomain = { ...zoro, id: 3, haki: [], devilFruitType: null }
    const vivi: CharacterDomain = { ...zoro, id: 4, haki: [], devilFruitType: null }

    const { comparison, won } = evaluateGuess(nami, vivi)

    expect(comparison.haki.status).toBe('correct')
    expect(comparison.devilFruit.status).toBe('correct')
    expect(won).toBe(false)
  })

  it('does NOT trigger a false win when a different character matches all 7 attributes', () => {
    const twin: CharacterDomain = { ...luffy, id: 99, name: 'Clone do Luffy' }

    const { comparison, won } = evaluateGuess(twin, luffy)

    expect(comparison.gender.status).toBe('correct')
    expect(comparison.originArc.status).toBe('correct')
    expect(won).toBe(false)
  })
})

describe('submitGuess', () => {
  const referenceDate = new Date('2026-12-16T15:00:00.000Z')

  it('throws ChallengeExpiredError when challengeDate is from yesterday', async () => {
    const db = {
      dailyChallenge: {
        findUnique: vi.fn().mockResolvedValue({
          challengeDate: new Date('2026-12-16T00:00:00.000Z'),
          characterId: luffy.id,
          character: toPrismaRow(luffy),
        }),
      },
    } as unknown as PrismaClient

    await expect(
      submitGuess({ characterId: 2, challengeDate: '2026-12-15' }, referenceDate, db),
    ).rejects.toBeInstanceOf(ChallengeExpiredError)
  })

  it('throws CharacterNotFoundError when guessed character does not exist or is inactive', async () => {
    const db = {
      dailyChallenge: {
        findUnique: vi.fn().mockResolvedValue({
          challengeDate: new Date('2026-12-16T00:00:00.000Z'),
          characterId: luffy.id,
          character: toPrismaRow(luffy),
        }),
      },
      character: {
        findFirst: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaClient

    await expect(
      submitGuess({ characterId: 999, challengeDate: '2026-12-16' }, referenceDate, db),
    ).rejects.toBeInstanceOf(CharacterNotFoundError)
  })

  it('omits answer on wrong guess and includes answer on exact id match', async () => {
    const db = {
      dailyChallenge: {
        findUnique: vi.fn().mockResolvedValue({
          challengeDate: new Date('2026-12-16T00:00:00.000Z'),
          characterId: luffy.id,
          character: toPrismaRow(luffy),
        }),
      },
      character: {
        findFirst: vi
          .fn()
          .mockResolvedValueOnce(toPrismaRow(zoro))
          .mockResolvedValueOnce(toPrismaRow(luffy)),
      },
    } as unknown as PrismaClient

    const miss = await submitGuess({ characterId: 2, challengeDate: '2026-12-16' }, referenceDate, db)
    const hit = await submitGuess({ characterId: 1, challengeDate: '2026-12-16' }, referenceDate, db)

    expect(miss.won).toBe(false)
    expect(miss.answer).toBeUndefined()
    expect(miss.character.bounty).toBe(1_111_000_000)

    expect(hit.won).toBe(true)
    expect(hit.answer).toEqual({
      id: 1,
      name: 'Monkey D. Luffy',
      affiliation: 'Piratas do Chapéu de Palha',
      imageUrl: '/characters/monkey-d-luffy.jpg',
    })
  })
})
