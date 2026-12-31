# Playable weekly games


This is an approved extension to the roadmap. Finish the dependable manager experience first. A polished playable football game is a substantial additional phase, rather than a requirement squeezed into the original six-month schedule.

### Stage 1 — Coach a live game

- Add a drive-by-drive game state with possession, clock, downs, distance, field position and score.
- Choose offensive calls, defensive approaches, substitutions and fourth-down decisions.
- Keep a simulate option for each game. Store a resolved weekly result once, regardless of how it was played.
- Use the same roster and fatigue inputs for both paths. Make the influence of player attributes explainable.
- Save at safe stoppages and resume without repeating a play or awarding the result twice.

**Release gate.** A full game can be coached, paused, restored and completed. Its result advances the existing season exactly once. Clock, possession, scoring and end-of-game rules pass deterministic tests.

### Stage 2 — Prototype playable drives

- Use an original 2D top-down visual style with readable players and field markings.
- Prototype passing, running, tackling and defending with keyboard and touch controls.
- Start with one small practice field outside career mode. Tune responsiveness before adding teams and presentation.
- Provide pause, remappable controls, reduced motion and independent effects volume.
- Test on ordinary phones and laptops without a paid service or game engine requirement.

**Release gate.** New players can complete a drive with either input method, understand the outcome and choose to try again. Performance and control usability are measured before career integration.

### Stage 3 — Integrate full weekly games

- Let each scheduled week offer Play, Coach or Simulate.
- Connect roster selection, substitutions, player attributes and fatigue to gameplay. Add injuries only after the shared rules are stable and clear.
- Use a shared season-result contract so standings, reports, saved careers and annual rollover work with all three modes.
- Add original optional effects, readable score and clock displays, brief replays or summaries, and meaningful difficulty settings.
- Verify that restarting, reloading or changing modes cannot duplicate rewards or advance a week twice.

**Release gate.** A career supports mixed played and simulated weeks through a full season and rollover, with backward-compatible saves and responsive mobile controls.

Recruiter evidence should include a short playable demonstration, the game-state design, deterministic rule tests, measured performance and a concrete account of changes made after playtesting. Public presentation should describe implemented mechanics accurately.


## First implementation checkpoint

A separate Practice drive prototype now implements run/pass/punt/kick decisions, downs and first downs, field position, a simplified two-minute clock, terminal drive outcomes and deterministic session recovery. It uses balanced practice squads with no career mutation. Its purpose is to test the decision loop before adding a full opponent, shared game clock, weekly-result persistence or roster-dependent play.

The next coach-mode step is a complete two-team game-state contract and rules coverage, followed by controlled integration that resolves a scheduled week once. Direct player controls remain a later stage.

The practice seed/call replay is tied to its versioned rules. Bump or migrate that version when changing outcome probabilities or clock rules; do not silently replay an old stored drive under a different model. This prototype does not justify a calibrated win prediction or player-specific causal claim.

## Two-team scrimmage checkpoint

A separate four-quarter coach-mode scrimmage now builds on the original drive rules. Home offense is controlled by the player; a deterministic opponent policy chooses away calls. Possession changes, first/third-quarter carryover, halftime receiving, scoring on the final play and tied finals are handled by an immutable event-replay engine. Two-minute and fifteen-minute quarter modes share the rules. Per-tab recovery reconstructs the game from its seed, timing mode and calls, preserving one-drive practice and career saves independently.

This remains a balanced-squad practice game. The next integration gate is a roster-aware shared game-input/result contract that can resolve a scheduled week once across coach and simulate paths, including stale-tab and reload tests. No current career game is replaced by this scrimmage. Extra points, penalties, timeouts, returns, injuries and overtime remain explicit limitations; direct movement, passing and tackling controls are still Stage 2 work.

## Defensive decisions checkpoint

New scrimmages use version-two replay records containing both offensive calls and defensive approaches. Home defense can choose balanced, run focus or pass focus; the away defense uses down-and-distance information. Run focus reduces rushing gains by one yard while making completions easier. Pass focus adds one rushing yard while reducing completion chances and increasing sacks. Original version-one games replay their string call histories with balanced defense, preserving previously saved outcomes. Tests cover both formats, explicit tradeoffs, complete games and career isolation. This remains practice: roster input and scheduled-week result integration are still the next substantial gate.

## Portable practice checkpoint

Scrimmages can export and restore a bounded, versioned replay backup independently of career saves. Both rules versions are reconstructed from seed and calls; saved scores and statistics are not trusted. The browser checks exercise round-trip restoration, invalid files, replacement and career isolation. Weekly-result integration remains a separate gate.

## Roster-input checkpoint

Optional version-three scrimmages capture a detached, bounded snapshot of 26 position slots from the current and selected opponent roster. Selection uses existing scores with a 42 fallback for missing slots, not salaries. Practice attacks and defenses are weighted original game inputs, not calibrated forecasts or measured-skill claims. Matchup differences affect rushing gains, pass completions, sacks and kicks within explicit bounds. Derived ratings are recomputed from whitelisted player inputs during replay restoration. Previous balanced rules remain supported. Tests cover roster selection, missing/estimated inputs, immutability, canonical backups, matchup effects, complete games, real club browser flow and career isolation.

The next integration gate remains a shared scheduled-game result contract with exactly-once week resolution, including reload and stale-tab checks. Direct player controls remain a later prototype.

## Scheduled-week request checkpoint

The existing simulate path now consumes a year/club/week/fixture request, rejects stale requests, and validates all fixtures, records and estimates before committing a week. UI actions carry the request and wait for the saved result. Existing deterministic game outcomes, byes and annual reports remain unchanged. Regression coverage includes the previous release’s first-week fixture, duplicate requests, late invalid fixtures and partial-update prevention. The shared coached-result path, score/tie rules and safe weekly resume still remain to be implemented.
