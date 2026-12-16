import { formatHintText, HintLockedError, revealHint } from '@/services/hint-service'
import { ChallengeExpiredError } from '@/services/guess-service'
import { describe, expect, it, vi } from 'vitest'

import type { Character, PrismaClient } from '@prisma/client'

const targetRow: Character = {
  id: 1,
  slug: 'monkey-d-luffy',
  wikiTitle: 'Monkey D. Luffy',
  name: 'Monkey D. Luffy',
  gender: 'MASCULINO',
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
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
}

describe('hint-service', () => {
  const referenceDate = new Date('2026-12-16T15:00:00.000Z')

  it('rejects duplicate IDs that count fewer than 5 distinct active characters', async () => {
    const countMock = vi.fn().mockResolvedValue(1)
    const db = {
      dailyChallenge: {
        findUnique: vi.fn().mockResolvedValue({
          challengeDate: new Date('2026-12-16T00:00:00.000Z'),
          characterId: targetRow.id,
          character: targetRow,
        }),
      },
      character: {
        count: countMock,
      },
    } as unknown as PrismaClient

    await expect(
      revealHint(
        {
          type: 'first_appearance',
          guessedIds: [2, 2, 2, 2, 2],
          challengeDate: '2026-12-16',
        },
        referenceDate,
        db,
      ),
    ).rejects.toBeInstanceOf(HintLockedError)

    expect(countMock).toHaveBeenCalledWith({
      where: { id: { in: [2] }, isActive: true },
    })
  })

  it('throws ChallengeExpiredError when challengeDate is outdated', async () => {
    const db = {
      dailyChallenge: {
        findUnique: vi.fn().mockResolvedValue({
          challengeDate: new Date('2026-12-16T00:00:00.000Z'),
          characterId: targetRow.id,
          character: targetRow,
        }),
      },
    } as unknown as PrismaClient

    await expect(
      revealHint(
        {
          type: 'first_appearance',
          guessedIds: [2, 3, 4, 5, 6],
          challengeDate: '2026-12-15',
        },
        referenceDate,
        db,
      ),
    ).rejects.toBeInstanceOf(ChallengeExpiredError)
  })

  it('reveals first_appearance at 5 attempts and devil_fruit at 8 attempts', async () => {
    const db = {
      dailyChallenge: {
        findUnique: vi.fn().mockResolvedValue({
          challengeDate: new Date('2026-12-16T00:00:00.000Z'),
          characterId: targetRow.id,
          character: targetRow,
        }),
      },
      character: {
        count: vi.fn().mockResolvedValueOnce(5).mockResolvedValueOnce(8),
      },
    } as unknown as PrismaClient

    const firstHint = await revealHint(
      {
        type: 'first_appearance',
        guessedIds: [2, 3, 4, 5, 6],
        challengeDate: '2026-12-16',
      },
      referenceDate,
      db,
    )
    const fruitHint = await revealHint(
      {
        type: 'devil_fruit',
        guessedIds: [2, 3, 4, 5, 6, 7, 8, 9],
        challengeDate: '2026-12-16',
      },
      referenceDate,
      db,
    )

    expect(firstHint.text).toBe('Apareceu em Capítulo 1 / Episódio 1 (Romance Dawn)')
    expect(fruitHint.text).toBe(
      'Possui a Gomu Gomu no Mi / Hito Hito no Mi, Modelo: Nika (Zoan Mítica)',
    )
  })

  it('formats devil_fruit hint cleanly when target has no Devil Fruit', () => {
    const text = formatHintText('devil_fruit', {
      ...targetRow,
      gender: 'Masculino',
      haki: [],
      devilFruitName: null,
      devilFruitType: null,
    })

    expect(text).toBe('Não possui Akuma no Mi')
  })
})
