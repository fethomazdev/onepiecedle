import type { CharacterAnswer, CharacterGuessDisplay } from './character'

export type ComparisonStatus = 'correct' | 'partial' | 'wrong'

export type NumericDirection = 'equal' | 'higher' | 'lower'

export type HintType = 'first_appearance' | 'devil_fruit'

export type ApiErrorCode =
  | 'INVALID_INPUT'
  | 'CHALLENGE_EXPIRED'
  | 'CHARACTER_NOT_FOUND'
  | 'HINT_LOCKED'
  | 'NO_ACTIVE_CHARACTERS'
  | 'INTERNAL_ERROR'

export interface AttributeComparison {
  status: 'correct' | 'wrong'
}

export interface PartialComparison {
  status: ComparisonStatus
}

export interface OrderedComparison {
  status: 'correct' | 'wrong'
  direction: NumericDirection
}

export interface GuessComparison {
  gender: AttributeComparison
  affiliation: AttributeComparison
  devilFruit: AttributeComparison
  haki: PartialComparison
  bounty: OrderedComparison
  height: OrderedComparison
  originArc: OrderedComparison
}

export interface StoredGuess {
  character: CharacterGuessDisplay
  comparison: GuessComparison
}

export interface GuessEntry extends StoredGuess {
  animate: boolean
}

export interface GuessResponse {
  character: CharacterGuessDisplay
  comparison: GuessComparison
  won: boolean
  answer?: CharacterAnswer
}

export interface YesterdayCharacter {
  name: string
  imageUrl: string
}

export interface TodayGameResponse {
  challengeDate: string
  nextResetAt: string
  yesterdayCharacter: YesterdayCharacter | null
}

export interface HintResponse {
  type: HintType
  text: string
}

export interface StoredProgress {
  version: 1
  challengeDate: string
  guesses: StoredGuess[]
  hints: Partial<Record<HintType, string>>
  won: boolean
  answer: CharacterAnswer | null
}
