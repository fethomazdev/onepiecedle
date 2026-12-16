'use client'

import { ArrowDown, ArrowUp } from 'lucide-react'
import { twMerge } from 'tailwind-merge'
import { motion } from 'framer-motion'

import type { ComparisonStatus, NumericDirection } from '@/types/game'
import type { ReactNode } from 'react'

interface GuessCellProps {
  status: ComparisonStatus
  direction?: NumericDirection
  columnIndex: number
  animate: boolean
  className?: string
  children: ReactNode
}

const STATUS_COLORS: Record<ComparisonStatus, { bg: string; border: string }> = {
  wrong: { bg: '#f87171', border: '#fca5a5' },
  correct: { bg: '#10b981', border: '#34d399' },
  partial: { bg: '#fbd86a', border: '#f9e8a7' },
}

export default function GuessCell({
  status,
  direction,
  columnIndex,
  animate,
  className,
  children,
}: GuessCellProps) {
  const showArrow = direction === 'higher' || direction === 'lower'
  const delay = animate ? 0.25 + columnIndex * 0.3 : 0
  const colors = STATUS_COLORS[status]

  const cellContent = (
    <>
      {showArrow && (
        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 flex items-center justify-center opacity-20'
        >
          {direction === 'higher' ? (
            <ArrowUp className='size-11 text-black' />
          ) : (
            <ArrowDown className='size-11 text-black' />
          )}
        </div>
      )}

      <span className={twMerge('relative z-10 break-words px-1 text-[11px] leading-tight', className)}>
        {children}
      </span>
    </>
  )

  if (!animate) {
    return (
      <td>
        <div
          style={{ backgroundColor: colors.bg, borderColor: colors.border }}
          className='relative flex size-16 items-center justify-center rounded-md border-2 text-center text-white'
        >
          {cellContent}
        </div>
      </td>
    )
  }

  return (
    <td>
      <motion.div
        initial={{ rotateX: 0, backgroundColor: '#c3c3c3cc', borderColor: '#d3d3d3' }}
        animate={{
          rotateX: 180,
          backgroundColor: colors.bg,
          borderColor: colors.border,
        }}
        transition={{ duration: 0.6, delay }}
        className='relative flex size-16 items-center justify-center rounded-md border-2 text-center text-white'
      >
        <motion.div
          initial={{ rotateX: 0 }}
          animate={{ rotateX: 180 }}
          transition={{ duration: 0.6, delay }}
          className='relative flex size-full items-center justify-center'
        >
          {cellContent}
        </motion.div>
      </motion.div>
    </td>
  )
}
