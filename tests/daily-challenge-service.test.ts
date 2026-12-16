import {
  getOrCreateTodayChallenge,
  getYesterdayCharacter,
  NoActiveCharactersError,
} from '@/services/daily-challenge-service'
import { describe, expect, it, vi } from 'vitest'

import type { Character, PrismaClient } from '@prisma/client'

function makeCharacter(id: number, name: string): Character {
  return {
    id,
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    wikiTitle: name,
    name,
    gender: 'MASCULINO',
    affiliation: 'Piratas do Chapéu de Palha',
    devilFruitName: null,
    devilFruitType: null,
    haki: ['Busoshoku'],
    bounty: BigInt(100_000_000),
    height: 180,
    originArc: 'Romance Dawn',
    firstAppearance: 'Capítulo 1 / Episódio 1',
    imageUrl: `/characters/${id}.jpg`,
    isActive: true,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  }
}

describe('daily-challenge-service', () => {
  const referenceDate = new Date('2026-12-16T15:00:00.000Z')

  it('returns existing challenge without creating a new row', async () => {
    const luffy = makeCharacter(1, 'Monkey D. Luffy')
    const db = {
      dailyChallenge: {
        findUnique: vi.fn().mockResolvedValue({
          challengeDate: new Date('2026-12-16T00:00:00.000Z'),
          characterId: luffy.id,
          character: luffy,
        }),
        create: vi.fn(),
      },
    } as unknown as PrismaClient

    const result = await getOrCreateTodayChallenge(referenceDate, db)

    expect(result.challengeDate).toBe('2026-12-16')
    expect(result.nextResetAt).toBe('2026-12-17T03:00:00.000Z')
    expect(result.character.name).toBe('Monkey D. Luffy')
    expect(db.dailyChallenge.create).not.toHaveBeenCalled()
  })

  it('excludes characters drawn in the last 30 days and creates today challenge', async () => {
    const zoro = makeCharacter(2, 'Roronoa Zoro')
    const findCharacters = vi.fn().mockResolvedValue([zoro])
    const db = {
      dailyChallenge: {
        findUnique: vi.fn().mockResolvedValue(null),
        findMany: vi.fn().mockResolvedValue([{ characterId: 1 }]),
        create: vi.fn().mockResolvedValue({
          challengeDate: new Date('2026-12-16T00:00:00.000Z'),
          characterId: zoro.id,
          character: zoro,
        }),
      },
      character: {
        findMany: findCharacters,
      },
    } as unknown as PrismaClient

    const result = await getOrCreateTodayChallenge(referenceDate, db, () => 0)

    expect(findCharacters).toHaveBeenCalledWith({
      where: { isActive: true, id: { notIn: [1] } },
    })
    expect(result.character.id).toBe(2)
  })

  it('falls back to all active characters when all were used in the last 30 days', async () => {
    const nami = makeCharacter(3, 'Nami')
    const findCharacters = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([nami])
    const db = {
      dailyChallenge: {
        findUnique: vi.fn().mockResolvedValue(null),
        findMany: vi.fn().mockResolvedValue([{ characterId: 3 }]),
        create: vi.fn().mockResolvedValue({
          challengeDate: new Date('2026-12-16T00:00:00.000Z'),
          characterId: nami.id,
          character: nami,
        }),
      },
      character: {
        findMany: findCharacters,
      },
    } as unknown as PrismaClient

    const result = await getOrCreateTodayChallenge(referenceDate, db, () => 0)

    expect(findCharacters).toHaveBeenCalledTimes(2)
    expect(result.character.name).toBe('Nami')
  })

  it('recovers from P2002 race condition by reading the winning record', async () => {
    const sanji = makeCharacter(4, 'Sanji')
    const db = {
      dailyChallenge: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({
            challengeDate: new Date('2026-12-16T00:00:00.000Z'),
            characterId: sanji.id,
            character: sanji,
          }),
        findMany: vi.fn().mockResolvedValue([]),
        create: vi.fn().mockRejectedValue({ code: 'P2002' }),
      },
      character: {
        findMany: vi.fn().mockResolvedValue([sanji]),
      },
    } as unknown as PrismaClient

    const result = await getOrCreateTodayChallenge(referenceDate, db, () => 0)

    expect(result.character.name).toBe('Sanji')
  })

  it('throws NoActiveCharactersError when catalog is empty', async () => {
    const db = {
      dailyChallenge: {
        findUnique: vi.fn().mockResolvedValue(null),
        findMany: vi.fn().mockResolvedValue([]),
      },
      character: {
        findMany: vi.fn().mockResolvedValue([]),
      },
    } as unknown as PrismaClient

    await expect(getOrCreateTodayChallenge(referenceDate, db)).rejects.toBeInstanceOf(
      NoActiveCharactersError,
    )
  })

  it('returns null for yesterdayCharacter on the first day of operation', async () => {
    const db = {
      dailyChallenge: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaClient

    const yesterday = await getYesterdayCharacter(referenceDate, db)

    expect(yesterday).toBeNull()
  })
})
