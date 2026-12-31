"""Browser regression for the static release. Requires Python Playwright and Chromium.
Build with npm run build:pages, serve dist/pages at a /front-office/ path,
and pass that URL with --url. Uses isolated browser contexts and no real accounts.
"""
from playwright.sync_api import sync_playwright
import argparse,os
parser=argparse.ArgumentParser(description="Exercise a complete Front Office career in a fresh browser.")
parser.add_argument("--url",default="http://localhost:4175/front-office/")
args=parser.parse_args()
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':900})
 errors=[];api=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda r:api.append(r.url) if '/api/' in r.url else None)
 page.goto(args.url)
 page.locator('[data-action="choose-team"][data-id="MIN"]').wait_for()
 page.locator('[data-action="choose-team"][data-id="MIN"]').click()
 page.locator('[data-action="first-decision"]').first.wait_for()
 page.locator('[data-action="launch-help"]').first.click()
 assert page.get_by_role('dialog',name='Help & settings').is_visible()
 assert page.locator('#decisionTitle').evaluate('(node)=>node===document.activeElement')
 sound=page.locator('dialog [data-action="toggle-interface-sound"]')
 assert sound.get_attribute('aria-pressed')=='false'
 sound.click();assert sound.get_attribute('aria-pressed')=='true'
 sound.click();assert sound.get_attribute('aria-pressed')=='false'
 page.locator('dialog [data-action="close"]').first.click()
 assert page.locator('dialog[open]').count()==0
 assert page.locator('.office-first-decision [data-action="first-decision"]').is_visible()
 page.locator('.office-first-decision [data-action="first-decision"]').click()
 assert page.locator('dialog .replacement-options summary').is_visible()
 assert not page.locator('dialog .replacement-options [data-action="sign"]').first.is_visible()
 page.locator('dialog [data-action="resign"]').click()
 page.locator('#salary').fill('9.5')
 page.locator('dialog [data-action="confirm"]').click()
 print('OFFER SENT',flush=True)
 page.get_by_role('button',name='Advance one league day',exact=True).click()
 page.locator('dialog [data-action="confirm"]').click()
 page.locator('[data-action="agent-accept"]').click()
 page.locator('dialog [data-action="confirm"]').click()
 page.locator('[data-go="contracts"]').first.click()
 page.locator('[data-action="walk"]').first.click()
 if page.locator('dialog[open] [data-action="confirm"]').count(): page.locator('dialog [data-action="confirm"]').click()
 page.locator('aside [data-go="tools"]').click()
 page.locator('.office-tools [data-go="plans"]').click()
 page.locator('[data-go="roster"]').first.click()
 page.locator('[data-action="review-roster"]').click()
 page.locator('[data-go="draft"]').first.click()
 page.locator('[data-action="start-draft"]').click()
 page.locator('dialog [data-action="confirm"]').click()
 page.locator('[data-action="draft-player"]').first.click()
 if page.locator('dialog[open] [data-action="confirm"]').count():page.locator('dialog [data-action="confirm"]').click()
 page.locator('[data-action="delegate"]').click()
 page.locator('dialog [data-action="confirm"]').click()
 assert page.evaluate('s.draft.done && s.draft.selections.length===224')
 assert page.locator('main .contract-row').first.locator(':scope > span').first.is_visible(), 'Draft pick metadata remains visible'
 print('Draft completed with 224 league selections',flush=True)
 page.locator('aside [data-go="tools"]').click()
 page.locator('.office-tools [data-go="plans"]').click()
 page.locator('[data-action="final-review"]').click()
 page.locator('[data-action="simulate"]').click()
 if page.locator('dialog[open] [data-action="confirm"]').count():page.locator('dialog [data-action="confirm"]').click()
 page.locator('[data-action="play-week"]').click()
 print('WEEK',page.evaluate('s.season.week'),flush=True)
 page.locator('[data-action="play-all"]').click()
 page.locator('dialog [data-action="confirm"]').click()
 assert page.evaluate('s.phase==="review" && s.results.games.length===17')
 print('Completed all 17 regular-season games',flush=True)
 assert page.url==args.url
 page.evaluate('releaseSaveQueue.then(()=>Saves.flush())')
 before=page.evaluate('JSON.stringify(s)')
 page.reload();page.locator('[data-action="resume-career"]').wait_for()
 page.locator('[data-action="resume-career"]').click()
 page.wait_for_function('!onStart && s.phase==="review"')
 assert page.evaluate('JSON.stringify(s)')==before
 page.set_viewport_size({'width':390,'height':844})
 print('MOBILE',page.evaluate('({width:innerWidth,scroll:document.body.scrollWidth})'),flush=True)
 page.locator('.career-progress button').click()
 page.locator('[data-action="next-year"]').click()
 page.locator('dialog [data-action="confirm"]').click()
 page.wait_for_function('s.year===2028 && s.phase==="offseason"')
 assert page.locator('[data-action="review-roster"]').is_visible()
 print('NEXT YEAR',page.locator('.page-heading h1').inner_text(),flush=True)
 page.evaluate('releaseSaveQueue.then(()=>Saves.flush())')
 page.locator('aside [data-go="tools"]').click()
 with page.expect_download() as download:
  page.locator('[data-action="export"]').click()
 backup=download.value.path()
 before=page.evaluate('JSON.stringify(s.roster)')
 other=b.new_page(viewport={'width':390,'height':844})
 other.on('pageerror',lambda e:errors.append(str(e)))
 other.on('request',lambda r:api.append(r.url) if '/api/' in r.url else None)
 other.goto(args.url)
 other.locator('[data-action="choose-team"]').first.wait_for()
 other.locator('[data-action="start-import"]').click()
 other.locator('#saveFile').set_input_files(backup)
 other.locator('dialog[open] [data-action="confirm"]').click()
 other.wait_for_function('s.year===2028 && !onStart')
 assert other.evaluate('JSON.stringify(s.roster)')==before
 print('EXPORT RESTORE',flush=True)
 for width in [390,320]:
  other.set_viewport_size({'width':width,'height':844})
  for room in ['roster','contracts','agents','trades','draft','season','plans','cap','results','drive']:
   # Use the normal navigation controls, including the secondary tools menu.
   target=other.locator('aside [data-go="'+room+'"]')
   if not target.is_visible():
    menu=other.locator('[data-action="toggle-nav"]')
    if menu.is_visible() and menu.get_attribute('aria-expanded')=='false':menu.click()
   if not target.is_visible():
    other.locator('aside [data-go="tools"]').click()
    target=other.locator('.office-tools [data-go="'+room+'"]')
   target.click()
   assert other.evaluate('document.body.scrollWidth<=innerWidth'),(width,room,other.evaluate('document.body.scrollWidth'))
  print('MOBILE SCREENS',width,flush=True)
 assert not errors,errors
 assert not api,api
 b.close()
