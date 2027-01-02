import React,{useState,useEffect} from 'react';
import {COMP, FACTS, SYMS, UMAP} from '../data/data';
import {LEAGUES, cap, dir, pct, price, rp, winningTrades} from '../lib/helpers';
import {Avatar, CoLogo, Loader, Wordmark} from './icons';
import {useS} from '../lib/context';
import {SiteFooter} from '../lib/lazy';
import {LeagueBadge, StreakFlame, leagueFor, streakFor} from './league';
import {up} from './shell';
import {AUTH} from '../lib/auth';
import {QSTAT} from '../lib/quotes';
// Real addresses for Terms, Privacy and every company: /terms, /privacy, /company/NVDA. Turned on by window.STOCKR_ROUTES (set in the Vite index.html).
// The build also writes a static copy of each page (see vite.config.js) so search engines and link previews see the right title and text.
const ROUTES=typeof window!=='undefined'&&!!window.STOCKR_ROUTES;
const parsePath=path=>{const p=((path||location.pathname).replace(/\/+$/,'')||'/');
  if(p==='/terms')return {t:'legal',doc:'terms'};if(p==='/privacy')return {t:'legal',doc:'privacy'};if(p==='/about'||p==='/careers'||p==='/contact')return {t:'legal',doc:p.slice(1)};
  const rm=p.match(/^\/r\/([A-Za-z0-9]{4,12})$/);if(rm)return {t:'ref',code:rm[1].toLowerCase()};
  if(p==='/challenge')return {t:'challenge'};if(p==='/status')return {t:'status'};
  const um=p.match(/^\/u\/([A-Za-z0-9_]{3,20})$/);if(um)return {t:'user',handle:um[1].toLowerCase()};
  const m=p.match(/^\/company\/([A-Za-z0-9.-]+)$/);if(m){const sy=m[1].toUpperCase();return COMP[sy]?{t:'company',sym:sy}:{t:'missing',sym:sy}}
  if(p==='/'||p==='/index.html')return null;
  return {t:'notfound',path:p}};
const pushPath=p=>{if(!ROUTES)return;try{if(location.pathname!==p)history.pushState(null,'',p)}catch(e){}};
const HOME_META=typeof document!=='undefined'?{title:document.title,desc:(document.querySelector('meta[name="description"]')||{}).content||''}:{title:'',desc:''};
const setPageMeta=(title,desc)=>{if(!ROUTES)return;const set=(q,a,v)=>{const el=document.querySelector(q);if(el)el.setAttribute(a,v)};const u=location.origin+(location.pathname==='/'?'/':location.pathname);
  document.title=title;set('meta[name="description"]','content',desc);set('meta[property="og:title"]','content',title);set('meta[property="og:description"]','content',desc);set('meta[name="twitter:title"]','content',title);set('meta[name="twitter:description"]','content',desc);set('link[rel="canonical"]','href',u);set('meta[property="og:url"]','content',u)};
const CO_META={about:{title:'About Stocker | Every market, around the clock',desc:'Stocker is a 24-hour trading terminal with an AI research agent and a community of investors. Founded in 2026, with a small team in Vancouver and London.'},careers:{title:'Careers | Stocker',desc:'Stocker is a small team of three in Vancouver and London. Open roles are coming soon.'},contact:{title:'Contact | Stocker',desc:'Get in touch with the Stocker team about partnerships, advertising, press or support.'}};
const metaFor=r=>{if(!r)return {title:HOME_META.title,desc:HOME_META.desc};
  if(r.t==='status')return {title:'Status | Stocker',desc:'Live status of Stocker services.'};
  if(r.t==='notfound')return {title:'Page not found | Stocker',desc:'This page does not exist. Head back to Stocker.'};
  if(r.t==='legal'&&CO_META[r.doc])return CO_META[r.doc];
  if(r.t==='legal')return r.doc==='terms'?{title:'Terms of Service | Stocker',desc:'The terms for using Stocker: simulated trading, community content, advertising and your account.'}:{title:'Privacy Policy | Stocker',desc:'What Stocker collects, how it is used and the choices you have. We collect as little as we can.'};
  if(r.t==='company'){const c=COMP[r.sym];return {title:c.name+' ('+c.ex+': '+r.sym+'): profile, due diligence and trading | Stocker',desc:c.name+' ('+r.sym+') on '+c.ex+'. '+(c.blurb||'')+' Research '+r.sym+' with agentic due diligence, compare it with other companies on one chart and practice trading on a practice account.'}}
  if(r.t==='challenge')return {title:'Paper Trading Challenge No. 1: $5,000 AI vs Human | Stocker',desc:'A free weekly paper-trading challenge. Start every week with $5,000 in play money and try to beat eight Stocker AI agents. Week 1 opens January 1, 2027.'};
  if(r.t==='user'){const u=UMAP[r.handle];return u?{title:'@'+u.handle+' on Stocker: rank, league and trading history',desc:(u.name||'@'+u.handle)+' (@'+u.handle+') is ranked #'+u.rank+' on the Stocker leaderboard. See their league, win rate and best trade, then follow them or copy their trades.'}:{title:'@'+r.handle+' on Stocker',desc:'Public profile on Stocker: trading leagues, leaderboard rank and copy trades.'}}
  return {title:'Page not found | Stocker',desc:'This page does not exist.'}};
function PublicProfile({handle,nav,onSignup,onLogin,onApp}){
  // Public trader page at /u/username for visitors who are not signed in. Prototype traders come from the leaderboard data; real accounts come from the public_profile database function (only fields the person made public).
  const known=UMAP[handle];const [live,setLive]=useState(undefined);
  useEffect(()=>{window.scrollTo(0,0);setLive(undefined);if(!known)AUTH.publicProfile(handle).then(r=>setLive(r||null))},[handle]);
  const head=<header className="pub-h"><a href="/" onClick={e=>{e.preventDefault();nav('/')}} aria-label="Stocker home" style={{color:'inherit',textDecoration:'none'}}><Wordmark size={24}/></a><span className="sp"/><button className="btn sm out" onClick={onLogin}>Log in</button><button className="btn sm go" onClick={onSignup}>Sign up free</button></header>;
  const foot=<SiteFooter nav={nav} onSignup={onSignup} onLogin={onLogin} onApp={onApp||onSignup}/>;
  const u=known||(live&&{handle:live.handle,name:live.name||'',sid:live.sid,bio:live.bio||'',hue:live.hue==null?2:live.hue,photo:live.avatar_url||'',streak:live.streak,best:live.best_streak,real:true});
  if(!known&&live===undefined)return <div className="pub">{head}<main className="pub-b" id="main"><p className="loading-line" role="status"><Loader/>Loading profile…</p></main>{foot}</div>;
  if(!u)return <div className="pub">{head}<main className="pub-b" id="main"><h1>Profile not found</h1><p className="muted" style={{marginTop:12}}>There is no public profile for @{handle}. The person may have made it private.</p><div className="pub-cta"><div className="col sp" style={{gap:4}}><b style={{fontSize:18}}>Claim your username</b><span className="muted">Free to join. Start with $5k in play money.</span></div><button className="btn lg go" onClick={onSignup}>Create your free account</button></div></main>{foot}</div>;
  const li=u.real?null:leagueFor(u,false);const L=li==null?null:LEAGUES[li];const best=u.real?null:winningTrades(u)[0];const st=u.real?{n:u.streak||0,best:u.best||0}:streakFor(u,false);
  const stats=u.real?[['Stocker ID',u.sid],['Current streak',st.n+' day'+(st.n===1?'':'s')],['Best streak',st.best+' day'+(st.best===1?'':'s')]]:[['Rank','#'+u.rank],['League',L.n],['Return',rp(u.ret)],['Win rate',u.win+'%'],['Best trade',best?rp(best.plPct)+' '+best.sym:'None yet'],['Risk',u.risk+'/10'],['Followers',u.fol.toLocaleString()],['Copiers',u.cop.toLocaleString()],['Streak',st.n+' days'],['Stocker ID',u.sid]];
  return <div className="pub">{head}<main className="pub-b" id="main">
    <div className="row" style={{gap:16,alignItems:'center'}}><Avatar u={u} s={72}/><div className="col" style={{gap:4}}><h1>@{u.handle}</h1><p className="muted">{u.name}{u.founder?' · Founder':''}</p></div>{L&&<span className="sp"/>}{L&&<span className="row" style={{gap:8}}><LeagueBadge i={li} s={40}/><b>{L.n} league</b></span>}</div>
    {u.bio&&<p style={{fontSize:18,marginTop:20,maxWidth:680,lineHeight:1.5}}>{u.bio}</p>}
    <h2>Trading record</h2><div className="pub-grid">{stats.map(([k,v])=><div key={k} className="card flat stat"><span className="k" style={/streak/i.test(k)?{display:'inline-flex',alignItems:'center',gap:6}:undefined}>{/streak/i.test(k)&&<StreakFlame s={15}/>}{k}</span><span className="v num" style={{fontSize:18,fontWeight:600}}>{v}</span></div>)}</div>
    <p className="muted" style={{fontSize:12,marginTop:10}}>Results use a play-money account. Not investment advice.</p>
    <div className="pub-cta"><div className="col sp" style={{gap:4,minWidth:220}}><b style={{fontSize:18}}>Follow @{u.handle} and see their trades</b><span className="muted">Free to join. Start with $5k in play money.</span></div><button className="btn lg go" onClick={onSignup}>Sign up to follow</button></div>
  </main>{foot}</div>}
// Fun 404. Shown for any address the app does not know, for signed-in and signed-out visitors alike.
function NotFound({nav,path,onSignup,onLogin}){const S=useS();
  useEffect(()=>{window.scrollTo(0,0);let m=document.querySelector('meta[name="robots"]');const old=m&&m.content;if(m)m.content='noindex, follow';return()=>{if(m&&old)m.content=old}},[]);
  const A=({to,children})=><a href={to} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();nav(to)}}>{children}</a>;
  const picks=['NVDA','AAPL','MSFT','MCD'].filter(x=>COMP[x]);
  return <div className="pub"><header className="pub-h"><a href="/" onClick={e=>{e.preventDefault();nav('/')}} aria-label="Stocker home" style={{color:'inherit',textDecoration:'none'}}><Wordmark size={24}/></a><span className="sp"/></header>
    <main className="pub-b nf" id="main">
      <svg className="nf-chart" viewBox="0 0 520 190" role="img" aria-label="A chart that drops to zero">
        <g stroke="var(--line)" strokeWidth="1"><path d="M0 40H520M0 95H520M0 150H520"/></g>
        <path className="nf-line" pathLength="1" d="M8 120 L60 98 L104 112 L160 64 L214 82 L268 30 L322 52 L372 22 L420 70 L452 150 L470 176 L512 176" fill="none" stroke="var(--neg)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
        <circle className="nf-dot" cx="512" cy="176" r="6" fill="var(--neg)"/>
      </svg>
      <div className="nf-tick mono"><b>404</b><span>PAGE</span><span className="neg">-100.00%</span><span className="muted">Delisted</span></div>
      <svg className="nf-warn" aria-hidden="true" width="56" height="56" viewBox="0 0 24 24"><path d="M12 3.6 21.3 19.6H2.7z" className="ea-f ea-o"/><path d="M12 9.6v4.4" className="ea-l ea-ol"/><path d="M12 17h.01" className="ea-l ea-ol" style={{strokeWidth:2.4}}/></svg>
      <h1>Ooops. This page has been delisted.</h1>
      <p className="muted nf-p">The link may be old or mistyped{path?': ':'. '}{path&&<code>{path.length>40?path.slice(0,40)+'...':path}</code>}{path?'. ':''}Here is where to go next.</p>
      <div className="row wrap" style={{gap:10,marginTop:22}}>{S.dailyReady&&<button className="btn go" onClick={()=>{S.claimDaily();nav('/')}}>Daily claim</button>}<button className="btn pri" onClick={()=>nav('/')}>Home</button><button className="btn out" onClick={()=>nav('/challenge')}>See the challenge</button></div>
      <div className="nf-sub muted">Or look up a company</div>
      <div className="pub-links">{picks.map(x=><A key={x} to={'/company/'+x}>{x}</A>)}</div>
    </main><SiteFooter nav={nav} onSignup={onSignup||(()=>nav('/'))} onLogin={onLogin||(()=>nav('/'))} onApp={onSignup||(()=>nav('/'))}/></div>}
// Status page (/status): checks run from the visitor's browser, so it shows what they can reach right now.
function StatusPage({nav,onSignup,onLogin}){
  const cfg=(typeof window!=='undefined'&&window.STOCKR_CONFIG)||{};const base=/^https?:/.test(cfg.supabaseUrl||'')?cfg.supabaseUrl.replace(/\/+$/,''):'';const key=cfg.supabaseAnonKey||'';
  const [rows,setRows]=useState(null);const [at,setAt]=useState(null);
  const A=({to,children})=><a href={to} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();nav(to)}}>{children}</a>;
  const ping=async(path,opt)=>{const c=new AbortController();const t=setTimeout(()=>c.abort(),6000);const t0=Date.now();try{const r=await fetch(base+path,{signal:c.signal,headers:{apikey:key,Authorization:'Bearer '+key},...(opt||{})});return {ok:r.status<500,ms:Date.now()-t0,code:r.status}}catch(e){return {ok:false,ms:Date.now()-t0,code:0}}finally{clearTimeout(t)}};
  const run=async()=>{setRows(null);
    const demo=!base;const px=(label,note,r)=>({label,note,st:r==null?'na':r.ok?(r.ms>2500?'slow':'ok'):'down',ms:r&&r.ok?r.ms:null});
    const [a,d,q]=demo?[null,null,null]:await Promise.all([ping('/auth/v1/health'),ping('/rest/v1/'),ping('/functions/v1/quotes?symbols=AAPL')]);
    const live=QSTAT.mode==='live'&&QSTAT.at&&Date.now()-QSTAT.at<120000;
    setRows([
      {label:'Website',note:'This page loaded',st:'ok'},
      {label:'Live prices',note:QSTAT.mode==='live'?'Quotes are updating':QSTAT.mode==='snapshot'?'Showing the last snapshot':'Showing sample prices',st:live?'ok':QSTAT.mode==='snapshot'?'slow':demo?'na':'slow'},
      px('Sign-in and accounts',demo?'Demo mode, not connected':'',a),px('Database',demo?'Demo mode, not connected':'',d),px('Quotes service',demo?'Demo mode, not connected':'',q)]);
    setAt(new Date())};
  useEffect(()=>{window.scrollTo(0,0);run();let m=document.querySelector('meta[name="robots"]');const old=m&&m.content;if(m)m.content='noindex, follow';return()=>{if(m&&old)m.content=old}},[]);
  const bad=rows&&rows.some(r=>r.st==='down'),slow=rows&&rows.some(r=>r.st==='slow');
  const word={ok:'Operational',slow:'Slow or delayed',down:'Not responding',na:'Not connected'};
  return <div className="pub"><header className="pub-h"><a href="/" onClick={e=>{e.preventDefault();nav('/')}} aria-label="Stocker home" style={{color:'inherit',textDecoration:'none'}}><Wordmark size={24}/></a><span className="sp"/></header>
    <main className="pub-b" id="main" style={{maxWidth:680}}>
      <h1>Stocker status</h1>
      <div className={'st-banner '+(!rows?'':bad?'down':slow?'slow':'ok')} role="status" aria-live="polite">{!rows?'Checking...':bad?'Some services are not responding':slow?'Some services are slow':rows.some(r=>r.st==='na')?'Demo mode: services are not connected':'All systems operational'}</div>
      <ul className="st-l">{(rows||[1,2,3,4,5]).map((r,i)=>r===i+1?<li key={i}><i className="sk" style={{width:'100%',height:18}}/></li>:<li key={r.label}><span className={'st-d '+r.st} aria-hidden="true"/><span className="sp"><b>{r.label}</b>{r.note&&<span className="muted" style={{display:'block',fontSize:12}}>{r.note}</span>}</span><span className="muted" style={{fontSize:13}}>{word[r.st]}{r.ms!=null?' · '+r.ms+' ms':''}</span></li>)}</ul>
      <div className="row wrap" style={{gap:10,marginTop:18,alignItems:'center'}}><button className="btn out sm" onClick={run}>Refresh</button><span className="muted" style={{fontSize:12}}>{at?'Checked from your browser at '+at.toLocaleTimeString():''}</span></div>
      <p className="muted" style={{fontSize:13,marginTop:18,lineHeight:1.5}}>These checks run from your browser, so a problem on your network can also show here. Something still wrong? <A to="/contact">Contact us</A>.</p>
    </main><SiteFooter nav={nav} onSignup={onSignup||(()=>nav('/'))} onLogin={onLogin||(()=>nav('/'))} onApp={onSignup||(()=>nav('/'))}/></div>}
function PublicCompany({sym,nav,onSignup,onLogin,onApp,missing}){
  // Public company page, shown to visitors who are not signed in (signed-in people open the Terminal instead).
  const c=COMP[sym];const A=({to,children,cls})=><a href={to} className={cls} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();nav(to)}}>{children}</a>;
  useEffect(()=>{window.scrollTo(0,0)},[sym]);
  const head=<header className="pub-h"><a href="/" onClick={e=>{e.preventDefault();nav('/')}} aria-label="Stocker home" style={{color:'inherit',textDecoration:'none'}}><Wordmark size={24}/></a><span className="sp"/><nav aria-label="Legal pages" className="pub-nav row" style={{gap:6}}><A to="/terms">Terms</A><A to="/privacy">Privacy</A></nav><button className="btn sm go" onClick={onSignup}>Sign up free</button></header>;
  const foot=<SiteFooter nav={nav} onSignup={onSignup} onLogin={onLogin} onApp={onApp||onSignup}/>;
  if(missing||!c)return <div className="pub">{head}<main className="pub-b" id="main"><h1>Page not found</h1><p className="muted" style={{marginTop:12}}>We could not find that page. Try one of these companies.</p><div className="pub-links" style={{marginTop:20}}>{SYMS.map(x=><A key={x} to={'/company/'+x}>{x}</A>)}</div></main>{foot}</div>;
  const f=FACTS[sym]||[];const rel=SYMS.filter(x=>x!==sym&&COMP[x].sector===c.sector).slice(0,8);const more=SYMS.filter(x=>x!==sym&&!rel.includes(x));
  const Y=c.ipo?null:c.Y.slice(-250);const up=Y?Y[Y.length-1]>=Y[0]:true;
  const W=900,H=220,mn=Y?Math.min(...Y):0,mx=Y?Math.max(...Y):1,sp=(mx-mn)||1;const pts=Y?Y.map((v,i)=>(i/(Y.length-1)*W).toFixed(1)+','+(H-4-(v-mn)/sp*(H-8)).toFixed(1)).join(' '):'';
  const stats=[['Exchange',c.ex],['Sector',c.sector],['Currency',c.ccy],[c.etf?'AUM':'Market cap',c.mcap?cap(c.mcap):null],['P/E',c.pe?c.pe.toFixed(1):null],['Dividend yield',c.div?c.div.toFixed(2)+'%':null],['2026 change',c.ytd==null?null:pct(c.ytd)]].filter(x=>x[1]);
  const about=[['Website',f[0]&&<a href={f[0]} target="_blank" rel="noopener noreferrer nofollow">{String(f[0]).replace(/^https:\/\/(www\.)?/,'')}</a>],['Founded',f[1]],['Headquarters',f[2]],['Employees',f[3]&&Number(f[3]).toLocaleString()],['Industry',f[4]],['Leadership',c.ceo&&c.ceo+', CEO']].filter(x=>x[1]);
  return <div className="pub">{head}<main className="pub-b" id="main">
    <div className="row" style={{gap:16,alignItems:'center'}}><CoLogo c={c} cls="lg"/><div className="col" style={{gap:4}}><h1>{c.name} ({sym})</h1><p className="muted">{c.ex}:{sym} · {c.sector} · {c.ccy}</p></div></div>
    <p style={{fontSize:18,marginTop:20,maxWidth:680,lineHeight:1.5}}>{c.blurb}</p>
    <div className="row wrap" style={{gap:12,marginTop:24,alignItems:'baseline'}}><span className="num" style={{fontSize:36,fontWeight:700}}>{price(c)}</span>{c.chg!=null&&<span className={'num '+dir(c.chg)} style={{fontSize:18,fontWeight:600}}>{pct(c.chg)}</span>}<span className="muted" style={{fontSize:13}}>Illustrative data</span></div>
    {Y?<svg role="img" aria-label={sym+' price over the past year'} viewBox={'0 0 '+W+' '+H} preserveAspectRatio="none" style={{display:'block',width:'100%',height:220,marginTop:12}}><polyline points={pts} fill="none" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" style={{stroke:up?'var(--pos)':'var(--neg)'}}/></svg>:<p className="muted" style={{marginTop:12}}>Recently listed. A price history will appear as it builds.</p>}
    <h2>Key facts</h2><div className="pub-grid">{stats.map(([k,v])=><div key={k} className="card flat stat"><span className="k" style={/streak/i.test(k)?{display:'inline-flex',alignItems:'center',gap:6}:undefined}>{/streak/i.test(k)&&<StreakFlame s={15}/>}{k}</span><span className="v" style={{fontSize:18,fontWeight:600}}>{v}</span></div>)}</div>
    {about.length>0&&<><h2>About {c.name}</h2><dl style={{display:'grid',gridTemplateColumns:'max-content 1fr',gap:'8px 24px'}}>{about.map(([k,v])=><React.Fragment key={k}><dt className="muted">{k}</dt><dd>{v}</dd></React.Fragment>)}</dl></>}
    <h2>Research {sym} with the Stocker agent</h2><ul style={{lineHeight:1.8,paddingLeft:20}}><li>Run due diligence on {sym}: business, balance sheet, dividends and last earnings</li><li>Compare {sym} with another company on one chart</li><li>See key levels, valuation against its sector and a sizing plan for a trade</li><li>Practise buying and selling {sym} on a $5,000 practice account</li></ul>
    <div className="pub-cta"><div className="col sp" style={{gap:4,minWidth:220}}><b style={{fontSize:18}}>Try {sym} with $5,000 in play money</b><span className="muted">Free to join. No card, no password to remember.</span></div><button className="btn lg go" onClick={onSignup}>Create your free account</button></div>
    {rel.length>0&&<><h2>More in {c.sector}</h2><div className="pub-links">{rel.map(x=><A key={x} to={'/company/'+x}>{x}<span className="muted" style={{fontWeight:400}}>{COMP[x].name}</span></A>)}</div></>}
    <h2>All companies</h2><div className="pub-links">{more.map(x=><A key={x} to={'/company/'+x}>{x}</A>)}</div>
  </main>{foot}</div>}
export {CO_META, HOME_META, NotFound, PublicCompany, PublicProfile, ROUTES, StatusPage, metaFor, parsePath, pushPath, setPageMeta};
