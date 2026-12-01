import { animate, scroll } from 'motion'

type Offset = NonNullable<Parameters<typeof scroll>[1]>['offset']

// Home page motion tied to scroll position; reduced motion keeps every element at rest.
export function initScrollMotion(): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)]
  const enter: Offset = ['start 0.98', 'start 0.62']
  const link = (el: Element, kf: Parameters<typeof animate>[1], target: Element = el, offset: Offset = enter) =>
    scroll(animate(el, kf, { ease: 'linear' }), { target, offset })

  const run = document.querySelector('[data-hero-run]')
  if (run && matchMedia('(min-width: 901px)').matches) link(run, { y: [0, 90], rotate: [0, -2], scale: [1, 0.94] }, run, ['start 0.3', 'end start'])

  // The last heading sits near the page end, so it must finish while still low in the viewport.
  for (const copy of $('[data-rise]'))
    link(copy, { opacity: [0, 1], x: [-48, 0] }, copy, copy.closest('.cta') ? ['start end', 'start 0.85'] : enter)

  const deck = document.querySelector('[data-deck-wrap]')
  if (deck) {
    const wide = matchMedia('(min-width: 761px)').matches
    $('.key', deck).forEach((k, i) => {
      if (!wide) return link(k, { y: [16, 0], opacity: [0, 1] }, deck, ['start 0.95', 'start 0.55'])
      const a = (i * 137.5 * Math.PI) / 180
      const r = 60 + (i % 4) * 30
      link(k, { x: [Math.cos(a) * r, 0], y: [Math.sin(a) * r, 0], rotate: [(i % 2 ? 1 : -1) * 18, 0], opacity: [0, 1] }, deck, ['start end', 'start 0.45'])
    })
    const out = deck.querySelector('.readout')
    if (out) link(out, { opacity: [0, 1], scale: [0.9, 1] }, deck, ['start end', 'start 0.45'])
  }

  const tree = document.querySelector('[data-tree]')
  if (tree) {
    const branch = tree.querySelector('.branch')
    if (branch) link(branch, { pathLength: [0, 1] }, tree, ['start end', 'center center'])
    const chip = tree.querySelector('.chip')
    if (chip) link(chip, { x: [-150, 0], opacity: [0, 1] }, tree, ['start 0.85', 'center center'])
  }

  const pr = document.querySelector('[data-pr]')
  if (pr) {
    const evs = $('.ev', pr)
    evs.forEach((ev, i) => {
      const from = 0.95 - i * 0.07
      link(ev, { opacity: [0, 1], y: [-26, 0], scale: [0.8, 1] }, pr, [`start ${from}`, `start ${from - 0.12}`])
    })
  }

  const ranks = document.querySelector('[data-ranks]')
  if (ranks) {
    $('.bar i', ranks).forEach((b, i) => link(b, { scaleX: [0, 1] }, ranks, [`start ${0.95 - i * 0.06}`, `center ${0.6 - i * 0.04}`]))
    $('li', ranks).forEach((li, i) => link(li, { x: [i % 2 ? 60 : -60, 0], opacity: [0, 1] }, ranks, ['start end', 'start 0.6']))
  }
}
