const assert=require('node:assert/strict'),fs=require('node:fs');global.Engine=require('../public/engine.js');global.GM=require('../public/gm.js');global.Desk=require('../public/desk.js');const C=require('../public/campaign.js');const db=Object.fromEntries(['snapshot','players','contracts','analytics','market','prospects'].map(n=>[n,JSON.parse(fs.readFileSync('public/'+n+'.json'))]));
for(const team of Object.keys(db.contracts.teams)){
 const s=C.init(GM.build(db,team),db);assert.equal(s.team,team);assert.equal(Object.keys(s.league).length,31);assert.equal(s.league[team],undefined);assert.ok(s.roster.length>0&&s.roster.every(p=>p.team===team));assert.ok(s.expiring.length>0);const pickSet=[...s.picks,...Object.values(s.league).flatMap(t=>t.picks)];assert.equal(pickSet.length,448);assert.equal(new Set(pickSet.map(p=>p.id)).size,448);
 const fa=[...s.expiring].sort((a,b)=>GM.fair(a)-GM.fair(b))[0];
 const salary=GM.fair(fa)*1.2;
 while (salary > GM.spendable(s)) {
   const terms={salary,years:2,guarantee:.75};
   assert.throws(()=>GM.sign(s,fa,s.freeAgents.find(p=>p.id===fa.id),terms,true),/allowance|draft class/);
   const cut=s.roster.filter(p=>p.tradable && p.cutSavings>0).sort((a,b)=>b.cutSavings-a.cutSavings)[0];
   assert.ok(cut,'can create room for '+team);
   GM.release(s,cut.id);
 }
 GM.sign(s,fa,s.freeAgents.find(p=>p.id===fa.id),{salary:GM.fair(fa)*1.2,years:2,guarantee:.75},true);assert.equal(s.roster.find(p=>p.id===fa.id).team,team);C.sync(s);
 s.expiring.forEach(p=>{s.decisions[p.id]??='walk'});s.reviewed=true;GM.startDraft(s,{...db,prospects:s.prospects});while(!s.draft.done)GM.draftPlayer(s,GM.available(s,s.prospects.players).sort((a,b)=>a.draftPriority-b.draftPriority)[0].id,s.prospects.players);assert.equal(s.draft.selections.length,224);assert.ok(s.roster.every(p=>p.team===team));assert.equal(s.draft.selections.filter(p=>p.owner===team).length,team==='IND'?10:GM.build(db,team).picks.filter(p=>p.year===2027).length);assert.ok(s.budget>=0,'draft was fully funded for '+team);s.finalReviewed=true;C.startSeason(s);while(s.phase==='season')C.playWeek(s);assert.equal(s.results.games.length,17);assert.equal(s.results.wins,s.season.records[team].wins);assert.equal(Object.values(s.season.records).reduce((v,r)=>v+r.wins,0),272);const report=s.reports.at(-1);assert.equal(report.games.length,17);const comparison=report.contractComparisons.find(c=>c.playerId===fa.id);assert.ok(comparison);assert.equal(comparison.endBudgetWithout,s.budget+salary);assert.ok(Number.isFinite(comparison.expectedWithout));C.nextYear(s,db);assert.equal(s.team,team);assert.equal(s.year,2028);assert.ok(s.roster.every(p=>p.team===team));assert.equal(new Set(C.allPlayers(s).map(p=>p.id)).size,C.allPlayers(s).length);
}
assert.throws(()=>GM.build(db,'INVALID'));console.log('All 32 teams: selection, ownership, retention, complete draft, 17-game season, reports and career rollover passed.');
