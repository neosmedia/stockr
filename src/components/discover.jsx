import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {COMP, PRIVATE, SYMS} from '../data/data';
import {cap, price} from '../lib/helpers';
import {CoLogo, Icon, P} from './icons';
import {useS} from '../lib/context';
import {CoCell, WatchStar} from './ui';
import {up} from './shell';
function TopPerformers(){const {go,openTrade}=useS();const l=SYMS.filter(s=>COMP[s].ytd!=null).sort((a,b)=>COMP[b].ytd-COMP[a].ytd);const mx=Math.max(...l.map(s=>Math.abs(COMP[s].ytd)));
  return <><div className="row wrap"><div className="col" style={{gap:2}}><h3>Best performers of 2026</h3><p className="muted" style={{fontSize:13}}>Year-to-date price change from the Dec 31, 2025 close. Price only, dividends excluded.</p></div></div>
  <div className="card scroll" style={{padding:0}}><table className="tbl"><thead><tr><th>Company</th><th>Sector</th><th>Price</th><th style={{width:220}}>2026 YTD</th><th></th></tr></thead><tbody>
  {l.map((s,i)=>{const c=COMP[s];const up=c.ytd>=0;return <tr key={s} className="k" onClick={()=>go('terminal',{sym:s})}><td><div className="row" style={{gap:12}}><span className="muted mono" style={{width:20}}>{i+1}</span><WatchStar sym={s}/><CoCell c={c}/></div></td><td>{c.sector}</td><td className="num">{price(c)}</td>
   <td><div className="row" style={{gap:8}}><div style={{flex:1,height:6,borderRadius:3,background:'var(--line)',overflow:'hidden'}}><div style={{width:Math.max(3,Math.abs(c.ytd)/mx*100)+'%',height:'100%',background:up?'var(--pos)':'var(--neg)'}}/></div><span className={'num '+(up?'pos':'neg')} style={{width:64,textAlign:'right'}}>{up?'+':''}{c.ytd.toFixed(1)}%</span></div></td>
   <td><div className="row" style={{justifyContent:'flex-end'}} onClick={e=>e.stopPropagation()}><button className="btn xs buy" onClick={()=>openTrade(s,'buy')}>Buy</button></div></td></tr>})}</tbody></table></div>
  <p className="muted" style={{fontSize:12}}>Illustrative data as of Dec 24, 2026. Past performance does not predict future results. Not investment advice.</p></>}
const SCREENS=[
 {k:'val',t:'Value',rule:'P/E under 25 and market cap over $50B, lowest P/E first',f:c=>c.pe&&c.pe<25&&c.mcap>50,o:(a,b)=>a.pe-b.pe,m:c=>c.pe.toFixed(1)+'x P/E'},
 {k:'mom',t:'Momentum',rule:'Up more than 100% in 2026, highest first',f:c=>c.ytd!=null&&c.ytd>100,o:(a,b)=>b.ytd-a.ytd,m:c=>'+'+c.ytd.toFixed(0)+'% YTD'},
 {k:'div',t:'Income',rule:'Dividend yield of 1% or more, highest first',f:c=>c.div>=1,o:(a,b)=>b.div-a.div,m:c=>c.div.toFixed(2)+'% yield'},
 {k:'lrg',t:'Quality at scale',rule:'Market cap over $1T and P/E under 40, largest first',f:c=>c.mcap>1000&&c.pe&&c.pe<40,o:(a,b)=>b.mcap-a.mcap,m:c=>cap(c.mcap)}];
function Screens(){const {go}=useS();return <><div className="col" style={{gap:2}}><h3>Good buys</h3><p className="muted" style={{fontSize:13}}>Each list is a screen with a visible rule, so you can see why a company appears. A screen is a filter, not a recommendation.</p></div>
  <div className="grid g2">{SCREENS.map(sc=>{const l=SYMS.map(s=>COMP[s]).filter(c=>!c.ipo&&sc.f(c)).sort(sc.o).slice(0,5);return <div key={sc.k} className="card col" style={{gap:10}}><div className="row"><b style={{fontSize:16}}>{sc.t}</b><span className="sp"/><span className="tag">{l.length} shown</span></div><div className="muted" style={{fontSize:12}}>Rule: {sc.rule}</div>
   {l.length?l.map((c,i)=><button key={c.sym} className="row" style={{padding:'10px 0',borderTop:'1px solid var(--line)',textAlign:'left'}} onClick={()=>go('terminal',{sym:c.sym})}><CoLogo c={c} cls="sm"/><div className="sp"><b>{c.sym}</b><div className="muted" style={{fontSize:12}}>{c.name}</div></div><span className="num" style={{fontSize:13}}>{sc.m(c)}</span></button>):<div className="muted">No company passes this screen.</div>}</div>})}</div>
  <p className="muted" style={{fontSize:12}}>Screens use illustrative data with the as-of dates on each company page. Not investment advice.</p></>}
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
export {SCREENS, Screens, Startups, TopPerformers};
