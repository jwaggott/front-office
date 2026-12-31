'use strict';
function skillPanel(p){
 const evidence=p.ratingReference||db.analytics.profiles[p.id];
 const components=p.projected?[]:(evidence?.components||p.components||[]).filter(c=>Number.isFinite(c.percentile));
 return `<section class="skill-panel"><span class="eyebrow">SCOUTING REPORT</span><h3>What makes ${esc(p.name)} valuable?</h3>${components.length?`<p>Position-relative production percentiles. These describe observed results, not measured speed, strength or film grades.</p><dl class="skill-list">${components.map(c=>`<div><dt>${esc(c.label)}</dt><dd><strong>${num(c.percentile)}</strong><span> / 100 percentile</span><meter min="0" max="100" value="${Math.max(0,Math.min(100,c.percentile))}" aria-label="${esc(c.label)} percentile">${num(c.percentile)}</meter></dd></div>`).join('')}</dl><p class="note">Higher percentile means a better observed result, including for lower-is-better rates. Evidence: ${esc(evidence?.asOf||s.originAsOf||db.analytics.asOf)}. Sample size and role affect interpretation; these bars are not additional simulation inputs.</p>`:`<p>No measured skill breakdown is available for this player. ${p.projected?'The displayed rating is a simulation projection.':'Available evidence does not support individual skill ratings.'} Speed, catching and other unmeasured attributes are not invented.</p>`}</section>`;
}
const retroPlayerFile=file;
file=function(id){retroPlayerFile(id);const p=player(id);if(!p)return;const panel=document.createElement('div');panel.innerHTML=skillPanel(p);$('dialog').querySelector('.file-top')?.after(panel);};
function retroRoom(){const p=s.roster.find(p=>!p.projected&&(p.ratingReference?.components||db.analytics.profiles[p.id]?.components||p.components)?.length)||(typeof openingPlayer==='function'&&openingPlayer())||s.roster[0];return `<section class="retro-room" role="img" aria-label="Your office overlooking the stadium"></section>${p?`<section class="retro-scout card"><div class="scout-person">${playerPortrait(p,'file-portrait')}<div><span class="eyebrow">ON YOUR SCOUTING DESK</span><h2>${esc(p.name)}</h2><p>${esc(p.position)} · ${p.score==null?'Unrated':num(p.score)+' GPI'}</p>${btn('Open scouting report','file',`data-id="${esc(p.id)}" class="primary"`)}</div></div>${skillPanel(p)}</section>`:''}`;}
const retroOfficeBody=office;
office=function(){
 const decision=firstDecision(),tasks=GM.tasks(s),dest={roster:'roster',contracts:'contracts',draft:'draft',offers:'contracts',cap:'cap',review:'plans'};
 const next=careerNextStep();
 return `${decision?`<div class="office-first-decision">${decision}</div>`:'<h1>Your front office.</h1>'}
 <section class="office-overview" aria-label="Team planning"><div class="office-checklist"><h2>${s.phase==='offseason'?'Your offseason':'Your season'}</h2>${s.phase==='offseason'?tasks.map(t=>`<button data-go="${dest[t.id]||'plans'}"><span class="task-state">${t.done?'✓':'○'}</span><span>${esc(t.label)}</span><small>${t.done?'Done':'Open'}</small></button>`).join(''):`<p>${esc(next.detail)}</p><button class="primary" data-go="${next.view}">${esc(next.label)}</button>`}</div><div class="office-briefing"><h2>League news</h2>${s.news.slice(0,2).map(n=>`<article><small>Day ${n.day}</small><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p></article>`).join('')||'<p>No new league news.</p>'}<button data-go="news">All league news →</button></div></section>
 <section class="office-practice"><h2>Try a decision</h2><p>Explore a roster move without changing your career.</p>${btn('Explore a roster decision','practice-start')} ${btn('View scenario comparison','practice-report')}</section>`;
};

const retroStart=startScreen;
startScreen=function(){return retroStart().replace('<section class="start-intro">','<section class="start-intro"><div class="start-office-art" role="img" aria-label="Pixel art general manager office overlooking a football stadium"></div>').replace('THE NEXT MOVE IS YOURS','GENERAL MANAGER SIMULATION').replace('Choose any of the 32 franchises to see its roster, spending room and team-specific opening decision.','Select a team below to open your office.');};
// Keep required career steps visible outside the secondary tools menu.
function careerNextStep(state=s) {
 if(state.phase==='season') return {view:'season',title:'Play week '+((state.season?.week||0)+1),detail:(state.season?.week||0)+' weeks completed. Your roster is locked for the regular season.',label:'Open season centre'};
 if(state.phase==='review') return {view:'results',title:'Your annual report is ready',detail:'Review the season before starting the next offseason.',label:'Read annual report'};
 const tasks=GM.tasks(state),pending=id=>!tasks.find(t=>t.id===id)?.done;
 if(pending('roster')) return {view:'roster',title:'Review your roster',detail:'Check your returning players, then mark the roster reviewed.',label:'Open roster'};
 if(pending('contracts')) {
  const count=state.expiring.filter(p=>!state.decisions[p.id]).length;
  return {view:'contracts',title:'Decide on expiring contracts',detail:count+' '+(count===1?'player needs':'players need')+' a decision. Negotiate or let them enter the market.',label:'Open contracts'};
 }
 if(pending('offers')) return {view:'contracts',title:'Resolve your open negotiations',detail:'Review replies or withdraw offers before locking the draft and season.',label:'Review negotiations'};
 if(pending('cap') || (!state.draft.done && GM.spendable(state)<0)) return {view:'cap',title:'Make room in your budget',detail:'Cover your commitments and remaining rookie charges before continuing.',label:'Open cap planner'};
 if(pending('draft')) return {view:'draft',title:state.draft.started?'Finish your draft':'Build your draft class',detail:state.draft.started?'Choose your remaining players or delegate the picks.':'Scout the class, then lock your picks to start the draft.',label:state.draft.started?'Continue draft':'Open draft room'};
 if(pending('review')) return {view:'plans',title:'Review your final plan',detail:'Check the costs and trade-offs, then confirm your review.',label:'Open final review'};
 return {view:'plans',title:'You’re ready for kickoff',detail:'Start the regular season from your final review.',label:'Start your season'};
}
function careerProgress() {
 const next=careerNextStep(),tasks=GM.tasks(s),done=tasks.filter(t=>t.done).length;
 if(next.view===view&&['roster','contracts'].includes(view))return '';
 if(next.view===view)return `<p class="career-current" role="status">${esc(next.detail)}</p>`;
 return `<section class="career-progress" aria-label="Career progress"><div><span class="eyebrow">${s.phase==='offseason'?'NEXT STEP · '+done+' OF '+tasks.length+' REQUIREMENTS COMPLETE':'NEXT STEP'}</span><h2>${esc(next.title)}</h2><p>${esc(next.detail)}</p></div><button class="primary" data-go="${next.view}">${esc(next.label)}</button></section>`;
}
const retroRender=render;
render=function(){retroRender();const app=$('app');if(app)app.classList?.toggle('retro-career',!onStart);document.querySelectorAll('main .eyebrow').forEach(n=>{if(!n.closest('.career-progress'))n.remove()});if(!onStart&&s&&!['drive','tools','sources','ratings','learning'].includes(view)&&!(view==='office'&&editable()&&openingPlayer()&&!s.reviewed&&!Object.keys(s.decisions).length))document.querySelector('main')?.insertAdjacentHTML('afterbegin',careerProgress());};
