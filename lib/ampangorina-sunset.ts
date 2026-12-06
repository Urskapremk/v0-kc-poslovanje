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

// This excursion only. Nero holds the 150.000 Ar. Asgari is cleared.
// Other excursions and their boat cells are not written.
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

    const nero = await tx.execute(sql`
      SELECT id
      FROM boats
      WHERE lower(btrim(name)) = lower(${AMPANGORINA_SUNSET_COLUMN})
        AND COALESCE(active, true) = true
      ORDER BY CASE WHEN id = 'boat-nero' THEN 0 ELSE 1 END, id
      LIMIT 1
    `)
    const neroId = firstId(nero)
    if (!neroId) return

    const asgari = await tx.execute(sql`
      SELECT id
      FROM boats
      WHERE lower(btrim(name)) = 'asgari'
        AND COALESCE(active, true) = true
      ORDER BY CASE WHEN id = 'boat-asgari' THEN 0 ELSE 1 END, id
      LIMIT 1
    `)
    const asgariId = firstId(asgari)

    if (asgariId) {
      await tx.execute(sql`
        UPDATE excursion_pricing
        SET "boatId" = ${neroId},
            "priceAr" = ${AMPANGORINA_SUNSET_DILIP_AR},
            "supplierPriceAr" = ${AMPANGORINA_SUNSET_DILIP_AR},
            active = true
        WHERE "excursionId" = ${excursionId}
          AND "boatId" = ${asgariId}
          AND NOT EXISTS (
            SELECT 1 FROM excursion_pricing existing
            WHERE existing."excursionId" = ${excursionId}
              AND existing."boatId" = ${neroId}
          )
      `)
      await tx.execute(sql`
        UPDATE excursion_selling_pricing
        SET "boatId" = ${neroId},
            "pricePax1" = ${'45.00'},
            "pricePax2" = ${'22.50'},
            "pricePax3" = ${'0'},
            "pricePax4" = ${'0'},
            "pricePax5" = ${'0'},
            "pricePax6" = ${'0'},
            active = true
        WHERE "excursionId" = ${excursionId}
          AND "boatId" = ${asgariId}
          AND NOT EXISTS (
            SELECT 1 FROM excursion_selling_pricing existing
            WHERE existing."excursionId" = ${excursionId}
              AND existing."boatId" = ${neroId}
          )
      `)
    }

    await tx.execute(sql`
      INSERT INTO excursion_pricing (
        id, "excursionId", "boatId", "priceAr", "supplierPriceAr", active, "createdAt"
      )
      SELECT ${PRICE_ID}, ${excursionId}, ${neroId}, ${AMPANGORINA_SUNSET_DILIP_AR}, ${AMPANGORINA_SUNSET_DILIP_AR}, true, now()
      WHERE NOT EXISTS (
        SELECT 1 FROM excursion_pricing ep
        WHERE ep."excursionId" = ${excursionId} AND ep."boatId" = ${neroId}
      )
      ON CONFLICT (id) DO NOTHING
    `)

    await tx.execute(sql`
      INSERT INTO excursion_selling_pricing (
        id, "excursionId", "boatId",
        "pricePax1", "pricePax2", "pricePax3", "pricePax4", "pricePax5", "pricePax6",
        active, "createdAt"
      )
      SELECT ${SELL_ID}, ${excursionId}, ${neroId},
        ${'45.00'}, ${'22.50'}, ${'0'}, ${'0'}, ${'0'}, ${'0'},
        true, now()
      WHERE NOT EXISTS (
        SELECT 1 FROM excursion_selling_pricing esp
        WHERE esp."excursionId" = ${excursionId} AND esp."boatId" = ${neroId}
      )
      ON CONFLICT (id) DO NOTHING
    `)

    if (asgariId) {
      await tx.execute(sql`
        DELETE FROM excursion_pricing
        WHERE "excursionId" = ${excursionId} AND "boatId" = ${asgariId}
      `)
      await tx.execute(sql`
        DELETE FROM excursion_selling_pricing
        WHERE "excursionId" = ${excursionId} AND "boatId" = ${asgariId}
      `)
    }
  })
}

function firstId(result: unknown): string | null {
  const rows = Array.isArray(result) ? result : (result as { rows?: unknown[] }).rows
  const row = Array.isArray(rows) ? rows[0] : undefined
  if (!row || typeof row !== 'object' || !('id' in row)) return null
  const id = (row as { id?: unknown }).id
  return typeof id === 'string' && id ? id : null
}
