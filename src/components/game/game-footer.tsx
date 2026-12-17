'use client'

import type { YesterdayCharacter } from '@/types/game'

interface GameFooterProps {
  yesterdayCharacter: YesterdayCharacter | null
}

const LEGEND_ITEMS = [
  { label: 'Correto', dotClass: 'bg-tile-correct' },
  { label: 'Parcial', dotClass: 'bg-tile-partial' },
  { label: 'Incorreto', dotClass: 'bg-tile-wrong' },
]

export default function GameFooter({ yesterdayCharacter }: GameFooterProps) {
  return (
    <footer className='mt-auto flex w-full max-w-4xl flex-col items-center gap-3 border-t border-line/80 pt-5 text-center text-xs text-ink-muted'>
      {yesterdayCharacter ? (
        <div className='inline-flex items-center gap-2.5 rounded-full border border-line bg-surface/85 px-3.5 py-1.5 shadow-editorial'>
          <img
            src={yesterdayCharacter.imageUrl}
            alt={yesterdayCharacter.name}
            className='portrait-outline size-7 rounded-full bg-surface-subtle object-cover object-top'
          />
          <p className='text-xs text-ink-muted'>
            Personagem de ontem:{' '}
            <span className='font-bold text-accent'>{yesterdayCharacter.name}</span>
          </p>
        </div>
      ) : (
        <p className='text-xs text-ink-muted'>Primeiro desafio registrado!</p>
      )}

      <div className='flex flex-wrap items-center justify-center gap-4 text-[11px] font-medium'>
        {LEGEND_ITEMS.map(item => (
          <span key={item.label} className='inline-flex items-center gap-1.5'>
            <span className={`size-2.5 rounded-full ${item.dotClass}`} aria-hidden='true' />
            {item.label}
          </span>
        ))}
      </div>
    </footer>
  )
}
