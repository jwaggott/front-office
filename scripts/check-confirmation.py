"""Async confirmations stay open, prevent duplicate work and expose failures."""
from playwright.sync_api import sync_playwright
import os
BASE=os.environ.get('FRONT_URL','http://localhost:4195/')
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE);page.locator('[data-action="choose-team"][data-id="MIN"]').click()
 page.locator('[data-action="first-decision"]').first.wait_for()
 page.evaluate("""()=>{window.confirmCalls=0;modal('Async test','<p>Waiting for a controlled save.</p>',async()=>{window.confirmCalls++;await new Promise(resolve=>window.releaseConfirm=resolve);});}""")
 page.locator('dialog [data-action="confirm"]').click()
 assert page.locator('dialog[open]').count()==1
 assert page.locator('dialog [data-action="confirm"]').is_disabled()
 page.evaluate("action('confirm')")
 assert page.evaluate('window.confirmCalls')==1
 page.keyboard.press('Escape');assert page.locator('dialog[open]').count()==1
 page.evaluate('window.releaseConfirm()');page.locator('dialog').wait_for(state='hidden')
 page.evaluate("modal('Failed save','<p>Keep this dialog open.</p>',async()=>{throw Error('Controlled save failure');})")
 page.locator('dialog [data-action="confirm"]').click()
 page.get_by_role('alert').filter(has_text='Controlled save failure').wait_for()
 assert page.locator('dialog[open]').count()==1
 assert page.locator('dialog [data-action="confirm"]').is_enabled()
 assert page.locator('#dialogError').evaluate('(node)=>node===document.activeElement')
 page.locator('dialog [data-action="close"]').first.click()
 page.evaluate("""()=>{const original=launchAction;launchAction=function(name,...args){if(name==='launch-help'){launchAction=original;throw Error('Controlled action failure');}return original(name,...args);};}""")
 page.locator('[data-action="launch-help"]').first.click()
 page.get_by_text('Controlled action failure',exact=True).wait_for()
 assert not errors,errors
 browser.close();print('Async confirmation waits, duplicate prevention, cancellation guard and failure recovery passed.')
