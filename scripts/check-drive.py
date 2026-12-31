"""Practice coaching stays outside the career and survives a tab reload."""
from playwright.sync_api import sync_playwright
import os,re
BASE=os.environ.get('FRONT_URL','http://localhost:4195/')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 page.goto(BASE);page.locator('[data-action="choose-team"][data-id="MIN"]').click();page.locator('[data-action="first-decision"]').first.wait_for()
 page.evaluate('releaseSaveQueue.then(()=>Saves.flush())')
 before=page.evaluate('JSON.stringify(s)')
 page.locator('aside [data-go="tools"]').click();page.locator('.office-tools [data-go="drive"]').click()
 assert page.get_by_role('heading',name='Call the next play.',exact=True).is_visible()
 assert page.locator('.career-progress,.career-current').count()==0
 assert page.locator('[data-drive-play="kick"]').is_disabled()
 page.locator('[data-drive-play="short"]').click()
 saved=page.evaluate('JSON.stringify(practiceDrive)');assert page.evaluate('practiceDrive.calls.length')==1
 page.reload();page.locator('[data-action="resume-career"]').click();page.locator('aside [data-go="tools"]').click();page.locator('.office-tools [data-go="drive"]').click();page.locator('#drive-result').wait_for();assert page.evaluate('JSON.stringify(practiceDrive)')==saved
 page.on('dialog',lambda dialog:dialog.accept())
 page.locator('[data-drive-action="restart"]').click()
 assert page.evaluate('practiceDrive.calls.length')==0
 assert page.locator('#drive-result').evaluate('(node)=>node===document.activeElement')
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
 # Invalid or incompatible stored practice must not disappear silently.
 def reopen():
  page.reload();page.locator('[data-action="resume-career"]').click();page.locator('aside [data-go="tools"]').click();page.locator('.office-tools [data-go="drive"]').click();page.locator('#drive-result').wait_for()
 for saved,message in [('broken json','could not be restored'),('{"version":99,"seed":1,"calls":[]}','different rules')]:
  page.evaluate('(value)=>sessionStorage.setItem(PRACTICE_DRIVE_KEY,value)',saved);reopen()
  assert message in page.locator('.drive-notice').inner_text()
  assert page.evaluate('practiceDrive.calls.length')==0
  page.locator('[data-drive-action="restart"]').click();assert page.locator('.drive-notice').count()==0
  assert page.evaluate('JSON.stringify(s)')==before
 # Storage failures preserve in-memory play and explain that reload cannot recover it.
 page.evaluate('sessionStorage.removeItem(PRACTICE_DRIVE_KEY)');reopen()
 page.evaluate("(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(this===sessionStorage&&key===PRACTICE_DRIVE_KEY)throw new DOMException('Blocked','SecurityError');return original.call(this,key,value)}})()")
 page.locator('[data-drive-play="short"]').click()
 assert 'cannot be saved' in page.locator('.drive-notice').inner_text()
 assert page.evaluate('practiceDrive.calls.length')==1
 page.reload();page.locator('[data-action="resume-career"]').click()
 page.evaluate("(()=>{const original=Storage.prototype.getItem;Storage.prototype.getItem=function(key){if(this===sessionStorage&&key===PRACTICE_DRIVE_KEY)throw new DOMException('Blocked','SecurityError');return original.call(this,key)}})()")
 page.locator('aside [data-go="tools"]').click();page.locator('.office-tools [data-go="drive"]').click()
 assert 'storage is unavailable' in page.locator('.drive-notice').inner_text()
 assert page.locator('[data-drive-play="run"]').is_enabled()
 assert not errors,errors
 page.screenshot(path='/tmp/front-practice-drive.png',full_page=True)
 # A cached pre-scrimmage entry can receive current script contents.
 legacy=b.new_page(viewport={'width':390,'height':844});legacy_errors=[];legacy.on('pageerror',lambda error:legacy_errors.append(str(error)))
 html=legacy.request.get(BASE).text()
 html=re.sub(r'<script src="coach-game-(?:engine|ui)\.js[^"]*"></script>','',html)
 legacy.route(BASE,lambda route:route.fulfill(content_type='text/html',body=html))
 legacy.goto(BASE);legacy.locator('[data-action="choose-team"][data-id="MIN"]').click();legacy.locator('[data-action="first-decision"]').first.wait_for()
 legacy.locator('aside [data-go="tools"]').click();legacy.locator('.office-tools [data-go="drive"]').click()
 assert legacy.get_by_role('heading',name='Call the next play.',exact=True).is_visible()
 assert legacy.locator('[data-coach-mode]').count()==0
 legacy.locator('[data-drive-play="short"]').click();assert legacy.evaluate('practiceDrive.calls.length')==1
 assert not legacy_errors,legacy_errors
 b.close();print('PASS: reachable coaching practice, bounded drive, reload recovery, recovery notices, blocked storage, restart focus, cached-entry compatibility, career isolation and responsive layout')
