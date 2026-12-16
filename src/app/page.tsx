import {
  getOrCreateTodayChallenge,
  getYesterdayCharacter,
  NoActiveCharactersError,
} from '@/services/daily-challenge-service'

import GameBoard from '@/components/game-board'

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
        <h1 className='text-xl font-bold'>Onepiecedle</h1>
        <p className='mt-2 max-w-md text-sm text-zinc-600'>
          {isCatalogEmpty
            ? 'O catálogo de personagens ainda não foi importado para o banco de dados.'
            : 'Não foi possível carregar o desafio de hoje. Tente novamente em instantes.'}
        </p>
      </main>
    )
  }
}
