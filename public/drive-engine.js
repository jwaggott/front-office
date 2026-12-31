/* Original single-drive coaching sandbox. Simplified clock and balanced squads. */
const DriveEngine=(()=>{
 const plays={run:{label:'Inside run',hint:'Usually a short gain. Uses more clock.'},short:{label:'Quick pass',hint:'Higher completion chance, smaller gain.'},deep:{label:'Deep pass',hint:'More yards, more incompletions and turnover risk.'},punt:{label:'Punt',hint:'End the drive and give up possession.'},kick:{label:'Field goal',hint:'Attempt three points from your current position.'}};
 function create(seed=1){
  if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('Use a valid practice seed.');
  return {version:1,seed,rngSeed:seed,down:1,toGo:10,yardline:25,seconds:120,points:0,opponentPoints:0,status:'active',message:'Start at your own 25. Choose a play.',calls:[],history:[]};
 }
 function random(s){s.rngSeed=(Math.imul(s.rngSeed,1664525)+1013904223)>>>0;return s.rngSeed/4294967296;}
 function integer(s,min,max){return min+Math.floor(random(s)*(max-min+1));}
 function play(input,call,defense='balanced',matchup=null){
  if(matchup!==null&&(!matchup||!['runEdge','passEdge','kicking'].every(key=>typeof matchup[key]==='number'&&Number.isFinite(matchup[key]))||Math.abs(matchup.runEdge)>100||Math.abs(matchup.passEdge)>100||matchup.kicking<0||matchup.kicking>100))throw Error('Invalid practice matchup.');
  const runBoost=matchup?Math.round(Math.max(-2,Math.min(2,matchup.runEdge/20))):0,passBoost=matchup?Math.max(-.1,Math.min(.1,matchup.passEdge*.002)):0,sackBoost=matchup?Math.max(-.025,Math.min(.025,matchup.passEdge*.0005)):0,kickBoost=matchup?(matchup.kicking-50)*.002:0;
  if(!['balanced','run','pass'].includes(defense))throw Error('Choose an available defensive approach.');
  if(typeof call!=='string'||!Object.hasOwn(plays,call))throw Error('Choose an available play.');
  if(!input||input.status!=='active'||input.seconds<=0)throw Error('This drive is over. Start another practice drive.');
  if(!Number.isInteger(input.seconds)||input.seconds>120||!Number.isInteger(input.down)||input.down<1||input.down>4||!Number.isInteger(input.yardline)||input.yardline<1||input.yardline>99||!Number.isInteger(input.toGo)||input.toGo<1||input.toGo>100||!Number.isInteger(input.rngSeed)||input.rngSeed<0||input.rngSeed>4294967295||!Array.isArray(input.calls)||!Array.isArray(input.history))throw Error('Invalid practice drive state.');
  if(call==='kick'&&117-input.yardline>65)throw Error('The kick is outside this sandbox’s 65-yard limit.');
  const s=structuredClone(input),before=s.yardline;
  let yards=0,elapsed=0,outcome='';
  s.calls.push(call);
  if(call==='punt'){
   const landing=s.yardline+integer(s,30,50);elapsed=8;s.status='punt';
   s.opponentStart=landing>=100?20:100-landing;
   outcome=landing>=100?'Punt into the end zone. Touchback at the opponent’s 20.':`Punt. The opponent starts at their own ${s.opponentStart}.`;
  }else if(call==='kick'){
   const length=117-s.yardline,chance=Math.max(.15,Math.min(.98,1.3-length*.015+kickBoost));
   elapsed=5;s.status='field-goal';
   if(random(s)<chance){s.points=3;outcome=`The ${length}-yard field goal is good.`;}
   else{s.status='missed-kick';outcome=`The ${length}-yard field goal misses.`;}
  }else{
   const passFocus=defense==='pass'?1:defense==='run'?-1:0;
   const turnover=call==='run'?.01:call==='short'?.025:.06;
   if(random(s)<turnover){elapsed=call==='run'?8:6;s.status='turnover';outcome=call==='run'?'Fumble. The defence recovers.':'Intercepted. The defence takes possession.';}
   else if(call!=='run'&&random(s)<.07+passFocus*.025-sackBoost){yards=-integer(s,3,8);elapsed=20;outcome=`Sacked for a loss of ${-yards} yards.`;}
   else if(call!=='run'&&random(s)>(call==='short'?.72:.43)-passFocus*.09+passBoost){elapsed=5;outcome='Incomplete pass.';}
   else{
    yards=call==='run'?(random(s)<.15?-integer(s,1,3):integer(s,1,9)):call==='short'?integer(s,3,11):integer(s,14,32);
    if(call==='run')yards+=runBoost+(defense==='run'?-1:defense==='pass'?1:0);
    elapsed=call==='run'?25:18;outcome=`${plays[call].label}: ${yards>=0?'gain of '+yards:'loss of '+(-yards)} yards.`;
   }
   if(s.status==='active'){
    s.yardline=Math.max(0,Math.min(100,s.yardline+yards));
    if(s.yardline>=100){s.status='touchdown';s.points=6;outcome='Touchdown. Six points; extra points are outside this practice.';}
    else if(s.yardline<=0){s.status='safety';s.opponentPoints=2;outcome='Stopped in your own end zone. Safety: two points to the defence.';}
    else if(yards>=s.toGo){s.down=1;s.toGo=Math.min(10,100-s.yardline);outcome+=' First down.';}
    else if(s.down===4){s.status='downs';outcome+=' Turnover on downs.';}
    else{s.down++;s.toGo-=yards;}
   }
  }
  s.seconds=Math.max(0,s.seconds-elapsed);
  if(s.status==='active'&&s.seconds===0){s.status='time';outcome+=' Time expires.';}
  s.message=outcome;
  s.history.push({call,label:plays[call].label,yards:s.yardline-before,seconds:s.seconds,down:s.down,toGo:s.toGo,yardline:s.yardline,outcome});
  return s;
 }
 function restore(raw){
  if(!raw||raw.version!==1||!Number.isInteger(raw.seed)||!Array.isArray(raw.calls)||raw.calls.length>40)return null;
  try{return raw.calls.reduce((state,call)=>play(state,call),create(raw.seed));}catch{return null;}
 }
 return {plays,create,play,restore};
})();
if(typeof module!=='undefined')module.exports=DriveEngine;
