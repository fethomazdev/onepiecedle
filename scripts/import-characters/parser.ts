import { HAKI_ORDER } from '@/types/character'

import type { ParsedWikiCharacter, WikiPagePayload } from '@/types/wiki'
import type { GenderLabel, HakiType } from '@/types/character'

// One Piece Wiki migrated from romanized Japanese category names to English ones; keep both
// as exact-match aliases so non-canon categories (e.g. "Non-Canon Armament Haki Users") never match.
const HAKI_CATEGORY_ALIASES: Record<HakiType, readonly string[]> = {
  Kenbunshoku: ['observation haki users', 'kenbunshoku haki users'],
  Busoshoku: ['armament haki users', 'busoshoku haki users'],
  Haoshoku: ['supreme king haki users', 'haoshoku haki users'],
}

function extractInfoboxBlock(wikitext: string): string {
  const startMatch = wikitext.match(/\{\{\s*Char Box\b/i)

  if (!startMatch || startMatch.index === undefined) {
    return wikitext
  }

  let depth = 0

  for (let index = startMatch.index; index < wikitext.length - 1; index += 1) {
    const pair = wikitext.slice(index, index + 2)

    if (pair === '{{') {
      depth += 1
      index += 1
      continue
    }

    if (pair === '}}') {
      depth -= 1
      index += 1

      if (depth === 0) {
        return wikitext.slice(startMatch.index, index + 1)
      }
    }
  }

  return wikitext.slice(startMatch.index)
}

function parseInfoboxFields(wikitext: string): Map<string, string> {
  const block = extractInfoboxBlock(wikitext)
  const fields = new Map<string, string>()
  const lines = block.split(/\r?\n/)

  let currentKey: string | null = null

  for (const line of lines) {
    const fieldMatch = line.match(/^\|\s*([a-zA-Z0-9_]+)\s*=\s*(.*)$/)

    if (fieldMatch) {
      currentKey = fieldMatch[1].toLowerCase()
      fields.set(currentKey, fieldMatch[2].trim())
      continue
    }

    if (!currentKey) {
      continue
    }

    const trimmed = line.trim()

    if (!trimmed || trimmed === '}}') {
      continue
    }

    const previous = fields.get(currentKey) ?? ''

    fields.set(currentKey, previous ? `${previous}\n${trimmed}` : trimmed)
  }

  return fields
}

function pickField(fields: Map<string, string>, keys: string[]): string | null {
  for (const key of keys) {
    const value = fields.get(key)

    if (value && value.trim()) {
      return value.trim()
    }
  }

  return null
}

function extractGenderFromCategories(categories: string[]): GenderLabel | null {
  const categorySet = new Set(categories)

  if (categorySet.has('Male Characters') && !categorySet.has('Female Characters')) {
    return 'Masculino'
  }

  if (categorySet.has('Female Characters') && !categorySet.has('Male Characters')) {
    return 'Feminino'
  }

  return null
}

function normalizeCategoryName(category: string): string {
  return category.trim().toLowerCase()
}

export function extractHakiFromCategories(categories: string[]): HakiType[] {
  const normalized = new Set(categories.map(normalizeCategoryName))

  return HAKI_ORDER.filter(type =>
    HAKI_CATEGORY_ALIASES[type].some(alias => normalized.has(alias)),
  )
}

export function parseWikiPage(page: WikiPagePayload): ParsedWikiCharacter {
  const fields = parseInfoboxFields(page.wikitext)
  const rawName = pickField(fields, ['ename', 'name'])

  return {
    wikiTitle: page.title,
    name: rawName ?? page.title,
    rawGender: extractGenderFromCategories(page.categories),
    rawAffiliation: pickField(fields, ['affiliation', 'affiliations']),
    rawDevilFruitName: pickField(fields, ['dfname']),
    rawDevilFruitType: pickField(fields, ['dftype']),
    haki: extractHakiFromCategories(page.categories),
    rawBounty: pickField(fields, ['bounty']),
    rawHeight: pickField(fields, ['height']),
    rawDebut: pickField(fields, ['first']),
    thumbnailUrl: page.thumbnailUrl,
  }
}
