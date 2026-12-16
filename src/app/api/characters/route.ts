import { searchActiveCharacters } from '@/services/character-service'
import { NextResponse } from 'next/server'
import { z } from 'zod'

import type { NextRequest } from 'next/server'

const querySchema = z.object({
  search: z.string().trim().max(60).default(''),
  excludeIds: z
    .string()
    .optional()
    .transform(raw => {
      if (!raw) {
        return []
      }

      return raw
        .split(',')
        .map(part => Number(part.trim()))
        .filter(id => Number.isInteger(id) && id > 0)
    }),
})

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const parsed = querySchema.safeParse({
    search: searchParams.get('search') ?? '',
    excludeIds: searchParams.get('excludeIds') ?? undefined,
  })

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'INVALID_INPUT', details: parsed.error.flatten() },
      { status: 400 },
    )
  }

  try {
    const characters = await searchActiveCharacters(parsed.data.search, parsed.data.excludeIds)

    return NextResponse.json({ characters })
  } catch {
    return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })
  }
}
