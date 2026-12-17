'use client'

import { FLIP_BASE_DELAY_S, FLIP_DURATION_S, FLIP_STEP_DELAY_S } from '@/lib/game-constants'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/cn'

import type { ComparisonStatus, NumericDirection } from '@/types/game'
import type { ReactNode } from 'react'

interface GuessCellProps {
  status: ComparisonStatus
  direction?: NumericDirection
  directionKind?: 'numeric' | 'arc'
  columnIndex: number
  animate: boolean
  className?: string
  children: ReactNode
}

const STATUS_SURFACE: Record<ComparisonStatus, string> = {
  correct: 'bg-tile-correct border-black/15',
  partial: 'bg-tile-partial border-black/15',
  wrong: 'bg-tile-wrong border-black/15',
}

function getDirectionLabel(
  direction: NumericDirection | undefined,
  kind: 'numeric' | 'arc',
): string | null {
  if (direction === 'higher') {
    return kind === 'arc' ? 'Arco posterior' : 'Valor maior'
  }

  if (direction === 'lower') {
    return kind === 'arc' ? 'Arco anterior' : 'Valor menor'
  }

  return null
}

function DirectionArrow({ direction }: { direction: 'higher' | 'lower' }) {
  const path =
    direction === 'higher'
      ? 'M12 2.5L21 11.5H15.5V21.5H8.5V11.5H3L12 2.5Z'
      : 'M12 21.5L3 12.5H8.5V2.5H15.5V12.5H21L12 21.5Z'

  return (
    <div
      aria-hidden='true'
      className='pointer-events-none absolute inset-0 flex items-center justify-center'
    >
      <svg viewBox='0 0 24 24' className='size-[62px] text-black/28' fill='currentColor'>
        <path d={path} />
      </svg>
    </div>
  )
}

export default function GuessCell({
  status,
  direction,
  directionKind = 'numeric',
  columnIndex,
  animate,
  className,
  children,
}: GuessCellProps) {
  const prefersReducedMotion = useReducedMotion()

  const directionLabel = getDirectionLabel(direction, directionKind)
  const delay = FLIP_BASE_DELAY_S + columnIndex * FLIP_STEP_DELAY_S
  const shouldAnimate = animate && !prefersReducedMotion
  const surfaceClass = STATUS_SURFACE[status]

  const content = (
    <>
      {(direction === 'higher' || direction === 'lower') && (
        <DirectionArrow direction={direction} />
      )}

      <span
        className={cn(
          'relative z-10 px-1.5 text-center text-[11px] font-bold leading-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.42)]',
          className,
        )}
      >
        {children}
      </span>

      {directionLabel && <span className='sr-only'>{directionLabel}</span>}
    </>
  )

  if (!shouldAnimate) {
    return (
      <div
        role='cell'
        className={cn(
          'relative flex size-[82px] items-center justify-center overflow-hidden rounded-lg border text-white shadow-tile',
          surfaceClass,
        )}
      >
        {content}
      </div>
    )
  }

  return (
    <div role='cell' style={{ perspective: 700 }} className='size-[82px]'>
      <motion.div
        initial={{ opacity: 0, rotateY: -78, scale: 0.88 }}
        animate={{ opacity: 1, rotateY: 0, scale: 1 }}
        transition={{
          duration: FLIP_DURATION_S,
          delay,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={cn(
          'relative flex size-full items-center justify-center overflow-hidden rounded-lg border text-white shadow-tile',
          surfaceClass,
        )}
      >
        {content}
      </motion.div>
    </div>
  )
}
