'use client'

import { getAttemptBucket, summarizeStats } from '@/lib/stats'
import { ATTEMPT_BUCKETS } from '@/types/stats'
import { Compass, X } from 'lucide-react'
import { cn } from '@/lib/cn'

import type { GameStats } from '@/types/stats'

import Modal from '@/components/ui/modal'

interface StatsModalProps {
  open: boolean
  stats: GameStats
  todayWonAttempts: number | null
  onClose: () => void
}

export default function StatsModal({
  open,
  stats,
  todayWonAttempts,
  onClose,
}: StatsModalProps) {
  const todayBucket = todayWonAttempts !== null ? getAttemptBucket(todayWonAttempts) : null
  const summary = summarizeStats(stats)

  const kpis = [
    { label: 'Vitórias', value: String(summary.gamesWon) },
    { label: 'Média', value: summary.gamesWon > 0 ? String(summary.averageAttempts) : '—' },
    { label: 'Sequência', value: String(summary.currentStreak) },
    { label: 'Recorde', value: String(summary.maxStreak) },
  ]

  return (
    <Modal open={open} onClose={onClose} label='Diário de Bordo'>
      <div className='flex items-center justify-between border-b border-line px-5 py-3.5'>
        <div>
          <h2 className='font-display text-lg font-bold tracking-wide text-ink'>
            Diário de Bordo
          </h2>
          <p className='text-xs text-ink-muted'>Seu histórico neste navegador</p>
        </div>

        <button
          type='button'
          onClick={onClose}
          aria-label='Fechar estatísticas'
          className='flex size-10 cursor-pointer items-center justify-center rounded-xl text-ink-muted transition-[transform,background-color,border-color,color] duration-150 hover:bg-surface-subtle hover:text-ink active:scale-[0.96]'
        >
          <X className='size-4' aria-hidden='true' />
        </button>
      </div>

      <div className='space-y-5 p-5'>
        <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-4'>
          {kpis.map(kpi => (
            <div
              key={kpi.label}
              className='flex flex-col items-center rounded-xl border border-line bg-canvas/60 px-3 py-3 text-center'
            >
              <span className='text-2xl font-bold tabular-nums text-ink'>{kpi.value}</span>
              <span className='mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted'>
                {kpi.label}
              </span>
            </div>
          ))}
        </div>

        {summary.gamesWon === 0 ? (
          <div className='flex flex-col items-center rounded-2xl border border-dashed border-line-strong/60 bg-canvas/50 px-5 py-6 text-center'>
            <Compass className='size-7 text-gold' aria-hidden='true' />
            <p className='mt-2.5 text-sm font-semibold text-ink'>
              Nenhuma vitória registrada ainda
            </p>
            <p className='mt-1 text-xs text-ink-muted'>
              Complete o desafio de hoje para iniciar sua sequência e ver sua distribuição de
              tentativas.
            </p>
          </div>
        ) : (
          <div className='space-y-2.5'>
            <h3 className='text-xs font-bold uppercase tracking-wider text-ink-muted'>
              Distribuição de tentativas
            </h3>

            <div className='space-y-2'>
              {ATTEMPT_BUCKETS.map(bucket => {
                const count = stats.distribution[bucket]
                const isToday = todayBucket === bucket
                const widthPercent =
                  summary.maxBucketCount > 0
                    ? Math.max(count > 0 ? 12 : 0, Math.round((count / summary.maxBucketCount) * 100))
                    : 0

                return (
                  <div key={bucket} className='flex items-center gap-3 text-xs'>
                    <span className='w-6 shrink-0 text-right font-bold tabular-nums text-ink-muted'>
                      {bucket}
                    </span>

                    <div className='h-6 flex-1 overflow-hidden rounded-lg bg-surface-subtle'>
                      {count > 0 ? (
                        <div
                          style={{ width: `${widthPercent}%` }}
                          className={cn(
                            'flex h-full items-center justify-end rounded-lg px-2 text-[11px] font-bold tabular-nums text-white transition-[width] duration-300',
                            isToday ? 'bg-tile-correct' : 'bg-line-strong',
                          )}
                        >
                          {count}
                        </div>
                      ) : (
                        <div className='flex h-full items-center px-2 text-[11px] font-semibold tabular-nums text-ink-muted/70'>
                          0
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
