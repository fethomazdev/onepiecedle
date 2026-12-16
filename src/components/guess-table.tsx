'use client'

import type { GuessEntry } from '@/types/game'

import GuessRow from './guess-row'

interface GuessTableProps {
  guesses: GuessEntry[]
}

const HEADERS = [
  'personagem',
  'gênero',
  'afiliação',
  'akuma no mi',
  'haki',
  'recompensa',
  'tamanho',
  'aparição',
]

export default function GuessTable({ guesses }: GuessTableProps) {
  return (
    <div className='w-full max-w-full overflow-x-auto pb-2'>
      <table className='mx-auto border-separate border-spacing-2'>
        <thead>
          <tr className='text-[10px] font-semibold uppercase tracking-wide text-zinc-700'>
            {HEADERS.map(header => (
              <th key={header} className='w-16 break-words text-center'>
                {header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {guesses.map(entry => (
            <GuessRow key={entry.character.id} entry={entry} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
