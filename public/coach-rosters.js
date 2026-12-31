/* Original practice inputs, not calibrated football forecasts or measured player skills. */
const CoachRosters=(()=>{
 const roles={QB:1,RB:2,WR:3,TE:2,OL:5,EDGE:2,IDL:2,LB:2,CB:3,S:2,K:1,P:1};
 const axes=['rush','pass','runDefense','passDefense','kicking'];
 const label=value=>typeof value==='string'&&value.trim().length>0&&value.length<=120;
 const validPlayer=p=>p&&typeof p.id==='string'&&p.id.length>0&&p.id.length<=150&&label(p.name)&&Object.hasOwn(roles,p.position)&&typeof p.rating==='number'&&Number.isFinite(p.rating)&&p.rating>=0&&p.rating<=100&&typeof p.estimated==='boolean';
 function assemble(team,players){
  if(!label(team)||!Array.isArray(players)||players.length>26||!players.every(validPlayer)||new Set(players.map(p=>p.id)).size!==players.length)throw Error('Invalid practice roster.');
  const groups={};
  for(const [position,count] of Object.entries(roles)){
   const selected=players.filter(p=>p.position===position);if(selected.length>count)throw Error('Too many players in a practice position.');
   groups[position]=(selected.reduce((n,p)=>n+p.rating,0)+(count-selected.length)*42)/count;
  }
  return {source:'roster',team:team.trim(),players:players.map(({id,name,position,rating,estimated})=>({id,name,position,rating,estimated})),ratings:{rush:Math.round(groups.OL*.55+groups.RB*.45),pass:Math.round(groups.QB*.45+groups.WR*.35+groups.TE*.2),runDefense:Math.round(groups.IDL*.4+groups.LB*.35+groups.EDGE*.25),passDefense:Math.round(groups.CB*.4+groups.S*.3+groups.EDGE*.3),kicking:Math.round(groups.K)}};
 }
 function fromRoster(roster,team){
  if(!Array.isArray(roster))throw Error('Choose an available career roster.');
  const players=[];
  for(const [position,count] of Object.entries(roles)){
   const selected=roster.filter(p=>p?.position===position).map(p=>({id:p.id,name:p.name,position,rating:Number.isFinite(p.score)&&p.score>=0&&p.score<=100?p.score:42,estimated:Boolean(p.estimated||p.projected||p.kind==='Rookie'||!Number.isFinite(p.score)||p.score<0||p.score>100)})).sort((a,b)=>b.rating-a.rating||String(a.id).localeCompare(String(b.id))).slice(0,count);
   players.push(...selected);
  }
  return assemble(team,players);
 }
 function restore(raw){
  try{if(raw?.source!=='roster')return null;return assemble(raw.team,raw.players);}catch{return null;}
 }
 function matchup(raw){
  const home=restore(raw?.home),away=restore(raw?.away);if(!home||!away||home.team===away.team)return null;
  const homeIds=new Set(home.players.map(p=>p.id));if(away.players.some(p=>homeIds.has(p.id)))return null;
  return {home,away};
 }
 function effects(match,offense){
  const attack=match[offense].ratings,defense=match[offense==='home'?'away':'home'].ratings;
  return {runEdge:attack.rush-defense.runDefense,passEdge:attack.pass-defense.passDefense,kicking:attack.kicking};
 }
 return {roles,axes,fromRoster,restore,matchup,effects};
})();
if(typeof module!=='undefined')module.exports=CoachRosters;
