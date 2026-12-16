export type GenderLabel = 'Masculino' | 'Feminino'

export type HakiType = 'Kenbunshoku' | 'Busoshoku' | 'Haoshoku'

export type DevilFruitType =
  | 'Paramecia'
  | 'Logia'
  | 'Zoan'
  | 'Zoan Antiga'
  | 'Zoan Mítica'
  | 'Artificial'

export const HAKI_ORDER: readonly HakiType[] = [
  'Kenbunshoku',
  'Busoshoku',
  'Haoshoku',
]

export interface CharacterSummary {
  id: number
  name: string
  imageUrl: string
}

export interface CharacterGuessDisplay {
  id: number
  name: string
  imageUrl: string
  gender: GenderLabel
  affiliation: string
  devilFruitType: string | null
  haki: HakiType[]
  bounty: number
  height: number
  originArc: string
}

export interface CharacterAnswer {
  id: number
  name: string
  affiliation: string
  imageUrl: string
}

export interface CharacterDomain {
  id: number
  slug: string
  wikiTitle: string
  name: string
  gender: GenderLabel
  affiliation: string
  devilFruitName: string | null
  devilFruitType: string | null
  haki: HakiType[]
  bounty: bigint
  height: number
  originArc: string
  firstAppearance: string
  imageUrl: string
  isActive: boolean
}
