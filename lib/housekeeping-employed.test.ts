import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  employedHousekeepingEntries,
  housekeepersForMonth,
  housekeepingDay,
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

describe("January 2027 Eniki works New Year's Day", () => {
  it("puts Eniki on the morning of 1 January 2027", () => {
    assert.deepEqual(housekeepingDay("2027-01-01"), {
      Eniki: "MORNING",
      Felicia: "AFTERNOON",
      Christaline: "MORNING",
    })
  })

  it("moves Eniki's January days off one day later and keeps coverage", () => {
    assert.equal(housekeepingDay("2027-01-02").Eniki, "OFF")
    assert.equal(housekeepingDay("2027-01-02").Felicia, "AFTERNOON")
    assert.equal(housekeepingDay("2027-01-02").Christaline, "MORNING")
    assert.equal(housekeepingDay("2027-01-08").Eniki, "AFTERNOON")
    assert.equal(housekeepingDay("2027-01-08").Felicia, "MORNING")
    assert.equal(housekeepingDay("2027-01-09").Eniki, "OFF")
    assert.equal(housekeepingDay("2027-01-09").Felicia, "AFTERNOON")
    assert.equal(housekeepingDay("2027-01-09").Christaline, "MORNING")
    for (let d = 1; d <= 31; d++) {
      const date = `2027-01-${String(d).padStart(2, "0")}`
      const plan = housekeepingDay(date)
      const shifts = Object.values(plan)
      assert.equal(shifts.includes("MORNING"), true, date)
      assert.equal(shifts.includes("AFTERNOON"), true, date)
      assert.equal("Mela" in plan, false, date)
    }
    const offs = { Eniki: 0, Felicia: 0, Christaline: 0 }
    for (let d = 1; d <= 31; d++) {
      const plan = housekeepingDay(`2027-01-${String(d).padStart(2, "0")}`)
      for (const name of ["Eniki", "Felicia", "Christaline"] as const) {
        if (plan[name] === "OFF") offs[name] += 1
      }
    }
    assert.deepEqual(offs, { Eniki: 5, Felicia: 4, Christaline: 4 })
  })

  it("leaves February 2027 and December 2026 on the usual first-day off", () => {
    assert.equal(housekeepingDay("2027-02-01").Eniki, "OFF")
    assert.equal(housekeepingDay("2026-12-01").Eniki, "OFF")
    assert.equal(housekeepingDay("2026-01-01").Eniki, "OFF")
  })
})
