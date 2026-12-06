import { readFileSync } from 'node:fs'

const brandLogoPaths = JSON.parse(readFileSync(new URL('./brand-logo-paths.json', import.meta.url), 'utf8'))

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return {
      beforeFiles: brandLogoPaths.map((source) => ({
        source,
        destination: `/api/brand-logo?src=${source}`,
      })),
    }
  },
}

export default nextConfig
