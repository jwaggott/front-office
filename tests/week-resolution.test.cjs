const test=require('node:test'),assert=require('node:assert/strict');
global.Engine=require('../public/engine.js');global.GM=require('../public/gm.js');const C=require('../public/campaign.js');
const db=Object.fromEntries(['snapshot','players','contracts','analytics','market','prospects'].map(n=>[n,require('../public/'+n+'.json')]));
function fresh(){const s=C.init(GM.build(db),db);s.reviewed=true;s.expiring.forEach(p=>s.decisions[p.id]='walk');GM.startDraft(s,{...db,prospects:s.prospects});while(!s.draft.done)GM.draftPlayer(s,GM.available(s,s.prospects.players).sort((a,b)=>a.draftPriority-b.draftPriority)[0].id,s.prospects.players);s.finalReviewed=true;C.startSeason(s);return s;}
test('a scheduled-week request applies once and stale requests never advance a second week',()=>{
 const s=fresh(),request=C.nextWeekRequest(s);assert.equal(request.week,1);assert.equal(request.fixtures.length,16);
 const before=structuredClone(s);request.fixtures[0].home='INVALID';assert.deepEqual(s,before);
 C.playWeek(s,request.token);assert.deepEqual(s.season.games,require('./fixtures/season-week-one.json'));const done=structuredClone(s);assert.equal(s.season.week,1);
 assert.throws(()=>C.playWeek(s,request.token),/already changed/);assert.deepEqual(s,done);
 const restored=JSON.parse(JSON.stringify(s));assert.throws(()=>C.playWeek(restored,request.token),/already changed/);
});
test('invalid later fixtures or records cannot leave a partially completed week',()=>{
 for(const type of ['fixture','record','estimate']){
  const s=fresh(),games=s.season.schedule.filter(g=>g.week===1),last=games.at(-1);
  if(type==='fixture')last.home=games[0].home;
  if(type==='record')delete s.season.records[last.away];
  if(type==='estimate')s.teamElo[last.away]=NaN;
  const before=structuredClone(s);assert.throws(()=>C.playWeek(s));assert.deepEqual(s,before);
 }
});
test('explicit week requests preserve deterministic season results, byes and one annual report',()=>{
 const a=fresh(),b=structuredClone(a);
 while(a.phase==='season')C.playWeek(a,C.nextWeekRequest(a).token);
 while(b.phase==='season')C.playWeek(b);
 assert.deepEqual(a,b);assert.equal(a.reports.length,1);assert.equal(a.season.games.length,272);assert.equal(a.results.games.length,17);
});

test('partial historical weeks, repeated games and altered standings cannot be carried forward',()=>{
 const base=fresh();C.playWeek(base);
 for(const change of [s=>s.season.games.pop(),s=>s.season.games.push(structuredClone(s.season.games[0])),s=>s.season.records[s.team].pf++]){
  const s=structuredClone(base);change(s);const before=structuredClone(s);assert.throws(()=>C.playWeek(s));assert.deepEqual(s,before);
 }
});
