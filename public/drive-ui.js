let practiceDrive=null,practiceDriveLoaded=false,practiceDriveWarning='',practiceDriveNotice='';
const PRACTICE_DRIVE_KEY='front-office-practice-drive-v1';
function loadPracticeDrive(){
 if(practiceDriveLoaded)return;
 practiceDriveLoaded=true;
 try{
  const saved=sessionStorage.getItem(PRACTICE_DRIVE_KEY);
  if(saved!==null){
   let raw;try{raw=JSON.parse(saved);}catch{}
   practiceDrive=DriveEngine.restore(raw);
   if(!practiceDrive)practiceDriveNotice=Number.isInteger(raw?.version)&&raw.version!==1?'The saved practice uses different rules. A new drive has started.':'The saved practice could not be restored. A new drive has started.';
  }
 }catch{practiceDriveWarning='Practice storage is unavailable. Reloading this page will lose this drive.';}
 if(!practiceDrive)practiceDrive=DriveEngine.create(Date.now()>>>0);
}
function savePracticeDrive(){
 try{sessionStorage.setItem(PRACTICE_DRIVE_KEY,JSON.stringify({version:1,seed:practiceDrive.seed,calls:practiceDrive.calls}));practiceDriveWarning='';}
 catch{practiceDriveWarning='Practice cannot be saved in this tab. Keep it open to finish.';}
}
function drivePage(){
 loadPracticeDrive();
 const d=practiceDrive,active=d.status==='active',clock=Math.floor(d.seconds/60)+':'+String(d.seconds%60).padStart(2,'0');
 const position=d.yardline===50?'Midfield':d.yardline<50?'Own '+d.yardline:'Opponent '+(100-d.yardline);
 const ordinals=['','1st','2nd','3rd','4th'];
 return heading('COACHING PRACTICE','Call the next play.','One drive with balanced practice squads and a simplified clock. This practice is separate from your career.')+
 `<section class="card drive-lab"><div class="drive-scoreboard"><div><small>CLOCK</small><b>${clock}</b></div><div><small>${active?'DOWN & DISTANCE':'DRIVE OVER'}</small><b>${active?ordinals[d.down]+' & '+d.toGo:d.points+' points'}</b></div><div><small>FIELD POSITION</small><b>${position}</b></div></div>
 <div class="drive-field" role="img" aria-label="Ball at ${esc(position)}, attacking the right end zone"><span class="drive-endzone">OWN</span><div class="drive-turf">${Array.from({length:9},(_,i)=>`<span class="drive-yard" style="left:${(i+1)*10}%">${(i+1)*10<=50?(i+1)*10:100-(i+1)*10}</span>`).join('')}<span class="drive-first-down" style="left:${Math.min(100,d.yardline+d.toGo)}%" aria-hidden="true"></span><span class="drive-ball" style="left:${d.yardline}%" aria-hidden="true">●</span></div><span class="drive-endzone">GOAL</span></div>
 <p id="drive-result" role="status" tabindex="-1">${esc(d.message)}</p>${practiceDriveNotice?`<p class="drive-notice" role="status">${esc(practiceDriveNotice)}</p>`:''}${practiceDriveWarning?`<p class="drive-notice" role="status">${esc(practiceDriveWarning)}</p>`:''}
 ${active?`<div class="drive-calls">${Object.entries(DriveEngine.plays).map(([id,p])=>`<button data-drive-play="${id}" ${id==='kick'&&117-d.yardline>65?'disabled':''}><strong>${p.label}${id==='kick'?' · '+(117-d.yardline)+' yd':''}</strong><small>${id==='kick'&&117-d.yardline>65?'Outside the 65-yard practice limit.':p.hint}</small></button>`).join('')}</div>`:`<p>${d.opponentPoints?'The defence scored '+d.opponentPoints+' points. ':''}Try another drive to explore a different approach.</p>`}
 <div class="inline"><button data-drive-action="restart">Start another drive</button></div>
 <details><summary>Practice rules</summary><p>Ten yards earns a first down, with up to four downs. Touchdowns score six and field goals three. The clock advances when you call a play. Extra points, penalties, timeouts and the opponent’s drive are not simulated. Play outcomes use original, uncalibrated probabilities; these are balanced practice squads rather than your actual roster.</p></details>
 </section>${d.history.length?`<details class="card"><summary>Drive log · ${d.history.length} plays</summary><ol class="drive-log">${d.history.map(play=>`<li><b>${play.label}</b> · ${esc(play.outcome)}</li>`).join('')}</ol></details>`:''}`;
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-drive-play],[data-drive-action]');
 if(!button||button.disabled)return;
 loadPracticeDrive();
 const previousYardline=practiceDrive.yardline;
 if(button.dataset.driveAction==='restart'){
  if(practiceDrive.status==='active'&&practiceDrive.calls.length&&!window.confirm('Start a new practice drive? Your current practice drive will be replaced.'))return;
  practiceDrive=DriveEngine.create(Date.now()>>>0);practiceDriveNotice='';
 }else{
  try{practiceDrive=DriveEngine.play(practiceDrive,button.dataset.drivePlay);}catch(error){practiceDriveWarning=error.message;render();return;}
 }
 savePracticeDrive();if(typeof OfficeAudio!=='undefined')OfficeAudio.play(practiceDrive.points?'stamp':'tap');render();
 if(button.dataset.drivePlay&&previousYardline!==practiceDrive.yardline&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const ball=document.querySelector('.drive-ball');
  if(ball?.animate){const shift=(previousYardline-practiceDrive.yardline)/100*ball.parentElement.getBoundingClientRect().width;ball.animate([{transform:`translate(calc(-50% + ${shift}px),-50%)`},{transform:'translate(-50%,-50%)'}],{duration:240,easing:'ease-out'});}
 }

 if(practiceDrive.status!=='active'||button.dataset.driveAction==='restart')document.querySelector('#drive-result')?.focus({preventScroll:true});
 else if(button.dataset.drivePlay)document.querySelector(`[data-drive-play="${button.dataset.drivePlay}"]`)?.focus({preventScroll:true});
});
