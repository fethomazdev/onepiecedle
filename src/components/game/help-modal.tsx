'use client'

import { HAKI_LEGEND } from '@/components/ui/haki-icons'
import { ArrowDown, ArrowUp, X } from 'lucide-react'

import Modal from '@/components/ui/modal'

interface HelpModalProps {
  open: boolean
  onClose: () => void
}

const COLOR_INDICATORS = [
  {
    label: 'Correto',
    detail: 'O atributo coincide exatamente com o personagem do dia.',
    swatchClass: 'bg-tile-correct',
    arrow: null,
  },
  {
    label: 'Parcial',
    detail: 'Pelo menos um tipo de Haki coincide, mas não todos.',
    swatchClass: 'bg-tile-partial',
    arrow: null,
  },
  {
    label: 'Incorreto',
    detail: 'O atributo não corresponde ao personagem do dia.',
    swatchClass: 'bg-tile-wrong',
    arrow: null,
  },
  {
    label: 'Mais alto / arco posterior',
    detail: 'A recompensa, altura ou arco de origem do alvo é maior ou posterior.',
    swatchClass: 'bg-tile-wrong',
    arrow: 'higher' as const,
  },
  {
    label: 'Mais baixo / arco anterior',
    detail: 'A recompensa, altura ou arco de origem do alvo é menor ou anterior.',
    swatchClass: 'bg-tile-wrong',
    arrow: 'lower' as const,
  },
]

export default function HelpModal({ open, onClose }: HelpModalProps) {
  return (
    <Modal open={open} onClose={onClose} label='Como Jogar'>
      <div className='flex items-center justify-between border-b border-line px-5 py-3.5'>
        <h2 className='font-display text-lg font-bold tracking-wide text-ink'>Como Jogar</h2>

        <button
          type='button'
          onClick={onClose}
          aria-label='Fechar ajuda'
          className='flex size-10 cursor-pointer items-center justify-center rounded-xl text-ink-muted transition-[transform,background-color,border-color,color] duration-150 hover:bg-surface-subtle hover:text-ink active:scale-[0.96]'
        >
          <X className='size-4' aria-hidden='true' />
        </button>
      </div>

      <div className='max-h-[75vh] space-y-5 overflow-y-auto p-5 text-sm'>
        <p className='text-xs leading-relaxed text-ink-muted'>
          Adivinhe o personagem diário de One Piece. A cada palpite, as cores e setas revelam o
          quão próximo você está. As pistas de <strong>Primeira Aparição</strong> e{' '}
          <strong>Akuma no Mi</strong> são desbloqueadas após <strong>5</strong> e{' '}
          <strong>8</strong> tentativas.
        </p>

        <div className='space-y-2.5'>
          <h3 className='text-xs font-bold uppercase tracking-wider text-ink-muted'>
            Indicadores da tabela
          </h3>

          <ul className='space-y-2'>
            {COLOR_INDICATORS.map(item => (
              <li key={item.label} className='flex items-center gap-3'>
                <span
                  aria-hidden='true'
                  className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-white ${item.swatchClass}`}
                >
                  {item.arrow === 'higher' && <ArrowUp className='size-4' strokeWidth={2.5} />}
                  {item.arrow === 'lower' && <ArrowDown className='size-4' strokeWidth={2.5} />}
                </span>

                <div className='min-w-0'>
                  <p className='text-xs font-bold text-ink'>{item.label}</p>
                  <p className='text-[11px] leading-snug text-ink-muted'>{item.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className='space-y-2.5'>
          <h3 className='text-xs font-bold uppercase tracking-wider text-ink-muted'>
            Ícones de Haki
          </h3>

          <div className='grid grid-cols-3 gap-2'>
            {HAKI_LEGEND.map(item => {
              const Icon = item.icon

              return (
                <div
                  key={item.type}
                  className='flex flex-col items-center rounded-xl border border-line bg-canvas/60 px-2 py-2.5 text-center'
                >
                  <span className='flex size-8 items-center justify-center rounded-lg bg-surface text-ink shadow-editorial'>
                    <Icon className='size-4' aria-hidden='true' />
                  </span>
                  <span className='mt-1.5 text-[11px] font-bold text-ink'>{item.type}</span>
                  <span className='text-[10px] text-ink-muted'>{item.label}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </Modal>
  )
}
