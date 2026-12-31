const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const dialog={open:false,innerHTML:'',addEventListener(){},showModal(){this.open=true},close(){this.open=false},querySelector(){return null}};
const ctx=vm.createContext({console,structuredClone,URL,queueMicrotask,document:{getElementById:()=>dialog,addEventListener(){},querySelector(){return null},querySelectorAll(){return[]}},window:{addEventListener(){},scrollTo(){}},location:{href:'https://game.test/'},history:{pushState(){},replaceState(){}},setTimeout,clearTimeout});
for(const f of ['engine','gm','campaign','desk','learning','scenario','roster-reference','portability','drive-engine','coach-game-engine','coach-game-ui','drive-ui','ui','launch','release','decisions','retro'])vm.runInContext(fs.readFileSync('public/'+f+'.js','utf8').replace(/\ninit\(\);/g,''),ctx,{filename:f+'.js'});
for(const expression of ['money(null)','money(undefined)','money(NaN)','money(Infinity)','num(null)','num(undefined)','num(NaN)','sign(null)'])assert.equal(vm.runInContext(expression,ctx),'Unavailable',expression);
assert.equal(vm.runInContext('money(0)',ctx),'$0.00M');assert.equal(vm.runInContext('num(0)',ctx),'0.0');assert.equal(vm.runInContext('money(-1250000)',ctx),'−$1.25M');
ctx.fixture=Object.fromEntries(['snapshot','players','contracts','analytics','market','prospects'].map(n=>[n,JSON.parse(fs.readFileSync('public/'+n+'.json'))]));
vm.runInContext('db=fixture;Object.assign(db,Scenario.build(db));',ctx);
for(const t of Object.keys(ctx.fixture.snapshot.league)){
 ctx.team=t;vm.runInContext('s=Campaign.init(GM.build(db,team),db);s.careerStarted=true;list=GM.catalog(db);byId=new Map(list.map(p=>[p.id,p]));',ctx);
 for(const fn of ['firstDecision','teamBriefing','recommendations','startScreen'])assert.equal(typeof vm.runInContext(fn+'()',ctx),'string',`${t} ${fn} renders`);
 assert.ok(vm.runInContext("GM.roles[preferredRoom()] || preferredRoom()==='all'",ctx));
 assert.match(vm.runInContext("compareCandidates(openingPlayer(),alternatives(openingPlayer()))",ctx),/above cheapest/);
 for (const fn of ['rosterPage','agents','lab','draftPage'])assert.equal(typeof vm.runInContext(fn+'()',ctx),'string');
 const choices=vm.runInContext("rosterCase(s)",ctx);
 assert.ok(choices.length>=2,t+' practice alternatives');
 assert.ok(choices.some(o=>o.room>choices[0].room && o.expected.toFixed(2)!==choices[0].expected.toFixed(2)),t+' has a genuine forecast and budget trade-off');
 assert.ok(vm.runInContext("guideText()[0].includes(teamName(s.team))",ctx));
 const backup=vm.runInContext('CareerBackup.pack(s)',ctx);ctx.backup=backup;assert.equal(vm.runInContext('validateSave(backup).team',ctx),t,`${t} portable export round-trip`);
 const actual=vm.runInContext("Math.max(0,s.picks.filter(p=>p.year===s.year).reduce((v,p)=>v+({1:5e6,2:2.2e6,3:1.4e6,4:1.2e6,5:1.1e6,6:1.05e6,7:1e6}[p.round]),0)-5e6)",ctx);
 assert.equal(vm.runInContext('rookieExposure()',ctx),actual,`${t} rookie reserve equals executed draft charge`);
}
vm.runInContext("s=Campaign.init(GM.build(db,'CHI'),db);s.reports.push({year:2027,records:{CHI:{wins:3,losses:14}}});s.mode='win';",ctx);assert.match(vm.runInContext('teamBriefing()',ctx),/LATEST SIMULATED SEASON · 2027/);assert.doesNotMatch(vm.runInContext('teamBriefing()',ctx),/Contend selectively/);
vm.runInContext("s=Campaign.init(GM.build(db,'MIN'),db);teamSearch='Minnesota';divisionFilter='all';",ctx);assert.equal((vm.runInContext('teamTiles()',ctx).match(/class="team-card"/g)||[]).length,1);vm.runInContext("teamSearch='';",ctx);assert.equal((vm.runInContext('teamTiles()',ctx).match(/class="team-card"/g)||[]).length,32);assert.equal((vm.runInContext('teamTiles()',ctx).match(/class="team-division"/g)||[]).length,8);
assert.notEqual(vm.runInContext("roomEvidence('EDGE').status",ctx),'Role assignment unverified');
vm.runInContext("s.roster.filter(p=>p.position==='EDGE').forEach(p=>{p.rawPosition='DL';delete p.depthPosition;p.positionAssumed=true})",ctx);
assert.equal(vm.runInContext("roomEvidence('EDGE').status",ctx),'Role assignment unverified');assert.equal(vm.runInContext("roomEvidence('EDGE').missing",ctx),0);
vm.runInContext("s=Campaign.init(GM.build(db,'MIN'),db);s.picks=s.picks.filter(p=>p.year!==s.year||p.round!==1);s.draft.started=true;s.draft.rookieCost=5e6;",ctx);assert.equal(vm.runInContext('rookieExposure()',ctx),7950000,'A partially drafted rookie class remains protected until its charge posts');
console.log('Release renders all 32 clubs; draft affordability matches actual costs; backup validation, current-year guidance, broad positions and picker filters pass.');

vm.runInContext("s=Campaign.init(GM.build(db,'MIN'),db);list=GM.catalog(db);byId=new Map(list.map(p=>[p.id,p]));",ctx);
vm.runInContext('office()',ctx); // Existing office initializes negotiation metadata on first render.
const before=vm.runInContext('JSON.stringify(s)',ctx);
assert.match(vm.runInContext('office()',ctx),/office-overview/);
const rated=vm.runInContext('s.roster.find(p=>!p.projected&&db.analytics.profiles[p.id]?.components?.length)',ctx);assert.ok(rated);ctx.rated=rated;
assert.match(vm.runInContext('skillPanel(rated)',ctx),/<meter/);
assert.doesNotMatch(vm.runInContext('skillPanel({...rated,projected:true})',ctx),/<meter/);
assert.equal(vm.runInContext('JSON.stringify(s)',ctx),before,'Office and skill panels do not mutate careers');
assert.doesNotMatch(vm.runInContext('startScreen()',ctx),/Try the Colts|guided Colts/);
console.log('Retro office and measured-skill panels render without changing career state; projected players have no invented skill bars.');

// Follow a real career through each required handoff, rather than assuming
// that a disabled season button explains where a new player should go.
vm.runInContext("s=Campaign.init(GM.build(db,'MIN'),db)",ctx);
assert.equal(vm.runInContext('careerNextStep().view',ctx),'roster');
vm.runInContext('s.reviewed=true',ctx);
assert.equal(vm.runInContext('careerNextStep().view',ctx),'contracts');
vm.runInContext('s.expiring.forEach(p=>GM.decline(s,p.id))',ctx);
assert.equal(vm.runInContext('careerNextStep().view',ctx),'draft');
vm.runInContext("(()=>{const p=Campaign.pool(s,db).find(p=>p.status==='UFA');Desk.send(s,p,p,{salary:1.1e6,years:1,guarantee:.5},false)})()",ctx);
assert.equal(vm.runInContext('careerNextStep().view',ctx),'contracts','Pending offers point back to the inbox');
vm.runInContext("s.negotiations.forEach(o=>o.status='withdrawn');s.budget=0",ctx);
assert.equal(vm.runInContext('careerNextStep().view',ctx),'cap','Unfunded rookie charges block the draft handoff');
vm.runInContext('s.budget=30e6;GM.startDraft(s,{...db,prospects:s.prospects});while(!s.draft.done)GM.draftPlayer(s,GM.available(s,s.prospects.players).sort((a,b)=>a.draftPriority-b.draftPriority)[0].id,s.prospects.players)',ctx);
assert.equal(vm.runInContext('careerNextStep().view',ctx),'plans');
assert.match(vm.runInContext('careerProgress()',ctx),/Review your final plan/);
vm.runInContext('s.finalReviewed=true;Campaign.startSeason(s)',ctx);
assert.equal(vm.runInContext('careerNextStep().view',ctx),'season');
vm.runInContext("while(s.phase==='season')Campaign.playWeek(s)",ctx);
assert.equal(vm.runInContext('careerNextStep().view',ctx),'results');
vm.runInContext('Campaign.nextYear(s,db)',ctx);
assert.equal(vm.runInContext('careerNextStep().view',ctx),'roster','Next year restarts the required reviews');
console.log('Career guidance follows contracts, outstanding offers, rookie funding, the draft, kickoff, annual review and next year.');

vm.runInContext("s=Campaign.init(GM.build(db,'MIN'),db)",ctx);
const openingOffice=vm.runInContext('office()',ctx);
assert.equal((openingOffice.match(/data-action="first-decision"/g)||[]).length,1,'One clear opening action');
assert.ok(openingOffice.indexOf('office-first-decision')<openingOffice.indexOf('office-overview'),'The opening decision comes before the team checklist');
assert.match(openingOffice,/You manage Minnesota Vikings/);
assert.match(openingOffice,/office-checklist/,'The team checklist is directly visible');
assert.doesNotMatch(openingOffice,/office-scene|retro-office-work/,'Main office actions do not require nested disclosure menus');
assert.doesNotMatch(openingOffice,/office-business|office-context/,'Office tools use one disclosure rather than duplicate planning sections');
console.log('Opening office prioritizes one contract decision with a visible checklist and news.');
