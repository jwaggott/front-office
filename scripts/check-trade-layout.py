"""Selected trade assets remain understandable when filtering and changing partners."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']);page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 page.goto(os.environ.get('FRONT_URL','http://localhost:4195/'));page.locator('[data-action="choose-team"][data-id="MIN"]:not([disabled])').click();page.locator('.office-checklist').wait_for();page.locator('aside [data-go="trades"]').click()
 assert page.locator('.trade-selection').inner_text().count('No assets selected')==2
 for side in ['give','receive']:
  player=page.locator(f'[data-asset="{side}Players"]:not([disabled])').first
  name=player.locator('..').locator('b').inner_text();player.check()
  assert name in page.locator('.trade-selection').inner_text()
 pick=page.locator('[data-asset="givePicks"]:not([disabled])').first;pick.check()
 assert 'round' in page.locator('.trade-selection').inner_text()
 selected=page.locator('.trade-selection').inner_text();page.locator('#filter').fill('no matching player here');page.wait_for_timeout(400)
 assert page.locator('.trade-selection').inner_text()==selected
 before_url=page.url;page.locator('.trade-review-link').click();assert page.url==before_url
 assert page.locator('#trade-review').bounding_box()['y']<900
 page.locator('#filter').fill('');page.wait_for_timeout(400)
 current=page.locator('#partner').input_value();other=page.locator('#partner option').evaluate_all('(items)=>items.map(i=>i.value)').copy();page.locator('#partner').select_option(next(team for team in other if team!=current))
 assert page.locator('.trade-selection').inner_text().count('No assets selected')==2
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 assert not errors,errors;b.close()
print('PASS: live trade summary, retained selections during filtering, review shortcut, partner reset and responsive layout')
