const Scenario=(()=>{function build(db){const players=db.players,analytics=db.analytics,snapshot=db.snapshot;
const teams=Object.fromEntries(Object.keys(snapshot.league).sort().map(t=>[t,t]));
const base={QB:26,RB:6,WR:13,TE:7,EDGE:14,IDL:10,LB:7,CB:11,S:7,OL:9,K:4,P:3};
const rows=[],free=[];const exercises=new Set(['Spencer Shrader','Mo Alie-Cox','Ashton Dulin','Grover Stewart']);
for(const team of Object.keys(teams)){
 const members=players.filter(p=>p.team===team && !['RET','TRD','TRC','TRT'].includes(p.rosterStatus));
 for(const p of members){
  const a=analytics.profiles[p.id],role=GM.playerRole(p,a),h=Engine.hash('scenario-contract-v1-'+p.id),g=a?.score??GM.veteranProjection(p);
  const price=Math.max(1100000,Math.round((base[role]||4)*1e6*Math.max(.35,g/50)*(.45+(h%71)/100)/100000)*100000);
  const unsigned=p.rosterStatus==='CUT';
  const expires=unsigned||(team==='IND'&&exercises.has(p.name))||(p.rosterStatus==='ACT'&&h%11===0&&(p.experience||0)<5&&p.name!=='Jonathan Taylor');
  const years={'2027':{cap:price,incomingEstimate:price,baseSalary:price,tradeDead:Math.round(price*.2),tradeSavings:Math.round(price*.8),cutSavings:Math.round(price*.7)}};
  if(!expires&&h%3!==0)years['2028']={...years['2027']};
  rows.push({id:p.id,name:p.name,team,scenario:true,source:null,playerUrl:null,years});
  if(expires)free.push({id:p.id,name:p.name,unsigned,status:(!unsigned&&(p.name==='Spencer Shrader'||h%5===0))?'RFA':'UFA',source:null,verified:false,scenario:true,note:'Assigned expiration/rights for this teaching scenario; not actual NFL availability.'});
 }
}
const payroll=Object.fromEntries(Object.keys(teams).map(t=>[t,rows.filter(p=>p.team===t&&p.years['2028']).reduce((v,p)=>v+p.years['2028'].cap,0)])),median=Object.values(payroll).sort((a,b)=>a-b)[16],allowances=Object.fromEntries(Object.keys(teams).map(t=>[t,Math.round(Math.max(8000000,Math.min(45000000,21200000+(median-payroll[t])*.2))/100000)*100000]));
const common={mode:'original-scenario-v1',createdFor:'Front Office V6.4',notRealContracts:true};
const contracts=({...common,asOf:'2026-11-24',teams,players:rows,method:'Independent formula: position base × max(0.35,GPI/50) × deterministic multiplier 0.45–1.15, rounded to $0.1M, minimum $1.1M. Retained trade charge 20%; release savings 70%. Rights/terms are assigned scenarios.'});
const market=({...common,playableAllowance:allowances,payrollReference:payroll,medianPayroll:median,teamCapSpace:Object.fromEntries(Object.keys(teams).map(t=>[t,{'2027':allowances[t],'2028':allowances[t]+12000000}])),freeAgents:free,method:'Exercise allowances, not NFL cap forecasts. Playable allowance = $21.2M + 20% × (median scenario returning payroll − team returning payroll), rounded to $0.1M and bounded $8M–$45M. Every team uses the same allowance formula, including trade partners. Expirations and RFA labels are deterministic scenario assignments.'});

return {contracts,market};}return{build};})();
if(typeof module!=='undefined')module.exports=Scenario;
