export type AttemptBucket = '1' | '2' | '3' | '4' | '5' | '6+'

export const ATTEMPT_BUCKETS: readonly AttemptBucket[] = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6+',
]

export interface GameStats {
  version: 1
  gamesWon: number
  totalAttempts: number
  currentStreak: number
  maxStreak: number
  lastWonDate: string | null
  distribution: Record<AttemptBucket, number>
}

export interface StatsSummary {
  gamesWon: number
  averageAttempts: number
  currentStreak: number
  maxStreak: number
  maxBucketCount: number
}
