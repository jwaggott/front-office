# Front Office league refresh

This public Site supports an authorized, allowlisted POST /api/league/refresh and a public GET /api/league readback. Runtime data persists in D1 league_cache; routine runs do not rebuild or republish source.

The Site owner obtains the current siwc_bypass_bearer_token through native Sites get_site. Send it only to this exact owned origin https://front-office-colts-lab.singlecookie4.chatgpt.site as both OAI-Sites-Authorization: Bearer <token> and X-Front-Office-Refresh-Key: <token>. The latter is matched against the secret LEAGUE_REFRESH_KEY configured at authoring. Never print/save tokens. If service access rotates and authorization fails, report that configuration must be renewed; do not weaken access controls or expose the writer publicly.

A verified caller can use scripts/refresh-league.mjs, passing JSON {url, token} on hidden stdin. Future cloud tasks may make the same authenticated HTTP requests directly using a supported execution tool. Do not send source/account credentials to any external data provider.

The writer fetches only these fixed sources: nflverse roster_2026.csv; nflverse stats_player_week_2026.csv.gz and stats_player_week_2025.csv.gz; nfldata games.csv. It does not collect OTC, ESPN draft boards, Senior Bowl compilations, PFR advanced statistics, injury reports or paywalled data. Source-specific status and timestamps are recorded. Sources update at their own cadence, and successful checking is not a claim of instantaneous news coverage. Invalid, incomplete or older records are rejected. Last usable data is preserved on failure.

Read back checkedAt, status and sources after POST. Updated means all feeds were fetched and usable; partial/unavailable must be reported accurately, not called a complete refresh. A recently-checked 202 protects a 25-minute update lock; read existing state instead of retrying. Never manufacture source contents or freshness. A valid run can end with unavailable sources and an accurately persisted failure status.

New careers use the available refreshed snapshot and regenerate original scenario salaries/availability. Existing careers retain their initial reference record, profile evidence, league ownership and career decisions. Recommendations change after simulated actions; real-world refreshes do not retroactively undo those actions.
