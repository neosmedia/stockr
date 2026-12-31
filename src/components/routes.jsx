import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {COMP, FACTS, SYMS} from '../data/data';
import {cap, dir, pct, price} from '../lib/helpers';
import {CoLogo, P, Wordmark} from './icons';
import {plan} from './chat';
import {Terminal} from '../pages/pages';
import {up} from './shell';
// Real addresses for Terms, Privacy and every company: /terms, /privacy, /company/NVDA. Turned on by window.STOCKR_ROUTES (set in the Vite index.html).
// The build also writes a static copy of each page (see vite.config.js) so search engines and link previews see the right title and text.
const ROUTES=typeof window!=='undefined'&&!!window.STOCKR_ROUTES;
const parsePath=path=>{const p=((path||location.pathname).replace(/\/+$/,'')||'/');
  if(p==='/terms')return {t:'legal',doc:'terms'};if(p==='/privacy')return {t:'legal',doc:'privacy'};
  const m=p.match(/^\/company\/([A-Za-z0-9.-]+)$/);if(m){const sy=m[1].toUpperCase();return COMP[sy]?{t:'company',sym:sy}:{t:'missing'}}return null};
const pushPath=p=>{if(!ROUTES)return;try{if(location.pathname!==p)history.pushState(null,'',p)}catch(e){}};
const HOME_META=typeof document!=='undefined'?{title:document.title,desc:(document.querySelector('meta[name="description"]')||{}).content||''}:{title:'',desc:''};
const setPageMeta=(title,desc)=>{if(!ROUTES)return;const set=(q,a,v)=>{const el=document.querySelector(q);if(el)el.setAttribute(a,v)};const u=location.origin+(location.pathname==='/'?'/':location.pathname);
  document.title=title;set('meta[name="description"]','content',desc);set('meta[property="og:title"]','content',title);set('meta[property="og:description"]','content',desc);set('meta[name="twitter:title"]','content',title);set('meta[name="twitter:description"]','content',desc);set('link[rel="canonical"]','href',u);set('meta[property="og:url"]','content',u)};
const metaFor=r=>{if(!r)return {title:HOME_META.title,desc:HOME_META.desc};
  if(r.t==='legal')return r.doc==='terms'?{title:'Terms of Service | Stockr',desc:'The terms for using Stockr: simulated trading, community content, advertising and your account.'}:{title:'Privacy Policy | Stockr',desc:'What Stockr collects, how it is used and the choices you have. We collect as little as we can.'};
  if(r.t==='company'){const c=COMP[r.sym];return {title:c.name+' ('+c.ex+': '+r.sym+'): profile, due diligence and trading | Stockr',desc:c.name+' ('+r.sym+') on '+c.ex+'. '+(c.blurb||'')+' Research '+r.sym+' with agentic due diligence, compare it with other companies on one chart and practise trading on a simulated account.'}}
  return {title:'Page not found | Stockr',desc:'This page does not exist.'}};
function PublicCompany({sym,nav,onSignup,missing}){
  // Public company page, shown to visitors who are not signed in (signed-in people open the Terminal instead).
  const c=COMP[sym];const A=({to,children,cls})=><a href={to} className={cls} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();nav(to)}}>{children}</a>;
  useEffect(()=>{window.scrollTo(0,0)},[sym]);
  const head=<header className="pub-h"><a href="/" onClick={e=>{e.preventDefault();nav('/')}} aria-label="Stockr home" style={{color:'inherit',textDecoration:'none'}}><Wordmark size={24}/></a><span className="sp"/><nav aria-label="Legal pages" className="pub-nav row" style={{gap:6}}><A to="/terms">Terms</A><A to="/privacy">Privacy</A></nav><button className="btn sm pri" onClick={onSignup}>Sign up free</button></header>;
  const foot=<footer className="pub-foot">Stockr. Illustrative data. Not investment advice. <A to="/terms">Terms</A> · <A to="/privacy">Privacy</A></footer>;
  if(missing||!c)return <div className="pub">{head}<main className="pub-b" id="main"><h1>Page not found</h1><p className="muted" style={{marginTop:12}}>We could not find that page. Try one of these companies.</p><div className="pub-links" style={{marginTop:20}}>{SYMS.map(x=><A key={x} to={'/company/'+x}>{x}</A>)}</div></main>{foot}</div>;
  const f=FACTS[sym]||[];const rel=SYMS.filter(x=>x!==sym&&COMP[x].sector===c.sector).slice(0,8);const more=SYMS.filter(x=>x!==sym&&!rel.includes(x));
  const Y=c.ipo?null:c.Y.slice(-250);const up=Y?Y[Y.length-1]>=Y[0]:true;
  const W=900,H=220,mn=Y?Math.min(...Y):0,mx=Y?Math.max(...Y):1,sp=(mx-mn)||1;const pts=Y?Y.map((v,i)=>(i/(Y.length-1)*W).toFixed(1)+','+(H-4-(v-mn)/sp*(H-8)).toFixed(1)).join(' '):'';
  const stats=[['Exchange',c.ex],['Sector',c.sector],['Currency',c.ccy],['Market cap',c.mcap?cap(c.mcap):null],['P/E',c.pe?c.pe.toFixed(1):null],['Dividend yield',c.div?c.div.toFixed(2)+'%':null],['2026 change',c.ytd==null?null:pct(c.ytd)]].filter(x=>x[1]);
  const about=[['Website',f[0]&&<a href={f[0]} target="_blank" rel="noopener noreferrer nofollow">{String(f[0]).replace(/^https:\/\/(www\.)?/,'')}</a>],['Founded',f[1]],['Headquarters',f[2]],['Employees',f[3]&&Number(f[3]).toLocaleString()],['Industry',f[4]],['Leadership',c.ceo&&c.ceo+', CEO']].filter(x=>x[1]);
  return <div className="pub">{head}<main className="pub-b" id="main">
    <div className="row" style={{gap:16,alignItems:'center'}}><CoLogo c={c} cls="lg"/><div className="col" style={{gap:4}}><h1>{c.name} ({sym})</h1><p className="muted">{c.ex}:{sym} · {c.sector} · {c.ccy}</p></div></div>
    <p style={{fontSize:18,marginTop:20,maxWidth:680,lineHeight:1.5}}>{c.blurb}</p>
    <div className="row wrap" style={{gap:12,marginTop:24,alignItems:'baseline'}}><span className="num" style={{fontSize:36,fontWeight:700}}>{price(c)}</span>{c.chg!=null&&<span className={'num '+dir(c.chg)} style={{fontSize:18,fontWeight:600}}>{pct(c.chg)}</span>}<span className="muted" style={{fontSize:13}}>Illustrative data</span></div>
    {Y?<svg role="img" aria-label={sym+' price over the past year'} viewBox={'0 0 '+W+' '+H} preserveAspectRatio="none" style={{display:'block',width:'100%',height:220,marginTop:12}}><polyline points={pts} fill="none" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" style={{stroke:up?'var(--pos)':'var(--neg)'}}/></svg>:<p className="muted" style={{marginTop:12}}>Recently listed. A price history will appear as it builds.</p>}
    <h2>Key facts</h2><div className="pub-grid">{stats.map(([k,v])=><div key={k} className="card flat stat"><span className="k">{k}</span><span className="v" style={{fontSize:18,fontWeight:600}}>{v}</span></div>)}</div>
    {about.length>0&&<><h2>About {c.name}</h2><dl style={{display:'grid',gridTemplateColumns:'max-content 1fr',gap:'8px 24px'}}>{about.map(([k,v])=><React.Fragment key={k}><dt className="muted">{k}</dt><dd>{v}</dd></React.Fragment>)}</dl></>}
    <h2>Research {sym} with the Stockr agent</h2><ul style={{lineHeight:1.8,paddingLeft:20}}><li>Run due diligence on {sym}: business, balance sheet, dividends and last earnings</li><li>Compare {sym} with another company on one chart</li><li>See key levels, valuation against its sector and a sizing plan for a trade</li><li>Practise buying and selling {sym} on a $1,000 simulated account</li></ul>
    <div className="pub-cta"><div className="col sp" style={{gap:4,minWidth:220}}><b style={{fontSize:18}}>Follow {sym} and trade it on a simulated account</b><span className="muted">Free to join. No password to remember.</span></div><button className="btn lg pri" onClick={onSignup}>Create your free account</button></div>
    {rel.length>0&&<><h2>More in {c.sector}</h2><div className="pub-links">{rel.map(x=><A key={x} to={'/company/'+x}>{x}<span className="muted" style={{fontWeight:400}}>{COMP[x].name}</span></A>)}</div></>}
    <h2>All companies</h2><div className="pub-links">{more.map(x=><A key={x} to={'/company/'+x}>{x}</A>)}</div>
  </main>{foot}</div>}
export {HOME_META, PublicCompany, ROUTES, metaFor, parsePath, pushPath, setPageMeta};
