// Renders the 1200×630 share card into site/public and docs/public with headless Chrome or Edge.
// Run once after the hero copy changes: CHROME_PATH=/path/to/chrome node scripts/og-image.mjs
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const chrome = process.env.CHROME_PATH
if (!chrome) throw new Error('Set CHROME_PATH to a Chrome or Edge binary.')

const brand = join(root, 'brand')
const source = join(brand, 'logo.svg')
const sheet = pathToFileURL(join(brand, 'sheet.html'))
const dir = mkdtempSync(join(tmpdir(), 'signal-'))
function render(variant, size, file) {
  sheet.searchParams.set('v', variant)
  execFileSync(chrome, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
    `--user-data-dir=${dir}`, '--default-background-color=00000000',
    '--force-device-scale-factor=1', `--window-size=${size}`, '--virtual-time-budget=2000',
    `--screenshot=${file}`, sheet.href,
  ], { stdio: 'ignore' })
}

try {
  for (const alias of ['logo-light', 'logo-dark', 'favicon']) copyFileSync(source, join(brand, `${alias}.svg`))
  const master = join(brand, 'icon.png')
  render('icon', '1024,1024', master)
  execFileSync(process.env.PYTHON || 'python', ['-c', `
from PIL import Image
icon = Image.open('icon.png').convert('RGBA')
icon.save('favicon.ico', sizes=[(16,16),(32,32),(48,48)])
tile = Image.new('RGB', icon.size, icon.getpixel((512, 30))[:3])
tile.paste(icon, mask=icon.getchannel('A'))
tile.resize((180,180), Image.Resampling.LANCZOS).save('apple-touch-icon.png')
red = tile.getchannel('R')
ink, signal = red.getextrema()
mask = red.point(lambda value: (signal - value) * 255 / (signal - ink))
glyph = mask.crop(mask.getbbox())
for scale, suffix in [(1, ''), (2, '@2x')]:
    size = 16 * scale
    icon.resize((size, size), Image.Resampling.LANCZOS).save('tray' + suffix + '.png')
    alpha = glyph.copy()
    alpha.thumbnail((size - 2 * scale, size - 2 * scale), Image.Resampling.LANCZOS)
    template = Image.new('RGBA', (size, size))
    template.paste((0, 0, 0, 255), ((size - alpha.width) // 2, scale, (size - alpha.width) // 2 + alpha.width, scale + alpha.height), alpha)
    template.save('trayTemplate' + suffix + '.png')
`], { cwd: brand })
  for (const theme of ['light', 'dark']) render(`banner-${theme}`, '1600,400', join(brand, `banner-${theme}.png`))
  render('og', '1200,630', join(brand, 'og-default.png'))
  copyFileSync(join(brand, 'og-default.png'), join(root, 'site/public/og.png'))
  for (const project of ['site', 'docs']) {
    for (const file of ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'og-default.png']) {
      copyFileSync(join(brand, file), join(root, project, 'public', file))
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
}
