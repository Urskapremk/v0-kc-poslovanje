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

  it("leaves Christaline off February 2027", () => {
    assert.deepEqual(housekeepersForMonth(2027, 2), ["Eniki", "Felicia"])
    assert.equal(housekeepingMonth(2027, 2).some((entry) => entry.staffName === "Christaline"), false)
  })

  it("does not write a former housekeeper onto a generated day", () => {
    const entries = housekeepingMonth(2026, 10)
    const kept = employedHousekeepingEntries(entries, { Mela: "2026-10-06" }, employedOn)
    assert.equal(kept.some((entry) => entry.staffName === "Mela" && entry.date >= "2026-10-06"), false)
    assert.equal(kept.some((entry) => entry.staffName === "Mela" && entry.date === "2026-10-05"), true)
    assert.equal(kept.some((entry) => entry.staffName === "Eniki"), true)
  })
})

describe("January 2027 Eniki first six days, Christaline through 7 Jan", () => {
  it("puts Eniki on the morning of 1 January 2027", () => {
    assert.deepEqual(housekeepingDay("2027-01-01"), {
      Eniki: "MORNING",
      Felicia: "AFTERNOON",
      Christaline: "MORNING",
    })
  })

  it("keeps Eniki working 1 through 6 January, then off on the 7th", () => {
    for (let d = 1; d <= 6; d++) {
      const plan = housekeepingDay(`2027-01-${String(d).padStart(2, "0")}`)
      assert.notEqual(plan.Eniki, "OFF", String(d))
    }
    assert.equal(housekeepingDay("2027-01-02").Eniki, "MORNING")
    assert.deepEqual(housekeepingDay("2027-01-07"), {
      Eniki: "OFF",
      Felicia: "MORNING",
      Christaline: "OFF",
    })
  })

  it("keeps Christaline through 7 January and drops her after that", () => {
    for (let d = 1; d <= 6; d++) {
      const plan = housekeepingDay(`2027-01-${String(d).padStart(2, "0")}`)
      assert.equal(plan.Christaline, "MORNING", String(d))
    }
    assert.equal(housekeepingDay("2027-01-07").Christaline, "OFF")
    for (let d = 8; d <= 31; d++) {
      const date = `2027-01-${String(d).padStart(2, "0")}`
      const plan = housekeepingDay(date)
      assert.equal("Christaline" in plan, false, date)
      assert.equal("Mela" in plan, false, date)
      assert.equal(Object.values(plan).includes("AFTERNOON"), false, date)
      const working = Object.values(plan).filter((shift) => shift === "MORNING")
      assert.equal(working.length >= 1, true, date)
    }
  })

  it("gives each January 2027 housekeeper 6 work days and 1 day off", () => {
    const off = { Eniki: [] as number[], Felicia: [] as number[], Christaline: [] as number[] }
    for (let d = 1; d <= 31; d++) {
      const plan = housekeepingDay(`2027-01-${String(d).padStart(2, "0")}`)
      if (plan.Eniki === "OFF") off.Eniki.push(d)
      if (plan.Felicia === "OFF") off.Felicia.push(d)
      if (plan.Christaline === "OFF") off.Christaline.push(d)
    }
    assert.deepEqual(off.Eniki, [7, 14, 21, 28])
    assert.deepEqual(off.Felicia, [11, 18, 25])
    assert.deepEqual(housekeepingDay("2027-01-04"), {
      Eniki: "AFTERNOON",
      Felicia: "AFTERNOON",
      Christaline: "MORNING",
    })
    assert.deepEqual(off.Christaline, [7])
    assert.equal(housekeepingDay("2027-01-11").Eniki, "MORNING")
    assert.equal(housekeepingDay("2027-01-14").Felicia, "MORNING")
  })

  it("keeps February 2027 mornings only for Eniki and Felicia", () => {
    for (let d = 1; d <= 28; d++) {
      const date = `2027-02-${String(d).padStart(2, "0")}`
      const plan = housekeepingDay(date)
      assert.deepEqual(plan, { Eniki: "MORNING", Felicia: "MORNING" }, date)
    }
    assert.equal(housekeepingDay("2027-03-01").Christaline, undefined)
    assert.equal(Object.values(housekeepingDay("2027-03-01")).includes("AFTERNOON"), true)
  })

  it("leaves December 2026 on the usual first-day off", () => {
    assert.equal(housekeepingDay("2026-12-01").Eniki, "OFF")
    assert.equal(housekeepingDay("2026-12-01").Christaline, "MORNING")
    assert.equal(housekeepingDay("2026-01-01").Eniki, "OFF")
  })
})
