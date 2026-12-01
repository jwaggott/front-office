"""Build the roster snapshot from nflverse's rosters/roster_2026.csv release.
Run from the project root with the uncompressed season CSV as the sole argument.
Regenerate bundled scenario contracts with scripts/build-scenario-inputs.cjs.
"""
import csv
import json
import sys
from pathlib import Path

players = {}
with open(sys.argv[1], newline="") as source:
    for r in csv.DictReader(source):
        if r["gsis_id"] in ("", "NA") or r["team"] in ("", "FA", "NA"):
            continue
        player = dict(id=r["gsis_id"], name=r["full_name"], team=r["team"],
                      pos=r["position"], depthPosition=r["depth_chart_position"],
                      rosterStatus=r["status"], rosterObservationWeek=int(r["week"] or 0),
                      draftSlot=int(r["draft_number"]) if r["draft_number"].isdigit() else None,
                      experience=int(r["years_exp"]) if r["years_exp"].isdigit() else 0)
        old = players.get(player["id"])
        if not old or old["rosterObservationWeek"] <= player["rosterObservationWeek"]:
            players[player["id"]] = player
Path("public/players.json").write_text(json.dumps(sorted(players.values(),key=lambda p:p["name"]),separators=(",",":")))
