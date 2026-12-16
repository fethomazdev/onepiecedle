import {
  ChallengeExpiredError,
  CharacterNotFoundError,
  submitGuess,
} from '@/services/guess-service'
import { NoActiveCharactersError } from '@/services/daily-challenge-service'
import { NextResponse } from 'next/server'
import { z } from 'zod'

import type { NextRequest } from 'next/server'

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' }

const guessBodySchema = z.object({
  characterId: z.number().int().positive(),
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

  const parsed = guessBodySchema.safeParse(rawBody)

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'INVALID_INPUT', details: parsed.error.flatten() },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  }

  try {
    const result = await submitGuess(parsed.data)

    return NextResponse.json(result, { headers: NO_STORE_HEADERS })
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

    if (error instanceof CharacterNotFoundError) {
      return NextResponse.json(
        { error: 'CHARACTER_NOT_FOUND' },
        { status: 404, headers: NO_STORE_HEADERS },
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
