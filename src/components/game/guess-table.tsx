'use client'

import { TABLE_HEADERS } from '@/lib/game-constants'

import type { GuessEntry } from '@/types/game'

import GuessRow from './guess-row'

interface GuessTableProps {
  guesses: GuessEntry[]
}

export default function GuessTable({ guesses }: GuessTableProps) {
  return (
    <div className='w-full overflow-x-auto pb-2'>
      <div role='table' aria-label='Histórico de palpites' className='mx-auto w-fit space-y-2'>
        <div role='rowgroup' className='grid grid-cols-[repeat(8,82px)] items-end gap-2'>
          {TABLE_HEADERS.map((header, index) => (
            <div
              key={header}
              role='columnheader'
              className={
                index === 0
                  ? 'sticky left-0 z-20 border-b border-line bg-canvas pb-1.5 pr-1 text-center text-[10px] font-bold uppercase tracking-wide text-ink-muted md:bg-transparent md:pr-0'
                  : 'border-b border-line pb-1.5 text-center text-[10px] font-bold uppercase tracking-wide text-ink-muted'
              }
            >
              {header}
            </div>
          ))}
        </div>

        <div role='rowgroup' className='space-y-2'>
          {guesses.map(entry => (
            <GuessRow key={entry.character.id} entry={entry} />
          ))}
        </div>
      </div>
    </div>
  )
}
