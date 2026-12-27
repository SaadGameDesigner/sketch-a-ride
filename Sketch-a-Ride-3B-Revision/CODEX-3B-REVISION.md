# Sketch a Ride | Phase 3B revision 2

Implement this revision in the existing local project and return one updated review sheet. The ten previous templates are still drafts. Saad will review them as a group. Do not generate the campaign yet.

## Reference files

Read the project handover and only the relevant template, scene, drawing, level and collision code. Preserve local work. Inspect these references before editing.

- references/previous-review.webp is the old contact sheet. T01 loses most of its width to tall walls. Other layouts repeat that silhouette and T07 has a rectangular obstruction where a curved valley could be.
- references/designer-sketch.webp is Saad's own drawing. View it rotated 90 degrees counterclockwise so the rider starts at left. Follow the sparse layout, short pieces, opposing arcs and open center.
- references/T09-composition.png is the proposed art direction. Keep the running game's real cyclist, physics, animation, typed level data and compact UI. This picture is a mockup. Never render it as the game or present it as a screenshot.
- T09-layout.json gives approximate logical coordinates for the concept. Adapt the data to the existing schema and check wheel clearance. Do not import this file as a live level.
- The five WebP files in environments/ are actual background art. Copy those files alone into the production asset pipeline. Keep all references, this brief, the layout guide, drafts and review images outside the public build.

## 1. Recover drawing space in all ten previews

Keep the 1280 x 720 world and current rider scale. Replace the floor-reaching start and finish towers with single-course floating stone ledges. Remove the underlying collision boxes too. Every visible empty region under the ledges remains drawable air. No invisible walls, ink masks or full-height scenery colliders. Leave only the existing out-of-bounds fall rule.

Start with a 204 px left ledge, a 136 px right ledge and a thickness of 24 px. The distance between the two inner pins is 940 px, about 73% of screen width. Aim for at least 70% in every template. Adjust slightly when needed for safe spawning, sufficient run-up or a readable finish. Report any exceptions. Keep the portal, wheels and checkered flag fully visible. Derive spawn, portal anchors and pins from the actual ledges. Move the spawn and entrance path together. Never shrink the rider, zoom out or change gravity to get extra room.

Let riders sketch low valleys, tall arches and unusual detours. Only interactive UI hit areas consume input. Keep ink unclipped in unused margins of the HUD. Keep enough room above and below the main route to experiment. The wide first level must still be easy. Give it equal-height ledges, no obstacles, forgiving endpoints and unlimited ink. For actual campaign entries preserve the old configuration until approval. Work in draft previews using the real shared renderer and physics.

## 2. Add rideable curved bricks

Support a curved brick alongside the existing straight and rotated rectangles. Use one smooth quadratic curve, a thickness and two endpoint pins. Support a descending scoop, a rising launch lip, a shallow bowl and a gentle crest. Keep navy edges, pale slate fill, restrained hatching and short radial masonry seams. The seams are decorative only.

Use the same sampled geometry for drawing, snap points and collision. Preserve smooth tangents at joins with well-aligned ink. Place pins only on the two rideable ends. Do not snap the player to interior sample points or auto-fill gaps. Support contact on top, bottom and both ends. Keep the underside of a raised curve genuinely hollow. Use connected Planck edges or an equivalent continuous collision outline. Avoid self-intersections, internal seam edges and overlapping fixtures. Check a wheel crossing a join and the helmet meeting the underside. Never change the player's intentional ink to force success.

Engineering reference: https://piqnt.com/planck.js/docs/api/classes/ChainShape.html

## 3. Use all five environments

Render an actual local background behind the game, pinned to the lower edge and scaled proportionally. Preserve the artwork in the bottom third across aspect ratios. Keep level coordinates and input mapping independent of the art. Avoid cutting away most of the scenery on wide windows. Extend the paper or scenery outside the world if necessary. The art already includes paper and sky. Do not cover it with the old opaque paper, extra mountains or a heavy wash. Preserve dark road readability at low elevations and on moonlit scenes. Use a subtle pale ink outline locally where needed. Ensure the loaded image is ready before capturing a preview. Reuse loaded images and load only the necessary environment.

| Campaign levels | Background | Review templates only |
|---|---|---|
| 001–020 | 01-alpine.webp | T01, T09 |
| 021–040 | 02-rooftops.webp | T02, T04 |
| 041–060 | 03-pine-forest.webp | T03, T07 |
| 061–080 | 04-canyons.webp | T06, T08 |
| 081–100 | 05-moonlit.webp | T05, T10 |

The right column is a development preview override, independent of campaign ordering. T09 uses Alpine to match the concept. Never bind a template permanently to one environment. Show no chapter or environment titles in gameplay.

## 4. Preserve ten distinct decisions

| ID | Revised layout |
|---|---|
| T01 | One long, open, level bridge. Give the first-time player a clean canvas and obvious endpoints. |
| T02 | Low start, high goal. Use one short upturned brick toward the second half. Leave room for a momentum dip before it. |
| T03 | High start and low destination. Offer a wide concave landing scoop and room for a shallow descent beside it. |
| T04 | Three separated, staggered stones. Keep a two-stone shortcut and a longer stepping route. Retain a mix of straight and angled faces. |
| T05 | One curved canopy with a genuine open underside. Leave enough width to enter, ride level and exit before climbing. Remove the stack of heavy rectangular bars. |
| T06 | One suspended obstacle divides a high path and a low path. Keep the center readable and both approaches wide enough for the bike and helmet. |
| T07 | Replace the vertical slab with two opposing curved pieces. Give the player room to connect the bottom of a broad valley and decide how steeply to climb out. |
| T08 | Separate a curved launch lip from a forgiving landing. Keep the airspace clear. Let players jump or bridge the gap. No required flip. |
| T09 | Follow the supplied layout guide. Two small high stones, two curved lower pieces and a central violet checkpoint on a short pad. Keep every gap open. No teleporting. Mark concept-only in the sheet caption if checkpoint behavior is absent. |
| T10 | Combine a curved descent, one offset overhead obstacle and an elevated finish. Aim for one interesting tradeoff between clearance and exit speed. Avoid filling the screen with pieces. |

## 5. Verify only what changed

Keep the current 120 Hz physics, drawing freedom, undo, editing, pose, scarf, crash, retry and portal behavior. Ride must always work from drawing mode even on empty, detached or impossible roads. No hint, no baked road, no editor, no new framework or economy. No commit, push or deployment.

Use one brief browser session for all ten captures. Run focused checks for safe launch on the shorter ledge, a real T01 crossing, a fall with no road, one smooth curved transition, an underside contact, and unobstructed drawing below a ledge. Reuse existing test tools. Build once if needed. Skip the full regression suite, multi-browser benchmarks and long reports. State what remains unverified.

Return one two-column, five-row sheet of actual 1280 x 720 in-game previews after the rider settles. Show no ink or guides. Keep IDs, environment names, inner-pin span and any concept-only status outside each frame. Preserve individual screenshots. Give Saad the contact sheet plus one full-size T09 screenshot. Record the revised constraints briefly in the project handover. Stop for one template-set approval. Do not generate 100 levels or modify custom levels.
