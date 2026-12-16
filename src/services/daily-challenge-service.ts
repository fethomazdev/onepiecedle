import {
  getChallengeDateString,
  getNextResetIso,
  parseChallengeDateToUtc,
  subtractDays,
} from '@/lib/date'
import { toCharacterDomain } from './character-service'
import { getPrisma } from '@/lib/prisma'
import { randomInt } from 'node:crypto'

import type { YesterdayCharacter } from '@/types/game'
import type { CharacterDomain } from '@/types/character'
import type { Character, PrismaClient } from '@prisma/client'

const RECENT_HISTORY_DAYS = 30

export interface TodayChallengeRecord {
  challengeDate: string
  nextResetAt: string
  character: CharacterDomain
}

export class NoActiveCharactersError extends Error {
  constructor() {
    super('No active characters available to create daily challenge')
    this.name = 'NoActiveCharactersError'
  }
}

function isPrismaUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false
  }

  return (error as { code?: string }).code === 'P2002'
}

async function selectEligibleCharacter(
  recentIds: number[],
  db: PrismaClient,
  pickIndex: (max: number) => number,
): Promise<Character> {
  const freshCandidates = await db.character.findMany({
    where: {
      isActive: true,
      ...(recentIds.length > 0 ? { id: { notIn: recentIds } } : {}),
    },
  })

  if (freshCandidates.length > 0) {
    return freshCandidates[pickIndex(freshCandidates.length)]
  }

  const allActive = await db.character.findMany({
    where: { isActive: true },
  })

  if (allActive.length === 0) {
    throw new NoActiveCharactersError()
  }

  return allActive[pickIndex(allActive.length)]
}

export async function getOrCreateTodayChallenge(
  referenceDate: Date = new Date(),
  db: PrismaClient = getPrisma(),
  pickIndex: (max: number) => number = max => randomInt(0, max),
): Promise<TodayChallengeRecord> {
  const todayStr = getChallengeDateString(referenceDate)
  const todayUtc = parseChallengeDateToUtc(todayStr)
  const nextResetAt = getNextResetIso(referenceDate)

  const existing = await db.dailyChallenge.findUnique({
    where: { challengeDate: todayUtc },
    include: { character: true },
  })

  if (existing) {
    return {
      challengeDate: todayStr,
      nextResetAt,
      character: toCharacterDomain(existing.character),
    }
  }

  const cutoffUtc = parseChallengeDateToUtc(subtractDays(todayStr, RECENT_HISTORY_DAYS))
  const recentRows = await db.dailyChallenge.findMany({
    where: {
      challengeDate: {
        gte: cutoffUtc,
        lt: todayUtc,
      },
    },
    select: { characterId: true },
  })
  const recentIds = recentRows.map(row => row.characterId)
  const chosen = await selectEligibleCharacter(recentIds, db, pickIndex)

  try {
    const created = await db.dailyChallenge.create({
      data: {
        challengeDate: todayUtc,
        characterId: chosen.id,
      },
      include: { character: true },
    })

    return {
      challengeDate: todayStr,
      nextResetAt,
      character: toCharacterDomain(created.character),
    }
  } catch (error) {
    if (!isPrismaUniqueViolation(error)) {
      throw error
    }

    const winner = await db.dailyChallenge.findUnique({
      where: { challengeDate: todayUtc },
      include: { character: true },
    })

    if (!winner) {
      throw error
    }

    return {
      challengeDate: todayStr,
      nextResetAt,
      character: toCharacterDomain(winner.character),
    }
  }
}

export async function getYesterdayCharacter(
  referenceDate: Date = new Date(),
  db: PrismaClient = getPrisma(),
): Promise<YesterdayCharacter | null> {
  const todayStr = getChallengeDateString(referenceDate)
  const yesterdayUtc = parseChallengeDateToUtc(subtractDays(todayStr, 1))

  const record = await db.dailyChallenge.findUnique({
    where: { challengeDate: yesterdayUtc },
    include: {
      character: {
        select: {
          name: true,
          imageUrl: true,
        },
      },
    },
  })

  if (!record) {
    return null
  }

  return {
    name: record.character.name,
    imageUrl: record.character.imageUrl,
  }
}
