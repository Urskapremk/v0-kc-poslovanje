import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  gardenPostLabel,
  generateGardenerSchedule,
  hoursForPost,
} from "./gardening.ts"

const WORKING = ["Hijaldo", "Maxim", "Francelj", "KD"] as const

function day(date: string) {
  const [year, month] = date.split("-").map(Number)
  const found = generateGardenerSchedule(year, month).find((row) => row.date === date)
  assert.ok(found, date)
  return found
}

describe("January 2027 gardener rota", () => {
  it("keeps 1–6 January on the usual rota", () => {
    assert.deepEqual(day("2027-01-01").assignments, {
      Hijaldo: "OFF",
      Maxim: "GARDEN_AM",
      Francelj: "BEACH_AM",
      Velo: "BEACH_PM",
      KD: "GARDEN_AM",
    })
    assert.equal(gardenPostLabel("GARDEN_AM", "2027-01-01"), "Vrt 07-13:30")
    assert.equal(gardenPostLabel("BEACH_AM", "2027-01-01"), "Plaža 06-12:30")
    assert.equal(day("2027-01-03").assignments.Hijaldo, "GARDEN_PM")
    assert.equal(day("2027-01-03").assignments.KD, "OFF")
  })

  it("puts Hijaldo, Maxim and Francelj on the split garden day from 7 January, and KD on 07-15, except Sundays", () => {
    for (let d = 7; d <= 31; d++) {
      const date = `2027-01-${String(d).padStart(2, "0")}`
      const row = day(date)
      const sunday = new Date(2027, 0, d).getDay() === 0
      for (const name of WORKING) {
        if (sunday) {
          assert.equal(row.assignments[name], "OFF", `${name} ${date}`)
          assert.equal(gardenPostLabel(row.assignments[name], date, "sl", name), "Prosto")
        } else {
          assert.equal(row.assignments[name], "GARDEN_AM", `${name} ${date}`)
          if (name === "KD") {
            assert.equal(gardenPostLabel(row.assignments[name], date, "sl", name), "Vrt 07-15")
            assert.equal(gardenPostLabel(row.assignments[name], date, "fr", name), "Jardin 7h-15h")
          } else {
            assert.equal(gardenPostLabel(row.assignments[name], date, "sl", name), "Vrt 07-12 / 14-17")
            assert.equal(gardenPostLabel(row.assignments[name], date, "fr", name), "Jardin 7h-12h / 14h-17h")
          }
          assert.equal(hoursForPost(row.assignments[name], date, name), 8)
        }
      }
    }
  })

  it("does not change February 2027", () => {
    const feb = generateGardenerSchedule(2027, 2)
    assert.equal(feb[0].assignments.Hijaldo, "OFF")
    assert.equal(feb[1].assignments.Hijaldo, "GARDEN_PM")
    assert.equal(gardenPostLabel("GARDEN_PM", "2027-02-02"), "Vrt 12:30-19")
    assert.equal(hoursForPost("GARDEN_PM", "2027-02-02"), 6.5)
  })
})
