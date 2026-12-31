import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  barShiftLabel,
  barStaffOnDuty,
  generateBarSchedule,
  getActiveBarStaff,
  shiftHoursFor,
} from "./bar.ts"

const FLAVI = "Flavienne Winjisna"
const BRIGIDA = "Brigida Aoulati"

function day(date: string) {
  const [year, month] = date.split("-").map(Number)
  const found = generateBarSchedule(year, month).find((row) => row.date === date)
  assert.ok(found, date)
  return found
}

describe("January 2027 bar rota", () => {
  it("keeps 1–6 January on the usual rota", () => {
    assert.deepEqual(
      {
        Sandia: day("2027-01-01").assignments.Sandia,
        Walas: day("2027-01-01").assignments.Walas,
        Flavi: day("2027-01-01").assignments[FLAVI],
        Brigida: day("2027-01-01").assignments[BRIGIDA],
      },
      { Sandia: "EVENING", Walas: "MORNING", Flavi: "EVENING", Brigida: "MORNING" },
    )
    assert.equal(day("2027-01-02").assignments.Sandia, "OFF")
    assert.equal(day("2027-01-04").assignments[FLAVI], "OFF")
    assert.equal(day("2027-01-06").assignments.Walas, "MORNING")
    assert.equal(barShiftLabel("MORNING", "2027-01-06"), "Jutro 6-12:30")
  })

  it("puts Flavi, Brigida, Sandia and Walas on the morning of 7 January", () => {
    const row = day("2027-01-07")
    assert.equal(row.assignments.Sandia, "MORNING")
    assert.equal(row.assignments.Walas, "MORNING")
    assert.equal(row.assignments[BRIGIDA], "MORNING")
    assert.equal(row.assignments[FLAVI], "MORNING")
    assert.equal(barShiftLabel("MORNING", "2027-01-07"), "Jutro 7-13")
    assert.equal(shiftHoursFor("MORNING", "2027-01-07"), 6)
    assert.equal(barStaffOnDuty(FLAVI, null, "2027-01-07"), true)
  })

  it("keeps Brigida, Sandia and Walas on mornings only from 8 to 31 January", () => {
    for (let d = 8; d <= 31; d++) {
      const date = `2027-01-${String(d).padStart(2, "0")}`
      const row = day(date)
      assert.equal(row.assignments.Sandia, "MORNING", date)
      assert.equal(row.assignments.Walas, "MORNING", date)
      assert.equal(row.assignments[BRIGIDA], "MORNING", date)
      assert.equal(row.assignments[FLAVI], "OFF", date)
      assert.equal(row.assignments.Sandia === "MIDDAY" || row.assignments.Walas === "EVENING", false)
      const working = Object.values(row.assignments).filter((shift) => shift !== "OFF")
      assert.deepEqual(working, ["MORNING", "MORNING", "MORNING"])
    }
    assert.equal(barStaffOnDuty(FLAVI, null, "2027-01-08"), false)
    assert.deepEqual(getActiveBarStaff(2027, 1), ["Sandia", "Walas", FLAVI, BRIGIDA, "Maria Franclise Soanatera"])
  })

  it("does not rewrite December 2026 or the February 2027 mentor rota", () => {
    const december = generateBarSchedule(2026, 12)[0]
    assert.equal(december.assignments.Sandia, "MORNING")
    assert.equal(december.assignments.Walas, "EVENING")
    const february = generateBarSchedule(2027, 2)[0]
    assert.equal(february.assignments.Sandia, "EVENING")
    assert.equal(february.assignments.Walas, "MORNING")
    assert.equal(february.assignments[BRIGIDA], "EVENING")
    assert.equal(february.assignments[FLAVI], "OFF")
    assert.equal(getActiveBarStaff(2027, 2).includes(FLAVI), false)
  })
})
