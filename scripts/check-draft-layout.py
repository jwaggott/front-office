"""Draft picks are readable and scouting controls work before committing the class."""
from playwright.sync_api import sync_playwright
import os
from browser_contrast import contrast_ratio
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']);page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 page.goto(os.environ.get('FRONT_URL','http://localhost:4195/'));page.locator('[data-action="choose-team"][data-id="MIN"]:not([disabled])').click();page.locator('.office-checklist').wait_for();page.locator('aside [data-go="draft"]').click()
 assert page.locator('.draft-page .pick').count()>0
 assert contrast_ratio(page.locator('.draft-page .pick b').first)>=4.5
 page.get_by_role('button',name='Scout player',exact=True).first.click();assert page.locator('dialog[open]').count()==1
 assert contrast_ratio(page.locator('dialog .prospect-grade b'))>=4.5
 assert 'Fictional prospect.' in page.locator('dialog').inner_text()
 page.locator('dialog [data-action="close"]').first.click()
 name=page.locator('.prospect-grid h3').first.inner_text();page.locator('#filter').fill(name);page.wait_for_timeout(400);assert page.locator('.prospect-grid>article').count()==1
 page.locator('#filter').fill('');page.wait_for_timeout(400)
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 assert not errors,errors;b.close()
print('PASS: readable draft capital, scouting modal, prospect search and responsive draft board')
