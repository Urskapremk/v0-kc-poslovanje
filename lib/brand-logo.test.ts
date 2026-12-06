import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { isChristmasLogoSeason, ljubljanaDate, nextLogoChange } from './brand-logo'
import { BRAND_LOGO_PATHS, brandAssetAbsolutePath } from './brand-logo-file'

describe('Ljubljana Christmas logo season', () => {
  it('starts at 1 December and ends the morning of 6 January', () => {
    assert.equal(isChristmasLogoSeason(new Date('2026-11-30T22:59:00Z')), false)
    assert.equal(isChristmasLogoSeason(new Date('2026-11-30T23:00:00Z')), true)
    assert.equal(ljubljanaDate(new Date('2026-11-30T23:00:00Z')).day, 1)
    assert.equal(isChristmasLogoSeason(new Date('2026-12-06T10:00:00Z')), true)
    assert.equal(isChristmasLogoSeason(new Date('2026-12-31T22:30:00Z')), true)
    assert.equal(isChristmasLogoSeason(new Date('2027-01-05T22:59:00Z')), true)
    assert.equal(isChristmasLogoSeason(new Date('2027-01-05T23:00:00Z')), false)
    assert.equal(isChristmasLogoSeason(new Date('2026-01-05T22:59:00Z')), true)
    assert.equal(isChristmasLogoSeason(new Date('2026-01-05T23:00:00Z')), false)
    assert.equal(isChristmasLogoSeason(new Date('2026-07-15T10:00:00Z')), false)
  })

  it('names the next switch on the Ljubljana midnight', () => {
    assert.equal(nextLogoChange(new Date('2026-12-06T10:00:00Z')).toISOString(), '2027-01-05T23:00:00.000Z')
    assert.equal(nextLogoChange(new Date('2026-01-06T00:30:00Z')).toISOString(), '2026-11-30T23:00:00.000Z')
    assert.equal(nextLogoChange(new Date('2026-01-04T12:00:00Z')).toISOString(), '2026-01-05T23:00:00.000Z')
  })

  it('serves the Christmas file only inside the season', () => {
    const christmas = brandAssetAbsolutePath('/images/komba-logo-gold.png', new Date('2026-12-06T10:00:00Z'))
    const usual = brandAssetAbsolutePath('/images/komba-logo-gold.png', new Date('2026-01-06T12:00:00Z'))
    const icon = brandAssetAbsolutePath('/icon-192.png', new Date('2026-12-06T10:00:00Z'))
    assert.ok(christmas?.endsWith('/brand-assets/komba-logo-bozic.png'))
    assert.ok(usual?.endsWith('/brand-assets/komba-logo-gold.png'))
    assert.ok(icon?.endsWith('/brand-assets/komba-logo-bozic.png'))
    assert.equal(brandAssetAbsolutePath('/images/icon-boat-si.gif'), null)
  })

  it('keeps the rewrite list and the file map the same', () => {
    const json = JSON.parse(readFileSync(new URL('../brand-logo-paths.json', import.meta.url), 'utf8')) as string[]
    assert.deepEqual([...BRAND_LOGO_PATHS], json)
    const proxy = readFileSync(new URL('../proxy.ts', import.meta.url), 'utf8')
    for (const publicPath of json) {
      assert.equal(proxy.includes(`'${publicPath}'`), true, publicPath)
    }
  })
})
