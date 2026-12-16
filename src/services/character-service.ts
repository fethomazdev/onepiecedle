import { getPrisma } from '@/lib/prisma'

import type { CharacterDomain, CharacterSummary, GenderLabel, HakiType } from '@/types/character'
import type { Character, Gender, PrismaClient } from '@prisma/client'

const SEARCH_LIMIT = 15

const GENDER_LABELS: Record<Gender, GenderLabel> = {
  MASCULINO: 'Masculino',
  FEMININO: 'Feminino',
}

export function toCharacterDomain(record: Character): CharacterDomain {
  return {
    id: record.id,
    slug: record.slug,
    wikiTitle: record.wikiTitle,
    name: record.name,
    gender: GENDER_LABELS[record.gender],
    affiliation: record.affiliation,
    devilFruitName: record.devilFruitName,
    devilFruitType: record.devilFruitType,
    haki: record.haki as HakiType[],
    bounty: record.bounty,
    height: record.height,
    originArc: record.originArc,
    firstAppearance: record.firstAppearance,
    imageUrl: record.imageUrl,
    isActive: record.isActive,
  }
}

export async function searchActiveCharacters(
  search: string,
  excludeIds: number[] = [],
  db: PrismaClient = getPrisma(),
): Promise<CharacterSummary[]> {
  const normalized = search.trim()

  if (!normalized) {
    return []
  }

  return db.character.findMany({
    where: {
      isActive: true,
      name: {
        contains: normalized,
        mode: 'insensitive',
      },
      ...(excludeIds.length > 0 ? { id: { notIn: excludeIds } } : {}),
    },
    select: {
      id: true,
      name: true,
      imageUrl: true,
    },
    orderBy: {
      name: 'asc',
    },
    take: SEARCH_LIMIT,
  })
}

export async function countActiveCharactersByIds(
  ids: number[],
  db: PrismaClient = getPrisma(),
): Promise<number> {
  const uniqueIds = Array.from(new Set(ids))

  if (uniqueIds.length === 0) {
    return 0
  }

  return db.character.count({
    where: {
      id: { in: uniqueIds },
      isActive: true,
    },
  })
}

export async function findActiveCharacterById(
  id: number,
  db: PrismaClient = getPrisma(),
): Promise<CharacterDomain | null> {
  const record = await db.character.findFirst({
    where: {
      id,
      isActive: true,
    },
  })

  return record ? toCharacterDomain(record) : null
}
