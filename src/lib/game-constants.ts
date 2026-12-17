import type { HintType } from '@/types/game'

export interface HintCardConfig {
  type: HintType
  title: string
  requiredAttempts: number
}

export const HINT_REQUIREMENTS: Record<HintType, number> = {
  first_appearance: 5,
  devil_fruit: 8,
}

export const HINT_CARDS: readonly HintCardConfig[] = [
  {
    type: 'first_appearance',
    title: 'Primeira Aparição',
    requiredAttempts: HINT_REQUIREMENTS.first_appearance,
  },
  {
    type: 'devil_fruit',
    title: 'Akuma no Mi',
    requiredAttempts: HINT_REQUIREMENTS.devil_fruit,
  },
]

export const TABLE_HEADERS: readonly string[] = [
  'Personagem',
  'Gênero',
  'Afiliação',
  'Akuma no Mi',
  'Haki',
  'Recompensa',
  'Tamanho',
  'Aparição',
]

export const WIN_MODAL_REVEAL_DELAY_MS = 1350
export const SEARCH_DEBOUNCE_MS = 250
export const FLIP_STEP_DELAY_S = 0.13
export const FLIP_BASE_DELAY_S = 0.08
export const FLIP_DURATION_S = 0.42
