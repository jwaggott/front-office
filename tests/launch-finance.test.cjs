const assert=require('node:assert/strict'),fs=require('node:fs');
global.Engine=require('../public/engine.js');global.GM=require('../public/gm.js');global.Desk=require('../public/desk.js');const C=require('../public/campaign.js');
const db=Object.fromEntries(['snapshot','players','contracts','analytics','market','prospects'].map(n=>[n,JSON.parse(fs.readFileSync('public/'+n+'.json'))]));
const a=C.init(GM.build(db,'DEN'),db),b=C.init(GM.build(db,'MIN'),db);
assert.equal(a.league.MIN.budget,b.budget);assert.equal(b.league.DEN.budget,a.budget);
assert.deepEqual(C.fixtures(a),C.fixtures(b),'selected team must not change league schedule');
for(const year of [2027,2028,2029,2030]){a.year=year;const schedule=C.fixtures(a);assert.equal(schedule.length,272);for(let w=5;w<=12;w++)assert.equal(schedule.filter(g=>g.week===w).length,14);for(const team of Object.keys(db.snapshot.league)){const own=schedule.filter(g=>g.home===team||g.away===team);assert.equal(own.length,17);assert.ok([8,9].includes(own.filter(g=>g.home===team).length));assert.equal(new Set(own.map(g=>g.week)).size,17);assert.ok(own.every(g=>g.home!==g.away));assert.equal(new Set(own.map(g=>g.home===team?g.away:g.home)).size,14);assert.equal(Array.from({length:8},(_,i)=>i+5).filter(w=>!own.some(g=>g.week===w)).length,1);}for(const rival of ['GB','CHI','DET']){assert.equal(schedule.filter(g=>g.home==='MIN'&&g.away===rival).length,1);assert.equal(schedule.filter(g=>g.away==='MIN'&&g.home===rival).length,1)}}
a.year=2027;assert.notDeepEqual(C.fixtures(a),C.fixtures({...a,year:2028}));
assert.ok(GM.pickValue({round:1,year:2027,overall:1})>GM.pickValue({round:1,year:2027,overall:32})*1.8);
const target=a.expiring[0],fa=a.freeAgents.find(f=>f.id===target.id),salary=Math.ceil(GM.fair(target)*1.2/1e5)*1e5;a.budget=1e8;GM.sign(a,target,fa,{salary,years:3,guarantee:1},true);C.sync(a);
let signed=a.roster.find(p=>p.id===target.id);assert.equal(signed.guaranteesRemaining,3*salary);
a.phase='review';a.results={wins:8};a.season={records:Object.fromEntries(Object.keys(db.snapshot.league).map(t=>[t,{wins:8,losses:9}]))};C.nextYear(a,db);
signed=a.roster.find(p=>p.id===target.id);assert.equal(signed.guaranteesRemaining,2*salary);assert.equal(signed.dead,2*salary);assert.equal(signed.cutSavings,-salary,'accelerated remaining guarantees cannot be escaped for free');
const before=a.budget;GM.release(a,target.id);assert.equal(a.budget,before-salary);assert.ok(C.pool(a,db).some(p=>p.id===target.id));assert.equal(a.deadCharges.find(d=>d.playerId===target.id).amount,2*salary);
const rights=b.expiring.find(p=>p.status==='RFA')||b.expiring[0];b.freeAgents.find(f=>f.id===rights.id).status='RFA';GM.decline(b,rights.id);assert.equal(b.freeAgents.find(f=>f.id===rights.id).status,'Simulated UFA');assert.equal(b.log.at(-1).kind,'Rights declined');
const draft=C.init(GM.build(db),db);draft.negotiations=[{year:draft.year,status:'pending'}];assert.throws(()=>GM.startDraft(draft,db),/pending offers/);
const c27=C.generateClass(2027),c28=C.generateClass(2028);assert.equal(c27.players.filter(p=>c28.players.some(q=>q.name===p.name)).length,0);assert.ok(new Set(c28.players.map(p=>p.uncertainty)).size>5);
console.log('Shared schedules/division games/bye, consistent team budgets, slot values, guarantees, release market, rights and draft gates passed.');
