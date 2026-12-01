/* Business exercises use explicit hypothetical inputs, never change the roster. */
const Learning=(()=>{
function compare(budget,a,b,years,share){if(![budget,a,b,years,share].every(Number.isFinite)||budget<0||a<0||b<0||![1,2,3].includes(years)||share<0||share>1)throw Error('Use non-negative dollar amounts, 1–3 years and guarantees between 0 and 100%.');return{remainingA:budget-a,remainingB:budget-b,annualDifference:a-b,totalA:a*years,totalB:b*years,guaranteedA:a*years*share,guaranteedB:b*years*share}}
function record(s,note){if(!note.decision?.trim()||!note.reason?.trim())throw Error('Describe your decision and the evidence behind it.');s.learningJournal??=[];s.learningJournal.unshift({id:'note-'+s.year+'-'+s.day+'-'+s.learningJournal.length,year:s.year,day:s.day,decision:note.decision.trim().slice(0,180),reason:note.reason.trim().slice(0,1500),alternative:(note.alternative||'').trim().slice(0,1000),risk:(note.risk||'').trim().slice(0,1000),review:'',budget:s.budget});return s.learningJournal[0]}
return{compare,record};})();
if(typeof module!=='undefined')module.exports=Learning;
