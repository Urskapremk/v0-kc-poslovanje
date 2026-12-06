import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isKombaAirportBoatRoute, isKombaNosyPortRoute, portBoatPriceAr } from './port-boat-price'

const routes = [
  { id: 'route-airport-fascene', name: 'Komba Cabana - Airport Fascene' },
  { id: 'route-nosy-be', name: 'Big port Nosy be - Komba Cabana' },
  { id: 'route-ankify', name: 'Port Ankify - Komba Cabana' },
  { id: 'route-airport-port', name: 'Airport Fascene - Port Nosy Be' },
]

describe('port boat price', () => {
  it('reads Citadel from the stored Komba to Big Port cell', () => {
    const price = portBoatPriceAr('Komba Cabana - Airport Fascene', routes, (id) =>
      id === 'route-nosy-be' ? 250000 : 0,
    )
    assert.equal(price, 250000)
  })

  it('does not invent a price when the port cell is empty', () => {
    assert.equal(portBoatPriceAr('Komba Cabana - Airport Fascene', routes, () => 0), 0)
  })

  it('leaves a route that already has its own boat price alone', () => {
    assert.equal(isKombaAirportBoatRoute('Komba Cabana - Manga Soa Lodge'), false)
    assert.equal(isKombaNosyPortRoute('Big port Nosy be - Komba Cabana'), true)
    assert.equal(isKombaNosyPortRoute('Port Ankify - Komba Cabana'), false)
    assert.equal(isKombaNosyPortRoute('Airport Fascene - Port Nosy Be'), false)
  })
})
