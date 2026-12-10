import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { orderItems } from '@/lib/db/schema'

// One-shot correction for the prepaid half-board line that was snapshotted
// with 4 people. Removed after the live row is updated.
const ITEM_ID = 'ord-1796897484435-906dd9f9ae351'
const RESERVATION_ID = 'res-1788779746752-fce1a3483f3dd'
const NEW_NAME = 'Polpenzion / Half Board (HB) (2 osebe × 2 dni)'

export async function POST() {
  const [before] = await db.select().from(orderItems).where(eq(orderItems.id, ITEM_ID)).limit(1)
  if (!before) return NextResponse.json({ ok: false, error: 'missing' }, { status: 404 })

  const price = Number(before.priceAr)
  const name = before.name || ''
  if (name.includes('(2 osebe × 2 dni)') && price === 960000 && before.paymentStatus === 'PAID') {
    return NextResponse.json({
      ok: true,
      already: true,
      name: before.name,
      priceAr: price,
      paymentStatus: before.paymentStatus,
      qty: before.qty,
    })
  }

  const matches =
    before.reservationId === RESERVATION_ID &&
    before.category === 'Prehrana' &&
    before.qty === 1 &&
    before.paymentStatus === 'PAID' &&
    price === 1920000 &&
    name.includes('4 osebe') &&
    name.includes('2 dni')

  if (!matches) {
    return NextResponse.json({
      ok: false,
      error: 'row no longer matches',
      name: before.name,
      priceAr: price,
      paymentStatus: before.paymentStatus,
      category: before.category,
      qty: before.qty,
    }, { status: 409 })
  }

  await db.update(orderItems)
    .set({ name: NEW_NAME, priceAr: 960000 })
    .where(and(
      eq(orderItems.id, ITEM_ID),
      eq(orderItems.reservationId, RESERVATION_ID),
      eq(orderItems.priceAr, 1920000),
      eq(orderItems.paymentStatus, 'PAID'),
    ))

  const [after] = await db.select().from(orderItems).where(eq(orderItems.id, ITEM_ID)).limit(1)
  return NextResponse.json({
    ok: after?.name === NEW_NAME && Number(after?.priceAr) === 960000 && after?.paymentStatus === 'PAID',
    name: after?.name,
    priceAr: after ? Number(after.priceAr) : null,
    paymentStatus: after?.paymentStatus,
    qty: after?.qty,
  })
}
