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

const url = (p) => pathToFileURL(join(root, p)).href
const font = url('site/node_modules/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2')
const serif = url('site/node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2')

// The palette is site/src/styles/global.css's; the copy is design/COPY.md's hero.
const html = `<!doctype html>
<html><head><meta charset="utf-8">
<style>
@font-face { font-family: 'Plex'; src: url('${font}') format('woff2'); font-weight: 100 700; }
@font-face { font-family: 'Fraunces'; src: url('${serif}') format('woff2'); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; background: oklch(0.281 0.036 186.6); color: oklch(0.964 0.052 92.9);
  font-family: 'Plex', system-ui, sans-serif; }
.wrap { position: absolute; inset: 0; padding: 72px 80px; display: grid; grid-template-columns: 1fr 380px; gap: 56px; align-items: center; }
.brand { display: flex; align-items: center; gap: 14px; font-size: 30px; font-weight: 600; margin-bottom: 40px; }
.brand svg { width: 44px; height: 44px; }
h1 { font-family: 'Fraunces', Georgia, serif; font-size: 84px; line-height: .98; letter-spacing: -.025em; font-weight: 560; }
p { margin-top: 26px; font-size: 27px; color: oklch(0.83 0.038 123.8); }
.card { border-radius: 10px; border: 1px solid oklch(0.488 0.044 168.1); background: oklch(0.24 0.031 184.6); padding: 20px; display: grid; gap: 14px;
  box-shadow: 0 12px 0 -2px oklch(0.213 0.027 187.1); font-size: 18px; }
.you { justify-self: end; background: oklch(0.324 0.043 176.1); border-radius: 10px 10px 2px 10px; padding: 12px 14px; }
.ask { border: 1px solid oklch(0.725 0.148 33.4 / .6); border-radius: 8px; padding: 12px 14px; background: oklch(0.725 0.148 33.4 / .1); }
.ask b { display: inline-block; margin-top: 10px; background: oklch(0.725 0.148 33.4); color: oklch(0.24 0.045 35); padding: 8px 12px; border-radius: 4px; font-size: 16px; }
code { font-family: ui-monospace, monospace; }
</style></head>
<body><div class="wrap"><div>
  <div class="brand"><svg viewBox="0 0 256 256" fill="none"><g stroke="oklch(0.725 0.148 33.4)" stroke-linecap="round"><circle cx="142" cy="104" r="54" stroke-width="36"/><path d="M88 64V224" stroke-width="36"/><path d="M120 108A24 24 0 0 1 144 82" stroke-width="11"/></g></svg>PrismaLens</div>
  <h1>One home for your coding agents.</h1>
  <p>Threads, worktrees and pull requests, on your machine.</p>
</div>
<div class="card">
  <div class="you">Why does checkout sometimes send the order twice?</div>
  <div class="ask">OpenCode asks to run <code>ls -la</code><br><b>Allow once</b></div>
</div></div></body></html>`

const dir = mkdtempSync(join(tmpdir(), 'og-'))
const page = join(dir, 'og.html')
const out = join(dir, 'og.png')
writeFileSync(page, html)
execFileSync(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
  '--force-device-scale-factor=1', '--window-size=1200,630', '--virtual-time-budget=2000',
  `--screenshot=${out}`, pathToFileURL(page).href,
], { stdio: 'ignore' })
for (const target of ['site/public/og-default.png', 'docs/public/og-default.png']) copyFileSync(out, join(root, target))
rmSync(dir, { recursive: true, force: true })
console.log('Wrote site/public/og-default.png and docs/public/og-default.png')
