const test=require('node:test'),assert=require('node:assert/strict');
const Game=require('../public/coach-game-engine.js');
function complete(seed,quarterSeconds=120){
 let game=Game.create(seed,quarterSeconds),steps=0,previous=0;
 while(game.status==='active'){
  const previousGame=game,before=structuredClone(game),call=Game.opponentCall(game);
  game=Game.play(game,call);assert.deepEqual(previousGame,before);assert.deepEqual(before.calls.length+1,game.calls.length);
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
  assert.deepEqual(Game.restore({version:1,seed,calls:game.calls,quarterSeconds:game.quarterSeconds}),game);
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
