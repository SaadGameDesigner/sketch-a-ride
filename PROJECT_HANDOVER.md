# Sketch a Ride | Phase 2 handover

Designed by Saad Ahmed. Level 1 is playable locally and ready for designer review. The development root is `D:\Sketch A Ride\sketch-a-ride`. The initial branch was `main` at `e3ea014`, with origin `https://github.com/SaadGameDesigner/sketch-a-ride.git`. The original working tree was clean and contained one tracked file, `.gitignore`. Phase 1 has no commit, push or deployment.

## Phase 2 changes

- Level 1 is ready for manual playtesting. The original brief folder is still absent. The Phase 1 QA record describes that earlier build.
- Retry after a crash takes 0.30 s (36 steps), then waits for Ride with the sketch editable and Stop hidden. Edit and Retry work during the tumble. Opening and Replay retain 1.18 s, and the gold exit takes 0.88 s. Stop or Escape cancels Replay.
- The drawn pose and massless helmet (13.2 px radius) and torso fixtures share local joint positions. The scarf follows neck motion and has no collision shape. Wheel contact speed before the solver drives the landing response. Ragdoll parts inherit linear and angular velocity before impact.
- BACKFLIP! requires a full backward turn in flight and 0.10 s balanced on both wheels. Manually review a complete flip, steep rollbacks and the final scarf motion. The limited check covered 12 targeted tests, one build and one 1280 × 720 Chrome session. The final scarf adjustment was checked separately on the deep landing in simulation.

## Design basis

The pasted Phase 1 specification and the designer's 1917 × 877 gameplay image were available. That image was opened visually, including the rider, outline and button proportions, flag, portals, hatching, backdrop and completed underpass. Its logical scene spans roughly x = 179 through 1738 on that screen. The entire illustration is redrawn in code, with individual interacting objects. Play starts with no ink.

The local `design-brief/` directory was absent. There was no `START-HERE.md`, `GAME-DESIGN.md`, `TESTS-AND-ROADMAP.md`, `level-01-reference.json`, separate rider or UI artwork, disabled-button example, photographs 06–08 or original font package to inspect. Do not assume their exact contents. Coordinates and tests were reconstructed from the supplied image and written brief. The fonts are local Fontsource Latin 700 variants under OFL. The logo is custom vector lettering. The solid slate Ride fill makes availability obvious. Side masonry continues to the edge on wide displays, and an undo arrow appears after editing.

**Important visual and physical distinction.** The drawn example dips to approximately y = 491 in logical space. The first block ends at y = 408, leaving about 83 pixels. The uncompressed cyclist needs about 98 pixels upright, plus room for pitch, wheel travel and the exit slope. The close trace can be ridden and hits the helmet. A deeper trace at y = 533 completed the level. Avoid shrinking the helmet or silently moving a player's road to make a screenshot trace win.

## Gameplay contract

- Start every attempt through `Game.start()`. Empty, partial, disconnected and unsafe roads are valid experiments. Duplicate starts are ignored during a ride or a pending portal return. Releasing a drawing never launches it.
- No checkpoint is required. Both blocks have solid tops, sides and undersides. A living rider wins when the transformed hip position enters the destination ellipse. A missed gate at the same horizontal position cannot count.
- The designer removed route guidance after playtesting. Keep the drawing area free of suggested roads. `Notebook` smooths distance samples, pins genuine marker connections, simplifies within a 0.32 pixel tolerance and exposes one polyline per editable section. The renderer and the Planck chain share the committed points. Pending strokes preview directly under the pointer. History keeps up to 64 edits.
- `Game` owns speech, timer, sound cues, an optional `Ride` and a persistent notebook. Each attempt gets a fresh world. Returning to Edit releases the old world without copying ragdolls into the next attempt. There is no saved level or drawing after reload. Only mute preference persists.
- The paper, stonework and mountains are cached on resize. The bike, wheel angles, inverse-kinematic limbs, expression, scarf, portals, ink and effects are drawn on each frame. The 1.18 s portal entrance and 0.88 s exit are visual sequences. The entrance reveals the moving wheels, rider and scarf through an elliptical clip. A physical victory starts the exit with a wave, spinning wheels and a final burst. `src/art/portals.ts` draws blue outward waves, gold inward waves and two layers of seeded particles. `src/art/pencil.svg` supplies a native 32 × 32 cursor with its hotspot at (2, 29). All riding uses the simulated chassis. Web Audio synthesizes noise and tone effects with no music.

## Result panels and repeat attempts

The first visit allows drawing or riding immediately. On repeat attempts, `Game.start()` drops the spent world, keeps the notebook and enters `entering`. Retry returns to `ready`. Only Replay starts a ride automatically. Duplicate starts during the transition are ignored.

`Game.result` becomes `win` when the gold exit finishes or `loss` after the crash simulation. The shared controls in `index.html` display a taped paper note with a custom helmet illustration, rider comment, Edit and Replay or Retry. The controls sit in the open area above the desktop road. On small screens the note grows and moves towards the center. Space and right-click can still skip the end feedback.

## Simulation

`src/core/config.ts` contains the main tuning. `src/levels/one.ts` contains the 1280 × 720 top-left origin level. Y increases downward. Wheel centers start at (161, 392) and (229, 392). Markers are (268, 414), (456, 378), (568, 378), (746, 433), (856, 433) and (1030, 383). The goal is centered on (1152, 315) with radii 30 and 70.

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

## Review and next work

1. Open the game with `npm run dev` or use the existing local server. Start with three straight gaps, then a high shortcut, low underpass, no ink and a steep ramp. Check the fast retry flow, landing feel and audio mix.
2. Read [Phase 1 QA](PHASE_1_QA.md). Test actual iOS and Android devices before expanding content. Portrait is outside the landscape target. Desktop Chrome and Edge do not cover Safari or Firefox.
3. If the private brief becomes available, compare its coordinates and artwork with the measured layout. Keep private inputs outside `public/`, runtime imports and Git.
4. After design approval, validate several level layouts and add handling for rotated stone artwork, checkpoint volumes and new obstacles. The Level type reserves optional data for these, jump areas, ink and rewards. Only horizontal stone layouts and the two endpoint portals are implemented. Violet checkpoints should eventually require physical traversal.
5. Progression, the other 99 levels, ink economy, shops, ads and CrazyGames SDK remain out of scope. Treat publication and Git operations as separate decisions after personal review.

## Continue in a new Codex chat

Check Git status first and preserve all local work, including untracked source. Prioritize the designer's latest feedback. Keep reports in chat and verification focused on requested checks.
