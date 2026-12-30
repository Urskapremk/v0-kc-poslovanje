import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  billLineForExcursionBooking,
  excursionCardDate,
  excursionTitleFromBillName,
  skipperEntranceAr,
} from "./excursion-card-from-bill.ts"

const catalog = "Ampangorina Maki park"

describe("excursion card follows the bill line", () => {
  it("keeps the catalog title while the bill still uses that name", () => {
    assert.equal(
      excursionTitleFromBillName("Izlet: Ampangorina Maki park - 4 pax | Vklj: Nero", catalog),
      catalog,
    )
  })

  it("shows the corrected excursion name from the bill", () => {
    assert.equal(
      excursionTitleFromBillName("Izlet: Ampangorina - 4 pax | Vklj: Citadel", catalog),
      "Ampangorina",
    )
  })

  it("shows a fully rewritten bill name that no longer uses the Izlet pattern", () => {
    assert.equal(excursionTitleFromBillName("Maki park z Angelosom", catalog), "Maki park z Angelosom")
  })

  it("uses the bill date when reception corrected it", () => {
    assert.equal(excursionCardDate("2026-12-31", "2026-12-30"), "2026-12-31")
    assert.equal(excursionCardDate(null, "2026-12-30"), "2026-12-30")
  })

  it("finds the bill line after the catalog name was corrected away", () => {
    const booking = {
      id: "bk-1",
      excursionId: "exc-maki",
      date: "2026-12-30",
      pax: 4,
      status: "ACTIVE",
      guestPrice: 80,
      entranceFee: 0,
      lunchPrice: 0,
    }
    const line = billLineForExcursionBooking(
      [{
        category: "Izlet",
        name: "Izlet: Ampangorina - 4 pax | Vklj: Citadel",
        eventDate: "2026-12-30",
        priceAr: 384000,
        paymentStatus: "UNPAID",
      }],
      booking,
      [booking],
      () => catalog,
      4800,
    )
    assert.equal(line?.name, "Izlet: Ampangorina - 4 pax | Vklj: Citadel")
  })
})

describe("skipper entrance on the order card", () => {
  it("drops the Ampangorina Maki park entrance line", () => {
    assert.equal(skipperEntranceAr({
      excursionName: "Ampangorina Maki park",
      entranceFeeAr: 10000,
      totalPax: 4,
    }), 0)
  })

  it("keeps entrance on other excursions", () => {
    assert.equal(skipperEntranceAr({
      excursionName: "Nosy Iranja (1 dan)",
      entranceFeeAr: 10000,
      totalPax: 2,
    }), 20000)
    assert.equal(skipperEntranceAr({
      excursionName: "Ampangorina one way boat, Maki Park and guide",
      entranceFeeAr: 10000,
      totalPax: 4,
    }), 40000)
  })
})
