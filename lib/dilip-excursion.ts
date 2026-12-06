// Plačilo Dilipu za izlet.
// Navadno: od cene čolna se odbije vodič, od ostanka Komba obdrži 10 %,
// vodič pa se Dilipu prišteje nazaj: (čoln − vodič) × 0,90 + vodič.
// Tri izjeme pri Dilipovem čolnu. Pri vseh plačamo polno ceno čolna iz cenika.
// Vodiča ne odbijemo in 10 % ne obdržimo:
// - "Nosy Tanikely and trip around Nosy Komba"
// - "Fishing" (ribolov): fiksno plačilo, npr. 500.000 Ar, brez 10 % odbitka.
// - "Ampangorina and Sunset Trip": enkratni prevoz, 150.000 Ar, brez 10 % in brez Sola.

const norm = (value: string | null | undefined) =>
  (value || '').toLowerCase().replace(/\s+/g, ' ').trim()

/** Samo ta izlet. Ne ujame Tanikely, Sakatie, otoka Nosy Komba ali "Top of Nosy Komba". */
export function isNosyTanikelyAroundKomba(name: string | null | undefined): boolean {
  const n = norm(name)
  return n.includes('tanikely') && n.includes('trip around') && n.includes('nosy komba')
}

/** Ribolov. Angleško ime na računu je "Fishing"; "ribolov" ostane isto plačilo. */
export function isFishingExcursion(name: string | null | undefined): boolean {
  const n = norm(name)
  return /\bfishing\b/.test(n) || /\bribolov\b/.test(n)
}

/** Angleško ime na računu. Slovenski opis je ločeno polje, ne ime. */
export const AMPANGORINA_SUNSET_NAME = 'Ampangorina and Sunset Trip'
export const AMPANGORINA_SUNSET_DESCRIPTION = 'Ampangorina in sončni zahod'
/** Stolpec cenika. Čoln je Nero. Asgari ostane prazen. */
export const AMPANGORINA_SUNSET_COLUMN = 'Nero'
export const AMPANGORINA_SUNSET_DILIP_AR = 150_000

/** Samo ta enkratni izlet. Ne ujame "Ampangorina Maki park". */
export function isAmpangorinaSunsetTrip(name: string | null | undefined): boolean {
  return norm(name) === norm(AMPANGORINA_SUNSET_NAME)
}

/** Čolni, ki jih pelje Dilip. Taxi in Safari Baline nista Dilip. */
export function isDilipBoat(boatId?: string | null, boatName?: string | null): boolean {
  const id = norm(boatId)
  const name = norm(boatName)
  if (id.startsWith('taxi-') || name.startsWith('taxi')) return false
  if (id.includes('safari') || name.includes('safari') || name.includes('baline')) return false
  return true
}

export function dilipOwesFullBoatPrice(
  excursionName: string | null | undefined,
  boatId?: string | null,
  boatName?: string | null,
): boolean {
  return (
    (isNosyTanikelyAroundKomba(excursionName) ||
      isFishingExcursion(excursionName) ||
      isAmpangorinaSunsetTrip(excursionName)) &&
    isDilipBoat(boatId, boatName)
  )
}

/** Polna cena čolna, brez odbitka vodiča in brez 10 %. */
export function dilipFullBoatAr(boatPriceAr: number): number {
  return Math.max(0, Math.round(boatPriceAr || 0))
}

/**
 * Solo's own pay on Fishing. The guide amount from the price list,
 * shown as its own line. It is not added to Dilip.
 */
export function soloPayAr(excursionName: string | null | undefined, guidePriceAr: number): number {
  if (!isFishingExcursion(excursionName)) return 0
  return Math.max(0, Math.round(guidePriceAr || 0))
}

/** Navadna formula. Drugih izletov ne spreminja. */
export function standardDilipSupplierAr(boatPriceAr: number, guidePriceAr: number): number {
  return Math.round((boatPriceAr - guidePriceAr) * 0.9) + guidePriceAr
}

/**
 * Znesek pod "Dilip:" v ceniku dobaviteljev.
 * Izjema: polna cena čolna. Sicer shranjeni obračun (stara formula).
 */
export function shownDilipSupplierAr(opts: {
  excursionName: string | null | undefined
  boatId?: string | null
  boatName?: string | null
  boatPriceAr: number
  storedSupplierPriceAr?: number | null
}): number {
  if (dilipOwesFullBoatPrice(opts.excursionName, opts.boatId, opts.boatName)) {
    return dilipFullBoatAr(opts.boatPriceAr)
  }
  return opts.storedSupplierPriceAr || 0
}
