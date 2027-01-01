"""Visible first-visit and navigation regressions, including scroll behavior."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ.get('FRONT_URL','http://localhost:4195/'));page.locator('.team-card:not([disabled])').first.wait_for()
 assert page.locator('footer,#divisionFilter,.start-proof').count()==0
 assert 'nickname' not in page.locator('body').inner_text().lower()
 assert page.locator('.team-card').count()==32 and page.locator('.team-division').count()==8
 search=page.get_by_role('searchbox',name='Search teams',exact=True);assert search.get_attribute('placeholder')=='Team or city'
 search.fill('Minnesota');assert page.locator('.team-card').count()==1
 search.fill('not a real team');assert page.get_by_text('No teams found. Try a team or city name.',exact=True).is_visible()
 search.fill('');page.evaluate('scrollTo(0,600)');assert page.locator('.start-brand').bounding_box()['y']<0
 page.evaluate('scrollTo(0,0)');page.locator('[data-action="choose-team"][data-id="MIN"]').click();page.locator('[data-action="first-decision"]').first.wait_for()
 assert page.locator('footer,details.more-nav').count()==0
 page.evaluate('releaseSaveQueue.then(()=>Saves.flush())')
 before_url=page.url;before_state=page.evaluate('JSON.stringify(s)')
 page.locator('.skip-link').focus();page.keyboard.press('Enter')
 assert page.evaluate('document.activeElement.id')=='main-content'
 assert page.url==before_url and not page.evaluate('onStart')
 assert page.evaluate('JSON.stringify(s)')==before_state
 assert abs(page.locator('aside [data-go="office"]').bounding_box()['y']-page.locator('aside [data-go="tools"]').bounding_box()['y'])<2
 page.locator('aside [data-go="tools"]').click();assert page.get_by_role('heading',name='Tools',exact=True).is_visible()
 assert page.locator('.wallet').count()==0
 assert page.get_by_role('button',name='Download career',exact=True).is_visible()
 assert page.get_by_role('button',name='Restore career',exact=True).is_visible()
 page.evaluate("view='cap';render()")
 assert page.get_by_role('heading',name='2027 budget',exact=True).is_visible()
 assert page.locator('.metrics>div').nth(1).locator('b').inner_text()==page.evaluate('money(GM.rookieExposure(s))')
 assert page.locator('.metrics>div').nth(2).locator('b').inner_text()==page.locator('.wallet strong').inner_text()==page.evaluate('money(GM.spendable(s))')
 page.set_viewport_size({'width':320,'height':900})
 page.evaluate("s.budget=123.45;s.log=[{kind:'Trade',text:'Long transaction description',cost:42}];render()")
 assert page.evaluate('document.body.scrollWidth<=innerWidth')
 page.set_viewport_size({'width':1440,'height':900})
 page.evaluate("view='tools';render()")
 page.locator('.office-tools [data-go="drive"]').click();page.locator('.drive-lab').wait_for()
 before=page.locator('.workspace>header').bounding_box()['y'];page.evaluate('scrollTo(0,900)');scrolled=page.evaluate('scrollY')
 assert abs(page.locator('.workspace>header').bounding_box()['y']-(before-scrolled))<2
 assert page.locator('.workspace>header').evaluate('(el)=>getComputedStyle(el).position')=='static'
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.body.scrollWidth<=innerWidth'),width
 assert not errors,errors
 b.close()
print('PASS: uncluttered landing, grouped clubs, accurate search, normal-flow headers, Tools navigation, accessible career files and responsive layouts')
