import {
  buildShareText,
  formatBounty,
  formatCountdown,
  formatHakiEmojis,
  formatHeight,
} from '@/lib/format'
import { describe, expect, it } from 'vitest'

import type { StoredGuess } from '@/types/game'

describe('format utilities', () => {
  it('formats bounties in pt-BR suffixes', () => {
    expect(formatBounty(0)).toBe('0')
    expect(formatBounty(50)).toBe('50')
    expect(formatBounty(1_500)).toBe('1.5k')
    expect(formatBounty(66_000_000)).toBe('66mi')
    expect(formatBounty(3_000_000_000)).toBe('3bi')
    expect(formatBounty(5_564_800_000)).toBe('5.6bi')
  })

  it('formats height, haki emojis, and countdown', () => {
    expect(formatHeight(174)).toBe('174cm')
    expect(formatHakiEmojis([])).toBe('Não tem')
    expect(formatHakiEmojis(['Kenbunshoku', 'Busoshoku', 'Haoshoku'])).toBe('👀 💪🏼 👑')
    expect(formatCountdown(3_661_000)).toBe('01:01:01')
    expect(formatCountdown(-100)).toBe('00:00:00')
  })

  it('builds chronological spoiler-free share text from newest-first guesses', () => {
    const winningGuess: StoredGuess = {
      character: {
        id: 1,
        name: 'Monkey D. Luffy',
        imageUrl: '/characters/monkey-d-luffy.jpg',
        gender: 'Masculino',
        affiliation: 'Piratas do Chapéu de Palha',
        devilFruitType: 'Zoan Mítica',
        haki: ['Kenbunshoku', 'Busoshoku', 'Haoshoku'],
        bounty: 3_000_000_000,
        height: 174,
        originArc: 'Romance Dawn',
      },
      comparison: {
        gender: { status: 'correct' },
        affiliation: { status: 'correct' },
        devilFruit: { status: 'correct' },
        haki: { status: 'correct' },
        bounty: { status: 'correct', direction: 'equal' },
        height: { status: 'correct', direction: 'equal' },
        originArc: { status: 'correct', direction: 'equal' },
      },
    }

    const firstGuess: StoredGuess = {
      character: {
        id: 2,
        name: 'Nami',
        imageUrl: '/characters/nami.jpg',
        gender: 'Feminino',
        affiliation: 'Piratas do Chapéu de Palha',
        devilFruitType: null,
        haki: [],
        bounty: 366_000_000,
        height: 170,
        originArc: 'Orange Town',
      },
      comparison: {
        gender: { status: 'wrong' },
        affiliation: { status: 'correct' },
        devilFruit: { status: 'wrong' },
        haki: { status: 'partial' },
        bounty: { status: 'wrong', direction: 'higher' },
        height: { status: 'wrong', direction: 'higher' },
        originArc: { status: 'wrong', direction: 'lower' },
      },
    }

    const share = buildShareText('2026-12-16', [winningGuess, firstGuess])

    expect(share).toBe(
      'Onepiecedle — 16/12/2026\nAcertei em 2 tentativas! 🏴‍☠️\n\n🟥🟩🟥🟨🟥🟥🟥\n🟩🟩🟩🟩🟩🟩🟩',
    )
    expect(share).not.toContain('Luffy')
    expect(share).not.toContain('Nami')
  })
})
