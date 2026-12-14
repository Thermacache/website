// Renders the PWA icons and the social preview image with Playwright's Chromium.
// Run: npm run icons   (requires `npx playwright` or a local Chromium)
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
import { readFileSync } from 'node:fs'

const mark = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="100%" height="100%"><rect width="32" height="32" fill="#191919"/><g transform="translate(${pad} ${pad}) scale(${(32 - 2 * pad) / 32})"><path d="M16 4v6" stroke="#ECDBBA" stroke-width="2" stroke-linecap="round"/><rect x="5" y="12" width="10" height="7" rx="1.4" fill="#2D4263"/><rect x="17" y="12" width="10" height="7" rx="1.4" fill="#C84B31"/><rect x="5" y="21" width="10" height="7" rx="1.4" fill="#2D4263"/><rect x="17" y="21" width="10" height="7" rx="1.4" fill="#2D4263"/><circle cx="16" cy="10" r="2.2" fill="#ECDBBA"/></g></svg>`

const b = await chromium.launch()
const page = await b.newPage()
const shot = async (html, w, h, path) => {
  await page.setViewportSize({ width: w, height: h })
  await page.setContent(`<html><body style="margin:0;background:#191919">${html}</body></html>`)
  await page.screenshot({ path, omitBackground: false })
}
const box = (s, pad) => `<div style="width:${s}px;height:${s}px">${mark(pad)}</div>`
await shot(box(192, 1), 192, 192, 'public/icons/icon-192.png')
await shot(box(512, 1), 512, 512, 'public/icons/icon-512.png')
await shot(box(512, 5), 512, 512, 'public/icons/icon-maskable-512.png') // safe zone for maskable
await shot(box(180, 2), 180, 180, 'public/apple-touch-icon.png')

const og = readFileSync(new URL('./og.html', import.meta.url), 'utf8')
await page.setViewportSize({ width: 1200, height: 630 })
await page.setContent(og, { waitUntil: 'networkidle' })
await page.screenshot({ path: 'public/og-image.png' })
await b.close()
console.log('icons and og-image written')
