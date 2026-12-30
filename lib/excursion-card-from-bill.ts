// Borut's Izleti card is built from excursion_bookings. The guest bill line is
// a separate order item. When reception corrects that line, the card reads the
// corrected name and date from the bill. Catalog names stay on the booking for
// Dilip, guide, lunch, and taxi.

import {
  excursionLineDay,
  matchExcursionLineBooking,
  type ExcursionLineBooking,
} from "./excursion-line-price.ts"

export type ExcursionBillLine = {
  name?: string | null
  category?: string | null
  eventDate?: unknown
  priceAr?: number | null
  paymentStatus?: string | null
  refPriceAr?: number | null
}

export type ExcursionCardBooking = ExcursionLineBooking & {
  id?: string
}

const GENERATED_TITLE = /^(?:Izlet|Excursion):\s*(.+?)\s*-\s*\d+\s*pax\b/i

export function excursionTitleFromBillName(
  billName: string | null | undefined,
  catalogName: string,
): string {
  const catalog = (catalogName || "Izlet").trim() || "Izlet"
  const bill = String(billName || "").trim()
  if (!bill) return catalog
  const generated = bill.match(GENERATED_TITLE)
  if (generated) {
    const title = generated[1].trim()
    return title || catalog
  }
  if (!bill.toLowerCase().includes(catalog.toLowerCase())) return bill
  return catalog
}

export function excursionCardDate(
  billDate: unknown,
  bookingDate: unknown,
): string | null {
  return excursionLineDay(billDate) || excursionLineDay(bookingDate)
}

export function billLineForExcursionBooking<T extends ExcursionCardBooking>(
  orderItems: ExcursionBillLine[] | null | undefined,
  booking: T,
  bookings: T[],
  excursionName: (excursionId: string) => string,
  rate = 4800,
): ExcursionBillLine | null {
  const items = (orderItems || []).filter((item) => {
    if (item.category && item.category !== "Izlet") return false
    return /^(Izlet|Excursion):/i.test(item.name || "") || item.category === "Izlet"
  })
  for (const item of items) {
    const matched = matchExcursionLineBooking(
      {
        name: item.name,
        eventDate: item.eventDate,
        priceAr: item.paymentStatus === "PAID" ? item.refPriceAr : item.priceAr,
      },
      bookings,
      excursionName,
      rate,
    )
    if (!matched) continue
    if (booking.id && matched.id) {
      if (matched.id === booking.id) return item
      continue
    }
    if (matched === booking) return item
  }
  return null
}

export function ampangorinaMakiParkHasNoEntrance(excursionName: string | null | undefined): boolean {
  return String(excursionName || "").trim().toLowerCase() === "ampangorina maki park"
}

export function skipperEntranceAr(opts: {
  excursionName: string | null | undefined
  entranceFeeAr: number | null | undefined
  totalPax: number
}): number {
  if (ampangorinaMakiParkHasNoEntrance(opts.excursionName)) return 0
  const perPerson = Math.max(0, Math.round(Number(opts.entranceFeeAr) || 0))
  const pax = Math.max(0, Math.round(Number(opts.totalPax) || 0))
  return perPerson * pax
}
