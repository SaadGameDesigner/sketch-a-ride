# Sketch a Ride

A browser drawing puzzle designed by **Saad Ahmed**. Draw roads across the page, then let a cyclist try them. The living rider must reach the golden portal. Normal play starts at Level 1, the approved introductory bridge.

## Run locally

Use a current Node.js installation with npm. Development was tested with Node 26.15.0 and npm 11.21.3 on Windows. Run these commands from the folder containing `package.json`.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, normally [http://127.0.0.1:5173/](http://127.0.0.1:5173/). Use landscape orientation on a phone. The game runs locally without a backend. The game draws the rider and platforms over local WebP landscapes. The three fonts are bundled locally, and sound effects start after interaction.

| Command | Purpose |
| --- | --- |
| `npm test` | Run drawing, collision, physics and frame-rate tests in Vitest |
| `npm run test:browser` | Build, check production content and run Playwright against development and preview servers |
| `npm run build` | Type-check source and tests, build into `dist/` and inspect the files |
| `npm run preview` | Serve the last production build locally |
| `npm run format` | Format application and test source |

Playwright uses installed Chrome by default. On Windows, run `$env:RIDE_BROWSER='msedge'` in PowerShell before the browser command to use installed Edge instead. Tests start their own servers on 5180 and 4180 and leave the manual game server alone.

## Play

| Action | Input |
| --- | --- |
| Draw | Left drag with the pencil, touch or use a pen. The graphite tip places the ink. Release to finish a stroke. |
| Connect precisely | Draw close to a cream circle. Hold Shift at the start of a stroke to bypass snapping. |
| Test any road | Press **Ride**, right-click in the game, or press **Space**. Even an empty page works. |
| Change one section | Tap the line, choose **Erase** or press Delete, then redraw that part. |
| Undo | Curved arrow or Ctrl+Z / Cmd+Z |
| Clear the page | **Clear** or R |
| Turn effects on or off | Speaker. The preference is saved locally when browser storage is available. |
| Stop and edit | **Stop** or Escape during a ride or return through the portal. Escape also cancels a stroke or selection. |
| Try again | **Retry** after a crash, **Replay** after a win, or use the same start shortcuts. **Edit** returns to the page. |

The cyclist pedals out of the blue portal when you open the level. You can draw during the first entrance or press Ride immediately. After a win, the **You Win!** panel appears once the rider disappears into the gold portal. After a crash, the **You Lose!** panel appears once the tumble finishes.

**Retry** keeps your sketch and brings the rider back through the blue portal. Edit the road or press **Ride** when ready. **Replay** after a win automatically starts a fresh ride after the full entrance. Use **Stop** during Replay to cancel and edit. **Space** or right-click can start the return even during crash or victory feedback.

The grid button opens the level picker. Select an unlocked level to start with an empty page. After a win, Next Level appears when a subsequent released level is available. The latest unlocked level resumes on reload when browser storage is available.

Developers can preview [Level 1](http://localhost:5173/?preview=1) or [the migrated Level 3](http://localhost:5173/?preview=3) on the Vite development server. Preview leaves player progression untouched. See [the handover](PROJECT_HANDOVER.md) for the JSON format and approval process.

## Project map

- `src/main.ts` handles the browser controls, pointer capture and frame loop.
- `src/core/` holds game state, timing, math and tuning.
- `src/levels/` describes the level, portals, dialogue and stone courses.
- `src/drawing/` owns the notebook, stroke sampling and edit history.
- `src/physics/` runs Planck and constructs the crash ragdoll.
- `src/character/` solves the limb poses and spring scarf.
- `src/art/`, `src/style.css` and `index.html` draw the canvas and controls.
- `src/audio/` synthesizes the effects with Web Audio.
- `tests/` contains route fixtures, unit tests and browser tests.
- `scripts/check-dist.mjs` checks the build for unexpected artifacts.
- `public/` contains the Planck MIT notice and OFL licenses for the local Fontsource packages.

The project uses TypeScript, Vite, Canvas 2D, DOM/CSS, Planck, Vitest and Playwright. The private `design-brief/` folder and local `qa-local/` screenshots are ignored by Git. Neither is needed to build or play.

See [Project handover](PROJECT_HANDOVER.md) and [Phase 1 QA](PHASE_1_QA.md) for design decisions, verification and limitations.
