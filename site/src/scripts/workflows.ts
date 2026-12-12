const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const flows = [
  { paths: [[0, 1450], [220, 1340], [430, 1300]], arrivals: [0, 220, 430, 1560, 1730] },
  { paths: [[0, 1250], [1250, 1250]], arrivals: [0, 1250] },
  { paths: [[0, 1960]], arrivals: [0, 490, 980, 1470, 1960] },
  { paths: [[0, 1200], [1200, 870], [1340, 870], [1480, 870]], arrivals: [1200, 1590, 1730, 1870] },
]

document.querySelectorAll<SVGSVGElement>('.diagram').forEach((scene, index) => {
  const flow = flows[index]
  const button = scene.parentElement!.querySelector<HTMLButtonElement>('.replay')!
  const nodes = scene.querySelectorAll('.node circle:first-child')
  const routes = [...scene.querySelectorAll<SVGPathElement>('.path')].map(path => {
    const runner = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
    runner.classList.add('runner')
    runner.setAttribute('r', '5')
    runner.setAttribute('fill', path.getAttribute('stroke')!)
    runner.setAttribute('stroke', '#f7f5ed')
    runner.setAttribute('stroke-width', '1.4')
    scene.append(runner)
    const length = path.getTotalLength()
    const frames = Array.from({ length: 121 }, (_, step) => {
      const point = path.getPointAtLength(length * step / 120)
      return { transform: `translate(${point.x}px,${point.y}px)`, opacity: Math.min(1, step / 3, (120 - step) / 3) }
    })
    return { runner, frames }
  })
  function stop() {
    scene.getAnimations({ subtree: true }).forEach(animation => animation.cancel())
  }
  function play() {
    observer.disconnect()
    stop()
    if (reduced.matches) return
    routes.forEach(({ runner, frames }, route) => {
      const [delay, duration] = flow.paths[route]
      runner.animate(frames, { delay, duration })
    })
    flow.arrivals.forEach((delay, arrival) => {
      nodes[arrival].animate([
        { transform: 'scale(.5)', opacity: 0.16 },
        { transform: 'scale(1.55)', opacity: 0.45, offset: 0.38 },
        { transform: 'scale(1)', opacity: 0.1 },
      ], { delay, duration: 530, easing: 'ease-out' })
    })
  }
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) play()
  }, { threshold: 0.35 })
  observer.observe(scene)
  reduced.addEventListener('change', stop)
  button.hidden = false
  button.addEventListener('click', play)
  scene.addEventListener('click', play)
})
