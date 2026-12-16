import { getOrCreateTodayChallenge } from './daily-challenge-service'
import { countActiveCharactersByIds } from './character-service'
import { ChallengeExpiredError } from './guess-service'
import { getPrisma } from '@/lib/prisma'

import type { HintResponse, HintType } from '@/types/game'
import type { CharacterDomain } from '@/types/character'
import type { PrismaClient } from '@prisma/client'

export const HINT_THRESHOLDS: Record<HintType, number> = {
  first_appearance: 5,
  devil_fruit: 8,
}

export class HintLockedError extends Error {
  readonly requiredAttempts: number
  readonly currentAttempts: number

  constructor(requiredAttempts: number, currentAttempts: number) {
    super(`Hint requires ${requiredAttempts} valid attempts (got ${currentAttempts})`)
    this.name = 'HintLockedError'
    this.requiredAttempts = requiredAttempts
    this.currentAttempts = currentAttempts
  }
}

export function formatHintText(type: HintType, target: CharacterDomain): string {
  if (type === 'first_appearance') {
    return `Apareceu em ${target.firstAppearance} (${target.originArc})`
  }

  if (!target.devilFruitName) {
    return 'Não possui Akuma no Mi'
  }

  return `Possui a ${target.devilFruitName} (${target.devilFruitType})`
}

export async function revealHint(
  input: { type: HintType; guessedIds: number[]; challengeDate: string },
  referenceDate: Date = new Date(),
  db: PrismaClient = getPrisma(),
): Promise<HintResponse> {
  const today = await getOrCreateTodayChallenge(referenceDate, db)

  if (input.challengeDate !== today.challengeDate) {
    throw new ChallengeExpiredError(today.challengeDate)
  }

  const requiredAttempts = HINT_THRESHOLDS[input.type]
  const currentAttempts = await countActiveCharactersByIds(input.guessedIds, db)

  if (currentAttempts < requiredAttempts) {
    throw new HintLockedError(requiredAttempts, currentAttempts)
  }

  return {
    type: input.type,
    text: formatHintText(input.type, today.character),
  }
}
