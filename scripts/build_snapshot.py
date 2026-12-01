"""Rebuild frozen public results and roster snapshot, using no games after cutoff."""
import urllib.request,csv,json,io,collections
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; CUTOFF='2026-11-13'
u='https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv'
rows=list(csv.DictReader(io.StringIO(urllib.request.urlopen(u).read().decode())))
done=[r for r in rows if r['season']=='2026' and r['game_type']=='REG' and r['home_score'] and r['gameday']<CUTOFF]
ratings=collections.defaultdict(lambda:1500.);stats=collections.defaultdict(lambda:dict(wins=0,losses=0,ties=0,pf=0,pa=0,games=0))
for r in sorted(done,key=lambda x:(x['gameday'],x['game_id'])):
 h,a=r['home_team'],r['away_team'];hs,aws=int(r['home_score']),int(r['away_score']);adv=0 if r['location']=='Neutral' else 55
 p=1/(1+10**((ratings[a]-ratings[h]-adv)/400));res=1 if hs>aws else .5 if hs==aws else 0
 change=20*(res-p);ratings[h]+=change;ratings[a]-=change
 for t,pf,pa in [(h,hs,aws),(a,aws,hs)]:
  s=stats[t];s['games']+=1;s['pf']+=pf;s['pa']+=pa;s['wins']+=pf>pa;s['losses']+=pf<pa;s['ties']+=pf==pa
future=[]
for r in rows:
 if r['season']=='2026' and r['game_type']=='REG' and 'IND' in (r['home_team'],r['away_team']) and r['gameday']>=CUTOFF:
  home=r['home_team']=='IND';opp=r['away_team'] if home else r['home_team'];adv=55 if home else -55
  p=1/(1+10**((ratings[opp]-ratings['IND']-adv)/400));future.append(dict(week=int(r['week']),opponent=opp,home=home,p=round(p,5)))
data=dict(asOf='2026-11-12',source=u,gamesUsed=len(done),colts=stats['IND'],elo=round(ratings['IND'],2),remaining=future,league=dict(stats))
(ROOT/'public/snapshot.json').write_text(json.dumps(data,indent=2))
# Roster source is a mutable 2026 snapshot, not a historical date guarantee.
u='https://github.com/nflverse/nflverse-data/releases/download/rosters/roster_2026.csv'
r=list(csv.DictReader(io.StringIO(urllib.request.urlopen(u).read().decode())))
seen={}
for x in r:
 if x['full_name'] and x['gsis_id'] and x['gsis_id']!='NA': seen[x['gsis_id']]={'id':x['gsis_id'],'name':x['full_name'],'team':x['team'],'pos':x['position']}
(ROOT/'public/players.json').write_text(json.dumps(sorted(seen.values(),key=lambda x:x['name'])))
print(len(done),'completed games;',len(future),'remaining Colts games;',len(seen),'roster profiles')
