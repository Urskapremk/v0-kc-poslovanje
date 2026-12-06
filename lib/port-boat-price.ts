function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/** Boat route whose name is already the airport trip, with no port in it. */
export function isKombaAirportBoatRoute(name: string): boolean {
  const n = fold(name)
  return n.includes('komba') && (n.includes('airport') || n.includes('fascene')) && !/\bport\b/.test(n)
}

/** The crossing Big Port Nosy Be ↔ Komba Cabana. Not Ankify, not the airport taxi. */
export function isKombaNosyPortRoute(name: string): boolean {
  const n = fold(name)
  return (
    n.includes('komba')
    && /\bport\b/.test(n)
    && n.includes('nosy')
    && !n.includes('airport')
    && !n.includes('fascene')
    && !n.includes('ankify')
  )
}

/**
 * Citadel (or any boat) has no price on the airport route. The boat still
 * crosses to Big Port, and that price is stored on the port route.
 * Returns 0 when that cell is empty, so the caller does not invent an amount.
 */
export function portBoatPriceAr(
  routeName: string | null | undefined,
  routes: { id: string; name?: string | null }[],
  priceFor: (routeId: string) => number,
): number {
  if (!routeName || !isKombaAirportBoatRoute(routeName)) return 0
  for (const route of routes) {
    if (!route.name || !isKombaNosyPortRoute(route.name)) continue
    const price = Math.round(Number(priceFor(route.id)) || 0)
    if (price > 0) return price
  }
  return 0
}
