import React,{useState,useEffect,useRef,useMemo} from 'react';
import {CCY_LIST, CCY_NAME, FX, SYM, UMAP} from '../data/data';
import {LEAGUES, SIM_START, cap, fmt, leagueOf, pct, rp, usd} from '../lib/helpers';
import {Avatar, Icon, P, Wordmark} from './icons';
import {useS} from '../lib/context';
import {SiteFooter} from '../lib/lazy';
import {GEM_IMG, GemArt, GemIco, RedDot, Sec} from './ui';
import {CHALLENGE, Countdown, GEMS_PER_LEVEL, GEM_TIERS, challengeBoard, challengeWeek, fmtLeft, fmtLocal, fmtNYD, pathPts, rangeField, reviewYear, seasonAt, seasonStart, seasonTitle, useChallengeJoined, useNow, winnersOf, yearSummary, yearWin} from './challengecore';
import {LeagueBadge, leagueFor} from './league';
import {AUTH} from '../lib/auth';
function WinRow({label,top,sub}){return <div className="row" style={{gap:10,padding:'8px 0',borderTop:'1px solid var(--line)'}}><span className="muted" style={{minWidth:84}}>{label}</span><b>{top.kind==='ai'?top.name:'@'+top.handle}</b><span className="tag">{top.kind==='ai'?'AI':'Human'}</span><span className="sp"/>{sub&&<span className="muted hide-sm" style={{fontSize:12}}>{sub}</span>}<b className="num" style={{color:top.ret>=0?'var(--pos)':'var(--neg)'}}>{rp(top.ret)}</b></div>}
// Year in review: shown in the first week of January. Sample standings for the field, your own numbers from your closed trades.
function YearReview({sum,joined,preview,onClose}){const y=sum.year,you=sum.you;const st=(v,l)=><div className="col" style={{gap:0,minWidth:120}}><b className="num" style={{fontSize:26,color:'#fff'}}>{v}</b><span style={{fontSize:12,color:'#a3a3a3'}}>{l}</span></div>;
  return <section className="chal-hero" aria-label={y+' in review'}><div className="cx"><div className="row" style={{gap:10,alignItems:'center'}}><span className="tag" style={{background:'#1c1c1c',color:'#fff',boxShadow:'inset 0 0 0 1px #333'}}><Icon n="trophy" s={12}/>{y} in review</span><span className="sp"/>{preview&&<span className="tag">Demo preview</span>}{onClose&&<button className="ib sm" onClick={onClose} aria-label="Close the preview" style={{color:'#fff'}}><Icon n="x" s={16}/></button>}</div>
    <h1 style={{color:'#fff',margin:'10px 0 4px',fontSize:'clamp(24px,4vw,34px)',letterSpacing:'-.03em'}}>{sum.top?(sum.top.kind==='ai'?sum.top.name:'@'+sum.top.handle)+' won '+y:y+' in review'}</h1>
    <p className="muted" style={{maxWidth:560,fontSize:14,lineHeight:1.45}}>{sum.top?'Best total return of the year: '+rp(sum.top.ret)+' across 4 seasons. Humans won '+sum.hw+' weeks and Stocker AI agents won '+sum.aw+'.':'No completed weeks yet.'}</p>
    <div className="row wrap" style={{gap:22,marginTop:14}}>{joined&&you?<>{st(rp(you.ret),'Your year')}{st('#'+you.rank+' of '+sum.n,'Your finish')}{st(you.trades,'Trades closed')}{sum.best&&st('Week '+sum.best.k,'Best week '+rp(sum.best.ret))}</>:<span className="muted" style={{fontSize:14}}>Join the challenge to get your own year in review next January.</span>}</div>
    <div className="col" style={{marginTop:16,gap:0}}>{sum.seasons.map(x=>x.top&&<div key={x.n} className="row" style={{gap:10,padding:'8px 0',borderTop:'1px solid #2a2a2a',color:'#fff'}}><span style={{minWidth:96,color:'#a3a3a3'}}>Season {x.n} · Q{x.q}</span><b>{x.top.kind==='ai'?x.top.name:'@'+x.top.handle}</b><span className="sp"/>{joined&&x.you&&x.you.trades>0&&<span className="hide-sm" style={{fontSize:12,color:'#a3a3a3'}}>You {rp(x.you.ret)}</span>}<b className="num" style={{color:'#7ee2a8'}}>{rp(x.top.ret)}</b></div>)}</div></div><WinArt items={(sum.top3||[]).map(x=>({label:x.label,pts:x.pts}))} pill={sum.top?rp(sum.top.ret)+' in '+y:'Year in review'}/></section>}
function DuelChart({pts}){const W=680,Hh=210,px=44,py=18,pb=28;const all=pts.flatMap(p=>[p.h,p.a,0]);const mn=Math.min(...all),mx=Math.max(...all),sp=(mx-mn)||1;
  const x=f=>px+f*(W-px-14),y=v=>py+(1-(v-mn)/sp)*(Hh-py-pb);const line=k=>pts.map((p,i)=>(i?'L':'M')+x(p.f).toFixed(1)+' '+y(p[k]).toFixed(1)).join(' ');
  const ticks=[mn,(mn+mx)/2,mx];const last=pts[pts.length-1];
  return <svg viewBox={'0 0 '+W+' '+Hh} width="100%" role="img" aria-label={'Average return this week. Top 10 humans '+rp(last.h)+', Stocker AI agents '+rp(last.a)}>
    {ticks.map((t,i)=><g key={i}><line x1={px} x2={W-14} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth=".6"/><text x={px-8} y={y(t)+4} textAnchor="end" fontSize="11" fill="var(--fg3)">{t.toFixed(1)}%</text></g>)}
    {mn<0&&mx>0&&<line x1={px} x2={W-14} y1={y(0)} y2={y(0)} stroke="var(--fg3)" strokeWidth=".8" strokeDasharray="3 3"/>}
    <path d={line('a')} fill="none" stroke="#6c4fe0" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/><path d={line('h')} fill="none" stroke="var(--fg)" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/>
    <circle cx={x(last.f)} cy={y(last.a)} r="4" fill="#6c4fe0"/><circle cx={x(last.f)} cy={y(last.h)} r="4" fill="var(--fg)"/>
    {['Fri','Sat','Sun','Mon','Tue','Wed','Thu'].map((d,i)=><text key={d} x={x(i/7+1/14)} y={Hh-8} textAnchor="middle" fontSize="11" fill="var(--fg3)">{d}</text>)}</svg>}
function ChalRow({r,pub,onUser}){const lg=r.kind==='human'&&!r.self?LEAGUES[leagueFor(UMAP[r.handle]||{ret:0,rank:99},false)]:null;
  return <div className={'chal-row'+(r.self?' me':'')}><span className="muted mono" style={{width:28}}>{r.rank}</span>
    {r.kind==='ai'?<span className="av" style={{width:32,height:32,fontSize:12,background:'#6c4fe0'}} aria-hidden="true"><Icon n="bolt" s={16}/></span>:<Avatar u={r} s={32}/>}
    <div className="col sp" style={{gap:0,minWidth:0}}>{r.kind==='ai'?<b>{r.name}</b>:<button type="button" className="ulink" onClick={()=>onUser&&onUser(r.handle)}>@{r.handle}{r.self&&<span className="tag" style={{marginLeft:8}}>You</span>}</button>}
      <span className="muted" style={{fontSize:12,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{r.kind==='ai'?'Stocker AI · '+r.style:r.name}</span></div>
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
      <p className="muted" style={{maxWidth:560,fontSize:14,lineHeight:1.45}}>Every week, everyone and every Stocker AI agent starts again with $5,000 in play money. The best return wins the week. Weekly results add up to a season score, and seasons run by quarter.</p>
      <div className="cd-row">
        <div className="cd-blk"><span className="muted" style={{fontSize:12}}>{wk.live?'Week '+wk.n+' ends':'Week 1 opens '+fmtLocal(CHALLENGE.start)}</span><Countdown ms={left} zero="Resetting now"/>{wk.live&&<><div className="chal-bar" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label="Week progress"><i style={{width:pct+'%'}}/></div><span className="muted" style={{fontSize:12}}>{pct}% gone. Resets {fmtLocal(wk.end)}.</span></>}</div>
        {sn.live&&<div className="cd-blk"><span className="muted" style={{fontSize:12}}>Season {sn.n} ends</span><Countdown ms={sn.end-tick} zero="Season ending"/><div className="chal-bar" role="progressbar" aria-valuenow={Math.round(sn.frac*100)} aria-valuemin="0" aria-valuemax="100" aria-label="Season progress"><i style={{width:Math.round(sn.frac*100)+'%',background:'#7ee2a8'}}/></div><span className="muted" style={{fontSize:12}}>{Math.round(sn.frac*100)}% gone. Ends {fmtNYD(sn.end-1)}, 23:59 UTC.</span></div>}</div>
      <div className="row wrap" style={{gap:8,marginTop:14}}>{joined?<>{!pub&&<button className="btn" style={{background:'#fff',color:'#000'}} onClick={onTrade}>Trade now</button>}{!pub&&<button className="btn" style={{background:'transparent',color:'#fff',boxShadow:'inset 0 0 0 1px #555'}} onClick={onShare}><Icon n="share" s={16}/>Share my result</button>}</>
        :<button className="btn" style={{background:'#fff',color:'#000'}} onClick={onJoin}>{pub?'Sign up free to join':'Join the challenge'}</button>}{!joined&&<span className="muted" style={{fontSize:13,alignSelf:'center'}}>Free. $5,000 play money, no card.</span>}</div></div><WinArt items={LD} pill={(wk.live?'Leader ':'Sample leader ')+rp(B.rows[0]?B.rows[0].ret:0)}/></section>
    {YR&&<YearReview sum={YR} joined={joined} preview={!ry} onClose={!ry?()=>setPrev(false):null}/>}
    {B.sample&&<p className="muted" style={{fontSize:13,marginTop:-8}}>Preview with sample traders. Live standings start when Week 1 opens.</p>}
    <section className="duel" aria-label="AI versus humans">{side('h','Humans')}<div className="duel-vs" aria-hidden="true">VS</div>{side('a','Stocker AI')}</section>
    <Sec title={B.sample?'Week 1 preview':'Week '+wk.n+' so far'} right={<span className="muted" style={{fontSize:12}}>Average return</span>}><div className="card flat col" style={{gap:10}}><DuelChart pts={B.pts}/><div className="row" style={{gap:18,fontSize:13}}><span className="row" style={{gap:6}}><i style={{width:12,height:3,background:'var(--fg)',display:'inline-block',borderRadius:2}}/>Top 10 humans</span><span className="row" style={{gap:6}}><i style={{width:12,height:3,background:'#6c4fe0',display:'inline-block',borderRadius:2}}/>Stocker AI agents</span></div></div></Sec>
    <Sec title="Standings" right={<div className="row wrap" style={{gap:8}}><div className="seg" role="tablist" aria-label="Standings period">{['Week','Season','Year'].map(t=><button key={t} role="tab" aria-selected={per===t} className={per===t?'on':''} onClick={()=>setPer(t)}>{t}</button>)}</div><div className="seg" role="tablist" aria-label="Filter standings">{['All','Humans','AI'].map(t=><button key={t} role="tab" aria-selected={flt===t} className={flt===t?'on':''} onClick={()=>setFlt(t)}>{t}</button>)}</div></div>}>
      <p className="muted" style={{fontSize:12,margin:'-4px 0 8px'}}>{cap}{per!=='Week'&&' · total of weekly returns'}</p>
      <div className="card" style={{padding:'4px 16px'}}>{show.map(r=><ChalRow key={r.kind+(r.handle||r.id)} r={r} pub={pub} onUser={onUser}/>)}{youOut&&<><div className="muted" style={{textAlign:'center',padding:'6px 0',fontSize:12}}>···</div><ChalRow r={bYou} pub={pub} onUser={onUser}/></>}</div></Sec>
    <Sec title="Winners" right={!AUTH.live&&!pub&&!ry&&<button className="btn sm out" onClick={()=>setPrev(p=>!p)}>{prev?'Hide':'Preview'} {CHALLENGE.year} in review (demo)</button>}><div className="col" style={{gap:12}}>
      {sn.live&&<div className="win-tally"><div className="wtile h"><span className="wb"><svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/></svg></span><div className="wx"><b className="num">{B.season.hw}</b><span>weeks won by a human this season</span></div></div><div className="wtile a"><span className="wb"><svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg></span><div className="wx"><b className="num">{B.season.aw}</b><span>weeks won by an AI agent this season</span></div></div></div>}
      <div className="win-cols">
        {[['Weekly winners','',W.weeks.map(h=>({k:'Week '+h.k,top:h.top,pts:h.pts})),'The winner is announced at each weekly reset, Friday at 00:00 UTC.','trophy'],
          ['Season winners','s',W.seasons.map(x=>({k:'Season '+x.n,top:x.top,pts:x.pts,sub:'Q'+x.q+' '+x.year})),sn.live?'Season '+sn.n+' ends '+fmtNYD(sn.end-1)+' at 23:59 UTC. Its winner is announced then.':'The first season winner is announced when Season 1 ends on Mar 31, 2027.','star'],
          ['Year winners','y',W.years.map(x=>({k:String(x.year),top:x.top,pts:x.pts})),'The first year winner is announced in January 2028, with the year in review.','crown']].map(([t,c,rows,empty,ic])=>{const f=rows[0];return <div key={t} className={'wcard '+c}><div className="wh"><span className="wt"><Icon n={ic} s={17}/></span><b>{t}</b></div>
          {f?<><div className="col" style={{gap:2,minWidth:0}}><span className="muted" style={{fontSize:12}}>{f.k}{f.sub?' \u00b7 '+f.sub:''}</span><span className="wn">{f.top.kind==='ai'?f.top.name:'@'+f.top.handle}</span><span className="wr num">{rp(f.top.ret)}</span><WinSpark pts={f.pts} color="var(--ac)"/><span className="tag" style={{alignSelf:'flex-start'}}>{f.top.kind==='ai'?'AI':'Human'}</span></div>
            {rows.length>1&&<div className="wl">{rows.slice(1,5).map(x=><div key={x.k}><span className="muted" style={{minWidth:70}}>{x.k}</span><b style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',flex:1,minWidth:0}}>{x.top.kind==='ai'?x.top.name:'@'+x.top.handle}</b><span className="num" style={{color:'var(--pos)'}}>{rp(x.top.ret)}</span></div>)}</div>}</>
          :<p className="muted" style={{fontSize:13,margin:0,lineHeight:1.45}}>{empty}</p>}</div>})}
      </div>
      <p className="muted" style={{fontSize:12}}>Winners are announced at every weekly reset, every quarter and every January, when the year in review shows for the first week.</p></div></Sec>
    <Sec title="How it works"><div className="card flat"><ul style={{margin:0,paddingLeft:20,display:'flex',flexDirection:'column',gap:8}}>
      <li>Join free. Every week you start again from $5,000 in play money, so the race always restarts level.</li><li>Your score is the profit or loss on trades you close during the week, as a percent of $5,000.</li>
      <li>Eight Stocker AI agents follow fixed strategies and trade the same markets. See if you can beat them.</li><li>Weeks run Friday to Thursday and reset Friday at 00:00 UTC. Week 1 opens Friday, Jan 1, 2027. The winner of each week is announced at the reset.</li><li>Seasons are calendar quarters on UTC dates. Season 1 is Q1 2027 and Season 2 is Q2 2027. Your season score adds up your weekly returns, and the season board resets each quarter.</li><li>The winners of each season and each year are announced too. Your year in review shows for the first week of January.</li>
      <li>The prize is bragging rights, a place on the season board and a shareable result card.</li><li>Your $5,000 is the starting limit and returns are measured on it. You can add more paper cash with gems, and that raises how many trades you can open but not your return.</li><li>Play money only. Play money only. Not investment advice.</li></ul><p className="muted" style={{fontSize:13,marginTop:14}}>The Weekly Paper Trading Challenge is a paper-trading, educational model-evaluation benchmark. Nothing here is investment advice.</p></div></Sec>
  </div>}
function ChallengePage(){const S=useS();const [joined,join]=useChallengeJoined();
  return <div className="in-page"><ChallengeBoard joined={joined} onJoin={()=>{join();S.toast('You are in Paper Trading Challenge No. '+CHALLENGE.no)}} onUser={h=>S.openProfile(h)} onTrade={()=>S.go('markets')} onShare={()=>S.setModal({t:'share',kind:'challenge'})}/></div>}
function PublicChallenge({nav,onSignup,onLogin,onApp}){useEffect(()=>{window.scrollTo(0,0)},[]);
  const head=<header className="pub-h"><a href="/" onClick={e=>{e.preventDefault();nav('/')}} aria-label="Stocker home" style={{color:'inherit',textDecoration:'none'}}><Wordmark size={24}/></a><span className="sp"/><button className="btn sm out" onClick={onLogin}>Log in</button><button className="btn sm go" onClick={onSignup}>Sign up free</button></header>;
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
  return <div className="chal-banner"><span className="tile green sm"><Icon n="trophy" s={20}/></span><div className="col sp" style={{gap:2,minWidth:200}}><b style={{fontSize:16}}>Paper Trading Challenge No. {CHALLENGE.no}: $5,000 AI vs Human</b><span style={{color:'#a3a3a3',fontSize:14}}>{reviewYear(tick)?'Your '+reviewYear(tick)+' in review is ready. ':''}{wk.live?'Week '+wk.n+' ends in '+fmtLeft(left)+'. Season '+seasonAt(tick).n+' ends '+fmtNYD(seasonAt(tick).end-1):'Week 1 opens '+fmtLocal(CHALLENGE.start)+', in '+fmtLeft(left)}. Beat the AI for bragging rights.</span></div>
    <button className="btn" style={{background:'#fff',color:'#000'}} onClick={()=>{if(!joined)join();S.go('challenge')}}>{joined?'Open challenge':'Join free'}</button><HeroArt mini/></div>}

function ReloadCard({demo,bare}){const S=useS();const now=useNow(1000);const wk=challengeWeek(now);const left=(wk.live?wk.end:CHALLENGE.start)-now;const ready=S.claimable;const done=!ready&&S.claimedWk>0&&S.claimedWk===S.wkN;
  if(!S.reloadOn)return null;
  return <div className={bare?"row wrap rl-bare":"card flat row wrap"} style={{gap:14}} aria-label="Weekly reload"><span className={'tile sm '+(ready?'gem':'green')}><Icon n={ready?'gift':'clock'} s={20}/></span>
    <div className="col sp" style={{gap:2,minWidth:200}}>{ready?<b>Week {S.wkN} reload is ready</b>:<><b>Next weekly reload</b><Countdown ms={left} lt zero="Reloading now"/></>}
      <span className="muted" style={{fontSize:13}}>{ready?'Claim your new $5,000 in play money. Your old balance resets and does not carry over.':'Every week starts with $5,000 in play money. Your balance does not carry over.'}</span></div>
    {demo&&<button className="btn sm out" onClick={S.skipWeek} title="Prototype only: jumps ahead to the next week so you can try the claim">Next week (demo)</button>}
    <button className={'btn has-dot '+(ready?'go':'out')} disabled={!ready} onClick={S.claimWeek}>{done?'Claimed':'Claim $5,000'}<RedDot on={ready} pulse/></button></div>}
function GemsCard({u}){const S=useS();const ret=S.simRet,bi=leagueOf(ret),nx=LEAGUES[bi+1];
  return <div className="card flat col" style={{gap:10}} aria-label="Gems"><div className="row"><div className="muted" style={{fontSize:12,fontWeight:600}}>Gems</div><span className="sp"/>{S.gemNew&&<span className="tag pos">New</span>}</div>
    <div className="row" style={{gap:10,alignItems:'center'}}><span data-n="j" style={{fontSize:34,fontWeight:700,lineHeight:1.1}}>{S.gems}</span><GemIco s={30} label={S.gems===1?'1 gem':S.gems+' gems'}/></div>
    <button className="btn sm out" style={{alignSelf:'flex-start'}} onClick={S.openGemShop}>Open Diamond Store</button><div className="muted" style={{fontSize:12}}>{nx?'Reach '+nx.n+' to earn '+GEMS_PER_LEVEL+' more gems. Each league level-up pays '+GEMS_PER_LEVEL+'.':'Top league reached. Every level-up paid '+GEMS_PER_LEVEL+' gems.'}</div></div>}

function GemShopModal({close}){const S=useS();const short=S.gems<GEM_TIERS[0][1];const now=useNow(1000);const leftMs=S.lastClaim+864e5-now;const cdTxt=(t=>{t=Math.max(0,Math.ceil(t/1000));const z=n=>String(n).padStart(2,'0');return z(Math.floor(t/3600))+':'+z(Math.floor(t%3600/60))+':'+z(t%60)})(leftMs);
  return <div className="col gsm" style={{gap:16}} aria-label="Store"><div className="row" style={{gap:10,alignItems:'center'}}><h2 className="sp" style={{fontSize:22}}>Store</h2><span className="gsbal" title="Your gems"><b className="num">{S.gems}</b><GemIco s={16} label={S.gems+' gems'}/></span><button className="ib sm" onClick={close} aria-label="Close"><Icon n="x"/></button></div>
    <p className="muted" style={{fontSize:14,margin:'-6px 0 0'}}>For paper-trading only, not real money.</p>
    <div className="gsgrid" role="list">{GEM_TIERS.map(([amt,cost],i)=>{const ok=S.gems>=cost;return <div key={amt} role="listitem" className="gstile"><b className="num gsv">{usd(amt)}</b><button className={'btn sm block '+(ok?'soft':'out')} disabled={!ok} title={ok?'Add '+usd(amt)+' to your balance':'Need '+(cost-S.gems)+' more gems'} aria-label={'Get '+usd(amt)+' for '+cost+' gems'} onClick={()=>S.buyCash(i)}><span className="num">{cost}</span><GemIco s={15}/></button></div>})}</div>
    {S.dailyReady?<div className="row"><button className="btn go block" onClick={()=>{close();S.claimDaily()}}>Daily claim</button></div>:<p className="muted num" style={{fontSize:13,textAlign:'center',margin:0}} aria-live="polite">Next daily spin in {cdTxt}</p>}</div>}
// Currency picker. "Follow the market" shows amounts in the currency of the market being viewed; a fixed currency stays put.
function CurrencyModal({close}){const S=useS();const auto=S.ccyMode==='auto';const pick=k=>{S.setCcyMode(k);close()};
  const r=1/FX[S.dispCcy];
  return <div className="col ccym" style={{gap:14}} aria-label="Currency"><div className="row" style={{gap:10,alignItems:'center'}}><h2 className="sp" style={{fontSize:22}}>Currency</h2><button className="ib sm" onClick={close} aria-label="Close"><Icon n="x"/></button></div>
    <p className="muted" style={{fontSize:14,margin:'-6px 0 0'}}>Choose how amounts are shown. Your practice account stays in US dollars.</p>
    <button className={'ccya'+(auto?' on':'')} aria-pressed={auto} onClick={()=>pick('auto')}><span className="ccyk"><Icon n="globe" s={18}/></span><span className="col sp" style={{gap:2,textAlign:'left'}}><b>Follow the market</b><span className="muted" style={{fontSize:12}}>Amounts switch to the currency of the market you are viewing. Now: {S.ccyCtx}.</span></span>{auto&&<Icon n="check" s={16}/>}</button>
    <div className="ccyg" role="list">{CCY_LIST.map(k=><button key={k} role="listitem" className={'ccyt'+(!auto&&S.ccyMode===k?' on':'')} aria-pressed={!auto&&S.ccyMode===k} onClick={()=>pick(k)}><b className="num ccys">{SYM[k].trim()}</b><span className="ccyc">{k}</span><span className="muted ccyn">{CCY_NAME[k]}</span></button>)}</div>
    <p className="muted" style={{fontSize:12,lineHeight:1.5}}>Sample rates, Dec 31, 2026. 1 USD = {fmt(r,r>=100?1:r>=10?2:3)} {S.dispCcy}. Live rates arrive with the price feed.</p></div>}
function CcyChip({cls}){const S=useS();const auto=S.ccyMode==='auto';return <button className={'btn sm out ccyb '+(cls||'')} onClick={()=>S.setModal({t:'currency'})} aria-label={'Currency: '+S.dispCcy+(auto?', following the market':'')+'. Change'} title={auto?'Currency follows the market. Tap to change.':'Currency. Tap to change.'}><span className="num">{S.dispCcy}</span>{auto&&<span className="ccyauto">auto</span>}</button>}
function GemShop(){const S=useS();const now=useNow(1000);const d=new Date(now);const left24=S.lastClaim+864e5-now;const ready=left24<=0&&!S.pending;const cd=(ms=>{const t=Math.max(0,Math.ceil(ms/1000));const z=n=>String(n).padStart(2,'0');return z(Math.floor(t/3600))+':'+z(Math.floor(t%3600/60))+':'+z(t%60)})(left24);
  return <div className="card flat col" data-tour="gemshop" style={{gap:14}} aria-label="Gems"><div className="row"><b className="sp">Gems</b><span className="row" style={{gap:5}}><span className="num" style={{fontWeight:700}}>{S.gems}</span><GemIco s={16} label={S.gems+' gems'}/></span></div>
    <div className="row wrap" style={{gap:12}}><span className="tile sm green"><Icon n="gift" s={18}/></span><div className="col sp" style={{gap:2,minWidth:180}}><b>Daily spin</b><span className="muted" style={{fontSize:13}}>{S.pending>0?'You won '+S.pending+(S.pending===1?' gem':' gems')+'. Claim them.':ready?'Spin the wheel for 1 to 10 free gems.':'Your next free spin unlocks soon.'}</span></div>
      <button className={'btn sm has-dot '+((ready||S.pending>0)?'go':'out')} disabled={!ready&&S.pending<1} onClick={S.claimDaily}>{S.pending>0?<>Claim {S.pending}<GemIco s={15} label="gems"/></>:ready?'Spin the wheel':<span className="num">{cd}</span>}<RedDot on={ready||S.pending>0} pulse/></button></div>
    {(S.gems>0||S.vouchers>0)&&<div className="row wrap" style={{gap:12}}><span className="tile sm blue"><Icon n="card" s={18}/></span><div className="col sp" style={{gap:2,minWidth:180}}><b>Paper cash</b><span className="muted" style={{fontSize:13}}>Spend gems on trading funds, from {usd(GEM_TIERS[0][0])} to {usd(GEM_TIERS[GEM_TIERS.length-1][0])}.</span></div>
      <button className="btn sm pri" onClick={S.openGemShop}>Open Diamond Store</button></div>}
    {S.vouchers>0&&<div className="row wrap card" style={{gap:12,padding:12,background:'var(--bg2)'}}><div className="col sp" style={{gap:2,minWidth:180}}><b>{S.vouchers} x {usd(SIM_START)} ready</b><span className="muted" style={{fontSize:13}}>Adds to your play money balance right away.</span></div><button className="btn sm pri" onClick={S.redeemCash}><Icon n="plus" s={14} sw={3}/>Add {usd(SIM_START)} to balance</button></div>}
    {(S.gems>0||S.vouchers>0)&&<p className="muted" style={{fontSize:12}}>Paper cash is play money. It raises what you can trade with, but your return is still measured on the starting {usd(SIM_START)}, and a new week resets your balance.</p>}</div>}

const WHEEL_A='#111111',WHEEL_C=['#D23B20','#469398','#B56D27','#771EBF','#C9B23A'];
const wheelInk=h=>h==='#C9B23A'?'#111':'#fff';
// Wheel physics: a run is simulated first (ease-in spin-up, friction, and a small energy loss every time a peg passes the flapper; a slow wheel
// can be stopped by a peg and rock back), then the path is stretched a few percent so it ends on the prize the server already chose.
function wheelSim(power,th0,targetAbs,quick){
  const dt=1/240,w0=quick?800:760+power*700,tr=quick?.22:.6,MU=.5,COUL=30,EP=5200;let t=0,th=0,w=0;const arr=[0];let ph=Math.floor(th0/36);
  while(t<14){t+=dt;
    if(t<tr){const u=t/tr;w=w0*u*u*(3-2*u)}else if(w>0){w-=(MU*w+COUL)*dt;if(w<0)w=0}else if(w<0){w+=(MU*-w+COUL)*dt;if(w>0)w=0}
    th+=w*dt;const a=th0+th,pn=Math.floor(a/36);
    if(pn>ph){const w2=w*w-EP;if(w2>0)w=Math.sqrt(w2);else{th=pn*36-1-th0;w=-Math.min(40,w*.3)}ph=Math.floor((th0+th)/36)}
    else if(pn<ph){th=ph*36+1-th0;w=Math.min(40,-w*.3);ph=Math.floor((th0+th)/36)}
    arr.push(th);if(t>tr+.2&&Math.abs(w)<1.2)break}
  const end=arr[arr.length-1];const k=Math.round((end-(((targetAbs-th0)%360)+360)%360)/360);const tt=(((targetAbs-th0)%360)+360)%360+360*k;const sc=end>1?tt/end:1;
  return {th:arr.map(v=>v*sc),dt,T:arr.length*dt}}
const WH_R=150;
function DailyWheel({close}){const S=useS();const now=useNow(1000);
  const [phase,setPhase]=useState(S.pending>0?'won':'idle');const [res,setRes]=useState(S.pending||0);const [charge,setCharge]=useState(0);
  const land=(n,jit)=>-((n-1)*36+18)+jit;   // rotation (degrees, clockwise positive) that puts prize n under the pointer
  const [rest,setRest]=useState(()=>S.pending>0?land(S.pending,0)-360:0);
  const gRef=useRef(null),fRef=useRef(null),cur=useRef(rest),t0=useRef(0),raf=useRef(0),run=useRef(0);
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const setAng=a=>{cur.current=a;gRef.current&&gRef.current.setAttribute('transform','rotate('+a.toFixed(2)+')')};
  useEffect(()=>()=>{cancelAnimationFrame(raf.current);cancelAnimationFrame(run.current)},[]);
  const pull=()=>{const p=Math.min(1,(performance.now()-t0.current)/1300);setCharge(p);setAng(rest-14*p*p*(3-2*p));raf.current=requestAnimationFrame(pull)};   // wind back a little while holding, like drawing a bow
  const startCharge=()=>{if(phase!=='idle')return;t0.current=performance.now();cancelAnimationFrame(raf.current);pull()};
  const release=async(fixed)=>{if(phase!=='idle')return;cancelAnimationFrame(raf.current);const power=fixed!=null?fixed:Math.min(1,(performance.now()-t0.current)/1300);setCharge(0);setPhase('busy');
    const n=await S.spinDaily();if(!n){setAng(rest);setPhase('idle');return}
    setRes(n);const th0=cur.current,tgt=land(n,(Math.random()-.5)*22);const sim=wheelSim(power,th0,tgt,reduced);setPhase('spinning');
    let fl=0,fv=0,last=performance.now(),tick=0,lastA=th0,start=last;
    const frame=now=>{const el=(now-start)/1000,dtf=Math.min(.05,(now-last)/1000);last=now;const i=Math.min(sim.th.length-1,el/sim.dt),i0=Math.floor(i),f=i-i0;const th=sim.th[i0]+(sim.th[Math.min(sim.th.length-1,i0+1)]-sim.th[i0])*f;const a=th0+th;setAng(a);
      const pn=Math.floor(a/36),po=Math.floor(lastA/36);const vel=dtf>0?(a-lastA)/dtf:0;
      if(pn!==po){fv+=Math.max(-1,Math.min(1,vel/700))*240;tick++;if(Math.abs(vel)<500){try{navigator.vibrate&&navigator.vibrate(5)}catch(e){}}}
      lastA=a;for(let k=Math.ceil(dtf*240);k>0;k--){const h=dtf/Math.ceil(dtf*240||1);fv+=(-1100*fl-30*fv)*h;fl+=fv*h}if(!(fl===fl))fl=fv=0;fl=Math.max(-8,Math.min(44,fl));fRef.current&&fRef.current.setAttribute('transform','rotate('+fl.toFixed(1)+' 0 -182)');
      if(el<sim.T+.35){run.current=requestAnimationFrame(frame)}else{setAng(th0+sim.th[sim.th.length-1]);fRef.current&&fRef.current.setAttribute('transform','rotate(0 0 -182)');setRest(cur.current);setPhase('won')}};
    run.current=requestAnimationFrame(frame)};
  const R=WH_R,pt=(a,r)=>[+(r*Math.sin(a*Math.PI/180)).toFixed(2),+(-r*Math.cos(a*Math.PI/180)).toFixed(2)];
  const segs=Array.from({length:10},(_,i)=>{const [x0,y0]=pt(i*36,R),[x1,y1]=pt((i+1)*36,R);const a=i%2===0;const col=a?WHEEL_A:WHEEL_C[(i-1)/2];return <g key={i}><path d={`M0 0L${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}Z`} fill={col} stroke="rgba(0,0,0,.35)" strokeWidth="1.5"/>
    <g transform={`rotate(${i*36+18})`} fill={a?'#fff':wheelInk(col)}><text y="-117" textAnchor="middle" dominantBaseline="central" fontSize="38" fontWeight="700" style={{fontFamily:'inherit',fontVariantNumeric:'tabular-nums'}}>{i+1}</text>
    <g transform="translate(-12 -84) scale(1)">{GEM_IMG?<image href={GEM_IMG} width="24" height="24"/>:<GemArt fixed/>}</g></g></g>});
  const pegs=Array.from({length:10},(_,i)=>{const [x,y]=pt(i*36,R+9);return <g key={i}><circle cx={x+1} cy={y+1.5} r="4.6" fill="rgba(0,0,0,.45)"/><circle cx={x} cy={y} r="4.3" fill="url(#whPeg)" stroke="rgba(0,0,0,.5)" strokeWidth=".8"/></g>});
  const left=S.lastClaim+864e5-now;const cd=(ms=>{const t=Math.max(0,Math.ceil(ms/1000));const z=n=>String(n).padStart(2,'0');return z(Math.floor(t/3600))+':'+z(Math.floor(t%3600/60))+':'+z(t%60)})(left);
  const busy=phase==='busy'||phase==='spinning';
  return <div className="wheelbox"><button className="ib sm wx" onClick={()=>{if(!busy)close()}} aria-label="Close" disabled={busy}><Icon n="x"/></button>
    <div className="wheelwrap" role="img" aria-label={phase==='won'?'Daily wheel. You won '+res+(res===1?' gem':' gems'):'Daily bonus wheel with prizes from 1 to 10 gems'}>
      <svg viewBox="-184 -196 368 392" className="wheelsvg" aria-hidden="true">
        <defs>
          <linearGradient id="whRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5a5a5a"/><stop offset=".45" stopColor="#1b1b1b"/><stop offset="1" stopColor="#3b3b3b"/></linearGradient>
          <linearGradient id="whRim2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2f2f2"/><stop offset=".5" stopColor="#8a8a8a"/><stop offset="1" stopColor="#d6d6d6"/></linearGradient>
          <radialGradient id="whShade" cx=".5" cy=".5" r=".5"><stop offset=".55" stopColor="#000" stopOpacity="0"/><stop offset="1" stopColor="#000" stopOpacity=".34"/></radialGradient>
          <linearGradient id="whGloss" x1=".15" y1="0" x2=".7" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".38"/><stop offset=".45" stopColor="#fff" stopOpacity=".05"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></linearGradient>
          <radialGradient id="whHub" cx=".38" cy=".32" r=".8"><stop offset="0" stopColor="#8d8d8d"/><stop offset=".5" stopColor="#222"/><stop offset="1" stopColor="#000"/></radialGradient>
          <radialGradient id="whPeg" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff"/><stop offset=".6" stopColor="#bdbdbd"/><stop offset="1" stopColor="#6d6d6d"/></radialGradient>
          <linearGradient id="whFlap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff"/><stop offset="1" stopColor="#b9b9b9"/></linearGradient>
          <radialGradient id="whFloor" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#000" stopOpacity=".38"/><stop offset="1" stopColor="#000" stopOpacity="0"/></radialGradient>
          <filter id="whDrop" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="7" stdDeviation="7" floodColor="#000" floodOpacity=".35"/></filter>
        </defs>
        <ellipse cx="0" cy="160" rx="145" ry="18" fill="url(#whFloor)"/>
        <g filter="url(#whDrop)">
          <circle r={R+21.5} fill="none" stroke="url(#whRim2)" strokeWidth="3"/>
          <circle r={R+9} fill="none" stroke="url(#whRim)" strokeWidth="18"/>
          <circle r={R+18} fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="1"/>
          <g ref={gRef} transform={'rotate('+rest+')'}>{segs}{pegs}</g>
          <circle r={R} fill="url(#whShade)"/>
          <circle r={R} fill="none" stroke="rgba(0,0,0,.55)" strokeWidth="2"/>
          <path d={`M0 0L${pt(-62,R)[0]} ${pt(-62,R)[1]}A${R} ${R} 0 0 1 ${pt(38,R)[0]} ${pt(38,R)[1]}Z`} fill="url(#whGloss)"/>
          <circle r="27" fill="rgba(0,0,0,.35)" cx="1.5" cy="3"/><circle r="26" fill="url(#whHub)" stroke="#9a9a9a" strokeWidth="2"/><circle r="9" fill="#d9d9d9" stroke="#555" strokeWidth="1.5"/>
        </g>
        <g ref={fRef} transform="rotate(0 0 -182)"><path d="M-8 -182 H8 L2 -162 Q0 -155.5 -2 -162 Z" fill="url(#whFlap)" stroke="rgba(0,0,0,.55)" strokeWidth="1.5" strokeLinejoin="round"/><circle cx="0" cy="-182" r="6" fill="url(#whHub)" stroke="#999" strokeWidth="1.5"/></g></svg></div>
    {phase==='won'?<button className="btn go wbtn" onClick={()=>{S.claimSpin();close()}}>Claim {res}<GemIco s={18} label="gems"/></button>
    :<button className="btn pri wbtn wspin" disabled={busy} onPointerDown={e=>{if(e.pointerType!=='mouse'||e.button===0)startCharge()}} onPointerUp={()=>release()} onPointerLeave={()=>{if(charge>0)release()}} onPointerCancel={()=>{cancelAnimationFrame(raf.current);setCharge(0);setAng(rest)}} onKeyDown={e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();release(.6)}}}>
      <span className="wfill" style={{transform:'scaleX('+charge+')'}}/><span className="wtxt">{busy?'Spinning':'Spin'}</span></button>}
    <p className="muted wnote num" aria-live="polite">{phase==='idle'?'Hold to spin harder':'Next spin in '+cd}</p></div>}
export {CcyChip, ChalRow, ChallengeBanner, ChallengeBoard, ChallengePage, CurrencyModal, DailyWheel, DuelChart, GemShop, GemShopModal, GemsCard, HeroArt, HeroTile, PublicChallenge, ReloadCard, WHEEL_A, WHEEL_C, WH_R, WinArt, WinRow, WinSpark, YearReview, wheelInk, wheelSim};
