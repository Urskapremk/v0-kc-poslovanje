// Christmas artwork runs on the Europe/Ljubljana calendar, every year:
// 1 December through 5 January inclusive. 6 January is the usual logo again.

export type LjubljanaDate = { year: number; month: number; day: number }

export function ljubljanaDate(now: Date): LjubljanaDate {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Ljubljana',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const bag: Record<string, string> = {}
  for (const part of parts) {
    if (part.type !== 'literal') bag[part.type] = part.value
  }
  return {
    year: Number(bag.year),
    month: Number(bag.month),
    day: Number(bag.day),
  }
}

export function isChristmasLogoSeason(now = new Date()): boolean {
  const { month, day } = ljubljanaDate(now)
  return month === 12 || (month === 1 && day <= 5)
}

// UTC instant of a civil date at 00:00 in Europe/Ljubljana.
export function ljubljanaMidnightUtc(year: number, month: number, day: number): Date {
  const guess = Date.UTC(year, month - 1, day, 0, 0, 0)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Ljubljana',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(guess))
  const bag: Record<string, string> = {}
  for (const part of parts) {
    if (part.type !== 'literal') bag[part.type] = part.value
  }
  let hour = Number(bag.hour)
  let extraDay = 0
  if (hour === 24) {
    hour = 0
    extraDay = 1
  }
  const asUtc = Date.UTC(
    Number(bag.year),
    Number(bag.month) - 1,
    Number(bag.day) + extraDay,
    hour,
    Number(bag.minute),
    Number(bag.second),
  )
  return new Date(guess - (asUtc - guess))
}

export function nextLogoChange(now = new Date()): Date {
  const { year, month, day } = ljubljanaDate(now)
  if (month === 12) return ljubljanaMidnightUtc(year + 1, 1, 6)
  if (month === 1 && day <= 5) return ljubljanaMidnightUtc(year, 1, 6)
  return ljubljanaMidnightUtc(year, 12, 1)
}

export function cacheSecondsUntilLogoChange(now = new Date()): number {
  const secs = Math.floor((nextLogoChange(now).getTime() - now.getTime()) / 1000)
  if (!Number.isFinite(secs) || secs < 1) return 1
  return secs
}
