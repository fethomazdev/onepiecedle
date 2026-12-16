'use client'

import { formatBounty, formatHakiEmojis, formatHeight } from '@/lib/format'

import type { GuessEntry } from '@/types/game'

import GuessCell from './guess-cell'

interface GuessRowProps {
  entry: GuessEntry
}

export default function GuessRow({ entry }: GuessRowProps) {
  const { character, comparison, animate } = entry

  return (
    <tr className='text-center'>
      <td>
        <img
          src={character.imageUrl}
          alt={`Imagem de ${character.name}`}
          title={character.name}
          className='mx-auto size-16 select-none rounded-md bg-zinc-100 object-cover object-top'
        />
      </td>

      <GuessCell status={comparison.gender.status} columnIndex={0} animate={animate}>
        {character.gender}
      </GuessCell>

      <GuessCell status={comparison.affiliation.status} columnIndex={1} animate={animate}>
        {character.affiliation}
      </GuessCell>

      <GuessCell status={comparison.devilFruit.status} columnIndex={2} animate={animate}>
        {character.devilFruitType ?? 'Não tem'}
      </GuessCell>

      <GuessCell
        status={comparison.haki.status}
        columnIndex={3}
        animate={animate}
        className={character.haki.length > 0 ? 'text-base' : 'text-[11px]'}
      >
        {formatHakiEmojis(character.haki)}
      </GuessCell>

      <GuessCell
        status={comparison.bounty.status}
        direction={comparison.bounty.direction}
        columnIndex={4}
        animate={animate}
        className='flex items-center justify-center gap-0.5'
      >
        <img src='/beli.png' alt='Beli' className='size-3 select-none' />
        <span>{formatBounty(character.bounty)}</span>
      </GuessCell>

      <GuessCell
        status={comparison.height.status}
        direction={comparison.height.direction}
        columnIndex={5}
        animate={animate}
      >
        {formatHeight(character.height)}
      </GuessCell>

      <GuessCell
        status={comparison.originArc.status}
        direction={comparison.originArc.direction}
        columnIndex={6}
        animate={animate}
      >
        {character.originArc}
      </GuessCell>
    </tr>
  )
}
