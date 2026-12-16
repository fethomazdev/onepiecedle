import type { StoredProgress } from '@/types/game'

export const PROGRESS_STORAGE_KEY = 'onepiecedle:progress:v1'

function isValidProgress(value: unknown): value is StoredProgress {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<string, unknown>

  return (
    candidate.version === 1
    && typeof candidate.challengeDate === 'string'
    && Array.isArray(candidate.guesses)
    && typeof candidate.hints === 'object'
    && candidate.hints !== null
    && typeof candidate.won === 'boolean'
  )
}

export function clearProgress(): void {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(PROGRESS_STORAGE_KEY)
}

export function loadProgress(expectedDate: string): StoredProgress | null {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY)

    if (!raw) {
      return null
    }

    const parsed: unknown = JSON.parse(raw)

    if (!isValidProgress(parsed) || parsed.challengeDate !== expectedDate) {
      clearProgress()
      return null
    }

    return parsed
  } catch {
    clearProgress()
    return null
  }
}

export function saveProgress(progress: StoredProgress): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // Ignore storage quota errors so gameplay continues uninterrupted.
  }
}
