"""Enrich unchanged contract anchors; verify a bounded, explicit 2027 FA shortlist."""
import urllib.request,re,json,html,concurrent.futures,datetime
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];path=ROOT/'public/contracts.json';data=json.loads(path.read_text());profiles=json.loads((ROOT/'public/analytics.json').read_text())['profiles']
def norm(s):
 s=re.sub(r'\s+(?:III|II|IV|Jr\.?|Sr\.?)$','',s,flags=re.I);s=re.sub('[^a-z0-9]','',s.lower());return {'cambynum':'camrynbynum','ahmadgardner':'saucegardner','andrewogletree':'drewogletree','jttuimoloau':'jaylahntuimoloau'}.get(s,s)
def plain(s):return html.unescape(re.sub('<[^>]*>',' ',s))
def cash(s):
 s=plain(s).strip();return (-1 if '(' in s else 1)*float(re.sub('[^0-9.]','',s) or 0)
def capture(item):
 team,slug=item;url='https://overthecap.com/salary-cap/'+slug;s=urllib.request.urlopen(url,timeout=40).read().decode();updates=[];room={}
 for year in ['2027','2028']:
  part=re.split('id="y'+year+'"',s)
  if len(part)<2:continue
  section=re.split('id="y20',part[1])[0];cap=re.search(r'Team Cap Space:\s*\$([\d,]+)',plain(section))
  if cap:room[year]=float(cap[1].replace(',',''))
  table=re.search('<tbody>(.*?)</tbody>',section,re.S)
  if not table:continue
  for row in re.findall('<tr[^>]*>(.*?)</tr>',table[1],re.S):
   cells=re.findall('<td[^>]*>(.*?)</td>',row,re.S)
   if len(cells)<15 or 'player-information' not in row:continue
   name=plain(cells[0]).strip();record=next((p for p in data['players'] if p['team']==team and p['name']==name),None)
   if not record or year not in record['years'] or cash(cells[11])!=record['years'][year]['cap']:continue
   dead=re.search('class="trade"[^>]*>(.*?)</div>',cells[13],re.S);save=re.search('class="trade"[^>]*>(.*?)</div>',cells[14],re.S)
   if dead and save:updates.append((name,year,cash(dead[1]),cash(save[1])))
 return team,room,updates
rooms={};errors=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
 jobs={ex.submit(capture,item):item[0] for item in data['teams'].items()}
 for f in concurrent.futures.as_completed(jobs):
  try:
   t,room,updates=f.result();rooms[t]=room
   for name,y,dead,savings in updates:
    row=next(p for p in data['players'] if p['team']==t and p['name']==name)['years'][y];row.update(tradeDead=dead,tradeSavings=savings)
  except Exception as e:errors.append(str(e))
path.write_text(json.dumps(data,separators=(',',':')))
lookup={(p['team'],norm(p['name'])):p for p in data['players']};candidates=[]
for p in profiles.values():
 c=lookup.get((p['team'],norm(p['name'])))
 if c and not c['years'].get('2027',{}).get('incomingEstimate') and p['score'] is not None and p['confidence']>.35:candidates.append((p,c))
candidates.sort(key=lambda pair:pair[0]['score'],reverse=True);candidates=candidates[:65]
# Bates is always checked because an earlier version exposed the specific gap.
bates=next(p for p in profiles.values() if p['id']=='00-0034675');bc=lookup.get((bates['team'],norm(bates['name'])))
if bc and all(p['id']!=bates['id'] for p,c in candidates):candidates.append((bates,bc))
def check(item):
 p,c=item;s=plain(urllib.request.urlopen(c['playerUrl'],timeout=35).read().decode());match=re.search(r'Free Agency:\s*2027\s*\(([^)]+)\)',s,re.I)
 if not match:return None
 return {'id':p['id'],'name':p['name'],'status':match[1],'source':c['playerUrl'],'verified':True,'note':'Projected 2027 status; assumes no intervening extension, tag or other transaction.'}
fa=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
 for f in [ex.submit(check,x) for x in candidates]:
  try:
   r=f.result()
   if r:fa.append(r)
  except Exception as e:errors.append(str(e))
(ROOT/'public/market.json').write_text(json.dumps({'capturedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'teamCapSpace':rooms,'freeAgents':fa,'errors':errors},separators=(',',':')))
print('Captured team cap spaces',len(rooms),'verified upcoming free agents',len(fa),'errors',len(errors),flush=True)
print([(p['name'],p['status']) for p in fa[:15]],flush=True)
