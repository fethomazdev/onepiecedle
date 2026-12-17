'use client'

import { useGameSession } from '@/hooks/use-game-session'
import { Trophy } from 'lucide-react'

import type { TodayGameResponse } from '@/types/game'

import CharacterSearch from './character-search'
import GameFooter from './game-footer'
import GuessTable from './guess-table'
import StatsModal from './stats-modal'
import HeaderBar from './header-bar'
import HelpModal from './help-modal'
import HintPanel from './hint-panel'
import WinModal from './win-modal'

interface GameBoardProps {
  initialChallenge: TodayGameResponse
}

export default function GameBoard({ initialChallenge }: GameBoardProps) {
  const {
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
  } = useGameSession(initialChallenge)

  const showMinimizedWinBanner = won && Boolean(answer) && activeModal !== 'win'
  const todayWonAttempts = won ? guesses.length : null

  return (
    <>
      <WinModal
        open={activeModal === 'win'}
        answer={answer}
        challengeDate={challenge.challengeDate}
        guesses={storedGuesses}
        nextResetAt={challenge.nextResetAt}
        currentStreak={stats.currentStreak}
        onClose={closeModal}
        onExpire={handleDayRollover}
      />

      <StatsModal
        open={activeModal === 'stats'}
        stats={stats}
        todayWonAttempts={todayWonAttempts}
        onClose={closeModal}
      />

      <HelpModal open={activeModal === 'help'} onClose={closeModal} />

      <main className='mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center gap-6 px-4 py-6 sm:px-6 sm:py-8'>
        <HeaderBar
          attemptsCount={guesses.length}
          onOpenStats={() => openModal('stats')}
          onOpenHelp={() => openModal('help')}
        />

        <HintPanel
          attemptsCount={guesses.length}
          hints={hints}
          loadingHint={loadingHint}
          onReveal={handleRevealHint}
        />

        <section className='flex w-full flex-col items-center gap-4'>
          <CharacterSearch
            excludeIds={guessedIds}
            disabled={won || submitting}
            won={won}
            onSelect={handleGuess}
          />

          {showMinimizedWinBanner && answer && (
            <div className='flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border border-tile-correct/35 bg-surface px-4 py-3 shadow-editorial'>
              <div className='min-w-0'>
                <p className='text-xs font-bold uppercase tracking-wide text-tile-correct'>
                  Desafio concluído
                </p>
                <p className='truncate text-sm font-semibold text-ink'>{answer.name}</p>
              </div>

              <button
                type='button'
                onClick={() => openModal('win')}
                className='inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-accent px-3.5 text-xs font-semibold text-white shadow-editorial transition-[transform,background-color,border-color,color] duration-150 hover:bg-accent-hover active:scale-[0.96]'
              >
                <Trophy className='size-3.5' aria-hidden='true' />
                Ver Cartaz de Vitória
              </button>
            </div>
          )}

          {notice && (
            <p
              role='status'
              className='rounded-xl border border-gold/40 bg-gold-soft px-4 py-2 text-center text-xs font-semibold text-ink shadow-editorial'
            >
              {notice}
            </p>
          )}

          {guesses.length > 0 && <GuessTable guesses={guesses} />}
        </section>

        <GameFooter yesterdayCharacter={challenge.yesterdayCharacter} />
      </main>
    </>
  )
}
