"""A manager can reach roster controls and act without opening large disclosure panels."""
from playwright.sync_api import sync_playwright
import os
from browser_contrast import contrast_ratio
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 page.goto(os.environ.get('FRONT_URL','http://localhost:4195/'));page.locator('[data-action="choose-team"][data-id="MIN"]:not([disabled])').click()
 page.locator('.office-checklist [data-go="roster"]').wait_for(state='visible')
 assert page.locator('.office-scene').count()==0
 page.locator('aside [data-go="roster"]').click()
 assert page.locator('#filter').bounding_box()['y']<700
 assert page.locator('[data-action="review-roster"]').bounding_box()['y']<700
 page.locator('#filter').fill('Kirk Cousins');page.wait_for_timeout(400)
 assert page.locator('.roster-detail .player').count()==1
 assert page.locator('.roster-detail .player').first.get_by_role('button',name='Kirk Cousins',exact=True).is_visible()
 page.locator('#filter').fill('');page.wait_for_timeout(400)
 page.locator('[data-action="review-roster"]').click();assert page.evaluate('s.reviewed')
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900})
  for view in ['office','roster','contracts']:
   page.locator(f'aside [data-go="{view}"]').click()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,view)
   if width<=390:assert page.locator('.workspace>header').bounding_box()['height']<90
   if view=='roster':
    assert page.locator('#filter').is_visible()
    page.locator('.roster-detail [data-action="file"]').first.click();assert page.locator('dialog[open]').count()==1
    assert contrast_ratio(page.locator('dialog .file-top .grade'))>=4.5
    if width<=390:assert page.locator('dialog .file-top>p').bounding_box()['width']>180
    page.locator('dialog [data-action="close"]').first.click()
 assert not errors,errors
 b.close()
print('PASS: visible office checklist, early roster search and review, functional player search, scouting reports and responsive office/roster/contracts')
