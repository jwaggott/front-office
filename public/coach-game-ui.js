let coachingMode='drive',coachGame=null,coachGameLoaded=false,coachGameNotice='',coachGameWarning='';
const COACH_GAME_KEY='front-office-coach-game-v1',COACH_MODE_KEY='front-office-coaching-mode-v1';
try{if(sessionStorage.getItem(COACH_MODE_KEY)==='game')coachingMode='game';}catch{}
function opponentsAvailable(team){return typeof team==='string'&&team!==s.team&&Object.hasOwn(s.league||{},team)&&Array.isArray(s.league[team]?.roster);}
function coachingModeTabs(){return `<div class="inline coaching-modes" role="group" aria-label="Coaching practice mode"><button data-coach-mode="drive" aria-pressed="${coachingMode==='drive'}">One drive</button><button data-coach-mode="game" aria-pressed="${coachingMode==='game'}">Full scrimmage</button></div>`;}
function loadCoachGame(){
 if(coachGameLoaded)return;coachGameLoaded=true;
 try{
  const saved=sessionStorage.getItem(COACH_GAME_KEY);
  if(saved!==null){let raw;try{raw=JSON.parse(saved);}catch{}coachGame=CoachGameEngine.restore(raw);if(!coachGame)coachGameNotice='The saved scrimmage could not be restored. A new game has started.';}
 }catch{coachGameWarning='Practice storage is unavailable. Reloading will lose this scrimmage.';}
 if(!coachGame)coachGame=CoachGameEngine.create(Date.now()>>>0);
}
function saveCoachGame(){
 try{sessionStorage.setItem(COACH_GAME_KEY,JSON.stringify({version:coachGame.version,seed:coachGame.seed,quarterSeconds:coachGame.quarterSeconds,calls:coachGame.calls,...(coachGame.version===3?{matchup:coachGame.matchup}:{})}));coachGameWarning='';}
 catch{coachGameWarning='This scrimmage cannot be saved in this tab. Keep the page open to finish.';}
}
function animateCoachingBall(previous,current){
 if(previous.yardline===current.yardline||previous.possession!==current.possession||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const ball=document.querySelector('.drive-ball');
 if(ball?.animate){const shift=(previous.yardline-current.yardline)/100*ball.parentElement.getBoundingClientRect().width;ball.animate([{transform:`translate(calc(-50% + ${shift}px),-50%)`},{transform:'translate(-50%,-50%)'}],{duration:240,easing:'ease-out'});}
}
function coachGamePage(){
 loadCoachGame();
 const g=coachGame,d=g.drive,active=g.status==='active',home=g.possession==='home',defenseLabels={balanced:'Balanced defense',run:'Stop the run',pass:'Protect against passes'},clock=Math.floor(g.seconds/60)+':'+String(g.seconds%60).padStart(2,'0'),position=d.yardline===50?'Midfield':d.yardline<50?'Own '+d.yardline:'Opponent '+(100-d.yardline),ordinal=['','1st','2nd','3rd','4th'];
 const rosterMode=g.version===3,opponents=Object.keys(s.league||{}).filter(team=>team!==s.team).sort();
 const totals=CoachGameEngine.summary(g);
 const statRows=totals?[['Offensive plays',t=>t.plays],['Run plays',t=>t.runPlays],['Pass plays',t=>t.passPlays],['Net play yards',t=>t.netYards],['First downs',t=>t.firstDowns],['Turnovers lost',t=>t.turnovers],['Third downs',t=>t.thirdDowns.converted+' / '+t.thirdDowns.attempts]]:[];
 return coachingModeTabs()+heading('COACHING PRACTICE','Coach a full scrimmage.',g.version===1?'Call home offense, then advance each opponent play. This saved game uses the original balanced-defense rules.':rosterMode?'Coach '+esc(g.matchup.home.team)+' against '+esc(g.matchup.away.team)+' using fixed practice-roster snapshots. No career results are changed.':'Call home offense and choose your defensive approach on away possessions. Balanced practice squads; no career results or roster effects.')+
 `<section class="card drive-lab coach-game"><div class="drive-scoreboard"><div><small>${esc(g.matchup?.home.team||'HOME')} · YOU</small><b>${g.score.home}</b></div><div><small>${active?'QUARTER '+g.quarter:'FINAL'}</small><b>${clock}</b></div><div><small>${esc(g.matchup?.away.team||'AWAY')}</small><b>${g.score.away}</b></div></div>
 ${active?`<p class="coach-possession"><strong>${home?'Home offense — choose a call':'Away offense — choose your defense'}</strong> · ${ordinal[d.down]} & ${d.toGo} · ${position}</p><div class="drive-field" role="img" aria-label="${g.possession} ball at ${esc(position)}; field shown from the offense’s perspective"><span class="drive-endzone">OWN</span><div class="drive-turf">${Array.from({length:9},(_,i)=>`<span class="drive-yard" style="left:${(i+1)*10}%">${(i+1)*10<=50?(i+1)*10:100-(i+1)*10}</span>`).join('')}<span class="drive-first-down" style="left:${Math.min(100,d.yardline+d.toGo)}%" aria-hidden="true"></span><span class="drive-ball" style="left:${d.yardline}%" aria-hidden="true">●</span></div><span class="drive-endzone">GOAL</span></div>`:`<h2>${g.score.home===g.score.away?'A tied scrimmage.':g.score.home>g.score.away?'Home wins.':'Away wins.'}</h2>`}
 ${active&&home&&g.version>=2?`<p>Away defense: <strong>${esc(defenseLabels[CoachGameEngine.opponentDefense(g)])}</strong></p>`:""}<p id="coach-game-result" role="status" tabindex="-1">${esc(g.message)}</p>${coachGameNotice?`<p role="status">${esc(coachGameNotice)}</p>`:''}${coachGameWarning?`<p role="status">${esc(coachGameWarning)}</p>`:''}
 ${!active?'':home?`<div class="drive-calls">${Object.entries(DriveEngine.plays).map(([id,play])=>`<button data-game-play="${id}" ${id==='kick'&&117-d.yardline>65?'disabled':''}><strong>${play.label}${id==='kick'?' · '+(117-d.yardline)+' yd':''}</strong><small>${id==='kick'&&117-d.yardline>65?'Outside the 65-yard practice limit.':play.hint}</small></button>`).join('')}</div>`:(g.version===1?'<button class="primary" data-game-opponent data-game-defense="balanced">Run opponent play</button>':`<div class="drive-calls">${Object.entries(defenseLabels).map(([id,label])=>`<button data-game-opponent data-game-defense="${id}"><strong>${label}</strong><small>${id==='run'?'Reduce rushing gains; passes become easier.':id==='pass'?'Make completions harder; leave more room for runs.':'Keep the base run and pass probabilities.'}</small></button>`).join('')}</div>`)}
 <div class="coach-new-game"><div class="coach-duration"><label for="coach-quarter-length">Quarter length for new game</label><select id="coach-quarter-length"><option value="120" ${g.quarterSeconds===120?'selected':''}>2 minutes</option><option value="900" ${g.quarterSeconds===900?'selected':''}>15 minutes</option></select></div>${typeof CoachRosters!=='undefined'?`<div><label for="coach-squad-mode">Squads for new game</label><select id="coach-squad-mode"><option value="balanced" ${!rosterMode?'selected':''}>Balanced practice squads</option><option value="roster" ${rosterMode?'selected':''}>Current roster against another club</option></select></div><div><label for="coach-opponent">Opponent for roster game</label><select id="coach-opponent">${opponents.map(team=>`<option value="${esc(team)}" ${g.matchup?.away.team===team?'selected':''}>${esc(team)}</option>`).join('')}</select></div>`:''}<button data-game-restart>Start new scrimmage</button></div>
 ${rosterMode?`<details class="roster-matchup"><summary>Practice roster ratings · ${esc(g.matchup.home.team)} vs ${esc(g.matchup.away.team)}</summary><p>Snapshots are fixed when this game starts. Missing slots use 42; estimated, projected and rookie scores are game inputs, not measured skills or calibrated predictions.</p><table><thead><tr><th>Practice rating</th><th>${esc(g.matchup.home.team)}</th><th>${esc(g.matchup.away.team)}</th></tr></thead><tbody>${[['rush','Run attack'],['pass','Pass attack'],['runDefense','Run defense'],['passDefense','Pass defense'],['kicking','Kicking']].map(([key,label])=>`<tr><th>${label}</th><td>${g.matchup.home.ratings[key]}</td><td>${g.matchup.away.ratings[key]}</td></tr>`).join('')}</tbody></table><p>Attack versus defense changes rushing gains by at most two yards and pass completion chance by at most ten percentage points. Kicker rating changes kick chance. These simplified practice rules do not resolve scheduled career weeks.</p>${['home','away'].map(side=>`<details><summary>${esc(g.matchup[side].team)} input players</summary><ul>${g.matchup[side].players.map(player=>`<li>${esc(player.position)} · ${esc(player.name)} · ${player.rating}${player.estimated?' · estimated/projected':''}</li>`).join('')}</ul><p>${26-g.matchup[side].players.length} missing practice slots use the fallback rating.</p></details>`).join('')}</details>`:''}
 <details><summary>Scrimmage backup</summary><p>Download this practice game to resume on another device. Restoring replaces only this tab’s scrimmage.</p><button data-game-export>Download scrimmage</button><button data-game-import>Restore scrimmage</button><input id="scrimmage-file" type="file" accept="application/json,.json" hidden></details>
 <details><summary>Scrimmage rules</summary><p>Four quarters, with the clock advancing only when a play is called. Possession changes after scores, punts and turnovers. Home receives first; away receives after halftime. Downs and field position carry across the first and third quarter breaks. Touchdowns score six, field goals three and safeties two. Scoring on the final play counts; tied games remain tied.</p><p>No extra points, penalties, timeouts, returns, injuries or overtime. Scoring kickoffs and safety free kicks restart at the receiving team’s 25. Missed field goals use the kick spot, with a minimum start at the receiving team’s 20. These are simplified original practice rules and uncalibrated outcomes. The opponent chooses calls from down, field position, score and clock; ${rosterMode?'roster effects use the fixed snapshots shown above.':'no hidden roster advantage is applied.'} ${g.version===1?'This saved game uses the original balanced-defense rules. Start a new scrimmage to choose defensive approaches.':'Run focus takes one yard from completed runs while making passes easier. Pass focus adds one yard to runs while reducing completions and increasing sack chances. Away defense uses distance to the first down to choose its approach. These are game mechanics, not calibrated football predictions.'} The game pauses between plays and saves only in this tab.</p></details></section>
 ${totals?`<details class="card scrimmage-stats" ${active?'':'open'}><summary>Scrimmage stats</summary><table><thead><tr><th scope="col">Measure</th><th scope="col">Home</th><th scope="col">Away</th></tr></thead><tbody>${statRows.map(([label,value])=>`<tr><th scope="row">${label}</th><td>${value(totals.home)}</td><td>${value(totals.away)}</td></tr>`).join('')}</tbody></table><p>Counts come from this scrimmage’s play log. Net yards exclude punts and kicks; third-down conversions include touchdowns.</p></details>`:''}
 ${g.history.length?`<details class="card"><summary>Play log · ${g.history.length} plays</summary><ol class="drive-log">${g.history.map(play=>`<li><b>Q${play.quarter} · ${Math.floor(play.seconds/60)}:${String(play.seconds%60).padStart(2,'0')} · ${play.team==='home'?'Home':'Away'}</b> · ${esc(DriveEngine.plays[play.call].label)}${play.defense?' · '+esc(defenseLabels[play.defense]):''} · ${esc(play.outcome)} <small>Home ${play.score.home} — Away ${play.score.away}</small></li>`).join('')}</ol></details>`:''}`;
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-coach-mode],[data-game-play],[data-game-opponent],[data-game-restart],[data-game-export],[data-game-import]');if(!button||button.disabled)return;
 if(button.dataset.coachMode){
  if(!['drive','game'].includes(button.dataset.coachMode))return;
  coachingMode=button.dataset.coachMode;try{sessionStorage.setItem(COACH_MODE_KEY,coachingMode);}catch{}
  render();document.querySelector(`[data-coach-mode="${coachingMode}"]`)?.focus({preventScroll:true});return;
 }
 loadCoachGame();
 if(button.hasAttribute('data-game-import')){document.getElementById('scrimmage-file')?.click();return;}
 if(button.hasAttribute('data-game-export')){
  const url=URL.createObjectURL(new Blob([JSON.stringify(CoachGameEngine.exportReplay(coachGame),null,2)],{type:'application/json'})),link=document.createElement('a');
  link.href=url;link.download='front-office-scrimmage.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
 }
 const previous={possession:coachGame.possession,yardline:coachGame.drive.yardline};
 if(button.hasAttribute('data-game-restart')){
  if(coachGame.status==='active'&&coachGame.calls.length&&!window.confirm('Start a new scrimmage? This practice game will be replaced.'))return;
  const duration=Number(document.getElementById('coach-quarter-length')?.value);
  if(![120,900].includes(duration))return;
  try{
   if(document.getElementById('coach-squad-mode')?.value==='roster'){
    const opponent=document.getElementById('coach-opponent')?.value;
    if(!opponentsAvailable(opponent))throw Error('Choose an available opponent roster.');
    coachGame=CoachGameEngine.create(Date.now()>>>0,duration,3,{home:CoachRosters.fromRoster(s.roster,s.team),away:CoachRosters.fromRoster(s.league[opponent].roster,opponent)});
   }else coachGame=CoachGameEngine.create(Date.now()>>>0,duration);
  }catch(error){coachGameWarning=error.message;render();return;}coachGameNotice='';
 }else{
  if(coachGame.status!=='active'||button.hasAttribute('data-game-opponent')!==(coachGame.possession==='away'))return;
  try{coachGame=CoachGameEngine.play(coachGame,button.hasAttribute('data-game-opponent')?CoachGameEngine.opponentCall(coachGame):button.dataset.gamePlay,button.hasAttribute('data-game-opponent')?(button.dataset.gameDefense||'balanced'):CoachGameEngine.opponentDefense(coachGame));}catch(error){coachGameWarning=error.message;render();return;}
 }
 saveCoachGame();if(typeof OfficeAudio!=='undefined')OfficeAudio.play('tap');render();
 if(!button.hasAttribute('data-game-restart'))animateCoachingBall(previous,{possession:coachGame.possession,yardline:coachGame.drive.yardline});
 document.querySelector('#coach-game-result')?.focus({preventScroll:true});
});

document.addEventListener('change',async event=>{
 if(event.target.id!=='scrimmage-file')return;
 const file=event.target.files?.[0];if(!file)return;
 const previous=coachGame;
 try{
  if(file.size>262144)throw Error('Choose a scrimmage backup of 256 KB or less.');
  const restored=CoachGameEngine.importReplay(JSON.parse(await file.text()));
  if(!restored)throw Error('This file is not a compatible scrimmage backup.');
  if(coachGame!==previous)throw Error('The scrimmage changed while reading the backup. Try restoring again.');
  if(coachGame.calls.length&&!window.confirm('Replace this tab’s scrimmage with the backup? Download the current scrimmage first if you need it.'))return;
  coachGame=restored;saveCoachGame();coachGameNotice='Scrimmage restored. Career saves were not changed.';render();
  document.querySelector('#coach-game-result')?.focus({preventScroll:true});
 }catch(error){coachGameWarning='Restore failed: '+error.message;render();}
 finally{event.target.value='';}
});
