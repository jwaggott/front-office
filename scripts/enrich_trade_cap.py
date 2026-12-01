"""Add explicit pre-June-1 trade savings to the frozen Colts contract records.
Never substitute cut savings for trade savings: guarantees can differ.
"""
import urllib.request,re,json,html
from pathlib import Path
root=Path(__file__).resolve().parents[1];path=root/'public/contracts.json';data=json.loads(path.read_text())
s=urllib.request.urlopen('https://overthecap.com/salary-cap/indianapolis-colts',timeout=30).read().decode()
clean=lambda s:html.unescape(re.sub('<[^>]+>','',s)).strip()
def money(s):
 s=clean(s);return (-1 if '(' in s else 1)*float(re.sub('[^0-9.]','',s) or 0)
count=0
for year in ['2027','2028']:
 part=re.split('id="y'+year+'"',s)
 if len(part)<2:continue
 section=re.split('id="y20',part[1])[0];table=re.search('<tbody>(.*?)</tbody>',section,re.S)
 if not table:continue
 for row in re.findall('<tr[^>]*>(.*?)</tr>',table[1],re.S):
  cells=re.findall('<td[^>]*>(.*?)</td>',row,re.S)
  if len(cells)<15 or 'player-information' not in row:continue
  name=clean(cells[0]);record=next((x for x in data['players'] if x['team']=='IND' and x['name']==name),None)
  if not record or year not in record['years']:continue
  dead=re.search('class="trade"[^>]*>(.*?)</div>',cells[13],re.S);saving=re.search('class="trade"[^>]*>(.*?)</div>',cells[14],re.S)
  # Preserve the old snapshot if the underlying cap charge has changed.
  if money(cells[11])!=record['years'][year]['cap']:continue
  if dead and saving:
   record['years'][year].update(tradeDead=money(dead[1]),tradeSavings=money(saving[1]));count+=1
path.write_text(json.dumps(data,indent=2));print('Matched unchanged cap anchors and enriched',count,'Colts contract-year rows')
