'use client'

import { clearProgress, loadProgress, saveProgress } from '@/lib/storage'
import { Apple, BookOpen, HelpCircle, Trophy } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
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

import CharacterSearch from './character-search'
import GuessTable from './guess-table'
import HelpModal from './help-modal'
import TipButton from './tip-button'
import WinModal from './win-modal'

interface GameBoardProps {
  initialChallenge: TodayGameResponse
}

const HINT_REQUIREMENTS: Record<HintType, number> = {
  first_appearance: 5,
  devil_fruit: 8,
}

function toStoredGuesses(entries: GuessEntry[]): StoredGuess[] {
  return entries.map(({ character, comparison }) => ({ character, comparison }))
}

export default function GameBoard({ initialChallenge }: GameBoardProps) {
  const router = useRouter()

  const [challenge, setChallenge] = useState<TodayGameResponse>(initialChallenge)
  const [hints, setHints] = useState<Partial<Record<HintType, string>>>({})
  const [loadingHint, setLoadingHint] = useState<HintType | null>(null)
  const [answer, setAnswer] = useState<CharacterAnswer | null>(null)
  const [guesses, setGuesses] = useState<GuessEntry[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [winModalDelay, setWinModalDelay] = useState(false)
  const [showWinModal, setShowWinModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [won, setWon] = useState(false)

  useEffect(() => {
    const stored = loadProgress(challenge.challengeDate)

    if (stored) {
      setGuesses(stored.guesses.map(item => ({ ...item, animate: false })))
      setHints(stored.hints)
      setWon(stored.won)
      setAnswer(stored.answer)
      setWinModalDelay(false)
      setShowWinModal(stored.won && Boolean(stored.answer))
    }

    setHydrated(true)
  }, [challenge.challengeDate])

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

  const handleDayRollover = useCallback(async () => {
    clearProgress()
    setGuesses([])
    setHints({})
    setWon(false)
    setAnswer(null)
    setShowWinModal(false)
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
  }, [router])

  const handleGuess = async (characterId: number) => {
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

      setGuesses(prev => [
        { character: data.character, comparison: data.comparison, animate: true },
        ...prev,
      ])

      if (data.won && data.answer) {
        setWon(true)
        setAnswer(data.answer)
        setWinModalDelay(true)
        setShowWinModal(true)
      }
    } catch {
      setNotice('Erro de conexão ao enviar o palpite.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRevealHint = async (type: HintType) => {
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
  }

  const hintEntries = Object.entries(hints) as [HintType, string][]
  const guessedIds = guesses.map(item => item.character.id)

  return (
    <>
      {showWinModal && answer && (
        <WinModal
          answer={answer}
          challengeDate={challenge.challengeDate}
          guesses={toStoredGuesses(guesses)}
          nextResetAt={challenge.nextResetAt}
          delayReveal={winModalDelay}
          onClose={() => setShowWinModal(false)}
          onExpire={handleDayRollover}
        />
      )}

      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}

      <main className='relative flex min-h-screen flex-col items-center justify-between px-4 py-8'>
        <button
          type='button'
          aria-label='Abrir ajuda'
          onClick={() => setShowHelp(true)}
          className='fixed right-4 top-4 rounded-full p-2 text-zinc-800 transition-colors hover:bg-zinc-100'
        >
          <HelpCircle className='size-6' />
        </button>

        <header className='flex w-full max-w-md flex-col items-center space-y-6'>
          <div className='flex flex-col items-center'>
            <h1 className='text-base font-medium'>Adivinhe o personagem de</h1>
            <img
              src='https://upload.wikimedia.org/wikipedia/pt/7/75/One_Piece_Logo.png'
              alt='One Piece'
              className='mt-1 w-36 select-none'
            />
          </div>

          <div className='flex space-x-4'>
            <TipButton
              text='PISTA DE PRIMEIRA APARIÇÃO'
              icon={BookOpen}
              remainingAttempts={Math.max(0, HINT_REQUIREMENTS.first_appearance - guesses.length)}
              revealed={Boolean(hints.first_appearance)}
              loading={loadingHint === 'first_appearance'}
              onReveal={() => handleRevealHint('first_appearance')}
            />

            <TipButton
              text='PISTA DE AKUMA NO MI'
              icon={Apple}
              remainingAttempts={Math.max(0, HINT_REQUIREMENTS.devil_fruit - guesses.length)}
              revealed={Boolean(hints.devil_fruit)}
              loading={loadingHint === 'devil_fruit'}
              onReveal={() => handleRevealHint('devil_fruit')}
            />
          </div>
        </header>

        <section className='my-6 flex w-full flex-col items-center space-y-5'>
          <CharacterSearch
            excludeIds={guessedIds}
            disabled={won || submitting}
            onSelect={handleGuess}
          />

          {won && answer && !showWinModal && (
            <button
              type='button'
              onClick={() => {
                setWinModalDelay(false)
                setShowWinModal(true)
              }}
              className='flex items-center gap-2 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700'
            >
              <Trophy className='size-3.5' />
              Ver resultado
            </button>
          )}

          {notice && (
            <p
              role='status'
              className='rounded-md bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-900'
            >
              {notice}
            </p>
          )}

          {hintEntries.length > 0 && (
            <div className='flex max-w-md flex-col space-y-1.5 text-center text-xs font-medium text-zinc-800'>
              {hintEntries.map(([type, text]) => (
                <span key={type}>📌 {text}</span>
              ))}
            </div>
          )}

          {guesses.length > 0 && <GuessTable guesses={guesses} />}
        </section>

        <footer className='text-center text-sm text-zinc-700'>
          {challenge.yesterdayCharacter ? (
            <p>
              O personagem de ontem foi{' '}
              <span className='font-bold'>{challenge.yesterdayCharacter.name}</span>
            </p>
          ) : (
            <p className='text-xs text-zinc-500'>Primeiro desafio registrado!</p>
          )}
        </footer>
      </main>
    </>
  )
}
