# Front Office — Retro GM Simulation

[Play Front Office](https://jwaggott.github.io/front-office/) · [Portfolio](https://jwaggott.github.io/)

An independent educational NFL general-manager simulation and business/economics portfolio project by **John Waggott**. Allocate a fixed allowance, compare position-relative performance evidence, negotiate contracts and trades, draft players, and revisit an investment thesis after a simulated season.

## Retro office and scouting

A 2D retro office provides shortcuts to roster, contracts, trades, draft and season tools. Photographic player portraits remain inside scouting cards. New skill bars show existing position-relative production percentiles, not invented physical or film grades. Missing evidence is explicitly labeled; the visual layer does not change player valuation or career saves.

## Start with a decision

After team selection, the first office presents a team-specific retention decision: compare annual salary, remaining allowance, alternatives and risk. The tour is optional. Choose any NFL team; its career is saved separately. Team-specific briefings and recommendations respond to its reference record, depth, unresolved contracts, picks and scenario flexibility. Seven primary navigation destinations keep the main workflow visible; secondary tools include the cap ledger, strategy review, decision journal, ratings guide and annual reports.

Negotiations require an offer, a simulated agent reply and explicit confirmation. Investment notes are prefilled with available alternatives and are saved with accepted contracts. Reports display the original reasoning beside the team outcome without pretending to attribute wins to a particular signing.

## Evidence and boundaries

Bundled performance fallback: November 12, 2026. Original scenario rules: November 22, 2026. Refreshed feed dates appear separately. Performance combines 2026 through week 9 with 2025 regular season weighted 0.35. Player files explain component percentiles, sample-support arithmetic, shrinkage, the separate value ratio and model salary estimates.

Vacant if unsigned, insufficient evidence and below-average observed performance are distinct labels. Internally, vacant slots use 42 and unrated occupied slots 50 as provisional scenario inputs. Neither is presented as measured ability. Salaries never enter GPI.

All 32 teams are playable. All starting pick inventories use the same assumed one-pick-per-round rule. New careers use the same contract-expiration and restricted-rights rules for every team; existing saved careers retain their original inventories and contracts. Contracts use simplified flat annual charges; restricted rights, matching, compensation, restructures, incentives and full cap accounting are excluded. New acquisitions cannot immediately be traded/released. Future classes are fictional. The 32-team/17-game league is simulated, not real NFL reporting. The model is not validated for forecasting or causal player valuations.

## Careers and feedback

Careers use browser-local IndexedDB. Different browsers, LinkedIn's embedded browser and devices have separate storage. Export/Restore transfer a career manually; clearing browser data removes it.

Submit feedback sends the report and its disclosed screen/version/career-stage context to D1. Download a copy creates only a local file. A random HttpOnly cookie and keyed session hash limit spam. Creator access is checked server-side against the Sites-provided identity and configured owner email; direct anonymous reads return 403. The public footer contains no creator-inbox link.

Reports expire after 90 days, are excluded thereafter and are purged on the next feedback-service request. Same-browser deletion requires the receipt, session cookie and request token; creator deletion is also available. Deletion refers to the active application database, not an independently audited hosting backup policy.

Runtime secrets: `FEEDBACK_SECRET`, `FEEDBACK_OWNER_EMAIL`; D1 binding: `DB`. Never place secrets in source or client assets.

## Develop and verify

- `node scripts/dev-server.mjs`: local Worker preview with SQLite and development-only identity configuration.
- `node scripts/build-worker.mjs`: build the Worker with embedded assets.
- `node tests/v4.test.cjs`: ownership, cap, signing, trades, draft and gates.
- `node tests/v5.test.cjs`: multi-season accounting, draft priority, league conservation and deterministic outcomes.
- `node tests/v6.test.cjs`: delayed replies, counters, expiry, held players and readiness.
- `node tests/learning.test.cjs`: comparison arithmetic and decision notes.
- `node tests/feedback.test.mjs`: authorization, validation, spam limits, retention and browser-bound deletion.
- `node tests/launch.test.cjs`: vacancy/evidence/performance separation, opening choice, Purdy score arithmetic and save validation.

## Automated source updates

The protected updater and public readback store roster, game-record and player-stat snapshots in D1. Runtime credentials stay in Sites secrets. See `.openai/league-updates.md`. Hourly checks respect source availability and preserve the last valid snapshot on failure. New careers can use refreshed evidence; saved careers keep their initial model evidence and simulated decisions. No real-time injury, breaking-news or actual contract feed is claimed.

## Release status

See `LAUNCH-REVIEW.md`. The 32-team engine and narrow Chrome decision flow are checked. Actual LinkedIn/iOS testing, a complete screen-reader audit and legal certification are outside the completed verification. No LinkedIn post is published.

The restricted contract/status compilation, third-party draft board, watchlist, college tables and PFR advanced/snap data are removed. Salaries and availability are original, labeled scenarios; draft prospects are fictional. The retained public-production and identity data are credited to nflverse/nfldata with license links. This is an educational project, not a validated NFL forecasting or legal cap tool.

## Public source provenance

This repository begins with a complete public source snapshot imported on December 1, 2026, from the existing Sites project at commit `443f663df94cd7de431beb7b6d67f6b7e0fe1250`. The recovered source repository contains 42 genuine commits; that original history is preserved separately in the Cloud workspace. This snapshot does not represent the original development history. Future changes are recorded here normally.

Playable demo: https://jwaggott.github.io/front-office/

## Creator and acknowledgments

Created and directed by John Waggott, who set the product goals, chose the visual direction and reviewed the experience. AI tools assisted substantially with implementation, debugging, testing and artwork. This is an independently directed portfolio project; the credits do not imply every line was hand-written.

## GitHub Pages edition

`npm run build:pages` creates `dist/pages`, checked and packaged by `.github/workflows/pages.yml`. The public build is published under the owner’s existing GitHub Pages website at `/front-office/`; source remains in this repository. The game, all 32 teams, career saves, export/restore, contracts, trades, draft and simulated seasons run in the browser under `/front-office/`. The address stays at the public app URL during play.

GitHub Pages cannot run the existing D1-backed service. This edition explicitly uses bundled, dated evidence and downloads feedback as a local text file rather than claiming it was submitted. It makes no hourly-feed or private-inbox claim. The server-backed Worker remains in the repository for deployments that support those capabilities. Its creator review page is excluded from the public Pages artifact.

Browser storage belongs to its domain. To carry a career from the previous hosted site, export that career there, then choose Restore career on GitHub Pages. The transfer is explicit; no personal career is uploaded automatically.

## Preparing the public portfolio release

After checks pass and the source is committed, run `npm run prepare:portfolio -- /path/to/jwaggott.github.io/front-office`. The command verifies both repositories, refuses uncommitted source or game changes, builds versioned scripts and styles, and replaces only the recognised generated game folder. It records the full source commit in `RELEASE.json`. Review and commit that folder in the portfolio repository, push it, then verify the Pages deployment. The command does not push or change unrelated portfolio files.

## Longer-term playable games

The approved direction is to let players play weekly games with their career roster as well as simulate them. Development is staged through coach mode, a standalone 2D playable-drive prototype, then full career integration. This is future work; the current release remains a management simulation. See the [playable-games roadmap](docs/playable-games-roadmap.md) for dependencies and release gates.

For browser regression checks, run `npm run build:pages`, serve `dist/pages` locally, then run `FRONT_URL=http://localhost:4195/ python scripts/check-confirmation.py` and `python scripts/check-player-flow.py --url http://localhost:4195/`. The confirmation check covers delayed actions, duplicate submission, Escape during a pending action and recoverable async failures. The career flow covers negotiation, drafting, a full season, rollover, backup restoration and mobile layouts.

GitHub’s Project checks workflow runs the full static career and asynchronous failure-recovery browser journeys after the unit checks on the public repository. These checks use a local server and simulated careers, with no backend account or paid API. Browser scripts accept CHROMIUM_PATH when the browser executable is installed elsewhere. The public portfolio copy is still prepared and published through the documented release command.

## Coaching prototype

More tools > Coaching practice opens an original, single-drive play-calling sandbox. Choose runs, quick passes, deep passes, punts or field goals while tracking downs, distance, field position and a simplified clock. Balanced practice squads are used; career roster attributes and weekly results are not connected. Extra points, penalties, timeouts and the opponent’s possession are outside this first prototype. Outcomes use original uncalibrated probabilities, rather than real NFL predictions.

Practice stores its seed and calls in this tab’s session storage and reconstructs the drive when you reopen Practice drive after a reload. Unreadable or incompatible practice saves now show a recovery notice; blocked browser storage warns that progress cannot survive reload. Restarting returns keyboard focus to the drive status. It does not change the career. Node tests cover deterministic replay, scoring boundaries, first downs, fourth downs and 1,500 play-call sequences. The browser regression `python scripts/check-drive.py` verifies navigation, recovery, restart, career isolation and responsive layout. This is an early step toward the [playable-games roadmap](docs/playable-games-roadmap.md), not full playable weekly games.

### Two-team coaching scrimmage

More tools > Coaching practice > Full scrimmage runs four quarters with balanced practice squads. Call home offense and advance the rule-based opponent one play at a time; there are no running timers between actions. Choose two-minute or fifteen-minute quarters when starting a new game. Possession, scoring, quarter breaks, halftime and the final play are handled by the shared deterministic game state. A tied game remains tied.

The scrimmage has its own per-tab seed/call replay and survives reload independently of one-drive practice. It does not use the career roster, simulate injuries or resolve a scheduled week. Rules deliberately omit extra points, penalties, timeouts, returns and overtime. Scoring kickoffs and safety free kicks restart at the receiving 25; missed field goals use the kick spot with a minimum receiving start at the 20. Original outcome probabilities are uncalibrated, and the opponent is a transparent down/score/clock policy rather than a trained model. Bump or migrate the scrimmage replay version if shared drive probabilities or clock rules change.

`node --test tests/coach-game.test.cjs` covers complete short and full-length games, replay, possession changes, scoring at zero and invalid histories. `FRONT_URL=http://localhost:4195/ python scripts/check-coach-game.py` exercises a full game, reload, timing modes, independent practice saves, storage failures and career isolation. Weekly career results and direct player controls remain later stages.

The one-drive interface also tolerates an older cached entry page that does not list the newer scrimmage modules. VM and browser checks cover rendering and calling a play in that mixed-release case; refreshing the entry page exposes the full scrimmage.

New full scrimmages include balanced, run-focused and pass-focused defensive choices on away possessions. Each approach trades run coverage for pass coverage; the play log records the choice and reload replays it exactly. The opponent selects its defensive approach by distance to the first down. These are original, uncalibrated practice mechanics. Existing version-one scrimmages retain their original rules until explicitly restarted. Career and one-drive saves are unchanged.

Version-two scrimmages also show replay-derived offensive play counts, net yards, first downs, turnovers and third-down conversions. Final games open this summary automatically; older games do not invent unavailable stats.

Scrimmage backup downloads a small JSON replay of its seed, rules, quarter length and calls. Restore validates and reconstructs the game, ignores supplied totals, confirms replacement, and preserves career saves. Both original and defensive-choice rules are supported; oversized or incompatible files are rejected.

Roster coaching practice now offers **Current roster against another club** when starting a new full scrimmage. It snapshots selected position slots from both clubs, never salary or contract terms. Run/pass attacks, defenses and kicker inputs affect bounded original practice rules. Missing slots use 42; estimated and projected ratings remain labelled. Snapshots stay fixed through roster changes, reload and replay backup. Version-one and version-two balanced games keep their existing rules. This does not resolve a scheduled career week. Run `FRONT_URL=http://localhost:4215/ python scripts/check-coach-rosters.py` against the built frontend.

Season advancement now uses a versioned request for the current year, club, week and fixtures. Old requests cannot advance another week. The next-week controls wait for persistence; results and standings are prepared only after fixture, record and matchup validation, preventing partial game updates from invalid fixtures, records or estimates. Saved historical games and standings are also checked for missing, repeated or inconsistent results. A checked fixture preserves the previous deterministic opening-week outcomes. `FRONT_URL=http://localhost:4195/ python scripts/check-week-resolution.py` covers pending writes, stale actions and reload. This is the request foundation for later coached career games, not their integration.

Current UI priority: make the first visit and main navigation clear before adding more game mechanics. The club picker groups teams directly, search names what it accepts, headers stay in normal page flow, and optional tools and career-file actions have a dedicated page rather than dropdown and footer clutter.
