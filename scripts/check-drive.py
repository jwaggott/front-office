"""Practice coaching stays outside the career and survives a tab reload."""
from playwright.sync_api import sync_playwright
import os
BASE=os.environ.get('FRONT_URL','http://localhost:4195/')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 page.goto(BASE);page.locator('[data-action="choose-team"][data-id="MIN"]').click();page.locator('[data-action="first-decision"]').first.wait_for()
 page.evaluate('releaseSaveQueue.then(()=>Saves.flush())')
 before=page.evaluate('JSON.stringify(s)')
 page.locator('.more-nav summary').click();page.locator('aside [data-go="drive"]').click()
 assert page.get_by_role('heading',name='Call the next play.',exact=True).is_visible()
 assert page.locator('.career-progress,.career-current').count()==0
 assert page.locator('[data-drive-play="kick"]').is_disabled()
 page.locator('[data-drive-play="short"]').click()
 saved=page.evaluate('JSON.stringify(practiceDrive)');assert page.evaluate('practiceDrive.calls.length')==1
 page.reload();page.locator('[data-action="resume-career"]').click();page.locator('.more-nav summary').click();page.locator('aside [data-go="drive"]').click();page.locator('#drive-result').wait_for();assert page.evaluate('JSON.stringify(practiceDrive)')==saved
 page.on('dialog',lambda dialog:dialog.accept())
 page.locator('[data-drive-action="restart"]').click()
 assert page.evaluate('practiceDrive.calls.length')==0
 for i in range(24):
  if page.evaluate('practiceDrive.status')!='active':break
  page.locator('[data-drive-play="run"]').click()
 assert page.evaluate('practiceDrive.status')!='active'
 assert page.locator('[data-drive-play]').count()==0
 assert page.locator('[data-drive-action="restart"]').is_visible()
 page.evaluate('releaseSaveQueue.then(()=>Saves.flush())')
 assert page.evaluate('JSON.stringify(s)')==before
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.body.scrollWidth<=innerWidth'),width
 assert not errors,errors
 page.screenshot(path='/tmp/front-practice-drive.png',full_page=True)
 b.close();print('PASS: reachable coaching practice, bounded drive, reload recovery, restart, career isolation and responsive layout')
