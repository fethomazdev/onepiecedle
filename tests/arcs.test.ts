import { ARCS, getArcIndex, isValidArc, mapChapterToArc } from '@/lib/arcs'
import { describe, expect, it } from 'vitest'

describe('arcs catalog', () => {
  it('contains no duplicate arc names including Impel Down', () => {
    const uniqueArcs = new Set(ARCS)

    expect(uniqueArcs.size).toBe(ARCS.length)
    expect(ARCS.filter(arc => arc === 'Impel Down')).toHaveLength(1)
  })

  it('orders major arcs chronologically from Romance Dawn to Elbaf', () => {
    expect(getArcIndex('Romance Dawn')).toBe(0)
    expect(getArcIndex('Impel Down')).toBeLessThan(getArcIndex('Marineford'))
    expect(getArcIndex('País de Wano')).toBeLessThan(getArcIndex('Egghead'))
    expect(getArcIndex('Egghead')).toBeLessThan(getArcIndex('Elbaf'))
    expect(getArcIndex('Arco Inexistente')).toBe(-1)
  })

  it('validates arc names and maps manga chapters accurately', () => {
    expect(isValidArc('Egghead')).toBe(true)
    expect(isValidArc('Filler Aleatório')).toBe(false)

    expect(mapChapterToArc(1)).toBe('Romance Dawn')
    expect(mapChapterToArc(525)).toBe('Impel Down')
    expect(mapChapterToArc(909)).toBe('País de Wano')
    expect(mapChapterToArc(1058)).toBe('Egghead')
    expect(mapChapterToArc(1130)).toBe('Elbaf')
    expect(mapChapterToArc(0)).toBeNull()
    expect(mapChapterToArc(-5)).toBeNull()
  })
})
