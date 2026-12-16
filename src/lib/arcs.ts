export interface ArcChapterRange {
  name: string
  startChapter: number
  endChapter: number
}

export const ARC_CHAPTER_RANGES: readonly ArcChapterRange[] = [
  { name: 'Romance Dawn', startChapter: 1, endChapter: 7 },
  { name: 'Orange Town', startChapter: 8, endChapter: 21 },
  { name: 'Vila Syrup', startChapter: 22, endChapter: 41 },
  { name: 'Baratie', startChapter: 42, endChapter: 68 },
  { name: 'Arlong Park', startChapter: 69, endChapter: 95 },
  { name: 'Loguetown', startChapter: 96, endChapter: 100 },
  { name: 'Reverse Mountain', startChapter: 101, endChapter: 105 },
  { name: 'Whiskey Peak', startChapter: 106, endChapter: 114 },
  { name: 'Little Garden', startChapter: 115, endChapter: 129 },
  { name: 'Ilha Drum', startChapter: 130, endChapter: 154 },
  { name: 'Arabasta', startChapter: 155, endChapter: 217 },
  { name: 'Jaya', startChapter: 218, endChapter: 236 },
  { name: 'Skypiea', startChapter: 237, endChapter: 302 },
  { name: 'Long Ring Long Land', startChapter: 303, endChapter: 321 },
  { name: 'Water 7', startChapter: 322, endChapter: 374 },
  { name: 'Enies Lobby', startChapter: 375, endChapter: 430 },
  { name: 'Pós-Enies Lobby', startChapter: 431, endChapter: 441 },
  { name: 'Thriller Bark', startChapter: 442, endChapter: 489 },
  { name: 'Arquipélago Sabaody', startChapter: 490, endChapter: 513 },
  { name: 'Amazon Lily', startChapter: 514, endChapter: 524 },
  { name: 'Impel Down', startChapter: 525, endChapter: 549 },
  { name: 'Marineford', startChapter: 550, endChapter: 580 },
  { name: 'Pós-Marineford', startChapter: 581, endChapter: 597 },
  { name: 'Retorno a Sabaody', startChapter: 598, endChapter: 602 },
  { name: 'Ilha dos Tritões', startChapter: 603, endChapter: 653 },
  { name: 'Punk Hazard', startChapter: 654, endChapter: 699 },
  { name: 'Dressrosa', startChapter: 700, endChapter: 801 },
  { name: 'Zou', startChapter: 802, endChapter: 824 },
  { name: 'Whole Cake', startChapter: 825, endChapter: 902 },
  { name: 'Levely', startChapter: 903, endChapter: 908 },
  { name: 'País de Wano', startChapter: 909, endChapter: 1057 },
  { name: 'Egghead', startChapter: 1058, endChapter: 1125 },
  { name: 'Elbaf', startChapter: 1126, endChapter: Number.POSITIVE_INFINITY },
]

export const ARCS: readonly string[] = ARC_CHAPTER_RANGES.map(arc => arc.name)

const ARC_INDEX_MAP = new Map<string, number>(
  ARCS.map((arc, index) => [arc, index]),
)

export function getArcIndex(arc: string): number {
  return ARC_INDEX_MAP.get(arc) ?? -1
}

export function isValidArc(arc: string): boolean {
  return ARC_INDEX_MAP.has(arc)
}

export function mapChapterToArc(chapter: number): string | null {
  if (!Number.isInteger(chapter) || chapter < 1) {
    return null
  }

  const found = ARC_CHAPTER_RANGES.find(
    arc => chapter >= arc.startChapter && chapter <= arc.endChapter,
  )

  return found ? found.name : null
}
