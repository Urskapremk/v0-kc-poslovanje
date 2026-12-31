import { NextResponse } from 'next/server'
import { and, eq, gte, lte } from 'drizzle-orm'
import { db } from '@/lib/db'
import { housekeepingSchedule } from '@/lib/db/schema'

// One-shot: on 4 Jan 2027 Felicia works the afternoon and is not off.
// Only that cell changes. Other days and months stay as stored.
// Removed after the live check.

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

function dayCells(rows: Cell[], date: string) {
  return rows.filter((r) => r.date === date)
}

function cell(rows: Cell[], date: string, staffName: string) {
  return rows.find((r) => r.date === date && r.staffName === staffName)
}

async function snapshot() {
  const january = await readMonth('2027-01-01', '2027-01-31')
  const december = await readMonth('2026-12-01', '2026-12-31')
  const february = await readMonth('2027-02-01', '2027-02-28')
  return {
    january,
    day4: dayCells(january, '2027-01-04'),
    decemberCount: december.length,
    februaryCount: february.length,
    decemberFirst: december.filter((r) => r.date === '2026-12-01'),
    februaryFirst: february.filter((r) => r.date === '2027-02-01'),
    januaryHasMela: january.some((r) => r.staffName === 'Mela'),
  }
}

export async function GET() {
  return NextResponse.json(await snapshot())
}

export async function POST() {
  const before = await snapshot()
  const felicia = cell(before.january, '2027-01-04', 'Felicia')
  const eniki = cell(before.january, '2027-01-04', 'Eniki')
  const christaline = cell(before.january, '2027-01-04', 'Christaline')

  if (before.januaryHasMela) {
    return NextResponse.json({ ok: false, error: 'Mela is on January 2027', before }, { status: 409 })
  }
  if (!eniki || eniki.shift !== 'AFTERNOON' || !christaline || christaline.shift !== 'MORNING') {
    return NextResponse.json({
      ok: false,
      error: '4 January morning coverage is not the stored rota',
      day4: before.day4,
    }, { status: 409 })
  }
  if (!felicia) {
    return NextResponse.json({ ok: false, error: 'Felicia has no 4 January cell', day4: before.day4 }, { status: 409 })
  }
  if (felicia.shift === 'AFTERNOON') {
    return NextResponse.json({ ok: true, already: true, ...before })
  }
  if (felicia.shift !== 'OFF') {
    return NextResponse.json({
      ok: false,
      error: 'Felicia 4 January is not the stored off cell',
      day4: before.day4,
    }, { status: 409 })
  }

  await db
    .update(housekeepingSchedule)
    .set({ shift: 'AFTERNOON' })
    .where(and(
      eq(housekeepingSchedule.date, '2027-01-04'),
      eq(housekeepingSchedule.staffName, 'Felicia'),
    ))

  const after = await snapshot()
  const othersUnchanged =
    JSON.stringify(before.january.filter((r) => !(r.date === '2027-01-04' && r.staffName === 'Felicia'))) ===
    JSON.stringify(after.january.filter((r) => !(r.date === '2027-01-04' && r.staffName === 'Felicia')))
  const neighboursUnchanged =
    before.decemberCount === after.decemberCount &&
    before.februaryCount === after.februaryCount &&
    JSON.stringify(before.decemberFirst) === JSON.stringify(after.decemberFirst) &&
    JSON.stringify(before.februaryFirst) === JSON.stringify(after.februaryFirst)
  const feliciaAfter = cell(after.january, '2027-01-04', 'Felicia')

  return NextResponse.json({
    ok: feliciaAfter?.shift === 'AFTERNOON' && othersUnchanged && neighboursUnchanged,
    beforeDay4: before.day4,
    afterDay4: after.day4,
    othersUnchanged,
    neighboursUnchanged,
    decemberCount: after.decemberCount,
    februaryCount: after.februaryCount,
  })
}
