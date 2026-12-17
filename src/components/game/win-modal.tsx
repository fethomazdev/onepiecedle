'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, Share2, Trophy, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { buildShareText } from '@/lib/format'

import type { CharacterAnswer } from '@/types/character'
import type { StoredGuess } from '@/types/game'

import CountdownTimer from './countdown-timer'
import Modal from '@/components/ui/modal'

interface WinModalProps {
  open: boolean
  answer: CharacterAnswer | null
  challengeDate: string
  guesses: StoredGuess[]
  nextResetAt: string
  currentStreak: number
  onClose: () => void
  onExpire: () => void
}

function PosterFlourish({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 18 76'
      className={`h-16 w-4 shrink-0 text-poster-ink/85 ${side === 'right' ? '-scale-x-100' : ''}`}
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
    >
      <path d='M13 8C13 4 7 4 7 9C7 14 10 18 10 26C10 34 6 38 6 42C6 46 11 50 11 58C11 66 5 70 5 64' />
      <circle cx='13' cy='8' r='1.5' fill='currentColor' />
      <circle cx='5' cy='64' r='1.5' fill='currentColor' />
    </svg>
  )
}

function formatPosterBounty(bounty: number): string {
  return `${bounty.toLocaleString('en-US')}-`
}

export default function WinModal({
  open,
  answer,
  challengeDate,
  guesses,
  nextResetAt,
  currentStreak,
  onClose,
  onExpire,
}: WinModalProps) {
  const prefersReducedMotion = useReducedMotion()

  const [shareError, setShareError] = useState(false)
  const [copied, setCopied] = useState(false)

  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  const handleShare = async () => {
    const text = buildShareText(challengeDate, guesses)

    setShareError(false)

    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }

      timerRef.current = window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
      setShareError(true)
    }
  }

  const winningGuess = answer
    ? guesses.find(item => item.character.id === answer.id)
    : undefined
  const attempts = guesses.length
  const attemptsLabel = attempts === 1 ? 'tentativa' : 'tentativas'
  const posterBounty = winningGuess?.character.bounty ?? 0

  return (
    <Modal open={open && Boolean(answer)} onClose={onClose} label='Cartaz de Vitória' className='max-w-sm'>
      {answer && (
        <div className='relative bg-gradient-to-b from-poster-paper to-poster-paper-edge p-3'>
          <button
            type='button'
            onClick={onClose}
            aria-label='Fechar resultado'
            className='absolute right-2.5 top-2.5 z-10 flex size-10 cursor-pointer items-center justify-center rounded-xl text-poster-ink/70 transition-[transform,background-color,border-color,color] duration-150 hover:bg-black/8 hover:text-poster-ink active:scale-[0.96]'
          >
            <X className='size-4' aria-hidden='true' />
          </button>

          <div className='border border-poster-ink/25 bg-gradient-to-b from-poster-paper via-poster-paper to-poster-paper-edge/90 px-4 pb-4 pt-3 text-center shadow-[inset_0_0_24px_rgba(62,40,18,0.12)]'>
            <p className='font-display text-[42px] font-extrabold leading-none tracking-[0.14em] text-poster-ink select-none'>
              WANTED
            </p>

            <div className='mt-2.5 border-2 border-poster-ink/85 bg-surface-subtle p-0.5 shadow-inner'>
              <div className='relative h-44 w-full overflow-hidden bg-poster-paper-edge'>
                <img
                  src={answer.imageUrl}
                  alt={answer.name}
                  className='size-full select-none object-cover object-top'
                />
                <div
                  aria-hidden='true'
                  className='pointer-events-none absolute inset-0 shadow-[inset_0_0_18px_rgba(35,24,14,0.28)]'
                />
              </div>
            </div>

            <div className='mt-2.5 flex items-center justify-between gap-1'>
              <PosterFlourish side='left' />

              <div className='min-w-0 flex-1'>
                <p className='font-display text-xs font-bold uppercase tracking-[0.26em] text-poster-ink'>
                  DEAD OR ALIVE
                </p>

                <h2 className='mt-0.5 truncate font-display text-2xl font-extrabold uppercase tracking-[0.04em] text-poster-ink'>
                  {answer.name}
                </h2>

                {posterBounty > 0 ? (
                  <p className='mt-0.5 inline-flex items-center justify-center gap-1.5 font-display text-base font-bold tracking-[0.12em] tabular-nums text-poster-ink'>
                    <img
                      src='/beli.png'
                      alt='Beli'
                      className='size-4 select-none brightness-0 opacity-85'
                    />
                    <span>{formatPosterBounty(posterBounty)}</span>
                  </p>
                ) : (
                  <p className='mt-0.5 text-xs font-semibold uppercase tracking-wider text-poster-ink/75'>
                    {answer.affiliation}
                  </p>
                )}
              </div>

              <PosterFlourish side='right' />
            </div>

            <div className='mt-3 border-t border-poster-ink/20 pt-3'>
              <div className='inline-flex items-center gap-1.5 rounded-full bg-tile-correct/15 px-3.5 py-1.5 text-xs font-semibold tabular-nums text-tile-correct-ink'>
                <Trophy className='size-3.5 shrink-0' aria-hidden='true' />
                <span>
                  Acertou em {attempts} {attemptsLabel} · Sequência: {currentStreak}
                </span>
              </div>

              <div className='mt-3 flex flex-col items-center'>
                <span className='text-[11px] font-semibold uppercase tracking-wider text-poster-ink/70'>
                  Próximo personagem em
                </span>
                <CountdownTimer
                  nextResetAt={nextResetAt}
                  onExpire={onExpire}
                  className='mt-0.5 text-2xl font-bold tracking-tight text-poster-ink'
                />
              </div>

              <button
                type='button'
                onClick={handleShare}
                className='mt-3.5 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white shadow-editorial transition-[transform,background-color,border-color,color] duration-150 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.96]'
              >
                <span className='relative flex size-4 items-center justify-center'>
                  <AnimatePresence mode='wait' initial={false}>
                    {copied ? (
                      <motion.span
                        key='check'
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0, scale: 0.25, filter: 'blur(4px)' }
                        }
                        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.25, filter: 'blur(4px)' }
                        }
                        transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
                        className='inline-flex'
                      >
                        <Check className='size-4' aria-hidden='true' />
                      </motion.span>
                    ) : (
                      <motion.span
                        key='share'
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0, scale: 0.25, filter: 'blur(4px)' }
                        }
                        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.25, filter: 'blur(4px)' }
                        }
                        transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
                        className='inline-flex'
                      >
                        <Share2 className='size-4' aria-hidden='true' />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>

                <span>{copied ? 'Resultado copiado!' : 'Compartilhar resultado'}</span>
              </button>

              {shareError && (
                <p role='status' className='mt-2 text-xs font-medium text-accent'>
                  Não foi possível acessar a área de transferência neste navegador.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
