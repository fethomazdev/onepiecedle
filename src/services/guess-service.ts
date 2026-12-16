import { getOrCreateTodayChallenge } from './daily-challenge-service'
import { findActiveCharacterById } from './character-service'
import { getPrisma } from '@/lib/prisma'
import { getArcIndex } from '@/lib/arcs'

import type {
  ComparisonStatus,
  GuessComparison,
  GuessResponse,
  NumericDirection,
  OrderedComparison,
} from '@/types/game'
import type { CharacterDomain, CharacterGuessDisplay, HakiType } from '@/types/character'
import type { PrismaClient } from '@prisma/client'

export class ChallengeExpiredError extends Error {
  readonly currentChallengeDate: string

  constructor(currentChallengeDate: string) {
    super(`Challenge expired. Current challenge date is ${currentChallengeDate}`)
    this.name = 'ChallengeExpiredError'
    this.currentChallengeDate = currentChallengeDate
  }
}

export class CharacterNotFoundError extends Error {
  constructor(characterId: number) {
    super(`Active character ${characterId} not found`)
    this.name = 'CharacterNotFoundError'
  }
}

function compareOrdered(
  guessedValue: number | bigint,
  targetValue: number | bigint,
): OrderedComparison {
  if (guessedValue === targetValue) {
    return { status: 'correct', direction: 'equal' }
  }

  const direction: NumericDirection = targetValue > guessedValue ? 'higher' : 'lower'

  return { status: 'wrong', direction }
}

function compareHaki(guessed: HakiType[], target: HakiType[]): ComparisonStatus {
  const guessedSet = new Set(guessed)
  const targetSet = new Set(target)

  if (guessedSet.size === targetSet.size && [...guessedSet].every(item => targetSet.has(item))) {
    return 'correct'
  }

  const hasOverlap = [...guessedSet].some(item => targetSet.has(item))

  return hasOverlap ? 'partial' : 'wrong'
}

function toGuessDisplay(character: CharacterDomain): CharacterGuessDisplay {
  return {
    id: character.id,
    name: character.name,
    imageUrl: character.imageUrl,
    gender: character.gender,
    affiliation: character.affiliation,
    devilFruitType: character.devilFruitType,
    haki: [...character.haki],
    bounty: Number(character.bounty),
    height: character.height,
    originArc: character.originArc,
  }
}

export function evaluateGuess(
  guessed: CharacterDomain,
  target: CharacterDomain,
): { comparison: GuessComparison; won: boolean } {
  const comparison: GuessComparison = {
    gender: { status: guessed.gender === target.gender ? 'correct' : 'wrong' },
    affiliation: { status: guessed.affiliation === target.affiliation ? 'correct' : 'wrong' },
    devilFruit: { status: guessed.devilFruitType === target.devilFruitType ? 'correct' : 'wrong' },
    haki: { status: compareHaki(guessed.haki, target.haki) },
    bounty: compareOrdered(guessed.bounty, target.bounty),
    height: compareOrdered(guessed.height, target.height),
    originArc: compareOrdered(getArcIndex(guessed.originArc), getArcIndex(target.originArc)),
  }

  return {
    comparison,
    won: guessed.id === target.id,
  }
}

export async function submitGuess(
  input: { characterId: number; challengeDate: string },
  referenceDate: Date = new Date(),
  db: PrismaClient = getPrisma(),
): Promise<GuessResponse> {
  const today = await getOrCreateTodayChallenge(referenceDate, db)

  if (input.challengeDate !== today.challengeDate) {
    throw new ChallengeExpiredError(today.challengeDate)
  }

  const guessed = await findActiveCharacterById(input.characterId, db)

  if (!guessed) {
    throw new CharacterNotFoundError(input.characterId)
  }

  const { comparison, won } = evaluateGuess(guessed, today.character)
  const character = toGuessDisplay(guessed)

  if (!won) {
    return { character, comparison, won: false }
  }

  return {
    character,
    comparison,
    won: true,
    answer: {
      id: today.character.id,
      name: today.character.name,
      affiliation: today.character.affiliation,
      imageUrl: today.character.imageUrl,
    },
  }
}
