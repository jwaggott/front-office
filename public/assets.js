/* Draft and roster opportunity costs. These are disclosed teaching-game rules. */
const AssetEngine=(()=>{
const roundValue={1:5,2:3.4,3:2.2,4:1.3,5:.8,6:.45,7:.25};
const rooms=['QB','RB','WR','TE','OL','DL','LB','DB','ST'];
const ideal={QB:2,RB:3,WR:6,TE:3,OL:9,DL:8,LB:5,DB:10,ST:3};
const room=p=>['QB','RB','WR','TE','LB'].includes(p)?p:['G','T','C','OT','OG','LT','RT','LG','RG','OL'].includes(p)?'OL':['K','P','LS'].includes(p)?'ST':['CB','S','DB','FS','SS'].includes(p)?'DB':'DL';
const draftValue=p=>({now:p.year===2027?roundValue[p.round]:0,future:roundValue[p.round]*(p.year===2027?1.5:1.2)});
function analysis(picks,demand){const score=picks.reduce((a,p)=>a+({1:1000,2:450,3:200,4:90,5:40,6:20,7:10}[p.round])*(p.year===2028?.8:1),0);const ratio=score/demand;return{score,ratio,shortfall:Math.max(0,Math.ceil(demand-score)),label:ratio<.65?'Far below the estimate':ratio<.95?'Below the estimate':ratio<=1.15?'Near the estimated range':ratio<=1.4?'Above the estimate':'Heavy overpay',lost:picks.reduce((a,p)=>{const v=draftValue(p);return{now:a.now+v.now,future:a.future+v.future}},{now:0,future:0})}}
function contribution(records,realized,resolve){let now=0,future=0;const counts={};const rows=records.map(m=>{const departure=['Release','Trade away'].includes(m.kind);const count=counts[m.group]||0;const scale=departure?1:1/(1+count*.65);if(!departure)counts[m.group]=count+1;const r=realized?resolve(m):m;const n=r.now*scale,f=r.future*scale;now+=n;future+=f;return{...m,n,f}});return{now,future,rows}}
return{roundValue,rooms,ideal,room,draftValue,analysis,contribution};})();
if(typeof module!=='undefined')module.exports=AssetEngine;
