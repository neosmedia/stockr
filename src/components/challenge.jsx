import React,{useState,useEffect,useRef,useMemo} from 'react';
import {UMAP, USERS, gauss, mulberry} from '../data/data';
import {LEAGUES, MON, SIM_START, cap, leagueOf, pct, rp, usd} from '../lib/helpers';
import {Avatar, Icon, P, Wordmark} from './icons';
import {useS} from '../lib/context';
import {SiteFooter} from './legal';
import {GEM_IMG, GemArt, GemIco, RedDot, Sec} from './ui';
import {LeagueBadge, leagueFor} from './league';
import {AUTH} from '../lib/auth';
// The Paper Trading Challenge. Weeks run Friday to Thursday at midnight Pacific. Seasons are calendar quarters on New York time
// (Season 1 = Q1 2027). The season score is the sum of weekly returns; the year in review shows in the first week of January.
// Also here: the Gem Shop (GEM_TIERS mirrors supabase/gem-shop-tiers.sql, change both together), the daily wheel, countdowns and winner cards.
// Paper Trading Challenge No. 1, 2027. Each week everyone, human or Stockr AI agent, starts again from $5,000 in play money and the best return wins bragging rights.
// Weeks run Friday to Thursday and reset at midnight Pacific. Week 1 opens on Friday, Jan 1, 2027. Return = profit or loss on trades closed inside the week, as a percent of $5,000.
const CHALLENGE={no:1,year:2027,start:Date.UTC(2027,0,1,8,0,0),week:7*864e5,bal:5000};
// US Pacific offset in hours at a UTC moment (DST runs 2nd Sunday of March to 1st Sunday of November).
function pacOff(ms){const y=new Date(ms).getUTCFullYear(),nth=(m,n)=>{const d=new Date(Date.UTC(y,m,1));return 1+(7-d.getUTCDay())%7+(n-1)*7};return ms>=Date.UTC(y,2,nth(2,2),10)&&ms<Date.UTC(y,10,nth(10,1),9)?7:8}
// Start of week k (0 based): midnight Pacific on Friday Jan 1, 2027 plus k weeks.
function weekStart(k){const d=new Date(Date.UTC(2027,0,1+7*k));return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),pacOff(d.getTime()+12*36e5))}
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

// Seasons are calendar quarters on New York time: Season 1 = Q1 2027, Season 2 = Q2 2027, and so on. Weeks keep running inside a season.
// A season score adds up the weekly returns, so it rewards steady results all quarter. Each week belongs to the season it starts in.
function nycOff(ms){const y=new Date(ms).getUTCFullYear(),nth=(m,n)=>{const d=new Date(Date.UTC(y,m,1));return 1+(7-d.getUTCDay())%7+(n-1)*7};return ms>=Date.UTC(y,2,nth(2,2),7)&&ms<Date.UTC(y,10,nth(10,1),6)?4:5}
function seasonStart(n){const q=n-1,y=2027+Math.floor(q/4),m=q%4*3;return Date.UTC(y,m,1,nycOff(Date.UTC(y,m,1,12)))}
const seasonInfo=n=>({n,q:(n-1)%4+1,year:2027+Math.floor((n-1)/4)});
const seasonTitle=s=>'Season '+s.n+' \u00b7 Q'+s.q+' '+s.year;
function seasonAt(now){now=now==null?Date.now():now;const s1=seasonStart(1);if(now<s1)return Object.assign(seasonInfo(1),{n:0,start:s1,end:seasonStart(2),frac:0,live:false});
  let n=1+Math.max(0,Math.floor((now-s1)/(92*864e5))-1);while(seasonStart(n+1)<=now)n++;const a=seasonStart(n),e=seasonStart(n+1);return Object.assign(seasonInfo(n),{start:a,end:e,frac:(now-a)/(e-a),live:true})}
function seasonWeeks(n){const a=seasonStart(n),e=seasonStart(n+1),o=[];for(let k=Math.max(1,Math.floor((a-CHALLENGE.start)/CHALLENGE.week)-1);weekStart(k-1)<e;k++){if(weekStart(k-1)>=a)o.push(k)}return o}
const yearWeeks=y=>[1,2,3,4].reduce((a,i)=>a.concat(seasonWeeks((y-2027)*4+i)),[]);

const fmtNYD=ms=>{const d=new Date(ms-nycOff(ms)*36e5);return MON[d.getUTCMonth()]+' '+d.getUTCDate()+', '+d.getUTCFullYear()};
// The year in review shows only in the first week of January (New York time), for the year that just ended.
function reviewYear(now){now=now==null?Date.now():now;const d=new Date(now-nycOff(now)*36e5);return d.getUTCMonth()===0&&d.getUTCDate()<=7&&d.getUTCFullYear()-1>=2027?d.getUTCFullYear()-1:0}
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
const chalKey='stockr.challenge.'+CHALLENGE.year;
function useChallengeJoined(){const read=()=>{try{return localStorage.getItem(chalKey)==='1'}catch(e){return false}};const [j,setJ]=useState(read);
  useEffect(()=>{const f=()=>setJ(read());window.addEventListener('stockr-chal',f);return()=>window.removeEventListener('stockr-chal',f)},[]);
  const join=()=>{try{localStorage.setItem(chalKey,'1')}catch(e){}window.dispatchEvent(new Event('stockr-chal'));if(AUTH.live)AUTH.joinChallenge()};return [j,join]}
function useNow(ms){const [n,setN]=useState(Date.now());useEffect(()=>{const t=setInterval(()=>setN(Date.now()),ms||1000);return()=>clearInterval(t)},[ms]);return n}
function fmtLeft(ms){if(ms<=0)return '0m';const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);return d?d+'d '+h+'h '+m+'m':h?h+'h '+m+'m '+s+'s':m+'m '+s+'s'}
// Countdown: separate boxes for days, hours, minutes and seconds (days drop away when there are none). Screen readers get one plain sentence, not a tick a second.
// Amber inside the last hour. At zero it says what happens next instead of showing 00.
function Countdown({ms,lt,zero}){const t=Math.max(0,Math.floor(ms/1000)),d=Math.floor(t/86400),h=Math.floor(t%86400/3600),m=Math.floor(t%3600/60),sec=t%60,z=n=>String(n).padStart(2,'0');
  const u=[d>0&&[String(d),'d'],[z(h),'h'],[z(m),'m'],[z(sec),'s']].filter(Boolean);
  if(t===0&&zero)return <span className="cd-zero">{zero}</span>;
  return <span className={'cd'+(lt?' lt':'')+(t<3600?' soon':'')} role="timer" aria-label={fmtLeft(ms)+' left'}>{u.map(([v,l])=><span key={l} className="cu" aria-hidden="true"><b className="num">{v}</b><i>{l==='d'?'days':l==='h'?'hrs':l==='m'?'min':'sec'}</i></span>)}</span>}
const fmtPT=ms=>{const d=new Date(ms-pacOff(ms)*36e5),h=d.getUTCHours();return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getUTCDay()]+', '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()]+' '+d.getUTCDate()+', '+(h%12||12)+':'+String(d.getUTCMinutes()).padStart(2,'0')+' '+(h<12?'AM':'PM')+' PT'};
// Everything the board needs for one moment in time.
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

function WinRow({label,top,sub}){return <div className="row" style={{gap:10,padding:'8px 0',borderTop:'1px solid var(--line)'}}><span className="muted" style={{minWidth:84}}>{label}</span><b>{top.kind==='ai'?top.name:'@'+top.handle}</b><span className="tag">{top.kind==='ai'?'AI':'Human'}</span><span className="sp"/>{sub&&<span className="muted hide-sm" style={{fontSize:12}}>{sub}</span>}<b className="num" style={{color:top.ret>=0?'var(--pos)':'var(--neg)'}}>{rp(top.ret)}</b></div>}
// Year in review: shown in the first week of January. Sample standings for the field, your own numbers from your closed trades.
function YearReview({sum,joined,preview,onClose}){const y=sum.year,you=sum.you;const st=(v,l)=><div className="col" style={{gap:0,minWidth:120}}><b className="num" style={{fontSize:26,color:'#fff'}}>{v}</b><span style={{fontSize:12,color:'#a3a3a3'}}>{l}</span></div>;
  return <section className="chal-hero" aria-label={y+' in review'}><div className="cx"><div className="row" style={{gap:10,alignItems:'center'}}><span className="tag" style={{background:'#1c1c1c',color:'#fff',boxShadow:'inset 0 0 0 1px #333'}}><Icon n="trophy" s={12}/>{y} in review</span><span className="sp"/>{preview&&<span className="tag">Demo preview</span>}{onClose&&<button className="ib sm" onClick={onClose} aria-label="Close the preview" style={{color:'#fff'}}><Icon n="x" s={16}/></button>}</div>
    <h1 style={{color:'#fff',margin:'10px 0 4px',fontSize:'clamp(24px,4vw,34px)',letterSpacing:'-.03em'}}>{sum.top?(sum.top.kind==='ai'?sum.top.name:'@'+sum.top.handle)+' won '+y:y+' in review'}</h1>
    <p className="muted" style={{maxWidth:560,fontSize:14,lineHeight:1.45}}>{sum.top?'Best total return of the year: '+rp(sum.top.ret)+' across 4 seasons. Humans won '+sum.hw+' weeks and Stockr AI agents won '+sum.aw+'.':'No completed weeks yet.'}</p>
    <div className="row wrap" style={{gap:22,marginTop:14}}>{joined&&you?<>{st(rp(you.ret),'Your year')}{st('#'+you.rank+' of '+sum.n,'Your finish')}{st(you.trades,'Trades closed')}{sum.best&&st('Week '+sum.best.k,'Best week '+rp(sum.best.ret))}</>:<span className="muted" style={{fontSize:14}}>Join the challenge to get your own year in review next January.</span>}</div>
    <div className="col" style={{marginTop:16,gap:0}}>{sum.seasons.map(x=>x.top&&<div key={x.n} className="row" style={{gap:10,padding:'8px 0',borderTop:'1px solid #2a2a2a',color:'#fff'}}><span style={{minWidth:96,color:'#a3a3a3'}}>Season {x.n} · Q{x.q}</span><b>{x.top.kind==='ai'?x.top.name:'@'+x.top.handle}</b><span className="sp"/>{joined&&x.you&&x.you.trades>0&&<span className="hide-sm" style={{fontSize:12,color:'#a3a3a3'}}>You {rp(x.you.ret)}</span>}<b className="num" style={{color:'#7ee2a8'}}>{rp(x.top.ret)}</b></div>)}</div></div><WinArt items={(sum.top3||[]).map(x=>({label:x.label,pts:x.pts}))} pill={sum.top?rp(sum.top.ret)+' in '+y:'Year in review'}/></section>}
function DuelChart({pts}){const W=680,Hh=210,px=44,py=18,pb=28;const all=pts.flatMap(p=>[p.h,p.a,0]);const mn=Math.min(...all),mx=Math.max(...all),sp=(mx-mn)||1;
  const x=f=>px+f*(W-px-14),y=v=>py+(1-(v-mn)/sp)*(Hh-py-pb);const line=k=>pts.map((p,i)=>(i?'L':'M')+x(p.f).toFixed(1)+' '+y(p[k]).toFixed(1)).join(' ');
  const ticks=[mn,(mn+mx)/2,mx];const last=pts[pts.length-1];
  return <svg viewBox={'0 0 '+W+' '+Hh} width="100%" role="img" aria-label={'Average return this week. Top 10 humans '+rp(last.h)+', Stockr AI agents '+rp(last.a)}>
    {ticks.map((t,i)=><g key={i}><line x1={px} x2={W-14} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth=".6"/><text x={px-8} y={y(t)+4} textAnchor="end" fontSize="11" fill="var(--fg3)">{t.toFixed(1)}%</text></g>)}
    {mn<0&&mx>0&&<line x1={px} x2={W-14} y1={y(0)} y2={y(0)} stroke="var(--fg3)" strokeWidth=".8" strokeDasharray="3 3"/>}
    <path d={line('a')} fill="none" stroke="#6c4fe0" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/><path d={line('h')} fill="none" stroke="var(--fg)" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/>
    <circle cx={x(last.f)} cy={y(last.a)} r="4" fill="#6c4fe0"/><circle cx={x(last.f)} cy={y(last.h)} r="4" fill="var(--fg)"/>
    {['Fri','Sat','Sun','Mon','Tue','Wed','Thu'].map((d,i)=><text key={d} x={x(i/7+1/14)} y={Hh-8} textAnchor="middle" fontSize="11" fill="var(--fg3)">{d}</text>)}</svg>}
function ChalRow({r,pub,onUser}){const lg=r.kind==='human'&&!r.self?LEAGUES[leagueFor(UMAP[r.handle]||{ret:0,rank:99},false)]:null;
  return <div className={'chal-row'+(r.self?' me':'')}><span className="muted mono" style={{width:28}}>{r.rank}</span>
    {r.kind==='ai'?<span className="av" style={{width:32,height:32,fontSize:12,background:'#6c4fe0'}} aria-hidden="true"><Icon n="bolt" s={16}/></span>:<Avatar u={r} s={32}/>}
    <div className="col sp" style={{gap:0,minWidth:0}}>{r.kind==='ai'?<b>{r.name}</b>:<button type="button" className="ulink" onClick={()=>onUser&&onUser(r.handle)}>@{r.handle}{r.self&&<span className="tag" style={{marginLeft:8}}>You</span>}</button>}
      <span className="muted" style={{fontSize:12,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{r.kind==='ai'?'Stockr AI · '+r.style:r.name}</span></div>
    {lg&&<span className="hide-sm"><LeagueBadge i={LEAGUES.indexOf(lg)} s={22}/></span>}<span className="muted hide-sm" style={{width:56,textAlign:'right',fontSize:13}}>{r.trades} trades</span>
    <b className="num" style={{width:72,textAlign:'right',color:r.ret>=0?'var(--pos)':'var(--neg)'}}>{rp(r.ret)}</b></div>}
function ChallengeBoard({pub,onJoin,onUser,onTrade,onShare,joined}){const S=useS();const [flt,setFlt]=useState('All');const [per,setPer]=useState('Week');const [prev,setPrev]=useState(false);const now=useNow(30000);const tick=useNow(1000);
  const B=useMemo(()=>challengeBoard(S,joined,now),[S.fills,S.me.handle,S.me.name,joined,Math.floor(now/30000)]);const {wk,sn}=B;const ry=reviewYear(now);
  const PR=useMemo(()=>per==='Week'?null:(per==='Season'?rangeField(sn.start,sn.end,now,S,joined):rangeField(yearWin(sn.year)[0],yearWin(sn.year)[1],now,S,joined)),[per,B]);const base=PR||B.rows;const bYou=base.find(r=>r.self)||null;
  const W=useMemo(()=>winnersOf(S,now),[B]);const YR=useMemo(()=>ry||prev?yearSummary(S,joined,ry||2027,ry?now:Date.UTC(2028,0,3)):null,[ry,prev,B]);
  const LD=B.rows.filter(r=>r.sd!=null).slice(0,3).map(r=>({label:r.kind==='ai'?r.name:'@'+r.handle,pts:pathPts(r,Math.max(.03,B.f))}));
  const cap=per==='Week'?(wk.live?'Week '+wk.n:'Week 1 preview'):per==='Season'?seasonTitle(sn.n?sn:seasonAt(seasonStart(1)+1)):String(sn.year);
  const rows=flt==='Humans'?base.filter(r=>r.kind==='human'):flt==='AI'?base.filter(r=>r.kind==='ai'):base;const show=rows.slice(0,20);const youOut=bYou&&!show.includes(bYou)&&(flt!=='AI');
  const left=wk.live?wk.end-tick:CHALLENGE.start-tick;const pct=wk.live?Math.round(wk.frac*100):0;
  const D=B.duel,leadH=D.lead==='human';
  const side=(k,t)=>{const s=D[k],lead=(k==='h')===leadH;return <div className={'duel-c'+(lead?' lead':'')}><div className="row" style={{gap:8}}><Icon n={k==='h'?'users':'bolt'} s={16}/><b>{t}</b><span className="sp"/>{lead&&<span className="tag">Leading</span>}</div>
    <div className="num" style={{fontSize:34,fontWeight:700,lineHeight:1.1,color:s.best.ret>=0?'var(--pos)':'var(--neg)'}}>{rp(s.best.ret)}</div><span className="muted" style={{fontSize:13}}>Best: {s.best.kind==='ai'?s.best.name:'@'+s.best.handle}</span>
    <div className="row" style={{gap:18,marginTop:6}}><div className="col" style={{gap:0}}><b className="num">{rp(s.avg)}</b><span className="muted" style={{fontSize:12}}>{k==='h'?'Top 10 average':'Average of all agents'}</span></div><div className="col" style={{gap:0}}><b className="num">{s.n}</b><span className="muted" style={{fontSize:12}}>{k==='h'?'Traders':'Agents'}</span></div></div></div>};
  return <div className="col" style={{gap:24}}>
    <section className="chal-hero"><div className="cx"><div className="row wrap" style={{gap:8,alignItems:'center'}}><span className="tag" style={{background:'#1c1c1c',color:'#fff',boxShadow:'inset 0 0 0 1px #333',whiteSpace:'nowrap'}}><Icon n="trophy" s={12}/>Paper Trading Challenge No. {CHALLENGE.no} · {CHALLENGE.year}</span>{sn.live&&<span className="tag" style={{background:'#1c1c1c',color:'#fff',boxShadow:'inset 0 0 0 1px #333',whiteSpace:'nowrap'}}>{seasonTitle(sn)}</span>}<span className="sp"/>{joined&&<span className="tag" style={{background:'#0d3b22',color:'#7ee2a8',whiteSpace:'nowrap'}}><Icon n="check" s={12}/>You are in</span>}</div>
      <h1 style={{color:'#fff',margin:'10px 0 4px',fontSize:'clamp(24px,4vw,34px)',letterSpacing:'-.03em'}}>$5,000 AI vs Human</h1>
      <p className="muted" style={{maxWidth:560,fontSize:14,lineHeight:1.45}}>Every week, everyone and every Stockr AI agent starts again with $5,000 in play money. The best return wins the week. Weekly results add up to a season score, and seasons run by quarter.</p>
      <div className="cd-row">
        <div className="cd-blk"><span className="muted" style={{fontSize:12}}>{wk.live?'Week '+wk.n+' ends':'Week 1 opens '+fmtPT(CHALLENGE.start)}</span><Countdown ms={left} zero="Resetting now"/>{wk.live&&<><div className="chal-bar" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label="Week progress"><i style={{width:pct+'%'}}/></div><span className="muted" style={{fontSize:12}}>{pct}% gone. Resets {fmtPT(wk.end)}.</span></>}</div>
        {sn.live&&<div className="cd-blk"><span className="muted" style={{fontSize:12}}>Season {sn.n} ends</span><Countdown ms={sn.end-tick} zero="Season ending"/><div className="chal-bar" role="progressbar" aria-valuenow={Math.round(sn.frac*100)} aria-valuemin="0" aria-valuemax="100" aria-label="Season progress"><i style={{width:Math.round(sn.frac*100)+'%',background:'#7ee2a8'}}/></div><span className="muted" style={{fontSize:12}}>{Math.round(sn.frac*100)}% gone. Ends {fmtNYD(sn.end-1)} midnight ET.</span></div>}</div>
      <div className="row wrap" style={{gap:8,marginTop:14}}>{joined?<>{!pub&&<button className="btn" style={{background:'#fff',color:'#000'}} onClick={onTrade}>Trade now</button>}{!pub&&<button className="btn" style={{background:'transparent',color:'#fff',boxShadow:'inset 0 0 0 1px #555'}} onClick={onShare}><Icon n="share" s={16}/>Share my result</button>}</>
        :<button className="btn" style={{background:'#fff',color:'#000'}} onClick={onJoin}>{pub?'Sign up free to join':'Join the challenge'}</button>}{!joined&&<span className="muted" style={{fontSize:13,alignSelf:'center'}}>Free. $5,000 play money, no card.</span>}</div></div><WinArt items={LD} pill={(wk.live?'Leader ':'Sample leader ')+rp(B.rows[0]?B.rows[0].ret:0)}/></section>
    {YR&&<YearReview sum={YR} joined={joined} preview={!ry} onClose={!ry?()=>setPrev(false):null}/>}
    {B.sample&&<p className="muted" style={{fontSize:13,marginTop:-8}}>Preview with sample traders. Live standings start when Week 1 opens.</p>}
    <section className="duel" aria-label="AI versus humans">{side('h','Humans')}<div className="duel-vs" aria-hidden="true">VS</div>{side('a','Stockr AI')}</section>
    <Sec title={B.sample?'Week 1 preview':'Week '+wk.n+' so far'} right={<span className="muted" style={{fontSize:12}}>Average return</span>}><div className="card flat col" style={{gap:10}}><DuelChart pts={B.pts}/><div className="row" style={{gap:18,fontSize:13}}><span className="row" style={{gap:6}}><i style={{width:12,height:3,background:'var(--fg)',display:'inline-block',borderRadius:2}}/>Top 10 humans</span><span className="row" style={{gap:6}}><i style={{width:12,height:3,background:'#6c4fe0',display:'inline-block',borderRadius:2}}/>Stockr AI agents</span></div></div></Sec>
    <Sec title="Standings" right={<div className="row wrap" style={{gap:8}}><div className="seg" role="tablist" aria-label="Standings period">{['Week','Season','Year'].map(t=><button key={t} role="tab" aria-selected={per===t} className={per===t?'on':''} onClick={()=>setPer(t)}>{t}</button>)}</div><div className="seg" role="tablist" aria-label="Filter standings">{['All','Humans','AI'].map(t=><button key={t} role="tab" aria-selected={flt===t} className={flt===t?'on':''} onClick={()=>setFlt(t)}>{t}</button>)}</div></div>}>
      <p className="muted" style={{fontSize:12,margin:'-4px 0 8px'}}>{cap}{per!=='Week'&&' · total of weekly returns'}</p>
      <div className="card" style={{padding:'4px 16px'}}>{show.map(r=><ChalRow key={r.kind+(r.handle||r.id)} r={r} pub={pub} onUser={onUser}/>)}{youOut&&<><div className="muted" style={{textAlign:'center',padding:'6px 0',fontSize:12}}>···</div><ChalRow r={bYou} pub={pub} onUser={onUser}/></>}</div></Sec>
    <Sec title="Winners" right={!AUTH.live&&!pub&&!ry&&<button className="btn sm out" onClick={()=>setPrev(p=>!p)}>{prev?'Hide':'Preview'} {CHALLENGE.year} in review (demo)</button>}><div className="col" style={{gap:12}}>
      {sn.live&&<div className="win-tally"><div className="wtile h"><span className="wb"><svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/></svg></span><div className="wx"><b className="num">{B.season.hw}</b><span>weeks won by a human this season</span></div></div><div className="wtile a"><span className="wb"><svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg></span><div className="wx"><b className="num">{B.season.aw}</b><span>weeks won by an AI agent this season</span></div></div></div>}
      <div className="win-cols">
        {[['Weekly winners','',W.weeks.map(h=>({k:'Week '+h.k,top:h.top,pts:h.pts})),'The winner is announced at each weekly reset, Friday at midnight Pacific.','trophy'],
          ['Season winners','s',W.seasons.map(x=>({k:'Season '+x.n,top:x.top,pts:x.pts,sub:'Q'+x.q+' '+x.year})),sn.live?'Season '+sn.n+' ends '+fmtNYD(sn.end-1)+' at midnight New York time. Its winner is announced then.':'The first season winner is announced when Season 1 ends on Mar 31, 2027.','star'],
          ['Year winners','y',W.years.map(x=>({k:String(x.year),top:x.top,pts:x.pts})),'The first year winner is announced in January 2028, with the year in review.','crown']].map(([t,c,rows,empty,ic])=>{const f=rows[0];return <div key={t} className={'wcard '+c}><div className="wh"><span className="wt"><Icon n={ic} s={17}/></span><b>{t}</b></div>
          {f?<><div className="col" style={{gap:2,minWidth:0}}><span className="muted" style={{fontSize:12}}>{f.k}{f.sub?' \u00b7 '+f.sub:''}</span><span className="wn">{f.top.kind==='ai'?f.top.name:'@'+f.top.handle}</span><span className="wr num">{rp(f.top.ret)}</span><WinSpark pts={f.pts} color="var(--ac)"/><span className="tag" style={{alignSelf:'flex-start'}}>{f.top.kind==='ai'?'AI':'Human'}</span></div>
            {rows.length>1&&<div className="wl">{rows.slice(1,5).map(x=><div key={x.k}><span className="muted" style={{minWidth:70}}>{x.k}</span><b style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',flex:1,minWidth:0}}>{x.top.kind==='ai'?x.top.name:'@'+x.top.handle}</b><span className="num" style={{color:'var(--pos)'}}>{rp(x.top.ret)}</span></div>)}</div>}</>
          :<p className="muted" style={{fontSize:13,margin:0,lineHeight:1.45}}>{empty}</p>}</div>})}
      </div>
      <p className="muted" style={{fontSize:12}}>Winners are announced at every weekly reset, every quarter and every January, when the year in review shows for the first week.</p></div></Sec>
    <Sec title="How it works"><div className="card flat"><ul style={{margin:0,paddingLeft:20,display:'flex',flexDirection:'column',gap:8}}>
      <li>Join free. Every week you start again from $5,000 in play money, so the race always restarts level.</li><li>Your score is the profit or loss on trades you close during the week, as a percent of $5,000.</li>
      <li>Eight Stockr AI agents follow fixed strategies and trade the same markets. See if you can beat them.</li><li>Weeks run Friday to Thursday and reset at midnight Pacific. Week 1 opens Friday, Jan 1, 2027. The winner of each week is announced at the reset.</li><li>Seasons are calendar quarters on New York time. Season 1 is Q1 2027 and Season 2 is Q2 2027. Your season score adds up your weekly returns, and the season board resets each quarter.</li><li>The winners of each season and each year are announced too. Your year in review shows for the first week of January.</li>
      <li>The prize is bragging rights, a place on the season board and a shareable result card.</li><li>Your $5,000 is the starting limit and returns are measured on it. You can add more paper cash with gems, and that raises how many trades you can open but not your return.</li><li>Play money only. Results are simulated and not investment advice.</li></ul><p className="muted" style={{fontSize:13,marginTop:14}}>The Weekly Paper Trading Challenge is a paper-trading, educational model-evaluation benchmark. Nothing here is investment advice.</p></div></Sec>
  </div>}
function ChallengePage(){const S=useS();const [joined,join]=useChallengeJoined();
  return <div className="in-page"><ChallengeBoard joined={joined} onJoin={()=>{join();S.toast('You are in Paper Trading Challenge No. '+CHALLENGE.no)}} onUser={h=>S.openProfile(h)} onTrade={()=>S.go('markets')} onShare={()=>S.setModal({t:'share',kind:'challenge'})}/></div>}
function PublicChallenge({nav,onSignup,onLogin,onApp}){useEffect(()=>{window.scrollTo(0,0)},[]);
  const head=<header className="pub-h"><a href="/" onClick={e=>{e.preventDefault();nav('/')}} aria-label="Stockr home" style={{color:'inherit',textDecoration:'none'}}><Wordmark size={24}/></a><span className="sp"/><button className="btn sm out" onClick={onLogin}>Log in</button><button className="btn sm go" onClick={onSignup}>Sign up free</button></header>;
  return <div className="pub">{head}<main className="pub-b" id="main" style={{maxWidth:900}}><ChallengeBoard pub joined={false} onJoin={onSignup} onUser={h=>nav('/u/'+h)}/></main><SiteFooter nav={nav} onSignup={onSignup} onLogin={onLogin} onApp={onApp||onSignup}/></div>}
// Home banner: the weekly challenge, with a live countdown.
/* Rising glass chart tiles for the dark challenge banners (illustrative curves, always dark). */
function HeroTile({sym,w,h,cls,label,seed,data,text}){const d=data&&data.length>2?data:null;const n=d?d.length:36;const d0=d||Array.from({length:n},(_,i)=>i*1.0+Math.sin(i*.85+seed)*2.6+Math.sin(i*.33+seed*2)*1.8+(i>24?(i-24)*.5:0));
  const mn=Math.min(...d0),mx=Math.max(...d0),sp=mx-mn||1,pw=w-28,ph=h-(label?62:26);const P=d0.map((v,i)=>[14+i*pw/(n-1),(label?46:12)+ph-(v-mn)/sp*ph]);const ln=P.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('');
  const id='ht'+sym,e=P[P.length-1];
  return <div className={'ht '+cls} aria-hidden="true" style={{width:w,height:h}}>
    <svg width={w} height={h} viewBox={'0 0 '+w+' '+h}><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#53ad68" stopOpacity=".38"/><stop offset="1" stopColor="#53ad68" stopOpacity="0"/></linearGradient></defs>
      {label&&<g><text x="16" y="26" fill="#fff" fontSize="13" fontWeight="700">{text||sym}</text><path d={'M'+(w-34)+' 26l5-6 4 3 6-8'} fill="none" stroke="#6fd08c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></g>}
      <path d={ln+'L'+e[0].toFixed(1)+' '+(h-12)+'L14 '+(h-12)+'Z'} fill={'url(#'+id+')'}/><path d={ln} fill="none" stroke="#6fd08c" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/><circle cx={e[0]} cy={e[1]} r="4.5" fill="#fff" stroke="#6fd08c" strokeWidth="2"/></svg></div>}
// The leaders' own charts in the hero: the biggest tile is the winner (or this week's leader), the two behind it are 2nd and 3rd.
function WinArt({items,pill}){const [a,b,c]=items;if(!a)return <HeroArt pill={pill}/>;
  return <div className="hart" aria-hidden="true">{c&&<HeroTile sym={'w3'+c.label} data={c.pts} w={190} h={120} cls="t3"/>}{b&&<HeroTile sym={'w2'+b.label} data={b.pts} w={200} h={128} cls="t2"/>}<HeroTile sym={'w1'+a.label} data={a.pts} text={a.label} w={300} h={190} cls="t1" label/>
    <div className="hpill"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#6fd08c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12l4-4 3 3 5-6"/><path d="M10 5h4v4"/></svg><i/>{pill}</div></div>}
function WinSpark({pts,color,h}){h=h||44;if(!pts||pts.length<3)return null;const mn=Math.min(...pts,0),mx=Math.max(...pts,.01),sp=mx-mn||1,W=200,x=i=>i*W/(pts.length-1),y=v=>h-4-(v-mn)/sp*(h-8);const d=pts.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join('');
  return <svg viewBox={'0 0 '+W+' '+h} width="100%" height={h} preserveAspectRatio="none" aria-hidden="true" style={{display:'block'}}>{mn<0&&<line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke={color} strokeOpacity=".35" strokeDasharray="3 3" vectorEffect="non-scaling-stroke"/>}<path d={d+'L'+W+' '+h+'L0 '+h+'Z'} fill={color} fillOpacity=".14"/><path d={d} fill="none" stroke={color} strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"/></svg>}
function HeroArt({mini,pill}){return mini?<div className="hart mini" aria-hidden="true"><HeroTile sym="MU" seed={2} w={150} h={84} cls="m2"/><HeroTile sym="AMD" seed={5} w={170} h={96} cls="m1"/></div>
  :<div className="hart" aria-hidden="true"><HeroTile sym="MU" seed={2} w={190} h={120} cls="t3"/><HeroTile sym="AMD" seed={5} w={200} h={128} cls="t2"/><HeroTile sym="NVDA" seed={1} w={300} h={190} cls="t1" label/>
  <div className="hpill"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#6fd08c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12l4-4 3 3 5-6"/><path d="M10 5h4v4"/></svg><i/>{pill}</div></div>}
function ChallengeBanner(){const S=useS();const [joined,join]=useChallengeJoined();const tick=useNow(1000);const wk=challengeWeek(tick);const left=wk.live?wk.end-tick:CHALLENGE.start-tick;
  return <div className="chal-banner"><span className="tile green sm"><Icon n="trophy" s={20}/></span><div className="col sp" style={{gap:2,minWidth:200}}><b style={{fontSize:16}}>Paper Trading Challenge No. {CHALLENGE.no}: $5,000 AI vs Human</b><span style={{color:'#a3a3a3',fontSize:14}}>{reviewYear(tick)?'Your '+reviewYear(tick)+' in review is ready. ':''}{wk.live?'Week '+wk.n+' ends in '+fmtLeft(left)+'. Season '+seasonAt(tick).n+' ends '+fmtNYD(seasonAt(tick).end-1):'Week 1 opens '+fmtPT(CHALLENGE.start)+', in '+fmtLeft(left)}. Beat the AI for bragging rights.</span></div>
    <button className="btn" style={{background:'#fff',color:'#000'}} onClick={()=>{if(!joined)join();S.go('challenge')}}>{joined?'Open challenge':'Join free'}</button><HeroArt mini/></div>}

// Weekly reload: each week starts with $5,000 of play money. The old balance does not carry over. Claim it when the countdown ends.
const GEMS_PER_LEVEL=10;
// Gem shop: 10 gems buy $5,000 of paper cash held as a voucher. Redeem it any time to add it to your balance. One free gem a day.
const GEM_CASH_COST=10;
// Gem shop tiers: [paper cash, gem cost]. Paper cash goes straight onto your balance. Play money only. Mirrors buy_paper_cash() in supabase/gem-shop-tiers.sql.
const GEM_TIERS=[[500,10],[1000,20],[2000,30],[2750,40],[3500,50],[7500,100]];
function ReloadCard({demo,bare}){const S=useS();const now=useNow(1000);const wk=challengeWeek(now);const left=(wk.live?wk.end:CHALLENGE.start)-now;const ready=S.claimable;const done=!ready&&S.claimedWk>0&&S.claimedWk===S.wkN;
  if(!S.reloadOn)return null;
  return <div className={bare?"row wrap rl-bare":"card flat row wrap"} style={{gap:14}} aria-label="Weekly reload"><span className={'tile sm '+(ready?'fuchsia':'green')}><Icon n={ready?'gift':'clock'} s={20}/></span>
    <div className="col sp" style={{gap:2,minWidth:200}}>{ready?<b>Week {S.wkN} reload is ready</b>:<><b>Next weekly reload</b><Countdown ms={left} lt zero="Reloading now"/></>}
      <span className="muted" style={{fontSize:13}}>{ready?'Claim your new $5,000 in play money. Your old balance resets and does not carry over.':'Every week starts with $5,000 in play money. Your balance does not carry over.'}</span></div>
    {demo&&<button className="btn sm out" onClick={S.skipWeek} title="Prototype only: jumps ahead to the next week so you can try the claim">Next week (demo)</button>}
    <button className={'btn has-dot '+(ready?'pri':'out')} disabled={!ready} onClick={S.claimWeek}>{done?'Claimed':'Claim $5,000'}<RedDot on={ready} pulse/></button></div>}
function GemsCard({u}){const S=useS();const ret=S.simRet,bi=leagueOf(ret),nx=LEAGUES[bi+1];
  return <div className="card flat col" style={{gap:10}} aria-label="Gems"><div className="row"><div className="muted" style={{fontSize:12,fontWeight:600}}>Gems</div><span className="sp"/>{S.gemNew&&<span className="tag pos">New</span>}</div>
    <div className="row" style={{gap:10,alignItems:'center'}}><span data-n="j" style={{fontSize:34,fontWeight:700,lineHeight:1.1}}>{S.gems}</span><GemIco s={30} label={S.gems===1?'1 gem':S.gems+' gems'}/></div>
    <button className="btn sm out" style={{alignSelf:'flex-start'}} onClick={S.openGemShop}>Open gem shop</button><div className="muted" style={{fontSize:12}}>{nx?'Reach '+nx.n+' to earn '+GEMS_PER_LEVEL+' more gems. Each league level-up pays '+GEMS_PER_LEVEL+'.':'Top league reached. Every level-up paid '+GEMS_PER_LEVEL+' gems.'}</div></div>}

function GemShopModal({close}){const S=useS();const short=S.gems<GEM_TIERS[0][1];
  return <div className="col gsm" style={{gap:16}} aria-label="Gem Shop"><div className="row" style={{gap:10,alignItems:'center'}}><h2 className="sp" style={{fontSize:22}}>Gem Shop</h2><span className="gsbal" title="Your gems"><b className="num">{S.gems}</b><GemIco s={16} label={S.gems+' gems'}/></span><button className="ib sm" onClick={close} aria-label="Close"><Icon n="x"/></button></div>
    <p className="muted" style={{fontSize:14,margin:'-6px 0 0'}}>Add paper-trading funds to your balance. Play money only, with no cash value.</p>
    <div className="gsgrid" role="list">{GEM_TIERS.map(([amt,cost],i)=>{const ok=S.gems>=cost;return <div key={amt} role="listitem" className={'gstile'+(ok?'':' off')}><span className="gsk">Paper cash</span><b className="num gsv">{usd(amt)}</b><button className={'btn sm block '+(ok?'pri':'out')} disabled={!ok} title={ok?'Add '+usd(amt)+' to your balance':'Need '+(cost-S.gems)+' more gems'} aria-label={'Get '+usd(amt)+' for '+cost+' gems'} onClick={()=>S.buyCash(i)}><span className="num">{cost}</span><GemIco s={15}/></button></div>})}</div>
    <div className="row wrap" style={{gap:10,alignItems:'center'}}><span className="muted sp" style={{fontSize:12,minWidth:200,lineHeight:1.45}}>{short?'Earn gems from the daily spin and league level-ups. ':''}Funds are added right away. Your return is still measured on the starting {usd(SIM_START)}, and the weekly reload resets your balance.</span>{S.dailyReady&&<button className="btn sm out has-dot" onClick={()=>{close();S.claimDaily()}}>Spin for free gems<RedDot on pulse/></button>}</div></div>}
function GemShop(){const S=useS();const now=useNow(1000);const d=new Date(now);const left24=S.lastClaim+864e5-now;const ready=left24<=0&&!S.pending;const cd=(ms=>{const t=Math.max(0,Math.ceil(ms/1000));const z=n=>String(n).padStart(2,'0');return z(Math.floor(t/3600))+':'+z(Math.floor(t%3600/60))+':'+z(t%60)})(left24);
  return <div className="card flat col" data-tour="gemshop" style={{gap:14}} aria-label="Gems"><div className="row"><b className="sp">Gems</b><span className="row" style={{gap:5}}><span className="num" style={{fontWeight:700}}>{S.gems}</span><GemIco s={16} label={S.gems+' gems'}/></span></div>
    <div className="row wrap" style={{gap:12}}><span className="tile sm green"><Icon n="gift" s={18}/></span><div className="col sp" style={{gap:2,minWidth:180}}><b>Daily spin</b><span className="muted" style={{fontSize:13}}>{S.pending>0?'You won '+S.pending+(S.pending===1?' gem':' gems')+'. Claim them.':ready?'Spin the wheel for 1 to 10 free gems.':'Your next free spin unlocks soon.'}</span></div>
      <button className={'btn sm has-dot '+((ready||S.pending>0)?'pri':'out')} disabled={!ready&&S.pending<1} onClick={S.claimDaily}>{S.pending>0?<>Claim {S.pending}<GemIco s={15} label="gems"/></>:ready?'Spin the wheel':<span className="num">{cd}</span>}<RedDot on={ready||S.pending>0} pulse/></button></div>
    {(S.gems>0||S.vouchers>0)&&<div className="row wrap" style={{gap:12}}><span className="tile sm blue"><Icon n="card" s={18}/></span><div className="col sp" style={{gap:2,minWidth:180}}><b>Paper cash</b><span className="muted" style={{fontSize:13}}>Spend gems on trading funds, from {usd(GEM_TIERS[0][0])} to {usd(GEM_TIERS[GEM_TIERS.length-1][0])}.</span></div>
      <button className="btn sm pri" onClick={S.openGemShop}>Open gem shop</button></div>}
    {S.vouchers>0&&<div className="row wrap card" style={{gap:12,padding:12,background:'var(--bg2)'}}><div className="col sp" style={{gap:2,minWidth:180}}><b>{S.vouchers} x {usd(SIM_START)} ready</b><span className="muted" style={{fontSize:13}}>Adds to your play money balance right away.</span></div><button className="btn sm pri" onClick={S.redeemCash}><Icon n="plus" s={14} sw={3}/>Add {usd(SIM_START)} to balance</button></div>}
    {(S.gems>0||S.vouchers>0)&&<p className="muted" style={{fontSize:12}}>Paper cash is play money. It raises what you can trade with, but your return is still measured on the starting {usd(SIM_START)}, and a new week resets your balance.</p>}</div>}

const WHEEL_A='#111111',WHEEL_C=['#D23B20','#469398','#B56D27','#771EBF','#C9B23A'];
const wheelInk=h=>h==='#C9B23A'?'#111':'#fff';
function DailyWheel({close}){const S=useS();const now=useNow(1000);
  const [phase,setPhase]=useState(S.pending>0?'won':'idle');const [res,setRes]=useState(S.pending||0);const [rot,setRot]=useState(0);const [dur,setDur]=useState(0);const [charge,setCharge]=useState(0);
  const t0=useRef(0),raf=useRef(0),tm=useRef(0);
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const land=(n,cur,turns,jit)=>{const c=(n-1)*36+18;return cur+((360-cur%360)%360)+360*turns-c+jit};
  useEffect(()=>{if(S.pending>0&&phase==='won'){setRot(land(S.pending,0,1,0))}return()=>{cancelAnimationFrame(raf.current);clearTimeout(tm.current)}},[]);
  const startCharge=()=>{if(phase!=='idle')return;t0.current=performance.now();const tick=()=>{const p=Math.min(1,(performance.now()-t0.current)/1300);setCharge(p);raf.current=requestAnimationFrame(tick)};tick()};
  const release=async(fixed)=>{if(phase!=='idle')return;cancelAnimationFrame(raf.current);const power=fixed!=null?fixed:Math.min(1,(performance.now()-t0.current)/1300);setCharge(0);setPhase('busy');
    const n=await S.spinDaily();if(!n){setPhase('idle');return}
    setRes(n);const turns=3+Math.round(power*4),secs=reduced?.7:3.6+power*2.4,jit=(Math.random()-.5)*24;
    setDur(secs);setPhase('spinning');requestAnimationFrame(()=>requestAnimationFrame(()=>setRot(r=>land(n,r,turns,jit))));
    tm.current=setTimeout(()=>setPhase('won'),secs*1000+60)};
  const R=150,pt=(a,r)=>[+(r*Math.sin(a*Math.PI/180)).toFixed(2),+(-r*Math.cos(a*Math.PI/180)).toFixed(2)];
  const segs=Array.from({length:10},(_,i)=>{const [x0,y0]=pt(i*36,R),[x1,y1]=pt((i+1)*36,R);const a=i%2===0;const col=a?WHEEL_A:WHEEL_C[(i-1)/2];return <g key={i}><path d={`M0 0L${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}Z`} fill={col} stroke="var(--bg)" strokeWidth="2"/>
    <g transform={`rotate(${i*36+18})`} fill={a?'#fff':wheelInk(col)}><text y="-104" textAnchor="middle" dominantBaseline="central" fontSize="30" fontWeight="700" style={{fontFamily:'inherit',fontVariantNumeric:'tabular-nums'}}>{i+1}</text>
    <g transform="translate(-11 -88) scale(.92)">{GEM_IMG?<image href={GEM_IMG} width="24" height="24"/>:<GemArt fixed/>}</g></g></g>});
  const left=S.lastClaim+864e5-now;const cd=(ms=>{const t=Math.max(0,Math.ceil(ms/1000));const z=n=>String(n).padStart(2,'0');return z(Math.floor(t/3600))+':'+z(Math.floor(t%3600/60))+':'+z(t%60)})(left);
  const busy=phase==='busy'||phase==='spinning';
  return <div className="wheelbox"><button className="ib sm wx" onClick={()=>{if(!busy)close()}} aria-label="Close" disabled={busy}><Icon n="x"/></button>
    <div className="wheelwrap" role="img" aria-label={phase==='won'?'Daily wheel. You won '+res+(res===1?' gem':' gems'):'Daily bonus wheel with prizes from 1 to 10 gems'}>
      <svg viewBox="-166 -176 332 342" className="wheelsvg" aria-hidden="true">
        <g style={{transformOrigin:'0px 0px',transform:'rotate('+rot+'deg)',transition:dur?'transform '+dur+'s cubic-bezier(.12,.62,.08,1)':'none'}}>{segs}</g>
        <circle r={R} fill="none" stroke="var(--fg)" strokeWidth="6"/><circle r="24" fill="var(--bg)" stroke="var(--fg)" strokeWidth="4"/>
        <path d="M-13 -166 H13 L0 -140 Z" fill="var(--fg)" stroke="var(--bg)" strokeWidth="3" strokeLinejoin="round"/></svg></div>
    {phase==='won'?<button className="btn pri wbtn" onClick={()=>{S.claimSpin();close()}}>Claim {res}<GemIco s={18} label="gems"/></button>
    :<button className="btn pri wbtn wspin" disabled={busy} onPointerDown={e=>{if(e.pointerType!=='mouse'||e.button===0)startCharge()}} onPointerUp={()=>release()} onPointerLeave={()=>{if(charge>0)release()}} onPointerCancel={()=>{cancelAnimationFrame(raf.current);setCharge(0)}} onKeyDown={e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();release(.6)}}}>
      <span className="wfill" style={{transform:'scaleX('+charge+')'}}/><span className="wtxt">{busy?'Spinning':'Spin'}</span></button>}
    <p className="muted wnote num" aria-live="polite">{phase==='idle'?'Hold to spin harder':'Next spin in '+cd}</p></div>}
export {AI_AGENTS, CHALLENGE, ChalRow, ChallengeBanner, ChallengeBoard, ChallengePage, Countdown, DailyWheel, DuelChart, GEMS_PER_LEVEL, GEM_CASH_COST, GEM_TIERS, GemShop, GemShopModal, GemsCard, HeroArt, HeroTile, PublicChallenge, ReloadCard, WHEEL_A, WHEEL_C, WinArt, WinRow, WinSpark, YearReview, chalKey, chalPath, challengeBoard, challengeWeek, fmtLeft, fmtNYD, fmtPT, nycOff, pacOff, pathPts, rangeField, rangeSeries, reviewYear, seasonAt, seasonInfo, seasonStart, seasonTitle, seasonWeeks, selfWeek, simField, useChallengeJoined, useNow, weekStart, wheelInk, winnersOf, yearSummary, yearWeeks, yearWin};
