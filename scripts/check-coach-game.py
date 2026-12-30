"""A complete standalone scrimmage restores without changing a career."""
from playwright.sync_api import sync_playwright
import os,json
BASE=os.environ.get('FRONT_URL','http://localhost:4195/')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':900});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 page.goto(BASE);page.locator('[data-action="choose-team"][data-id="MIN"]').click();page.locator('[data-action="first-decision"]').first.wait_for()
 page.evaluate('releaseSaveQueue.then(()=>Saves.flush())');career=page.evaluate('JSON.stringify(s)')
 def open_practice():
  page.locator('.more-nav summary').click();page.locator('aside [data-go="drive"]').click()
 open_practice();page.locator('[data-drive-play="short"]').click();single=page.evaluate('JSON.stringify(practiceDrive)')
 mode=page.get_by_role('button',name='Full scrimmage',exact=True);mode.focus();mode.press('Enter')
 assert page.get_by_role('heading',name='Coach a full scrimmage.',exact=True).is_visible()
 assert page.locator('.career-progress,.career-current,.wallet').count()==0
 assert page.locator('footer [data-action="export"]').inner_text()=='Export career'
 assert page.locator('[data-game-play="kick"]').is_disabled()
 page.locator('[data-game-play="punt"]').click();assert page.evaluate('coachGame.possession')=='away'
 saved=page.evaluate('JSON.stringify(coachGame)')
 page.reload();page.locator('[data-action="resume-career"]').click();open_practice()
 page.locator('#coach-game-result').wait_for();assert page.evaluate('JSON.stringify(coachGame)')==saved
 assert page.get_by_role('button',name='Stop the run',exact=False).is_visible()
 page.locator('[data-game-opponent][data-game-defense="run"]').click()
 assert page.evaluate('coachGame.calls.at(-1).defense')=='run'
 for count in range(100):
  if page.evaluate('coachGame.status')=='final':break
  if page.evaluate('coachGame.possession')=='away':page.locator('[data-game-opponent][data-game-defense="balanced"]').click()
  else:
   call=page.evaluate('CoachGameEngine.opponentCall(coachGame)');page.locator('[data-game-play="'+call+'"]').click()
 assert page.evaluate('coachGame.status')=='final'
 assert page.evaluate('coachGame.quarter===4&&coachGame.seconds===0')
 assert page.locator('[data-game-play],[data-game-opponent]').count()==0
 assert page.locator('#coach-game-result').evaluate('(node)=>node===document.activeElement')
 assert page.locator('.scrimmage-stats').get_by_role('table').is_visible()
 assert page.locator('.scrimmage-stats').get_by_text('Net play yards',exact=True).is_visible()
 final=page.evaluate('JSON.stringify(coachGame)')
 page.reload();page.locator('[data-action="resume-career"]').click();open_practice();page.locator('#coach-game-result').wait_for()
 assert page.evaluate('JSON.stringify(coachGame)')==final
 page.get_by_role('button',name='One drive',exact=True).click();assert page.evaluate('JSON.stringify(practiceDrive)')==single
 page.get_by_role('button',name='Full scrimmage',exact=True).click()
 page.get_by_label('Quarter length for new game',exact=True).select_option('900');page.locator('[data-game-restart]').click()
 assert page.evaluate('coachGame.quarterSeconds===900&&coachGame.seconds===900&&coachGame.calls.length===0')
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':950});assert page.evaluate('document.body.scrollWidth<=innerWidth'),width
 page.screenshot(path='/tmp/front-coach-game.png',full_page=True)
 page.evaluate('releaseSaveQueue.then(()=>Saves.flush())');assert page.evaluate('JSON.stringify(s)')==career
 # Portable backups preserve only replay inputs and never replace a career.
 page.on('dialog',lambda dialog:dialog.accept())
 page.locator('[data-game-play="short"]').click();before=page.evaluate('JSON.stringify(coachGame)')
 page.get_by_text('Scrimmage backup',exact=True).click()
 with page.expect_download() as download:page.locator('[data-game-export]').click()
 payload=open(download.value.path()).read();backup=json.loads(payload)
 assert backup['format']=='front-office-scrimmage' and 'score' not in backup['game']
 page.locator('[data-game-restart]').click();page.get_by_text('Scrimmage backup',exact=True).click()
 page.locator('#scrimmage-file').set_input_files({'name':'scrimmage.json','mimeType':'application/json','buffer':payload.encode()})
 page.get_by_text('Scrimmage restored. Career saves were not changed.',exact=True).wait_for()
 assert page.evaluate('JSON.stringify(coachGame)')==before
 page.get_by_text('Scrimmage backup',exact=True).click()
 page.locator('#scrimmage-file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{}'})
 page.get_by_text('Restore failed:',exact=False).wait_for();assert page.evaluate('JSON.stringify(coachGame)')==before
 assert page.evaluate('JSON.stringify(s)')==career
 # Older scrimmages keep their original replay rules until the user starts anew.
 page.evaluate("sessionStorage.setItem(COACH_GAME_KEY,JSON.stringify({version:1,seed:22,quarterSeconds:120,calls:['punt']}))")
 page.reload();page.locator('[data-action="resume-career"]').click();open_practice()
 assert page.get_by_role('button',name='Run opponent play',exact=True).is_visible()
 assert page.evaluate('coachGame.version')==1
 page.get_by_role('button',name='Run opponent play',exact=True).click()
 assert page.evaluate('coachGame.version===1&&typeof coachGame.calls.at(-1)==="string"')
 # Bad practice data and blocked writes explain the recovery without affecting play.
 page.evaluate("sessionStorage.setItem(COACH_GAME_KEY,'broken json')")
 page.reload();page.locator('[data-action="resume-career"]').click();open_practice()
 assert page.get_by_text('The saved scrimmage could not be restored.',exact=False).is_visible()
 page.evaluate("(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(this===sessionStorage&&key===COACH_GAME_KEY)throw new DOMException('Blocked','SecurityError');return original.call(this,key,value)}})()")
 page.locator('[data-game-play="short"]').click()
 assert page.get_by_text('This scrimmage cannot be saved',exact=False).is_visible()
 assert page.evaluate('coachGame.calls.length')==1
 assert page.evaluate('JSON.stringify(s)')==career
 assert not errors,errors
 b.close();print('PASS: two-team scrimmage, opponent turns, four quarters, final reload, independent drive recovery, timing modes, storage recovery, career isolation and responsive layout')
