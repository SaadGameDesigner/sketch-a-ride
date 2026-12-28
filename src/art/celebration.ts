// Ink portraits share the live equipment palette. All artwork stays at logical scale.
export const star = (x: number, y: number, k = 1) => `<path transform="translate(${x} ${y}) scale(${k})"
 d="M0 -12 Q1 -1 10 0 Q1 1 0 12 Q-1 1 -10 0 Q-1 -1 0 -12Z" fill="#ffce22" stroke="currentColor" stroke-width="1.8"/>`

const scarf = `<g class="silk"><path d="M2 0 C-38 11 -48 -28 -99 0 Q-82 -1 -77 4 L-93 14 C-56 5 -48 33 2 3Z" fill="var(--scarf)" stroke-width="3"/>
 <path d="M-80 -3 Q-63 -9 -49 -3" stroke="white" stroke-opacity=".25" stroke-width="3"/></g>`
const helmet = `<path d="M-28 1C-30 -36 21 -43 29 -4 L32 -1 Q-4 -2 -26 9Z" fill="var(--helmet)" stroke-width="3.3"/>
 <path d="M-14 -22 Q-2 -30 6 -24 Q15 -18 18 -3 L7 -2 Q0 -19 -14 -22" fill="#ef382c" stroke="none"/>
 <path d="M-22 -10Q-19 -17 -13 -19" stroke="#7294b8" stroke-width="3"/>`
function smile(wearing: boolean) {
  return `<circle r="25" fill="#fff3dc" stroke-width="3.6"/>
  ${wearing ? helmet : ''}
  <g transform="translate(0 ${wearing ? 0 : -6})">
   <g class="eyes" fill="currentColor" stroke="none">
    <ellipse cx="5" cy="6" rx="2.4" ry="3.8"/><ellipse cx="18" cy="5" rx="2.4" ry="3.8"/>
   </g>
   <path d="M2 14Q9 22 17 12" stroke-width="2.9"/>
  </g>`
}
const attributes = 'fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"'
export function cheer(pose: 'wave' | 'thumb' | 'proud' | 'relief' | 'wipe') {
  const wipe = pose === 'wipe',
    proud = pose === 'proud'
  return `<svg class="cheer" viewBox="0 0 240 130" ${attributes} aria-hidden="true">
    ${star(20, 54)}${star(57, 24, 0.93)}${star(207, 77, 0.94)}
    <path d="M129 109L124 81Q105 87 83 111" stroke-width="13"/>
    <g transform="translate(123 78) scale(.91)">${scarf}</g>
    <g transform="translate(123 48) rotate(${proud ? -17 : -9})" class="${pose}">${smile(true)}</g>
    <g class="${wipe ? 'wipe' : 'wave-arm'}" style="transform-origin:128px 82px">
      <path d="${wipe ? 'M127 82Q162 63 144 35' : proud ? 'M126 82Q165 77 189 58' : 'M126 82Q160 75 172 40'}" stroke-width="12"/>
      <circle cx="${wipe ? 144 : proud ? 189 : 172}" cy="${wipe ? 35 : proud ? 58 : 40}" r="8.5" fill="currentColor"/>
      ${pose === 'thumb' ? '<path d="M168 39l-2 -14" stroke-width="7"/>' : ''}
      <path d="M184 16l5 -14M193 22l14 -12M199 30l14 -3" stroke="#f0a214" stroke-width="4"/>
    </g>
    <circle cx="83" cy="112" r="8.6" fill="currentColor"/><path d="M78 110q2 -5 7 -4" stroke-width="2" stroke="#6784a0"/>
  </svg>`
}

export const farewell = `<svg class="farewell" viewBox="0 0 560 560" ${attributes} aria-hidden="true">
  <path d="M126 514C240 483 306 530 428 501Q493 480 532 505Q496 488 429 504C306 537 238 485 126 514Z" fill="currentColor" stroke-width="1.2"/>
  <path d="M170 508C253 490 313 530 434 502" stroke="#ffbb22" stroke-width="4" class="gold-line"/>
  <path d="M170 507C253 489 313 529 434 501" stroke="#fff6bf" stroke-width="1.5"/>
  ${star(196, 329, 1.2)}${star(221, 347, 0.8)}${star(173, 369, 0.72)}${star(453, 411)}${star(439, 435, 0.77)}
  <g stroke-width="11">
    <path d="M381 429L361 501M387 429L399 497"/>
    <path d="M375 383Q382 394 384 429" stroke-width="16"/>
    <path d="M375 384Q354 399 351 435"/>
    <path d="M365 499Q357 493 350 504Q350 508 367 505Z M395 499Q403 485 414 499Q413 502 396 502Z" fill="currentColor" stroke-width="5"/>
    <g class="wave-arm" style="transform-origin:380px 386px">
      <path d="M379 386Q402 381 421 345"/>
      <circle cx="421" cy="345" r="9.5" stroke-width="1" fill="currentColor"/>
      <path d="M434 329q10 3 10 17M446 324q8 6 8 15" stroke-width="2.6"/>
    </g>
  </g>
  <g transform="translate(376 384) scale(1.09)">${scarf}</g>
  <g transform="translate(372 359) rotate(-12)">${smile(false)}</g>
  <g transform="translate(352 459) rotate(-7) scale(.76)">${helmet}</g>
  <path d="M337 450q3 -18 16 -14" stroke-width="5"/>
  <path d="M338 298 Q326 310 345 332 Q318 323 316 298 C199 302 191 205 309 193 C388 184 499 181 505 237 C512 293 426 296 338 298Z" fill="#fff9ed" stroke-width="3"/>
  <g fill="currentColor" text-anchor="middle" transform="rotate(-4 366 238)" stroke-width=".55" font-family="Caveat" font-size="34" font-weight="700">
    <text x="368" y="240">Thanks for drawing</text><text x="367" y="272">my adventure!</text>
  </g>
 </svg>
 <canvas id="parked" width="408" height="240" aria-label="Your parked bicycle"></canvas>`
