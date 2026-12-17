'use client'

import { Apple, BookOpen, Compass, Loader2 } from 'lucide-react'
import { HINT_CARDS } from '@/lib/game-constants'
import { cn } from '@/lib/cn'

import type { LucideIcon } from 'lucide-react'
import type { HintType } from '@/types/game'

interface HintPanelProps {
  attemptsCount: number
  hints: Partial<Record<HintType, string>>
  loadingHint: HintType | null
  onReveal: (type: HintType) => void
}

const HINT_ICONS: Record<HintType, LucideIcon> = {
  first_appearance: BookOpen,
  devil_fruit: Apple,
}

function resolveHintStatus(
  revealed: boolean,
  loading: boolean,
  remaining: number,
): string {
  if (revealed) {
    return 'Revelada'
  }

  if (loading) {
    return 'Buscando...'
  }

  if (remaining > 0) {
    return `Faltam ${remaining}`
  }

  return 'Disponível'
}

export default function HintPanel({
  attemptsCount,
  hints,
  loadingHint,
  onReveal,
}: HintPanelProps) {
  const revealedHints = HINT_CARDS.filter(card => Boolean(hints[card.type]))

  return (
    <section aria-label='Pistas do desafio' className='w-full max-w-xl space-y-3'>
      <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
        {HINT_CARDS.map(card => {
          const remaining = Math.max(0, card.requiredAttempts - attemptsCount)
          const progressPercent = Math.min(100, Math.round((attemptsCount / card.requiredAttempts) * 100))
          const revealed = Boolean(hints[card.type])
          const loading = loadingHint === card.type
          const available = !revealed && !loading && remaining === 0
          const Icon = HINT_ICONS[card.type]
          const status = resolveHintStatus(revealed, loading, remaining)

          return (
            <button
              key={card.type}
              type='button'
              disabled={!available}
              onClick={() => onReveal(card.type)}
              className={cn(
                'group flex w-full flex-col gap-2.5 rounded-2xl border p-3.5 text-left transition-[transform,background-color,border-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-strong',
                available
                  ? 'cursor-pointer border-gold bg-gold-soft shadow-editorial hover:border-line-strong active:scale-[0.96]'
                  : 'cursor-default border-line bg-surface/90 shadow-editorial',
                revealed && 'border-tile-correct/35 bg-surface',
              )}
            >
              <div className='flex items-center justify-between gap-2'>
                <span className='flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ink'>
                  <span
                    className={cn(
                      'flex size-7 items-center justify-center rounded-lg border',
                      available
                        ? 'border-gold/30 bg-surface text-gold'
                        : 'border-line bg-surface-subtle text-ink-muted',
                    )}
                  >
                    {loading ? (
                      <Loader2 className='size-4 animate-spin' aria-hidden='true' />
                    ) : (
                      <Icon className='size-4' aria-hidden='true' />
                    )}
                  </span>
                  {card.title}
                </span>

                <span
                  className={cn(
                    'text-[11px] font-semibold tabular-nums',
                    available ? 'text-gold' : revealed ? 'text-tile-correct' : 'text-ink-muted',
                  )}
                >
                  {status}
                </span>
              </div>

              <div className='h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle'>
                <div
                  style={{ width: `${progressPercent}%` }}
                  className={cn(
                    'h-full rounded-full transition-[width] duration-300',
                    revealed ? 'bg-tile-correct' : available ? 'bg-gold' : 'bg-line-strong',
                  )}
                />
              </div>
            </button>
          )
        })}
      </div>

      {revealedHints.length > 0 && (
        <div className='rounded-2xl border border-line-strong/60 bg-surface p-3.5 shadow-editorial'>
          <ul className='space-y-2'>
            {revealedHints.map(card => (
              <li key={card.type} className='flex items-start gap-2.5 text-xs text-ink'>
                <Compass className='mt-0.5 size-4 shrink-0 text-accent' aria-hidden='true' />
                <span>
                  <strong className='font-semibold text-ink-muted'>{card.title}:</strong>{' '}
                  {hints[card.type]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
