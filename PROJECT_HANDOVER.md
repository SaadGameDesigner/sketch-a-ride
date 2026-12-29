# Sketch a Ride | CrazyGames Basic Launch RC2

## Start Here — 29 December 2026

**Owner and game designer** Saad Ahmed · [SaadGameDesigner/sketch-a-ride](https://github.com/SaadGameDesigner/sketch-a-ride) · [main](https://github.com/SaadGameDesigner/sketch-a-ride/tree/main)

**Release state.** RC2 is the frozen Basic Launch candidate. The game files were uploaded to a draft. No submission for official review, approval or live release has been confirmed. Keep the current game and release files intact until Saad asks for a change. This section supersedes time-sensitive statements in the historical phase notes below.

**File check on 29 December.** The existing source commit `54c6da53c2ad6c58ad4eccdbf49d551398889a1d` already contains the game, assets, authoring tools, tests and both historical release ZIPs. The saved data contains 100 unique campaign levels, ten templates, one optional coin per level, 45 limited-ink levels and five environment sets. The recovery work involved inventory and file comparisons only. No rebuild or gameplay verification was repeated.

**Find the saved revision.** In GitHub Desktop select `sketch-a-ride`, check Current branch is `main`, choose History and find **Update Sketch a Ride RC2 project handover** dated 29 December 2026, directly above **Ready For Basic Lunch On Crazy Games**. Select it and check the changed file is `PROJECT_HANDOVER.md`. Right-click the row and choose Copy SHA or View on GitHub. Compare the full SHA with the separately recorded recovery receipt. A newer tip may exist later. Do not reset another checkout or assume an empty Changes tab proves a push.

### Resume with ordinary tools

1. **Existing checkout.** Use Repository → Show in Explorer in GitHub Desktop. Inspect Changes and History before fetching or editing. From the folder containing `package.json`, use `git status -sb`, `git remote -v` and `git log -1 --oneline` to check your copy. Keep pending work. With the existing matching dependencies, run `npm run dev` directly.
2. **Fresh GitHub copy.** In Desktop choose File → Clone repository → URL, paste `https://github.com/SaadGameDesigner/sketch-a-ride.git`, choose a new empty folder and clone. Confirm `main` and compare History as above. If the branch advanced and you need exactly RC2, use the saved offline copy or create a separate local branch from the recorded commit in History. Never replace current work.
3. **Offline source restore.** Copy the entire verified `Source-final` directory, including dotfiles, into a new writable folder. `Source-before` preserves the earlier handover. Neither snapshot needs Git to run. For version history, an alternative is `git clone -b main "<path-to-bundle>" "<new-empty-directory>"` using the local recovery bundle. That clone points to the bundle initially. Check its remote before any future synchronization. Keep private materials and submission media separate.
4. **Minimum files.** Keep `package.json`, `package-lock.json`, `index.html`, `src/` in full, `public/`, `tsconfig.json`, `vite.config.ts` and `scripts/check-dist.mjs`. Keep the rest of `scripts/`, `tests/`, `playwright.config.ts`, README, this guide and configuration files for maintenance. A complete copy needs no chat history, Codex subscription, account access or online level service. Browser player data is separate and is never part of the backup.

The observed Windows toolchain was **Node.js 26.15.0 and npm 11.21.3**. Use a modern browser. These are the commands from the manifests, for future use. Run each server in its own terminal and stop it with Ctrl+C.

| Purpose | Command | Notes |
| --- | --- | --- |
| Install into a fresh copy | `npm ci` | Use the version 3 lockfile. Usually requires internet to reach npm. This recreates `node_modules`. Do not run it over the only offline dependency copy. |
| Develop | `npm run dev` | Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/) or the port Vite prints. |
| Make a future production build | `npm run build` | Runs TypeScript without emitting files, Vite and `scripts/check-dist.mjs`. Replaces `dist/`. Never point it at the preserved submission. |
| Serve a build | `npm run preview -- --host 127.0.0.1` | Use the printed URL, usually [http://127.0.0.1:4173/](http://127.0.0.1:4173/). Requires a populated `dist/`. |

For fully offline play without an installed dependency tree, serve the existing extracted package below. The external SDK needs connectivity for platform functions. Avoid opening `index.html` with `file://`.

### Where to make future changes

| Area | Start with |
| --- | --- |
| Boot, input and layout | `index.html` loads `src/boot.ts`. `src/main.ts` binds drawing, controls, the fixed-step loop, overlays and SDK state. `src/style.css` and `src/platform/mobile.css` handle the responsive HUD, safe areas and touch. |
| Level data and progress | `src/levels/catalog.ts`, `level.ts`, `stone.ts`, `manager.ts`, `preview.ts` and `challenges.json`. Catalog order stops at the first gap. |
| Roads and simulation | `src/drawing/roads.ts` and `trace.ts`, `src/core/game.ts`, `config.ts` and `time.ts`, then `src/physics/ride.ts`, `units.ts`, `objectives.ts`, `pickup.ts` and `tumble.ts`. Keep the road shown and the colliders identical. |
| Art and animation | `src/art/scene.ts`, `landscape.ts`, `environments/`, `cyclist.ts`, `portals.ts`, `coin.ts`, `comic.ts`, `gold.ts` and `celebration.ts`. `src/character/pose.ts` controls limbs and scarf. `reactions.ts` handles expressions, gestures and comic crashes. |
| Sound | `src/audio/sound.ts` drives cues. `engine.ts`, `effects.ts`, `voice.ts` and `theme.ts` synthesize the approved mix. The older WAV is unused in RC2. |
| Screens and economy | `src/menu.ts`, `guide.ts`, `finish.ts` and `shop.ts` with matching CSS files. `src/core/economy.json` defines prices. `economy.ts` validates, migrates and saves progress and purchases. |
| Platform | `vite.config.ts` uses `base: './'` and injects the hosted CrazyGames HTML5 SDK v3 only for a production build. `src/platform/crazygames.ts` initializes once, coalesces start and stop events, and applies platform mute without rewriting local preferences. |
| Maintenance | `tests/unit/`, `tests/browser/`, `tests/fixtures/` and `PHASE_1_QA.md` are historical or targeted checks. `npm run test:browser` triggers a build. Do not use it for routine recovery. |

**Design contract.** Keep the cream sketchbook, ink outlines, watercolor scenery, compact taped-paper panels, stickman in a navy helmet with a bright red scarf and red BMX. Fit the 1280 × 720 world proportionally, independent of HUD margins. The approved floating ledges leave roughly 73% across for drawing. Preserve open space beneath them, the working Planck settings and the 120 Hz step.

- Drag by mouse or touch to sketch one or more roads and connect their ends to pins. Undo, erase a selected section or Clear to revise. Always allow Ride, including empty roads, disconnected strokes, bad slopes and exhausted ink. Never auto-complete a route.
- Blue is spawn. Violet gates require the living rider, actual ridden road connection and pad support. They never teleport. Gold requires a living finish with all configured block, checkpoint and jump objectives satisfied. Keep physical stunts optional. A crash gives a comic ragdoll and a short reaction. Retry retains the drawing, takes about 0.30 seconds and waits for Ride. Edit also retains it.
- Change one numbered JSON at a time. Preserve stable IDs, objectives and the `origin.kind` protection for custom layouts. `level.ts` merges challenge defaults by ID before the level's own fields, then derives floating anchors. Check the pin and curve conventions and full authoring notes below. Never regenerate all levels to repair one. Review the changed layout and verify both ordinary and coin routes within base ink before calling a revision ready.
- In development append `?preview=45`, `?preview=T09`, `?preview=tutorial`, `?preview=ending` or `?audioPreview=1` to the local root. Numeric and template previews isolate progression and skip payouts. The tutorial and ending use in-memory profiles. Audio Preview skips campaign setup. Use a separate browser profile for normal progression tests. The production game ignores preview switches.
- Normal saves use browser-local `sketch-a-ride:progress` version 2. Progress resumes at the first uncleared level of the contiguous prefix, capped at 100. Version 1 receives historical first-clear credit once. Drawings are temporary. Guide, mute, music and mix preferences are separate. Changing host, port, device or browser profile may show a different save. Blocked storage can leave a session unsaved and prevents purchases.
- Start at zero coins. One valid finish can bank 20 for a first clear, 10 for the pencil coin and 5 for a qualifying safe frontflip or backflip. Each pays once per stable ID, at most 35 total. Replays can collect missed bonuses. Scarf, helmet and frame alternatives cost 150, 200 and 250 coins each. Owned colors equip free. Ink boosts cost 60 for +25%, 100 for +50% or 40 to upgrade. They survive editing, retry and reload until the next win on that level. No real-money purchases or external ads.

### Release and phone recovery

The tracked `release/Sketch-a-Ride-RC2.zip` is the original game archive. Its SHA-256 is `903f38c0e31cf5aae76e31b3265ca25471c7271d5867f644a3a582c97daba89f`. The final separately stored game ZIP includes the Vite notice. Its bytes match the former `Sketch-a-Ride-RC2-Notice.zip` digest `f55d183aca93371ed2acd93141750c8d5594ccaf7c6a5f54a28f7c6303d7fdf6`. Keep these six files apart from new builds.

| Submission file | Purpose |
| --- | --- |
| `Sketch-a-Ride.zip` | Game only. The saved draft accepted the extracted files with `index.html`, `assets/`, `fonts/` and notices at their relative locations. |
| `Sketch-a-Ride-Landscape-1920x1080.png` | Landscape cover |
| `Sketch-a-Ride-Portrait-800x1200.png` | Portrait cover |
| `Sketch-a-Ride-Square-800x800.png` | Square cover |
| `Sketch-a-Ride-Landscape.mp4` | Silent landscape preview |
| `Sketch-a-Ride-Portrait.mp4` | Silent portrait preview |

To play without rebuilding, extract the game ZIP into a new folder. From the directory containing its `index.html`, use Python 3 with `python -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/`. For a phone on the same trusted Wi-Fi, stop the first server, find the PC's Wi-Fi IPv4 address with `ipconfig` and replace `127.0.0.1` in both command and URL with that address. Use the phone browser in landscape. Serve only the extracted game, never the project or backup. Restrict access to the trusted local network and stop the server with Ctrl+C when done. This local check cannot establish portal SDK behavior.

Planck 1.5.1 uses MIT. Fontsource Barlow Condensed, Caveat and Nunito 6.0.1 use OFL 1.1. Keep `public/planck-MIT.txt` and all three `public/fonts/*-OFL.txt` files. The final package adds `Vite-MIT.txt` for Vite 8.4.6 helper code as a packaging precaution after the build check. A future build requires a fresh notice review. TypeScript, Vite, Vitest, Playwright, Prettier and Node types are development tools. Do not infer permission to redistribute standalone artwork or reference material from game-use permission. Keep original art records, QA evidence and marketing material out of new source commits and the game ZIP.

### Last reported portal state and next steps

**29 December 2026.** Basic Launch draft saved, HTML5, desktop and mobile, landscape, LocalStorage selected, multiplayer off, SDK v3 audio muting enabled. Saad reported physical phone testing and observed `gameplayStart` and `gameplayStop` in the platform preview. Exact device and browser coverage has not been established. Ads remain disabled. Cloud progress is deferred. The portal notice named **10 January 2027** for reopening. Details was inaccessible. Recheck the actual portal status before proceeding.

1. Confirm independent start-to-finish playtesting. Prior automated campaign results and Saad's own testing do not establish independent review. A real successful flip payout and comprehensive Android/iOS coverage remain unconfirmed.
2. Open the **existing** Sketch a Ride draft in My Games when available. Keep the uploaded build. Confirm the saved settings and check the current platform requirements.
3. Complete English description, how to play, mouse and touch controls, available Puzzle/Casual categories and relevant available tags. Disclose AI assistance accurately where asked. The listing copy and five media uploads were still pending at the last check.
4. Upload the three approved covers and two silent previews to their matching fields. Check validation, save and review the draft.
5. Saad alone confirms ownership and rights, performs final review and decides when to submit. Never infer release from a working preview.

Official references include [CrazyGames launch requirements](https://docs.crazygames.com/requirements/intro/), [covers and videos](https://docs.crazygames.com/requirements/game-covers/), [technical requirements](https://docs.crazygames.com/requirements/technical/), [SDK](https://docs.crazygames.com/sdk/intro/) and [GitHub Desktop history and commits](https://docs.github.com/en/desktop/making-changes-in-a-branch/committing-and-reviewing-changes-to-your-project-in-github-desktop).

## Historical implementation notes

The observations below describe earlier passes at their own dates. Later decisions above take precedence. Local review material is optional and is absent from a fresh clone.

### Local release | RC2

The Basic Launch request superseded the RC1 SDK freeze. Preserve both historical archives and use a different name for future candidates.

- Vite injects the hosted v3 script once for production builds. Use `vite build --mode portfolio` for a separate SDK-free site. Development previews are isolated. The supplied adapter coalesces rapid transitions to respect v3's separate one-second start and stop limits. Play begins when drawing becomes available. Blocking panels, failure, victory and returning home pause reporting. The mixer respects platform mute without writing player preferences. No ads or cloud-save changes.
- The canvas, HUD and captured input share CSS-pixel safe bounds. The 1280 × 720 simulation, campaign, art and economy are unchanged. Local Chrome verified touch drawing and a win, incomplete road, Retry, Undo, level scrolling, responsive controls, platform mute and blocked-SDK desktop play. A targeted timing correction and SDK-only recheck followed the main check. At this pass physical devices, interruptions and platform preview were pending. See Start Here for later reports. Keep all QA outside the game ZIP.

## Final local release | RC1

Saad Ahmed approved all Phase 5C designs. Gameplay, levels, art, economy and audio are frozen. No blocking defect was reproduced. No game code changed during this pass. At that point nothing had been submitted or published.

- The earlier private RC1 source backup was checked separately. Keep QA and store materials outside the upload.
- Game only at `release/Sketch-a-Ride-RC1.zip`. SHA-256 `16B7277359F00B208F0B52C51B7C7FAC9F07ABC90C3B872E94A0062C9CE1DC27`. One production build passed. The root index, five environments, three fonts and four license notices are included. All 16 extracted files matched dist. Size is 1,351,074 bytes compressed and 1,691,452 bytes unpacked.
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
- One isolated Chromium tab on Level 1 checked stroke tracking and return to neutral, normal win, empty-road loss, Fast Retry, helmet impact with two stars, preserved strokes, Undo, rider counts, reset and single audio dispatches. No browser errors. The fall frame predates a correction to the inverted downward glance and pedal motion. That correction passed compilation but was not viewed again. TypeScript caught a stale expression type before bundling. After correction the production build and private-content check passed.
- Still review the revised drop, faceplant, steep rollback, failed flip, severe wheel bounce, clean landing and stunt accents, repeated gestures, reduced motion, touch and subjective sound timing. No rare-event search or campaign rerun. Saad approved this phase.

## Phase 5A | Procedural audio approved

Saad Ahmed approved all six Audio Preview groups (Voice, Crashes, Bicycle, Drawing, Portals, UI and Economy) and the adaptive music. Preserve the patches, vocal variations, mix controls and developer preview.

- [Game](http://127.0.0.1:5173/) and [Audio Preview](http://127.0.0.1:5173/?audioPreview=1). The development branch in `src/boot.ts` opens the panel before campaign initialization. Preview adjustments are temporary. Variation selection, sustained loop controls, direct music switching and the timed Ride → Faceplant → Retry demo are preview-only. They use the game synthesizers. Stop All or Escape cancels the demo and its tails.
- One gesture-unlocked AudioContext. Defaults in `src/audio/engine.ts` are Music 30%, Effects 75%, Voice 60%. `src/audio/sound.ts` controls movement, cooldowns, visibility and transient reset. The speaker mutes all audio. Save keys are `sketch-a-ride:mute`, `sketch-a-ride:music` and `sketch-a-ride:mix`. The platform override never changes player preferences.
- Tune named drawing, riding, landing, crash, portal, economy and UI cues in `src/audio/effects.ts`, textures in `engine.ts`, and ten three-variation gestures in `voice.ts`. `theme.ts` holds the original 32-bar, 105 BPM score and synchronized layer gains. Gold is the single celebration. The later payout requires a new saved reward. No audio files are required at runtime.
- One production build passed with preview exclusion. One isolated Chromium tab checked first interaction, Level 1 drawing and win, empty-road fall, Retry, reload mute, Woohoo variation 3, loop speed, music changes, timed demo, Stop All and unchanged preview storage. Saad completed the listening review and approved Phase 5A.

## Phase 4.1 | UI and shop

- The HUD and home controls use viewport margins outside the centered 1280 × 720 canvas. Scene scale, pointer conversion, game geometry, physics, rewards, prices and save format remain unchanged. The home rider uses the saved outfit. Menu motion and shop transitions respect reduced motion.
- Rider Colors keeps the preview on the left and controls on the right. Opening from home fades out the cover art and controls. Opening from gameplay pauses and keeps the drawing visible. Back and Escape discard previews. Spending equips and saves immediately, then keeps the panel open with the updated balance and ownership. Previously owned items are free to equip.
- The Extra Ink panel explains duration and shows projected balances or the shortfall. The wallet and ink controls handle quick touch taps after drawing using the Ride tap handler. No automatic purchases or prompts.
- Compared the three images under `Sketch-a-Ride-Phase-4 (1)/references/` with the existing menu and Phase 4 captures. The original `design-brief/` was unavailable. The five review images were retained locally.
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
- Verified 100 normal wins and 100 coin wins by simulation. Only 097 needed a second placement pass. Seven economy tests passed. The production build passed TypeScript, bundling and private-content checks. One isolated Chromium session covered pickup followed by a loss, Retry victory, migration, spending, insufficient funds, equipment, persistence and compact 740 × 360 touch play. No full browser campaign repeat. Physical devices, human pickup difficulty and a real flip payout remain unverified. There were no ads, paid currency or platform SDK at Phase 4. RC2 added the SDK.

## Phase 3C.2 | Targeted corrections

- Jump recovery requires six consecutive supported, balanced ticks (50 ms at 120 Hz). Only support observed after impact counts. Interrupted runs reset. Gold sees the qualifying tick before it evaluates objectives. The original 097 −4 px drawing now wins. The −8 px drawing still earns only five ticks.
- Violet credit requires a living hip crossing, an upper tire contact on the pad and support on an actual ink segment connected to the relevant pin within one wheelbase. Each checkpoint can specify `connection` as `entry`, `exit`, `both` or `either` (default for jump approaches and exits). Departure credit waits for contact. The new private 092 input rides the second pad exit. Do not restore the earlier shortcut or validate drawings before Ride.
- Level 065 diagnostic replays had identical processed roads, takeoff at tick 224 and landing contact at 283. Chromium peaked at six balanced ticks and the simulator at seven. Both cleared after the shared fix. The original failed run lacked a trace, so input rounding remains unproven. The landing now spans 143 px at 0.035 radians. All four offset drawings pass and a no-jump bridge still misses. In the browser runner, Clear may keep Undo available.
- Raised 030's canopy for two paths, softened 035's first curve, opened 056 for a drawn launch, stepped 058 down into a bowl and combined a required shelf with a jump on 059. Only these five layouts and 065 changed. No campaign regeneration, tuning changes or save migration. The offline design rows match. All six freehand samples on 095 retained at least 56 ink. One resulted in a helmet impact. Keep 095 and 100 budgets unchanged.
- Touch Ride handles a completed single-finger tap when Chromium suppresses the follow-up click. Emulated previews won 031, 041, 051 and 081. Physical devices remain untested. The isolated runner leaves real player saves alone.
- **READY for Phase 4 review.** All 12 focused objective tests, ten template studies, 100 fresh simulator rides and one production build with the private-content check passed. The single clean production Chromium run improved from 64 to 100 wins using pointer input, Ride and all 99 Next transitions. No retries, console errors or blocked levels. Verified level locks, reload at 051, 064 → 065 → 066, all environment boundaries, 100 saved completions and no Next at 100. Phase 4 was authorized after this verification.
- Keep local test inputs and browser evidence outside version control.

## Phase 3C campaign

- 100 independent saved JSON levels, each with a verified physical winning route. All ten approved template studies also passed. Nineteen initial candidates needed changes to geometry or routes. No unresolved slots. No global physics changes.
- Counts by difficulty 1 through 5 are 5, 21, 40, 27 and 7. Template counts match the table below. Each environment has 20 levels. Ledges span 910–940 logical px between inner pins (71.1–73.4%). The first ten are unrestricted.
- Levels 001 and 003 retain the IDs `first-bridge` and `alpine-crossing`. Both now have floating ledges. Level 003 keeps the two original intermediate stones. Historical layouts are preserved in `tests/fixtures/`.
- Blue entry, Fast Retry and Replay keep the Phase 2 behavior. Violet pads require the ridden pin connection, pad contact and living hip crossing described above. Each activation gives a pulse, check and sound. Each new Ride owns fresh objective state. Numbered gates enforce sequence. Sensors never teleport or change velocities.
- Gold checks a swept hip segment after crash detection. A missed objective ends with an Almost note and Edit or Retry, preserving ink. Only victory advances the save. Ride always remains available from drawing mode.
- `src/physics/objectives.ts` evaluates `objectives.requiredBricks` (gold dots, upper tire contact only), `checkpoints` (unique ID, ellipse and horizontal platform ID in `base`), optional `ordered`, and `jumpTargets` (marked landing IDs). Jumps require at least 0.10 seconds airborne, 38 px of forward travel from before the target, top contact and 0.05 seconds of balanced recovery. No flips are mandatory.
- 30 free routes, 35 levels with required tire contacts, 33 with checkpoints (11 multiple, 10 ordered), 31 with jumps and 19 with limited ink at Phase 3C. Phase 4 expanded this to 45. Categories overlap. `inkLimit` counts processed stroke length in world pixels. New ink clips at the remaining allowance. Erase, Clear and Undo restore the correct balance.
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
5. The verify and generate tasks can rewrite verification metadata. Use them only for deliberate campaign work. With Vite running, `npm run campaign:review` assembles the 20 representative frames. Existing PNGs are reused. Pass zero-padded numbers to refresh only changed captures. The review tool uses one local Chrome session. Do not commit review captures.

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

The Phase 1 specification and the designer's 1917 × 877 gameplay image were available. That image was opened visually, including the rider, outline and button proportions, flag, portals, hatching, backdrop and completed underpass. Its logical scene spans roughly x = 179 through 1738 on that screen. The current renderer draws interacting objects over the approved WebP art. Play starts with an empty drawing.

The original `design-brief/` directory was absent. There was no `START-HERE.md`, `GAME-DESIGN.md`, `TESTS-AND-ROADMAP.md`, `level-01-reference.json`, separate rider or UI artwork, disabled-button example, photographs 06–08 or original font package to inspect. Do not assume their exact contents. Coordinates and tests were reconstructed from the supplied image and written brief. The fonts are local Fontsource Latin 700 variants under OFL. The logo is custom vector lettering. The solid slate Ride fill makes availability obvious. An undo arrow appears after editing.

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

## Continue with a new assistant

Resume Sketch a Ride. Read PROJECT_HANDOVER.md first. Inspect the current branch, commit and working tree without editing anything. Tell me which version I have, how to run it, what remains for CrazyGames Basic Launch and which items are still unverified. Preserve existing work. Wait for my next task before making changes, pushing or submitting.
