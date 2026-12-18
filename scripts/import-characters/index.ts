import 'dotenv/config'

import { normalizeCharacter, summarizeHakiImport, validateCharacterQuality } from './normalizer'
import { downloadCharacterImage } from './image-downloader'
import { CURATED_WIKI_TITLES } from './curated-list'
import { CHARACTER_OVERRIDES } from './overrides'
import { fetchWikiPages } from './wiki-client'
import { parseWikiPage } from './parser'
import { getPrisma } from '@/lib/prisma'

import type { ImportReport, ImportReportItem } from '@/types/wiki'
import type { Gender, PrismaClient } from '@prisma/client'
import type { HakiType } from '@/types/character'

import path from 'node:path'

interface CliFlags {
  dryRun: boolean
  refreshImages: boolean
  only: string[] | null
}

function parseCliFlags(argv: string[]): CliFlags {
  const refreshImages = argv.includes('--refresh-images')
  const dryRun = argv.includes('--dry-run')
  const onlyArg = argv.find(arg => arg.startsWith('--only='))
  const only = onlyArg
    ? onlyArg
        .slice('--only='.length)
        .split(',')
        .map(item => item.trim())
        .filter(Boolean)
    : null

  return { dryRun, refreshImages, only }
}

async function runImporter(): Promise<void> {
  const outputDir = path.resolve(process.cwd(), 'public', 'characters')
  const flags = parseCliFlags(process.argv.slice(2))
  const titles = flags.only ?? [...CURATED_WIKI_TITLES]
  const db: PrismaClient | null = flags.dryRun ? null : getPrisma()
  const pages = await fetchWikiPages(titles)
  const validHakiLists: HakiType[][] = []
  const items: ImportReportItem[] = []

  let created = 0
  let updated = 0
  let skipped = 0
  let failed = 0

  try {
    for (const page of pages) {
      if (page.missing || !page.wikitext) {
        skipped += 1
        items.push({ wikiTitle: page.title, status: 'skipped', reasons: ['page missing on wiki'] })
        continue
      }

      try {
        const parsed = parseWikiPage(page)
        const normalized = normalizeCharacter(parsed, CHARACTER_OVERRIDES)

        let resolvedImageUrl = normalized.imageUrl
        let imageExists = Boolean(normalized.thumbnailUrl)

        if (!flags.dryRun) {
          const downloaded = await downloadCharacterImage(
            normalized.slug,
            normalized.thumbnailUrl,
            {
              outputDir,
              refresh: flags.refreshImages,
            },
          )

          imageExists = Boolean(downloaded)

          if (downloaded) {
            resolvedImageUrl = downloaded
          }
        }

        const quality = validateCharacterQuality(normalized, {
          requireLocalImage: !flags.dryRun,
          imageExists,
        })

        if (!quality.valid) {
          skipped += 1
          items.push({
            wikiTitle: normalized.wikiTitle,
            status: 'skipped',
            reasons: quality.reasons,
          })
          continue
        }

        validHakiLists.push(normalized.haki)

        if (flags.dryRun || !db) {
          created += 1
          items.push({ wikiTitle: normalized.wikiTitle, status: 'created' })
          continue
        }

        const genderEnum: Gender = normalized.gender === 'Masculino' ? 'MASCULINO' : 'FEMININO'
        const existing = await db.character.findUnique({
          where: { wikiTitle: normalized.wikiTitle },
          select: { id: true },
        })

        const payload = {
          slug: normalized.slug,
          name: normalized.name,
          gender: genderEnum,
          affiliation: normalized.affiliation,
          devilFruitName: normalized.devilFruitName,
          devilFruitType: normalized.devilFruitType,
          haki: normalized.haki,
          bounty: normalized.bounty!,
          height: normalized.height!,
          originArc: normalized.originArc!,
          firstAppearance: normalized.firstAppearance,
          imageUrl: resolvedImageUrl,
          isActive: normalized.isActive,
        }

        await db.character.upsert({
          where: { wikiTitle: normalized.wikiTitle },
          create: {
            wikiTitle: normalized.wikiTitle,
            ...payload,
          },
          update: payload,
        })

        if (existing) {
          updated += 1
          items.push({ wikiTitle: normalized.wikiTitle, status: 'updated' })
          continue
        }

        created += 1
        items.push({ wikiTitle: normalized.wikiTitle, status: 'created' })
      } catch (error) {
        failed += 1
        items.push({
          wikiTitle: page.title,
          status: 'failed',
          reasons: [(error as Error).message],
        })
      }
    }
  } finally {
    if (db) {
      await db.$disconnect()
    }
  }

  const { hakiSummary, warnings } = summarizeHakiImport(validHakiLists, {
    isFullImport: flags.only === null,
  })
  const report: ImportReport = {
    dryRun: flags.dryRun,
    total: pages.length,
    created,
    updated,
    skipped,
    failed,
    hakiSummary,
    warnings,
    items,
  }

  console.log(
    JSON.stringify(
      {
        dryRun: report.dryRun,
        total: report.total,
        created: report.created,
        updated: report.updated,
        skipped: report.skipped,
        failed: report.failed,
        hakiSummary: report.hakiSummary,
        warnings: report.warnings,
        issues: report.items.filter(item => item.status === 'skipped' || item.status === 'failed'),
      },
      null,
      2,
    ),
  )

  for (const warning of report.warnings) {
    console.warn(`[WARN] ${warning}`)
  }
}

runImporter().catch(error => {
  console.error(error)
  process.exit(1)
})
