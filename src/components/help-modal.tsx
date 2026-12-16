'use client'

import { ArrowDown, ArrowUp, X } from 'lucide-react'
import { motion } from 'framer-motion'
import { useEffect } from 'react'

interface HelpModalProps {
  onClose: () => void
}

const HELP_ITEMS = [
  { label: 'Incorreto', swatch: 'bg-[#f87171] border-[#fca5a5]', arrow: null },
  { label: 'Correto', swatch: 'bg-[#10b981] border-[#34d399]', arrow: null },
  { label: 'Parcial', swatch: 'bg-[#fbd86a] border-[#f9e8a7]', arrow: null },
  {
    label: 'Mais alto / arco posterior',
    swatch: 'bg-[#f87171] border-[#fca5a5]',
    arrow: 'higher' as const,
  },
  {
    label: 'Mais baixo / arco anterior',
    swatch: 'bg-[#f87171] border-[#fca5a5]',
    arrow: 'lower' as const,
  },
]

export default function HelpModal({ onClose }: HelpModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      role='dialog'
      aria-modal='true'
      aria-label='Indicadores de cor'
      onClick={onClose}
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4'
    >
      <motion.div
        onClick={event => event.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
        className='flex w-72 flex-col overflow-hidden rounded-xl bg-slate-100 shadow-2xl'
      >
        <div className='flex w-full items-center justify-between bg-gray-200 px-3 py-2'>
          <span className='w-full text-center text-sm font-semibold'>Indicadores de Cor</span>
          <button
            type='button'
            onClick={onClose}
            aria-label='Fechar ajuda'
            className='rounded p-1 hover:bg-black/10'
          >
            <X className='size-4' />
          </button>
        </div>

        <div className='space-y-3 p-5 text-sm'>
          {HELP_ITEMS.map(item => (
            <div key={item.label} className='flex items-center space-x-4'>
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded border-2 text-white ${item.swatch}`}
              >
                {item.arrow === 'higher' && <ArrowUp className='size-5 opacity-70' />}
                {item.arrow === 'lower' && <ArrowDown className='size-5 opacity-70' />}
              </div>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
