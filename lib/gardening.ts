// Shared constants & types for the GARDENERS schedule (DRAFT / osnutek).
// NOTE: This file must NOT contain 'use server' — it exports constants and a
// pure function used by the client component.

export const GARDENERS = ['Hijaldo', 'Velo', 'Maxim', 'Francelj', 'KD'] as const
export type Gardener = (typeof GARDENERS)[number]

// 4 real work posts + reserve (standby) + off
export type GardenPost = 'BEACH_AM' | 'BEACH_PM' | 'GARDEN_AM' | 'GARDEN_PM' | 'RESERVE' | 'OFF'

// Slovenian labels (on-screen, for the manager)
export const POST_LABELS: Record<GardenPost, string> = {
  BEACH_AM: 'Plaža 06-12:30',
  BEACH_PM: 'Plaža 12:30-19',
  GARDEN_AM: 'Vrt 07-13:30',
  GARDEN_PM: 'Vrt 12:30-19',
  RESERVE: 'Rezerva',
  OFF: 'Prosto',
}

// French labels (printed sheets — gardeners read French)
export const POST_LABELS_FR: Record<GardenPost, string> = {
  BEACH_AM: 'Plage 6h-12h30',
  BEACH_PM: 'Plage 12h30-19h',
  GARDEN_AM: 'Jardin 7h-13h30',
  GARDEN_PM: 'Jardin 12h30-19h',
  RESERVE: 'Réserve',
  OFF: 'Repos',
}

// The 4 real fillable posts (reserve is handled separately).
const POSTS4: GardenPost[] = ['BEACH_AM', 'BEACH_PM', 'GARDEN_AM', 'GARDEN_PM']
const isGarden = (p: GardenPost) => p === 'GARDEN_AM' || p === 'GARDEN_PM'

// Who may ever be the weekly RESERVE. Only KD is ever reserve — Hijaldo,
// Velo, Maxim and Francelj ALWAYS work a real post. KD is new and only works
// in the GARDEN, never on the beach; when he covers for someone who is off, he
// takes a garden post and the gardener from that garden post moves to the beach.
function reserveForWeek(_weekIndex: number): Gardener {
  return 'KD'
}

// KD was off the rota on 1–6 December 2026 and starts again on the 7th.
// The other four keep the December pattern; he is added beside them.
export const KD_BACK_ON = '2026-12-07'

export function kdOnRota(date: string): boolean {
  return date < '2026-12-01' || date >= KD_BACK_ON
}

// From December 2026 the other four keep the pattern used while KD was away.
function fourPersonBase(year: number, month: number): boolean {
  return year > 2026 || (year === 2026 && month >= 12)
}

export function gardenersForMonth(year: number, month: number): Gardener[] {
  const start = `${year}-${String(month).padStart(2, '0')}-01`
  const last = new Date(year, month, 0).getDate()
  const end = `${year}-${String(month).padStart(2, '0')}-${String(last).padStart(2, '0')}`
  // Listed when the month has any day he works. December 2026 does (from the 7th).
  const anyDay = start < '2026-12-01' || end >= KD_BACK_ON
  return anyDay ? [...GARDENERS] : GARDENERS.filter((g) => g !== 'KD')
}

export const HOURS_PER_POST = 6.5

// From 7 January 2027 through 31 January 2027 gardeners work on the garden
// 07:00-12:00 and 14:00-17:00. Sundays in that span are free.
export const GARDEN_JAN_SPLIT_FROM = '2027-01-07'
export const GARDEN_JAN_SPLIT_TO = '2027-01-31'
export const GARDEN_JAN_SPLIT_HOURS = 8
export const GARDEN_JAN_SPLIT_LABEL = 'Vrt 07-12 / 14-17'
export const GARDEN_JAN_SPLIT_LABEL_FR = 'Jardin 7h-12h / 14h-17h'
// KD always works 07:00-15:00.
export const KD_JAN_LABEL = 'Vrt 07-15'
export const KD_JAN_LABEL_FR = 'Jardin 7h-15h'
export const KD_JAN_HOURS = 8

export function isGardenJanuarySplit(date: string): boolean {
  return date >= GARDEN_JAN_SPLIT_FROM && date <= GARDEN_JAN_SPLIT_TO
}

function isSundayIso(date: string): boolean {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day).getDay() === 0
}

export function gardenPostLabel(
  post: GardenPost,
  date: string,
  lang: 'sl' | 'fr' = 'sl',
  name?: string,
): string {
  if (isGardenJanuarySplit(date) && post !== 'OFF') {
    if (name === 'KD') return lang === 'fr' ? KD_JAN_LABEL_FR : KD_JAN_LABEL
    return lang === 'fr' ? GARDEN_JAN_SPLIT_LABEL_FR : GARDEN_JAN_SPLIT_LABEL
  }
  return lang === 'fr' ? POST_LABELS_FR[post] : POST_LABELS[post]
}

// Hours per worked post. All four posts now run 6.5h:
// beach AM 06:00-12:30, beach PM 12:30-19:00, garden AM 07:00-13:30, garden PM 12:30-19:00.
// January 2027 from the 7th: 07:00-12:00 and 14:00-17:00 = 8h. KD 07:00-15:00 = 8h.
export function hoursForPost(_post: GardenPost, date?: string, name?: string): number {
  if (date && isGardenJanuarySplit(date)) return name === 'KD' ? KD_JAN_HOURS : GARDEN_JAN_SPLIT_HOURS
  return HOURS_PER_POST
}

export type DaySchedule = { date: string; assignments: Record<string, GardenPost> }

/**
 * Generates a gardener schedule for the given month.
 *
 * Rules implemented:
 *  - 5 gardeners, each works 6 days and is OFF on the 7th (days off staggered
 *    so never more than one is off on the same day).
 *  - WEEKLY ROTATION: each week a gardener keeps the same base post, and the
 *    posts rotate between gardeners from week to week.
 *  - There are 4 real posts (beach AM/PM, garden AM/PM). The 5th gardener is the
 *    weekly RESERVE who covers the post of whoever is off that day, so all 4
 *    posts are always filled (no empty post).
 */
export function generateGardenerSchedule(year: number, month: number): DaySchedule[] {
  const lastDay = new Date(year, month, 0).getDate()
  const result: DaySchedule[] = []

  const usesFixedPattern = year > 2026 || (year === 2026 && month >= 10)
  const withoutKd = fourPersonBase(year, month)

  for (let day = 1; day <= lastDay; day++) {
    const dayIndex = day - 1
    const weekIndex = Math.floor(dayIndex / 7)

    // From December 2026 the other four stay on this pattern: Maxim on garden
    // AM, Hijaldo on garden PM, Francelj and Velo swap beach weekly. A beach
    // day off is covered by Maxim; a garden day off leaves that garden post
    // empty. KD is added from 7 December on garden morning and does not move them.
    if (withoutKd) {
      const assignments: Record<string, GardenPost> = {
        Hijaldo: 'GARDEN_PM',
        Maxim: 'GARDEN_AM',
        Francelj: weekIndex % 2 === 0 ? 'BEACH_AM' : 'BEACH_PM',
        Velo: weekIndex % 2 === 0 ? 'BEACH_PM' : 'BEACH_AM',
      }
      const offOrder: Gardener[] = ['Hijaldo', 'Francelj', 'Velo', 'Maxim']
      const offMod = dayIndex % 7
      const offGardener = offMod < offOrder.length ? offOrder[offMod] : null
      if (offGardener) {
        const vacated = assignments[offGardener]
        assignments[offGardener] = 'OFF'
        if (!isGarden(vacated)) assignments.Maxim = vacated
      }
      const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      if (date >= KD_BACK_ON) {
        // Same free day as the five-person rota (Hijaldo, Francelj, KD, …).
        assignments.KD = dayIndex % 7 === 2 ? 'OFF' : 'GARDEN_AM'
      }
      result.push({ date, assignments })
      continue
    }

    // From October 2026: Hijaldo always garden PM, KD always garden AM,
    // Francelj and Velo swap beach AM/PM weekly, Maxim covers whoever is off.
    if (usesFixedPattern) {
      const base: Record<string, GardenPost> = {
        Hijaldo: 'GARDEN_PM',
        KD: 'GARDEN_AM',
        Francelj: weekIndex % 2 === 0 ? 'BEACH_AM' : 'BEACH_PM',
        Velo: weekIndex % 2 === 0 ? 'BEACH_PM' : 'BEACH_AM',
        Maxim: 'GARDEN_AM',
      }
      const offOrder: Gardener[] = ['Hijaldo', 'Francelj', 'KD', 'Velo', 'Maxim']
      const offMod = dayIndex % 7
      const offGardener = offMod < offOrder.length ? offOrder[offMod] : null
      const assignments: Record<string, GardenPost> = { ...base }
      if (offGardener) {
        assignments[offGardener] = 'OFF'
        if (offGardener !== 'Maxim') assignments.Maxim = base[offGardener]
      }
      const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      result.push({ date, assignments })
      continue
    }
    const offMod = dayIndex % 7 // 0..6 ; 0..4 => that gardener off, 5/6 => nobody off

    // The weekly reserve is ALWAYS KD. The other four gardeners rotate
    // across the 4 real posts each week.
    const reserveGardener = reserveForWeek(weekIndex)
    const workers = GARDENERS.filter((g) => g !== reserveGardener)

    // Assign each non-reserve gardener a real post; rotate weekly.
    const basePost: Record<string, GardenPost> = {}
    workers.forEach((g, i) => {
      basePost[g] = POSTS4[(i + weekIndex) % POSTS4.length]
    })
    basePost[reserveGardener] = 'RESERVE'

    const offIdx = offMod < GARDENERS.length ? offMod : -1
    const offGardener = offIdx >= 0 ? GARDENERS[offIdx] : null

    const assignments: Record<string, GardenPost> = {}
    GARDENERS.forEach((g) => {
      assignments[g] = g === offGardener ? 'OFF' : basePost[g]
    })

    // KD covers for whoever is off (he is the reserve). But KD is new and
    // only works in the GARDEN, never on the beach.
    if (offGardener && offGardener !== reserveGardener) {
      const vacated = basePost[offGardener]
      if (isGarden(vacated)) {
        // Off gardener was in the garden → KD simply takes that garden post.
        assignments[reserveGardener] = vacated
      } else {
        // Off gardener was on the beach → KD takes a garden post, and the
        // gardener currently on that garden post moves to the vacated beach post.
        const gardenPost: GardenPost = 'GARDEN_AM'
        const swapGardener = GARDENERS.find(
          (g) => g !== offGardener && g !== reserveGardener && assignments[g] === gardenPost,
        )
        if (swapGardener) {
          assignments[reserveGardener] = gardenPost
          assignments[swapGardener] = vacated
        } else {
          // Fallback (should not happen): keep all posts covered.
          assignments[reserveGardener] = vacated
        }
      }
    }

    // When KD is NOT covering anyone (nobody is off that day) he stays as
    // reserve. Per the rule, a reserve KD is shown working in the GARDEN in
    // the morning (07-13) even if another gardener is already there.
    if (assignments[reserveGardener] === 'RESERVE') {
      assignments[reserveGardener] = 'GARDEN_AM'
    }

    const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    result.push({ date, assignments })
  }

  return applyGardenJanuary2027(result)
}

// Overlay January 2027 from the 7th: every gardener still on the generated
// rota works the garden split day, and Sundays are free. Days 1–6 stay as
// generated. Staff end dates and stored leave stay in the schedule UI.
function applyGardenJanuary2027(days: DaySchedule[]): DaySchedule[] {
  return days.map((day) => {
    if (!isGardenJanuarySplit(day.date)) return day
    const sunday = isSundayIso(day.date)
    const assignments: Record<string, GardenPost> = { ...day.assignments }
    for (const name of Object.keys(assignments)) {
      assignments[name] = sunday ? 'OFF' : 'GARDEN_AM'
    }
    return { date: day.date, assignments }
  })
}

/** Counts worked posts (each = 6h) and reserve days per gardener. */
export function computeGardenerStats(schedule: DaySchedule[]) {
  const stats: Record<string, { shifts: number; hours: number; reserve: number }> = {}
  for (const g of GARDENERS) stats[g] = { shifts: 0, hours: 0, reserve: 0 }
  for (const day of schedule) {
    for (const g of GARDENERS) {
      const post = day.assignments[g]
      if (post === 'RESERVE') stats[g].reserve += 1
      else if (post && post !== 'OFF') {
        stats[g].shifts += 1
        stats[g].hours += hoursForPost(post, day.date, g)
      }
    }
  }
  return stats
}
