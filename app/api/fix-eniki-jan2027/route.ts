import { NextResponse } from 'next/server'
import { and, eq, gte, lte } from 'drizzle-orm'
import { db } from '@/lib/db'
import { housekeepingSchedule } from '@/lib/db/schema'
import { housekeepingDay, housekeepingMonth, type Shift } from '@/lib/housekeeping'

// One-shot: Eniki works 1 January 2027. Rewrites only that stored month so
// morning and afternoon coverage and the 6-on / 1-off days stay in place.
// Other months are not touched. Mela is not added. Removed after the live
// January 2027 table shows the new rota.

const START = '2027-01-01'
const END = '2027-01-31'
const STAFF = ['Eniki', 'Felicia', 'Christaline'] as const

type Cell = { date: string; staffName: string; shift: string }

function ymd(value: unknown): string {
  if (typeof value === 'string') return value.slice(0, 10)
  if (value instanceof Date) {
    const y = value.getFullYear()
    const m = String(value.getMonth() + 1).padStart(2, '0')
    const d = String(value.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  return String(value).slice(0, 10)
}

function key(date: string, staffName: string) {
  return `${date}|${staffName}`
}

async function readMonth(start: string, end: string): Promise<Cell[]> {
  const rows = await db
    .select()
    .from(housekeepingSchedule)
    .where(and(gte(housekeepingSchedule.date, start), lte(housekeepingSchedule.date, end)))
  return rows
    .map((r) => ({
      date: ymd(r.date),
      staffName: r.staffName,
      shift: r.shift,
    }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.staffName.localeCompare(b.staffName))
}

function asMap(rows: Cell[]) {
  const map = new Map<string, string>()
  for (const row of rows) map.set(key(row.date, row.staffName), row.shift)
  return map
}

function expectedOld(): Cell[] {
  const cells: Cell[] = []
  for (let d = 1; d <= 31; d++) {
    const date = `2027-01-${String(d).padStart(2, '0')}`
    const day = d
    const dayIndex = day - 1
    const pos = dayIndex % 7
    const weekIndex = Math.floor(dayIndex / 7)
    const enikiMorning = weekIndex % 2 === 0
    const morningMain = enikiMorning ? 'Eniki' : 'Felicia'
    const afternoonMain = enikiMorning ? 'Felicia' : 'Eniki'
    const off = pos === 0 ? 'Eniki' : pos === 3 ? 'Felicia' : pos === 6 ? 'Christaline' : null
    const plan: Record<string, Shift> = { Eniki: 'OFF', Felicia: 'OFF', Christaline: 'OFF' }
    if (off === 'Christaline') {
      plan[morningMain] = 'MORNING'
      plan[afternoonMain] = 'AFTERNOON'
    } else if (off === afternoonMain) {
      plan.Christaline = 'MORNING'
      plan[morningMain] = 'AFTERNOON'
    } else if (off === morningMain) {
      plan.Christaline = 'MORNING'
      plan[afternoonMain] = 'AFTERNOON'
    } else {
      plan[morningMain] = 'MORNING'
      plan.Christaline = 'MORNING'
      plan[afternoonMain] = 'AFTERNOON'
    }
    for (const staffName of STAFF) cells.push({ date, staffName, shift: plan[staffName] })
  }
  return cells
}

function expectedNew(): Cell[] {
  return housekeepingMonth(2027, 1).filter((e) => STAFF.includes(e.staffName as (typeof STAFF)[number]))
}

function matches(rows: Cell[], expected: Cell[]) {
  if (rows.length !== expected.length) return false
  const map = asMap(rows)
  return expected.every((e) => map.get(key(e.date, e.staffName)) === e.shift)
}

async function neighbourDump() {
  const december = await readMonth('2026-12-01', '2026-12-31')
  const february = await readMonth('2027-02-01', '2027-02-28')
  return {
    decemberCount: december.length,
    februaryCount: february.length,
    decemberFirst: december.filter((r) => r.date === '2026-12-01'),
    februaryFirst: february.filter((r) => r.date === '2027-02-01'),
    decemberHasMela: december.some((r) => r.staffName === 'Mela'),
    februaryHasMela: february.some((r) => r.staffName === 'Mela'),
  }
}

export async function GET() {
  const january = await readMonth(START, END)
  return NextResponse.json({
    january,
    old: matches(january, expectedOld()),
    next: matches(january, expectedNew()),
    neighbours: await neighbourDump(),
  })
}

export async function POST() {
  const before = await readMonth(START, END)
  const neighboursBefore = await neighbourDump()
  const target = expectedNew()

  if (matches(before, target)) {
    return NextResponse.json({
      ok: true,
      already: true,
      january: before,
      neighbours: neighboursBefore,
    })
  }

  if (!matches(before, expectedOld())) {
    return NextResponse.json({
      ok: false,
      error: 'January 2027 no longer matches the stored rota',
      january: before,
    }, { status: 409 })
  }

  if (before.some((r) => r.staffName === 'Mela')) {
    return NextResponse.json({ ok: false, error: 'Mela is on January 2027' }, { status: 409 })
  }

  const beforeMap = asMap(before)
  for (const cell of target) {
    const current = beforeMap.get(key(cell.date, cell.staffName))
    if (current === cell.shift) continue
    await db
      .update(housekeepingSchedule)
      .set({ shift: cell.shift })
      .where(and(
        eq(housekeepingSchedule.date, cell.date),
        eq(housekeepingSchedule.staffName, cell.staffName),
      ))
  }

  const after = await readMonth(START, END)
  const neighboursAfter = await neighbourDump()
  const neighboursUnchanged =
    neighboursBefore.decemberCount === neighboursAfter.decemberCount &&
    neighboursBefore.februaryCount === neighboursAfter.februaryCount &&
    JSON.stringify(neighboursBefore.decemberFirst) === JSON.stringify(neighboursAfter.decemberFirst) &&
    JSON.stringify(neighboursBefore.februaryFirst) === JSON.stringify(neighboursAfter.februaryFirst)

  return NextResponse.json({
    ok: matches(after, target) && neighboursUnchanged && !after.some((r) => r.staffName === 'Mela'),
    january: after,
    neighboursBefore,
    neighboursAfter,
    day1: housekeepingDay('2027-01-01'),
  })
}
