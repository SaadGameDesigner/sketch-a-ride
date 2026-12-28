# Sketch a Ride • Phase 4 design handoff

These are proposed starting values for playtesting. No changes have been made to the game by this pack.

## Use in local Codex

After the Phase 3C.2 corrections pass, attach this folder to the same local Codex project. Ask Codex to read PHASE-4-PROMPT.txt, use economy.json and inspect all three visual references before implementing. Keep this design pack outside the production assets.

## The optional challenge

Each level has one pencil coin. A player can win without it. A second route must let them pick it up and still finish, using the original ink allowance. A rider who earns the coin during their first clear gets 30. A rider who takes a safe route for 20, then comes back for the coin, earns the same 30 in total. A successful qualifying flip can earn another 5 once. No stars or replay farming.

## Pricing and budgets

| Action | Wallet change | Scope |
|---|---:|---|
| Clear a level for the first time | +20 | Once per level |
| Collect the gold pencil coin and finish | +10 | Once per level |
| Land a qualifying flip and finish | +5 | Once per level where achieved |
| Increase base capacity by 25% | −60 | Until this level is won |
| Increase base capacity by 50% | −100 | Until this level is won |
| Upgrade from 25% extra to 50% extra | −40 | Same total price of 100 |
| Scarf color | −150 | Permanent per color |
| Helmet color | −200 | Permanent per color |
| Bike frame color | −250 | Permanent per color |

The first ten clears earn 200 before spending. Four collected coins bring that to the 240 shown in the UI concepts. The three purchase examples show separate choices from the same balance.

The initial ink rollout targets 45 limited levels, including the 19 already in the audit. At a base allowance of 740, +25% raises capacity to 925 and +50% raises it to 1,110. If 740 is already drawn, the player has 185 or 370 remaining. The buy button confirms the charge. A crash costs nothing.

## Economy check

- All first clears earn 2,000. All 100 collectibles add 1,000. Flip awards are extra and are never assumed when setting core prices.
- Two new colors for each of three items cost 1,200 total. Original colors stay free.
- An example player with 100 clears, 50 collectibles and 10 flip awards earns 2,550. Buying all six colors, ten small boosts and four large boosts costs 2,200, leaving 350.
- Rewards are finite. Spending on temporary ink can leave too little currency for all cosmetics. Track actual spending before deciding whether a future repeatable reward is needed. Never require a purchase to progress.

These example calculations check affordability. Human difficulty and the actual pickup routes still need local validation.

## Design reference

Unity's guide to [balancing currency sources and sinks](https://unity.com/how-to/what-game-economy-guide-part-1) informed the budget check. All prices and placements are specific design proposals for Sketch a Ride.
