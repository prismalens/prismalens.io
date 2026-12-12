const charcoal = '#29251f',
  paper = '#fff9e9',
  verm = 'var(--signal)'
function box(
  left: number,
  top: number,
  width: number,
  height: number,
  fill: string,
  radius = 0,
  stroke = 'none',
  weight = 2,
) {
  return `<rect x="${left}" y="${top}" width="${width}" height="${height}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`
}
function oval(
  left: number,
  top: number,
  wide: number,
  tall: number,
  fill: string,
) {
  return `<ellipse cx="${left}" cy="${top}" rx="${wide}" ry="${tall}" fill="${fill}"/>`
}
function plant(left: number, top: number, size: number) {
  return `<g transform="translate(${left} ${top}) scale(${size})">
  ${oval(0, 1, 34, 8, '#50371822')}
  <path d="M0 -20Q-3 -92 -36 -99Q-42 -66 -8 -37Q-65 -81 -49 -50Q-45 -35 -10 -28M3 -20Q43 -38 40 -81Q8 -76 3 -20" fill="#345842"/>
  <path d="M-2 -18Q-21 -110 10 -119Q30 -94 0 -23M0 -23Q24 -66 50 -52Q52 -32 0 -23" fill="#789653"/>
  <path d="M-25 -35H25L19 0H-19Z" fill="#bf5c36"/>
  ${box(-27, -39, 54, 10, '#ec8551', 2)}
  </g>`
}
export function backdrop() {
  return `<defs>
  <pattern id="tiles" width="92" height="53" patternUnits="userSpaceOnUse">
  <rect width="92" height="53" fill="#e7dac3"/>
  <path d="M0 53V0H92" stroke="#d6c6ae" stroke-width="2" fill="none"/>
  </pattern>
  </defs>
  ${box(0, 0, 840, 530, 'url(#tiles)')}
  ${box(0, 0, 840, 113, '#d4c7af')}
  ${box(0, 106, 840, 9, '#917656')}
  ${[24, 574]
    .map(
      (left) => `<g transform="translate(${left} -12)">
  ${box(0, 0, 242, 105, paper, 2, charcoal)}
  ${box(7, 0, 228, 96, '#c4e1df')}
  ${left === 24 ? oval(182, 42, 19, 19, '#ffde8e') : ''}
  ${Array.from({ length: 13 }, (_, index) => box(7 + index * 17.5, 96 - (18 + ((index * 19) % 43)), 18, 18 + ((index * 19) % 43), index % 2 ? '#9bbab1' : '#b1cdc7')).join('')}
  ${[78, 158].map((offset) => box(offset, 0, 6, 98, paper)).join('')}
  ${box(4, 39, 234, 5, paper)}
  ${box(-6, 99, 254, 7, '#9b8061', 1)}
  </g>`,
    )
    .join('')}
  ${box(314, 12, 210, 76, '#967052', 4)}
  ${box(310, 8, 210, 76, paper, 3, charcoal)}
  <g transform="translate(325 21) scale(.41)">
  <image href="/favicon.svg" width="112" height="112"/>
  </g>
  <text x="384" y="53" fill="${charcoal}" style="font:bold 24px Arial;letter-spacing:-1.2px">PrismaLens</text>
  ${[534, 556, 284].map((left, index) => box(left, 44 + 8 * index, 15, 17, ['#ffce64', '#ff9778', '#e6f094'][index])).join('')}
  <path d="M0 115H240L386 238H145ZM575 115H813L840 141V234H719Z" fill="#fff5c7" opacity=".38"/>
  ${plant(49, 430, 0.8)}
  ${plant(792, 411, 0.71)}`
}
function head(color: string, manager = false) {
  return `<g class="face">
  ${box(-30, -32, 60, 21, charcoal, 5)}
  ${box(-24, -42, 48, 40, color, 11, charcoal, 2.5)}
  ${box(-19, -33, 39, 24, charcoal, 7)}
  <g class="eye">
  ${box(-8, -27, 5, 11, '#ffedba', 2)}
  ${box(7, -27, 5, 11, '#ffedba', 2)}
  </g>
  ${
    manager
      ? `<path d="M-24 -37Q-22 -55 0 -55Q22 -55 23 -37Z" fill="${verm}" stroke="${charcoal}" stroke-width="2"/>
  ${box(-23, -40, 56, 6, verm, 3, charcoal)}`
      : `${box(-2, -54, 4, 12, charcoal)}
  ${oval(0, -54, 5, 5, color)}`
  }
  </g>`
}
export function station(
  left: number,
  top: number,
  index: number,
  name: string,
  icon: string,
) {
  const color = [
    '#ffa781',
    '#9ed5d1',
    '#ffdc68',
    '#c7c4ee',
    '#eec28c',
    '#b8ce82',
    '#e3a7bb',
  ][index]
  return `<g class="station${index === 1 ? ' assigned' : ''}" transform="translate(${left} ${top})" data-left="${left}" data-name="${name}" tabindex="0" role="button" aria-label="Assign work to ${name}" style="--delay:-${index * 0.73 + 0.1}s">
  ${oval(0, 74, 90, 14, '#513c2728')}
  ${box(-78, -5, 47, 58, '#705847', 9, charcoal)}
  ${box(-69, 50, 28, 7, charcoal, 3)}
  ${box(-58, 54, 6, 18, charcoal)}
  ${box(-74, 70, 38, 5, charcoal, 3)}
  ${box(-43, 21, 105, 44, '#9d7151', 2)}
  ${box(-34, 52, 7, 22, charcoal)}
  ${box(72, 52, 7, 22, charcoal)}
  <path d="M-38 9H73L87 38H-52Z" fill="#ffdaa0" stroke="${charcoal}" stroke-width="2"/>
  ${box(-52, 37, 139, 10, '#c68954', 2, charcoal)}
  ${box(-14, 21, 46, 10, charcoal, 2)}
  ${box(-10, 23, 38, 3, '#9a9991', 1)}
  <g transform="translate(-49 -6)">
  ${box(-16, 1, 33, 40, color, 8, charcoal)}
  ${head(color)}
  <path d="M-8 47V58H4V77M9 47V57H23V75" stroke="${charcoal}" stroke-width="8" stroke-linejoin="round" fill="none"/>
  ${box(-1, 72, 19, 10, color, 4, charcoal)}
  ${box(18, 70, 19, 10, color, 4, charcoal)}
  ${box(-17, 39, 36, 11, charcoal, 4)}
  ${[0, 1]
    .map(
      (side) => `<g class="hand ${side ? 'other' : ''}">
  <path d="M${side ? 12 : -8} 14L${side ? 28 : 5} 29H${side ? 56 : 39}" fill="none" stroke="${charcoal}" stroke-linecap="round" stroke-linejoin="round" stroke-width="9"/>
  ${box(side ? 49 : 32, 23, 15, 12, color, 5, charcoal)}
  </g>`,
    )
    .join('')}
  </g>
  ${box(48, -5, 7, 24, charcoal)}
  ${box(36, 15, 32, 5, charcoal, 2)}
  ${box(12, -46, 75, 49, charcoal, 5, '#161512')}
  ${box(17, -41, 65, 38, '#36332e', 2)}
  <svg x="21" y="-34" width="24" height="24" viewBox="0 0 24 24" class="badge">
  ${icon}
  </svg>
  <g transform="translate(50 -34)">
  <g class="codefeed">
  ${[22, 14, 26, 17, 22].map((width, row) => box(0, row * 6, width, 3, row % 2 ? '#ff9862' : '#b1d9ac', 1)).join('')}
  </g>
  </g>
  ${box(1, 49, 91, 25, charcoal, 5).replace('<rect', '<rect class="desklabel"')}
  <text class="deskname" x="46" y="66" fill="white" text-anchor="middle" ${index === 3 ? 'textLength="84" lengthAdjust="spacingAndGlyphs"' : ''}>
  ${name}
  </text>
  <g class="callout">
  ${oval(-84, -48, 13, 13, verm)}
  <text x="-84" y="-42" text-anchor="middle" fill="white">✓</text>
  </g>
  </g>`
}
export function manager() {
  return `${oval(0, 53, 36, 7, '#50371838')}
  <g class="boss" style="--delay:-1s">
  <g class="shoes">
  ${[-12, 9]
    .map(
      (left) => `<g class="shoe">
  ${box(left, 26, 8, 24, charcoal, 3)}
  ${box(left - 3, 43, 19, 11, verm, 4, charcoal)}
  </g>`,
    )
    .join('')}
  </g>
  ${box(-19, -1, 38, 35, charcoal, 7)}
  <path d="M-9 0L0 15L9 0" fill="white"/>
  <path d="M0 4L5 18L0 24L-5 18Z" fill="${verm}"/>
  ${head(verm, true)}
  <g class="point">
  <path d="M17 13L34 18L49 5" stroke="${charcoal}" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M48 6L59 1" stroke="${charcoal}" stroke-width="6" stroke-linecap="round"/>
  ${oval(48, 7, 7, 7, verm)}
  </g>
  <g transform="rotate(-12 -22 16)">
  ${box(-39, -1, 26, 35, '#b3885d', 3, charcoal)}
  ${box(-36, 3, 20, 27, paper)}
  ${box(-31, -3, 10, 6, charcoal, 1)}
  ${[9, 15, 21].map((top) => box(-33, top, 13, 2, charcoal)).join('')}
  ${oval(-16, 20, 6, 6, verm)}
  </g>
  </g>
  <g class="ask">
  <g id="message" transform="translate(58 -46)">
  ${box(0, 0, 209, 44, paper, 9, charcoal)}
  <path id="tail" d="M1 19L-15 32L1 34" fill="${paper}" stroke="${charcoal}" stroke-width="2"/>
  <text class="speech" x="104" y="28" text-anchor="middle" id="job">Fix checkout.</text>
  </g>
  </g>
  </g>`
}
