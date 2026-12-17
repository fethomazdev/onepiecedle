import {
  getOrCreateTodayChallenge,
  getYesterdayCharacter,
  NoActiveCharactersError,
} from '@/services/daily-challenge-service'

import GameBoard from '@/components/game/game-board'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  try {
    const [today, yesterdayCharacter] = await Promise.all([
      getOrCreateTodayChallenge(),
      getYesterdayCharacter(),
    ])

    return (
      <GameBoard
        initialChallenge={{
          challengeDate: today.challengeDate,
          nextResetAt: today.nextResetAt,
          yesterdayCharacter,
        }}
      />
    )
  } catch (error) {
    const isCatalogEmpty = error instanceof NoActiveCharactersError

    return (
      <main className='flex min-h-screen flex-col items-center justify-center px-6 text-center'>
        <div className='flex w-full max-w-md flex-col items-center rounded-2xl border border-line bg-surface p-8 shadow-poster'>
          <img
            src='/one-piece-logo.png'
            alt='One Piece'
            width={180}
            height={64}
            className='h-auto w-40 select-none'
          />

          <h1 className='mt-4 font-display text-xl font-bold text-ink'>Onepiecedle</h1>

          <p className='mt-2 text-sm text-ink-muted'>
            {isCatalogEmpty
              ? 'O catálogo de personagens ainda não foi importado para o banco de dados.'
              : 'Não foi possível carregar o desafio de hoje. Tente novamente em instantes.'}
          </p>
        </div>
      </main>
    )
  }
}
