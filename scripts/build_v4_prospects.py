"""Import factual watchlist fields; never imply source ordering is a scouting rank."""
import html,json,re,urllib.request
from pathlib import Path
URL='https://www.seniorbowl.com/top300/'
source=urllib.request.urlopen(URL,timeout=30).read().decode()
clean=lambda s:html.unescape(re.sub('<[^>]+>','',s)).strip()
players=[]
for row in re.findall(r'<tr[^>]*>(.*?)</tr>',source,re.S):
    cells=[clean(x) for x in re.findall(r'<td[^>]*>(.*?)</td>',row,re.S)]
    if len(cells)<4 or cells[3] not in ['QB','RB','WR','TE','OL','OT','OG','C','DL','DT','DE','EDGE','LB','CB','S','SAF','DB','K','P','LS']:continue
    name=' '.join((cells[1]+' '+cells[2]).split()).title()
    name=re.sub(r'\b(Iii|Ii|Iv|Dj|Jj|Jt|Aj|Cj|Tj)\b',lambda m:m[0].upper(),name)
    name=re.sub(r'\bMc([a-z])',lambda m:'Mc'+m[1].upper(),name)
    key=re.sub('[^a-z0-9]','',name.lower())
    if not any(p['id']==key for p in players):players.append(dict(id=key,name=name,school=cells[0],position=cells[3]))
assert len(players)>250,'Watchlist structure may have changed; inspect before updating.'
Path('public/prospects.json').write_text(json.dumps(dict(source=URL,asOf='2026-11-12',players=players),indent=2))
