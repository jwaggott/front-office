'use strict';
function skillPanel(p){
 const evidence=p.ratingReference||db.analytics.profiles[p.id];
 const components=p.projected?[]:(evidence?.components||p.components||[]).filter(c=>Number.isFinite(c.percentile));
 return `<section class="skill-panel"><span class="eyebrow">SCOUTING REPORT</span><h3>What makes ${esc(p.name)} valuable?</h3>${components.length?`<p>Position-relative production percentiles. These describe observed results, not measured speed, strength or film grades.</p><dl class="skill-list">${components.map(c=>`<div><dt>${esc(c.label)}</dt><dd><strong>${num(c.percentile)}</strong><span> / 100 percentile</span><meter min="0" max="100" value="${Math.max(0,Math.min(100,c.percentile))}" aria-label="${esc(c.label)} percentile">${num(c.percentile)}</meter></dd></div>`).join('')}</dl><p class="note">Higher percentile means a better observed result, including for lower-is-better rates. Evidence: ${esc(evidence?.asOf||s.originAsOf||db.analytics.asOf)}. Sample size and role affect interpretation; these bars are not additional simulation inputs.</p>`:`<p>No measured skill breakdown is available for this player. ${p.projected?'The displayed rating is a simulation projection.':'Available evidence does not support individual skill ratings.'} Speed, catching and other unmeasured attributes are not invented.</p>`}</section>`;
}
const retroPlayerFile=file;
file=function(id){retroPlayerFile(id);const p=player(id);if(!p)return;const panel=document.createElement('div');panel.innerHTML=skillPanel(p);$('dialog').querySelector('.file-top')?.after(panel);};
function retroRoom(){const p=s.roster.find(p=>!p.projected&&(p.ratingReference?.components||db.analytics.profiles[p.id]?.components||p.components)?.length)||(typeof openingPlayer==='function'&&openingPlayer())||s.roster[0];return `<section class="retro-room" aria-label="Your front office"><div class="room-heading"><span class="eyebrow">${esc(teamName(s.team))} · ${s.year}</span><h1>Your front office.</h1><p>Every move starts with a plan.</p></div><div class="room-doors" aria-label="Office departments"><button data-go="roster">Roster</button><button data-go="contracts">Contracts</button><button data-go="trades">Trade desk</button><button data-go="draft">Draft room</button><button data-go="season">Season</button></div></section>${p?`<section class="retro-scout card"><div class="scout-person">${playerPortrait(p,'file-portrait')}<div><span class="eyebrow">ON YOUR SCOUTING DESK</span><h2>${esc(p.name)}</h2><p>${esc(p.position)} · ${p.score==null?'Unrated':num(p.score)+' GPI'}</p>${btn('Open scouting report','file',`data-id="${esc(p.id)}" class="primary"`)}</div></div>${skillPanel(p)}</section>`:''}`;}
const retroOfficeBody=office;
office=function(){
 const decision=firstDecision(),room=retroRoom(),split=room.indexOf('<section class="retro-scout');
 const scene=(split<0?room:room.slice(0,split)).replace('<h1>','<h2>').replace('</h1>','</h2>');
 const scout=split<0?'':room.slice(split);
 const business=retroOfficeBody().replace(decision,'').replace(/<h1(\s[^>]*)?>/g,'<h2$1>').replace(/<\/h1>/g,'</h2>');
 return `${decision?`<div class="office-first-decision">${decision}</div>`:'<h1>Your front office.</h1>'}<details class="office-scene"><summary>Look around your office</summary><div class="office-command">${scene}${scout}</div></details><div class="office-ledger-strip"><div><small>SPENDING ROOM</small><strong>${money(GM.spendable(s))}</strong></div><div><small>ROSTER</small><strong>${s.roster.length} players</strong></div><div><small>FRANCHISE CALENDAR</small><strong>${s.year} · ${esc(s.phase)} · Day ${s.day}</strong></div></div><details class="office-business"><summary>Team planning and tools</summary><div class="retro-office-work">${business}</div></details>`;
};

const retroStart=startScreen;
startScreen=function(){return retroStart().replace('<section class="start-intro">','<section class="start-intro"><div class="start-office-art" role="img" aria-label="Pixel art general manager office overlooking a football stadium"></div>').replace('THE NEXT MOVE IS YOURS','GENERAL MANAGER SIMULATION').replace("Run your team's front office","Your franchise starts here.").replace('Choose any of the 32 franchises to see its roster, spending room and team-specific opening decision.','Select a team below to open your office.');};
// Keep required career steps visible outside the secondary tools menu.
function careerNextStep(state=s) {
 if(state.phase==='season') return {view:'season',title:'Play your next week',detail:'Your roster is locked for the regular season.',label:'Open season centre'};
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
 const next=careerNextStep(),done=GM.tasks(s).filter(t=>t.done).length;
 return `<section class="career-progress" aria-label="Career progress"><div><span class="eyebrow">${s.phase==='offseason'?'NEXT STEP · '+done+' OF 6 REQUIREMENTS COMPLETE':'NEXT STEP'}</span><h2>${esc(next.title)}</h2><p>${esc(next.detail)}</p></div><button class="primary" data-go="${next.view}">${esc(next.label)}</button></section>`;
}
const retroRender=render;
render=function(){retroRender();const app=$('app');if(app)app.classList?.toggle('retro-career',!onStart);if(!onStart&&s&&!(view==='office'&&editable()&&openingPlayer()&&!s.reviewed&&!Object.keys(s.decisions).length))document.querySelector('main')?.insertAdjacentHTML('afterbegin',careerProgress());};
