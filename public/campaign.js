/* V5 campaign: explicit simulated league transactions, seasons and flat-contract accounting. */
const Campaign=(()=>{
const clone=GM.clone,ownerRoster=(s,t)=>t===s.team?s.roster:s.league[t].roster;
const news=(s,title,body,type='league')=>s.news.unshift({id:`${s.year}-${++s.newsId}`,year:s.year,day:s.day,week:s.season?.week||0,title,body,type});
function init(s,db){s.schema=5;s.rosterRevision=2;s.snapshotReference=clone(db.snapshot);s.evidenceCatalog=GM.catalog(db).filter(p=>p.cost>0);s.originRecord=clone(db.snapshot.league[s.team]);s.originAsOf=db.snapshot.asOf;s.dataMode=db.contracts.mode;s.year=2027;s.phase='offseason';s.day=1;s.news=[];s.newsId=0;s.reports=[];s.guide={step:0,done:false,dismissed:false};s.freeAgents=clone(db.market.freeAgents).map(f=>f.status==='RFA'&&!s.expiring.some(p=>p.id===f.id)?{...f,status:'UFA'}:f);s.prospects=clone(db.prospects);s.yearStartBudget=s.budget;s.yearStartPicks=s.picks.length;s.season=null;s.initialRosters={[s.team]:clone(s.roster)};s.teamElo={[s.team]:1500+(db.snapshot.league[s.team].pf-db.snapshot.league[s.team].pa)/Math.max(1,db.snapshot.league[s.team].games)*7};for(const [t,l]of Object.entries(s.league)){s.initialRosters[t]=clone(l.roster);const r=db.snapshot.league[t];s.teamElo[t]=1500+(r.pf-r.pa)/Math.max(1,r.games)*7}for(const p of allPlayers(s)){p.contractYears=p.contractYears||(p.nextCost>0?2:1);p.projected=!!p.estimated}news(s,'Your first day with '+s.team,'Try the opening retention decision. Salaries, expiration dates and restricted rights are scenario assumptions; the tour is optional.','office');return s}
function upgradeRoster(s,db){
 if(s.rosterRevision===2)return;
 const catalog=GM.catalog(db).filter(p=>p.cost>0), lookup=new Map(catalog.map(p=>[p.id,p]));
 s.evidenceCatalog??=[...allPlayers(s),...s.expiring].map(p=>({...p}));
 for(const team of [s.team,...Object.keys(s.league)])s.initialRosters[team]??=clone(ownerRoster(s,team));
 const prior=new Set(s.evidenceCatalog.map(p=>p.id));
 const tracked=new Set([...allPlayers(s),...s.freeAgents,...s.expiring].map(p=>p.id));
 const updated=new WeakSet();
 function update(p){
  if(!p||updated.has(p))return;
  updated.add(p);
  if(p.fictional&&Number.isFinite(p.scoutedGPI)&&Number.isFinite(p.score)){
   p.score=Math.max(20,Math.min(90,Math.round((p.score-5-.42*(p.scoutedGPI-50))*10)/10));
  }
  const fresh=lookup.get(p?.id);
  if(!fresh){
   if(p&&!Number.isFinite(p.score)){p.score=GM.veteranProjection(p);p.estimated=true;p.projected=true}
   return;
  }
  if(fresh.depthPosition){p.position=fresh.position;p.depthPosition=fresh.depthPosition;p.positionAssumed=fresh.positionAssumed}
  if(!Number.isFinite(p.score)){p.score=fresh.score;p.estimated=fresh.estimated;p.projected=fresh.estimated||s.year>2027;p.experience=fresh.experience;p.draftSlot=fresh.draftSlot}
 }
 for(const p of [...allPlayers(s),...s.expiring,...s.original,...Object.values(s.initialRosters).flat(),...(s.evidenceCatalog||[])])update(p);
 for(const f of s.freeAgents){if(f.player)update(f.player);if(f.status==='RFA'&&!s.expiring.some(p=>p.id===f.id))f.status='UFA'}
 const market=new Map(db.market.freeAgents.map(f=>[f.id,f]));
 for(const p of catalog){
  if(prior.has(p.id)||tracked.has(p.id))continue;
  s.evidenceCatalog.push({...p});
  if(market.has(p.id)){s.freeAgents.push({...market.get(p.id),status:'Simulated UFA',player:{...p}});continue}
  p.contractYears=p.nextCost?2:1;
  ownerRoster(s,p.team).push({...p});s.initialRosters[p.team].push({...p});
  if(p.team===s.team)s.original.push({...p});
 }
 for(const p of allPlayers(s)){
  if(!p.tradable && p.cost>0){
   p.tradable=true;p.dead=p.guaranteesRemaining??0;p.savings=p.cost-p.dead;p.cutSavings=p.savings;
  }
 }
 s.rosterRevision=2;
}
function allPlayers(s){return [s.roster,...Object.values(s.league).map(l=>l.roster)].flat()}
function pool(s,db){const current=new Set(allPlayers(s).map(p=>p.id)),catalog=new Map((s.evidenceCatalog||GM.catalog(db)).map(p=>[p.id,p]));return s.freeAgents.filter(f=>!current.has(f.id)).map(f=>({...catalog.get(f.id),...(f.player||{}),...f,source:f.source||f.player?.source})).filter(p=>p.position)}
function sync(s){const owned=new Set(allPlayers(s).map(p=>p.id));s.freeAgents=s.freeAgents.filter(f=>!owned.has(f.id));for(const o of s.offers.filter(o=>['pending','ready','counter'].includes(o.status))){if(GM.analyze(s,o.pkg).error){o.status='withdrawn';o.reply='A league transaction changed an asset in this proposal. Check the news feed and rebuild the offer.'}}}
function advanceDay(s,db){if(s.phase!=='offseason'||s.results)throw Error('League business is paused during the season.');s.day++;if(typeof Desk!=='undefined')Desk.respond(s);let moves=0;const claimed=new Set();const available=pool(s,db).filter(p=>!(typeof Desk!=='undefined'&&Desk.held(s,p.id))).filter(p=>['UFA','Void','Simulated UFA'].includes(p.status)&&!s.expiring.some(e=>e.id===p.id&&!s.decisions[p.id]));const rng=Engine.random(`league-${s.year}-${s.day}`),teams=Object.keys(s.league).sort((a,b)=>Engine.hash(s.year+'-'+s.day+a)-Engine.hash(s.year+'-'+s.day+b));for(const t of teams){if(moves>=2)break;const l=s.league[t];if(!Number.isFinite(l.budget))continue;const rooms=GM.strength(l.roster).groups,rate=1.03+rng()*.08,price=p=>Math.round(GM.fair(p)*rate/100000)*100000,room=Math.min(l.budget,GM.spendable(s,t));const candidate=available.filter(p=>!claimed.has(p.id)&&price(p)<=room).sort((a,b)=>((GM.score(b)-(rooms[b.position]?.score||50))-(GM.score(a)-(rooms[a.position]?.score||50))))[0];if(!candidate)continue;claimed.add(candidate.id);const cost=price(candidate);l.roster.push({...candidate,team:t,cost,nextCost:cost,cap:cost,savings:0,dead:cost,cutSavings:0,tradable:true,kind:'League signing',contractYears:2,guarantees:cost,guaranteesRemaining:cost});l.budget-=cost;news(s,`${candidate.name} signs with ${t}`,`A simulated two-year deal at $${(cost/1e6).toFixed(1)}M per year. Search the player’s new team to find them.`,'signing');moves++}
// One bounded NPC player-for-pick transaction; only verified seller savings and affordable buyer pay.
for(const seller of teams){if(moves>=3)break;const a=s.league[seller],p=a.roster.filter(p=>p.tradable&&Number.isFinite(p.savings)&&p.savings>=0&&p.cost>0).sort((x,y)=>GM.playerValue(x,a.mode)-GM.playerValue(y,a.mode))[0];if(!p)continue;for(const buyer of teams.filter(t=>t!==seller)){const b=s.league[buyer];if(!Number.isFinite(b.budget))continue;const ks=b.picks.filter(k=>!(s.draft.started&&k.year===s.year)&&GM.tradeRoomOK(s,buyer,p.cost,[k],[]).fits&&GM.tradeRoomOK(s,seller,-p.savings,[],[k]).fits);const k=ks.sort((x,y)=>Math.abs(GM.pickValue(x)-GM.playerValue(p,a.mode))-Math.abs(GM.pickValue(y)-GM.playerValue(p,a.mode)))[0];if(!k||Math.abs(GM.pickValue(k)-GM.playerValue(p,a.mode))>Math.max(100,GM.playerValue(p,a.mode)*.5))continue;GM.retainCharge(s,seller,p,'trade');a.roster=a.roster.filter(x=>x.id!==p.id);b.roster.push({...p,team:buyer,savings:p.cost,cap:p.cost,dead:0,guaranteesRemaining:0,cutSavings:p.cost,tradable:true,kind:'League trade'});a.budget=Number.isFinite(a.budget)?a.budget+p.savings:a.budget;b.budget-=p.cost;b.picks=b.picks.filter(x=>x.id!==k.id);a.picks=GM.sortPicks(a.picks.concat(k));news(s,`${buyer} acquires ${p.name} from ${seller}`,`The simulated return is ${k.year} round ${k.round} (${k.from}). Ownership and cap ledgers have updated.`,'trade');moves++;break}if(moves>=3)break}if(!moves)news(s,'A quiet day around the league','No affordable modeled transactions were found. Your own decisions remain open.');sync(s);GM.invalidate(s);return moves}
const scheduleDivisions = [
  ['BUF','MIA','NE','NYJ'], ['BAL','CIN','CLE','PIT'],
  ['HOU','IND','JAX','TEN'], ['DEN','KC','LAC','LV'],
  ['DAL','NYG','PHI','WAS'], ['CHI','DET','GB','MIN'],
  ['ATL','CAR','NO','TB'], ['ARI','LA','SEA','SF']
];
const divisionPairings = [[[0,1],[2,3]], [[0,2],[1,3]], [[0,3],[1,2]]];

function standingsOrder(records, a, b) {
  const fraction = r => ((r?.wins || 0) + (r?.ties || 0) / 2) /
    Math.max(1, r?.games || (r?.wins || 0) + (r?.losses || 0) + (r?.ties || 0));
  const margin = r => ((r?.pf || 0) - (r?.pa || 0)) /
    Math.max(1, r?.games || (r?.wins || 0) + (r?.losses || 0) + (r?.ties || 0));
  return fraction(records[b]) - fraction(records[a]) || margin(records[b]) - margin(records[a]) || a.localeCompare(b);
}

function fixtures(s) {
  const year = s.year || 2027;
  const rotation = year - 2027;
  const conferenceRotation = ((rotation % 3) + 3) % 3;
  const crossover = ((rotation % 4) + 4) % 4;
  const prior = s.reports?.filter(r => r.year < year).at(-1)?.records || s.snapshotReference?.league || {};
  const ranked = scheduleDivisions.map(division => [...division].sort((a,b) => standingsOrder(prior,a,b)));
  const weeks = Array.from({length:18}, () => []);
  const pair = (a,b,host) => host ? [a,b] : [b,a];
  const game = (week,[home,away]) => weeks[week-1].push({week,home,away});
  const divisional = (group,round,returnTrip) => divisionPairings[round].map(([a,b]) =>
    pair(group[a],group[b],returnTrip === ((year+a+b)%2 === 0)));
  const pairedDivision = (left,right,round,homeParity) => left.map((a,i) =>
    pair(a,right[(i+round)%4],(round+homeParity)%2===0));

  // Two divisions in each rotating conference pairing form an eight-team group.
  // Three division rounds and four cross-division rounds fill weeks 5–12.
  // Splitting one matching per group gives four different teams a bye each week.
  const pairs = divisionPairings[conferenceRotation];
  for (let conference=0; conference<2; conference++) {
    for (let i=0; i<pairs.length; i++) {
      const [a,b] = pairs[i].map(x => x+conference*4);
      const left = scheduleDivisions[a], right = scheduleDivisions[b];
      const rounds = [divisional(left,0,false).concat(divisional(right,0,false)),
        pairedDivision(left,right,0,year), divisional(left,1,false).concat(divisional(right,1,false)),
        pairedDivision(left,right,1,year), divisional(left,2,false).concat(divisional(right,2,false)),
        pairedDivision(left,right,2,year), pairedDivision(left,right,3,year)];
      const group = i + 2*conference;
      const split = ((group + rotation) % 4 + 4) % 4 * 2;
      const offset = ((year + group) % 7 + 7) % 7;
      rounds.forEach((_,slot) => {
        const matchups = rounds[(slot+offset)%7];
        const week = 5 + slot + Number(slot>split);
        matchups.forEach((g,j) => game(week + Number(slot===split && j>=2),g));
      });
    }
  }
  // One whole division from the other conference, with two games at each venue.
  [1,4,13,16].forEach((week,slot) => {
    const round = (slot+crossover)%4;
    for (let a=0; a<4; a++) {
      for (const g of pairedDivision(scheduleDivisions[a],scheduleDivisions[4+(a+crossover)%4],round,year))
        game(week,g);
    }
  });
  // The two remaining in-conference pairs form a four-division cycle.
  const [[a,b],[c,d]] = pairs;
  for (let start of [0,4]) {
    for (const [week,home,away] of [[2,a,c],[2,b,d],[14,c,b],[14,d,a]]) {
      for (let i=0;i<4;i++) game(week,[ranked[start+home][i],ranked[start+away][i]]);
    }
  }
  for (let a=0;a<4;a++) for (let i=0;i<4;i++)
    game(3,pair(ranked[a][i],ranked[4+(a+crossover+1)%4][i],year%2===1));
  // Division rematches close the year; the last week always features division rivals.
  [15,17,18].forEach((week,slot) => {
    const round = (slot+conferenceRotation)%3;
    for (const division of scheduleDivisions) for (const g of divisional(division,round,true)) game(week,g);
  });
  return weeks.flat();
}

function elo(s,t,original=false){const r=original&&t===s.team?s.initialRosters[t]:ownerRoster(s,t),baseline=GM.strength(s.initialRosters[t]).score,current=GM.strength(r).score;return s.teamElo[t]+Math.max(-130,Math.min(130,(current-baseline)*7))}
function winProbability(s,g,original=false){return 1/(1+10**((elo(s,g.away,original)-elo(s,g.home,original)-55)/400))}
function preview(s){const games=fixtures(s).filter(g=>g.home===s.team||g.away===s.team).map(g=>{const home=g.home===s.team,p=winProbability(s,g),b=winProbability(s,g,true);return{...g,team:home?g.away:g.home,home,p:home?p:1-p,baseline:home?b:1-b}});let pmf=[1];for(const g of games){const n=Array(pmf.length+1).fill(0);pmf.forEach((p,i)=>{n[i]+=p*(1-g.p);n[i+1]+=p*g.p});pmf=n}let c=0,low=0,high=17;pmf.forEach((p,i)=>{c+=p;if(c<.1)low=i+1;if(c>=.9&&high===17)high=i});const original=GM.strength(s.original),current=GM.strength(s.roster);return{expected:games.reduce((a,g)=>a+g.p,0),baselineExpected:games.reduce((a,g)=>a+g.baseline,0),low,high,coverage:current.coverage,delta:current.score-original.score,drivers:Object.keys(GM.roles).map(role=>({role,change:current.groups[role].score-original.groups[role].score,weight:GM.weights[role]})).sort((a,b)=>Math.abs(b.change*b.weight)-Math.abs(a.change*a.weight)),games}}
function reconcileCap(s){for(const [t,l]of Object.entries(s.league)){if(!Number.isFinite(l.budget))continue;while(l.budget<0){const p=l.roster.filter(p=>p.tradable&&Number.isFinite(p.cutSavings)&&p.cutSavings>0).sort((a,b)=>(GM.playerValue(a,l.mode)/a.cutSavings)-(GM.playerValue(b,l.mode)/b.cutSavings))[0];if(!p)break;GM.retainCharge(s,t,p,'release');l.roster=l.roster.filter(q=>q.id!==p.id);l.budget+=p.cutSavings;s.freeAgents.push({id:p.id,name:p.name,status:'Simulated UFA',source:p.source,player:{...p,guarantees:0,guaranteesRemaining:0},verified:false,note:'Released in this simulation, not actual NFL news.'});news(s,`${t} releases ${p.name} to create room`,`A simulated cap move saves $${(p.cutSavings/1e6).toFixed(1)}M. The player now appears in free agency.`,'release')}}sync(s)}
function startSeason(s){if(s.phase!=='offseason'||!GM.tasks(s).every(t=>t.done))throw Error('Finish essential reviews before starting the season.');reconcileCap(s);const projection=preview(s);s.phase='season';s.season={week:0,schedule:fixtures(s),games:[],records:Object.fromEntries([s.team,...Object.keys(s.league)].map(t=>[t,{wins:0,losses:0,pf:0,pa:0}])),projection};news(s,`${s.year} season begins`,'Your roster is locked for this simulated regular season. Advance one week at a time or play the remaining weeks.','season')}
function nextWeekRequest(s){
  if(s.phase!=='season')throw Error('No week is ready to play.');
  const season=s.season;
  if(!season||!Number.isInteger(season.week)||season.week<0||!Array.isArray(season.schedule)||!season.schedule.length||!Array.isArray(season.games)||!season.records)throw Error('The saved season needs review before another week can be played.');
  if(!season.schedule.every(g=>g&&Number.isInteger(g.week)&&g.week>=1&&g.week<=18))throw Error('The saved calendar contains an invalid week.');
  const finalWeek=Math.max(...season.schedule.map(g=>g.week)),week=season.week+1;
  if(season.week>finalWeek||season.games.some(g=>!g||!Number.isInteger(g.week)||g.week<1||g.week>=week))throw Error('The saved season contains results outside its completed weeks.');
  const teams=new Set([s.team,...Object.keys(s.league)]),seen=new Set(),fixtures=season.schedule.filter(g=>g.week===week);
  if(Object.keys(season.records).some(team=>!teams.has(team)))throw Error('The saved standings contain an unknown team.');
  for(const team of teams){const r=season.records[team];if(!Object.hasOwn(season.records,team)||!r||!['wins','losses','pf','pa'].every(key=>Number.isSafeInteger(r[key])&&r[key]>=0&&r[key]<=10000))throw Error('A saved team record needs review before playing this week.');}
  const key=g=>`${g.week}|${g.home}|${g.away}`,past=season.schedule.filter(g=>g.week<=season.week),expected=new Set(past.map(key)),played=new Set();
  const totals=Object.fromEntries([...teams].map(team=>[team,{wins:0,losses:0,pf:0,pa:0}]));
  if(expected.size!==past.length||season.games.length!==past.length)throw Error('Saved results do not match the completed calendar. No week was advanced.');
  for(const g of season.games){
    const id=key(g);
    if(!expected.has(id)||played.has(id)||!teams.has(g.home)||!teams.has(g.away)||!['homePoints','awayPoints'].every(field=>Number.isInteger(g[field])&&g[field]>=0&&g[field]<=200)||g.homePoints===g.awayPoints||typeof g.homeWin!=='boolean'||g.homeWin!==(g.homePoints>g.awayPoints))throw Error('A completed game result needs review before another week can be played.');
    played.add(id);const home=totals[g.home],away=totals[g.away];
    home.wins+=Number(g.homeWin);home.losses+=Number(!g.homeWin);away.wins+=Number(!g.homeWin);away.losses+=Number(g.homeWin);home.pf+=g.homePoints;home.pa+=g.awayPoints;away.pf+=g.awayPoints;away.pa+=g.homePoints;
  }
  if([...teams].some(team=>['wins','losses','pf','pa'].some(field=>season.records[team][field]!==totals[team][field])))throw Error('Saved standings do not match the completed game results. No week was advanced.');
  for(const g of fixtures){if(!teams.has(g.home)||!teams.has(g.away)||g.home===g.away||seen.has(g.home)||seen.has(g.away))throw Error('The saved week has an invalid or repeated matchup.');seen.add(g.home);seen.add(g.away);}
  return {version:1,year:s.year,week,finalWeek,fixtures:fixtures.map(g=>({...g})),token:JSON.stringify([s.year,s.team,week,fixtures.map(g=>[g.home,g.away])])};
}
function playWeek(s,expectedToken) {
  const request=nextWeekRequest(s),season=s.season;
  if(expectedToken!==undefined&&expectedToken!==request.token)throw Error('This week has already changed. Review the current schedule before playing again.');
  // Imported older seasons can end at 17; preserve the calendar actually played.
  const {week,finalWeek}=request;
  if(season.week>=finalWeek){finishSeason(s);return null;}
  const thisWeek=request.fixtures,records=clone(season.records),outcomes=[];
  // Prepare and validate every result before committing any of this week.
  for(const g of thisWeek){
    const rng=Engine.random(`game-${s.year}-${week}-${g.home}-${g.away}`);
    const p=winProbability(s,g),baseline=winProbability(s,g,true),draw=rng();
    if(![p,baseline].every(value=>Number.isFinite(value)&&value>=0&&value<=1))throw Error('A matchup estimate is unavailable. No results were applied.');
    const homeWin=draw<p,total=34+Math.floor(rng()*25),margin=1+Math.floor(rng()*18);
    let homePoints=Math.max(3,Math.round((total+(homeWin?margin:-margin))/2));
    const awayPoints=Math.max(3,total-homePoints);
    if(homePoints===awayPoints)homePoints+=homeWin?1:-1;
    outcomes.push({...g,p,baseline,draw,homeWin,baseHomeWin:draw<baseline,homePoints,awayPoints});
    const home=records[g.home],away=records[g.away];
    home.wins+=Number(homeWin);home.losses+=Number(!homeWin);away.wins+=Number(!homeWin);away.losses+=Number(homeWin);
    home.pf+=homePoints;home.pa+=awayPoints;away.pf+=awayPoints;away.pa+=homePoints;
  }
  season.week=week;season.games.push(...outcomes);season.records=records;
  const own = season.games.find(g => g.week===week && (g.home===s.team || g.away===s.team));
  if (own) {
    const home=own.home===s.team, won=home?own.homeWin:!own.homeWin, opponent=home?own.away:own.home;
    news(s,`Week ${week}: ${s.team} ${won?'wins':'loses'} against ${opponent}`,
      `${own.home} ${own.homePoints} — ${own.away} ${own.awayPoints}. Simulated final.`,'result');
  } else {
    news(s,`Week ${week}: ${s.team} bye`,thisWeek.length
      ? `Your team rests. The league completed ${thisWeek.length} games this week.`
      : 'The teams in this saved calendar have a week off.','result');
  }
  if (week===finalWeek) finishSeason(s);
  return own || null;
}

function contractComparisons(s) {
    const actual = GM.strength(s.roster);
    const original = GM.strength(s.initialRosters[s.team]).score;
    const adjustment = skill => Math.max(-130, Math.min(130, (skill - original) * 7));
    const signed = new Map();
    // Completed pre-update negotiations still carry the accepted identity and terms.
    for (const offer of s.negotiations || []) {
        if (offer.year === s.year && offer.status === 'completed' && offer.player?.id) {
            signed.set(offer.player.id, { playerId: offer.player.id, cost: offer.terms.salary, ...offer.terms });
        }
    }
    for (const move of s.log) {
        if (move.playerId && ['Re-sign', 'Free agency'].includes(move.kind)) signed.set(move.playerId, move);
    }
    const comparisons = [];
    for (const move of signed.values()) {
        const player = s.roster.find(p => p.id === move.playerId);
        if (!player) continue;
        const alternative = GM.strength(s.roster.filter(p => p.id !== player.id));
        const difference = adjustment(actual.score) - adjustment(alternative.score);
        let expected = 0, wins = 0;
        for (const game of s.season.games) {
            if (game.home !== s.team && game.away !== s.team) continue;
            const home = game.home === s.team;
            const p = home ? game.p : 1 - game.p;
            const chance = 1 / (1 + (1 - p) / p * 10 ** (difference / 400));
            const draw = game.draw ?? Engine.random(`game-${s.year}-${game.week}-${game.home}-${game.away}`)();
            expected += chance;
            wins += Number(home ? draw < chance : draw >= 1 - chance);
        }
        comparisons.push({
            playerId: player.id, name: player.name, position: player.position, annual: move.cost,
            years: move.years, guaranteeShare: move.guarantee,
            budgetBefore: move.budgetBefore ?? null, budgetAfter: move.budgetAfter ?? null,
            rosterWith: actual.groups[player.position]?.score ?? null,
            rosterWithout: alternative.groups[player.position]?.score ?? null,
            endBudgetWithout: s.budget + move.cost,
            futureGuaranteesAvoided: Math.max(0, (player.guaranteesRemaining || 0) - player.cost),
            futurePayAvoided: player.nextCost || 0,
            expectedWithout: expected, winsWithout: wins,
            evidence: player.score == null ? 'Unrated' : player.projected ? 'Projected' : 'Measured'
        });
    }
    return comparisons;
}
function finishSeason(s){const q=s.season.projection,games=s.season.games.filter(g=>g.home===s.team||g.away===s.team).map(g=>{const home=g.home===s.team;return{week:g.week,team:home?g.away:g.home,home,p:home?g.p:1-g.p,win:home?g.homeWin:!g.homeWin,baseWin:home?g.baseHomeWin:!g.baseHomeWin,pointsFor:home?g.homePoints:g.awayPoints,pointsAgainst:home?g.awayPoints:g.homePoints}});s.results={...q,games,wins:s.season.records[s.team].wins,baselineWins:games.filter(g=>g.baseWin).length};s.phase='review';const report={year:s.year,mode:s.mode,wins:s.results.wins,expected:q.expected,baselineExpected:q.baselineExpected,budgetStart:s.yearStartBudget,budgetEnd:s.budget,netSpending:s.yearStartBudget-s.budget,retainedPicks:clone(s.picks),transactions:clone(s.log),baselineWins:s.results.baselineWins,guaranteedFuture:s.roster.reduce((v,p)=>v+Math.max(0,(p.guaranteesRemaining||0)-p.cost),0),futurePay:s.roster.reduce((v,p)=>v+(p.nextCost||0),0),journal:clone((s.learningJournal||[]).filter(j=>j.year===s.year)),games:clone(games),coverage:q.coverage,low:q.low,high:q.high,contractComparisons:contractComparisons(s),thesis:s.reflection,drivers:q.drivers,records:clone(s.season.records)};s.reports.push(report);news(s,`${s.year} annual report is ready`,'Review expected versus realized results, capital allocation, future commitments and your original thesis.','report')}
function generateClass(year){const rng=Engine.random('class-'+year),first=['Adrian','Bennett','Cameron','Darius','Elliot','Felix','Grayson','Hayden','Isaiah','Jalen','Kieran','Landon','Malik','Nolan','Owen','Parker','Quentin','Rowan','Silas','Theo','Uriah','Victor','Wesley','Xavier','Yusuf','Zane'],last=['Ashford','Benton','Calloway','Dunbar','Ellison','Fairchild','Granger','Holloway','Irving','Jamison','Kendrick','Langford','Mercer','North','Oakley','Prescott','Quinlan','Redford','Sinclair','Thorne','Underwood','Vale','Whitcomb','York','Zimmer'],positions=['QB','RB','WR','WR','TE','OL','OL','OL','EDGE','IDL','LB','CB','CB','S','K','P'],used=new Set(),players=[];for(let i=0;i<300;i++){let name;do{name=first[Math.floor(rng()*first.length)]+' '+String.fromCharCode(65+((year-2027)%26+26)%26)+'. '+last[Math.floor(rng()*last.length)]}while(used.has(name));used.add(name);players.push({id:`fictional-${year}-${i+1}`,name,school:['Fictional Northern State','Fictional Coastal Tech','Fictional Lakeside','Fictional Mountain A&M'][Math.floor(rng()*4)],position:positions[Math.floor(rng()*positions.length)],age:21+Math.floor(rng()*3),fictional:true,projectedGPI:Math.round(38+(rng()+rng()+rng())/3*40),uncertainty:6+Math.floor(rng()*13),archetype:['High ceiling','Ready contributor','Development prospect','Versatile depth'][Math.floor(rng()*4)],evidence:'fictional',scoreBasis:'Simulated scouting projection; fictional player'})}players.sort((a,b)=>(b.projectedGPI-(['K','P'].includes(b.position)?22:0))-(a.projectedGPI-(['K','P'].includes(a.position)?22:0)));players.forEach((p,i)=>p.draftPriority=i+1);return{players,source:null,boardSource:null,fictional:true,projectionMethod:'Fictional class: simulated projected GPI on the same visible scale. No real prospect or college-data claims.'}}
function develop(p,year){const q={...p};q.age=q.age?Math.round((q.age+1)*10)/10:q.age;if(Number.isFinite(q.score)){const drift=(q.age||27)<26?1.5:(q.age||27)>30?-1.5:0;q.score=Math.max(20,Math.min(90,Math.round((q.score+drift+(Engine.random('develop-'+year+q.id)()-.5)*5)*10)/10));q.projected=true}return q}
function nextYear(s,db){if(s.phase!=='review'||!s.results)throw Error('Complete the regular season and review the annual report first.');const prior=s.year;s.year++;s.phase='offseason';s.day=1;s.results=null;s.block=[];s.offers=[];s.decisions={};s.expiring=[];s.reviewed=false;s.finalReviewed=false;s.log=[];s.reflection='';s.plans=[];s.prospects=generateClass(s.year);const catalog=new Map((s.evidenceCatalog||GM.catalog(db)).map(p=>[p.id,p]));s.freeAgents=s.freeAgents.map(f=>({...f,player:develop(f.player||catalog.get(f.id)||f,s.year)}));const teams=[s.team,...Object.keys(s.league)],future=s.year+1;for(const t of teams){let roster=ownerRoster(s,t),expired=[];roster=roster.flatMap(p=>{const q=develop(p,s.year);if(!Number.isFinite(q.guaranteesRemaining)&&Number.isFinite(q.guarantees))q.guaranteesRemaining=Math.min(q.guarantees,p.cost*(p.contractYears||1));if(Number.isFinite(q.guaranteesRemaining))q.guaranteesRemaining=Math.max(0,q.guaranteesRemaining-p.cost);q.contractYears=(q.contractYears??(q.nextCost>0?2:1))-1;if(q.contractYears<=0){expired.push(q);return[]}q.cost=q.nextCost||q.cost;q.nextCost=q.contractYears>1?q.cost:0;q.cap=q.cost;q.savings=q.cost;q.cutSavings=q.cost;q.dead=0;q.tradable=true;q.kind='Returning player';GM.contractLedger(q);return[q]});for(const p of expired){s.freeAgents.push({id:p.id,name:p.name,status:'Simulated UFA',source:p.source,player:p,verified:false,note:'Contract expiration in the game, not a real-world availability claim.'});if(t===s.team)s.expiring.push({...p,status:'Simulated UFA'})}const r=s.season.records[t];if(t!==s.team)s.league[t].mode=r.wins/17<.45?'rebuild':'win';s.teamElo[t]=s.teamElo[t]+Math.max(-70,Math.min(70,(r.wins-8.5)*9));const retiredDead=(s.deadCharges||[]).filter(d=>d.team===t&&d.year===prior).reduce((v,d)=>v+d.amount,0);const originalTotal=retiredDead+ownerRoster(s,t).reduce((a,p)=>a+p.cost,0),currentTotal=roster.reduce((a,p)=>a+p.cost,0);if(t===s.team){s.roster=roster;s.budget+=originalTotal-currentTotal+12000000;s.picks=s.picks.filter(p=>p.year>=s.year)}else{s.league[t].roster=roster;if(Number.isFinite(s.league[t].budget))s.league[t].budget+=originalTotal-currentTotal+12000000;s.league[t].picks=s.league[t].picks.filter(p=>p.year>=s.year)}const picks=t===s.team?s.picks:s.league[t].picks;for(const p of picks)p.discount=p.year===s.year?1:.85;for(let round=1;round<=7;round++)picks.push({id:`${t}-${future}-${round}`,year:future,round,from:t,assumed:true,discount:.85});const ranks=Object.keys(s.season.records).sort((a,b)=>s.season.records[a].wins-s.season.records[b].wins||a.localeCompare(b));for(const k of picks){k.projectedOverall=(k.round-1)*32+ranks.indexOf(k.from.split(' ')[0])+1;k.slotBasis='Projected from latest simulated standings';}s.initialRosters[t]=clone(roster)}s.original=clone(s.roster);s.yearStartBudget=s.budget;s.yearStartPicks=s.picks.length;s.draft={started:false,done:false,index:0,selections:[],order:[],rookieCost:0};s.season=null;sync(s);news(s,`Welcome to the ${s.year} offseason`,`Contracts rolled forward from ${prior}. Future ledgers use simplified flat pay, expiration savings and a $12M annual cap-growth assumption. Review your new expiring contracts before making moves.`,'office');return s}
return{init,upgradeRoster,allPlayers,pool,sync,advanceDay,standingsOrder,fixtures,preview,startSeason,nextWeekRequest,playWeek,nextYear,generateClass,news,reconcileCap};})();
if(typeof module!=='undefined')module.exports=Campaign;
