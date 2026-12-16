'use client'

import type { LucideIcon } from 'lucide-react'

interface TipButtonProps {
  text: string
  icon: LucideIcon
  remainingAttempts: number
  revealed: boolean
  loading: boolean
  onReveal: () => void
}

export default function TipButton({
  text,
  icon: Icon,
  remainingAttempts,
  revealed,
  loading,
  onReveal,
}: TipButtonProps) {
  const isDisabled = revealed || loading || remainingAttempts > 0

  return (
    <button
      type='button'
      onClick={onReveal}
      disabled={isDisabled}
      className='flex w-28 flex-col items-center space-y-1.5 rounded-xl border-2 border-black p-2 text-center text-xs text-black transition-opacity disabled:cursor-not-allowed disabled:border-black/20 disabled:text-black/25'
    >
      <Icon className='size-4' />
      <span className='font-medium leading-tight'>{text}</span>
      <span className='text-[10px]'>
        {revealed
          ? 'Revelada'
          : remainingAttempts > 0
            ? `Faltam ${remainingAttempts}`
            : loading
              ? 'Buscando...'
              : 'Disponível'}
      </span>
    </button>
  )
}
