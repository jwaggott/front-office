"""Explainable, position-specific public stat snapshot. No salary enters performance grades."""
import csv,io,json,urllib.request,gzip,collections,datetime,math,concurrent.futures
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];CACHE=ROOT/'.research';CACHE.mkdir(exist_ok=True)
BASE='https://github.com/nflverse/nflverse-data/releases/download/'
FILES=[]
for year in [2025,2026]:
 for tag,name in [('stats_player',f'stats_player_week_{year}.csv.gz'),('pfr_advstats',f'advstats_week_def_{year}.csv.gz'),('snap_counts',f'snap_counts_{year}.csv.gz')]:FILES.append((tag,name))
FILES.append(('rosters','roster_2026.csv'))
def download(item):
 tag,name=item;p=CACHE/name
 if not p.exists():p.write_bytes(urllib.request.urlopen(BASE+tag+'/'+name,timeout=55).read())
 b=p.read_bytes();b=gzip.decompress(b) if name.endswith('.gz') else b
 return name,list(csv.DictReader(io.StringIO(b.decode())))
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:raw=dict(ex.map(download,FILES))
rosters=raw['roster_2026.csv'];meta={r['gsis_id']:r for r in rosters if r['gsis_id'] not in ['', 'NA']}
pfr={r['pfr_id']:r['gsis_id'] for r in rosters if r.get('pfr_id') not in ['', 'NA',None]}
def num(x):
 try:return float(x) if x not in ['', 'NA',None] else 0.
 except:return 0.
def include(r,year):return r.get('season_type',r.get('game_type','REG'))=='REG' and (year==2025 or num(r.get('week'))<=9)
D=collections.defaultdict(lambda:dict(vals=collections.defaultdict(float),current=collections.defaultdict(float),years=set(),games=set(),position=None,advSeen=False,box={},snapWeeks={}))
# Unified stats use NFL GSIS IDs; advanced/snap rows join with roster PFR cross-reference.
for year in [2025,2026]:
 weight=.35 if year==2025 else 1.
 for r in raw[f'stats_player_week_{year}.csv.gz']:
  if not include(r,year) or r['player_id'] not in meta:continue
  d=D[r['player_id']];d['box'][(year,r['week'])]=r;d['position']=r['position'];d['years'].add(year);d['games'].add((year,r.get('game_id')))
  for k,v in r.items():
   if k in ['season','week','player_id','game_id']:continue
   if k=='passing_cpoe':d['vals']['cpoe_sum']+=num(v)*num(r['attempts'])*weight;d['vals']['cpoe_att']+=num(r['attempts'])*weight
   else:d['vals'][k]+=num(v)*weight
   if year==2026:d['current'][k]+=num(v)
 for r in raw[f'snap_counts_{year}.csv.gz']:
  if not include(r,year):continue
  gid=pfr.get(r['pfr_player_id'])
  if not gid:continue
  d=D[gid];d['snapWeeks'][(year,r['week'])]=num(r['defense_snaps']);d['years'].add(year)
  if not d['position'] or d['position'] in ['DL','DB','OL']:d['position']=r['position']
  for k in ['offense_snaps','defense_snaps','st_snaps']:d['vals'][k]+=num(r[k])*weight;d['current'][k]+=num(r[k]) if year==2026 else 0
 for r in raw[f'advstats_week_def_{year}.csv.gz']:
  if not include(r,year):continue
  gid=pfr.get(r['pfr_player_id'])
  if not gid:continue
  d=D[gid];d['advSeen']=True
  exposure=d['snapWeeks'].get((year,r['week']),0);d['vals']['adv_defense_snaps']+=exposure*weight
  if year==2026:d['current']['adv_defense_snaps']+=exposure
  box=d['box'].get((year,r['week']),{})
  for key in ['def_tackles_for_loss','def_pass_defended','def_interceptions']:d['vals']['matched_'+key]+=num(box.get(key))*weight
  for k in ['def_targets','def_completions_allowed','def_yards_allowed','def_receiving_td_allowed','def_times_blitzed','def_times_hurried','def_times_hitqb','def_pressures','def_sacks','def_tackles_combined','def_missed_tackles']:
   d['vals']['adv_'+k]+=num(r.get(k))*weight;d['current']['adv_'+k]+=num(r.get(k)) if year==2026 else 0

def position(p):
 if p in ['QB','RB','WR','TE','K','P']:return p
 if p in ['FB','HB']:return 'RB'
 if p in ['T','G','C','OL','OT','OG','LT','RT','LG','RG']:return 'OL'
 if p in ['DE','EDGE','OLB']:return 'EDGE'
 if p in ['DT','NT','DL']:return 'IDL'
 if p in ['LB','ILB','MLB']:return 'LB'
 if p=='CB':return 'CB'
 if p in ['S','FS','SS','DB','SAF']:return 'S'
 return 'ST'
# label, value, weight, inverse (lower is better), denominator. We never fabricate unavailable measures.
def metrics(d,pos):
 v=d['vals'];
 if pos in ['EDGE','IDL','LB','CB','S'] and not d['advSeen']:return [],0,250
 rate=lambda a,b:v[a]/v[b] if v[b]>0 else None
 items=[];sample=0;shrink=100
 if pos=='QB':
  drop=v['attempts']+v['sacks_suffered'];sample=drop;shrink=200
  if drop>0:items=[('EPA / dropback',v['passing_epa']/drop,.45,False),('Completion above expected',rate('cpoe_sum','cpoe_att'),.25,False),('Interceptions / attempt',rate('passing_interceptions','attempts'),.2,True),('Sacks / dropback',v['sacks_suffered']/drop,.1,True)]
 elif pos in ['WR','TE']:
  sample=v['targets'];shrink=50
  if sample>0:items=[('EPA / target',rate('receiving_epa','targets'),.4,False),('Yards / target',rate('receiving_yards','targets'),.3,False),('First downs / target',rate('receiving_first_downs','targets'),.2,False),('Receptions / target',rate('receptions','targets'),.1,False)]
 elif pos=='RB':
  sample=v['carries'];shrink=100
  if sample>0:items=[('Rush EPA / carry',rate('rushing_epa','carries'),.45,False),('First downs / carry',rate('rushing_first_downs','carries'),.25,False),('Yards / carry',rate('rushing_yards','carries'),.2,False),('Lost fumbles / carry',rate('rushing_fumbles_lost','carries'),.1,True)]
 elif pos in ['EDGE','IDL']:
  sample=v['adv_defense_snaps'];shrink=250
  if sample>0:items=[('Pressures / defensive snap',v['adv_def_pressures']/sample,.5,False),('Sacks / defensive snap',v['adv_def_sacks']/sample,.25,False),('Tackles for loss / defensive snap',v['matched_def_tackles_for_loss']/sample,.25,False)]
 elif pos=='LB':
  sample=v['adv_defense_snaps'];shrink=250
  if sample>0:items=[('Missed tackle share',v['adv_def_missed_tackles']/(v['adv_def_tackles_combined']+v['adv_def_missed_tackles']) if v['adv_def_tackles_combined']+v['adv_def_missed_tackles'] else None,.35,True),('Pressures / defensive snap',v['adv_def_pressures']/sample,.25,False),('Tackles for loss / defensive snap',v['matched_def_tackles_for_loss']/sample,.2,False),('Yards allowed / coverage target',rate('adv_def_yards_allowed','adv_def_targets') if v['adv_def_targets']>=10 else None,.2,True)]
 elif pos in ['CB','S']:
  sample=v['adv_def_targets'];shrink=35
  if sample>=5:items=[('Yards allowed / coverage target',rate('adv_def_yards_allowed','adv_def_targets'),.4,True),('Completions allowed / target',rate('adv_def_completions_allowed','adv_def_targets'),.3,True),('Pass defenses + INT / target',(v['matched_def_pass_defended']+v['matched_def_interceptions'])/sample,.2,False),('TD allowed / target',rate('adv_def_receiving_td_allowed','adv_def_targets'),.1,True)]
 elif pos=='K':
  sample=v['fg_att'];shrink=15
  if sample>0:items=[('Field goals made / attempt',rate('fg_made','fg_att'),.7,False),('Long field goals made / attempt',(v['fg_made_50_59']+v['fg_made_60_'])/(v['fg_att']) if v['fg_att'] else None,.3,False)]
 elif pos=='P':
  sample=v['pt_att'];shrink=35
  if sample>0:items=[('Net yards / punt',rate('pt_net_yards','pt_att'),.65,False),('Inside-20 share',rate('pt_inside_20','pt_att'),.35,False)]
 return [x for x in items if x[1] is not None],sample,shrink
profiles={};pools=collections.defaultdict(list)
for gid,m in meta.items():
 d=D[gid];pos=position(d['position'] or m.get('position',''));
 if pos=='LB' and d['vals']['defense_snaps']>100 and d['vals']['adv_def_pressures']/d['vals']['defense_snaps']>.055:pos='EDGE'
 items,sample,shrink=metrics(d,pos)
 try:age=round((datetime.date(2026,11,12)-datetime.date.fromisoformat(m['birth_date'])).days/365.25,1)
 except:age=None
 r=dict(id=gid,name=m['full_name'],team=m['team'],position=pos,age=age,score=None,confidence=0,sample=round(sample,1),sample2026=round(d['current'].get('attempts',0)+d['current'].get('sacks_suffered',0) if pos=='QB' else d['current'].get('targets',0) if pos in ['WR','TE'] else d['current'].get('carries',0) if pos=='RB' else d['current'].get('adv_def_targets',0) if pos in ['CB','S'] else d['current'].get('adv_defense_snaps',0) if pos in ['EDGE','IDL','LB'] else d['current'].get('fg_att',0) if pos=='K' else d['current'].get('pt_att',0),1),seasons=sorted(d['years']),components=[],coverage='No usable position-specific observations' if pos!='OL' else 'No individual blocking data: not rated',_items=items,_shrink=shrink)
 profiles[gid]=r
 if items and sample>0:pools[pos].append(r)
for pos,group in pools.items():
 eligible=[r for r in group if r['sample']>=max(5,r['_shrink']*.15)]
 for r in group:
  if r not in eligible or len(eligible)<8:continue
  components=[]
  for label,val,weight,inverse in r['_items']:
   vals=sorted(v for q in eligible for l,v,w,inv in q['_items'] if l==label)
   if not vals:continue
   pct=(sum(v<val for v in vals)+.5*sum(v==val for v in vals))/len(vals)*100
   pct=100-pct if inverse else pct
   components.append(dict(label=label,value=round(val,4),percentile=round(pct,1),weight=weight,lowerBetter=inverse))
  denom=sum(x['weight'] for x in components)
  if denom<=0:continue
  rawscore=sum(x['percentile']*x['weight'] for x in components)/denom
  reliability=r['sample']/(r['sample']+r['_shrink'])
  # A prior-only profile is useful but must not masquerade as recent observation.
  if r['sample2026']==0:reliability*=.65
  r.update(score=round(50+reliability*(rawscore-50),1),confidence=round(reliability,3),components=components,rawPercentile=round(rawscore,1),peerCount=len(eligible),coverage='Partial public-stat composite; not a film or PFF grade')
for r in profiles.values():r.pop('_items',None);r.pop('_shrink',None)
output=dict(asOf='2026-11-12',cutoff='2026 week 9; 2025 regular season weighted 0.35',sources=[BASE+t+'/'+n for t,n in FILES],profiles=profiles,method='Rate metrics -> within-position percentiles -> weighted composite -> shrink toward 50 by sample/(sample+prior). Cost excluded. Weights and priors are unvalidated modeling choices. Defensive snap rates are not pass-rush opportunities; coverage is partial; OL is not rated.')
(ROOT/'public/analytics.json').write_text(json.dumps(output,separators=(',',':')))
print('Profiles',len(profiles),'rated',sum(r['score'] is not None for r in profiles.values()),'by group',collections.Counter(r['position'] for r in profiles.values() if r['score'] is not None),flush=True)
for name in ['Jonathan Taylor','Trey McBride','Jessie Bates','Justin Jefferson']:
 print([(r['name'],r['position'],r['score'],r['confidence']) for r in profiles.values() if name.lower() in r['name'].lower()],flush=True)
