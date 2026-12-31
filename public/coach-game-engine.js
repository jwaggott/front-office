/* Original, simplified two-team scrimmage. Balanced squads; no career mutation. */
const CoachGameEngine=(()=>{
 const Drive=typeof DriveEngine!=='undefined'?DriveEngine:require('./drive-engine.js');
 const Rosters=typeof CoachRosters!=='undefined'?CoachRosters:typeof require==='function'?require('./coach-rosters.js'):null;
 const other=team=>team==='home'?'away':'home';
 function create(seed=1,quarterSeconds=120,version=2,matchup=null){
  const squads=version===3?Rosters?.matchup(matchup):null;
  if(version===3&&!squads)throw Error('Choose valid, distinct practice rosters.');
  if(![1,2,3].includes(version))throw Error('Unsupported scrimmage rules.');
  if(![120,900].includes(quarterSeconds))throw Error('Choose two-minute or fifteen-minute quarters.');
  return {version,seed,quarterSeconds,...(version===3?{matchup:squads}:{}),quarter:1,seconds:quarterSeconds,possession:'home',score:{home:0,away:0},drive:Drive.create(seed),status:'active',calls:[],history:[],message:'Home receives at its own 25. Choose the first play.'};
 }
 function freshDrive(game,yardline=25){
  const drive=Drive.create(game.drive.rngSeed);drive.yardline=yardline;drive.toGo=Math.min(10,100-yardline);return drive;
 }
 function play(input,call,defense='balanced'){
  if(!['balanced','run','pass'].includes(defense))throw Error('Choose an available defensive approach.');
  if(input?.version===1&&defense!=='balanced')throw Error('Start a new scrimmage to use defensive approaches.');
  if(!input||input.status!=='active')throw Error('This scrimmage is over. Start a new game.');
  if(![1,2,3].includes(input.version)||!input.drive||input.drive.status!=='active'||input.drive.points!==0||input.drive.opponentPoints!==0||![120,900].includes(input.quarterSeconds)||!Number.isInteger(input.quarter)||input.quarter<1||input.quarter>4||!Number.isInteger(input.seconds)||input.seconds<1||input.seconds>input.quarterSeconds||!['home','away'].includes(input.possession)||!input.score||!['home','away'].every(team=>Number.isInteger(input.score[team])&&input.score[team]>=0&&input.score[team]<=1000)||!Array.isArray(input.calls)||input.calls.length>=800||!Array.isArray(input.history))throw Error('Invalid scrimmage state.');
  const offense=input.possession,defendingTeam=other(offense),budget=Math.min(120,input.seconds);
  // The single-drive model supplies play rules, not the scrimmage clock.
  const result=Drive.play({...input.drive,seconds:budget},call,defense,input.version===3?Rosters.effects(input.matchup,offense):null);
  const game=structuredClone(input),elapsed=budget-result.seconds;
  game.calls.push(input.version===1?call:{play:call,defense});game.seconds-=elapsed;game.drive=result;
  game.score[offense]+=result.points;game.score[defendingTeam]+=result.opponentPoints;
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
    game.possession=defendingTeam;game.drive=freshDrive(game,Math.max(1,Math.min(99,start)));
   }else if(result.status==='time')game.drive.status='active';
   if(game.seconds===0){
    game.quarter++;game.seconds=game.quarterSeconds;
    if(game.quarter===3){game.possession='away';game.drive=freshDrive(game);outcome+=' Halftime. Away receives at its own 25.';}
    else outcome+=` Quarter ${game.quarter} begins with ${game.possession} in possession.`;
   }
  }
  game.message=outcome;
  game.history.push({quarter:input.quarter,seconds:input.seconds,team:offense,call,...(input.version>=2?{defense,yards:result.history.at(-1).yards,firstDown:['active','time'].includes(result.status)&&result.history.at(-1).yards>=input.drive.toGo,turnover:result.status==='turnover',converted:result.status==='touchdown'||(['active','time'].includes(result.status)&&result.history.at(-1).yards>=input.drive.toGo)}:{}),down:input.drive.down,toGo:input.drive.toGo,yardline:input.drive.yardline,elapsed,outcome,score:{...game.score}});
  return game;
 }
 function opponentCall(game){
  if(!game||game.status!=='active')throw Error('There is no next opponent play.');
  const d=game.drive,offense=game.possession,defense=other(offense),behind=game.score[offense]<game.score[defense],late=game.quarter===4&&game.seconds<=120;
  if(d.down===4){
   if(117-d.yardline<=50&&(!late||game.score[defense]-game.score[offense]<=3))return 'kick';
   if(!late||!behind)return 'punt';
  }
  if(late&&behind)return d.toGo>5?'deep':'short';
  // Deterministic variety, not a calibrated opponent or an extra random draw.
  const choice=(Math.imul(game.seed^game.calls.length,1103515245)>>>0)%10;
  return choice<4?'run':choice<8?'short':'deep';
 }
 function opponentDefense(game){
  if(game.version===1)return 'balanced';
  return game.drive.toGo<=2?'run':game.drive.toGo>=7?'pass':'balanced';
 }
 function summary(game){
  if(![2,3].includes(game?.version)||!Array.isArray(game.history))return null;
  const totals=Object.fromEntries(['home','away'].map(team=>[team,{plays:0,runPlays:0,passPlays:0,netYards:0,firstDowns:0,turnovers:0,thirdDowns:{attempts:0,converted:0}}]));
  for(const event of game.history){
   const team=totals[event.team];if(!team||!['run','short','deep'].includes(event.call))continue;
   team.plays++;team[event.call==='run'?'runPlays':'passPlays']++;
   team.netYards+=event.yards;team.firstDowns+=Number(event.firstDown);team.turnovers+=Number(event.turnover);
   if(event.down===3){team.thirdDowns.attempts++;team.thirdDowns.converted+=Number(event.converted);}
  }
  return totals;
 }
 function restore(raw){
  if(!raw||![1,2,3].includes(raw.version)||!Number.isInteger(raw.seed)||!Array.isArray(raw.calls)||raw.calls.length>800)return null;
  try{return raw.calls.reduce((game,entry)=>{
   if(raw.version===1){if(typeof entry!=='string')throw Error('Invalid legacy play.');return play(game,entry);}
   if(!entry||typeof entry!=='object'||Array.isArray(entry)||typeof entry.play!=='string'||!['balanced','run','pass'].includes(entry.defense))throw Error('Invalid play record.');
   return play(game,entry.play,entry.defense);
  },create(raw.seed,raw.quarterSeconds,raw.version,raw.matchup));}catch{return null;}
 }
 function exportReplay(game){
  const rebuilt=restore(game);if(!rebuilt)throw Error('This scrimmage cannot be exported.');
  return {format:'front-office-scrimmage',schema:1,game:{version:rebuilt.version,seed:rebuilt.seed,quarterSeconds:rebuilt.quarterSeconds,calls:structuredClone(rebuilt.calls),...(rebuilt.version===3?{matchup:structuredClone(rebuilt.matchup)}:{})}};
 }
 function importReplay(raw){
  if(!raw||raw.format!=='front-office-scrimmage'||raw.schema!==1)return null;
  return restore(raw.game);
 }
 return {create,play,restore,opponentCall,opponentDefense,summary,exportReplay,importReplay};
})();
if(typeof module!=='undefined')module.exports=CoachGameEngine;
