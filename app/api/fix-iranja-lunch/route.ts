import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { excursionBookings, excursions, lunchProviders, orderItems } from '@/lib/db/schema'

// One-shot: guide lunch on Roger Ritz's Nosy Iranja is the stored Iranja provider.
// Sets that provider on the booking only. The skipper entrance stays the stored
// 10.000 Ar per person on the excursion (20.000 Ar for 2). The guest-bill line is not touched.
// Removed once the live card can show both amounts.
const BOOKING_ID = 'excbk-1796916120486-f768768fef5918'
const RESERVATION_ID = 'res-1788779746752-fce1a3483f3dd'
const ORDER_ID = 'ord-1796899785701-23367f59fc2fc8'
const PROVIDER_ID = 'JR9N9GfHP0l5iwxR5es8v'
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

export async function POST() {
  const [booking] = await db.select().from(excursionBookings).where(eq(excursionBookings.id, BOOKING_ID)).limit(1)
  if (!booking || booking.reservationId !== RESERVATION_ID) {
    return NextResponse.json({ ok: false, error: 'booking missing' }, { status: 404 })
  }
  if (
    booking.excursionId !== 'exc-iranja'
    || booking.boatId !== 'boat-citadel'
    || day(booking.date) !== EVENT_DATE
    || booking.pax !== 2
    || (booking.status || 'ACTIVE') !== 'ACTIVE'
  ) {
    return NextResponse.json({ ok: false, error: 'booking no longer matches' }, { status: 409 })
  }

  const [excursion] = await db.select().from(excursions).where(eq(excursions.id, 'exc-iranja')).limit(1)
  if (!excursion || excursion.entranceFeeAr !== 10000) {
    return NextResponse.json({
      ok: false,
      error: 'stored Iranja entrance is not 10.000 Ar per person',
      entranceFeeAr: excursion?.entranceFeeAr,
    }, { status: 409 })
  }

  const [provider] = await db.select().from(lunchProviders).where(eq(lunchProviders.id, PROVIDER_ID)).limit(1)
  if (!provider || provider.name !== 'Iranja' || provider.pricePerPersonAr !== 65000 || provider.active === false) {
    return NextResponse.json({
      ok: false,
      error: 'Iranja lunch price is not 65.000 Ar',
      name: provider?.name,
      pricePerPersonAr: provider?.pricePerPersonAr,
    }, { status: 409 })
  }

  const [bill] = await db.select().from(orderItems).where(eq(orderItems.id, ORDER_ID)).limit(1)
  const billOk = !!bill
    && bill.reservationId === RESERVATION_ID
    && bill.category === 'Izlet'
    && bill.qty === 1
    && bill.name === BILL_NAME
    && Number(bill.priceAr) === 1440000
    && bill.paymentStatus === 'UNPAID'
    && day(bill.eventDate) === EVENT_DATE
  if (!billOk) {
    return NextResponse.json({ ok: false, error: 'guest bill line changed', name: bill?.name, priceAr: bill ? Number(bill.priceAr) : null }, { status: 409 })
  }

  const izletBefore = await db.select({ id: orderItems.id }).from(orderItems).where(and(
    eq(orderItems.reservationId, RESERVATION_ID),
    eq(orderItems.category, 'Izlet'),
  ))
  if (izletBefore.length !== 1) {
    return NextResponse.json({ ok: false, error: 'izlet line count', count: izletBefore.length }, { status: 409 })
  }

  const taxiEmpty = !booking.taxiBoatId && !booking.taxiRouteId
  if (!taxiEmpty) {
    return NextResponse.json({ ok: false, error: 'taxi is set', taxiBoatId: booking.taxiBoatId }, { status: 409 })
  }
  if (booking.lunchOverrideAr != null) {
    return NextResponse.json({ ok: false, error: 'lunch override is set', lunchOverrideAr: booking.lunchOverrideAr }, { status: 409 })
  }

  const already = booking.lunchProviderId === PROVIDER_ID
  if (!already) {
    await db.update(excursionBookings)
      .set({ lunchProviderId: PROVIDER_ID })
      .where(and(
        eq(excursionBookings.id, BOOKING_ID),
        eq(excursionBookings.reservationId, RESERVATION_ID),
      ))
  }

  const [after] = await db.select().from(excursionBookings).where(eq(excursionBookings.id, BOOKING_ID)).limit(1)
  const [billAfter] = await db.select().from(orderItems).where(eq(orderItems.id, ORDER_ID)).limit(1)
  const izletAfter = await db.select({ id: orderItems.id }).from(orderItems).where(and(
    eq(orderItems.reservationId, RESERVATION_ID),
    eq(orderItems.category, 'Izlet'),
  ))
  const lunchAr = provider.pricePerPersonAr * (after?.pax || 0)
  const ok = !!after
    && after.lunchProviderId === PROVIDER_ID
    && after.lunchOverrideAr == null
    && Number(after.lunchPrice) === 0
    && !after.taxiBoatId
    && !after.taxiRouteId
    && !after.dilipOrderedAt
    && after.pax === 2
    && lunchAr === 130000
    && billAfter?.name === BILL_NAME
    && Number(billAfter?.priceAr) === 1440000
    && billAfter?.paymentStatus === 'UNPAID'
    && izletAfter.length === 1

  return NextResponse.json({
    ok,
    already,
    provider: provider.name,
    perPersonAr: provider.pricePerPersonAr,
    lunchAr,
    entrancePerPersonAr: excursion.entranceFeeAr,
    entranceAr: excursion.entranceFeeAr * (after?.pax || 0),
    pax: after?.pax,
    taxiBoatId: after?.taxiBoatId || '',
    billPriceAr: billAfter ? Number(billAfter.priceAr) : null,
    izletCount: izletAfter.length,
    ordered: !!after?.dilipOrderedAt,
  })
}
