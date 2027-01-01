import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  BAR_JANUARY_2027_OFF,
  barShiftLabel,
  barStaffOnDuty,
  generateBarSchedule,
  getActiveBarStaff,
  shiftHoursFor,
} from "./bar.ts"

const FLAVI = "Flavienne Winjisna"
const BRIGIDA = "Brigida Aoulati"
const STAY = ["Sandia", "Walas", BRIGIDA] as const

function day(date: string) {
  const [year, month] = date.split("-").map(Number)
  const found = generateBarSchedule(year, month).find((row) => row.date === date)
  assert.ok(found, date)
  return found
}

function offDays(name: string): number[] {
  return generateBarSchedule(2027, 1)
    .filter((row) => row.assignments[name] === "OFF")
    .map((row) => Number(row.date.slice(8, 10)))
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
    assert.equal(day("2027-01-03").assignments.Walas, "OFF")
    assert.equal(day("2027-01-04").assignments[FLAVI], "OFF")
    assert.equal(day("2027-01-05").assignments[BRIGIDA], "OFF")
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

  it("puts Sandia, Walas and Brigida on 7, 8 and 9 January while Flavi leaves after the 7th", () => {
    for (const date of ["2027-01-07", "2027-01-08", "2027-01-09"]) {
      const row = day(date)
      assert.equal(row.assignments.Sandia, "MORNING", date)
      assert.equal(row.assignments.Walas, "MORNING", date)
      assert.equal(row.assignments[BRIGIDA], "MORNING", date)
      assert.equal(barShiftLabel("MORNING", date), "Jutro 7-13")
    }
    assert.equal(day("2027-01-07").assignments[FLAVI], "MORNING")
    assert.equal(barStaffOnDuty(FLAVI, null, "2027-01-07"), true)
    assert.equal(day("2027-01-08").assignments[FLAVI], "OFF")
    assert.equal(day("2027-01-09").assignments[FLAVI], "OFF")
    assert.equal(barStaffOnDuty(FLAVI, null, "2027-01-08"), false)
    assert.equal(barStaffOnDuty(FLAVI, null, "2027-01-09"), false)
    assert.equal(day("2027-01-06").assignments.Sandia, "EVENING")
    assert.equal(day("2027-01-10").assignments.Walas, "OFF")
  })

  it("gives Sandia, Walas and Brigida 6 work days and the 7th day off", () => {
    assert.deepEqual(offDays("Sandia"), [...BAR_JANUARY_2027_OFF.Sandia])
    assert.deepEqual(offDays("Walas"), [...BAR_JANUARY_2027_OFF.Walas])
    assert.deepEqual(offDays(BRIGIDA), [...BAR_JANUARY_2027_OFF[BRIGIDA]])
    for (let d = 1; d <= 31; d++) {
      const date = `2027-01-${String(d).padStart(2, "0")}`
      const row = day(date)
      const working = STAY.filter((name) => row.assignments[name] !== "OFF")
      assert.ok(working.length >= 2, date)
      if (d >= 7) {
        for (const name of STAY) {
          const shift = row.assignments[name]
          assert.ok(shift === "MORNING" || shift === "OFF", `${date} ${name}`)
          if (shift === "MORNING") assert.equal(barShiftLabel("MORNING", date), "Jutro 7-13")
        }
        assert.equal(row.assignments[FLAVI], d === 7 ? "MORNING" : "OFF", date)
        assert.equal(
          Object.values(row.assignments).some((shift) => shift === "MIDDAY" || shift === "EVENING"),
          false,
          date,
        )
      }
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
