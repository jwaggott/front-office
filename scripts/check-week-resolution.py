"""Scheduled week requests reject stale actions and pause while their save is pending."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':900});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 page.goto(os.environ.get('FRONT_URL','http://localhost:4195/'));page.locator('[data-action="choose-team"][data-id="IND"]').click();page.locator('[data-action="first-decision"]').first.wait_for()
 page.evaluate('''async()=>{s.reviewed=true;s.expiring.forEach(p=>s.decisions[p.id]='walk');GM.startDraft(s,{...db,prospects:s.prospects});while(!s.draft.done)GM.draftPlayer(s,GM.available(s,s.prospects.players).sort((a,b)=>a.draftPriority-b.draftPriority)[0].id,s.prospects.players);s.finalReviewed=true;Campaign.startSeason(s);view='season';render();await releaseSaveQueue;await Saves.flush();}''')
 page.evaluate('''()=>{window.oldWeekButton=document.querySelector('[data-action="play-week"]');const write=Saves.write;Saves.write=(...args)=>new Promise((resolve,reject)=>{window.releaseWeekSave=()=>write(...args).then(resolve,reject)});}''')
 page.locator('[data-action="play-week"]').click()
 assert page.evaluate('s.season.week')==1
 assert page.locator('[data-action="play-week"]').is_disabled()
 page.evaluate("v5Action('play-week','',window.oldWeekButton)");assert page.evaluate('s.season.week')==1
 page.wait_for_function('typeof window.releaseWeekSave===\"function\"');page.evaluate('window.releaseWeekSave()')
 page.wait_for_function('weekResolutionPending===false')
 page.evaluate("v5Action('play-week','',window.oldWeekButton)");assert page.evaluate('s.season.week')==1
 assert page.get_by_text('This week has already changed.',exact=False).is_visible()
 page.reload();page.locator('[data-action="resume-career"]').click();page.locator('aside [data-go="season"]').click()
 assert page.evaluate('s.season.week')==1
 page.locator('[data-action="play-week"]').click();page.wait_for_function('weekResolutionPending===false');assert page.evaluate('s.season.week')==2
 page.evaluate("(()=>{const game=s.season.schedule.find(g=>g.week===3&&g.away!==s.team);delete s.season.records[game.away];view='season';render();})()")
 assert 'Your career has not advanced.' in page.get_by_role('alert').inner_text()
 assert page.locator('[data-action="play-week"]').count()==0
 assert not errors,errors
 b.close()
print('PASS: scoped week requests, pending-save lock, duplicate rejection, stale action rejection, reload, normal continuation and recoverable invalid records')
