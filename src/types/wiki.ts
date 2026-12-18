import type { GenderLabel, HakiType } from './character'

export interface WikiPagePayload {
  title: string
  missing?: boolean
  wikitext: string
  categories: string[]
  thumbnailUrl: string | null
}

export interface ParsedWikiCharacter {
  wikiTitle: string
  name: string
  rawGender: GenderLabel | null
  rawAffiliation: string | null
  rawDevilFruitName: string | null
  rawDevilFruitType: string | null
  haki: HakiType[]
  rawBounty: string | null
  rawHeight: string | null
  rawDebut: string | null
  thumbnailUrl: string | null
}

export interface CharacterOverride {
  name?: string
  gender?: GenderLabel
  affiliation?: string
  devilFruitName?: string | null
  devilFruitType?: string | null
  haki?: HakiType[]
  bounty?: bigint
  height?: number
  originArc?: string
  firstAppearance?: string
  isActive?: boolean
}

export interface NormalizedCharacterInput {
  slug: string
  wikiTitle: string
  name: string
  gender: GenderLabel | null
  affiliation: string
  devilFruitName: string | null
  devilFruitType: string | null
  haki: HakiType[]
  bounty: bigint | null
  height: number | null
  originArc: string | null
  firstAppearance: string
  imageUrl: string
  thumbnailUrl: string | null
  isActive: boolean
}

export interface QualityCheckResult {
  valid: boolean
  reasons: string[]
}

export interface ImportReportItem {
  wikiTitle: string
  status: 'created' | 'updated' | 'skipped' | 'failed'
  reasons?: string[]
}

export interface HakiImportSummary {
  withHaki: number
  byType: Record<HakiType, number>
}

export interface ImportReport {
  dryRun: boolean
  total: number
  created: number
  updated: number
  skipped: number
  failed: number
  hakiSummary: HakiImportSummary
  warnings: string[]
  items: ImportReportItem[]
}
