/* V6 agent desk: simulated reply windows, never automatic acceptance. */
const Desk=(()=>{
const active=o=>['pending','ready','counter'].includes(o.status);
function init(s){s.negotiations??=[];return s.negotiations}
function send(s,p,fa,terms,resign){init(s);if(s.phase!=='offseason'||s.results)throw Error('Contracts are locked during the season.');if(s.negotiations.some(o=>o.player.id===p.id&&active(o)))throw Error('An offer is already open for this player. Review or withdraw it first.');if(!Number.isFinite(terms.salary)||terms.salary<1100000||![1,2,3].includes(terms.years)||![.5,.75,1].includes(terms.guarantee))throw Error('Choose a valid salary, term and guarantee.');GM.requireContractRoom(s,terms.salary);const o={id:'agent-'+s.year+'-'+s.day+'-'+s.negotiations.length,year:s.year,player:GM.clone(p),fa:GM.clone(fa),terms,resign,status:'pending',sentDay:s.day,dueDay:s.day+1};s.negotiations.unshift(o);GM.invalidate(s);return o}
function respond(s){for(const o of init(s).filter(active)){if(o.year!==s.year){o.status='expired';continue}if(o.status==='pending'&&s.day>=o.dueDay){const t=o.terms,ask=GM.contractAsk(o.player,t.years,t.guarantee);o.ask=ask;o.status=t.salary>=ask?'ready':'counter';o.expires=s.day+2;o.reply=o.status==='ready'?'Agent agrees to these terms. Your confirmation is still required.':'Agent requests a higher annual salary for this term and guarantee.'}else if(o.expires&&s.day>o.expires)o.status='expired'}}
function held(s,id){return init(s).some(o=>o.player.id===id&&o.year===s.year&&active(o))}
return{init,send,respond,held,active};})();
if(typeof module!=='undefined')module.exports=Desk;
