# Sketch a Ride | Phase 3B handover

Designed by Saad Ahmed. Development root `D:\Sketch A Ride\sketch-a-ride`. The local game at http://localhost:5173/ now starts at Level 1.

## Phase 3B Revision 2 — visually approved

**Saad Ahmed officially approved the visual designs of T01–T10 as a set.** Revision 2 supersedes the rejected first set. Gameplay verification remains open. The 100-level campaign has not been generated.

### Approved design and implementation status

- Preserve the 1280 × 720 world, 204 × 24 and 136 × 24 floating ledges and 940 px (73.4%) horizontal drawing span. Derive spawn, portals and pins from the ledges. Keep the space below drawable and rideable. Straight, rotated and curved bricks share their visible geometry with collision and endpoint pins.
- Preserve all five supplied sketchbook backgrounds, character, bicycle, UI, animations and existing 120 Hz Planck configuration. Keep Ride available for empty, disconnected, incorrect and incomplete roads, including routes that miss objectives.
- All ten layouts render in development. Their geometry and design constraints live in `src/levels/templates/T01.json` through `T10.json`, separate from the campaign catalog. Use Vite with `/?preview=T01` through `/?preview=T10`. Approved captures and the contact sheet are in `qa-local/templates-r2/`. Keep them intact. For requested revisions only, `node scripts/preview-templates.mjs T04 T08` illustrates selective capture.
- Previous focused checks covered spawning, drawing below a ledge, an empty-road fall, a curved join and helmet contact under a curve. T01 had one successful crossing in 2.82 simulated seconds. T02–T10 still need winning routes. Blue entry and golden exit exist. T09's violet checkpoint is visual only. Required brick contacts, jump checks and ink limits also remain future work. Keep flips optional.

The development-only overrides in `src/levels/templates/environments.json` pair T01/T09 with Alpine, T02/T04 with Rooftops, T03/T07 with Pine, T06/T08 with Canyons and T05/T10 with Moonlit. Campaign environments follow level number independently of template.

| Approved template | Layout and player decision | Difficulty | Planned count |
| --- | --- | --- | --- |
| T01 Broken Bridge | Bridge one open, level gap with one or several strokes | 1-2 | 6 |
| T02 Mountain Climb | Climb early or dip for speed before the upturned brick | 2-4 | 9 |
| T03 Free Fall | Ease down from a high start or use the wide landing scoop | 2-4 | 8 |
| T04 Floating Islands | Choose which of three staggered straight and tilted stones to skip | 1-4 | 13 |
| T05 Mind Your Head | Time the exit beneath a curved canopy or ride over it | 2-4 | 10 |
| T06 Over or Under | Climb above a tilted obstacle or dive under its lower corner | 2-5 | 10 |
| T07 Roller Coaster | Connect two opposing curves and shape the valley exit | 2-5 | 12 |
| T08 Stunt Rider | Jump from a curved lip to a separate landing or bridge the gap | 2-5 | 12 |
| T09 Portal Puzzle | Use two high stones or two low curves to approach and leave the central violet pad | 3-5 | 10 |
| T10 Master Challenge | Balance clearance under an offset obstacle with speed from a curved descent to a high finish | 4-5 | 10 |

## Development priorities for December 29, 2026

### 1. Complete and verify all three portals

- **Blue start.** Verify the existing entrance, ledge-relative position, starting velocity and stable wheel placement. Spawn exactly one bicycle. Retry retains the drawing and waits for Ride after the short entrance. Replay retains the full entrance and starts exactly one ride.
- **Violet connection.** Keep the approved appearance. Let players connect ink to the base and continue toward the finish. Only physical traversal by the living cyclist activates a checkpoint. Ink alone cannot trigger it. Preserve speed, momentum and rotation without teleporting. Give subtle feedback once per activation. Track multiple required checkpoints independently, enforce order where configured, ignore duplicate crossings and reset all checkpoint state on every fresh attempt.
- **Golden destination.** Check the living rider's hips against the portal and require all configured intermediate objectives before awarding victory. Play the existing exit animation once. A crashed rider or detached bike cannot win. If a checkpoint was missed, let the attempt finish, explain the missing objective in context and preserve the drawing for editing. Never restrict Ride based on the route.

### 2. Verify the approved templates in simulation

Use targeted checks in the existing physics simulation. Confirm at least one genuine winning route on each of T01–T10 with the completed portal logic. Cover traversal, skipped checkpoints, multiple and ordered checkpoints, Retry resets, curved transitions, safe landings and normal completion. Keep reproducible inputs private in `qa-local/`. Avoid broad browser runs, repeated benchmarks, extra screenshots and lengthy reports.

### 3. Phase 3C — generate the 100-level campaign

Begin only after all three portals work and all ten templates have verified wins. Saad approved template-based generation. Automatically generated levels require no individual design approval. Use the planned counts above, five consecutive environment groups of 20, gradual difficulty, creative variation and room for alternative solutions. Verify at least one winning route per saved level. Unsolvable or unverified levels do not count toward the 100.

- Freeze the approved design revision. Derive a deterministic seed per stable level ID, record `origin: { kind: "generated", seed, revision }` in JSON and save independent geometry. Keep runtime loading deterministic. Compare normalized block positions, slopes, gap sizes and the sequence of player decisions to reject duplicates and near repeats.
- Preserve all existing unmarked levels and any `origin: { kind: "custom" }` from Saad. Reserve their slots before generation. Use `canRegenerate` before replacing any existing file, and check both ID and display number. Only an explicit designer replacement may turn an existing slot into a protected custom level. Retain the ID and number for progression.
- Mix previous patterns throughout. Introduce drawing in 01-10, elevation in 11-20, clearance in 21-30, contacts in 31-40, gates in 41-50, jumps in 51-60, precision landings in 61-70, combinations in 71-80, ink limits in 81-90 and mastery in 91-100. Alternate hard sequences with easier playful rides. Do not require unavailable mechanics.

## Existing campaign

- Level 001, `first-bridge` (T01, 1/5), is ready. Saad Ahmed approved the layout. A 1280 × 720 Chrome preview ride reached the gold portal in 2.34 simulated seconds, completed the exit and displayed You Win! The input is saved privately in `qa-local/level-001-winning-route.json`. No geometry changed.
- Level 002 does not exist yet. Level 003, `alpine-crossing` (T04, 2/5), retains the Phase 2 coordinates and remains accessible through developer preview only.
- Use `npm run dev` and `/?preview=1` or `/?preview=3` for the real gameplay scene with an empty page and isolated progress. Production ignores the query and only bundles explicit catalog imports.

## Level data and progression

- `src/levels/level-NNN.json` uses stable string `id`, display `number`, `template`, `difficulty`, `environment`, `platforms` and optional `curves` and dialogue pools. Legacy layouts supply `spawn` (axle midpoint), `start` and `goal` (portal centers with rx, ry). Floating layouts use `ledge` values `left` and `right` for derived anchors. Keep IDs stable across renumbering. `level.ts` validates authored data and derives pins. Coordinates are logical pixels in a 1280 × 720 world, x right, y down. Blocks have a unique id, unrotated top-left x and y, width, height, clockwise angle in radians around the center, and an optional flag. End ledges stay horizontal. Rotating a floating brick rotates its art, collider and pins together.
- A curved brick uses an id, quadratic `start`, `control`, `end`, `thickness` and optional status. `src/levels/stone.ts` samples one shared outline for rendering and Planck contact on top, both ends and underside. Only the two top endpoints have pins. Masonry seams are decorative. Use neighboring edges to smooth aligned ink joins without filling gaps.
- `manager.ts` owns level changes, restarts and sequential unlocks. Normal play uses only the consecutive catalog starting at 1. A gap at 2 holds back 3. The grid button selects unlocked content. Selecting the current tile restarts with empty ink. The victory panel shows Next Level only when available.
- Save version 1 in `sketch-a-ride:progress` holds completed IDs and the latest unlocked ID. Resuming recomputes the unlock from the valid completed prefix. The original mute preference remains separate. Level switches discard the old world, drawing, undo and effects. Retry and Edit preserve the drawing.
- Environment IDs by range are 001-020 `alpine` (Alpine Mountains), 021-040 `rooftops` (European Rooftops), 041-060 `pine` (Pine Forest), 061-080 `desert` (Desert Canyons) and 081-100 `moonlit` (Moonlit Mountains). Load the matching supplied WebP from `src/art/environments/` on demand. Keep it proportional and bottom-aligned, independent of world geometry.
- Objectives, ink limits and rewards are reserved data only. The first ten levels have unlimited ink and optional intermediate bricks. Future violet checkpoints require physical traversal without teleportation. Evaluate objectives during or after riding, never to restrict Ride.

## Phase 2 changes

- Phase 2 notes and the Phase 1 QA record refer to the layout now called Level 3. The original brief folder is still absent.
- Retry after a crash takes 0.30 s (36 steps), then waits for Ride with the sketch editable and Stop hidden. Edit and Retry work during the tumble. Opening and Replay retain 1.18 s, and the gold exit takes 0.88 s. Stop or Escape cancels Replay.
- The drawn pose and massless helmet (13.2 px radius) and torso fixtures share local joint positions. The scarf follows neck motion and has no collision shape. Wheel contact speed before the solver drives the landing response. Ragdoll parts inherit linear and angular velocity before impact.
- BACKFLIP! requires a full backward turn in flight and 0.10 s balanced on both wheels. Manually review a complete flip, steep rollbacks and the final scarf motion. The limited check covered 12 targeted tests, one build and one 1280 × 720 Chrome session. The final scarf adjustment was checked separately on the deep landing in simulation.

## Design basis

The pasted Phase 1 specification and the designer's 1917 × 877 gameplay image were available. That image was opened visually, including the rider, outline and button proportions, flag, portals, hatching, backdrop and completed underpass. Its logical scene spans roughly x = 179 through 1738 on that screen. The entire illustration is redrawn in code, with individual interacting objects. Play starts with no ink.

The local `design-brief/` directory was absent. There was no `START-HERE.md`, `GAME-DESIGN.md`, `TESTS-AND-ROADMAP.md`, `level-01-reference.json`, separate rider or UI artwork, disabled-button example, photographs 06–08 or original font package to inspect. Do not assume their exact contents. Coordinates and tests were reconstructed from the supplied image and written brief. The fonts are local Fontsource Latin 700 variants under OFL. The logo is custom vector lettering. The solid slate Ride fill makes availability obvious. Side masonry continues to the edge on wide displays, and an undo arrow appears after editing.

**Important visual and physical distinction.** The drawn example dips to approximately y = 491 in logical space. The first block ends at y = 408, leaving about 83 pixels. The uncompressed cyclist needs about 98 pixels upright, plus room for pitch, wheel travel and the exit slope. The close trace can be ridden and hits the helmet. A deeper trace at y = 533 completed the level. Avoid shrinking the helmet or silently moving a player's road to make a screenshot trace win.

## Gameplay contract

- Start every attempt through `Game.start()`. Empty, partial, disconnected and unsafe roads are valid experiments. Duplicate starts are ignored during a ride or a pending portal return. Releasing a drawing never launches it.
- Current levels have no enforced intermediate checkpoints. Both blocks in Level 003 have solid tops, sides and undersides. A living rider currently wins when the transformed hip position enters the destination ellipse. A missed gate at the same horizontal position cannot count. Add the configured objective checks described above before campaign generation.
- The designer removed route guidance after playtesting. Keep the drawing area free of suggested roads. `Notebook` smooths distance samples, pins genuine marker connections, simplifies within a 0.32 pixel tolerance and exposes one polyline per editable section. The renderer and the Planck chain share the committed points. Pending strokes preview directly under the pointer. History keeps up to 64 edits.
- `Game` owns speech, animation time, sound cues, an optional `Ride` and a notebook. Each attempt gets a fresh world. Edit releases the old world. Progress and mute survive reload when storage is available. Drawings do not persist.
- The decoded landscape and stonework are cached for rendering. The bike, wheel angles, inverse-kinematic limbs, expression, scarf, portals, ink and effects are drawn on each frame. The 1.18 s portal entrance and 0.88 s exit are visual sequences. The entrance reveals the moving wheels, rider and scarf through an elliptical clip. A physical victory starts the exit with a wave, spinning wheels and a final burst. `src/art/portals.ts` draws blue outward waves, gold inward waves and two layers of seeded particles. `src/art/pencil.svg` supplies a native 32 × 32 cursor with its hotspot at (2, 29). All riding uses the simulated chassis. Web Audio synthesizes noise and tone effects with no music.

## Result panels and repeat attempts

The first visit allows drawing or riding immediately. On repeat attempts, `Game.start()` drops the spent world, keeps the notebook and enters `entering`. Retry returns to `ready`. Only Replay starts a ride automatically. Duplicate starts during the transition are ignored.

`Game.result` becomes `win` when the gold exit finishes or `loss` after the crash simulation. The shared controls in `index.html` display a taped paper note with a custom helmet illustration, rider comment, Edit and Replay or Retry. The controls sit in the open area above the desktop road. On small screens the note grows and moves towards the center. Space and right-click can still skip the end feedback.

## Simulation

`src/core/config.ts` contains the main tuning. In `src/levels/level-003.json` the wheels start at (161, 392) and (229, 392). Markers are (268, 414), (456, 378), (568, 378), (746, 433), (856, 433) and (1030, 383). The goal is centered on (1152, 315) with radii 30 and 70.

| Parameter | Value |
| --- | --- |
| Fixed step and scale | 1/120 second, 40 logical px per meter |
| Wheel radius and wheelbase | 22 px, 68 px |
| Gravity | 770 px/s² |
| Initial and target speed | 178 and 394 px/s |
| Grounded acceleration | Gain 5, range -42 to 475 px/s², 0.12 s startup ramp, 88% power on one wheel |
| Suspension | Two Planck wheel joints, 20 Hz, damping ratio 0.98 |
| Impact and stall | Hard contact above 595 px/s, lack of progress for 1.45 s, 15 s attempt limit |
| Crash | 70 ms target pause, twelve ragdoll bodies, one second of simulation, instant skip |
| Ink | 4 px sampling, 3.4 px stroke, 15 px mouse or 23 px touch endpoint snap |

Ground contact normals determine drive direction and limited pitch assist. Airborne motion has gravity and free rotation. Wheels rotate from physical friction. Exact joins use neighboring vertices to reduce duplicate contact normals. World updates use a bounded accumulator with interpolation.

## Later release checks

1. Open the game with `npm run dev` or use the existing local server. Use `/?preview=3` for the original underpass, ramp and shortcut checks.
2. Read [Phase 1 QA](PHASE_1_QA.md). Reserve physical iOS and Android checks for release testing. Portrait is outside the landscape target. Desktop Chrome and Edge do not cover Safari or Firefox.
3. If the private brief becomes available, compare its coordinates and artwork with the measured layout. Keep private inputs outside `public/`, runtime imports and Git.

## Continue in a new Codex chat

Check Git status first and preserve all local work, including untracked source. Wait for Saad's next instruction before starting the December 29 plan. Follow the priorities in order. Keep reports in chat and verification focused on requested checks.
