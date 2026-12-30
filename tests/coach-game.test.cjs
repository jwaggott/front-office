const test=require('node:test'),assert=require('node:assert/strict');
const Game=require('../public/coach-game-engine.js');
function complete(seed,quarterSeconds=120,chooseDefense=()=> 'balanced'){
 let game=Game.create(seed,quarterSeconds),steps=0,previous=0;
 while(game.status==='active'){
  const previousGame=game,before=structuredClone(game),call=Game.opponentCall(game);
  game=Game.play(game,call,chooseDefense(game));assert.deepEqual(previousGame,before);assert.deepEqual(before.calls.length+1,game.calls.length);
  const elapsed=(game.quarter-1)*quarterSeconds+quarterSeconds-game.seconds;
  assert.ok(elapsed>previous);previous=elapsed;
  assert.ok(game.drive.yardline>=0&&game.drive.yardline<=100);
  assert.ok(['home','away'].includes(game.possession));assert.ok(game.score.home>=before.score.home&&game.score.away>=before.score.away);
  assert.ok(game.history.at(-1).elapsed>=1&&game.history.at(-1).elapsed<=25);
  if(game.status==='active'){assert.ok(game.drive.down>=1&&game.drive.down<=4);assert.ok(game.drive.toGo>=1);}
  assert.ok(++steps<=800);
 }
 assert.equal(previous,4*quarterSeconds);assert.equal(game.quarter,4);assert.equal(game.seconds,0);
 return game;
}
test('two-team games finish with monotonic clock, valid possessions and reproducible event replay',()=>{
 for(let seed=0;seed<80;seed++){
  const game=complete(seed,seed<5?900:120);
  assert.deepEqual(Game.restore({version:game.version,seed,calls:game.calls,quarterSeconds:game.quarterSeconds}),game);
  assert.throws(()=>Game.play(game,'run'),/over/);
 }
});
test('quarters carry a drive, halftime starts away at 25, and scoring on the final play counts',()=>{
 const state=Game.create(1);state.seconds=1;state.drive.yardline=40;state.drive.toGo=10;
 const next=Game.play(state,'short');assert.equal(state.quarter,1);assert.equal(next.quarter,2);assert.equal(next.seconds,120);
 assert.equal(next.possession,'home');assert.notEqual(next.drive.yardline,25);
 const half=structuredClone(state);half.quarter=2;half.possession='away';
 const third=Game.play(half,'short');assert.equal(third.quarter,3);assert.equal(third.possession,'away');assert.equal(third.drive.yardline,25);assert.equal(third.drive.down,1);
 const final=Game.create(1);final.quarter=4;final.seconds=1;final.drive.yardline=99;final.drive.toGo=1;
 const scored=Game.play(final,'run');assert.equal(scored.status,'final');assert.equal(scored.score.home,6);assert.equal(scored.score.away,0);
});
test('punts, failed fourth downs, missed kicks and safeties allocate possession and points',()=>{
 const punt=Game.play(Game.create(1),'punt');assert.equal(punt.possession,'away');assert.equal(punt.drive.down,1);
 const down=Game.create(1);down.drive.down=4;down.drive.toGo=80;
 const changed=Game.play(down,'short');assert.equal(changed.possession,'away');assert.equal(changed.drive.yardline,66);
 // A deliberately long kick can miss, with the simplified spot rule applied.
 const kick=Game.create(1000);kick.drive.yardline=52;
 const missed=Game.play(kick,'kick');assert.equal(missed.score.home,0);assert.equal(missed.possession,'away');assert.equal(missed.drive.yardline,55);
 let safety;
 for(let seed=0;seed<1000&&!safety;seed++){const state=Game.create(seed);state.drive.yardline=1;const result=Game.play(state,'run');if(result.score.away===2)safety=result;}
 assert.ok(safety);assert.equal(safety.possession,'away');assert.equal(safety.drive.yardline,25);
});
test('restoration uses only seed, timing mode and calls and rejects impossible histories',()=>{
 const game=Game.play(Game.create(9,900),'short');const saved={...game,score:{home:999,away:999}};
 assert.deepEqual(Game.restore(saved),game);
 for(const raw of [null,{version:99},{version:1,seed:-1,quarterSeconds:120,calls:[]},{version:1,seed:1,quarterSeconds:60,calls:[]},{version:1,seed:1,quarterSeconds:120,calls:['constructor']},{version:1,seed:1,quarterSeconds:120,calls:['kick']}])assert.equal(Game.restore(raw),null);
});

test('defensive approaches are replayed explicitly and legacy games retain original rules',()=>{
 let game=Game.create(22);game=Game.play(game,'punt');
 const before=structuredClone(game),run=Game.play(game,'run','run'),pass=Game.play(game,'run','pass');
 assert.deepEqual(game,before);assert.equal(run.calls.at(-1).defense,'run');
 assert.notDeepEqual(run,pass);assert.deepEqual(Game.restore(run),run);
 assert.equal(run.history.at(-1).defense,'run');
 const legacy=Game.play(Game.create(22,120,1),'short');
 assert.equal(typeof legacy.calls[0],'string');assert.deepEqual(Game.restore(legacy),legacy);
 assert.throws(()=>Game.play(legacy,'run','pass'),/new scrimmage/);
 assert.equal(Game.restore({...run,calls:[{play:'short',defense:'unknown'}]}),null);
 assert.equal(Game.restore({...run,calls:['short']}),null);
});
test('defense creates an explicit run tradeoff and opponent policy considers the team in possession',()=>{
 const Drive=require('../public/drive-engine.js');
 let measured=0;
 for(let seed=0;seed<100;seed++){
  const base=Drive.create(seed),r=Drive.play(base,'run','run'),p=Drive.play(base,'run','pass');
  if(r.status!=='turnover'&&r.status!=='safety'){assert.equal(p.yardline-r.yardline,2);measured++;}
 }
 assert(measured>80);
 const g=Game.create(1);g.quarter=4;g.seconds=90;g.drive.down=4;g.drive.toGo=9;g.score={home:0,away:10};
 assert.equal(Game.opponentCall(g),'deep');g.possession='away';assert.equal(Game.opponentCall(g),'punt');
 assert.equal(Game.opponentDefense(g),'pass');g.drive.toGo=1;assert.equal(Game.opponentDefense(g),'run');
});

test('mixed defensive games complete, replay and derive their stats from actual offensive plays',()=>{
 for(let seed=0;seed<15;seed++){
  const game=complete(seed,120,g=>['balanced','run','pass'][g.calls.length%3]),totals=Game.summary(game);
  assert.deepEqual(Game.restore(game),game);
  assert.deepEqual(Game.summary(Game.restore({...game,stats:{home:999}})),totals);
  for(const side of ['home','away']){
   const events=game.history.filter(e=>e.team===side&&['run','short','deep'].includes(e.call)),t=totals[side];
   assert.equal(t.plays,events.length);assert.equal(t.runPlays+t.passPlays,t.plays);
   assert.equal(t.netYards,events.reduce((n,e)=>n+e.yards,0));
   assert.equal(t.turnovers,events.filter(e=>e.turnover).length);
   assert(t.thirdDowns.converted<=t.thirdDowns.attempts);
  }
 }
 assert.equal(Game.summary(Game.create(1,120,1)),null);
});

test('portable replay backups restore both rule versions without trusting scores or stats',()=>{
 for(const version of [1,2]){
  const original=Game.play(Game.create(42,900,version),'short'),backup=Game.exportReplay(original);
  assert.equal(backup.format,'front-office-scrimmage');assert(!('score' in backup.game));
  backup.game.score={home:999,away:999};assert.deepEqual(Game.importReplay(backup),original);
  backup.game.calls.push(version===1?'punt':{play:'punt',defense:'balanced'});assert.equal(original.calls.length,1);
 }
 for(const bad of [null,{}, {format:'front-office-scrimmage',schema:2},{format:'career',schema:1},{format:'front-office-scrimmage',schema:1,game:{version:2,seed:4,quarterSeconds:120,calls:[{play:'kick',defense:'pass'}]}}])assert.equal(Game.importReplay(bad),null);
 assert.throws(()=>Game.exportReplay({}),/cannot be exported/);
});
