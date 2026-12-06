import { readFile } from 'fs/promises'
import { connection } from 'next/server'
import { cacheSecondsUntilLogoChange, isChristmasLogoSeason } from '@/lib/brand-logo'
import { brandAssetAbsolutePath } from '@/lib/brand-logo-file'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(request: Request) {
  await connection()
  const src = new URL(request.url).searchParams.get('src') || ''
  const publicPath = src.startsWith('/') ? src : `/${src}`
  const file = brandAssetAbsolutePath(publicPath)
  if (!file) return new Response('Not found', { status: 404 })

  const buf = await readFile(file)
  const maxAge = cacheSecondsUntilLogoChange()
  return new Response(buf, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': `public, max-age=0, s-maxage=${maxAge}, must-revalidate`,
      'X-Logo-Season': isChristmasLogoSeason() ? 'christmas' : 'usual',
    },
  })
}
