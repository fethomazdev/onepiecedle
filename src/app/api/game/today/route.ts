import {
  getOrCreateTodayChallenge,
  getYesterdayCharacter,
  NoActiveCharactersError,
} from '@/services/daily-challenge-service'
import { NextResponse } from 'next/server'

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' }

export async function GET() {
  try {
    const [today, yesterdayCharacter] = await Promise.all([
      getOrCreateTodayChallenge(),
      getYesterdayCharacter(),
    ])

    return NextResponse.json(
      {
        challengeDate: today.challengeDate,
        nextResetAt: today.nextResetAt,
        yesterdayCharacter,
      },
      { headers: NO_STORE_HEADERS },
    )
  } catch (error) {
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
