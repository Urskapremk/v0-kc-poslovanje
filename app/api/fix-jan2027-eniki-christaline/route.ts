import { NextResponse } from 'next/server'
import { and, eq, gte, lte, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { housekeepingSchedule } from '@/lib/db/schema'
import { CHRISTALINE_LEFT_FROM, housekeepingDay, housekeepingMonth, type Shift } from '@/lib/housekeeping'

// One-shot: Eniki works 1–6 January 2027, then is off. Christaline works
// through 7 January 2027 and is then removed from later days. Other months
// stay as stored. Mela is not added. Removed after the live table shows this.

const START = '2027-01-01'
const END = '2027-01-31'
const LAST_CHRISTALINE = '2027-01-07'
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

function expectedCurrent(): Cell[] {
  const cells: Cell[] = []
  for (let d = 1; d <= 31; d++) {
    const date = `2027-01-${String(d).padStart(2, '0')}`
    const dayIndex = d - 1
    const pos = dayIndex % 7
    const weekIndex = Math.floor(dayIndex / 7)
    const enikiMorning = weekIndex % 2 === 0
    const morningMain = enikiMorning ? 'Eniki' : 'Felicia'
    const afternoonMain = enikiMorning ? 'Felicia' : 'Eniki'
    const off = pos === 1 ? 'Eniki' : pos === 3 ? 'Felicia' : pos === 6 ? 'Christaline' : null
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
  return housekeepingMonth(2027, 1)
    .filter((e) => e.staffName !== 'Mela')
    .filter((e) => e.staffName !== 'Christaline' || e.date <= LAST_CHRISTALINE)
    .map((e) => ({ date: e.date, staffName: e.staffName, shift: e.shift }))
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
    decemberLast: december.filter((r) => r.date === '2026-12-31'),
    februaryFirst: february.filter((r) => r.date === '2027-02-01'),
    decemberHasMela: december.some((r) => r.staffName === 'Mela'),
    februaryHasMela: february.some((r) => r.staffName === 'Mela'),
    decemberHasChristaline: december.some((r) => r.staffName === 'Christaline'),
  }
}

async function christalineStaff() {
  const rows = await db.execute(sql`
    SELECT id, "staffName", "endDate", active
    FROM staff_members
    WHERE "staffName" ILIKE '%Christaline%'
  `)
  return rows.rows.map((row) => ({
    id: String(row.id ?? ''),
    staffName: String(row.staffName ?? ''),
    endDate: row.endDate == null ? null : String(row.endDate).slice(0, 10),
    active: row.active,
  }))
}

export async function GET() {
  const january = await readMonth(START, END)
  return NextResponse.json({
    january,
    current: matches(january, expectedCurrent()),
    next: matches(january, expectedNew()),
    neighbours: await neighbourDump(),
    christaline: await christalineStaff(),
    day1: housekeepingDay('2027-01-01'),
    day2: housekeepingDay('2027-01-02'),
    day7: housekeepingDay('2027-01-07'),
    day8: housekeepingDay('2027-01-08'),
  })
}

export async function POST() {
  const before = await readMonth(START, END)
  const neighboursBefore = await neighbourDump()
  const staffBefore = await christalineStaff()
  const target = expectedNew()

  if (matches(before, target) && staffBefore.some((s) => s.endDate === CHRISTALINE_LEFT_FROM)) {
    return NextResponse.json({
      ok: true,
      already: true,
      january: before,
      neighbours: neighboursBefore,
      christaline: staffBefore,
    })
  }

  if (!matches(before, expectedCurrent()) && !matches(before, target)) {
    return NextResponse.json({
      ok: false,
      error: 'January 2027 no longer matches the stored rota',
      january: before,
    }, { status: 409 })
  }

  if (before.some((r) => r.staffName === 'Mela')) {
    return NextResponse.json({ ok: false, error: 'Mela is on January 2027' }, { status: 409 })
  }

  if (staffBefore.length !== 1) {
    return NextResponse.json({ ok: false, error: 'Christaline staff row is not unique', staffBefore }, { status: 409 })
  }

  const beforeMap = asMap(before)
  for (const cell of target) {
    const current = beforeMap.get(key(cell.date, cell.staffName))
    if (current === cell.shift) continue
    if (current) {
      await db
        .update(housekeepingSchedule)
        .set({ shift: cell.shift })
        .where(and(
          eq(housekeepingSchedule.date, cell.date),
          eq(housekeepingSchedule.staffName, cell.staffName),
        ))
    } else {
      await db.insert(housekeepingSchedule).values({
        id: `hk-${cell.date}-${cell.staffName}-${Math.random().toString(36).slice(2, 8)}`,
        date: cell.date,
        staffName: cell.staffName,
        shift: cell.shift,
      })
    }
  }

  await db
    .delete(housekeepingSchedule)
    .where(and(
      gte(housekeepingSchedule.date, CHRISTALINE_LEFT_FROM),
      lte(housekeepingSchedule.date, END),
      eq(housekeepingSchedule.staffName, 'Christaline'),
    ))

  await db.execute(sql`
    UPDATE staff_members
    SET "endDate" = ${CHRISTALINE_LEFT_FROM}
    WHERE id = ${staffBefore[0].id}
  `)

  const after = await readMonth(START, END)
  const neighboursAfter = await neighbourDump()
  const staffAfter = await christalineStaff()
  const neighboursUnchanged =
    neighboursBefore.decemberCount === neighboursAfter.decemberCount &&
    neighboursBefore.februaryCount === neighboursAfter.februaryCount &&
    JSON.stringify(neighboursBefore.decemberFirst) === JSON.stringify(neighboursAfter.decemberFirst) &&
    JSON.stringify(neighboursBefore.decemberLast) === JSON.stringify(neighboursAfter.decemberLast) &&
    JSON.stringify(neighboursBefore.februaryFirst) === JSON.stringify(neighboursAfter.februaryFirst)

  const christalineGoneAfter =
    !after.some((r) => r.staffName === 'Christaline' && r.date >= CHRISTALINE_LEFT_FROM) &&
    after.some((r) => r.staffName === 'Christaline' && r.date === LAST_CHRISTALINE)

  return NextResponse.json({
    ok: matches(after, target) && neighboursUnchanged && christalineGoneAfter && staffAfter[0]?.endDate === CHRISTALINE_LEFT_FROM && !after.some((r) => r.staffName === 'Mela'),
    january: after,
    neighboursBefore,
    neighboursAfter,
    christalineBefore: staffBefore,
    christalineAfter: staffAfter,
    day1: housekeepingDay('2027-01-01'),
    day2: housekeepingDay('2027-01-02'),
    day7: housekeepingDay('2027-01-07'),
    day8: housekeepingDay('2027-01-08'),
  })
}
