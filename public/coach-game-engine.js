/* Original, simplified two-team scrimmage. Balanced squads; no career mutation. */
const CoachGameEngine=(()=>{
 const Drive=typeof DriveEngine!=='undefined'?DriveEngine:require('./drive-engine.js');
 const other=team=>team==='home'?'away':'home';
 function create(seed=1,quarterSeconds=120){
  if(![120,900].includes(quarterSeconds))throw Error('Choose two-minute or fifteen-minute quarters.');
  return {version:1,seed,quarterSeconds,quarter:1,seconds:quarterSeconds,possession:'home',score:{home:0,away:0},drive:Drive.create(seed),status:'active',calls:[],history:[],message:'Home receives at its own 25. Choose the first play.'};
 }
 function freshDrive(game,yardline=25){
  const drive=Drive.create(game.drive.rngSeed);drive.yardline=yardline;drive.toGo=Math.min(10,100-yardline);return drive;
 }
 function play(input,call){
  if(!input||input.status!=='active')throw Error('This scrimmage is over. Start a new game.');
  if(input.version!==1||!input.drive||input.drive.status!=='active'||input.drive.points!==0||input.drive.opponentPoints!==0||![120,900].includes(input.quarterSeconds)||!Number.isInteger(input.quarter)||input.quarter<1||input.quarter>4||!Number.isInteger(input.seconds)||input.seconds<1||input.seconds>input.quarterSeconds||!['home','away'].includes(input.possession)||!input.score||!['home','away'].every(team=>Number.isInteger(input.score[team])&&input.score[team]>=0&&input.score[team]<=1000)||!Array.isArray(input.calls)||input.calls.length>=800||!Array.isArray(input.history))throw Error('Invalid scrimmage state.');
  const offense=input.possession,defense=other(offense),budget=Math.min(120,input.seconds);
  // The single-drive model supplies play rules, not the scrimmage clock.
  const result=Drive.play({...input.drive,seconds:budget},call);
  const game=structuredClone(input),elapsed=budget-result.seconds;
  game.calls.push(call);game.seconds-=elapsed;game.drive=result;
  game.score[offense]+=result.points;game.score[defense]+=result.opponentPoints;
  let outcome=result.message.replace(/ Time expires\.$/,'');
  if(result.status==='touchdown')outcome='Touchdown. Six points; no extra-point attempts in this scrimmage.';
  const final=game.quarter===4&&game.seconds===0;
  if(final){game.status='final';outcome+=' Final whistle.';}
  else{
   if(!['active','time'].includes(result.status)){
    let start=25;
    if(result.status==='punt')start=result.opponentStart;
    else if(['turnover','downs'].includes(result.status))start=100-result.yardline;
    else if(result.status==='missed-kick')start=Math.max(20,107-input.drive.yardline);
    game.possession=defense;game.drive=freshDrive(game,Math.max(1,Math.min(99,start)));
   }else if(result.status==='time')game.drive.status='active';
   if(game.seconds===0){
    game.quarter++;game.seconds=game.quarterSeconds;
    if(game.quarter===3){game.possession='away';game.drive=freshDrive(game);outcome+=' Halftime. Away receives at its own 25.';}
    else outcome+=` Quarter ${game.quarter} begins with ${game.possession} in possession.`;
   }
  }
  game.message=outcome;
  game.history.push({quarter:input.quarter,seconds:input.seconds,team:offense,call,down:input.drive.down,toGo:input.drive.toGo,yardline:input.drive.yardline,elapsed,outcome,score:{...game.score}});
  return game;
 }
 function opponentCall(game){
  if(!game||game.status!=='active')throw Error('There is no next opponent play.');
  const d=game.drive,behind=game.score.away<game.score.home,late=game.quarter===4&&game.seconds<=120;
  if(d.down===4){
   if(117-d.yardline<=50&&(!late||game.score.home-game.score.away<=3))return 'kick';
   if(!late||!behind)return 'punt';
  }
  if(late&&behind)return d.toGo>5?'deep':'short';
  // Deterministic variety, not a calibrated opponent or an extra random draw.
  const choice=(Math.imul(game.seed^game.calls.length,1103515245)>>>0)%10;
  return choice<4?'run':choice<8?'short':'deep';
 }
 function restore(raw){
  if(!raw||raw.version!==1||!Number.isInteger(raw.seed)||!Array.isArray(raw.calls)||raw.calls.length>800)return null;
  try{return raw.calls.reduce((game,call)=>play(game,call),create(raw.seed,raw.quarterSeconds));}catch{return null;}
 }
 return {create,play,restore,opponentCall};
})();
if(typeof module!=='undefined')module.exports=CoachGameEngine;
