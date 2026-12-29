const {test}=require('node:test'),assert=require('node:assert/strict');
const Drive=require('../public/drive-engine.js');
test('practice is deterministic, immutable and replayable from seed and calls',()=>{
 let state=Drive.create(1234),original=JSON.stringify(state);
 const next=Drive.play(state,'short');assert.equal(JSON.stringify(state),original);
 assert.deepEqual(next,Drive.play(state,'short'));
 assert.deepEqual(Drive.restore({version:1,seed:next.seed,calls:next.calls}),next);
 assert.equal(Drive.restore({version:1,seed:1,calls:['not-a-play']}),null);
 assert.throws(()=>Drive.play(state,'kick'),/65-yard/);
 assert.throws(()=>Drive.create(-1),/valid practice seed/);
 assert.throws(()=>Drive.play(state,'__proto__'),/available play/);
 assert.throws(()=>Drive.play({...state,seconds:NaN},'run'),/Invalid practice/);
});
test('many play-call sequences preserve downs, field, clock and scoring boundaries',()=>{
 const statuses=new Set();
 for(let seed=0;seed<1500;seed++){
  let state=Drive.create(seed),count=0;
  while(state.status==='active'){
   const choices=['run','short','deep'];
   const call=seed%7===0&&state.yardline>=52?'kick':choices[(seed+count)%3];
   const previous=state;state=Drive.play(state,call);count++;
   assert.ok(state.seconds>=0&&state.seconds<previous.seconds);
   assert.ok(state.yardline>=0&&state.yardline<=100);
   assert.ok(state.down>=1&&state.down<=4);
   assert.ok(state.toGo>=1&&state.toGo<=100);
   assert.ok([0,3,6].includes(state.points));assert.ok([0,2].includes(state.opponentPoints));
   assert.ok(count<=24);
  }
  statuses.add(state.status);
  assert.deepEqual(Drive.restore({version:1,seed:state.seed,calls:state.calls}),state);
  assert.throws(()=>Drive.play(state,'run'),/drive is over/);
  assert.equal(Drive.restore({version:1,seed:state.seed,calls:[...state.calls,'run']}),null);
 }
 for(const status of ['touchdown','field-goal','turnover','downs','time'])assert.ok(statuses.has(status),status);
});
test('first downs and fourth-down conversions use the gain, with no fifth down',()=>{
 let converted=false,stopped=false;
 for(let seed=0;seed<300&&(!converted||!stopped);seed++){
  const state={...Drive.create(seed),down:4,toGo:1};
  const next=Drive.play(state,'run');
  if(next.status==='active'){assert.equal(next.down,1);assert.ok(next.yardline>state.yardline);converted=true;}
  if(next.status==='downs'){assert.equal(next.down,4);stopped=true;}
 }
 assert.ok(converted&&stopped);
 const punt=Drive.play(Drive.create(1),'punt');assert.equal(punt.status,'punt');assert.ok(punt.opponentStart>=1&&punt.opponentStart<=99);
});

test('a final play can score at zero, with safeties credited to the defence',()=>{
 let touchdown=false,safety=false;
 for(let seed=0;seed<300&&(!touchdown||!safety);seed++){
  const goal=Drive.play({...Drive.create(seed),yardline:99,toGo:1,seconds:1},'run');
  if(goal.status==='touchdown'){assert.equal(goal.points,6);assert.equal(goal.seconds,0);assert.equal(goal.yardline,100);touchdown=true;}
  const own=Drive.play({...Drive.create(seed),yardline:1,seconds:1},'run');
  if(own.status==='safety'){assert.equal(own.opponentPoints,2);assert.equal(own.points,0);assert.equal(own.yardline,0);safety=true;}
 }
 assert.ok(touchdown&&safety);
});
