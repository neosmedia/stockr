import React,{useState,useEffect} from 'react';
import {COMP} from '../data/data';
import {dir, pct, price, rangeData} from '../lib/helpers';
import {CoLogo, Icon} from './icons';
import {LineChart} from './charts';
import {useS} from '../lib/context';
// Shared building blocks: empty states, cells, tiles, and the single definitions of the gem mark (GEM_IMG overrides it with an image) and the Premium mark (PM_ICON).
function PriceCell({c}){return <div className="col" style={{gap:0,alignItems:'flex-end'}}><span className="num" style={{fontWeight:600}}>{price(c)}</span><span className={'num '+dir(c.chg)} style={{fontSize:12}}>{c.ipo?'IPO':pct(c.chg)}</span></div>}
function WatchStar({sym,s=16,boxed}){const {watch,toggleWatch}=useS();const on=watch.includes(sym);return <button type="button" className={'ib '+(boxed?'':'sm ')+'star'+(on?' on':'')} style={boxed?{background:'var(--bg3)'}:undefined} onClick={e=>{e.stopPropagation();toggleWatch(sym)}} aria-label={(on?'Remove '+sym+' from':'Add '+sym+' to')+' watchlist'} aria-pressed={on} title={on?'In your watchlist. Click to remove':'Add to watchlist'}><Icon n="star" s={s} fill={on?'currentColor':'none'} color={on?'#f5b301':undefined}/></button>}
function CoCell({c}){return <div className="row" style={{gap:12}}><CoLogo c={c}/><div className="col" style={{gap:0}}><b>{c.sym}</b><span className="muted" style={{fontSize:12}}>{c.name}</span></div></div>}
function ChartCard({syms,compact}){const [range,setRange]=useState('1Y');const a=COMP[syms[0]],b=syms[1]&&COMP[syms[1]];
  const d0=rangeData(a,range);const mc=b?'var(--fg)':(d0[d0.length-1]>=d0[0]?'var(--pos)':'var(--neg)');const series=[{name:a.sym,data:d0,color:mc}].concat(b?[{name:b.sym,data:rangeData(b,range),color:'var(--info)',dash:'6 4'}]:[]);
  return <div className={compact?'card':''} style={compact?{padding:16}:{}}>
    <div className="row wrap" style={{marginBottom:8}}>{series.map(s=><span key={s.name} className="row" style={{gap:6,fontWeight:600}}><span style={{width:18,height:3,borderRadius:2,background:s.color}}/>{s.name}</span>)}{b&&<span className="tag">% change</span>}<span className="sp"/>
      <div className="seg">{['1D','1W','1M','3M','1Y','5Y'].map(r=><button key={r} className={range===r?'on':''} onClick={()=>setRange(r)}>{r}</button>)}</div></div>
    <LineChart series={series} range={range} height={compact?220:320} pctMode={!!b}/></div>}
function Sec({title,right,children}){return <section className="col" style={{gap:12}}><div className="row"><h2>{title}</h2><span className="sp"/>{right}</div>{children}</section>}
// GEM ICON: the one place the Stockr Gems currency icon is drawn. Top bar, gem shop, wheel, profile, help and toasts all use GemIco.
// To change it: edit the paths in GemArt (each colour is one line), or set GEM_IMG to the URL of an SVG or PNG and it replaces the drawing everywhere.
// Premium never uses a gem or a diamond. It uses the gold crown (PM_ICON) so the two cannot be confused.
const GEM_IMG='';
const GemArt=({fixed})=>{const c=fixed?{a:'#4A86EE',b:'#A9C6F7',c:'#1D4EA8',d:'#12356e'}:{a:'var(--fuchsia)',b:'var(--fuchsia-l)',c:'var(--fuchsia-t)',d:'var(--fuchsia-d)'};
  return <><path d="M6.4 3h11.2L22 9.2 12 21.5 2 9.2z" fill={c.a}/><path d="M6.4 3h11.2l-2.8 6.2H9.2z" fill={c.b}/><path d="M2 9.2h7.2L12 21.5zM22 9.2h-7.2L12 21.5z" fill={c.c} opacity=".6"/><path d="M6.4 3h11.2L22 9.2 12 21.5 2 9.2zM2 9.2h20M9.2 9.2 12 21.5l2.8-12.3L17.6 3M9.2 9.2 6.4 3" fill="none" stroke={c.d} strokeWidth="1" strokeLinejoin="round" strokeOpacity=".7"/></>};
const CoinIco=({s=18})=><svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" style={{flex:'none',display:'block'}}><circle cx="12" cy="12" r="10" fill="#D4D7DC" stroke="#7B8089" strokeWidth="1.4"/><text x="12" y="16.2" textAnchor="middle" fontSize="12" fontWeight="700" fill="#4A4F57" fontFamily="DM Sans,sans-serif">$</text></svg>;
const GemIco=({s=18,label})=>GEM_IMG?<img src={GEM_IMG} width={s} height={s} alt={label||''} aria-hidden={label?undefined:'true'} style={{flex:'none',display:'block',objectFit:'contain'}}/>:<svg width={s} height={s} viewBox="0 0 24 24" role={label?'img':undefined} aria-label={label||undefined} aria-hidden={label?undefined:'true'} style={{flex:'none',display:'block'}}><GemArt/></svg>;
const PM_ICON='crown';   // the Premium mark: a crown in gold foil
// Small orange dot for anything pending: unread, ready to claim, waiting on you. Red is kept for errors, sells and down moves. Put it inside a parent with the has-dot class.
const RedDot=({on,pulse})=>on?<span className={'rdot'+(pulse?' pulse':'')} aria-hidden="true"/>:null;
/* Empty state: icon, title, one line of help and up to two actions. Used wherever a list can be empty. */
/* Warnings (temporary, not your fault, or not ready yet) are orange. Errors that need a fix stay red. */
const WARN_RX=/coming soon|not available|human first|very fast|could not verify|too many|wait a|try again in|slow down|not open yet|is off|waitlist|need attention|moved down|offline|out of date|blocked|could not|couldn.t|can.t |cannot|failed|not enough|over 2 MB|already |no shares|no buying|expired|invalid|incorrect/i;
const ERR_RX=/could not|couldn.t|failed|invalid|incorrect|expired|blocked|not enough|no shares|no buying|over 2 MB|cannot|can.t /i;   // real failures show red; the rest of WARN_RX (coming soon, wait, offline...) is a pending or heads-up state and shows orange
const isWarn=t=>WARN_RX.test(String(t||''));const isErr=t=>isWarn(t)&&ERR_RX.test(String(t||''));
function WarnIcon({s=16}){return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{flex:'none'}}><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>}
function Hint({t}){return isWarn(t)&&!isErr(t)?<div className="hint warn" role="status"><WarnIcon/><span>{t}</span></div>:<div className="hint bad" role="alert">{t}</div>}
function useOnline(){const [on,setOn]=useState(typeof navigator==='undefined'||navigator.onLine!==false);useEffect(()=>{const a=()=>setOn(true),b=()=>setOn(false);window.addEventListener('online',a);window.addEventListener('offline',b);return()=>{window.removeEventListener('online',a);window.removeEventListener('offline',b)}},[]);return on}
// Shown under the top bar when the whole screen is affected: no connection, or live prices have stopped updating.
function StatusBanner(){const S=useS();const msg=!S.online?'You are offline. Prices and saves resume when you reconnect.':S.feedStale?'Live prices are out of date. Buying and selling is paused until they refresh.':null;
  if(!msg)return null;return <div className="sbanner" role="status"><WarnIcon/>{msg}</div>}
function Empty({icon='search',title,text,action,onAction,sec,onSec,compact}){return <div className={'empty'+(compact?' compact':'')}><span className="tile blue"><Icon n={icon} s={22}/></span><b style={{fontSize:16}}>{title}</b><p className="muted">{text}</p>{(action||sec)&&<div className="row">{action&&<button className="btn pri sm" onClick={onAction}>{action}</button>}{sec&&<button className="btn out sm" onClick={onSec}>{sec}</button>}</div>}</div>}
function Sponsored(){const {go}=useS();const c=COMP.SPCX;return <div className="spons"><div className="col sp" style={{gap:6}}><div className="row"><span className="tag">Sponsored · sample slot</span><span className="tag info">Featured company</span></div><h2>SpaceX is up {pct((c.price/135-1)*100).replace('+','')} since its June IPO</h2><p className="muted">Priced at $135 on Jun 12, 2026. Read the showcase, analyst targets and forecast for @SPCX.</p>
  <div className="row" style={{marginTop:6}}><button className="btn sm pri" onClick={()=>go('terminal',{sym:'SPCX',tab:'Forecast'})}>View showcase</button><button className="btn sm out">Why am I seeing this?</button></div></div><CoLogo c={c} cls="lg"/></div>}
export {ChartCard, CoCell, CoinIco, ERR_RX, Empty, GEM_IMG, GemArt, GemIco, Hint, PM_ICON, PriceCell, RedDot, Sec, Sponsored, StatusBanner, WARN_RX, WarnIcon, WatchStar, isErr, isWarn, useOnline};
