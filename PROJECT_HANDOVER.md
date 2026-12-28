# Sketch a Ride | CrazyGames Basic Launch RC2

Designed by Saad Ahmed. Development root `D:\Sketch A Ride\sketch-a-ride`. Run `npm run dev` and open http://127.0.0.1:5173/. The campaign starts at 001 and resumes the latest consecutive unlock. Use `/?preview=45`, `/?preview=100` or `/?preview=T09` in development for an isolated session with free selection. Production ignores preview parameters.

## Local release | RC2

The new Basic Launch request supersedes the RC1 SDK freeze. Use `release/Sketch-a-Ride-RC2.zip`. The original RC1 archive, source backup and prior QA are preserved. Nothing was uploaded. [Play the extracted game](http://localhost:63178/sketch-a-ride/) while the local server runs. See `D:\Sketch A Ride\output\RC2-20261229-014553\RC2-Checks.md` for SDK results, phone instructions and remaining checks.

- Vite injects the hosted v3 script once for production builds. Use `vite build --mode portfolio` for a separate SDK-free site. Development previews are isolated. The supplied adapter coalesces rapid transitions to respect v3's separate one-second start and stop limits. Play begins when drawing becomes available. Blocking panels, failure, victory and returning home pause reporting. The mixer respects platform mute without writing player preferences. No ads or cloud-save changes.
- The canvas, HUD and captured input share CSS-pixel safe bounds. The 1280 × 720 simulation, campaign, art and economy are unchanged. Local Chrome verified touch drawing and a win, incomplete road, Retry, Undo, level scrolling, responsive controls, platform mute and blocked-SDK desktop play. A targeted timing correction and SDK-only recheck followed the main check. Real Android, iPhone, interruptions and platform preview are pending. Keep all QA outside the game ZIP.

## Final local release | RC1

Saad Ahmed approved all Phase 5C designs. Gameplay, levels, art, economy and audio are frozen. No blocking defect was reproduced. No game code changed during this pass. Nothing was submitted or published.

- Private pre-release backup outside Git at `D:\Sketch A Ride\private-backups\Sketch-a-Ride-source-20261229-012723.zip`. All 436 entries were checked against the working tree. Keep private routes, sources, design references and store notes separate from the upload.
- Game only at `release/Sketch-a-Ride-RC1.zip`. SHA-256 `16B7277359F00B208F0B52C51B7C7FAC9F07ABC90C3B872E94A0062C9CE1DC27`. One production build passed. The root index, five environments, three fonts and four license notices are included. All 16 extracted files matched dist. Size is 1,351,074 bytes compressed and 1,691,452 bytes unpacked.
- [Play the extracted RC1](http://127.0.0.1:63926/sketch-a-ride/) from `D:\Sketch A Ride\output\RC1-20261229-012831\sketch-a-ride`. The loopback server is local to this session. Future builds should use a new RC number.
- Campaign data check passed for 100 ordered, unique levels and references. One isolated Chromium tab checked the fresh lesson, controls and drawing at 800 × 450, real first clear without the coin, +20 only, hidden collectible and reminder, Next during count-up, contextual tip and reload. A disposable 99-clear profile won 100 by drawing the existing route on the first attempt. See Results showed 100/100 clears, 74/100 collectibles and 20 flip levels. One payout, no 101, and Main Menu worked. The 20 → 21 ride and environment change passed. No console or asset failures.
- No full campaign replay, physical mobile testing or CrazyGames review. Store covers and videos are separate submission materials.

## Phase 5C | Approved

Saad Ahmed approved Phase 5B and the three implemented Phase 5C screens. The PNG references stay outside the game and production build.

- [Game](http://127.0.0.1:5173/), [isolated tutorial](http://127.0.0.1:5173/?preview=tutorial), [isolated ending](http://127.0.0.1:5173/?preview=ending). The two review links use development-only memory stores in `src/levels/preview.ts`. The ending fixture has 100 clears, 75 collectibles and 20 distinct flip levels. Numeric previews do not complete the campaign.
- `src/guide.ts` and `guide.css` take new profiles straight to the real first bridge. The illustration disappears on first input or Skip and never enters the notebook. Returning players get the menu. Versioned first-visit and hint preferences use `sketch-a-ride:guide` separately from the existing wallet. Settings → Riding tips revisits the lessons without touching progress.
- `src/physics/ride.ts` observes existing wheel contacts. `src/drawing/trace.ts` and `src/art/gold.ts` highlight only supported ink in the victory scene. The Phase 4 transaction remains in `src/levels/manager.ts` and `src/core/economy.ts`. A pickup is pending until a valid finish. The saved balance, unlock and ink expiry precede the animated receipt. Replay can claim only remaining rewards.
- `src/main.ts`, `src/finish.ts`, `finish.css` and `src/art/celebration.ts` control the live cards, equipped rider, 480 ms page sweep, environment blend, See Results and missing-coin selection. Completion uses the full saved campaign prefix. The finale pays nothing extra. Reduced motion skips the sweep and count-up.
- One isolated Chromium tab covered fresh entry, a real first stroke and Level 1 finish, +20 saved before counting, the unclaimed coin reminder, Next to clean Level 2 and menu on reload. An in-memory Progression check returned +20, +10 and +0 for a miss, later pickup and duplicate claim. The ending fixture showed 25 missing levels, preserved the earlier profile and fit 800 × 450. No browser errors. A Planck point type was corrected after TypeScript stopped the first build. Production bundling and private-file checks then passed.
- Three actual captures in `qa-local/phase-5c/` show the real tutorial, the one-row first win and the isolated ending. After capture the unclaimed coin was faded behind the peeking rider, reverse-drawn ink sweep direction was refined and a first tap without a stroke retains the Ride prompt for the next stroke. Those refinements were build-checked only. The RC1 notes above supersede this earlier test scope. Physical touch, reduced motion, a live flip reward, the other environment boundaries and the all-coins branch were outside the final pass.

## Phase 5B | Character reactions approved

- Run [Level 1 in isolation](http://127.0.0.1:5173/?preview=1). Drag uphill and hold to see the eyes track the pencil. Draw and Clear twice to prompt a helmet scratch. Ride empty to fall. Draw a level bridge and add a short stroke about 93 logical pixels above it for a helmet bonk. For a front-wheel stop, add a vertical stroke intersecting the road instead. Three failures prompt a thumbs-up on return to drawing.
- `src/character/reactions.ts` tracks one attempt’s gaze, expression, gestures, impact choice and loose wheel. Dialogue history belongs to the current level. The result note carries the crash line, so reading it never delays Retry. `src/art/comic.ts` checks bubble space and draws the ink effects. Reduced motion suppresses shake, loose-part animation and extra movement.
- The game dispatches one matching cue per crash using the approved audio. The sheepish face follows the delayed bell, and the cosmetic wheel bounces follow the five disaster taps. Only severe confirmed wheel or landing impacts can randomly shed a wheel. The rotating bike and ragdoll remain physical. Live posture, colliders, contact logic, flip validation, campaign, rewards and saves are unchanged. The crash window remains 1 second and Fast Retry remains 0.30 seconds to editing.
- One isolated Chromium tab on Level 1 checked stroke tracking and return to neutral, normal win, empty-road loss, Fast Retry, [helmet impact with two stars](qa-local/phase-5b/bonk.png), preserved strokes, Undo, rider counts, reset and single audio dispatches. No browser errors. See [observations](qa-local/phase-5b/result.json). The [fall frame](qa-local/phase-5b/fall.png) predates a correction to the inverted downward glance and pedal motion. That correction passed compilation but was not viewed again. TypeScript caught a stale expression type before bundling. After correction the production build and private-content check passed.
- Still review the revised drop, faceplant, steep rollback, failed flip, severe wheel bounce, clean landing and stunt accents, repeated gestures, reduced motion, touch and subjective sound timing. No rare-event search or campaign rerun. Saad approved this phase.

## Phase 5A | Procedural audio approved

Saad Ahmed approved all six Audio Preview groups (Voice, Crashes, Bicycle, Drawing, Portals, UI and Economy) and the adaptive music. Preserve the patches, vocal variations, mix controls and developer preview.

- [Game](http://127.0.0.1:5173/) and [Audio Preview](http://127.0.0.1:5173/?audioPreview=1). The development branch in `src/boot.ts` opens the panel before campaign initialization. Preview adjustments are temporary. Variation selection, sustained loop controls, direct music switching and the timed Ride → Faceplant → Retry demo are preview-only. They use the game synthesizers. Stop All or Escape cancels the demo and its tails.
- One gesture-unlocked AudioContext. Defaults in `src/audio/engine.ts` are Music 30%, Effects 75%, Voice 60%. `src/audio/sound.ts` controls movement, cooldowns, visibility and transient reset. The speaker mutes all audio. Save keys are `sketch-a-ride:mute`, `sketch-a-ride:music` and `sketch-a-ride:mix`. The platform override never changes player preferences.
- Tune named drawing, riding, landing, crash, portal, economy and UI cues in `src/audio/effects.ts`, textures in `engine.ts`, and ten three-variation gestures in `voice.ts`. `theme.ts` holds the original 32-bar, 105 BPM score and synchronized layer gains. Gold is the single celebration. The later payout requires a new saved reward. No audio files are required at runtime.
- One production build passed with preview exclusion. One isolated Chromium tab checked first interaction, Level 1 drawing and win, empty-road fall, Retry, reload mute, Woohoo variation 3, loop speed, music changes, timed demo, Stop All and unchanged preview storage. See `qa-local/phase-5a/result.json`. Saad completed the listening review and approved Phase 5A.

## Phase 4.1 | UI and shop

- The HUD and home controls use viewport margins outside the centered 1280 × 720 canvas. Scene scale, pointer conversion, game geometry, physics, rewards, prices and save format remain unchanged. The home rider uses the saved outfit. Menu motion and shop transitions respect reduced motion.
- Rider Colors keeps the preview on the left and controls on the right. Opening from home fades out the cover art and controls. Opening from gameplay pauses and keeps the drawing visible. Back and Escape discard previews. Spending equips and saves immediately, then keeps the panel open with the updated balance and ownership. Previously owned items are free to equip.
- The Extra Ink panel explains duration and shows projected balances or the shortfall. The wallet and ink controls handle quick touch taps after drawing using the Ride tap handler. No automatic purchases or prompts.
- Compared the three images under `Sketch-a-Ride-Phase-4 (1)/references/` with the existing menu and Phase 4 captures. The original `design-brief/` was unavailable. Review the [five new captures](qa-local/phase-4-1/contact-sheet.png) and originals in `qa-local/phase-4-1/`.
- One isolated Chromium session covered 1280 × 720, 1165 × 912 and emulated 740 × 360 touch. Checked preview cancellation, Teal purchase (340 to 190), free re-equipping, reload, insufficient funds, +25% ink and upgrade to +50%, drawing preservation and input mapping. The first rapid ink tap was dropped and passed the focused recheck after correction. The expanded touch margin was not separately tested. The TypeScript, production and private-content checks passed. A single Level 006 flip attempt crashed. The +5 successful flip payout and physical devices remain unverified.

## Main menu and settings

- Returning players open the Alpine menu. Phase 5C sends genuinely new players to Level 1. Play enters the latest unlocked level. The game logo and the home button in the level picker return to the menu and pause the existing session, including the drawing. Developer previews skip the menu.
- Shop below Play and the home coin counter both open Rider colors, including while a ride is paused. The cover animates the actual equipped rider. Settings controls master mute with the existing `sketch-a-ride:mute` key and music independently with `sketch-a-ride:music`. Phase 5A replaced the file loop with an adaptive theme and added independent Music, Effects and Voice sliders.
- The level picker marks unlocked limited-ink levels with a blue drop. The meter and Extra Ink button appear only in those levels. Levels 11 and 17 have limits, while Level 16 has unlimited ink.
- Focused Chromium checks covered playback, settings persistence, returning to a drawing, compact touch and preview access. The production build passed. Menu captures are in `qa-local/menu/`.

## Phase 4 | Approved visual direction and economy

- Open the wallet while drawing to preview Rider colors. The plus button appears only on limited levels. The UI in `src/shop.ts` and `src/shop.css` uses the live cyclist renderer, the pencil medal and taped paper dialogs. The three gameplay captures and the Chromium results are in `qa-local/phase-4/`. The images use a temporary migrated profile with 12 previous clears and the actual 011 layout. The reference package stays outside the build.
- `src/core/economy.json` is the runtime price list. `src/core/economy.ts` owns progression, wallet and purchases. New accounts start at zero. A first clear earns 20, the first banked pencil coin earns 10 and a first safe full airborne flip earns 5, each once per stable ID. The maximum is 35. Claims pay only at a living, valid gold finish. Failed or cancelled attempts discard pending credit. Replays can earn missing bonuses. The selector shows filled or hollow coins and the collection count. Rewards are finite. Spending on boosts can leave too few coins to own every color.
- The wallet confirms permanent scarf, helmet and frame colors at 150, 200 and 250 each. Each category has two alternatives and a free original. Purchases equip immediately. Re-equipping owned colors is free. The renderer applies the look to gameplay, portal animations and crashes.
- `src/levels/challenges.json` attaches one optional coin to every stable campaign ID and adds 26 base ink allowances without rewriting any layout. Counts across 001–010, 011–020, 021–040, 041–060, 061–080 and 081–100 are 0, 2, 6, 8, 10 and 19. The 19 audited late budgets are unchanged. Level 092 stays unlimited. Both routes on every level fit the original or newly assigned base allowance.
- A 20% warning and empty-meter pulse leave Ride available. A level-specific boost costs 60 for +25%, 100 for +50%, or 40 to upgrade. Apply the tier to base capacity and subtract the existing drawing. Boosts survive crashes, Retry, editing, Clear, Undo, level changes and reload. A valid win on that level expires the boost. Its immediate boosted Replay is view-only. Editing restores base capacity and trims any excess, including undo history. Confirmed purchases require successful storage writes.
- `scripts/coin-routes.mjs` uses the real drawing path, mounted sensors, collision simulation and objectives. Private proofs in `qa-local/phase-4/proofs/` cache input, earned or missed status, ink, ticks and a digest. For an altered level, use e.g. `node scripts/coin-routes.mjs 97` to recompute only its challenge, then review the position. Avoid reauthoring protected custom levels. Never ship proof inputs. The earlier 3C.2 audit remains historical.
- Verified 100 normal wins and 100 coin wins by simulation. Only 097 needed a second placement pass. Seven economy tests passed. The production build passed TypeScript, bundling and private-content checks. One isolated Chromium session covered pickup followed by a loss, Retry victory, migration, spending, insufficient funds, equipment, persistence and compact 740 × 360 touch play. No full browser campaign repeat. Physical devices, human pickup difficulty and a real flip payout remain unverified. No ads, paid currency or platform SDK.

## Phase 3C.2 | Targeted corrections

- Jump recovery requires six consecutive supported, balanced ticks (50 ms at 120 Hz). Only support observed after impact counts. Interrupted runs reset. Gold sees the qualifying tick before it evaluates objectives. The original 097 −4 px drawing now wins. The −8 px drawing still earns only five ticks.
- Violet credit requires a living hip crossing, an upper tire contact on the pad and support on an actual ink segment connected to the relevant pin within one wheelbase. Each checkpoint can specify `connection` as `entry`, `exit`, `both` or `either` (default for jump approaches and exits). Departure credit waits for contact. The new private 092 input rides the second pad exit. Do not restore the earlier shortcut or validate drawings before Ride.
- Level 065 diagnostic replays had identical processed roads, takeoff at tick 224 and landing contact at 283. Chromium peaked at six balanced ticks and the simulator at seven. Both cleared after the shared fix. The original failed run lacked a trace, so input rounding remains unproven. The landing now spans 143 px at 0.035 radians. All four offset drawings pass and a no-jump bridge still misses. In the browser runner, Clear may keep Undo available.
- Raised 030's canopy for two paths, softened 035's first curve, opened 056 for a drawn launch, stepped 058 down into a bowl and combined a required shelf with a jump on 059. Only these five layouts and 065 changed. No campaign regeneration, tuning changes or save migration. The offline design rows match. All six freehand samples on 095 retained at least 56 ink. One resulted in a helmet impact. Keep 095 and 100 budgets unchanged.
- Touch Ride handles a completed single-finger tap when Chromium suppresses the follow-up click. Emulated previews won 031, 041, 051 and 081. Physical devices remain untested. The isolated runner leaves real player saves alone.
- **READY for Phase 4 review.** All 12 focused objective tests, ten template studies, 100 fresh simulator rides and one production build with the private-content check passed. The single clean production Chromium run improved from 64 to 100 wins using pointer input, Ride and all 99 Next transitions. No retries, console errors or blocked levels. Verified level locks, reload at 051, 064 → 065 → 066, all environment boundaries, 100 saved completions and no Next at 100. Phase 4 was authorized after this verification.
- See [per-level results](qa-local/phase-3c2-results.csv), [production run](qa-local/phase-3c2/browser.json) and [focused checks](qa-local/phase-3c2/focused.json). The original 3C.1 baseline remains in `qa-local/phase-3c-audit.*` and `qa-local/audit-3c1/`. Keep local test inputs, diagnostic traces and browser evidence under `qa-local/`.

## Phase 3C campaign

- 100 independent saved JSON levels, each with a verified physical winning route. All ten approved template studies also passed. Nineteen initial candidates needed changes to geometry or routes. No unresolved slots. No global physics changes.
- Counts by difficulty 1 through 5 are 5, 21, 40, 27 and 7. Template counts match the table below. Each environment has 20 levels. Ledges span 910–940 logical px between inner pins (71.1–73.4%). The first ten are unrestricted.
- Levels 001 and 003 retain the IDs `first-bridge` and `alpine-crossing`. Both now have floating ledges. Level 003 keeps the two original intermediate stones. Historical layouts are preserved in `tests/fixtures/`.
- Blue entry, Fast Retry and Replay keep the Phase 2 behavior. Violet pads require the ridden pin connection, pad contact and living hip crossing described above. Each activation gives a pulse, check and sound. Each new Ride owns fresh objective state. Numbered gates enforce sequence. Sensors never teleport or change velocities.
- Gold checks a swept hip segment after crash detection. A missed objective ends with an Almost note and Edit or Retry, preserving ink. Only victory advances the save. Ride always remains available from drawing mode.
- `src/physics/objectives.ts` evaluates `objectives.requiredBricks` (gold dots, upper tire contact only), `checkpoints` (unique ID, ellipse and horizontal platform ID in `base`), optional `ordered`, and `jumpTargets` (marked landing IDs). Jumps require at least 0.10 seconds airborne, 38 px of forward travel from before the target, top contact and 0.05 seconds of balanced recovery. No flips are mandatory.
- 30 free routes, 35 levels with required tire contacts, 33 with checkpoints (11 multiple, 10 ordered), 31 with jumps and 19 with limited ink. Categories overlap. `inkLimit` counts processed stroke length in world pixels. New ink clips at the remaining allowance. Erase, Clear and Undo restore the correct balance.
- Focused objective tests passed. Chrome completed 001 and 100, confirmed preview isolation, 99 initial locks, Next, drawing reset and resume. The production build and private-content check passed. Review captures are in `qa-local/phase-3c/Campaign.jpg` and `Campaign-small.jpg`. Solvability is established for one route each. Human difficulty, mobile ergonomics and alternate solutions still merit playtesting.

## Phase 3B Revision 2 — visually approved

**Saad Ahmed officially approved the visual designs of T01–T10 as a set.** Revision 2 supersedes the rejected first set. The approval applies to template-based generation. Automatically generated levels need no individual design approval. Keep designer-authored custom slots protected.

### Approved design and implementation status

- Preserve the 1280 × 720 world, 204 × 24 and 136 × 24 floating ledges and 940 px (73.4%) horizontal drawing span. Derive spawn, portals and pins from the ledges. Keep the space below drawable and rideable. Straight, rotated and curved bricks share their visible geometry with collision and endpoint pins.
- Preserve all five supplied sketchbook backgrounds, character, bicycle, UI, animations and existing 120 Hz Planck configuration. Keep Ride available for empty, disconnected, incorrect and incomplete roads, including routes that miss objectives.
- All ten layouts render in development. Their geometry and design constraints live in `src/levels/templates/T01.json` through `T10.json`, separate from the campaign catalog. Use Vite with `/?preview=T01` through `/?preview=T10`. Approved captures and the contact sheet are in `qa-local/templates-r2/`. Keep them intact. For requested revisions only, `node scripts/preview-templates.mjs T04 T08` illustrates selective capture.
- T09 now uses a functional checkpoint on the approved center pad. The original contact sheet records the earlier visual concept. Keep all ten approved configurations separate from numbered campaign files.

The development-only overrides in `src/levels/templates/environments.json` pair T01/T09 with Alpine, T02/T04 with Rooftops, T03/T07 with Pine, T06/T08 with Canyons and T05/T10 with Moonlit. Campaign environments follow level number independently of template.

| Approved template | Layout and player decision | Difficulty | Campaign count |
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

## Campaign authoring and verification

1. `scripts/designs.mjs` holds fixed compositions, deterministic seeds, difficulty, objectives and proposed pencil strokes. Edit the relevant row only. The generator takes ledges from the approved template, varies the run-up deterministically and derives portal anchors and spawn. Keep the saved JSON independent. No runtime randomization or automatic rewriting on launch.
2. Run `npm run campaign:generate -- 45` to rebuild a specific generated slot. Without numbers, generation only fills missing slots. Existing unmarked or custom files are protected by `canRegenerate`. For an explicit designer replacement keep the same ID and number, set `origin` to `{ "kind": "custom" }` and supply its new private input. Do not edit protected files through generation.
3. `npm run campaign:verify` checks the saved campaign. `scripts/verify-rides.mjs` replays raw point strokes through Game, Notebook and the actual Planck world. A changed level, route, simulator, objective implementation, drawing pipeline or dependency lock invalidates the matching cached result. Cache files in `qa-local/campaign/<id>.json` hold the private `input` array of strokes, each an array of x/y points. Supply that input for custom designs. Keep authoring scripts, private strokes and caches out of the production build.
4. `scripts/generate.mjs` requires all template wins, unique identities, fresh physical verification or matching cache entries and checks for duplicate geometry and repeated ride profiles. It writes configurations only after the whole set passes. `scripts/campaign-verification.json` records the last successful verification per level. Never count an edited layout until its new route passes.
5. With Vite running, `npm run campaign:review` assembles the 20 representative frames. Existing PNGs are reused. Pass zero-padded numbers to refresh only changed captures. The review tool uses one local Chrome session. Keep feedback in chat.

Preserve pacing across successive groups of ten. Introduce drawing, elevation, clearance, contact, gates, jumps, landing precision, combinations, ink and mastery in that order. Leave creative shortcuts possible. Coins, ads, SDK, purchases and cosmetics are outside Phase 3C.

## Level data and progression

- `src/levels/level-NNN.json` uses stable string `id`, display `number`, `template`, `difficulty`, `environment`, `platforms` and optional `curves` and dialogue pools. Legacy layouts supply `spawn` (axle midpoint), `start` and `goal` (portal centers with rx, ry). Floating layouts use `ledge` values `left` and `right` for derived anchors. Keep IDs stable across renumbering. `level.ts` validates authored data and derives pins. Coordinates are logical pixels in a 1280 × 720 world, x right, y down. Blocks have a unique id, unrotated top-left x and y, width, height, clockwise angle in radians around the center, and an optional flag. End ledges stay horizontal. Rotating a floating brick rotates its art, collider and pins together.
- A curved brick uses an id, quadratic `start`, `control`, `end`, `thickness` and optional status. `src/levels/stone.ts` samples one shared outline for rendering and Planck contact on top, both ends and underside. Only the two top endpoints have pins. Masonry seams are decorative. Use neighboring edges to smooth aligned ink joins without filling gaps.
- `manager.ts` owns level changes, restarts and sequential unlocks. Normal play uses only the consecutive catalog starting at 1. All 100 numbered slots are present. The grid button selects unlocked content. Selecting the current tile restarts with empty ink. The victory panel shows Next Level only when available.
- Save version 2 in `sketch-a-ride:progress` stores completed IDs, the current unlock, wallet, collected IDs, flip claims, boosts, owned and equipped colors. Version 1 migrates by crediting 20 per valid consecutive completed ID once, leaving coin and flip claims open. Resuming recomputes the unlock from the valid completed prefix. The original mute preference remains separate. Level switches discard the old world, drawing, undo and effects. Retry and Edit preserve the drawing.
- Environment IDs by range are 001-020 `alpine` (Alpine Mountains), 021-040 `rooftops` (European Rooftops), 041-060 `pine` (Pine Forest), 061-080 `desert` (Desert Canyons) and 081-100 `moonlit` (Moonlit Mountains). Load the matching supplied WebP from `src/art/environments/` on demand. Keep it proportional and bottom-aligned, independent of world geometry.
- Phase 4 rewards use the shared price list and stable IDs. Evaluate objectives during or after riding, never to restrict Ride.

## Phase 2 changes

- Phase 2 notes and the Phase 1 QA record refer to the layout now called Level 3. The original brief folder is still absent.
- Retry after a crash takes 0.30 s (36 steps), then waits for Ride with the sketch editable and Stop hidden. Edit and Retry work during the tumble. Opening and Replay retain 1.18 s, and the gold exit takes 0.88 s. Stop or Escape cancels Replay.
- The drawn pose and massless helmet (13.2 px radius) and torso fixtures share local joint positions. The scarf follows neck motion and has no collision shape. Wheel contact speed before the solver drives the landing response. Ragdoll parts inherit linear and angular velocity before impact.
- BACKFLIP! requires a full backward turn in flight and 0.10 s balanced on both wheels. Manually review a complete flip, steep rollbacks and the final scarf motion. The limited check covered 12 targeted tests, one build and one 1280 × 720 Chrome session. The final scarf adjustment was checked separately on the deep landing in simulation.

## Design basis

The pasted Phase 1 specification and the designer's 1917 × 877 gameplay image were available. That image was opened visually, including the rider, outline and button proportions, flag, portals, hatching, backdrop and completed underpass. Its logical scene spans roughly x = 179 through 1738 on that screen. The current renderer draws interacting objects over the approved WebP art. Play starts with no ink.

The local `design-brief/` directory was absent. There was no `START-HERE.md`, `GAME-DESIGN.md`, `TESTS-AND-ROADMAP.md`, `level-01-reference.json`, separate rider or UI artwork, disabled-button example, photographs 06–08 or original font package to inspect. Do not assume their exact contents. Coordinates and tests were reconstructed from the supplied image and written brief. The fonts are local Fontsource Latin 700 variants under OFL. The logo is custom vector lettering. The solid slate Ride fill makes availability obvious. An undo arrow appears after editing.

**Important visual and physical distinction.** The drawn example dips to approximately y = 491 in logical space. The first block ends at y = 408, leaving about 83 pixels. The uncompressed cyclist needs about 98 pixels upright, plus room for pitch, wheel travel and the exit slope. The close trace can be ridden and hits the helmet. A deeper trace at y = 533 completed the level. Avoid shrinking the helmet or silently moving a player's road to make a screenshot trace win.

## Gameplay contract

- Start every attempt through `Game.start()`. Empty, partial, disconnected and unsafe roads are valid experiments. Duplicate starts are ignored during a ride or a pending portal return. Releasing a drawing never launches it.
- Both blocks in Level 003 have solid tops, sides and undersides. A living rider must enter the destination ellipse and meet every configured objective. A missed gate at the same horizontal position cannot count.
- The designer removed route guidance after playtesting. Keep the drawing area free of suggested roads. `Notebook` smooths distance samples, pins genuine marker connections, simplifies within a 0.32 pixel tolerance and exposes one polyline per editable section. The renderer and the Planck chain share the committed points. Pending strokes preview directly under the pointer. History keeps up to 64 edits.
- `Game` owns speech, animation time, sound cues, an optional `Ride` and a notebook. Each attempt gets a fresh world. Edit releases the old world. Progress and mute survive reload when storage is available. Drawings do not persist.
- The decoded landscape and stonework are cached for rendering. The bike, wheel angles, inverse-kinematic limbs, expression, scarf, portals, ink and effects are drawn on each frame. The 1.18 s portal entrance and 0.88 s exit are visual sequences. The entrance reveals the moving wheels, rider and scarf through an elliptical clip. A physical victory starts the exit with a wave, spinning wheels and a final burst. `src/art/portals.ts` draws blue outward waves, gold inward waves and two layers of seeded particles. `src/art/pencil.svg` supplies a native 32 × 32 cursor with its hotspot at (2, 29). All riding uses the simulated chassis. Web Audio synthesizes effects, voice and music.

## Result panels and repeat attempts

The first visit allows drawing or riding immediately. On repeat attempts, `Game.start()` drops the spent world, keeps the notebook and enters `entering`. Retry returns to `ready`. Only Replay starts a ride automatically. Duplicate starts during the transition are ignored.

`Game.result` becomes `win` when the gold exit finishes or `loss` after a crash or missed objective. The loss note retains the helmet illustration, rider comment, Edit and Retry. The Phase 5C victory card has Replay and Next Level, replaced by See Results on a completed campaign’s last level. The level grid stays available.

## Simulation

`src/core/config.ts` contains the main tuning. In `src/levels/level-003.json` the wheels start at (104, 392) and (172, 392). Markers are (204, 414), (456, 378), (568, 378), (746, 433), (856, 433) and (1144, 383). The goal is centered on (1187, 323) with radii 26 and 60.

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

Check Git status first and preserve all local work, including untracked source. Preserve the approved template set and custom levels. Keep reports in chat and verification focused on requested checks.
