// Offline design book. Each row is a separate composition and a proposed
// pencil route. Only the level JSON goes into the game. Positions in logical px.
// b = top-left rectangle, c = quadratic, v = centered checkpoint pad.
// Letters a,b,... refer to the stones in authored order. A null lifts the pen.
import { template, pad, read } from './verify-rides.mjs'
const b = (x, y, width, angle = 0, height = 23) => ({ x, y, width, height, angle })
const c = (x, y, u, v, w, h, thickness = 22) => ({
  start: { x, y },
  control: { x: u, y: v },
  end: { x: w, y: h },
  thickness,
})
const v = (x, y, width = 110) => ({ ...b(x - width / 2, y, width), gate: true })
const A = 'a',
  B = 'b',
  C = 'c',
  D = 'd',
  E = 'e'
const categories = [
  'fundamentals',
  'momentum',
  'clearance',
  'contact',
  'connection',
  'flight',
  'landing',
  'combination',
  'limited-ink',
  'mastery',
]
const mix = (n) => (Math.imul(n, 2654435761) ^ 0x31c2026) >>> 0
const designs = []
function stage(t, difficulty, start, end, pieces, plan, options = {}) {
  const number = designs.length + 1
  const seed = mix(number)
  const key = 'T' + String(t).padStart(2, '0')
  const pattern = template(key)
  const left = structuredClone(pattern.platforms[0])
  const right = structuredClone(pattern.platforms.at(-1))
  // Keep a safe run-up and an open drawing span (minimum 910 px).
  if (number > 10) {
    left.width += ((seed >>> 9) % 12) * 2
    const shift = ((seed >>> 5) % 5) * 2
    right.width += shift
    right.x -= shift
  }
  left.y = start
  right.y = end
  const platforms = [left],
    curves = [],
    checkpoints = []
  const requiredBricks = options.hit?.split('') ?? [],
    jumpTargets = options.jump ? [options.jump] : []
  pieces.forEach((piece, i) => {
    const id = String.fromCharCode(97 + i)
    const optional = !requiredBricks.includes(id)
    if (piece.start) curves.push({ id, ...piece, optional })
    else {
      const { gate, ...rect } = piece
      platforms.push({ id, ...rect, optional })
      if (gate)
        checkpoints.push({
          id: 'violet-' + id,
          base: id,
          x: rect.x + rect.width / 2,
          y: rect.y - 56,
          rx: 25,
          ry: 56,
        })
    }
  })
  platforms.push(right)
  const objectives = {}
  if (requiredBricks.length) objectives.requiredBricks = requiredBricks
  if (checkpoints.length) objectives.checkpoints = checkpoints
  if (checkpoints.length > 1) objectives.ordered = options.ordered ?? true
  if (jumpTargets.length) objectives.jumpTargets = jumpTargets
  const legacy =
    number === 1
      ? read('tests/fixtures/phase3a.json')
      : number === 3
        ? read('tests/fixtures/phase2.json')
        : undefined
  const data = {
    id: legacy?.id ?? 'ride-' + pad(number),
    number,
    template: key,
    difficulty,
    category: categories[Math.floor((number - 1) / 10)],
    environment: ['alpine', 'rooftops', 'pine', 'desert', 'moonlit'][Math.floor((number - 1) / 20)],
    origin: { kind: 'generated', seed, revision: 2 },
    platforms,
    ...(curves.length ? { curves } : {}),
    objectives,
    ...(options.ink ? { inkLimit: options.ink } : {}),
    ...(options.line
      ? { dialogue: { intro: [options.line] } }
      : legacy
        ? { dialogue: legacy.dialogue }
        : {}),
  }
  designs.push({ data, plan })
}

// 01–10. No mandatory stones. Leave clear space above and below every introduction.
stage(1, 1, 370, 370, [], [])
stage(2, 1, 431, 339, [c(695, 396, 793, 391, 901, 346)], [A])
stage(4, 1, 414, 383, [b(456, 378, 112, 0, 30), b(746, 433, 110, 0, 30)], [A, B])
stage(3, 2, 291, 448, [c(503, 358, 678, 507, 927, 448)], [[395, 311], A])
stage(5, 2, 410, 384, [c(400, 285, 605, 132, 832, 266, 25)], [[580, 433]])
stage(
  1,
  1,
  315,
  347,
  [],
  [
    [407, 401],
    [625, 431],
    [801, 421],
  ],
  { line: 'How wild can we go?' },
)
stage(7, 2, 293, 295, [c(386, 358, 467, 455, 587, 455), c(818, 456, 925, 451, 987, 360)], [A, B])
stage(
  4,
  2,
  398,
  313,
  [b(373, 407, 136, 0.08), b(605, 341, 125, -0.18), b(868, 322, 102, 0.1)],
  [A, B, C],
)
stage(8, 2, 305, 453, [c(424, 381, 540, 424, 681, 372), b(839, 426, 194, 0.12)], [A, B])
stage(
  10,
  3,
  310,
  325,
  [c(362, 386, 439, 488, 553, 473), b(532, 279, 155, -0.16), b(796, 428, 138, -0.19)],
  [A, C],
)

// 11–20. Recovery spans break up long climbs, deep bowls and flying exits.
stage(1, 1, 450, 394, [b(620, 456, 155)], [[418, 468], A])
stage(3, 2, 219, 488, [b(440, 288, 118, 0.25), c(746, 424, 875, 530, 1003, 486)], [A, B])
stage(2, 2, 487, 287, [c(506, 424, 623, 436, 710, 348)], [A, [953, 285]])
stage(4, 2, 299, 397, [b(355, 259, 123, -0.11), b(677, 389, 176, 0.22)], [A, B])
stage(
  7,
  3,
  247,
  346,
  [c(329, 296, 450, 507, 608, 516), c(700, 514, 793, 524, 864, 412), b(970, 338, 95)],
  [A, B, C],
)
stage(2, 2, 457, 268, [b(445, 415, 144, -0.21), c(764, 348, 853, 339, 950, 262)], [A, B])
stage(
  3,
  2,
  261,
  533,
  [c(356, 313, 452, 477, 657, 447), b(888, 350, 132, -0.08)],
  [A, [790, 506], [972, 531]],
)
stage(8, 3, 366, 379, [c(523, 457, 671, 512, 762, 407), b(915, 383, 126, -0.11)], [A, B])
stage(
  2,
  3,
  518,
  245,
  [c(684, 345, 794, 358, 890, 278)],
  [
    [369, 458],
    [601, 338],
    [854, 253],
  ],
)
stage(7, 3, 262, 225, [c(352, 337, 455, 514, 605, 512), c(739, 512, 884, 511, 986, 341)], [A, B], {
  line: 'Save some speed for the climb!',
})

// 21–30. Read the helmet clearance or choose a higher line.
stage(
  5,
  2,
  356,
  449,
  [c(476, 312, 660, 201, 890, 352)],
  [
    [404, 443],
    [715, 505],
    [943, 485],
  ],
)
stage(
  6,
  2,
  386,
  362,
  [b(504, 354, 262, -0.44, 58)],
  [
    [423, 295],
    [655, 240],
    [840, 249],
  ],
)
stage(
  10,
  3,
  277,
  382,
  [c(339, 345, 403, 418, 492, 409), b(540, 219, 169, -0.19), b(835, 457, 147, -0.1)],
  [A, [703, 469], C],
)
stage(
  5,
  3,
  419,
  278,
  [c(395, 346, 543, 226, 689, 305), b(876, 367, 95, -0.18)],
  [[405, 483], [604, 473], [793, 415], B],
)
stage(
  6,
  3,
  327,
  345,
  [b(544, 309, 214, -1.01, 84), b(817, 260, 136, 0.2)],
  [
    [373, 439],
    [555, 573],
    [756, 564],
    [948, 479],
  ],
)
stage(2, 2, 472, 307, [b(372, 315, 156, 0.12), c(656, 450, 810, 446, 926, 310)], [[536, 470], B])
stage(5, 3, 294, 365, [c(500, 392, 717, 132, 942, 345, 26)], [A])
stage(
  6,
  3,
  471,
  291,
  [b(467, 366, 186, 0.68, 49), b(814, 317, 142, -0.23)],
  [[373, 368], [531, 281], [726, 262], B],
)
stage(
  4,
  3,
  312,
  435,
  [b(371, 214, 118, -0.14), b(577, 410, 104, 0.16), b(749, 309, 136, 0.15), b(933, 474, 98, -0.13)],
  [[394, 371], B, [773, 478], D],
)
stage(
  10,
  4,
  289,
  242,
  [c(311, 355, 414, 487, 579, 462), b(606, 222, 221, -0.18, 32)],
  [A, [785, 467], [898, 436]],
)

// 31–40. Gold dots require real top-face tire contact.
stage(1, 2, 356, 363, [b(535, 362, 201)], [A], { hit: A, line: 'Roll over the gold dot!' })
stage(
  4,
  2,
  339,
  297,
  [b(407, 288, 106, 0.1), b(683, 372, 135, -0.115), b(933, 238, 86, 0.22)],
  [A, B, C],
  { hit: B },
)
stage(3, 3, 210, 439, [c(534, 372, 739, 563, 959, 434)], [[367, 252], A], { hit: A })
stage(2, 3, 495, 287, [c(433, 484, 558, 491, 632, 373), b(847, 314, 150, -0.19)], [A, B], { hit: B })
stage(
  7,
  3,
  311,
  352,
  [c(385, 381, 470, 469, 553, 522), b(612, 517, 116), c(803, 509, 877, 514, 980, 406)],
  [A, B, C],
  { hit: 'ab' },
)
stage(4, 2, 378, 443, [b(452, 429, 141, 0.14), b(716, 365, 135, -0.04)], [A, B], { hit: 'ab' })
stage(
  6,
  3,
  393,
  366,
  [b(428, 330, 148, -0.16), b(675, 373, 206, 0.77, 65)],
  [A, [659, 269], [827, 268]],
  { hit: A },
)
stage(
  5,
  3,
  380,
  386,
  [c(378, 307, 596, 210, 809, 328), b(593, 455, 128), b(903, 449, 90, -0.2)],
  [[394, 448], B, C],
  { hit: 'bc' },
)
stage(
  4,
  4,
  298,
  301,
  [b(362, 378, 128, 0.2), b(580, 261, 115), b(735, 454, 116, -0.18), b(947, 348, 104, -0.29)],
  [A, [610, 470], C, D],
  { hit: 'acd' },
)
stage(
  10,
  4,
  270,
  277,
  [c(345, 387, 487, 526, 599, 491), b(478, 279, 223, 0.2, 32), b(821, 425, 160, -0.31)],
  [A, C],
  { hit: 'ac' },
)

// 41–50. Establish one gate, then independent and numbered pairs.
stage(9, 2, 376, 362, [v(661, 385, 145)], [A], { line: 'Connect the pad and ride through!' })
stage(1, 2, 421, 335, [v(479, 447, 113), b(855, 346, 126)], [A, B])
stage(
  9,
  3,
  331,
  412,
  [b(397, 263, 131, -0.12), v(666, 477), c(833, 466, 953, 477, 1028, 410)],
  [[402, 435], B, C],
)
stage(4, 3, 446, 308, [b(411, 423, 100, -0.22), b(650, 295, 140, 0.07), v(927, 373)], [A, B, C], {
  hit: A,
})
stage(
  9,
  3,
  340,
  348,
  [
    b(356, 259, 98, 0, 22),
    b(829, 259, 98, 0, 22),
    c(306, 371, 389, 453, 493, 441, 21),
    v(640, 472, 98),
    c(795, 441, 899, 453, 982, 371, 21),
  ],
  [C, D, E],
)
stage(
  7,
  3,
  249,
  306,
  [c(367, 364, 441, 484, 535, 480), v(685, 498, 130), c(859, 464, 963, 449, 1006, 347)],
  [A, B, C],
)
stage(5, 3, 380, 401, [c(455, 318, 630, 192, 835, 335), v(405, 482), v(920, 491)], [B, [663, 524], C], {
  ordered: false,
})
stage(9, 3, 309, 428, [v(402, 343), c(550, 382, 624, 505, 719, 481), v(945, 461)], [A, B, C], {
  line: 'Violet gates in number order!',
})
stage(6, 4, 440, 393, [b(576, 367, 168, -0.95, 66), v(424, 301), v(897, 292)], [B, [640, 210], C])
stage(
  9,
  4,
  316,
  313,
  [v(400, 405, 90), v(649, 490, 106), v(927, 374, 116), b(561, 285, 188, -0.07)],
  [A, B, C],
)

// 51–60. Jumps are measured by a flight ending on the indicated stone.
stage(8, 2, 306, 441, [c(446, 396, 562, 445, 681, 376), b(822, 426, 222, 0.155)], [A, null, B], {
  jump: B,
  line: 'Jump onto the arrow brick!',
})
stage(3, 3, 234, 466, [b(402, 286, 146, 0.105), b(700, 413, 232, 0.19)], [A, null, B], { jump: B })
stage(8, 3, 360, 465, [c(337, 396, 423, 450, 565, 386), b(719, 449, 179, 0.14)], [A, null, B], {
  jump: B,
})
stage(
  10,
  3,
  282,
  438,
  [
    c(340, 335, 410, 367, 516, 353),
    b(622, 352, 124, -0.08),
    b(865, 451, 171, 0.13),
    b(469, 185, 165, 0.06),
  ],
  [A, B, null, C],
  { jump: C },
)
stage(7, 3, 262, 425, [c(306, 319, 465, 555, 676, 411), b(843, 460, 218, 0.21)], [A, null, B], {
  jump: B,
})
// Draw the launch lip in open space, with room to recover on the long target.
stage(8, 2, 322, 475, [b(750, 444, 237, 0.14)], [[415, 375], [602, 350], null, A], { jump: A })
stage(2, 3, 465, 313, [c(471, 461, 558, 454, 674, 382), b(801, 411, 156, -0.08)], [A, null, B], {
  jump: B,
})
stage(
  3, 3, 207, 479,
  [b(345, 259, 108, 0.21), c(781, 379, 868, 472, 1000, 458), b(553, 312, 117, 0.07)],
  [A, C, null, B],
  { jump: B },
)
stage(
  8, 4, 252, 405,
  [c(518, 329, 589, 401, 699, 332), b(881, 385, 131, 0.09), b(350, 270, 89, 0.16)],
  [C, A, null, B],
  { hit: C, jump: B },
)
stage(
  10,
  4,
  296,
  396,
  [b(388, 357, 106, 0.24), c(554, 422, 616, 458, 730, 385), b(859, 449, 186, 0.18)],
  [A, B, null, C],
  { hit: A, jump: C },
)

// 61–70. Change the shape, height, approach and size of the receiving surface.
stage(3, 3, 217, 498, [b(531, 287, 180, 0.2), b(818, 445, 152, 0.22)], [A, null, B], { jump: B })
stage(
  8,
  3,
  365,
  436,
  [b(612, 402, 208, 0.147), b(950, 349, 96, -0.12)],
  [[332, 400], [478, 348], null, A, B],
  { jump: A, line: 'Can you build a takeoff?' },
)
stage(
  6,
  3,
  345,
  416,
  [b(524, 447, 153, -0.69, 57), b(675, 354, 184, 0.114)],
  [[365, 302], [526, 250], null, B],
  { jump: B },
)
stage(7, 4, 206, 349, [c(369, 305, 497, 418, 660, 362), b(808, 388, 213, 0.109)], [A, null, B], {
  jump: B,
})
stage(
  8,
  4,
  288,
  371,
  [b(360, 309, 119, 0.16), c(563, 390, 659, 426, 770, 341), b(921, 402, 143, 0.035)],
  [A, B, null, C],
  { jump: C },
)
stage(
  4,
  3,
  305,
  458,
  [b(368, 355, 107, -0.04), b(607, 425, 152, 0.13), b(912, 423, 126, 0.15)],
  [A, null, B, C],
  { jump: B, hit: C },
)
stage(
  7,
  3,
  320,
  260,
  [c(539, 403, 672, 541, 779, 487), c(892, 431, 990, 371, 1012, 299)],
  [[398, 310], null, A, B],
  { jump: A },
)
stage(
  5,
  4,
  398,
  441,
  [c(376, 271, 572, 120, 786, 248), b(496, 410, 155, -0.13), b(775, 478, 186, 0.13)],
  [B, null, C],
  { jump: C },
)
stage(8, 4, 342, 293, [c(396, 421, 550, 439, 660, 335), b(790, 399, 195, -0.04)], [A, null, B], {
  jump: B,
})
stage(
  10,
  4,
  228,
  363,
  [b(358, 283, 126, 0.193), b(625, 164, 154, -0.12), b(604, 409, 182, 0.18), b(939, 400, 94, -0.18)],
  [A, null, C, D],
  { jump: C, hit: D },
)

// 71–80. Alternate linked objectives with shorter breaks in the pace.
stage(4, 3, 390, 386, [v(458, 341), b(696, 407, 118, 0.22), b(945, 414, 109, -0.11)], [A, B, C], {
  hit: C,
})
stage(
  9,
  4,
  258,
  389,
  [c(327, 344, 418, 431, 522, 411), v(679, 436), b(753, 242, 181, 0.11), v(984, 408)],
  [A, B, D],
  { hit: A },
)
stage(
  6,
  3,
  397,
  342,
  [b(560, 301, 193, -0.48, 57), b(463, 513, 152, 0.1), v(903, 489)],
  [[375, 483], B, [706, 543], C],
  { hit: B },
)
stage(
  2,
  4,
  513,
  281,
  [v(402, 486, 100), c(547, 439, 646, 461, 770, 334), b(905, 319, 109, -0.22)],
  [A, B, C],
  { hit: 'bc' },
)
stage(
  8,
  4,
  297,
  418,
  [v(422, 370, 119), b(590, 358, 112, -0.17), b(832, 417, 164, 0.16)],
  [A, B, null, C],
  { jump: C },
)
stage(5, 3, 305, 353, [c(431, 399, 632, 177, 856, 391), v(998, 405)], [A, B], { hit: A })
stage(
  7,
  4,
  266,
  284,
  [c(380, 349, 451, 472, 594, 465), c(727, 469, 821, 476, 895, 366), v(1003, 315, 99)],
  [A, B, C],
  { hit: 'ab' },
)
stage(9, 4, 363, 433, [v(415, 329), b(576, 419, 180, 0.12), v(1023, 461, 95)], [A, null, B, C], {
  jump: B,
})
stage(
  6,
  4,
  332,
  308,
  [b(390, 293, 177, -0.16), b(622, 481, 196, 0.87, 52), v(778, 332, 151)],
  [A, null, C],
  { jump: C, hit: A },
)
stage(
  10,
  5,
  302,
  398,
  [v(385, 341, 112), b(503, 220, 144, 0.22), c(535, 408, 631, 472, 728, 395), b(835, 456, 199, 0.13)],
  [A, C, null, D],
  { hit: C, jump: D },
)

// 81–90. Ink pays for the drawn connections only. Existing stone costs nothing.
stage(1, 2, 324, 389, [b(471, 343, 258, 0.06)], [A], { ink: 868, line: 'The bricks save ink!' })
stage(7, 3, 301, 382, [c(353, 385, 468, 509, 632, 493), c(771, 457, 828, 459, 909, 373)], [A, B], {
  ink: 688,
})
stage(5, 3, 374, 329, [c(430, 334, 640, 105, 901, 334, 24)], [A], { ink: 612 })
stage(3, 3, 217, 461, [b(386, 265, 173, 0.21), b(675, 395, 130, 0.24), b(950, 434, 106)], [A, B, C], {
  ink: 677,
  hit: B,
})
stage(
  4,
  4,
  360,
  287,
  [b(366, 292, 146, -0.11), v(668, 386, 132), b(822, 227, 97), b(920, 412, 119, -0.06)],
  [A, B, D],
  { ink: 716 },
)
stage(2, 3, 470, 246, [c(369, 468, 499, 452, 587, 361), b(741, 340, 178, -0.22)], [A, B], { ink: 636 })
stage(6, 4, 375, 405, [b(560, 367, 228, 0.59, 47), v(835, 296), b(374, 254, 112)], [C, B], { ink: 842 })
stage(8, 4, 352, 425, [c(450, 389, 545, 437, 648, 366), b(772, 441, 210, 0.16)], [A, null, B], {
  ink: 492,
  jump: B,
})
stage(9, 4, 425, 334, [v(424, 443), b(594, 338, 112, -0.14), v(903, 380)], [A, B, C], {
  ink: 738,
  hit: B,
})
stage(
  10,
  5,
  253,
  321,
  [c(347, 348, 428, 478, 565, 472), v(697, 469, 108), b(585, 277, 214, 0.05), b(892, 411, 144, -0.22)],
  [A, B, D],
  { ink: 619, hit: 'ad' },
)

// 91–100. Combine established objectives without introducing new rules.
stage(
  4,
  4,
  339,
  278,
  [b(420, 299, 134, -0.11), v(751, 352, 144), b(920, 254, 105, -0.12)],
  [A, null, B, C],
  { jump: B, ink: 655 },
)
stage(
  9,
  4,
  257,
  399,
  [v(365, 305, 98), v(667, 405, 141), c(837, 461, 922, 483, 1026, 409)],
  [A, null, B, [787, 403], C],
  { jump: B, hit: C },
)
stage(
  7,
  4,
  277,
  246,
  [c(330, 351, 432, 474, 520, 473), v(631, 496, 97), c(755, 474, 901, 439, 976, 282)],
  [A, B, C],
  { hit: 'ac', ink: 566 },
)
stage(
  5,
  4,
  414,
  392,
  [c(421, 327, 651, 168, 908, 326), v(537, 463), b(752, 520, 138, -0.09)],
  [[385, 467], B, C, [938, 472]],
  { ink: 798, hit: C },
)
stage(
  6,
  5,
  390,
  390,
  [b(579, 282, 190, 0.85, 64), v(402, 430), v(829, 509, 128), b(962, 464, 80, -0.23)],
  [B, [574, 511], C, D],
  { ink: 740, hit: D },
)
stage(
  8,
  4,
  258,
  369,
  [c(380, 354, 515, 416, 603, 333), b(803, 396, 134, 0.17), b(996, 341, 86, -0.08)],
  [A, null, B, C],
  { jump: B, hit: C, ink: 478 },
)
stage(
  7,
  5,
  239,
  381,
  [c(342, 341, 497, 522, 658, 391), b(807, 385, 166, 0.06), v(1064, 401, 100)],
  [A, null, B, C],
  { jump: B, hit: A, ink: 354 },
)
stage(
  9,
  5,
  374,
  281,
  [
    v(380, 412, 86),
    b(482, 249, 131, -0.19),
    v(672, 481),
    c(826, 437, 885, 423, 923, 367),
    v(1040, 312, 88),
  ],
  [A, C, D, E],
  { hit: D, ink: 671 },
)
stage(
  4,
  5,
  270,
  394,
  [b(375, 338, 128, -0.12), b(620, 420, 165, 0.11), v(917, 433), b(855, 247, 147, -0.16)],
  [A, null, B, C],
  { hit: A, jump: B, ink: 514 },
)
stage(
  10,
  5,
  262,
  365,
  [v(358, 315, 98), c(507, 338, 596, 390, 706, 323), b(831, 368, 173, 0.15), v(1065, 388, 86)],
  [A, B, null, C, D],
  { hit: B, jump: C, ink: 409, line: 'One last ride. Let’s fly!' },
)

export default designs
