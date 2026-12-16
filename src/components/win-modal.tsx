'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Share2, X } from 'lucide-react'
import { buildShareText } from '@/lib/format'
import { motion } from 'framer-motion'

import type { CharacterAnswer } from '@/types/character'
import type { StoredGuess } from '@/types/game'

import CountdownTimer from './countdown-timer'

interface WinModalProps {
  answer: CharacterAnswer
  challengeDate: string
  guesses: StoredGuess[]
  nextResetAt: string
  delayReveal: boolean
  onClose: () => void
  onExpire: () => void
}

export default function WinModal({
  answer,
  challengeDate,
  guesses,
  nextResetAt,
  delayReveal,
  onClose,
  onExpire,
}: WinModalProps) {
  const [copied, setCopied] = useState(false)

  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [onClose])

  const handleShare = async () => {
    const text = buildShareText(challengeDate, guesses)

    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }

      timerRef.current = window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <motion.div
      role='dialog'
      aria-modal='true'
      aria-label='Resultado do Onepiecedle'
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, delay: delayReveal ? 2.6 : 0 }}
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 text-sm'
    >
      <div
        onClick={event => event.stopPropagation()}
        className='flex w-72 flex-col items-center overflow-hidden rounded-xl shadow-2xl'
      >
        <div className='flex w-full items-center justify-between bg-gray-200 px-3 py-2'>
          <img src='/tada.gif' alt='' className='size-4 select-none' />
          <span className='font-bold'>Parabéns!</span>
          <button
            type='button'
            onClick={onClose}
            aria-label='Fechar resultado'
            className='rounded p-0.5 hover:bg-black/10'
          >
            <X className='size-4' />
          </button>
        </div>

        <div className='flex w-full flex-col items-center gap-5 bg-slate-100 p-4'>
          <div className='flex items-center space-x-4'>
            <img
              src={answer.imageUrl}
              alt={answer.name}
              className='size-20 rounded bg-zinc-200 object-cover object-top'
            />

            <div className='flex flex-col space-y-1'>
              <span className='text-lg font-semibold leading-tight'>{answer.name}</span>
              <span className='text-xs text-black/60'>{answer.affiliation}</span>
            </div>
          </div>

          <span>
            🏆 Você acertou em <span className='font-bold'>{guesses.length}</span>{' '}
            {guesses.length === 1 ? 'tentativa' : 'tentativas'}.
          </span>

          <div
            className='h-0.5 w-48 bg-gray-300/60'
            style={{ clipPath: 'polygon(0 0, 100% 0, 95% 100%, 5% 100%)' }}
          />

          <div className='flex flex-col items-center'>
            <span className='text-xs'>Próximo personagem em</span>
            <CountdownTimer
              nextResetAt={nextResetAt}
              onExpire={onExpire}
              className='text-xl font-bold'
            />
          </div>

          <button
            type='button'
            onClick={handleShare}
            className='flex items-center gap-2 rounded bg-[#5663EC] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#4652d6]'
          >
            {copied ? <Check className='size-3.5' /> : <Share2 className='size-3.5' />}
            {copied ? 'Copiado!' : 'Compartilhar'}
          </button>
        </div>
      </div>
    </motion.div>
  )
}
