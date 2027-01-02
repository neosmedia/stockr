import React,{useState,useEffect} from 'react';
import {COMP, DISP, FX, SYM} from '../data/data';
import {dir, fmt, pct, price, rangeData} from '../lib/helpers';
import {CoLogo, Icon} from './icons';
import {LineChart} from './charts';
import {useS} from '../lib/context';
// Shared building blocks: empty states, cells, tiles, and the single definitions of the gem mark (GEM_IMG overrides it with an image) and the Premium mark (PM_ICON).
function PriceCell({c}){return <div className="col" style={{gap:0,alignItems:'flex-end'}}><span className="num" style={{fontWeight:600}}>{price(c)}</span><span className={'num '+dir(c.chg)} style={{fontSize:12}}>{c.ipo?'IPO':pct(c.chg)}</span>{DISP.code!==c.ccy&&c.fx&&<span className="num muted" style={{fontSize:11}} title={'Converted at a sample rate'}>{'≈ '+SYM[DISP.code]+fmt(c.price*c.fx/FX[DISP.code],c.price*c.fx/FX[DISP.code]>=1000?0:2)}</span>}</div>}
function WatchStar({sym,s=16,boxed}){const {watch,toggleWatch}=useS();const on=watch.includes(sym);return <button type="button" className={'ib '+(boxed?'':'sm ')+'star'+(on?' on':'')} style={boxed?{background:'var(--bg3)'}:undefined} onClick={e=>{e.stopPropagation();toggleWatch(sym)}} aria-label={(on?'Remove '+sym+' from':'Add '+sym+' to')+' watchlist'} aria-pressed={on} title={on?'In your watchlist. Click to remove':'Add to watchlist'}><Icon n="star" s={s} fill={on?'currentColor':'none'} color={on?'#f5b301':undefined}/></button>}
const CoCell=React.memo(CoCellBase);
function CoCellBase({c}){return <div className="row" data-sym={c.sym} style={{gap:12}}><CoLogo c={c}/><div className="col" style={{gap:0}}><b>{c.sym}</b><span className="muted" style={{fontSize:12}}>{c.name}</span></div></div>}
function ChartCard({syms,compact}){const [range,setRange]=useState('1Y');const a=COMP[syms[0]],b=syms[1]&&COMP[syms[1]];
  const d0=rangeData(a,range);const mc=b?'var(--fg)':(d0[d0.length-1]>=d0[0]?'var(--pos)':'var(--neg)');const series=[{name:a.sym,data:d0,color:mc}].concat(b?[{name:b.sym,data:rangeData(b,range),color:'var(--info)',dash:'6 4'}]:[]);
  return <div className={compact?'card':''} style={compact?{padding:16}:{}}>
    <div className="row wrap" style={{marginBottom:8}}>{series.map(s=><span key={s.name} className="row" style={{gap:6,fontWeight:600}}><span style={{width:18,height:3,borderRadius:2,background:s.color}}/>{s.name}</span>)}{b&&<span className="tag">% change</span>}<span className="sp"/>
      <div className="seg">{['1D','1W','1M','3M','1Y','5Y'].map(r=><button key={r} className={range===r?'on':''} onClick={()=>setRange(r)}>{r}</button>)}</div></div>
    <LineChart series={series} range={range} height={compact?220:320} pctMode={!!b}/></div>}
function Sec({title,right,children}){return <section className="col" style={{gap:12}}><div className="row"><h2>{title}</h2><span className="sp"/>{right}</div>{children}</section>}
// GEM ICON: the one place the Stocker Gems currency icon is drawn. Top bar, gem shop, wheel, profile, help and toasts all use GemIco.
// To change it: edit the paths in GemArt (each colour is one line), or set GEM_IMG to the URL of an SVG or PNG and it replaces the drawing everywhere.
// Premium never uses a gem or a diamond. It uses the gold crown (PM_ICON) so the two cannot be confused.
const GEM_IMG='';
const GemArt=({fixed})=>{const c=fixed?{a:'#4A86EE',b:'#A9C6F7',c:'#1D4EA8',d:'#12356e'}:{a:'var(--gem)',b:'var(--gem-l)',c:'var(--gem-t)',d:'var(--gem-d)'};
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
function WarnIcon({s=16}){return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{flex:'none',overflow:'visible'}}><path d="M12 3.6 21.3 19.6H2.7z" fill="currentColor" fillOpacity=".2"/><path d="M12 9.6v4.4"/><path d="M12 17h.01" strokeWidth="2.6"/></svg>}
// Notice: a large message banner (soft tinted card, icon tile, bold title, one line of text, optional action and dismiss). Tones: info, ok, warn, down.
function Notice({tone='info',title,children,action,onDismiss}){const p={width:26,height:26,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.9,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true};
  const ic=tone==='ok'?<svg {...p}><circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/></svg>:tone==='warn'?<svg {...p}><path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.4v.1"/></svg>:tone==='down'?<svg {...p}><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></svg>:<svg {...p}><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.9v.1"/></svg>;
  return <div className={'nbox '+tone} role={tone==='down'?'alert':'status'}><span className="nico">{ic}</span><div className="nbody"><b className="ntitle">{title}</b>{children&&<div className="ntext">{children}</div>}</div>{action&&<div className="nact">{action}</div>}{onDismiss&&<button className="nx" aria-label="Dismiss" onClick={onDismiss}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>}</div>}
function Callout({kind='err',title,children,action,onAction,sm}){const I=kind==='ok'?<Icon n="check" s={sm?18:22}/>:<WarnIcon s={sm?18:22}/>;return <div className={'alertc '+kind+(sm?' sm':'')} role={kind==='ok'?'status':'alert'}><span className="ai">{I}</span><div className="at"><b>{title}</b>{children&&<span>{children}</span>}</div>{action&&<button className="ab" onClick={onAction}>{action}</button>}</div>}
function Hint({t}){return <Callout sm kind={isWarn(t)&&!isErr(t)?'warn':'err'} title={t}/>}
function useOnline(){const [on,setOn]=useState(typeof navigator==='undefined'||navigator.onLine!==false);useEffect(()=>{const a=()=>setOn(true),b=()=>setOn(false);window.addEventListener('online',a);window.addEventListener('offline',b);return()=>{window.removeEventListener('online',a);window.removeEventListener('offline',b)}},[]);return on}
// Shown under the top bar when the whole screen is affected: no connection, or live prices have stopped updating.
function StatusBanner(){const S=useS();const msg=!S.online?'You are offline. Prices and saves resume when you reconnect.':S.feedStale?'Live prices are out of date. Buying and selling is paused until they refresh.':null;
  if(!msg)return null;return <div className="sbanner" role="status"><WarnIcon/>{msg}</div>}
// Empty-state art: same look as the league leaf (tinted fill, round-cap outline), drawn in the brand green with a darker accent. Falls back to the plain tile for icons without art.
const EMPTY_ART={
  users:<><circle cx="9" cy="8.5" r="3.4" className="ea-f"/><path d="M2.8 20c.4-3.7 3-6 6.2-6s5.8 2.3 6.2 6z" className="ea-f"/><circle cx="17" cy="9.5" r="2.5" className="ea-l"/><path d="M17.5 14.2c2.3.2 3.9 2 4.2 4.8" className="ea-l"/></>,
  star:<path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.5l6-.8z" className="ea-f"/>,
  globe:<><circle cx="12" cy="12" r="8.5" className="ea-f"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.600-2.4-3.8-5.200-3.8-8.5S9.4 5.9 12 3.5z" className="ea-l"/></>,
  trend:<><path d="M3.5 20.5h17" className="ea-l"/><path d="M4 16.5l5-5 3.5 3L20 6.5V20H4z" className="ea-f" style={{stroke:'none'}}/><path d="M4 16.5l5-5 3.5 3L20 6.5M15.5 6.5H20V11" className="ea-l"/></>,
  pie:<><circle cx="12" cy="12" r="8.5" className="ea-f"/><path d="M12 3.5V12h8.5" className="ea-l"/><path d="M12 12l-6 6" className="ea-l"/></>,
  msg:<><path d="M4 5.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4.5 4v-4H6a2 2 0 0 1-2-2z" className="ea-f"/><path d="M8.5 10h.01M12 10h.01M15.5 10h.01" className="ea-l" style={{strokeWidth:2.4}}/></>,
  search:<><circle cx="10.5" cy="10.5" r="6.5" className="ea-f"/><path d="M15.5 15.5L20.5 20.5" className="ea-l"/></>,
  copy:<><rect x="8.5" y="8.5" width="12" height="12" rx="2.5" className="ea-f"/><path d="M15.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" className="ea-l"/></>
};
function EmptyArt({n,s=52}){const a=EMPTY_ART[n];if(!a)return null;return <svg className="ea" aria-hidden="true" width={s} height={s} viewBox="0 0 24 24">{a}</svg>}
// Crash screen: catches an error in one section so the rest of the app keeps working. Try again re-renders that section; Reload refreshes the page.
class Boundary extends React.Component{
  constructor(p){super(p);this.state={err:null}}
  static getDerivedStateFromError(err){return {err}}
  componentDidCatch(err){try{console.error('Stocker section error',err)}catch(e){}}
  render(){if(!this.state.err)return this.props.children;const full=this.props.full;
    return <div className={'crash'+(full?' full':'')} role="alert"><span className="tile red"><Icon n="alert" s={22}/></span><b style={{fontSize:18}}>Something went wrong</b><p className="muted">{full?'Stocker hit a problem loading this screen.':'This section did not load.'} Your account and trades are safe. Try again, or reload the page.</p>
      <div className="row" style={{justifyContent:'center',flexWrap:'wrap'}}>{!full&&<button className="btn pri sm" onClick={()=>this.setState({err:null})}>Try again</button>}<button className={'btn sm '+(full?'pri':'out')} onClick={()=>{try{location.reload()}catch(e){}}}>Reload</button><a className="btn sm out" href="/status">Check status</a></div></div>}
}
function Empty({icon='search',title,text,action,onAction,sec,onSec,compact}){return <div className={'empty'+(compact?' compact':'')}>{EMPTY_ART[icon]?<EmptyArt n={icon} s={compact?40:52}/>:<span className="tile blue"><Icon n={icon} s={22}/></span>}<b style={{fontSize:16}}>{title}</b><p className="muted">{text}</p>{(action||sec)&&<div className="row">{action&&<button className="btn pri sm" onClick={onAction}>{action}</button>}{sec&&<button className="btn out sm" onClick={onSec}>{sec}</button>}</div>}</div>}
function Sponsored(){const {go}=useS();const c=COMP.SPCX;return <div className="spons"><div className="col sp" style={{gap:6}}><div className="row"><span className="tag">Sponsored · sample slot</span><span className="tag info">Featured company</span></div><h2>SpaceX is up {pct((c.price/135-1)*100).replace('+','')} since its June IPO</h2><p className="muted">Priced at $135 on Jun 12, 2026. Read the showcase, analyst targets and forecast for @SPCX.</p>
  <div className="row" style={{marginTop:6}}><button className="btn sm pri" onClick={()=>go('terminal',{sym:'SPCX',tab:'Forecast'})}>View showcase</button><button className="btn sm out">Why am I seeing this?</button></div></div><CoLogo c={c} cls="lg"/></div>}
export {Boundary, Callout, ChartCard, CoCell, CoCellBase, CoinIco, EMPTY_ART, ERR_RX, Empty, EmptyArt, GEM_IMG, GemArt, GemIco, Hint, Notice, PM_ICON, PriceCell, RedDot, Sec, Sponsored, StatusBanner, WARN_RX, WarnIcon, WatchStar, isErr, isWarn, useOnline};
