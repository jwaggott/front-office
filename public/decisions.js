function roomGain(player) {
  const base = s.roster.filter(p=>p.id!==player.id && p.position===player.position);
  const score = roster => GM.strength(roster).groups[player.position]?.score ?? 0;
  return score([...base,player])-score(base);
}
function preferredRoom() {
  const available = [...owned().filter(p=>p.team!==s.team),...Campaign.pool(s,db)];
  const rooms = Object.entries(GM.strength(s.roster).groups).sort(([a,x],[b,y])=>
    GM.weights[b]*(75-y.score)-GM.weights[a]*(75-x.score));
  return rooms.find(([pos])=>available.some(p=>p.position===pos && Number.isFinite(p.score) && p.confidence>=.4 && roomGain(p)>.05))?.[0] || 'all';
}
function depthConsequence(p) {
  const next = GM.strength(s.roster.filter(q=>q.id!==p.id)).groups[p.position]?.players[0];
  return next ? 'Best returning option: '+esc(next.name)+' · '+money(next.cost)+' already committed.' : 'No returning player is assigned to this role.';
}
function marketFit(p, pool) {
  const gap = offerPrice(p)-GM.spendable(s);
  if(gap<=0) return money(-gap)+' left at the opening offer';
  const alt=pool.filter(q=>q.id!==p.id && q.position===p.position && ['UFA','Void','Simulated UFA'].includes(q.status) && offerPrice(q)<=GM.spendable(s)).sort((a,b)=>(b.score??-1)-(a.score??-1))[0];
  return money(gap)+' short at the opening offer. '+(alt?'Affordable alternative: '+esc(alt.name)+' at '+money(offerPrice(alt))+'.':'No affordable same-position option in these results.');
}
function compareCandidates(p, options) {
  const choices=[p,...options], cheapest=Math.min(...choices.map(offerPrice));
  return '<h3>One year, 50% guaranteed</h3><div class="comparison-grid">'+choices.map(q=>{
    const price=offerPrice(q);
    return `<div><h3>${esc(q.name)}</h3><b>${money(price)} / year</b><p>${money(GM.spendable(s)-price)} left · ${money(price-cheapest)} above cheapest.</p><p>${q.score==null?'Unrated · model uses a neutral estimate':num(q.score)+(q.projected?' projected':' measured')+' GPI'} · ${sign(roomGain(q))} modeled position-room gain.</p></div>`;
  }).join('')+'</div><p>A higher salary alone adds no performance. Unrated players have an assumed grade, so the model cannot establish their actual advantage.</p>';
}
function rosterCase(state) {
  const base=GM.strength(state.roster);
  const options=state.roster.filter(p=>p.tradable && p.cutSavings>0).map(player=>{
    const roster=state.roster.filter(p=>p.id!==player.id);
    return {player,roster,loss:base.score-GM.strength(roster).score};
  }).sort((a,b)=>b.loss-a.loss || b.player.cutSavings-a.player.cutSavings);
  const first=options[0];
  const other=options.slice(1).sort((a,b)=>b.player.cutSavings-a.player.cutSavings || a.loss-b.loss)[0];
  return [{roster:state.roster},first,other].filter(Boolean).map(o=>{
    const player=o.player;
    const savings=player?.cutSavings||0;
    const scenario={...state,roster:o.roster,budget:state.budget+savings};
    const projection=Campaign.preview(scenario);
    const room=player && GM.strength(o.roster).groups[player.position];
    return {label:player?'Release '+player.name:'Keep the roster',role:player?.position||'',savings,retained:player?GM.retainedCharge(player,'release'):0,
      replacement:room?.players[0]?.name,positionBefore:player && base.groups[player.position].score,positionAfter:room?.score,
      room:GM.spendable(scenario),expected:projection.expected,loss:o.loss||0};
  });
}
let coachingCase=[],selectedOption=-1;
const guideTitles=['Your situation','Roster and strategy','Try a decision','Contracts and free agency','Trades and the calendar','Draft and final review','Season and annual report','Save and resume'];
function guideText(){
 const spend=GM.spendable(s),pending=s.expiring.filter(p=>!s.decisions[p.id]);
 return [
  `You manage ${teamName(s.team)} in the ${s.year} ${s.phase}. You have ${money(spend)} after rookie costs. Your job is to decide where each dollar helps most. ${s.phase==='offseason'?'Start with expiring contracts, then draft and review your plan.':s.phase==='season'?'Your roster is locked. Play the next week in Season centre.':'Review your annual report before entering the next offseason.'}`,
  `${pending.length} expiring contracts await a decision. ${pending[0]?'Start with '+pending[0].name+'. ':''}Compare returning depth with replacements. Win now prioritizes immediate production. Rebuild emphasizes future flexibility. GPI measures production against players at the same position. Missing evidence leaves more uncertainty.`,
  'A release can fund another move while weakening your roster. Compare the options below using your current players. Choose one to inspect the consequences, or continue the tour.',
  'Compare the annual charge with what you can spend after rookies. A longer deal can reduce annual pay while increasing guaranteed money. Set salary, years and guarantee, send the offer, advance one day, then accept, revise or withdraw the reply. Sending an offer alone does not sign a player.',
  'At the Trade desk, choose a partner and put players or picks on both sides. Check each club’s spending room and what you would give up. Sending a package opens negotiations. Advancing the calendar can bring replies, expire offers and let other clubs move.',
  'Scout prospects by position, projected grade and uncertainty. Resolve open offers before locking picks. On the clock, pick a player or delegate. Check your rookie bill and review your final plan before starting the season.',
  'Season centre plays your schedule one week at a time. Compare actual wins with expected wins in Annual reports. The same-game comparison helps separate roster changes from luck. Review spending, future guarantees and your own decision notes before beginning the next year.',
  'Each franchise keeps its own career in this browser. Use Export save to move a career to another browser and Restore save to reopen it. Replay this guide using Tutorial in your office.'];
}
const helpTopics=[
 ['Budget and rookie costs',/cap space|salary cap|budget|spend|allowance|rookie cost|afford|money(?!ball)|reserve/i,()=>`Your allowance is ${money(s.budget)}. Your picks need ${money(GM.rookieExposure(s))} above the protected reserve, leaving ${money(GM.spendable(s))} to spend. Open Cap planner to compare a release or trade.`],
 ['First move and strategy',/start|first|next|strategy|rebuild|win now|stuck|checklist/i,()=>guideText()[0]+' '+guideText()[1]],
 ['Ratings and Moneyball',/rating|gpi|moneyball|grade|evidence|unrated|value/i,()=> 'A measured GPI near 50 is around average within a position. Veterans without a measured composite have a roster-based estimate. Moneyball estimates how adding a player changes that position group per dollar spent.'],
 ['Releasing a player',/cut|releas|drop|dead/i,()=> 'A release removes a player from the roster. Remaining guarantees can reduce the savings. Inspect the release preview in Roster and compare who would fill the role.'],
 ['Signing and guarantees',/contract|sign|guarantee|salary|agent|retain|offer|expir/i,()=>guideText()[3]],
 ['Trading and deadlines',/trad|counter|day|deadline|calendar/i,()=>guideText()[4]],
 ['Draft and delegation',/draft|pick|delegate|scout/i,()=>guideText()[5]],
 ['Season and results',/season|report|win|simulat|forecast|playoff/i,()=>guideText()[6]],
 ['Saving a career',/save|switch|export|restore|resume/i,()=>guideText()[7]]
];
function caseOptions() {
 return coachingCase.map((o,i)=>btn(esc(o.label)+(o.role?' · '+esc(o.role):''),'tutorial-option',`data-id="${i}" aria-pressed="${i===selectedOption}"`)).join(' ');
}
function caseReport(){
 return '<div class="table-wrap"><table><thead><tr><th>Practice choice</th><th>Spendable room</th><th>Projected wins</th></tr></thead><tbody>'+coachingCase.map(o=>`<tr><th>${esc(o.label)}</th><td>${money(o.room)}</td><td>${o.expected.toFixed(2)}</td></tr>`).join('')+'</tbody></table></div><p>Each forecast uses the same opponents. Savings stay unspent in this comparison. Actual season records can coincide.</p>';
}
function showTour(i){
 if(onStart){$('dialog').close();document.querySelector('#teamSearch')?.focus();return}
 tour=i;
 if(i===2){coachingCase=rosterCase(s);selectedOption=-1}
 const content=guideText()[i];
 modal(guideTitles[i],`<p>${esc(content)}</p>${i===2?caseOptions()+'<p id="caseAnswer" role="status"></p>':''}
 <details><summary>Ask about this game</summary><form id="coachAsk"><label>Your question<input id="coachQuestion" placeholder="How much can I spend?" maxlength="200"></label><button>Ask</button></form><div class="inline">${helpTopics.map(([label],k)=>btn(label,'tutorial-topic',`data-id="${k}"`)).join(' ')}</div><p id="coachAnswer" role="status"></p></details>`);
 const dialog=$('dialog');dialog.querySelector('.eyebrow').textContent=teamName(s.team)+' · Tutorial '+(i+1)+' of '+guideTitles.length;
 dialog.querySelector('.dialog-actions').innerHTML=btn('Leave tutorial','close')+(i?btn('Back','tutorial-back'):'')+btn(i===guideTitles.length-1?'Finish tutorial':'Next','tutorial-next','class="primary"');
 const title=dialog.querySelector('h2');title.tabIndex=-1;title.focus();
}
document.addEventListener('submit',event=>{
 if(event.target.id!=='coachAsk')return;
 event.preventDefault();
 const q=$('coachQuestion').value.trim();
 const hit=helpTopics.find(([,pattern])=>pattern.test(q));
 $('coachAnswer').textContent=hit?hit[2]():'I can explain the game topics listed above. Choose the closest one or rephrase your question.';
});
function tutorialAction(name,id){
 if(name==='tutorial-topic'){$('coachAnswer').textContent=helpTopics[Number(id)][2]();return}
 if(name==='tutorial-option'){
  selectedOption=Number(id);const o=coachingCase[selectedOption];
  const explanation=o.role
    ? money(o.savings)+' freed, with '+money(o.retained)+' retained on your cap. '+(o.replacement?o.replacement+' leads the remaining '+o.role+' group.':'The scenario has no remaining '+o.role+' player.')+' Modeled '+o.role+' strength moves from '+o.positionBefore.toFixed(1)+' to '+o.positionAfter.toFixed(1)+'. '
    : 'Keeping your roster preserves your current depth and cap commitments. ';
  $('caseAnswer').textContent=explanation+'Spendable room: '+money(o.room)+'. Projected wins: '+o.expected.toFixed(2)+' (current roster: '+coachingCase[0].expected.toFixed(2)+'). This practice choice does not change your career.';
  $('dialog').querySelectorAll('[data-action="tutorial-option"]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.id)===selectedOption)));return;
 }
 if(name==='tutorial-back'){showTour(Math.max(0,tour-1));return}
 if(tour===guideTitles.length-1){tour=-1;$('dialog').close();return}showTour(tour+1);
}
function practiceAction(name){
 if(name==='practice-report'){coachingCase=rosterCase(s);modal(teamName(s.team)+' · decision comparison',caseReport());return}
 showTour(2);
}
const renderWithGuide=render;
render=function(){
 renderWithGuide();
 if(onStart||!s?.careerStarted||s.guide?.teamBriefingSeen||careerConflict)return;
 const career=s;
 queueMicrotask(()=>{
  if(s!==career||onStart||s.guide?.teamBriefingSeen||$('dialog').open)return;
  s.guide??={step:0};s.guide.teamBriefingSeen=true;save();showTour(0);
 });
};

function labPricePanel(p) {
 const market=Campaign.pool(s,db).some(q=>q.id===p.id);
 const price=market?offerPrice(p):p.cost;
 if(!Number.isFinite(price)||!price)return '';
 const gain=roomGain(p),remaining=GM.spendable(s)-price;
 return `<section><h3>Reproduce the Moneyball comparison</h3><p>${sign(gain)} position-room GPI ÷ ${money(price)} = ${num(gain/Math.max(1,price/1e6))} room GPI per $1M. The denominator has a $1M floor.</p>
 <label>Try a different annual ${market?'offer':'incoming charge'} ($M)<input id="labPrice" type="number" min="0.1" step="0.1" value="${(price/1e6).toFixed(2)}" data-gain="${gain}"></label>
 <p id="labPriceResult" role="status">${money(remaining)} remaining after estimated rookie charges.</p><p>Changing this price leaves your career untouched. Trade comparisons exclude the assets exchanged.</p></section>`;
}
const evidenceFile=file;
file=function(id){
 evidenceFile(id);
 const p=player(id);
 if(view==='lab'&&p) $('dialog').querySelector('.dialog-actions').insertAdjacentHTML('beforebegin',labPricePanel(p));
};
document.addEventListener('input', event=>{
 const input=event.target;
 if(input.id!=='labPrice')return;
 const millions=input.valueAsNumber, out=$('labPriceResult');
 out.textContent=Number.isFinite(millions)&&millions>0
   ? num(Number(input.dataset.gain)/Math.max(1,millions))+' room GPI per $1M · '+money(GM.spendable(s)-millions*1e6)+' remaining after estimated rookie charges.'
   : 'Enter a positive price in millions.';
});
init();
