"""Acquisition screens expose readable, actionable comparisons at desktop and phone widths."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']);page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 page.goto(os.environ.get('FRONT_URL','http://localhost:4195/'));page.locator('[data-action="choose-team"][data-id="MIN"]:not([disabled])').click();page.locator('.office-checklist').wait_for()
 for view in ['lab','agents']:
  page.locator(f'aside [data-go="{view}"]').click()
  if view=='lab':assert page.locator('#sortBy').input_value()=='value-desc'
  assert page.locator('.market-page .player').count()>0
  name=page.locator('.market-page .player-name>.text').first.inner_text()
  club=page.locator('.market-page .player-name>.text').first.evaluate('(el)=>({code:player(el.dataset.id).team,name:teamName(player(el.dataset.id).team)})')
  for query in [club['name'],club['code']]:
   page.locator('#filter').fill(' '+query+' ');page.wait_for_timeout(400)
   assert page.locator('.market-page .player').count()>0,query
  page.locator('#filter').fill('');page.wait_for_timeout(400)
  page.locator('#filter').fill(name);page.wait_for_timeout(400)
  assert page.locator('.market-page .player').count()>=1
  page.locator('.market-page .player-name>.text').first.click();assert page.locator('dialog[open]').count()==1;page.locator('dialog [data-action="close"]').first.click()
  page.locator('#filter').fill('no player by this name');page.wait_for_timeout(400);assert page.locator('.market-page .player').count()==0
  page.locator('#filter').fill('');page.wait_for_timeout(400)
  for width in [320,390,768,1440]:
   page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(view,width)
   row=page.locator('.market-page .player').first
   assert row.locator('.player-cost>b').evaluate('(el)=>getComputedStyle(el).color')=='rgb(255, 240, 207)'
   assert row.locator('.candidate button').is_visible()
 assert not errors,errors
 b.close()
print('PASS: default value sorting, accurate player searches, no-result recovery, scouting actions, readable prices and responsive market rows')
