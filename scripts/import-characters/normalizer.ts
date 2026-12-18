import { isValidArc, mapChapterToArc } from '@/lib/arcs'
import { HAKI_ORDER } from '@/types/character'

import type {
  CharacterOverride,
  HakiImportSummary,
  NormalizedCharacterInput,
  ParsedWikiCharacter,
  QualityCheckResult,
} from '@/types/wiki'
import type { HakiType } from '@/types/character'

const MIN_BATCH_FOR_ZERO_HAKI_WARNING = 20

const AFFILIATION_TRANSLATIONS: Record<string, string> = {
  'Straw Hat Pirates': 'Piratas do Chapéu de Palha',
  Marines: 'Marinha',
  'Revolutionary Army': 'Exército Revolucionário',
  'Red Hair Pirates': 'Piratas do Ruivo',
  'Blackbeard Pirates': 'Piratas do Barba Negra',
  'Whitebeard Pirates': 'Piratas do Barba Branca',
  'Big Mom Pirates': 'Piratas da Big Mom',
  'Beasts Pirates': 'Piratas das Feras',
  'Heart Pirates': 'Piratas Heart',
  'Kid Pirates': 'Piratas Kid',
  'Cross Guild': 'Cross Guild',
  'Roger Pirates': 'Piratas do Roger',
  'Donquixote Pirates': 'Piratas Donquixote',
  'Buggy Pirates': 'Piratas do Buggy',
  'Arlong Pirates': 'Piratas do Arlong',
  'Kuja Pirates': 'Piratas Kuja',
  'Sun Pirates': 'Piratas do Sol',
  'Fire Tank Pirates': 'Piratas Fire Tank',
  'Baroque Works': 'Baroque Works',
  'World Government': 'Governo Mundial',
  CP0: 'CP0',
  CP9: 'CP9',
  'Five Elders': 'Cinco Anciões',
  'Straw Hat Grand Fleet': 'Grande Frota do Chapéu de Palha',
  'Wano Country': 'País de Wano',
  'Alabasta Kingdom': 'Reino de Arabasta',
  'Germa 66': 'Germa 66',
  'Germa Kingdom': 'Reino Germa',
  'Thriller Bark Pirates': 'Piratas de Thriller Bark',
  'Krieg Pirates': 'Piratas do Krieg',
  'Black Cat Pirates': 'Piratas do Gato Preto',
  'Foxy Pirates': 'Piratas do Foxy',
  'Hawkins Pirates': 'Piratas do Hawkins',
  'On Air Pirates': 'Piratas On Air',
  'Bonney Pirates': 'Piratas da Bonney',
  'Fallen Monk Pirates': 'Piratas do Monge Caído',
  'Giant Warrior Pirates': 'Piratas Guerreiros Gigantes',
  'New Giant Warrior Pirates': 'Novos Piratas Guerreiros Gigantes',
  'Impel Down': 'Impel Down',
  'Galley-La Company': 'Companhia Galley-La',
  'Mokomo Dukedom': 'Ducado de Mokomo',
  'Ryugu Kingdom': 'Reino Ryugu',
  'Dressrosa': 'Dressrosa',
  'Krieg Fleet': 'Frota do Krieg',
  'New Fish-Man Pirates': 'Novos Piratas Homens-Peixe',
  'Bellamy Pirates': 'Piratas do Bellamy',
  'Barto Club': 'Barto Club',
  'Beautiful Pirates': 'Piratas Belos',
  'Happo Navy': 'Marinha Happo',
  'Tontatta Pirates': 'Piratas Tontatta',
  'Yonta Maria Grand Fleet': 'Grande Frota Yonta Maria',
  'Spade Pirates': 'Piratas Spade',
  'Rumbar Pirates': 'Piratas Rumbar',
  'SWORD': 'SWORD',
  'MADS': 'MADS',
  'SSG': 'Marinha',
  'God\'s Knights': 'Cavaleiros de Deus',
}

// Specific subtypes MUST precede generic 'zoan' so 'mythical zoan' is not misclassified.
const FRUIT_TYPE_RULES: ReadonlyArray<[string, string]> = [
  ['mythical zoan', 'Zoan Mítica'],
  ['ancient zoan', 'Zoan Antiga'],
  ['artificial', 'Artificial'],
  ['smile', 'Artificial'],
  ['paramecia', 'Paramecia'],
  ['logia', 'Logia'],
  ['zoan', 'Zoan'],
]

function removeTemplates(text: string): string {
  let current = text
  let previous = ''

  while (current !== previous) {
    previous = current
    current = current.replace(/\{\{[^{}]*\}\}/g, ' ')
  }

  return current
}

export function stripWikiMarkup(raw: string): string {
  const prepared = raw
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, ' ')
    .replace(/<ref[^>]*\/>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '; ')
    .replace(/\{\{B\|([\d,]+)\}\}/gi, '$1')
    .replace(/\{\{Ch\|(\d+)\}\}/gi, 'Chapter $1')
    .replace(/\{\{Ep\|(\d+)\}\}/gi, 'Episode $1')

  return removeTemplates(prepared)
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/'''?/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function slugifyTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function parseBounty(raw: string | null): bigint | null {
  if (!raw) {
    return BigInt(0)
  }

  // Drop struck-through historical bounties first so only active/current bounties remain.
  const withoutStruck = raw.replace(/<(?:s|del|strike)>[\s\S]*?<\/(?:s|del|strike)>/gi, ' ')
  const cleaned = stripWikiMarkup(withoutStruck)
  const segments = cleaned.split(';')

  for (const segment of segments) {
    const match = segment.match(/(\d[\d,]*)/)

    if (match) {
      return BigInt(match[1].replace(/,/g, ''))
    }
  }

  return BigInt(0)
}

export function parseHeightCm(raw: string | null): number | null {
  if (!raw) {
    return null
  }

  const cleaned = stripWikiMarkup(raw)
  const cmMatches = [...cleaned.matchAll(/(\d{2,5})\s*cm/gi)]

  if (cmMatches.length > 0) {
    const current = Number(cmMatches[cmMatches.length - 1][1])

    return Number.isInteger(current) && current > 0 ? current : null
  }

  const meterMatches = [...cleaned.matchAll(/(\d+(?:\.\d+)?)\s*m\b/gi)]

  if (meterMatches.length > 0) {
    const currentCm = Math.round(Number(meterMatches[meterMatches.length - 1][1]) * 100)

    return Number.isInteger(currentCm) && currentCm > 0 ? currentCm : null
  }

  return null
}

export function normalizeAffiliation(raw: string | null): string {
  if (!raw) {
    return ''
  }

  const cleaned = stripWikiMarkup(raw)
  const segments = cleaned
    .split(/[;\n]/)
    .map(part => part.replace(/\([^)]*\)/g, '').trim())
    .filter(Boolean)

  for (const segment of segments) {
    if (AFFILIATION_TRANSLATIONS[segment]) {
      return AFFILIATION_TRANSLATIONS[segment]
    }
  }

  return segments[0] ?? ''
}

export function normalizeDevilFruitType(raw: string | null): string | null {
  if (!raw) {
    return null
  }

  const cleaned = stripWikiMarkup(raw).toLowerCase()

  for (const [englishKey, ptBrLabel] of FRUIT_TYPE_RULES) {
    if (cleaned.includes(englishKey)) {
      return ptBrLabel
    }
  }

  return null
}

export function parseDebut(raw: string | null): {
  chapter: number | null
  firstAppearance: string
} {
  if (!raw) {
    return { chapter: null, firstAppearance: '' }
  }

  const cleaned = stripWikiMarkup(raw)
  const chapterMatch = cleaned.match(/Chapter\s+(\d+)/i)
  const episodeMatch = cleaned.match(/Episode\s+(\d+)/i)
  const chapter = chapterMatch ? Number(chapterMatch[1]) : null
  const episode = episodeMatch ? Number(episodeMatch[1]) : null

  if (chapter && episode) {
    return { chapter, firstAppearance: `Capítulo ${chapter} / Episódio ${episode}` }
  }

  if (chapter) {
    return { chapter, firstAppearance: `Capítulo ${chapter}` }
  }

  return { chapter: null, firstAppearance: '' }
}

export function normalizeCharacter(
  parsed: ParsedWikiCharacter,
  overrides: Record<string, CharacterOverride> = {},
): NormalizedCharacterInput {
  const override = overrides[parsed.wikiTitle] ?? {}
  const cleanName = override.name ?? stripWikiMarkup(parsed.name)
  const slug = slugifyTitle(parsed.wikiTitle)
  const debut = parseDebut(parsed.rawDebut)
  const rawFruitName = parsed.rawDevilFruitName ? stripWikiMarkup(parsed.rawDevilFruitName) : null
  const derivedFruitType = normalizeDevilFruitType(parsed.rawDevilFruitType)
  const derivedArc = debut.chapter ? mapChapterToArc(debut.chapter) : null

  return {
    slug,
    wikiTitle: parsed.wikiTitle,
    name: cleanName,
    gender: override.gender ?? parsed.rawGender,
    affiliation: override.affiliation ?? normalizeAffiliation(parsed.rawAffiliation),
    devilFruitName:
      override.devilFruitName !== undefined ? override.devilFruitName : rawFruitName,
    devilFruitType:
      override.devilFruitType !== undefined ? override.devilFruitType : derivedFruitType,
    haki: override.haki ?? parsed.haki,
    bounty: override.bounty !== undefined ? override.bounty : parseBounty(parsed.rawBounty),
    height: override.height !== undefined ? override.height : parseHeightCm(parsed.rawHeight),
    originArc: override.originArc ?? derivedArc,
    firstAppearance: override.firstAppearance ?? debut.firstAppearance,
    imageUrl: `/characters/${slug}.jpg`,
    thumbnailUrl: parsed.thumbnailUrl,
    isActive: override.isActive ?? true,
  }
}

export function validateCharacterQuality(
  input: NormalizedCharacterInput,
  options: { requireLocalImage: boolean; imageExists: boolean },
): QualityCheckResult {
  const reasons: string[] = []

  if (!input.name.trim()) reasons.push('missing name')
  if (!input.slug.trim()) reasons.push('missing slug')
  if (!input.gender) reasons.push('missing gender')
  if (!input.affiliation.trim()) reasons.push('missing affiliation')
  if (!input.firstAppearance.trim()) reasons.push('missing firstAppearance')
  if (input.bounty === null || input.bounty < BigInt(0)) reasons.push('invalid bounty')
  if (input.height === null || input.height <= 0) reasons.push('missing or invalid height')
  if (!input.originArc || !isValidArc(input.originArc)) reasons.push('invalid originArc')

  if (options.requireLocalImage && !options.imageExists) {
    reasons.push('missing local image')
  }

  if (!options.requireLocalImage && !input.thumbnailUrl) {
    reasons.push('missing wiki thumbnail')
  }

  return {
    valid: reasons.length === 0,
    reasons,
  }
}

export function summarizeHakiImport(
  hakiLists: ReadonlyArray<readonly HakiType[]>,
  options: { isFullImport: boolean },
): { hakiSummary: HakiImportSummary; warnings: string[] } {
  const byType: Record<HakiType, number> = {
    Kenbunshoku: 0,
    Busoshoku: 0,
    Haoshoku: 0,
  }
  const warnings: string[] = []

  let withHaki = 0

  for (const list of hakiLists) {
    if (list.length === 0) {
      continue
    }

    withHaki += 1

    for (const type of list) {
      byType[type] += 1
    }
  }

  if (hakiLists.length >= MIN_BATCH_FOR_ZERO_HAKI_WARNING && withHaki === 0) {
    warnings.push(
      'No characters matched any Haki category; verify whether One Piece Wiki renamed its Haki categories.',
    )

    return {
      hakiSummary: { withHaki, byType },
      warnings,
    }
  }

  if (options.isFullImport && hakiLists.length > 0) {
    for (const type of HAKI_ORDER) {
      if (byType[type] === 0) {
        warnings.push(
          `No characters matched ${type} Haki category; verify One Piece Wiki category names.`,
        )
      }
    }
  }

  return {
    hakiSummary: { withHaki, byType },
    warnings,
  }
}
