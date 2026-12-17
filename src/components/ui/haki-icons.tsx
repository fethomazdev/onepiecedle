'use client'

import { Crown, Eye, Shield } from 'lucide-react'
import { cn } from '@/lib/cn'

import type { HakiType } from '@/types/character'
import type { LucideIcon } from 'lucide-react'

export interface HakiLegendItem {
  type: HakiType
  label: string
  description: string
  icon: LucideIcon
}

export const HAKI_ICON_MAP: Record<HakiType, LucideIcon> = {
  Kenbunshoku: Eye,
  Busoshoku: Shield,
  Haoshoku: Crown,
}

export const HAKI_LEGEND: readonly HakiLegendItem[] = [
  {
    type: 'Kenbunshoku',
    label: 'Observação',
    description: 'Kenbunshoku Haki',
    icon: Eye,
  },
  {
    type: 'Busoshoku',
    label: 'Armamento',
    description: 'Busoshoku Haki',
    icon: Shield,
  },
  {
    type: 'Haoshoku',
    label: 'Conquistador',
    description: 'Haoshoku Haki',
    icon: Crown,
  },
]

interface HakiIconsProps {
  haki: HakiType[]
  size?: 'sm' | 'md'
}

export default function HakiIcons({ haki, size = 'sm' }: HakiIconsProps) {
  if (haki.length === 0) {
    return <span className='text-xs font-medium'>Não tem</span>
  }

  const label = `Haki: ${haki.join(', ')}`
  const iconSize = size === 'md' ? 'size-4' : 'size-3.5'
  const pillPadding = size === 'md' ? 'p-1.5' : 'p-1'

  return (
    <span
      title={haki.join(' · ')}
      aria-label={label}
      className='inline-flex flex-wrap items-center justify-center gap-1'
    >
      {haki.map(type => {
        const Icon = HAKI_ICON_MAP[type]

        return (
          <span
            key={type}
            title={type}
            className={cn(
              'inline-flex items-center justify-center rounded-md bg-white/18 text-white',
              pillPadding,
            )}
          >
            <Icon className={iconSize} aria-hidden='true' />
          </span>
        )
      })}
    </span>
  )
}
