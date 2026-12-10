import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { excursionBookings, orderItems } from '@/lib/db/schema'

// One-shot: put Roger Ritz's Nosy Iranja on Borut's order list.
// Inserts the missing excursion booking only. The guest-bill line stays as it is.
// Removed once the live row exists.
const RESERVATION_ID = 'res-1788779746752-fce1a3483f3dd'
const ORDER_ID = 'ord-1796899785701-23367f59fc2fc8'
const EXCURSION_ID = 'exc-iranja'
const BOAT_ID = 'boat-citadel'
const EVENT_DATE = '2026-12-11'
const BILL_NAME = 'Izlet: Nosy Iranja (1 dan) - 2 pax | Vklj: Citadel, vstopnina'

function day(value: unknown): string {
  if (!value) return ''
  if (value instanceof Date) {
    const y = value.getFullYear()
    const m = String(value.getMonth() + 1).padStart(2, '0')
    const d = String(value.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/)
  return match ? match[1] : ''
}

function billOk(row: { name: string | null; priceAr: number | null; paymentStatus: string | null; reservationId: string; category: string; qty: number | null; eventDate: string | null } | undefined) {
  if (!row) return false
  return row.reservationId === RESERVATION_ID
    && row.category === 'Izlet'
    && row.qty === 1
    && row.name === BILL_NAME
    && Number(row.priceAr) === 1440000
    && row.paymentStatus === 'UNPAID'
    && day(row.eventDate) === EVENT_DATE
}

export async function POST() {
  const [bill] = await db.select().from(orderItems).where(eq(orderItems.id, ORDER_ID)).limit(1)
  if (!billOk(bill)) {
    return NextResponse.json({
      ok: false,
      error: 'bill line is not the untouched Iranja row',
      name: bill?.name,
      priceAr: bill ? Number(bill.priceAr) : null,
      paymentStatus: bill?.paymentStatus,
    }, { status: 409 })
  }

  const izletBefore = await db.select({ id: orderItems.id }).from(orderItems).where(and(
    eq(orderItems.reservationId, RESERVATION_ID),
    eq(orderItems.category, 'Izlet'),
  ))

  const existing = await db.select().from(excursionBookings).where(and(
    eq(excursionBookings.reservationId, RESERVATION_ID),
    eq(excursionBookings.excursionId, EXCURSION_ID),
  ))
  const open = existing.filter((b) => (b.status || 'ACTIVE') !== 'CANCELLED')
  if (open.length > 1) {
    return NextResponse.json({ ok: false, error: 'more than one open booking', ids: open.map((b) => b.id) }, { status: 409 })
  }

  let bookingId = open[0]?.id
  if (!bookingId) {
    bookingId = `excbk-${Date.now()}-${Math.random().toString(16).slice(2)}`
    await db.insert(excursionBookings).values({
      id: bookingId,
      reservationId: RESERVATION_ID,
      excursionId: EXCURSION_ID,
      boatId: BOAT_ID,
      date: EVENT_DATE,
      pax: 2,
      guestPrice: '300',
      entranceFee: '0',
      lunchPrice: '0',
      lunchPax: 0,
      paymentStatus: 'UNPAID',
      status: 'ACTIVE',
    })
  }

  const [afterBill] = await db.select().from(orderItems).where(eq(orderItems.id, ORDER_ID)).limit(1)
  const izletAfter = await db.select({ id: orderItems.id }).from(orderItems).where(and(
    eq(orderItems.reservationId, RESERVATION_ID),
    eq(orderItems.category, 'Izlet'),
  ))
  const [booking] = await db.select().from(excursionBookings).where(eq(excursionBookings.id, bookingId)).limit(1)

  const sameBill = billOk(afterBill) && izletAfter.length === izletBefore.length && izletAfter.length === 1
  const bookingOk = !!booking
    && booking.excursionId === EXCURSION_ID
    && booking.boatId === BOAT_ID
    && day(booking.date) === EVENT_DATE
    && booking.pax === 2
    && (booking.status || 'ACTIVE') === 'ACTIVE'
    && !booking.dilipOrderedAt
    && Number(booking.guestPrice) === 300
    && Number(booking.entranceFee) === 0

  return NextResponse.json({
    ok: sameBill && bookingOk,
    already: open.length === 1,
    bookingId,
    date: booking ? day(booking.date) : null,
    pax: booking?.pax,
    boatId: booking?.boatId,
    status: booking?.status,
    ordered: !!booking?.dilipOrderedAt,
    guestPrice: booking ? Number(booking.guestPrice) : null,
    izletCount: izletAfter.length,
    billPriceAr: afterBill ? Number(afterBill.priceAr) : null,
    billStatus: afterBill?.paymentStatus,
  })
}
