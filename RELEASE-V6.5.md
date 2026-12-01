# Front Office V6.5 release review

Addresses the November 22 audit against public version 13.

## Implemented

- Franchise logos, exact-identity official NFL headshots with initials fallback, compact player cards, franchise search/division filters, and a clearer office with the decision/checklist before optional context.
- Twelve-result pages for free agency, Moneyball and draft; controls at the start; 337 CSS-pixel mobile reflow tested across roster, lab, trades, draft, agents and season.
- Consistent acquisition-price filters/value arithmetic, exact contract defaults, disabled over-budget presets, visible rookie costs and inline form recovery.
- Unpaid guarantees carried into future years and accelerated on departure; releases return players to the market; restricted-rights decline updates market ownership/status and transaction records.
- Equal user/CPU starting allowances, projected-slot pick prices, actionable role/evidence-aware recommendations and strategy-specific planning guidance.
- Shared season-dependent schedules: 17 games across 18 weeks, divisional home/away, 8–9 home games, common Week 10 bye. Fictional classes vary archetype, school, uncertainty and realized projection.
- One league day for trade and agent replies, bounded offer deadlines and suggested pick counters where a supported package exists.
- Revision-checked IndexedDB writes prevent a stale current-version tab replacing a newer career. Navigation does not rewrite unchanged state. Career backups deduplicate repeated snapshots; five alternatives round-trip exactly.
- Current career results guide subsequent planning. Reports preserve baseline outcomes, future commitments and decision journals; exports retain reasoning and alternatives.
- Browser Back/team-room URLs, dialog return to comparison, focus retention, selected-state semantics, disclosures, creator credit and a concrete illustrative LinkedIn share image.
- Bundled and refreshed contracts share the same scenario generator. Feed observation time is separate from refresh time; older feed observations are rejected.

## Verification

`node --test tests/*.cjs tests/*.mjs`: 14 test files, all pass. Includes all 32 franchises through retention, draft, 17 games, annual report and rollover; finance, schedule, feedback privacy, portability, concurrency and release regression checks. V2/V3 browser tests for unshipped pages are archived with an explanation under tests/legacy; current engine tests use scenario invariants rather than obsolete real-contract prices.

Manual Chrome QA: franchise selection, comparison drill-down/return, exact offer preload, invalid offer recovery without closing the form, agent reply/signing, rights declines, draft, delegation, final-review gates, entire season, report, mobile navigation, pagination and six departments at 337 CSS pixels without document overflow.

## Explicit boundaries

This remains an educational public beta: salaries/rights, pick projections, fictional prospects and outcomes are model assumptions. No real NFL cap/legal certification, playoff simulation, causal individual-contract wins or full assistive-technology certification is claimed. Native iPhone Safari, LinkedIn's in-app browser and LinkedIn's cached card were not directly available for testing. The existing public address is retained to avoid breaking earlier links; the share card metadata and title identify the 32-team edition. Historical careers retain their pinned evidence and fictional classes.
