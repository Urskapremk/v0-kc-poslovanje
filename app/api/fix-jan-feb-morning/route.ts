import { NextResponse } from 'next/server'
import { and, eq, gte, lte } from 'drizzle-orm'
import { db } from '@/lib/db'
import { housekeepingSchedule } from '@/lib/db/schema'
import { housekeepingDay, housekeepingMonth } from '@/lib/housekeeping'

// One-shot: from 7 Jan 2027 through 28 Feb 2027 two housekeepers work
// mornings only. January 1–6 stay as stored. Christaline stays through 7 Jan.
// Other months are not rewritten. Mela is not added. Removed after live check.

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

function expectedJanuary(): Cell[] {
  return housekeepingMonth(2027, 1)
    .filter((e) => e.staffName !== 'Mela')
    .filter((e) => e.staffName !== 'Christaline' || e.date <= '2027-01-07')
    .map((e) => ({ date: e.date, staffName: e.staffName, shift: e.shift }))
}

function expectedFebruary(): Cell[] {
  return housekeepingMonth(2027, 2)
    .filter((e) => e.staffName === 'Eniki' || e.staffName === 'Felicia')
    .map((e) => ({ date: e.date, staffName: e.staffName, shift: e.shift }))
}

function matches(rows: Cell[], expected: Cell[]) {
  if (rows.length !== expected.length) return false
  const map = asMap(rows)
  return expected.every((e) => map.get(key(e.date, e.staffName)) === e.shift)
}

function januaryFirstSixOk(rows: Cell[]) {
  const first = rows.filter((r) => r.date <= '2027-01-06')
  const expected = expectedJanuary().filter((r) => r.date <= '2027-01-06')
  return matches(first, expected)
}

async function neighbours() {
  const december = await readMonth('2026-12-01', '2026-12-31')
  const march = await readMonth('2027-03-01', '2027-03-31')
  return {
    decemberCount: december.length,
    marchCount: march.length,
    decemberFirst: december.filter((r) => r.date === '2026-12-01'),
    marchFirst: march.filter((r) => r.date === '2027-03-01'),
    decemberHasMela: december.some((r) => r.staffName === 'Mela'),
    marchHasMela: march.some((r) => r.staffName === 'Mela'),
  }
}

async function upsert(cell: Cell, current: string | undefined) {
  if (current === cell.shift) return
  if (current) {
    await db
      .update(housekeepingSchedule)
      .set({ shift: cell.shift })
      .where(and(
        eq(housekeepingSchedule.date, cell.date),
        eq(housekeepingSchedule.staffName, cell.staffName),
      ))
    return
  }
  await db.insert(housekeepingSchedule).values({
    id: `hk-${cell.date}-${cell.staffName}-${Math.random().toString(36).slice(2, 8)}`,
    date: cell.date,
    staffName: cell.staffName,
    shift: cell.shift,
  })
}

export async function GET() {
  const january = await readMonth('2027-01-01', '2027-01-31')
  const february = await readMonth('2027-02-01', '2027-02-28')
  return NextResponse.json({
    january,
    february,
    januaryNext: matches(january, expectedJanuary()),
    februaryNext: matches(february, expectedFebruary()),
    firstSixOk: januaryFirstSixOk(january),
    neighbours: await neighbours(),
    day6: housekeepingDay('2027-01-06'),
    day7: housekeepingDay('2027-01-07'),
    day8: housekeepingDay('2027-01-08'),
    feb1: housekeepingDay('2027-02-01'),
    mar1: housekeepingDay('2027-03-01'),
  })
}

export async function POST() {
  const januaryBefore = await readMonth('2027-01-01', '2027-01-31')
  const februaryBefore = await readMonth('2027-02-01', '2027-02-28')
  const neighboursBefore = await neighbours()
  const januaryTarget = expectedJanuary()
  const februaryTarget = expectedFebruary()

  if (matches(januaryBefore, januaryTarget) && matches(februaryBefore, februaryTarget)) {
    return NextResponse.json({
      ok: true,
      already: true,
      january: januaryBefore,
      february: februaryBefore,
      neighbours: neighboursBefore,
    })
  }

  if (!januaryFirstSixOk(januaryBefore)) {
    return NextResponse.json({
      ok: false,
      error: 'January 1-6 no longer matches the stored rota',
      january: januaryBefore,
    }, { status: 409 })
  }

  if (januaryBefore.some((r) => r.staffName === 'Mela') || februaryBefore.some((r) => r.staffName === 'Mela')) {
    return NextResponse.json({ ok: false, error: 'Mela is on January or February 2027' }, { status: 409 })
  }

  if (februaryBefore.length > 0 && !matches(februaryBefore, februaryTarget)) {
    const unexpected = februaryBefore.some((r) => r.staffName !== 'Eniki' && r.staffName !== 'Felicia')
    if (unexpected) {
      return NextResponse.json({
        ok: false,
        error: 'February 2027 already has unexpected rows',
        february: februaryBefore,
      }, { status: 409 })
    }
  }

  const januaryMap = asMap(januaryBefore)
  for (const cell of januaryTarget) {
    if (cell.date < '2027-01-07') continue
    await upsert(cell, januaryMap.get(key(cell.date, cell.staffName)))
  }

  await db
    .delete(housekeepingSchedule)
    .where(and(
      gte(housekeepingSchedule.date, '2027-01-08'),
      lte(housekeepingSchedule.date, '2027-01-31'),
      eq(housekeepingSchedule.staffName, 'Christaline'),
    ))

  if (februaryBefore.length > 0 && !matches(februaryBefore, februaryTarget)) {
    await db
      .delete(housekeepingSchedule)
      .where(and(
        gte(housekeepingSchedule.date, '2027-02-01'),
        lte(housekeepingSchedule.date, '2027-02-28'),
      ))
  }

  const februaryNow = await readMonth('2027-02-01', '2027-02-28')
  const februaryMap = asMap(februaryNow)
  for (const cell of februaryTarget) {
    await upsert(cell, februaryMap.get(key(cell.date, cell.staffName)))
  }

  const january = await readMonth('2027-01-01', '2027-01-31')
  const february = await readMonth('2027-02-01', '2027-02-28')
  const neighboursAfter = await neighbours()
  const neighboursUnchanged =
    neighboursBefore.decemberCount === neighboursAfter.decemberCount &&
    neighboursBefore.marchCount === neighboursAfter.marchCount &&
    JSON.stringify(neighboursBefore.decemberFirst) === JSON.stringify(neighboursAfter.decemberFirst) &&
    JSON.stringify(neighboursBefore.marchFirst) === JSON.stringify(neighboursAfter.marchFirst)

  return NextResponse.json({
    ok: matches(january, januaryTarget) && matches(february, februaryTarget) && neighboursUnchanged,
    january,
    february,
    neighboursBefore,
    neighboursAfter,
    day7: housekeepingDay('2027-01-07'),
    day8: housekeepingDay('2027-01-08'),
    feb1: housekeepingDay('2027-02-01'),
  })
}
