import { db } from '@/lib/db'
import { sql } from 'drizzle-orm'
import {
  AMPANGORINA_SUNSET_COLUMN,
  AMPANGORINA_SUNSET_DESCRIPTION,
  AMPANGORINA_SUNSET_DILIP_AR,
  AMPANGORINA_SUNSET_NAME,
} from '@/lib/dilip-excursion'

const EXC_ID = 'exc-ampangorina-sunset'
const PRICE_ID = 'ep-ampangorina-sunset'
const SELL_ID = 'esp-ampangorina-sunset'

let ready: Promise<void> | null = null

// One row, one boat cell. Other excursions and the Nero, Citadel, Rania and
// Noah cells stay untouched. Safe to call on every dashboard load.
export function ensureAmpangorinaSunset() {
  if (!ready) {
    ready = insertAmpangorinaSunset().catch((err) => {
      ready = null
      throw err
    })
  }
  return ready
}

async function insertAmpangorinaSunset() {
  await db.transaction(async (tx) => {
    await tx.execute(sql`
      INSERT INTO excursions (
        id, name, description, "guidePriceAr", "entranceFeeAr", "lunchPriceAr", active, "createdAt"
      )
      SELECT ${EXC_ID}, ${AMPANGORINA_SUNSET_NAME}, ${AMPANGORINA_SUNSET_DESCRIPTION}, 0, 0, 0, true, now()
      WHERE NOT EXISTS (
        SELECT 1 FROM excursions e
        WHERE lower(btrim(e.name)) = lower(${AMPANGORINA_SUNSET_NAME})
      )
      ON CONFLICT (id) DO NOTHING
    `)

    const excursion = await tx.execute(sql`
      SELECT id
      FROM excursions
      WHERE lower(btrim(name)) = lower(${AMPANGORINA_SUNSET_NAME})
      ORDER BY CASE WHEN id = ${EXC_ID} THEN 0 ELSE 1 END, id
      LIMIT 1
    `)
    const excursionId = firstId(excursion)
    if (!excursionId) return

    const boat = await tx.execute(sql`
      SELECT id
      FROM boats
      WHERE lower(btrim(name)) = lower(${AMPANGORINA_SUNSET_COLUMN})
        AND COALESCE(active, true) = true
        AND lower(btrim(name)) NOT IN ('nero', 'citadel', 'rania', 'noah')
      ORDER BY CASE WHEN id = 'boat-asgari' THEN 0 ELSE 1 END, id
      LIMIT 1
    `)
    const boatId = firstId(boat)
    if (!boatId) return

    await tx.execute(sql`
      INSERT INTO excursion_pricing (
        id, "excursionId", "boatId", "priceAr", "supplierPriceAr", active, "createdAt"
      )
      SELECT ${PRICE_ID}, ${excursionId}, ${boatId}, ${AMPANGORINA_SUNSET_DILIP_AR}, ${AMPANGORINA_SUNSET_DILIP_AR}, true, now()
      WHERE NOT EXISTS (
        SELECT 1 FROM excursion_pricing ep
        WHERE ep."excursionId" = ${excursionId} AND ep."boatId" = ${boatId}
      )
      ON CONFLICT (id) DO NOTHING
    `)

    await tx.execute(sql`
      INSERT INTO excursion_selling_pricing (
        id, "excursionId", "boatId",
        "pricePax1", "pricePax2", "pricePax3", "pricePax4", "pricePax5", "pricePax6",
        active, "createdAt"
      )
      SELECT ${SELL_ID}, ${excursionId}, ${boatId},
        ${'45.00'}, ${'22.50'}, ${'0'}, ${'0'}, ${'0'}, ${'0'},
        true, now()
      WHERE NOT EXISTS (
        SELECT 1 FROM excursion_selling_pricing esp
        WHERE esp."excursionId" = ${excursionId} AND esp."boatId" = ${boatId}
      )
      ON CONFLICT (id) DO NOTHING
    `)
  })
}

function firstId(result: unknown): string | null {
  const rows = Array.isArray(result) ? result : (result as { rows?: unknown[] }).rows
  const row = Array.isArray(rows) ? rows[0] : undefined
  if (!row || typeof row !== 'object' || !('id' in row)) return null
  const id = (row as { id?: unknown }).id
  return typeof id === 'string' && id ? id : null
}
