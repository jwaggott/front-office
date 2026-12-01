"""Capture public OTC contract rows. No paid grades or private data."""
import urllib.request,re,json,html,concurrent.futures
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
TEAMS=dict(ARI='arizona-cardinals',ATL='atlanta-falcons',BAL='baltimore-ravens',BUF='buffalo-bills',CAR='carolina-panthers',CHI='chicago-bears',CIN='cincinnati-bengals',CLE='cleveland-browns',DAL='dallas-cowboys',DEN='denver-broncos',DET='detroit-lions',GB='green-bay-packers',HOU='houston-texans',IND='indianapolis-colts',JAX='jacksonville-jaguars',KC='kansas-city-chiefs',LA='los-angeles-rams',LAC='los-angeles-chargers',LV='las-vegas-raiders',MIA='miami-dolphins',MIN='minnesota-vikings',NE='new-england-patriots',NO='new-orleans-saints',NYG='new-york-giants',NYJ='new-york-jets',PHI='philadelphia-eagles',PIT='pittsburgh-steelers',SEA='seattle-seahawks',SF='san-francisco-49ers',TB='tampa-bay-buccaneers',TEN='tennessee-titans',WAS='washington-commanders')
def clean(s):return html.unescape(re.sub('<[^>]+>','',s)).strip()
def money(s):
 s=clean(s);return -float(re.sub('[^0-9.]','',s) or 0) if '(' in s else float(re.sub('[^0-9.]','',s) or 0)
def get(item):
 team,slug=item;url='https://overthecap.com/salary-cap/'+slug;s=urllib.request.urlopen(url,timeout=25).read().decode();out={}
 for year in [2026,2027,2028]:
  part=re.split('id="y'+str(year)+'"',s)
  if len(part)<2:continue
  section=re.split('id="y20',part[1])[0]; table=re.search('<tbody>(.*?)</tbody>',section,re.S)
  if not table:continue
  for row in re.findall('<tr[^>]*>(.*?)</tr>',table[1],re.S):
   cells=re.findall('<td[^>]*>(.*?)</td>',row,re.S)
   if len(cells)<15 or 'player-information' not in row:continue
   name=clean(cells[0]);link=re.search('href="([^"]+)"',cells[0]); vals=[]
   try:
    vals=[money(cells[i]) for i in [1,4,5,6,7]];cap=money(cells[11]);cut=re.search('class="cut"[^>]*>(.*?)</div>',cells[14],re.S)
    rec=out.setdefault(name,dict(name=name,team=team,source=url,playerUrl='https://overthecap.com'+link[1] if link else url,years={}))
    rec['years'][str(year)]={'cap':cap,'incomingEstimate':sum(vals),'baseSalary':money(cells[1]),'cutSavings':money(cut[1]) if cut else None}
   except ValueError:continue
 return list(out.values())
allrows=[];errors=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
 jobs={ex.submit(get,item):item[0] for item in TEAMS.items()}
 for job in concurrent.futures.as_completed(jobs):
  try:allrows+=job.result()
  except Exception as e:errors.append([jobs[job],str(e)])
(ROOT/'public/contracts.json').write_text(json.dumps({'asOf':'2026-11-12','teams':TEAMS,'players':allrows,'errors':errors},indent=2))
print('Captured',len(allrows),'player contract profiles; errors:',errors)
print([x for x in allrows if x['name']=='Justin Jefferson'])
