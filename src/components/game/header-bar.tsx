'use client'

import { BarChart3, HelpCircle } from 'lucide-react'

interface HeaderBarProps {
  attemptsCount: number
  onOpenStats: () => void
  onOpenHelp: () => void
}

export default function HeaderBar({
  attemptsCount,
  onOpenStats,
  onOpenHelp,
}: HeaderBarProps) {
  const attemptsLabel = attemptsCount === 1 ? 'tentativa' : 'tentativas'

  return (
    <header className='flex w-full max-w-4xl flex-col items-center'>
      <div className='flex w-full items-center justify-between gap-3'>
        <div>
          {attemptsCount > 0 && (
            <span className='inline-flex items-center rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-semibold tabular-nums text-ink'>
              {attemptsCount} {attemptsLabel}
            </span>
          )}
        </div>

        <div className='flex items-center gap-2'>
          <button
            type='button'
            title='Diário de Bordo'
            aria-label='Abrir Diário de Bordo'
            onClick={onOpenStats}
            className='flex size-10 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface text-ink shadow-editorial transition-[transform,background-color,border-color,color] duration-150 hover:border-line-strong hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-strong active:scale-[0.96]'
          >
            <BarChart3 className='size-5' aria-hidden='true' />
          </button>

          <button
            type='button'
            title='Como Jogar'
            aria-label='Abrir Como Jogar'
            onClick={onOpenHelp}
            className='flex size-10 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface text-ink shadow-editorial transition-[transform,background-color,border-color,color] duration-150 hover:border-line-strong hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-strong active:scale-[0.96]'
          >
            <HelpCircle className='size-5' aria-hidden='true' />
          </button>
        </div>
      </div>

      <div className='mt-4 flex flex-col items-center text-center'>
        <img
          src='/one-piece-logo.png'
          alt='One Piece'
          width={220}
          height={78}
          className='h-auto w-44 select-none drop-shadow-[0_4px_10px_rgba(41,32,24,0.16)] sm:w-52'
        />

        <p className='mt-2 font-display text-sm font-semibold uppercase tracking-[0.2em] text-ink-muted'>
          Adivinhe o personagem diário
        </p>
      </div>
    </header>
  )
}
