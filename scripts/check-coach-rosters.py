"""Career rosters affect a detached, replayable practice game, not season results."""
from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':900});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 page.goto(os.environ.get('FRONT_URL','http://localhost:4195/'))
 page.locator('[data-action="choose-team"][data-id="MIN"]').click();page.locator('[data-action="first-decision"]').first.wait_for()
 page.evaluate('releaseSaveQueue.then(()=>Saves.flush())');career=page.evaluate('JSON.stringify(s)')
 def open_practice():
  page.locator('aside [data-go="tools"]').click();page.locator('.office-tools [data-go="drive"]').click()
 open_practice();page.get_by_role('button',name='Full scrimmage',exact=True).click()
 page.get_by_label('Squads for new game',exact=True).select_option('roster');page.get_by_label('Opponent for roster game',exact=True).select_option('PHI')
 page.locator('[data-game-restart]').click()
 assert page.evaluate('coachGame.version')==3
 assert page.evaluate('coachGame.matchup.home.team')=='MIN'
 assert page.evaluate('coachGame.matchup.away.team')=='PHI'
 assert page.evaluate('coachGame.matchup.home.players.length')>0
 page.get_by_text('Practice roster ratings · MIN vs PHI',exact=True).click()
 assert page.locator('.roster-matchup').get_by_text('Pass attack',exact=True).is_visible()
 page.locator('[data-game-play="run"]').click()
 if page.evaluate('coachGame.possession')=='home':page.locator('[data-game-play="punt"]').click()
 page.locator('[data-game-opponent][data-game-defense="pass"]').click()
 original=page.evaluate('JSON.stringify(coachGame)')
 page.reload();page.locator('[data-action="resume-career"]').click();open_practice();page.locator('#coach-game-result').wait_for()
 assert page.evaluate('JSON.stringify(coachGame)')==original
 page.get_by_text('Scrimmage backup',exact=True).click()
 with page.expect_download() as download:page.locator('[data-game-export]').click()
 raw=json.load(open(download.value.path()));assert raw['game']['version']==3 and raw['game']['matchup']['home']['team']=='MIN'
 assert all('cost' not in player for player in raw['game']['matchup']['home']['players'])
 assert page.evaluate('JSON.stringify(s)')==career
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':950});assert page.evaluate('document.body.scrollWidth<=innerWidth'),width
 assert not errors,errors
 b.close()
print('PASS: actual roster snapshot, opponent selection, practice ratings, both possessions, replay reload, portable roster inputs, career isolation and responsive layouts')
