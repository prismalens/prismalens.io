import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'


const dir = createRequire(import.meta.url).resolve('@lobehub/icons-static-svg/package.json').replace(/package\.json$/, 'icons/')
// Each inlined copy gets its own ids: colour marks reference gradients and masks by id.
let copy = 0
export const mark = (file: string) => {
  const suffix = `agent-${++copy}`
  return readFileSync(`${dir}${file}.svg`, 'utf8')
    .replace(/(id="|url\(#|href="#)([^")]+)/g, `$1$2-${suffix}`)
    .replace(/<title>.*?<\/title>/, '')
    .replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
}
export const color = (icon: string) => (existsSync(`${dir}${icon}-color.svg`) ? mark(`${icon}-color`) : mark(icon))
