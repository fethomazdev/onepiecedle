'use client'

import { createEmptyStats, loadStats, recordWin, saveStats } from '@/lib/stats'
import { clearProgress, loadProgress, saveProgress } from '@/lib/storage'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { WIN_MODAL_REVEAL_DELAY_MS } from '@/lib/game-constants'
import { useReducedMotion } from 'framer-motion'
import { useRouter } from 'next/navigation'

import type {
  GuessEntry,
  GuessResponse,
  HintResponse,
  HintType,
  StoredGuess,
  TodayGameResponse,
} from '@/types/game'
import type { CharacterAnswer } from '@/types/character'
import type { GameStats } from '@/types/stats'

export type ActiveModal = 'win' | 'stats' | 'help' | null

function toStoredGuesses(entries: GuessEntry[]): StoredGuess[] {
  return entries.map(({ character, comparison }) => ({ character, comparison }))
}

export function useGameSession(initialChallenge: TodayGameResponse) {
  const prefersReducedMotion = useReducedMotion()
  const router = useRouter()

  const [challenge, setChallenge] = useState<TodayGameResponse>(initialChallenge)
  const [hints, setHints] = useState<Partial<Record<HintType, string>>>({})
  const [loadingHint, setLoadingHint] = useState<HintType | null>(null)
  const [activeModal, setActiveModal] = useState<ActiveModal>(null)
  const [answer, setAnswer] = useState<CharacterAnswer | null>(null)
  const [stats, setStats] = useState<GameStats>(createEmptyStats)
  const [guesses, setGuesses] = useState<GuessEntry[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [won, setWon] = useState(false)

  const winRevealTimerRef = useRef<number | null>(null)

  const clearWinRevealTimer = useCallback(() => {
    if (winRevealTimerRef.current !== null) {
      window.clearTimeout(winRevealTimerRef.current)
      winRevealTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    const storedProgress = loadProgress(challenge.challengeDate)
    const loadedStats = loadStats()

    if (storedProgress) {
      setGuesses(storedProgress.guesses.map(item => ({ ...item, animate: false })))
      setHints(storedProgress.hints)
      setWon(storedProgress.won)
      setAnswer(storedProgress.answer)

      if (storedProgress.won && storedProgress.answer) {
        const syncedStats = recordWin(
          loadedStats,
          challenge.challengeDate,
          storedProgress.guesses.length,
        )

        setStats(syncedStats)
        saveStats(syncedStats)
        setActiveModal('win')
        setHydrated(true)
        return
      }
    }

    setStats(loadedStats)
    setHydrated(true)
  }, [challenge.challengeDate])

  useEffect(() => {
    return () => clearWinRevealTimer()
  }, [clearWinRevealTimer])

  useEffect(() => {
    if (!hydrated) {
      return
    }

    saveProgress({
      version: 1,
      challengeDate: challenge.challengeDate,
      guesses: toStoredGuesses(guesses),
      hints,
      won,
      answer,
    })
  }, [hydrated, challenge.challengeDate, guesses, hints, won, answer])

  const openModal = useCallback(
    (modal: Exclude<ActiveModal, null>) => {
      clearWinRevealTimer()
      setActiveModal(modal)
    },
    [clearWinRevealTimer],
  )

  const closeModal = useCallback(() => {
    clearWinRevealTimer()
    setActiveModal(null)
  }, [clearWinRevealTimer])

  const handleDayRollover = useCallback(async () => {
    clearWinRevealTimer()
    clearProgress()
    setGuesses([])
    setHints({})
    setWon(false)
    setAnswer(null)
    setActiveModal(null)
    setNotice('O desafio virou! Um novo personagem diário está disponível.')

    try {
      const response = await fetch('/api/game/today', { cache: 'no-store' })

      if (response.ok) {
        const nextChallenge = (await response.json()) as TodayGameResponse

        setChallenge(nextChallenge)
      }
    } finally {
      router.refresh()
    }
  }, [clearWinRevealTimer, router])

  const handleGuess = useCallback(
    async (characterId: number) => {
      if (submitting || won) {
        return
      }

      setSubmitting(true)
      setNotice(null)

      try {
        const response = await fetch('/api/game/guess', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            characterId,
            challengeDate: challenge.challengeDate,
          }),
        })

        if (response.status === 409) {
          await handleDayRollover()
          return
        }

        if (!response.ok) {
          setNotice('Não foi possível registrar seu palpite. Tente novamente.')
          return
        }

        const data = (await response.json()) as GuessResponse
        const nextAttempts = guesses.length + 1

        setGuesses(prev => [
          { character: data.character, comparison: data.comparison, animate: true },
          ...prev,
        ])

        if (data.won && data.answer) {
          setWon(true)
          setAnswer(data.answer)
          setStats(prev => {
            const updated = recordWin(prev, challenge.challengeDate, nextAttempts)

            saveStats(updated)
            return updated
          })

          clearWinRevealTimer()

          if (prefersReducedMotion) {
            setActiveModal('win')
            return
          }

          winRevealTimerRef.current = window.setTimeout(() => {
            winRevealTimerRef.current = null
            setActiveModal('win')
          }, WIN_MODAL_REVEAL_DELAY_MS)
        }
      } catch {
        setNotice('Erro de conexão ao enviar o palpite.')
      } finally {
        setSubmitting(false)
      }
    },
    [
      submitting,
      won,
      challenge.challengeDate,
      guesses.length,
      handleDayRollover,
      clearWinRevealTimer,
      prefersReducedMotion,
    ],
  )

  const handleRevealHint = useCallback(
    async (type: HintType) => {
      if (loadingHint || hints[type]) {
        return
      }

      setLoadingHint(type)
      setNotice(null)

      try {
        const response = await fetch('/api/game/hint', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type,
            guessedIds: guesses.map(item => item.character.id),
            challengeDate: challenge.challengeDate,
          }),
        })

        if (response.status === 409) {
          await handleDayRollover()
          return
        }

        if (!response.ok) {
          setNotice('Essa pista ainda não está desbloqueada.')
          return
        }

        const data = (await response.json()) as HintResponse

        setHints(prev => ({ ...prev, [data.type]: data.text }))
      } catch {
        setNotice('Erro de conexão ao buscar a pista.')
      } finally {
        setLoadingHint(null)
      }
    },
    [loadingHint, hints, guesses, challenge.challengeDate, handleDayRollover],
  )

  const storedGuesses = useMemo(() => toStoredGuesses(guesses), [guesses])
  const guessedIds = useMemo(() => guesses.map(item => item.character.id), [guesses])

  return {
    challenge,
    guesses,
    storedGuesses,
    guessedIds,
    hints,
    won,
    answer,
    stats,
    notice,
    submitting,
    loadingHint,
    activeModal,
    openModal,
    closeModal,
    handleGuess,
    handleRevealHint,
    handleDayRollover,
  }
}
