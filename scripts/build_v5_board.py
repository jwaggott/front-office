"""Factual ranks/names only from a credited scouting board; no scouting prose or proprietary grades."""
import re,json,html,urllib.request,concurrent.futures
from pathlib import Path
URL='https://abc7chicago.com/post/2027-nfl-draft-rankings-jordan-reids-top-50-prospects-scouting-reports/19895868/'
cache=Path('.research/draft-board.html')
if not cache.exists():
 cache.parent.mkdir(parents=True,exist_ok=True);cache.write_text(urllib.request.urlopen(URL,timeout=30).read().decode())
s=cache.read_text()
clean=lambda s:html.unescape(re.sub('<[^>]+>','',s)).strip()
key=lambda s:re.sub('[^a-z0-9]','',s.lower()).replace('iii','').replace('jr','')
d=json.load(open('public/prospects.json'));players=d['players'];by={key(p['name']):p for p in players}
links={clean(n):i for i,n in re.findall(r'href="[^"]*/college-football/player/_/id/(\d+)/[^"]*"[^>]*>(.*?)</a>',s,re.S)}
ranked=[]
for h in re.findall(r'<h[23][^>]*>(.*?)</h[23]>',s,re.S):
 m=re.match(r'^(\d+)\.\s+(.+?),\s*(QB|RB|WR|TE|Edge|DT|OT|C|G|S|CB|LB),\s*(.+)$',clean(h))
 if not m or not 1<=int(m[1])<=50:continue
 rank,name,pos,school=int(m[1]),m[2],m[3].upper(),m[4].rstrip('*');p=by.get(key(name))
 if not p:
  p=dict(id=re.sub('[^a-z0-9]','',name.lower()),name=name,position=pos,school=school);players.append(p);by[key(name)]=p
 p.update(boardRank=rank,rankSource=URL,rankAuthor='Jordan Reid / ESPN, syndicated by ABC7',rankDate='2026-11-12',espnId=links.get(name));ranked.append(p)
assert len(ranked)==50,(len(ranked),'Source changed')
# Projection is an in-house mapping of published draft rank, not an observed NFL grade.
# All prospects use the visible 0–100 scale, with explicit projected status and wider uncertainty.
for p in players:
 rank=p.get('boardRank');p.update(projectedGPI=round(76-.40*(rank-1),1) if rank else 43.0,uncertainty=12 if rank else 20,scoreBasis='Scouting-rank projection; not measured NFL production' if rank else 'Watchlist-only conservative placeholder; insufficient scouting evidence',evidence='ranked' if rank else 'watchlist',draftPriority=rank if rank else 100)
# Store only raw public season totals if this optional endpoint is available; failed responses stay missing.
def stats(p):
 if not p.get('espnId'):return
 u=f"https://site.web.api.espn.com/apis/common/v3/sports/football/college-football/athletes/{p['espnId']}/stats?season=2026"
 try:
  raw=json.load(urllib.request.urlopen(u,timeout=6));categories=[]
  for c in raw.get('categories',[]):
   row=next((x for x in c.get('statistics',c.get('stats',[])) if str(x.get('season',{}).get('year',''))=='2026'),None)
   if row:categories.append(dict(name=c.get('displayName',c.get('name')),labels=c.get('displayNames',c.get('labels',[])),values=row.get('stats',[])))
  if categories:p['collegeStats']=categories;p['collegeSource']=u
 except Exception:pass
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:list(pool.map(stats,ranked))
d.update(players=players,boardSource=URL,boardAuthor='Jordan Reid / ESPN via ABC7',boardDate='2026-11-12',projectionMethod='Ranked prospects: 76 − 0.4 × (rank − 1), ±12. Watchlist-only: 43 ±20. These are provisional NFL projections, not college/NFL production equivalence. Unknowns sort after ranked prospects; CPU choices prioritize rank with limited need adjustment.')
Path('public/prospects.json').write_text(json.dumps(d,indent=2));print('Ranked',len(ranked),'class',len(players),'with season totals',sum(bool(p.get('collegeStats')) for p in players))
