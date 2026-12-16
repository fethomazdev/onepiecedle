export const APP_TIME_ZONE = 'America/Sao_Paulo'

const DATE_PARTS_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const DATE_TIME_PARTS_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: APP_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

function extractPart(parts: Intl.DateTimeFormatPart[], type: string): number {
  const match = parts.find(part => part.type === type)

  return Number(match?.value ?? '0')
}

export function getChallengeDateString(now: Date = new Date()): string {
  return DATE_PARTS_FORMATTER.format(now)
}

export function parseChallengeDateToUtc(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`)
}

export function subtractDays(dateStr: string, days: number): string {
  const date = parseChallengeDateToUtc(dateStr)

  date.setUTCDate(date.getUTCDate() - days)

  return date.toISOString().slice(0, 10)
}

function getTimeZoneOffsetMs(utcDate: Date): number {
  const parts = DATE_TIME_PARTS_FORMATTER.formatToParts(utcDate)
  const asUtc = Date.UTC(
    extractPart(parts, 'year'),
    extractPart(parts, 'month') - 1,
    extractPart(parts, 'day'),
    extractPart(parts, 'hour'),
    extractPart(parts, 'minute'),
    extractPart(parts, 'second'),
  )

  return asUtc - utcDate.getTime()
}

export function getNextResetIso(now: Date = new Date()): string {
  const todayStr = getChallengeDateString(now)
  const tomorrowStr = subtractDays(todayStr, -1)
  const [year, month, day] = tomorrowStr.split('-').map(Number)
  const nominalUtc = new Date(Date.UTC(year, month - 1, day, 0, 0, 0))
  const firstOffset = getTimeZoneOffsetMs(nominalUtc)
  const candidate = new Date(nominalUtc.getTime() - firstOffset)
  const verifiedOffset = getTimeZoneOffsetMs(candidate)

  return new Date(nominalUtc.getTime() - verifiedOffset).toISOString()
}

export function formatChallengeDatePtBr(dateStr: string): string {
  const [year, month, day] = dateStr.split('-')

  return `${day}/${month}/${year}`
}
