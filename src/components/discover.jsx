import React,{useState,useEffect,useRef} from 'react';
import {COMP, PRIVATE, SYMS} from '../data/data';
import {cap, price} from '../lib/helpers';
import {CoLogo, Icon} from './icons';
import {useS} from '../lib/context';
import {CoCell, WatchStar} from './ui';
import {up} from './shell';
function TopPerformers(){const {go,openTrade}=useS();const l=SYMS.filter(s=>COMP[s].ytd!=null).sort((a,b)=>COMP[b].ytd-COMP[a].ytd);const mx=Math.max(...l.map(s=>Math.abs(COMP[s].ytd)));
  return <><div className="row wrap"><div className="col" style={{gap:2}}><h3>Best performers of 2026</h3><p className="muted" style={{fontSize:13}}>Year-to-date price change from the Dec 31, 2025 close. Price only, dividends excluded.</p></div></div>
  <div className="card scroll" style={{padding:0}}><table className="tbl"><thead><tr><th>Company</th><th>Sector</th><th>Price</th><th style={{width:220}}>2026 YTD</th><th></th></tr></thead><tbody>
  {l.map((s,i)=>{const c=COMP[s];const up=c.ytd>=0;return <tr key={s} data-sym={s} className="k" onClick={()=>go('terminal',{sym:s})}><td><div className="row" style={{gap:12}}><span className="muted mono" style={{width:20}}>{i+1}</span><WatchStar sym={s}/><CoCell c={c}/></div></td><td>{c.sector}</td><td className="num">{price(c)}</td>
   <td><div className="row" style={{gap:8}}><div style={{flex:1,height:6,borderRadius:3,background:'var(--line)',overflow:'hidden'}}><div style={{width:Math.max(3,Math.abs(c.ytd)/mx*100)+'%',height:'100%',background:up?'var(--pos)':'var(--neg)'}}/></div><span className={'num '+(up?'pos':'neg')} style={{width:64,textAlign:'right'}}>{up?'+':''}{c.ytd.toFixed(1)}%</span></div></td>
   <td><div className="row" style={{justifyContent:'flex-end'}} onClick={e=>e.stopPropagation()}><button className="btn xs buy" onClick={()=>openTrade(s,'buy')}>Buy</button></div></td></tr>})}</tbody></table></div>
  <p className="muted" style={{fontSize:12}}>Illustrative data as of Dec 24, 2026. Past performance does not predict future results. Not investment advice.</p></>}
const SCREENS=[
 {k:'val',t:'Value',rule:'P/E under 25 and market cap over $50B, lowest P/E first',f:c=>c.pe&&c.pe<25&&c.mcap>50,o:(a,b)=>a.pe-b.pe,m:c=>c.pe.toFixed(1)+'x P/E'},
 {k:'mom',t:'Momentum',rule:'Up more than 100% in 2026, highest first',f:c=>c.ytd!=null&&c.ytd>100,o:(a,b)=>b.ytd-a.ytd,m:c=>'+'+c.ytd.toFixed(0)+'% YTD'},
 {k:'div',t:'Income',rule:'Dividend yield of 1% or more, highest first',f:c=>c.div>=1,o:(a,b)=>b.div-a.div,m:c=>c.div.toFixed(2)+'% yield'},
 {k:'lrg',t:'Quality at scale',rule:'Market cap over $1T and P/E under 40, largest first',f:c=>c.mcap>1000&&c.pe&&c.pe<40,o:(a,b)=>b.mcap-a.mcap,m:c=>cap(c.mcap)}];
/* Market heat map: a treemap of companies grouped by sector. Tile size is market cap, colour is the day's move (Webull and Finviz style). */
function treemap(items,x,y,w,h){   // squarified layout; items: [{v,...}] sorted by v desc; returns [{...item,x,y,w,h}]
  const out=[];const tot=items.reduce((a,b)=>a+b.v,0);if(!tot||w<=0||h<=0)return out;
  let rest=items.map(i=>({...i,a:i.v/tot*w*h}));let rx=x,ry=y,rw=w,rh=h;
  const worst=(row,side)=>{const s2=row.reduce((a,b)=>a+b.a,0);const mx=Math.max(...row.map(r=>r.a)),mn=Math.min(...row.map(r=>r.a));return Math.max(side*side*mx/(s2*s2),s2*s2/(side*side*mn))};
  while(rest.length){const side=Math.min(rw,rh);let row=[rest[0]];let i=1;
    while(i<rest.length&&worst([...row,rest[i]],side)<=worst(row,side)){row.push(rest[i]);i++}
    const rs=row.reduce((a,b)=>a+b.a,0);
    if(rw>=rh){const cw=rs/rh;let cy=ry;row.forEach(r=>{const ch=r.a/cw;out.push({...r,x:rx,y:cy,w:cw,h:ch});cy+=ch});rx+=cw;rw-=cw}
    else{const ch=rs/rw;let cx=rx;row.forEach(r=>{const cw=r.a/ch;out.push({...r,x:cx,y:ry,w:cw,h:ch});cx+=cw});ry+=ch;rh-=ch}
    rest=rest.slice(row.length)}
  return out}
function heatBg(chg){if(chg==null)return 'var(--bg3)';const m=Math.min(1,Math.abs(chg)/4);const p=Math.round(14+m*46);return 'color-mix(in srgb,'+(chg>=0?'var(--green)':'var(--red)')+' '+p+'%,var(--bg3))'}
function HeatMap(){const {go}=useS();const box=useRef(null);const [W,setW]=useState(960);const [ex,setEx]=useState('All');const [tip,setTip]=useState(null);
  useEffect(()=>{const el=box.current;if(!el)return;const ro=new ResizeObserver(()=>setW(Math.max(280,el.clientWidth)));ro.observe(el);setW(Math.max(280,el.clientWidth));return()=>ro.disconnect()},[]);
  const H=W<560?Math.round(W*1.15):Math.min(620,Math.round(W*.56));
  const exs=['All','NASDAQ','NYSE','XETRA','TSE','LSE','HKEX'];
  const list=SYMS.filter(q=>{const c=COMP[q];return c&&c.mcap>0&&c.chg!=null&&(ex==='All'||c.ex===ex)}).sort((a,b)=>COMP[b].mcap-COMP[a].mcap).slice(0,ex==='All'?90:60);
  const groups={};list.forEach(q=>{const c=COMP[q];(groups[c.sector||'Other']=groups[c.sector||'Other']||[]).push({sym:q,v:c.mcap,c})});
  const secs=Object.entries(groups).map(([n,it])=>({n,v:it.reduce((a,b)=>a+b.v,0),it})).sort((a,b)=>b.v-a.v);
  const blocks=treemap(secs,0,0,W,H);
  const day=n=>(n>=0?'+':'')+n.toFixed(2)+'%';
  const legend=[-4,-2,-0.5,0.5,2,4];
  return <div className="col" style={{gap:12}}>
    <div className="row wrap" style={{gap:8}}><div className="seg" role="radiogroup" aria-label="Exchange">{exs.map(x=><button key={x} role="radio" aria-checked={ex===x} className={ex===x?'on':''} onClick={()=>setEx(x)}>{x}</button>)}</div><span className="sp"/>
      <div className="row heat-lg" aria-label="Colour scale, day change">{legend.map(l=><span key={l} style={{background:heatBg(l)}}>{l>0?'+':''}{l}%</span>)}</div></div>
    <div ref={box} className="heat" style={{height:H}} role="group" aria-label="Market heat map, sized by market cap and coloured by day change">
      {blocks.map(b=>{const inner=treemap(b.it,0,0,b.w,b.h-(b.h>60?18:0));return <div key={b.n} className="heat-sec" style={{left:b.x,top:b.y,width:b.w,height:b.h}}>
        {b.h>60&&b.w>70&&<span className="heat-h">{b.n}</span>}
        <div style={{position:'absolute',left:0,top:b.h>60?18:0,right:0,bottom:0}}>{inner.map(t=>{const c=t.c;const big=t.w>64&&t.h>40,mid=t.w>36&&t.h>24;return <button key={t.sym} className="heat-t" style={{left:t.x,top:t.y,width:t.w,height:t.h,background:heatBg(c.chg)}} onClick={()=>go('terminal',{sym:t.sym})} onMouseEnter={()=>setTip(t.sym)} onMouseLeave={()=>setTip(null)} onFocus={()=>setTip(t.sym)} onBlur={()=>setTip(null)} aria-label={c.name+', '+day(c.chg)+', market cap '+cap(c.mcap)}>
          {mid&&<b>{t.sym}</b>}{big&&<span className="num">{day(c.chg)}</span>}</button>})}</div></div>})}
    </div>
    <div className="muted" style={{fontSize:13,minHeight:20}} aria-live="polite">{tip?<><b style={{color:'var(--fg)'}}>{COMP[tip].name}</b> {COMP[tip].ex}:{tip} · {day(COMP[tip].chg)} today · market cap {cap(COMP[tip].mcap)} · {COMP[tip].sector}</>:'Tile size is market cap. Colour is the day\u2019s move. Select a tile to open the company.'}</div></div>}
function Screens(){const {go}=useS();return <><div className="col" style={{gap:2}}><h3>Good buys</h3><p className="muted" style={{fontSize:13}}>Each list follows a visible rule, so you can see why a company appears. A screen is a filter, not a recommendation.</p></div>
  <div className="grid g2">{SCREENS.map(sc=>{const l=SYMS.map(s=>COMP[s]).filter(c=>!c.ipo&&sc.f(c)).sort(sc.o).slice(0,5);return <div key={sc.k} className="card col" style={{gap:10}}><div className="row"><b style={{fontSize:16}}>{sc.t}</b><span className="sp"/><span className="tag">{l.length} shown</span></div><div className="muted" style={{fontSize:12}}>Rule: {sc.rule}</div>
   {l.length?l.map((c,i)=><button key={c.sym} className="row" style={{padding:'10px 0',borderTop:'1px solid var(--line)',textAlign:'left'}} onClick={()=>go('terminal',{sym:c.sym})}><CoLogo c={c} cls="sm"/><div className="sp"><b>{c.sym}</b><div className="muted" style={{fontSize:12}}>{c.name}</div></div><span className="num" style={{fontSize:13}}>{sc.m(c)}</span></button>):<div className="muted">No company passes this screen.</div>}</div>})}</div>
  <p className="muted" style={{fontSize:12}}>Screens use illustrative data with the as-of dates on each company page. Not investment advice.</p></>}
function CalendarTab(){const {go,watch,fav,setSub}=useS();const [v,setV]=useState('Earnings');const [only,setOnly]=useState('All');const [lim,setLim]=useState(40);
  const DAY=864e5;const today=new Date();today.setHours(0,0,0,0);
  const est=SYMS.map(q=>COMP[q]).filter(c=>c&&!c.ipo&&!c.lite&&c.earn&&c.earn.date).map(c=>{const last=new Date(c.earn.date);if(isNaN(last))return null;let n=new Date(+last+91*DAY);while(n<today)n=new Date(+n+91*DAY);return {c,last,n}}).filter(Boolean)
    .filter(x=>only==='All'||(watch.includes(x.c.sym)||fav.includes(x.c.sym))).sort((a,b)=>a.n-b.n||a.c.sym.localeCompare(b.c.sym));
  const tot=est.length;est.length=Math.min(est.length,lim);const wk=d=>{const m=new Date(d);m.setDate(m.getDate()-m.getDay());return m.getTime()};const groups=[];est.forEach(x=>{const k=wk(x.n);let g=groups[groups.length-1];if(!g||g.k!==k){g={k,rows:[]};groups.push(g)}g.rows.push(x)});
  const fd=d=>d.toLocaleDateString(undefined,{month:'short',day:'numeric'});
  const ipos=SYMS.map(q=>COMP[q]).filter(c=>c&&/IPO/i.test(c.note||'')).map(c=>{const m=(c.note||'').match(/(?:priced|IPO priced)[^.]*?(?:on|at)[^.]*?((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d+)/i);return {c,m:m&&m[1],note:c.note}});
  return <><div className="col" style={{gap:2}}><h3>Calendar</h3><p className="muted" style={{fontSize:13}}>What is coming up, and what just listed.</p></div>
   <div className="row wrap" style={{gap:10}}><div className="seg" role="group" aria-label="Calendar type">{['Earnings','IPOs'].map(k=><button key={k} className={v===k?'on':''} aria-pressed={v===k} onClick={()=>setV(k)}>{k}</button>)}</div>{v==='Earnings'&&<div className="row" style={{gap:6}}>{['All','My lists'].map(k=><button key={k} className={'chip'+(only===k?' on':'')} onClick={()=>setOnly(k)}>{k}</button>)}</div>}</div>
   {v==='Earnings'&&<>{groups.length?groups.map(g=><div key={g.k} className="card col" style={{gap:0,padding:'4px 16px'}}><div className="muted" style={{fontSize:12,fontWeight:600,padding:'10px 0 6px'}}>Week of {fd(new Date(g.k))}</div>
     {g.rows.map(x=><button key={x.c.sym} className="row" style={{padding:'10px 0',borderTop:'1px solid var(--line)',textAlign:'left',width:'100%',gap:12}} onClick={()=>go('terminal',{sym:x.c.sym})}><span className="logo" style={{width:32,height:32,fontSize:13,flex:'none'}}>{x.c.sym[0]}</span><div className="col sp" style={{gap:0,minWidth:0}}><b>{x.c.sym}</b><span className="muted" style={{fontSize:12,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{x.c.name}</span></div><span className="muted hide-sm" style={{fontSize:12}}>Last reported {fd(x.last)}</span><span className="tag">Est. {fd(x.n)}</span></button>)}</div>)
     :<div className="card flat" style={{textAlign:'center',padding:32}}><p className="muted">{only==='All'?'No earnings to show.':'Add companies to your watchlist or favourites to see their earnings here.'}</p></div>}
     {tot>lim&&<div><button className="btn sm out" onClick={()=>setLim(lim+60)}>Show more ({tot-lim} left)</button></div>}
     <p className="muted" style={{fontSize:12}}>Dates are estimates: the last report date plus about 13 weeks. Companies confirm their own dates, so check the company's investor page before you plan around one.</p></>}
   {v==='IPOs'&&<><div className="col" style={{gap:10}}><h4>Recently listed</h4>{ipos.length?ipos.map(x=><button key={x.c.sym} className="card row" style={{textAlign:'left',gap:12,width:'100%'}} onClick={()=>go('terminal',{sym:x.c.sym})}><span className="logo" style={{width:36,height:36,flex:'none'}}>{x.c.sym[0]}</span><div className="col sp" style={{gap:2,minWidth:0}}><div className="row" style={{gap:8}}><b>{x.c.name}</b><span className="tag">{x.c.ex}:{x.c.sym}</span></div><span className="muted" style={{fontSize:13}}>{x.note}</span></div></button>):<p className="muted">No recent listings.</p>}</div>
     <div className="col" style={{gap:8}}><h4>Coming up</h4><p className="muted" style={{fontSize:13}}>No IPO dates are confirmed in Stocker yet. Private companies you can follow are under Startups, and you can ask to be notified if one lists.</p><div><button className="btn sm out" onClick={()=>setSub('Startups')}>Browse startups</button></div></div></>}
  </>}
function Startups(){const {toast,askAgent}=useS();const [g,setG]=useState('All');const [sel,setSel]=useState(null);const gs=['All','Silicon Valley','AI','Fintech','Robotics','Defense and space','Pharma and biotech','Other tech'];
  const l=PRIVATE.filter(x=>g==='All'||(g==='Silicon Valley'?x.sv:x.grp===g)).sort((a,b)=>(b.val||0)-(a.val||0));const pc=sel&&PRIVATE.find(x=>x.id===sel);
  const Ini=({x,s=34})=><span className="logo" style={{width:s,height:s,fontSize:s*.4,flex:'none'}}>{x.name[0]}</span>;
  if(pc)return <><button className="btn sm out" style={{alignSelf:'flex-start'}} onClick={()=>setSel(null)}>Back to startups</button>
   <div className="card col" style={{gap:16}}><div className="row wrap" style={{gap:14}}><Ini x={pc} s={52}/><div className="col" style={{gap:2}}><div className="row"><h2>{pc.name}</h2><span className="tag">Private</span></div><span className="muted">{pc.sector} · {pc.hq} · Founded {pc.founded}</span></div></div>
    <p>{pc.blurb}</p>
    <div className="grid g4"><div className="stat"><span className="k">Indicative valuation</span><span className="v num">{pc.val?cap(pc.val):'Not disclosed'}</span></div><div className="stat"><span className="k">Last round</span><span className="v">{pc.round}</span></div><div className="stat"><span className="k">Reported</span><span className="v">{pc.date}</span></div><div className="stat"><span className="k">Leadership</span><span className="v" style={{fontSize:14}}>{pc.leader}</span></div></div>
    <div className="muted" style={{fontSize:12}}>Private companies have no public price. The valuation is the last reported round, not a market quote. Leadership may have changed: verify before relying on it.</div>
    <div className="row wrap"><button className="btn pri" onClick={()=>toast('We will notify you if '+pc.name+' lists')}><Icon n="bell" s={15}/>Notify me at IPO</button><button className="btn out" onClick={()=>toast('Interest noted for '+pc.name)}>Express interest</button><button className="btn out" onClick={()=>askAgent('Run due diligence on '+pc.name)}><Icon n="spark" s={14}/>Ask the agent</button></div></div></>;
  return <><div className="col" style={{gap:2}}><h3>Startups</h3><p className="muted" style={{fontSize:13}}>Private companies you cannot trade yet. Register interest and get notified if one lists.</p></div>
   <div className="row wrap">{gs.map(e=><button key={e} className={'chip'+(g===e?' on':'')} onClick={()=>setG(e)}>{e}</button>)}</div>
   <div className="card scroll" style={{padding:0}}><table className="tbl"><thead><tr><th>Company</th><th>Sector</th><th>HQ</th><th>Valuation</th><th>Last round</th><th></th></tr></thead><tbody>
   {l.map(x=><tr key={x.id} className="k" onClick={()=>setSel(x.id)}><td><div className="row" style={{gap:10}}><Ini x={x}/><div className="col" style={{gap:0}}><b>{x.name}</b><span className="muted" style={{fontSize:12}}>{x.leader}</span></div></div></td><td>{x.sector}</td><td>{x.hq}</td><td className="num">{x.val?cap(x.val):'n/d'}</td><td>{x.round}<div className="muted" style={{fontSize:12}}>{x.date}</div></td>
    <td><div className="row" style={{justifyContent:'flex-end'}} onClick={e=>e.stopPropagation()}><button className="btn xs out" onClick={()=>toast('We will notify you if '+x.name+' lists')}>Notify at IPO</button></div></td></tr>)}</tbody></table></div>
   <p className="muted" style={{fontSize:12}}>{PRIVATE.length} private companies. Valuations are last reported rounds (valueaddvc, Dec 30, 2026) and are not live prices. n/d means not disclosed. Not investment advice.</p></>}
export {CalendarTab, HeatMap, SCREENS, Screens, Startups, TopPerformers, heatBg, treemap};
