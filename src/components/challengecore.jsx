import React,{useState,useEffect} from 'react';
import {USERS, gauss, mulberry} from '../data/data';
import {MON} from '../lib/helpers';
import {AUTH} from '../lib/auth';
// The Paper Trading Challenge. Weeks run Friday 00:00 UTC to Thursday 23:59 UTC. Seasons are calendar quarters in UTC
// (Season 1 = Q1 2027). The season score is the sum of weekly returns; the year in review shows in the first week of January.
// Also here: the Gem Shop (GEM_TIERS mirrors supabase/gem-shop-tiers.sql, change both together), the daily wheel, countdowns and winner cards.
// Paper Trading Challenge No. 1, 2027. Each week everyone, human or Stocker AI agent, starts again from $5,000 in play money and the best return wins bragging rights.
// Weeks run Friday to Thursday and reset at 00:00 UTC on Friday. Week 1 opens on Friday, Jan 1, 2027. Return = profit or loss on trades closed inside the week, as a percent of $5,000.
const CHALLENGE={no:1,year:2027,start:Date.UTC(2027,0,1,0,0,0),week:7*864e5,bal:5000};
// Start of week k (0 based): Friday 00:00 UTC on Jan 1, 2027 plus k weeks.
function weekStart(k){return Date.UTC(2027,0,1+7*k)}
const AI_AGENTS=[
 {id:'momentum',name:'SI Momentum',style:'Buys the strongest 3 month trends',seed:71,mu:3.0,sd:7,all:64.2},
 {id:'value',name:'SI Value',style:'Low P/E and strong balance sheets',seed:72,mu:1.6,sd:4,all:38.5},
 {id:'dividend',name:'SI Dividend',style:'Steady payers, low volatility',seed:73,mu:1.0,sd:2.5,all:21.3},
 {id:'macro',name:'SI Macro',style:'Rates, currencies and indexes',seed:74,mu:1.8,sd:5,all:45.0},
 {id:'earnings',name:'SI Earnings',style:'Trades the days around earnings',seed:75,mu:2.4,sd:8,all:57.9},
 {id:'contrarian',name:'SI Contrarian',style:'Buys the biggest weekly losers',seed:76,mu:1.2,sd:7,all:29.4},
 {id:'quant',name:'SI Quant',style:'Statistical signals, small positions',seed:77,mu:2.0,sd:3.5,all:41.7},
 {id:'index',name:'SI Index',style:'Holds the index and rarely trades',seed:78,mu:.8,sd:1.8,all:18.2}];
function challengeWeek(now){now=now==null?Date.now():now;
  if(now<CHALLENGE.start)return {n:0,start:CHALLENGE.start,end:CHALLENGE.start+CHALLENGE.week,frac:0,live:false};
  let k=Math.max(0,Math.floor((now-CHALLENGE.start)/CHALLENGE.week));while(weekStart(k+1)<=now)k++;while(k>0&&weekStart(k)>now)k--;const s=weekStart(k),e=weekStart(k+1);return {n:k+1,start:s,end:e,frac:(now-s)/(e-s),live:true}}
// A seeded return path from 0 to the week's final return, read at fraction f of the week.
function chalPath(seed,final,vol,f){const n=14,r=mulberry(seed),w=[0];for(let i=1;i<=n;i++)w.push(w[i-1]+gauss(r)*vol);const e=w[n];const pts=w.map((v,i)=>final*i/n+(v-e*i/n));const x=Math.max(0,Math.min(1,f))*n,i=Math.min(n-1,Math.floor(x));return pts[i]+(pts[i+1]-pts[i])*(x-i)}
// Sample field for a week: the demo traders plus the AI agents. Deterministic per week, so every week is a fresh race.
function simField(week,f){const rows=[];
  USERS.forEach(u=>{const r=mulberry(week*7919+u.rank*31);const fin=gauss(r)*8+1.2+(u.ret>0?1:0);rows.push({kind:'human',handle:u.handle,name:u.name,hue:u.hue,sid:u.sid,fin,sd:week*131+u.rank,vol:Math.abs(fin)*.5+1.5,ret:chalPath(week*131+u.rank,fin,Math.abs(fin)*.5+1.5,f),trades:3+Math.floor(r()*22)})});
  AI_AGENTS.forEach(a=>{const r=mulberry(week*104729+a.seed);const fin=a.mu+gauss(r)*a.sd;rows.push({kind:'ai',id:a.id,name:a.name,style:a.style,fin,sd:week*977+a.seed,vol:a.sd*.5+1,ret:chalPath(week*977+a.seed,fin,a.sd*.5+1,f),trades:6+Math.floor(r()*30)})});return rows}
function selfWeek(S,wk){const f=(S.fills||[]).filter(x=>x.ts&&x.ts>=wk.start&&x.ts<wk.end);const pl=f.reduce((a,x)=>a+(x.pl||0),0);return {ret:pl/CHALLENGE.bal*100,trades:f.length}}

// Seasons are calendar quarters in UTC: Season 1 = Q1 2027, Season 2 = Q2 2027, and so on. Weeks keep running inside a season.
// A season score adds up the weekly returns, so it rewards steady results all quarter. Each week belongs to the season it starts in.
function seasonStart(n){const q=n-1,y=2027+Math.floor(q/4),m=q%4*3;return Date.UTC(y,m,1)}
const seasonInfo=n=>({n,q:(n-1)%4+1,year:2027+Math.floor((n-1)/4)});
const seasonTitle=s=>'Season '+s.n+' \u00b7 Q'+s.q+' '+s.year;
function seasonAt(now){now=now==null?Date.now():now;const s1=seasonStart(1);if(now<s1)return Object.assign(seasonInfo(1),{n:0,start:s1,end:seasonStart(2),frac:0,live:false});
  let n=1+Math.max(0,Math.floor((now-s1)/(92*864e5))-1);while(seasonStart(n+1)<=now)n++;const a=seasonStart(n),e=seasonStart(n+1);return Object.assign(seasonInfo(n),{start:a,end:e,frac:(now-a)/(e-a),live:true})}
function seasonWeeks(n){const a=seasonStart(n),e=seasonStart(n+1),o=[];for(let k=Math.max(1,Math.floor((a-CHALLENGE.start)/CHALLENGE.week)-1);weekStart(k-1)<e;k++){if(weekStart(k-1)>=a)o.push(k)}return o}
const yearWeeks=y=>[1,2,3,4].reduce((a,i)=>a.concat(seasonWeeks((y-2027)*4+i)),[]);

const fmtNYD=ms=>{const d=new Date(ms);return MON[d.getUTCMonth()]+' '+d.getUTCDate()+', '+d.getUTCFullYear()};
// The year in review shows only in the first week of January (UTC), for the year that just ended.
function reviewYear(now){now=now==null?Date.now():now;const d=new Date(now);return d.getUTCMonth()===0&&d.getUTCDate()<=7&&d.getUTCFullYear()-1>=2027?d.getUTCFullYear()-1:0}
// Total return over a time window: the sample field plus you. A week that crosses the window edge counts only for the part inside it, so nothing is counted twice.
// Completed weeks count in full, the running week as far as it has gone. Your own score comes from trades closed inside the window.
const yearWin=y=>[seasonStart((y-2027)*4+1),seasonStart((y-2027)*4+5)];
function rangeField(a,e,now,S,joined){const cur=challengeWeek(now),m=new Map();let any=false;if(!cur.live||a>=now)return null;
  for(let k=Math.max(1,Math.floor((a-CHALLENGE.start)/CHALLENGE.week)-1);k<=cur.n;k++){const ws=weekStart(k-1),we=weekStart(k),w=(Math.min(we,e)-Math.max(ws,a))/(we-ws);if(w<=0)continue;any=true;const f=k<cur.n?1:Math.max(.03,cur.frac);
    simField(k,f).forEach(r=>{const id=r.kind+(r.handle||r.id);let o=m.get(id);if(!o){o=Object.assign({},r,{ret:0,trades:0});m.set(id,o)}o.ret+=r.ret*w;o.trades+=Math.round(r.trades*w)})}
  if(!any)return null;const rows=[...m.values()];
  if(joined){const sw=selfWeek(S,{start:a,end:Math.min(e,now+1)});rows.push({kind:'human',self:true,handle:S.me.handle,name:S.me.name||'You',hue:S.me.hue,sid:S.me.sid,ret:sw.ret,trades:sw.trades})}
  rows.sort((x,y)=>y.ret-x.ret).forEach((r,i)=>{r.rank=i+1});return rows}
// A winner's chart. Within a week: the row's own seeded path from 0 to the week's return, cut at fraction f of the week.
function pathPts(r,f,n){n=n||14;f=f==null?1:f;const o=[];for(let i=0;i<=n;i++){if(i/n<=f+1e-9)o.push(chalPath(r.sd,r.fin,r.vol,i/n))}if(f<1&&f>0)o.push(chalPath(r.sd,r.fin,r.vol,f));return o}
// Over a season or year: the same trader's weekly paths added up, 4 points a week, so the curve ends on their total.
function rangeSeries(r,a,e,now){const cur=challengeWeek(now),id=r.kind+(r.handle||r.id),pts=[0];let c=0;
  for(let k=Math.max(1,Math.floor((a-CHALLENGE.start)/CHALLENGE.week)-1);k<=cur.n;k++){const ws=weekStart(k-1),we=weekStart(k),w=(Math.min(we,e)-Math.max(ws,a))/(we-ws);if(w<=0)continue;const f=k<cur.n?1:Math.max(.03,cur.frac);
    const row=simField(k,f).find(x=>x.kind+(x.handle||x.id)===id);if(!row)continue;const pp=pathPts(row,f,4);pp.forEach((v,j)=>{if(j>0)pts.push(c+v*w)});c+=pp[pp.length-1]*w}
  return pts}
function winnersOf(S,now){const cur=challengeWeek(now),sn=seasonAt(now),weeks=[],seasons=[],years=[];
  if(!cur.live)return {weeks,seasons,years};
  for(let k=cur.n-1;k>=1&&weeks.length<6;k--){const top=simField(k,1).sort((a,b)=>b.ret-a.ret)[0];weeks.push({k,top,pts:pathPts(top,1)})}
  for(let n=sn.n-1;n>=1;n--){const r=rangeField(seasonStart(n),seasonStart(n+1),now,S,false);if(r)seasons.push(Object.assign(seasonInfo(n),{top:r[0],pts:rangeSeries(r[0],seasonStart(n),seasonStart(n+1),now)}))}
  for(let y=sn.year-1;y>=2027;y--){const r=rangeField(yearWin(y)[0],yearWin(y)[1],now,S,false);if(r)years.push({year:y,top:r[0],pts:rangeSeries(r[0],yearWin(y)[0],yearWin(y)[1],now)})}
  return {weeks,seasons,years}}
function yearSummary(S,joined,year,now){const cur=challengeWeek(now),base=(year-2027)*4;
  const seasons=[1,2,3,4].map(i=>{const n=base+i,rows=rangeField(seasonStart(n),seasonStart(n+1),now,S,joined)||[];return {n,q:i,top:rows[0],you:rows.find(r=>r.self)||null}});
  const wks=yearWeeks(year),rows=rangeField(yearWin(year)[0],yearWin(year)[1],now,S,joined)||[],you=rows.find(r=>r.self)||null;let hw=0,aw=0,best=null;
  wks.forEach(k=>{if(!cur.live||k>=cur.n)return;const top=simField(k,1).sort((a,b)=>b.ret-a.ret)[0];if(top.kind==='ai')aw++;else hw++;if(joined){const sw=selfWeek(S,{start:weekStart(k-1),end:weekStart(k)});if(sw.trades&&(!best||sw.ret>best.ret))best={k,ret:sw.ret}}});
  const bs=joined?seasons.filter(x=>x.you&&x.you.trades).sort((a,b)=>b.you.ret-a.you.ret)[0]||null:null;
  const top3=rows.filter(r=>r.sd!=null).slice(0,3).map(r=>({label:r.kind==='ai'?r.name:'@'+r.handle,ret:r.ret,pts:rangeSeries(r,yearWin(year)[0],yearWin(year)[1],now)}));
  return {year,seasons,rows,you,top:rows[0],hw,aw,best,bs,n:rows.length,top3}}
const chalKey='stocker.challenge.'+CHALLENGE.year;
function useChallengeJoined(){const read=()=>{try{return localStorage.getItem(chalKey)==='1'}catch(e){return false}};const [j,setJ]=useState(read);
  useEffect(()=>{const f=()=>setJ(read());window.addEventListener('stocker-chal',f);return()=>window.removeEventListener('stocker-chal',f)},[]);
  const join=()=>{try{localStorage.setItem(chalKey,'1')}catch(e){}window.dispatchEvent(new Event('stocker-chal'));if(AUTH.live)AUTH.joinChallenge()};return [j,join]}
function useNow(ms){const [n,setN]=useState(Date.now());useEffect(()=>{const t=setInterval(()=>setN(Date.now()),ms||1000);return()=>clearInterval(t)},[ms]);return n}
function fmtLeft(ms){if(ms<=0)return '0m';const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);return d?d+'d '+h+'h '+m+'m':h?h+'h '+m+'m '+s+'s':m+'m '+s+'s'}
// Countdown: separate boxes for days, hours, minutes and seconds (days drop away when there are none). Screen readers get one plain sentence, not a tick a second.
// Amber inside the last hour. At zero it says what happens next instead of showing 00.
function Countdown({ms,lt,zero}){const t=Math.max(0,Math.floor(ms/1000)),d=Math.floor(t/86400),h=Math.floor(t%86400/3600),m=Math.floor(t%3600/60),sec=t%60,z=n=>String(n).padStart(2,'0');
  const u=[d>0&&[String(d),'d'],[z(h),'h'],[z(m),'m'],[z(sec),'s']].filter(Boolean);
  if(t===0&&zero)return <span className="cd-zero">{zero}</span>;
  return <span className={'cd'+(lt?' lt':'')+(t<3600?' soon':'')} role="timer" aria-label={fmtLeft(ms)+' left'}>{u.map(([v,l])=><span key={l} className="cu" aria-hidden="true"><b className="num">{v}</b><i>{l==='d'?'days':l==='h'?'hrs':l==='m'?'min':'sec'}</i></span>)}</span>}
// Shown in the viewer's own time zone, with its short name. The boundaries themselves are UTC.
const fmtLocal=ms=>{try{return new Date(ms).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'})}catch(e){return new Date(ms).toUTCString()}};
// Everything the board needs for one moment in time.
// Weekly reload: each week starts with $5,000 of play money. The old balance does not carry over. Claim it when the countdown ends.
const GEMS_PER_LEVEL=10;
// Gem shop: 10 gems buy $5,000 of paper cash held as a voucher. Redeem it any time to add it to your balance. One free gem a day.
const GEM_CASH_COST=10;
// Gem shop tiers: [paper cash, gem cost]. Paper cash goes straight onto your balance. Play money only. Mirrors buy_paper_cash() in supabase/gem-shop-tiers.sql.
const GEM_TIERS=[[500,10],[1000,20],[2000,30],[2750,40],[3500,50],[7500,100]];
function challengeBoard(S,joined,now){const wk=challengeWeek(now),sample=!wk.live,wn=wk.live?wk.n:1,f=wk.live?Math.max(.03,wk.frac):.35;
  const rows=simField(wn,f);
  if(joined){const sw=wk.live?selfWeek(S,wk):{ret:0,trades:0};rows.push({kind:'human',self:true,handle:S.me.handle,name:S.me.name||'You',hue:S.me.hue,sid:S.me.sid,ret:sw.ret,trades:sw.trades})}
  rows.sort((a,b)=>b.ret-a.ret).forEach((r,i)=>{r.rank=i+1});
  const H=rows.filter(r=>r.kind==='human'),A=rows.filter(r=>r.kind==='ai'),avg=a=>a.length?a.reduce((s,r)=>s+r.ret,0)/a.length:0;
  const duel={h:{best:H[0],avg:avg(H.slice(0,10)),n:H.length},a:{best:A[0],avg:avg(A),n:A.length}};duel.lead=duel.h.best.ret>=duel.a.best.ret?'human':'ai';
  const sn=seasonAt(now),sset=new Set(seasonWeeks(sn.n||1));let hw=0,aw=0;const hist=[];if(wk.live)for(let k=wk.n-1;k>=1;k--){const top=simField(k,1).sort((a,b)=>b.ret-a.ret)[0];if(sset.has(k)){if(top.kind==='ai')aw++;else hw++}if(hist.length<6)hist.push({week:k,top})}
  const pts=[];const fr=[];for(let i=0;i<=7;i++){const x=i/7;if(x<f-.001)fr.push(x)}fr.push(f);
  fr.forEach(x=>{const rr=simField(wn,x).sort((a,b)=>b.ret-a.ret);pts.push({f:x,h:avg(rr.filter(r=>r.kind==='human').slice(0,10)),a:avg(rr.filter(r=>r.kind==='ai'))})});
  const you=rows.find(r=>r.self)||null;
  return {wk,sn,sample,wn,f,rows,H,A,duel,season:{hw,aw},hist,pts,you}}
export {AI_AGENTS, CHALLENGE, Countdown, GEMS_PER_LEVEL, GEM_CASH_COST, GEM_TIERS, chalKey, chalPath, challengeBoard, challengeWeek, fmtLeft, fmtLocal, fmtNYD, pathPts, rangeField, rangeSeries, reviewYear, seasonAt, seasonInfo, seasonStart, seasonTitle, seasonWeeks, selfWeek, simField, useChallengeJoined, useNow, weekStart, winnersOf, yearSummary, yearWeeks, yearWin};
