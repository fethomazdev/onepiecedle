import {
  normalizeCharacter,
  normalizeDevilFruitType,
  parseBounty,
  parseHeightCm,
  summarizeHakiImport,
  validateCharacterQuality,
} from '../scripts/import-characters/normalizer'
import { extractHakiFromCategories, parseWikiPage } from '../scripts/import-characters/parser'
import { downloadCharacterImage } from '../scripts/import-characters/image-downloader'
import { fetchWikiPages } from '../scripts/import-characters/wiki-client'
import { mkdtemp, rm } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vitest'

import type { WikiPagePayload } from '@/types/wiki'

import path from 'node:path'
import os from 'node:os'

const sampleLuffyPage: WikiPagePayload = {
  title: 'Monkey D. Luffy',
  wikitext: `
{{Char Box
| ename = Monkey D. Luffy
| first = [[Chapter 1]]; [[Episode 1]]<ref>Debut</ref>
| affiliation = [[Straw Hat Pirates]]; [[Straw Hat Grand Fleet]]
| height = 172 cm (debut)<br>174 cm (after timeskip)<ref>Vivre Card</ref>
| bounty = {{B|3,000,000,000}}<ref>Wano</ref><br><s>1,500,000,000</s>
| dfname = [[Gomu Gomu no Mi]]
| dftype = Mythical Zoan
}}`,
  categories: [
    'Male Characters',
    'Observation Haki Users',
    'Armament Haki Users',
    'Supreme King Haki Users',
  ],
  thumbnailUrl: 'https://static.wikia.nocookie.net/onepiece/luffy.jpg',
}

describe('wiki parser and normalizer', () => {
  it('parses infobox, categories, post-timeskip height, and current bounty', () => {
    const parsed = parseWikiPage(sampleLuffyPage)
    const normalized = normalizeCharacter(parsed)

    expect(normalized.slug).toBe('monkey-d-luffy')
    expect(normalized.gender).toBe('Masculino')
    expect(normalized.affiliation).toBe('Piratas do Chapéu de Palha')
    expect(normalized.devilFruitType).toBe('Zoan Mítica')
    expect(normalized.haki).toEqual(['Kenbunshoku', 'Busoshoku', 'Haoshoku'])
    expect(normalized.bounty).toBe(BigInt(3_000_000_000))
    expect(normalized.height).toBe(174)
    expect(normalized.originArc).toBe('Romance Dawn')
    expect(normalized.firstAppearance).toBe('Capítulo 1 / Episódio 1')
  })

  it('extracts Haki from current English and legacy romanized categories while rejecting non-canon ones', () => {
    expect(
      extractHakiFromCategories([
        'Supreme King Haki Users',
        'Observation Haki Users',
        'Armament Haki Users',
      ]),
    ).toEqual(['Kenbunshoku', 'Busoshoku', 'Haoshoku'])

    expect(
      extractHakiFromCategories([
        'kenbunshoku haki users',
        'Busoshoku Haki Users',
        'Haoshoku Haki Users',
      ]),
    ).toEqual(['Kenbunshoku', 'Busoshoku', 'Haoshoku'])

    expect(
      extractHakiFromCategories(['Observation Haki Users', 'Kenbunshoku Haki Users']),
    ).toEqual(['Kenbunshoku'])

    expect(
      extractHakiFromCategories([
        'Haki Users',
        'Non-Canon Haki Users',
        'Non-Canon Armament Haki Users',
      ]),
    ).toEqual([])
  })

  it('summarizes Haki coverage and warns when an import unexpectedly yields zero Haki', () => {
    const healthy = summarizeHakiImport(
      [['Kenbunshoku', 'Busoshoku', 'Haoshoku'], ['Kenbunshoku'], []],
      { isFullImport: true },
    )

    expect(healthy.hakiSummary).toEqual({
      withHaki: 2,
      byType: { Kenbunshoku: 2, Busoshoku: 1, Haoshoku: 1 },
    })
    expect(healthy.warnings).toEqual([])

    const emptyBatch = Array.from({ length: 20 }, () => [])
    const silentFailure = summarizeHakiImport(emptyBatch, { isFullImport: true })

    expect(silentFailure.hakiSummary.withHaki).toBe(0)
    expect(silentFailure.warnings).toHaveLength(1)
    expect(silentFailure.warnings[0]).toContain('No characters matched any Haki category')

    const partialMissingHaoshoku = summarizeHakiImport([['Kenbunshoku'], ['Busoshoku']], {
      isFullImport: false,
    })

    expect(partialMissingHaoshoku.warnings).toEqual([])

    const fullMissingHaoshoku = summarizeHakiImport([['Kenbunshoku'], ['Busoshoku']], {
      isFullImport: true,
    })

    expect(fullMissingHaoshoku.warnings).toHaveLength(1)
    expect(fullMissingHaoshoku.warnings[0]).toContain('Haoshoku')
  })

  it('ignores struck-through historical bounties and handles {{B}} + Qref + cm/m heights', () => {
    expect(parseBounty('{{B}}3,000,000,000{{Qref|chap=1053|[[Wano]]}}<br>{{B}}<s>1,500,000,000</s>')).toBe(
      BigInt(3_000_000_000),
    )
    expect(parseBounty('<s>500,000,000</s><br>{{B|1,111,000,000}}')).toBe(BigInt(1_111_000_000))
    expect(parseBounty(null)).toBe(BigInt(0))
    expect(parseBounty('None')).toBe(BigInt(0))
    expect(parseHeightCm('169 cm (debut)<br>170 cm (after timeskip)')).toBe(170)
    expect(parseHeightCm('8.80 m')).toBe(880)
    expect(parseHeightCm('Unknown')).toBeNull()
  })

  it('classifies specific Zoan subtypes before generic Zoan', () => {
    expect(normalizeDevilFruitType('Mythical Zoan')).toBe('Zoan Mítica')
    expect(normalizeDevilFruitType('Ancient Zoan')).toBe('Zoan Antiga')
    expect(normalizeDevilFruitType('Zoan')).toBe('Zoan')
    expect(normalizeDevilFruitType('Logia')).toBe('Logia')
    expect(normalizeDevilFruitType('Paramecia')).toBe('Paramecia')
  })

  it('applies deterministic overrides and rejects incomplete records in quality gate', () => {
    const incompletePage: WikiPagePayload = {
      title: 'Mystery Pirate',
      wikitext: '{{Char Box\n| ename = Mystery Pirate\n}}',
      categories: [],
      thumbnailUrl: null,
    }

    const parsed = parseWikiPage(incompletePage)
    const normalized = normalizeCharacter(parsed)
    const check = validateCharacterQuality(normalized, {
      requireLocalImage: false,
      imageExists: false,
    })

    expect(check.valid).toBe(false)
    expect(check.reasons).toContain('missing gender')
    expect(check.reasons).toContain('missing affiliation')
    expect(check.reasons).toContain('missing or invalid height')
    expect(check.reasons).toContain('invalid originArc')
    expect(check.reasons).toContain('missing wiki thumbnail')

    const patched = normalizeCharacter(parsed, {
      'Mystery Pirate': {
        gender: 'Masculino',
        affiliation: 'Marinha',
        height: 190,
        originArc: 'Egghead',
        firstAppearance: 'Capítulo 1060',
      },
    })
    const patchedCheck = validateCharacterQuality(
      { ...patched, thumbnailUrl: 'https://example.com/img.jpg' },
      { requireLocalImage: false, imageExists: false },
    )

    expect(patchedCheck.valid).toBe(true)
  })

  it('follows MediaWiki clcontinue pagination to accumulate all categories', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          continue: { clcontinue: '1|Armament_Haki_Users', continue: '||' },
          query: {
            pages: [
              {
                title: 'Monkey D. Luffy',
                revisions: [{ slots: { main: { content: '{{Char Box\n| ename = Luffy\n}}' } } }],
                categories: [{ title: 'Category:Male Characters' }],
                thumbnail: { source: 'https://example.com/luffy.jpg' },
              },
            ],
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          query: {
            pages: [
              {
                title: 'Monkey D. Luffy',
                categories: [{ title: 'Category:Armament Haki Users' }],
              },
            ],
          },
        }),
      })

    const pages = await fetchWikiPages(['Monkey D. Luffy'], fetchMock as unknown as typeof fetch)

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(pages).toHaveLength(1)
    expect(pages[0].categories).toEqual(['Male Characters', 'Armament Haki Users'])
    expect(pages[0].wikitext).toContain('ename = Luffy')
  })

  it('resolves {{... Tabs Top}} templates automatically when main page has no Char Box', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          query: {
            pages: [
              {
                title: 'Monkey D. Luffy',
                revisions: [{ slots: { main: { content: '{{Monkey D. Luffy Tabs Top}}\nIntro' } } }],
                categories: [{ title: 'Category:Male Characters' }],
                thumbnail: { source: 'https://example.com/luffy.jpg' },
              },
            ],
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          query: {
            pages: [
              {
                title: 'Template:Monkey D. Luffy Tabs Top',
                revisions: [
                  {
                    slots: {
                      main: {
                        content: '{{Char Box\n| ename = Monkey D. Luffy\n| height = 174 cm\n}}',
                      },
                    },
                  },
                ],
              },
            ],
          },
        }),
      })

    const pages = await fetchWikiPages(['Monkey D. Luffy'], fetchMock as unknown as typeof fetch)

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(pages[0].wikitext).toContain('{{Char Box')
    expect(parseWikiPage(pages[0]).rawHeight).toBe('174 cm')
  })

  it('sends User-Agent and Referer headers when downloading Fandom thumbnails', async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), 'onepiecedle-img-'))

    try {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'image/webp' }),
        arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
      })

      const imageUrl = await downloadCharacterImage(
        'monkey-d-luffy',
        'https://static.wikia.nocookie.net/onepiece/luffy.png',
        {
          outputDir: tempDir,
          refresh: true,
          fetchImpl: fetchMock as unknown as typeof fetch,
        },
      )

      expect(imageUrl).toBe('/characters/monkey-d-luffy.webp')
      expect(fetchMock).toHaveBeenCalledWith(
        'https://static.wikia.nocookie.net/onepiece/luffy.png',
        expect.objectContaining({
          headers: expect.objectContaining({
            'User-Agent': expect.stringContaining('OnepiecedleImporter'),
            Referer: 'https://onepiece.fandom.com/',
          }),
        }),
      )
    } finally {
      await rm(tempDir, { recursive: true, force: true })
    }
  })
})
