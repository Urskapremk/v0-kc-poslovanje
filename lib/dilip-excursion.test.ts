import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  dilipFullBoatAr,
  dilipOwesFullBoatPrice,
  shownDilipSupplierAr,
  soloPayAr,
  standardDilipSupplierAr,
} from "./dilip-excursion"

describe("fishing pays Dilip the listed boat price", () => {
  it("does not take 10% off Fishing and does not fold the guide into that amount", () => {
    assert.equal(dilipOwesFullBoatPrice("Fishing", "nero", "Nero"), true)
    assert.equal(dilipOwesFullBoatPrice("Ribolov", "nero", "Nero"), true)
    assert.equal(dilipFullBoatAr(500000), 500000)
    assert.equal(
      shownDilipSupplierAr({
        excursionName: "Fishing",
        boatId: "nero",
        boatName: "Nero",
        boatPriceAr: 500000,
        storedSupplierPriceAr: 460000,
      }),
      500000,
    )
    // The ordinary formula would keep 10% of the boat after the guide.
    assert.equal(standardDilipSupplierAr(500000, 100000), 460000)
  })

  it("gives Fishing its own Solo line and leaves other guides inside Dilip", () => {
    assert.equal(soloPayAr("Fishing", 100000), 100000)
    assert.equal(soloPayAr("Ribolov", 100000), 100000)
    assert.equal(soloPayAr("Fishing", 0), 0)
    assert.equal(soloPayAr("Excursion Island Nosy Komba", 30000), 0)
    assert.equal(soloPayAr("Top of Nosy Komba", 50000), 0)
  })

  it("pays Dilip the listed Ampangorina sunset transport and does not take 10%", () => {
    assert.equal(dilipOwesFullBoatPrice("Ampangorina and Sunset Trip", "boat-asgari", "Asgari"), true)
    assert.equal(dilipFullBoatAr(150000), 150000)
    assert.equal(
      shownDilipSupplierAr({
        excursionName: "Ampangorina and Sunset Trip",
        boatId: "boat-asgari",
        boatName: "Asgari",
        boatPriceAr: 150000,
        storedSupplierPriceAr: 135000,
      }),
      150000,
    )
    assert.equal(standardDilipSupplierAr(150000, 0), 135000)
    assert.equal(soloPayAr("Ampangorina and Sunset Trip", 100000), 0)
    assert.equal(dilipOwesFullBoatPrice("Ampangorina Maki park", "boat-asgari", "Asgari"), false)
    assert.equal(dilipOwesFullBoatPrice("Ampangorina and Sunset Trip", "safari-baline", "Safari Baline"), false)
    assert.equal(dilipOwesFullBoatPrice("Ampangorina and Sunset", "boat-asgari", "Asgari"), false)
  })

  it("leaves other excursions on the ordinary formula", () => {
    assert.equal(dilipOwesFullBoatPrice("Excursion Island Nosy Komba", "nero", "Nero"), false)
    assert.equal(dilipOwesFullBoatPrice("Top of Nosy Komba", "nero", "Nero"), false)
    assert.equal(dilipOwesFullBoatPrice("Nosy Tanikely & Sakatia", "nero", "Nero"), false)
    assert.equal(dilipOwesFullBoatPrice("Fishing", "safari-baline", "Safari Baline"), false)
    assert.equal(
      shownDilipSupplierAr({
        excursionName: "Excursion Island Nosy Komba",
        boatId: "citadel",
        boatName: "Citadel",
        boatPriceAr: 330000,
        storedSupplierPriceAr: 300000,
      }),
      300000,
    )
  })
})
