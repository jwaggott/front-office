const test=require('node:test'),assert=require('node:assert/strict');
const Rosters=require('../public/coach-rosters.js'),Game=require('../public/coach-game-engine.js'),Drive=require('../public/drive-engine.js');
function roster(prefix,rating){return Object.entries(Rosters.roles).flatMap(([position,n])=>Array.from({length:n},(_,i)=>({id:`${prefix}-${position}-${i}`,name:`${prefix} ${position} ${i}`,position,score:rating})));}
function matchup(){return {home:Rosters.fromRoster(roster('H',90),'HOME'),away:Rosters.fromRoster(roster('A',30),'AWAY')};}
test('practice snapshots select bounded position slots without salary influence or mutable career references',()=>{
 const input=roster('H',70),before=structuredClone(input),snapshot=Rosters.fromRoster(input,'HOME');
 assert.equal(snapshot.players.length,26);assert(Object.values(snapshot.ratings).every(n=>n===70));assert.deepEqual(input,before);
 input[0].score=0;assert.equal(snapshot.players[0].rating,70);
 const duplicatePosition=[...roster('H',70),{id:'better-qb',name:'Other QB',position:'QB',score:90,cost:1}];
 assert.equal(Rosters.fromRoster(duplicatePosition,'HOME').players.find(p=>p.position==='QB').id,'better-qb');
 const sparse=Rosters.fromRoster([{id:'ungraded',name:'Unknown grade',position:'QB',score:null}],'SPARSE');
 assert.equal(sparse.players[0].estimated,true);assert(Object.values(sparse.ratings).every(n=>n===42));
 assert.deepEqual(Rosters.fromRoster(roster('H',70).map(p=>({...p,cost:999999999})),'HOME'),snapshot);
});
test('restored ratings are derived from whitelisted players and invalid snapshots are rejected',()=>{
 const m=matchup(),raw=structuredClone(m);raw.home.ratings.rush=999;raw.home.players[0].privateField='not exported';
 assert.deepEqual(Rosters.matchup(raw),m);
 for(const changed of [null,{...m.home,players:[m.home.players[0],m.home.players[0]]},{...m.home,players:[{...m.home.players[0],rating:true}]},{...m.home,players:[{...m.home.players[0],name:'x'.repeat(121)}]}])assert.equal(Rosters.restore(changed),null);
 assert.equal(Rosters.matchup({home:m.home,away:m.home}),null);
 assert.throws(()=>Game.create(1,120,3),/valid/);
});
test('roster advantages change original practice mechanics while neutral inputs preserve old results',()=>{
 const strong=Rosters.effects(matchup(),'home'),weak=Rosters.effects(matchup(),'away');
 let compared=0,strongPass=0,weakPass=0;
 for(let seed=0;seed<1000;seed++){
  const drive=Drive.create(seed),a=Drive.play(drive,'run','balanced',strong),b=Drive.play(drive,'run','balanced',weak);
  if(a.status!=='turnover'){assert.equal(a.yardline-b.yardline,4);compared++;}
  if(Drive.play(drive,'short','balanced',strong).message.includes('Quick pass:'))strongPass++;
  if(Drive.play(drive,'short','balanced',weak).message.includes('Quick pass:'))weakPass++;
  assert.deepEqual(Drive.play(drive,'short'),Drive.play(drive,'short','balanced',{runEdge:0,passEdge:0,kicking:50}));
 }
 assert(compared>900);assert(strongPass>weakPass);
});
test('roster games complete and portable replay retains its fixed inputs and derived summary',()=>{
 for(let seed=0;seed<10;seed++){
  let game=Game.create(seed,seed===0?900:120,3,matchup()),count=0;
  while(game.status==='active'){game=Game.play(game,Game.opponentCall(game),Game.opponentDefense(game));assert(++count<800);}
  const restored=Game.importReplay(Game.exportReplay(game));assert.deepEqual(restored,game);assert.deepEqual(Game.summary(restored),Game.summary(game));
 }
});
