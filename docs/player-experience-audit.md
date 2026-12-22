# Player experience audit

Scope: the GitHub Pages edition, using a fresh desktop browser and phone widths of 390 and 320 pixels.

## Findings addressed

- **Required next steps were buried.** The illustrated office and optional scouting tools dominated the page, while final review lived under More tools. A persistent next-step panel now links to the current requirement from every career screen, including annual review and next-year rollover. It follows actual readiness checks, including open negotiations and rookie funding.
- **Secondary navigation was inaccessible on phones.** Legacy responsive styles hid More tools, while the newer shell hid its mobile toggle. More tools now remains available at narrow widths.
- **Final review did not explain blocked items well.** Budget and offer requirements used neutral bullets even when unresolved. Every item now shows its completion state, with direct links for outstanding work.
- **Large next-year balances overflowed narrow screens.** Cap summary cards now reflow at 320 pixels rather than extending the page sideways.
- **Small presentation defects.** One-year offers no longer read “1 years”; the reference-data disclosure uses the surrounding dark palette.

## Verification

`npm test` exercises all 32 teams, roster ownership, negotiations, draft affordability, season simulation, career rollover, backup validation and concurrent-save protection. The release tests now follow the next-step guidance through an actual career lifecycle.

`scripts/check-player-flow.py` exercises the public static build with real browser clicks: choose Minnesota, submit a retention offer, advance the calendar, accept the reply, decline another expiring contract, review the roster, choose a draft prospect, delegate remaining picks, review the final plan, play one week and finish the season. It checks an exact save/reload round trip, next offseason, export/restore in a fresh browser context, navigation at both phone widths, page errors and accidental backend calls.

The browser check requires Python Playwright and Chromium at `/usr/bin/chromium`. Build the Pages release and serve it at a `/front-office/` path, then run `python scripts/check-player-flow.py --url http://localhost:4175/front-office/`.

## Remaining product work

The opening tutorial still has eight screens, and the office is dense with model explanations. A future pass should test onboarding with actual first-time players before removing useful context. The game currently ends each year after the regular season; playoffs would be a separate feature. The static edition uses dated bundled data and browser-local careers, so live updates and cross-device accounts require backend work.
