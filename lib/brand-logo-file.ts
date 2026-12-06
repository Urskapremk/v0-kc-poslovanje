import path from 'path'
import { isChristmasLogoSeason } from './brand-logo'
import paths from '../brand-logo-paths.json'

export const BRAND_LOGO_PATHS: readonly string[] = paths

const KNOWN = new Set<string>(paths)
const CHRISTMAS_FILE = 'komba-logo-bozic.png'

export function brandAssetAbsolutePath(publicPath: string, now = new Date()): string | null {
  if (!KNOWN.has(publicPath)) return null
  const name = isChristmasLogoSeason(now)
    ? CHRISTMAS_FILE
    : publicPath.slice(publicPath.lastIndexOf('/') + 1)
  return path.join(process.cwd(), 'brand-assets', name)
}
