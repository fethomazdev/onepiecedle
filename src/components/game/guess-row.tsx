'use client'

import { formatBounty, formatHeight } from '@/lib/format'
import { motion, useReducedMotion } from 'framer-motion'

import type { GuessEntry } from '@/types/game'

import HakiIcons from '@/components/ui/haki-icons'
import GuessCell from './guess-cell'

interface GuessRowProps {
  entry: GuessEntry
}

export default function GuessRow({ entry }: GuessRowProps) {
  const prefersReducedMotion = useReducedMotion()

  const { character, comparison, animate } = entry
  const shouldAnimatePortrait = animate && !prefersReducedMotion

  const portrait = (
    <div
      title={character.name}
      className='portrait-outline size-[82px] shrink-0 overflow-hidden rounded-lg bg-surface-subtle shadow-sticky md:shadow-editorial'
    >
      <img
        src={character.imageUrl}
        alt={character.name}
        className='size-full select-none object-cover object-top'
      />
    </div>
  )

  return (
    <div role='row' className='grid grid-cols-[repeat(8,82px)] items-stretch gap-2'>
      <div
        role='cell'
        className='sticky left-0 z-20 flex items-center justify-center bg-canvas pr-1 md:bg-transparent md:pr-0'
      >
        {shouldAnimatePortrait ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.86 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {portrait}
          </motion.div>
        ) : (
          portrait
        )}
      </div>

      <GuessCell status={comparison.gender.status} columnIndex={0} animate={animate}>
        {character.gender}
      </GuessCell>

      <GuessCell status={comparison.affiliation.status} columnIndex={1} animate={animate}>
        {character.affiliation}
      </GuessCell>

      <GuessCell status={comparison.devilFruit.status} columnIndex={2} animate={animate}>
        {character.devilFruitType ?? 'Não tem'}
      </GuessCell>

      <GuessCell status={comparison.haki.status} columnIndex={3} animate={animate}>
        <HakiIcons haki={character.haki} />
      </GuessCell>

      <GuessCell
        status={comparison.bounty.status}
        direction={comparison.bounty.direction}
        directionKind='numeric'
        columnIndex={4}
        animate={animate}
        className='inline-flex items-center justify-center gap-1 tabular-nums'
      >
        <img src='/beli.png' alt='Beli' className='size-3.5 shrink-0 select-none' />
        <span>{formatBounty(character.bounty)}</span>
      </GuessCell>

      <GuessCell
        status={comparison.height.status}
        direction={comparison.height.direction}
        directionKind='numeric'
        columnIndex={5}
        animate={animate}
        className='tabular-nums'
      >
        {formatHeight(character.height)}
      </GuessCell>

      <GuessCell
        status={comparison.originArc.status}
        direction={comparison.originArc.direction}
        directionKind='arc'
        columnIndex={6}
        animate={animate}
      >
        {character.originArc}
      </GuessCell>
    </div>
  )
}
