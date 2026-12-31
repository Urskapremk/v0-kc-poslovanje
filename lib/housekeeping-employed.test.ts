import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  employedHousekeepingEntries,
  housekeepersForMonth,
  housekeepingMonth,
} from "./housekeeping.ts"

function employedOn(endDate: string | undefined, date: string): boolean {
  if (!endDate) return true
  return date < endDate
}

describe("housekeepers on a new month", () => {
  it("keeps Mela on September 2026", () => {
    assert.deepEqual(housekeepersForMonth(2026, 9), ["Eniki", "Felicia", "Christaline", "Mela"])
  })

  it("keeps Mela on October 2026 because she still worked the 1st to the 5th", () => {
    assert.deepEqual(housekeepersForMonth(2026, 10), ["Eniki", "Felicia", "Christaline", "Mela"])
  })

  it("leaves Mela off January 2027", () => {
    assert.deepEqual(housekeepersForMonth(2027, 1), ["Eniki", "Felicia", "Christaline"])
    assert.equal(housekeepingMonth(2027, 1).some((entry) => entry.staffName === "Mela"), false)
  })

  it("does not write a former housekeeper onto a generated day", () => {
    const entries = housekeepingMonth(2026, 10)
    const kept = employedHousekeepingEntries(entries, { Mela: "2026-10-06" }, employedOn)
    assert.equal(kept.some((entry) => entry.staffName === "Mela" && entry.date >= "2026-10-06"), false)
    assert.equal(kept.some((entry) => entry.staffName === "Mela" && entry.date === "2026-10-05"), true)
    assert.equal(kept.some((entry) => entry.staffName === "Eniki"), true)
  })
})
