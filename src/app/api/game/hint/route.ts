import { NoActiveCharactersError } from '@/services/daily-challenge-service'
import { HintLockedError, revealHint } from '@/services/hint-service'
import { ChallengeExpiredError } from '@/services/guess-service'
import { NextResponse } from 'next/server'
import { z } from 'zod'

import type { NextRequest } from 'next/server'

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' }

const hintBodySchema = z.object({
  type: z.enum(['first_appearance', 'devil_fruit']),
  guessedIds: z.array(z.number().int().positive()).max(300),
  challengeDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

export async function POST(request: NextRequest) {
  let rawBody: unknown

  try {
    rawBody = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'INVALID_INPUT' },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  }

  const parsed = hintBodySchema.safeParse(rawBody)

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'INVALID_INPUT', details: parsed.error.flatten() },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  }

  try {
    const hint = await revealHint(parsed.data)

    return NextResponse.json(hint, { headers: NO_STORE_HEADERS })
  } catch (error) {
    if (error instanceof ChallengeExpiredError) {
      return NextResponse.json(
        {
          error: 'CHALLENGE_EXPIRED',
          currentChallengeDate: error.currentChallengeDate,
        },
        { status: 409, headers: NO_STORE_HEADERS },
      )
    }

    if (error instanceof HintLockedError) {
      return NextResponse.json(
        {
          error: 'HINT_LOCKED',
          requiredAttempts: error.requiredAttempts,
          currentAttempts: error.currentAttempts,
        },
        { status: 403, headers: NO_STORE_HEADERS },
      )
    }

    if (error instanceof NoActiveCharactersError) {
      return NextResponse.json(
        { error: 'NO_ACTIVE_CHARACTERS' },
        { status: 503, headers: NO_STORE_HEADERS },
      )
    }

    return NextResponse.json(
      { error: 'INTERNAL_ERROR' },
      { status: 500, headers: NO_STORE_HEADERS },
    )
  }
}
