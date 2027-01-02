import React,{useState,useEffect,useRef} from 'react';
import {preloadAll} from './lib/lazy';
import {COMP, DISP, FX, POSTS, SYM, SYMS, mulberry} from './data/data';
import {LEAGUES, SIM_START, cap, dir, dv, fmt, installMono, leagueOf, pct, pe1, price, rp, usd} from './lib/helpers';
import {Icon, Wordmark} from './components/icons';
import {Ctx, SITE} from './lib/context';
import {Chat, planSmart} from './components/chat';
import {LegalPage, SiteFooter} from './lib/lazy';
import {APP_TITLE, NotFound, PublicCompany, PublicProfile, ROUTES, StatusPage, metaFor, parsePath, pushPath, routeToPath, setPageMeta} from './components/routes';
import {SHIELD} from './components/shield';
import {StatusBanner, WarnIcon, isErr, isWarn, useOnline} from './components/ui';
import {GEMS_PER_LEVEL, GEM_TIERS, challengeWeek, reviewYear, seasonAt} from './components/challengecore';
import {ChallengePage, PublicChallenge} from './lib/lazy';
import {LeagueBadge, applyTrades, leagueFor} from './components/league';
import {TOUR_STEPS, Tour, TourOffer, tourMark} from './components/tour';
import {useSocial} from './components/network';
import {GuestBar, HomePanel, Hub, Markets, Portfolio, Profile, Terminal, Trending, Watchlist} from './lib/lazy';
import {Modals, PREFS, ScreensMenu, Settings, Sidebar, Tape, TopBar, useTouchGestures} from './components/shell';
import {AUTH, blankMe, clearDemoMe, loadDemoMe, rowToMe, saveDemoMe} from './lib/auth';
import {Onboarding} from './pages/onboarding';
import {QSTAT, REMOTE, ensureCompany, useQuoteFeed} from './lib/quotes';
// Feature switches. In production these live in the database (feature_flags, per-user overrides in user_flags). real_funds stays off until a brokerage partner is live.
const FLAG_DEFAULTS={paper_money:true,weekly_reload:true,leagues:true,streaks:true,league_webhooks:true,real_funds:false};
// Feature flags, read once per signed-in session. Real accounts load them from the database (my_flags); the prototype starts from FLAG_DEFAULTS
// and lets you flip them in Settings. Returns the raw flags plus the derived switches the screens use:
//   paper     paper money is available AND this person has not turned it off
//   gemsOn    new gems are awarded to this person (needs paper money and leagues). Gem counts themselves are always shown: there is no gems flag.
//   reloadOn  the weekly $5,000 reload is available to this person
function useFeatureFlags(stage){
  const [flags,setFlags]=useState(FLAG_DEFAULTS);const [paperOn,setPaperOn]=useState(true);const [realStatus,setRealStatus]=useState('none');
  useEffect(()=>{if(!AUTH.live||stage!=='app')return;AUTH.myFlags().then(r=>{if(!r)return;setFlags(f=>({...f,...r.flags}));if(r.me){setPaperOn(r.me.paper_money_on!==false);setRealStatus(r.me.real_funds_status||'none')}})},[stage]);
  const paper=!!flags.paper_money&&paperOn;
  return {flags,setFlag:(k,v)=>setFlags(f=>({...f,[k]:v})),paperOn,setPaperOn,realStatus,setRealStatus,paper,gemsOn:paper&&!!flags.leagues,reloadOn:paper&&!!flags.weekly_reload}}
// Toast. On a level-up it carries the new league: its badge, a ring in the league colour and a short colour glow.
function ToastBox({m,lg,onHold,onRelease,onClose}){const L=lg==null?null:LEAGUES[lg];
  const w=!L&&isWarn(m);return <div key={m} className={'toast'+(L?' lg':'')+(w?' warn':'')+(w&&isErr(m)?' err':'')+(!L&&!w?' ok':'')} role={w?'alert':'status'} aria-live={w?'assertive':'polite'} style={L?{'--tc':L.col}:undefined} onMouseEnter={onHold} onMouseLeave={onRelease}>{L?<span className="tb"><LeagueBadge i={lg} s={26}/></span>:<span className="ai">{w?<WarnIcon s={18}/>:<Icon n="check" s={16}/>}</span>}<span className="tm">{m}</span><button className="tx" onClick={onClose} aria-label="Dismiss"><Icon n="x" s={14}/></button></div>}
function App(){
  useEffect(()=>{installMono()},[]);
  const first=useRef(undefined);if(first.current===undefined)first.current=(ROUTES&&parsePath())||null;
  if(first.current&&first.current.t==='ref'){try{localStorage.setItem('stocker.ref',first.current.code)}catch(e){}try{history.replaceState(null,'','/')}catch(e){}first.current=null}   // a referral link: remember who sent them, then show the normal sign-up page   // the page the address asked for
  const [legal,setLegalRaw]=useState(first.current&&first.current.t==='legal'?first.current.doc:null);   // 'terms' | 'privacy' | null: full-page legal view over everything
  const [pub,setPub]=useState(first.current&&(first.current.t==='company'||first.current.t==='missing'||first.current.t==='user'||first.current.t==='challenge'||first.current.t==='notfound'||first.current.t==='status')?first.current:null);   // public company page for visitors who are not signed in
  useEffect(()=>{if(pub&&pub.t==='missing'&&pub.sym&&REMOTE){let dead=false;ensureCompany(pub.sym).then(c=>{if(!dead&&c)setPub({t:'company',sym:pub.sym})});return()=>{dead=true}}},[pub&&pub.t,pub&&pub.sym]);
  const applyRoute=rt=>{setLegalRaw(rt&&rt.t==='legal'?rt.doc:null);setPub(rt&&(rt.t==='company'||rt.t==='missing'||rt.t==='user'||rt.t==='challenge'||rt.t==='notfound'||rt.t==='status')?rt:null)};
  const nav=p=>{pushPath(p);applyRoute(parsePath(p))};
  const setLegal=d=>nav(d?'/'+d:'/');
  useEffect(()=>{if(!ROUTES)return;const on=()=>applyRoute(parsePath());window.addEventListener('popstate',on);return()=>window.removeEventListener('popstate',on)},[]);
  useEffect(()=>{const m=metaFor(legal?{t:'legal',doc:legal}:pub);setPageMeta(m.title,m.desc)},[legal,pub]);
  const demoMe=useRef(AUTH.live?null:loadDemoMe());   // demo build: a returning visitor on this device goes straight to the app
  const initApp=useRef(ROUTES&&first.current&&first.current.t==='app'?first.current.route:null);   // a deep link like /portfolio: open it once signed in
  const [stage,setStage]=useState(demoMe.current?'app':'onb');const [onbStep,setOnbStep]=useState(0);const [booting,setBooting]=useState(AUTH.live);
  const [theme,setThemeS]=useState(()=>{try{return document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){return 'light'}});
  const setTheme=t=>{setThemeS(t);document.documentElement.dataset.theme=t};
  useEffect(()=>{document.documentElement.dataset.theme=theme},[]);
  const [me,setMe]=useState(()=>demoMe.current?{...blankMe(),...demoMe.current}:blankMe());
  useEffect(()=>{if(!AUTH.live&&stage==='app'&&me.handle)saveDemoMe(me)},[stage,me]);
  const [premium,setPremium]=useState(false);
  // Live mode: restore the session on load, route returning users to the app and new users to the profile step
  const openInit=()=>{const r=initApp.current;initApp.current=null;if(r){setRoute(r);setMode(r.page==='home'?'agent':'panel')}else setRoute({page:'home'})};
  const routeAuth=async()=>{const ss=await AUTH.session();if(!ss){setBooting(false);return}AUTH.claimReferral();const p=await AUTH.profile();
    if(p&&p.onboarded){const m0=rowToMe(p,ss.user);setMe(m0);if(m0.photo&&p.avatar_url==null)AUTH.save(null,{avatar_url:m0.photo});AUTH.subscription().then(b=>setPremium(b.active));
      if(/ad=paid/.test(location.search)){history.replaceState(null,'',location.pathname);toast('Payment received. We\u2019ll review your ad within 2 business days')}
      if(/checkout=success/.test(location.search)){history.replaceState(null,'',location.pathname);toast('Payment received. Activating Premium…');let n=0;const iv=setInterval(async()=>{const b=await AUTH.subscription();if(b.active){setPremium(true);toast('Premium is active');clearInterval(iv)}else if(++n>=8)clearInterval(iv)},2000)}  // webhook can lag a few seconds
      AUTH.touchStreak().then(t=>t&&setMe(m=>({...m,streak:t.streak,best:t.best})));setStage('app');openInit()}else{setMe(rowToMe(p,ss.user));const back=/checkout=success/.test(location.search)&&p&&p.handle;if(back){history.replaceState(null,'',location.pathname);setPremium(true)}setOnbStep(back?4:1);setStage('onb')}   // returning from Stripe mid-onboarding lands on the last step
    setBooting(false)};
  useEffect(()=>{if(!AUTH.live)return;routeAuth();return AUTH.onSignedOut(()=>{setMe(blankMe());setPremium(false);setOnbStep(0);setStage('onb')})},[]);
  const [guest,setGuest]=useState(false);
  const logout=async()=>{await AUTH.signOut();clearDemoMe();setGuest(false);setMe(blankMe());setPremium(false);setOnbStep(0);setStage('onb')};
  const [route,setRoute]=useState(()=>(demoMe.current&&initApp.current)||{page:'home'});const [mode,setMode]=useState(()=>demoMe.current&&initApp.current&&initApp.current.page!=='home'?'panel':'agent');const [dockSide,setDockSideRaw]=useState(()=>{try{return localStorage.getItem('stocker.dockside')==='right'?'right':'left'}catch(e){return 'left'}});const setDockSide=v=>{setDockSideRaw(v);try{localStorage.setItem('stocker.dockside',v)}catch(e){}};const [dock,setDock]=useState(false);const [collapsed,setCollapsed]=useState(false);
  const [ccyMode,setCcyModeS]=useState(()=>{try{const v=localStorage.getItem('stocker.ccy');return v&&(v==='auto'||FX[v])?v:'auto'}catch(e){return 'auto'}});const setCcyMode=v=>{setCcyModeS(v);try{localStorage.setItem('stocker.ccy',v)}catch(e){}};const [ccyCtx,setCcyCtx]=useState('USD');
  const dispCcy=ccyMode==='auto'?(FX[ccyCtx]?ccyCtx:'USD'):ccyMode;DISP.code=dispCcy;   // read by mny() during this render
  const [sub,setSub]=useState(()=>(demoMe.current&&initApp.current&&initApp.current.sub)||'Stocks');const [hubTab,setHubTab]=useState(()=>(demoMe.current&&initApp.current&&initApp.current.tab&&initApp.current.page==='hub'&&initApp.current.tab)||'Feed');
  const [watch,setWatch]=useState(['NVDA','MCD','ANT','SPCX']);const [fav,setFav]=useState(['MCD','NVDA','ANT','SPCX']);const [following,setFollowing]=useState(['tyler_ltd']);
  // Keep the address bar in step with the screen, and follow back/forward
  useEffect(()=>{if(!ROUTES||stage!=='app'||pub||legal)return;const full=routeToPath(route);try{if(location.pathname+location.search!==full)history.pushState(null,'',full)}catch(e){}document.title=(route.page==='terminal'&&route.sym?route.sym+' | ':'')+(route.page==='terminal'?'Terminal':APP_TITLE[route.page]||'Stocker')+' | Stocker'},[route,stage,pub,legal]);
  useEffect(()=>{if(!ROUTES)return;const on=()=>{const r=parsePath();if(stage!=='app')return;const a=r===null?{page:'home'}:r.t==='app'?r.route:null;if(!a)return;setRoute(a);setMode(a.page==='home'?'agent':'panel');if(a.page==='hub'&&a.tab)setHubTab(a.tab);if(a.page==='markets')setSub(a.sub||'Stocks')};window.addEventListener('popstate',on);return()=>window.removeEventListener('popstate',on)},[stage]);
  const [holdings,setHoldings]=useState({});const [cash,setCash]=useState(SIM_START);const [realPL,setRealPL]=useState(0);const [acct,setAcct]=useState('sim');  // $5,000 practice account; realPL = profit and loss from closed trades, in USD
  const simRet=+(realPL/SIM_START*100).toFixed(2);const [tick,setTick]=useState(0);
  useQuoteFeed([route&&route.sym,...watch,...fav].filter(Boolean),()=>setTick(t=>t+1));
  // Prototype only: quotes are static, so this moves every price so a demo trader can book a profit or loss. Replaced by a live feed in the MVP.
  const fastForward=()=>{SYMS.forEach(q=>{const c=COMP[q];const r=mulberry(tick*97+q.charCodeAt(0)*13+q.length)();const m=1+(r-.35)*.7;c.price=+(c.price*m).toFixed(2);c.chg=+((m-1)*100).toFixed(2)});setTick(t=>t+1);toast('Moved forward one month (demo)')};
  const [copied,setCopied]=useState([]);const [posts,setPosts]=useState(POSTS);
  const [fills,setFills]=useState([]);
  const [orders,setOrders]=useState([]);
  const [modal,setModal]=useState(null);const [toastMsg,setToastMsg]=useState(null);const [toastLg,setToastLg]=useState(null);const [msgs,setMsgs]=useState([]);
  const idc=useRef(1);const tt=useRef(null);
  const toastMs=m=>Math.min(9000,Math.max(3200,String(m).length*60+(isWarn(m)?2000:0)));const toast=(m,lg)=>{setToastMsg(m);setToastLg(lg==null?null:lg);clearTimeout(tt.current);tt.current=setTimeout(()=>setToastMsg(null),toastMs(m))};const toastHold=()=>clearTimeout(tt.current);const toastRelease=()=>{clearTimeout(tt.current);tt.current=setTimeout(()=>setToastMsg(null),2500)};const toastClose=()=>{clearTimeout(tt.current);setToastMsg(null)};
  // Gems: 10 for every league level-up. Weekly reload: a new $5,000 each week, claimed by hand. Old balance is cleared, it never carries over.
  const [gems,setGems]=useState(0);const [gemLg,setGemLg]=useState(0);const [gemNew,setGemNew]=useState(false);
  const DAILY_MS=864e5;const dayKey=()=>new Date().toLocaleDateString('en-CA');const [lastClaim,setLastClaim]=useState(0);const [pending,setPending]=useState(0);const [vouchers,setVouchers]=useState(0);const [today,setToday]=useState(dayKey());
  useEffect(()=>{const t=setInterval(()=>setToday(dayKey()),15000);return()=>clearInterval(t)},[]);const dailyReady=pending>0||Date.now()>=lastClaim+DAILY_MS;
  const [lgMoves,setLgMoves]=useState([]);const curLg=useRef(null);
  const [claimedWk,setClaimedWk]=useState(0);const [wkSkip,setWkSkip]=useState(0);const [wkReal,setWkReal]=useState(()=>challengeWeek().n);
  useEffect(()=>{const t=setInterval(()=>setWkReal(challengeWeek().n),5000);return()=>clearInterval(t)},[]);
  // Once the first screen is up, fetch the lazy route chunks in the background so later navigation is instant.
  useEffect(()=>{const id=window.requestIdleCallback?window.requestIdleCallback(preloadAll,{timeout:3000}):setTimeout(preloadAll,1500);return()=>{window.cancelIdleCallback?window.cancelIdleCallback(id):clearTimeout(id)}},[]);
  const FF=useFeatureFlags(stage);const {flags,setFlag,paperOn,setPaperOn,realStatus,setRealStatus,paper,gemsOn,reloadOn}=FF;
  // wkN is the current week (0 before week 1 opens, plus the demo skip). The reload is claimable once wkN passes the last week claimed.
  const wkN=wkReal+wkSkip;const claimable=reloadOn&&wkN>claimedWk;
  const [alerts,setAlerts]=useState(()=>{try{const a=JSON.parse(localStorage.getItem('stocker.alerts')||'[]');return Array.isArray(a)?a.filter(x=>x&&COMP[x.sym]&&x.px>0):[]}catch(e){return []}});
  useEffect(()=>{try{localStorage.setItem('stocker.alerts',JSON.stringify(alerts))}catch(e){}},[alerts]);
  const addAlert=(sym,dir,px)=>setAlerts(a=>[...a,{id:Date.now()+Math.random(),sym,dir,px,fired:false,at:Date.now()}]);const removeAlert=id=>setAlerts(a=>a.filter(x=>x.id!==id));
  useEffect(()=>{const hit=alerts.filter(a=>!a.fired&&COMP[a.sym]&&(a.dir==='above'?COMP[a.sym].price>=a.px:COMP[a.sym].price<=a.px));if(!hit.length)return;
    setAlerts(a=>a.map(x=>hit.some(h=>h.id===x.id)?{...x,fired:true,firedAt:Date.now()}:x));
    hit.forEach(h=>{const c=COMP[h.sym];const msg=h.sym+' went '+h.dir+' '+SYM[c.ccy]+fmt(h.px)+' (now '+SYM[c.ccy]+fmt(c.price)+')';social.pushNotif('alert',msg);toast('Alert: '+msg)})},[tick,alerts]);
  const rlSeen=useRef(0);useEffect(()=>{if(claimable&&rlSeen.current!==wkN){rlSeen.current=wkN;social.pushNotif('reload','Week '+wkN+' reload is ready. Claim your new $5,000 in Portfolio')}},[claimable,wkN]);
  // Winners at each reset: tell the player once when a new season has started, and once when the year in review opens.
  useEffect(()=>{const chk=()=>{try{const sn=seasonAt().n,k='stocker.seasonSeen',last=+localStorage.getItem(k)||0;if(sn>0){if(last&&sn>last)social.pushNotif('reload','Season '+(sn-1)+' winners are in. Season '+sn+' starts fresh, see the challenge');localStorage.setItem(k,String(sn))}
    const ry=reviewYear(),k2='stocker.yearSeen';if(ry&&(+localStorage.getItem(k2)||0)<ry){social.pushNotif('reload','Your '+ry+' in review is ready. See the challenge');localStorage.setItem(k2,String(ry))}}catch(e){}};chk();const t=setInterval(chk,60000);return()=>clearInterval(t)},[]);
  // Resting orders. Limit: fills at the limit price once the market reaches it. Stop: turns into a market order when the price touches the stop.
  // Stop limit: the stop turns it into a limit order. Trailing stop: the stop follows the best price by a percent. A bracket adds a take-profit limit and a
  // stop-loss as a linked pair once the entry fills; when one fills the other is cancelled. One order per pass, so cash and holdings are never read stale.
  const okind=o=>o.kind||'limit';
  useEffect(()=>{if(!orders.some(o=>okind(o)==='trail'))return;let ch=false;const nx=orders.map(o=>{if(okind(o)!=='trail')return o;const c=COMP[o.sym];if(!c)return o;const hw=o.hw==null?c.price:(o.side==='sell'?Math.max(o.hw,c.price):Math.min(o.hw,c.price));if(hw!==o.hw){ch=true;return {...o,hw}}return o});if(ch)setOrders(nx)},[tick,orders]);
  useEffect(()=>{if(tradeBlock)return;
    const hit=x=>{const c=COMP[x.sym];if(!c)return null;const k=okind(x);
      if(k==='limit')return (x.side==='buy'?c.price<=x.px:c.price>=x.px)?{px:x.px}:null;
      if(k==='stop')return (x.side==='buy'?c.price>=x.stopPx:c.price<=x.stopPx)?{px:c.price}:null;
      if(k==='stoplimit')return (x.side==='buy'?c.price>=x.stopPx:c.price<=x.stopPx)?{convert:true}:null;
      if(k==='trail'&&x.hw!=null){const lvl=x.side==='sell'?x.hw*(1-x.trail/100):x.hw*(1+x.trail/100);return (x.side==='sell'?c.price<=lvl:c.price>=lvl)?{px:c.price}:null}
      return null};
    const o=orders.find(x=>hit(x));if(!o)return;const h=hit(o);const c=COMP[o.sym];const name={limit:'Limit',stop:'Stop',stoplimit:'Stop limit',trail:'Trailing stop'}[okind(o)];
    if(h.convert){setOrders(x=>x.map(y=>y.id===o.id?{...y,kind:'limit'}:y));social.pushNotif('order','Stop triggered for '+o.sym+': now a limit '+o.side+' at '+o.px);toast('Stop triggered on '+o.sym+'. Limit order working at '+SYM[c.ccy]+fmt(o.px));return}
    const px=h.px;const need=o.qty*px*c.fx;const held=holdings[o.sym]?holdings[o.sym].sh:0;
    const drop=(y)=>y.id!==o.id&&!(o.grp&&y.grp===o.grp);
    setOrders(x=>x.filter(y=>y.id!==o.id));
    if(o.side==='buy'&&need>cash+0.005){social.pushNotif('order',name+' buy for '+o.qty+' '+o.sym+' was cancelled: not enough buying power');toast(name+' buy for '+o.sym+' cancelled: not enough buying power');return}
    if(o.side==='sell'&&held<o.qty){social.pushNotif('order',name+' sell for '+o.qty+' '+o.sym+' was cancelled: you no longer hold enough shares');toast(name+' sell for '+o.sym+' cancelled: not enough shares');return}
    trade(o.sym,o.qty,px,o.side,{src:'order'});
    setOrders(x=>x.filter(drop));   // the other half of an exit pair is cancelled
    social.pushNotif('order',(o.leg?o.leg+': ':'')+name+' '+o.side+' filled: '+o.qty+' '+o.sym+' at '+fmt(px));
    if(o.br)addExits(o.sym,o.qty,o.br)},[tick,orders]);
  // Live accounts: load the saved gem state once after sign-in, so a refresh keeps gems, the daily claim, paper-cash vouchers and the last claimed week.
  useEffect(()=>{if(!AUTH.live||stage!=='app')return;AUTH.myFlags().then(r=>{const m=r&&r.me;if(!m)return;if(Number.isFinite(m.gems))setGems(m.gems);if(Number.isFinite(m.gem_league))setGemLg(m.gem_league);if(Number.isFinite(m.cash_vouchers))setVouchers(m.cash_vouchers);if(m.last_gem_claim_at){const t=Date.parse(m.last_gem_claim_at);if(Number.isFinite(t))setLastClaim(t)}else if(m.last_gem_claim){const t=Date.parse(String(m.last_gem_claim).slice(0,10)+'T00:00:00');if(Number.isFinite(t))setLastClaim(t)}if(Number.isFinite(m.pending_gems))setPending(m.pending_gems);if(Number.isFinite(m.claimed_week))setClaimedWk(m.claimed_week)})},[stage]);
  // Level-up: 10 gems per base league reached (return only, never the streak boost). gemLg remembers the highest league already paid, so a drop and a climb never pays twice.
  useEffect(()=>{if(!gemsOn)return;const lg=leagueOf(simRet);if(lg>gemLg){const add=(lg-gemLg)*GEMS_PER_LEVEL;setGems(g=>g+add);setGemLg(lg);setGemNew(true);toast('Promoted to '+LEAGUES[lg].n+'. +'+add+' gems',lg);if(AUTH.live)AUTH.callRpc('award_league_gems')}},[simRet,gemsOn]);
  // Promotions and demotions: your league follows your return both ways. A drop below a band moves you down (no gems are taken back); climbing again moves you up, and gems pay only the first time each level is reached.
  useEffect(()=>{if(!flags.leagues)return;const lg=leagueOf(simRet);const prev=curLg.current;curLg.current=lg;if(prev===null||prev===lg)return;
    const mv=dir=>setLgMoves(m=>[{dir,lg,from:prev,ts:Date.now()},...m].slice(0,50));
    if(lg<prev){mv('down');toast('Moved down to '+LEAGUES[lg].n+'. Close winning trades to climb back',lg)}
    else if(lg<=gemLg){mv('up');toast('Back up to '+LEAGUES[lg].n+'. No new gems, you already earned this level',lg)}
    else mv('up');
    if(AUTH.live)AUTH.callRpc('sync_league')},[simRet,flags.leagues]);
  // Claim: cash back to $5,000 and open positions and orders cleared. The old balance never carries over. Return, league, gems and fills stay. Copy-trade allocations are not touched.
  const claimDaily=()=>{if(dailyReady)setModal({t:'wheel'})};
  const spinDaily=()=>new Promise(res=>{if(pending>0){res(pending);return}if(Date.now()<lastClaim+DAILY_MS){res(null);return}
    if(!AUTH.live){const n=1+Math.floor(Math.random()*10);setPending(n);setLastClaim(Date.now());res(n);return}
    AUTH.callRpc('spin_daily_wheel',{}).then(r=>{if(!r.ok){toast(r.error);res(null);return}const d=r.data||{};if(d.at){const t=Date.parse(d.at);if(Number.isFinite(t))setLastClaim(t)}if(d.spun===false){toast('You already claimed today');res(null);return}const n=Number(d.amount);if(!Number.isFinite(n)||n<1){res(null);return}setPending(n);setLastClaim(d.at?Date.parse(d.at):Date.now());res(n)})});
  const claimSpin=()=>{const n=pending;if(n<1)return;setPending(0);setGems(g=>g+n);setGemNew(true);toast('Daily bonus claimed. +'+n+(n===1?' gem':' gems'));
    if(AUTH.live)AUTH.callRpc('claim_spin_gems',{}).then(r=>{if(!r.ok){setPending(n);setGems(g=>g-n);toast(r.error);return}if(r.data&&Number.isFinite(r.data.gems))setGems(r.data.gems)})};
  const buyCash=i=>{const t=GEM_TIERS[i];if(!t)return;const amt=t[0],cost=t[1];if(gems<cost){toast('You need '+cost+' gems. You have '+gems);return}setGems(g=>g-cost);setCash(c=>(c==null?SIM_START:c)+amt);toast('Added '+usd(amt)+' to your balance for '+cost+' gems');social.pushNotif('gem','Bought '+usd(amt)+' paper cash for '+cost+' gems');if(AUTH.live)AUTH.callRpc('buy_paper_cash',{p_tier:i+1}).then(r=>{if(!r.ok){setGems(g=>g+cost);setCash(c=>c-amt);toast(r.error)}})};
  const openGemShop=()=>setModal({t:'gemshop'});
  const redeemCash=()=>{if(vouchers<1)return;setVouchers(v=>v-1);setCash(c=>c+SIM_START);toast('Added '+usd(SIM_START)+' to your balance');if(AUTH.live)AUTH.callRpc('redeem_paper_cash').then(r=>{if(!r.ok){setVouchers(v=>v+1);setCash(c=>c-SIM_START);toast(r.error)}})};
  const claimWeek=()=>{if(!claimable)return;setCash(SIM_START);setHoldings({});setOrders([]);setCopied([]);setClaimedWk(wkN);if(copied.length)social.pushNotif('copy','Your copy of '+copied.map(c=>'@'+c.handle).join(', ')+' ended with the old balance');if(AUTH.live)AUTH.callRpc('claim_weekly_reload').then(r=>{if(!r.ok){setClaimedWk(wkN-1);toast(r.error);loadSim()}});toast('Claimed $5,000 for week '+wkN+'. Last week\u2019s cash was reset. Your gems carried over')};
  const skipWeek=()=>setWkSkip(k=>k+1);
  // Paper money on or off. Off means real funds only, so it needs real funds to be live for this account. Otherwise the person joins the waitlist.
  const setPaperMoney=on=>{if(on){if(!flags.paper_money){toast('Paper money is off right now');return}setPaperOn(true);setAcct('sim');if(AUTH.live)AUTH.callRpc('set_paper_money',{p_on:true});toast('Paper money is on');return}
    if(!flags.real_funds||realStatus!=='active'){if(realStatus==='none'){setRealStatus('waitlist');if(AUTH.live)AUTH.callRpc('join_real_funds_waitlist')}toast('Real money isn\u2019t open yet. You\u2019re on the waitlist');return}
    setPaperOn(false);setAcct('real');if(AUTH.live)AUTH.callRpc('set_paper_money',{p_on:false});toast('Paper money is off. You are trading with real funds')};
  const go=(page,o={})=>{setRoute({page,...o});setMode(page==='home'?'agent':'panel');if(page==='markets'&&o.sub)setSub(o.sub);if(page==='hub'&&o.tab)setHubTab(o.tab)};
  const openProfile=h=>{setModal(null);go('profile',{user:h})};
  const toggleWatch=s=>{const had=watch.includes(s);setWatch(had?watch.filter(x=>x!==s):[...watch,s]);AUTH.saveSym(s,!had,fav.includes(s));toast(had?'Removed '+s+' from watchlist':'Added '+s+' to watchlist')};
  const social=useSocial({me,toast,posts,setPosts});
  // Connection and price freshness. Live prices count as stale after 3 minutes without an update; the order screens pause until they refresh.
  const online=useOnline();const [feedStale,setFeedStale]=useState(false);const staleSeen=useRef(false);
  useEffect(()=>{const id=setInterval(()=>{const st=QSTAT.mode==='live'&&QSTAT.at&&Date.now()-QSTAT.at>180000;setFeedStale(!!st);if(st&&!staleSeen.current){staleSeen.current=true;social.pushNotif('alert','Live prices stopped updating. Trading is paused until they refresh')}else if(!st&&staleSeen.current){staleSeen.current=false;social.pushNotif('alert','Live prices are back. Trading has resumed')}},15000);return()=>clearInterval(id)},[]);
  const tradeBlock=AUTH.live&&!online?'You are offline. Reconnect to place orders.':feedStale?'Live prices are out of date. Trading resumes when they refresh.':'';
  const [tour,setTour]=useState(null);const startTour=()=>{setModal(null);setTour(0)};const tourGo=d=>setTour(i=>i==null?null:Math.max(0,Math.min(TOUR_STEPS.length-1,i+d)));
  const endTour=done=>{setTour(null);tourMark(done?'done':'skip');if(done)go('home')};
  const toggleFollow=h=>{const had=following.includes(h);setFollowing(had?following.filter(x=>x!==h):[...following,h]);if(AUTH.live)AUTH.callRpc('set_follow',{p_handle:h,p_on:!had});toast(had?'Unfollowed @'+h:'Following @'+h)};
  const toggleFav=s=>{const had=fav.includes(s);setFav(had?fav.filter(x=>x!==s):[...fav,s]);AUTH.saveSym(s,watch.includes(s),!had)};
  const trade=(sym,qty,p,side,meta)=>{if(!paper){toast('Paper money is off for this account');return}const lim=SHIELD.rate('order',10,60000);if(!lim.ok){toast('Slow down: too many orders. Try again in '+lim.wait+'s');return}const c=COMP[sym];const val=qty*p*c.fx;const hh=holdings[sym];const pl=side==='sell'&&hh?(p-hh.avg)*qty*c.fx:null;const plPct=side==='sell'&&hh&&hh.avg?(p/hh.avg-1)*100:null;
    setFills(f=>[{id:'f'+idc.current++,d:'Today',sym,side,qty,px:p,src:meta?meta.src:'order',from:meta&&meta.from,pl,plPct,ts:Date.now()},...f]);if(pl!=null)setRealPL(x=>x+pl);
    if(side==='buy'){const h=holdings[sym]||{sh:0,avg:0};setHoldings({...holdings,[sym]:{sh:Math.round((h.sh+qty)*1e6)/1e6,avg:(h.sh*h.avg+qty*p)/(h.sh+qty)}});setCash(cash-val);toast(`Bought ${qty} ${sym} at ${SYM[c.ccy]}${fmt(p)}`)}
    else{const h=holdings[sym];const left=Math.round((h.sh-qty)*1e6)/1e6;const n={...holdings};if(left<=0)delete n[sym];else n[sym]={...h,sh:left};setHoldings(n);setCash(cash+val);toast(`Sold ${qty} ${sym} at ${SYM[c.ccy]}${fmt(p)}`)}
    // Live accounts: the database is the source of truth. The screen updates first; if the server says no (price moved, too many orders) we reload the real account and show why.
    if(AUTH.live)AUTH.callRpc('sim_trade',{p_sym:sym,p_side:side,p_qty:qty,p_price:+(p*c.fx).toFixed(4),p_src:meta&&meta.src==='copy'?'copy':'order',p_from:meta&&meta.from||null}).then(r=>{if(!r.ok){toast(r.error);console.warn('sim_trade failed',r.raw);loadSim();return}if(r.data&&r.data.cash!=null)setCash(Number(r.data.cash));loadSim()})};
  // Copy one winning trade from a trader: a market buy at today's price in the practice account, tagged with who it was copied from.
  const copyTrade=(h,sym,qty)=>{const note=spendCredit();trade(sym,qty,COMP[sym].price,'buy',{src:'copy',from:h});if(note)toast('Trade copied.'+note)};
  const addOrder=o=>{const k=o.kind||'limit';const sy=SYM[COMP[o.sym].ccy];setOrders(x=>[{...o,id:'o'+idc.current++,ts:'Today'},...x]);
    toast(k==='limit'?`Limit ${o.side} placed: ${o.qty} ${o.sym} at ${sy}${fmt(o.px)}`:k==='stop'?`Stop ${o.side} placed: ${o.qty} ${o.sym}, triggers at ${sy}${fmt(o.stopPx)}`:k==='stoplimit'?`Stop limit ${o.side} placed: ${o.qty} ${o.sym}, stop ${sy}${fmt(o.stopPx)}, limit ${sy}${fmt(o.px)}`:`Trailing stop ${o.side} placed: ${o.qty} ${o.sym}, trails ${o.trail}%`)};
  // Bracket exits: a take-profit limit and a stop-loss, linked so that when one fills the other is cancelled.
  const addExits=(sym,qty,br)=>{const g='g'+idc.current++;setOrders(x=>[{id:'o'+idc.current++,ts:'Today',sym,side:'sell',qty,kind:'limit',px:br.tp,grp:g,leg:'Take profit'},{id:'o'+idc.current++,ts:'Today',sym,side:'sell',qty,kind:'stop',stopPx:br.sl,grp:g,leg:'Stop loss'},...x]);toast('Exits set: target '+SYM[COMP[sym].ccy]+fmt(br.tp)+', stop '+SYM[COMP[sym].ccy]+fmt(br.sl))};
  const cancelOrder=id=>{setOrders(x=>x.filter(o=>o.id!==id));toast('Order cancelled')};
  const importTrades=rows=>{const r=applyTrades(holdings,rows);setHoldings(r.h);const nf=r.rows.filter(x=>x.ok).map(x=>({id:'i'+idc.current++,d:x.date||'Imported',sym:x.sym,side:x.side,qty:x.qty,px:x.px,src:'import'}));setFills(f=>[...nf.reverse(),...f]);toast(`Imported ${nf.length} trades · ${new Set(nf.map(x=>x.sym)).size} positions updated`)};
  const openTrade=(sym,side)=>setModal({t:'trade',sym,side});
  const openPremium=ctx=>setModal({t:'premium',ctx});
  // Restore the practice account from the database (cash, positions, fills, copy allocations). Prices and currencies: the database stores US dollars.
  const loadSim=()=>{if(!AUTH.live)return;AUTH.callRpc('my_sim').then(r=>{const d=r&&r.ok&&r.data;if(!d)return;setCash(Number(d.cash));setRealPL(Number(d.realized));
    const h={};(d.positions||[]).forEach(x=>{const c=COMP[x.sym];if(c)h[x.sym]={sh:Number(x.shares),avg:Number(x.avg)/c.fx}});setHoldings(h);
    setFills((d.fills||[]).map(f=>{const c=COMP[f.sym]||{fx:1};const dt=new Date(Number(f.ts));return {id:'f'+f.id,d:dt.toDateString()===new Date().toDateString()?'Today':dt.toLocaleDateString(),sym:f.sym,side:f.side,qty:Number(f.qty),px:Number(f.px)/c.fx,src:f.src||'order',from:f.from||undefined,pl:f.pl==null?null:Number(f.pl),plPct:f.plPct==null?null:Number(f.plPct),ts:Number(f.ts)}}));
    setCopied((d.copies||[]).map(c=>({handle:c.handle,amt:Number(c.amt)})))})};
  useEffect(()=>{if(AUTH.live&&stage==='app')loadSim()},[stage]);
  // Restore saved lists after sign-in. A failed load keeps what is on screen.
  useEffect(()=>{if(!AUTH.live||stage!=='app')return;AUTH.myLists().then(d=>{if(!d)return;const rows=d.watch||[];setWatch(rows.filter(r=>r.watched).map(r=>r.sym));setFav(rows.filter(r=>r.fav).map(r=>r.sym));setFollowing(d.following||[]);
    const l={};(d.liked||[]).forEach(id=>{l[id]=true});const rp={};(d.reposted||[]).forEach(id=>{rp[id]=true});social.hydrate(l,d.votes||{},rp)})},[stage]);
  const startCopy=h=>{if(!premium&&!(me.credits>0)&&!copied.some(c=>c.handle===h)){openPremium('Copy trades');return}if(copied.some(c=>c.handle===h)){const a=copied.find(c=>c.handle===h);setCopied(copied.filter(c=>c.handle!==h));setCash(c=>c+(a?a.amt:0));if(AUTH.live)AUTH.callRpc('copy_stop',{p_handle:h}).then(r=>{if(!r.ok){toast(r.error);loadSim()}});toast('Stopped copying @'+h+(a?'. '+usd(a.amt)+' returned to your balance':''));return}setModal({t:'copy',handle:h})};
  const spendCredit=()=>{if(premium)return '';AUTH.useCopyCredit();const left=Math.max(0,(me.credits||0)-1);setMe(m=>({...m,credits:left}));return ' Used 1 copy trade credit, '+left+' left.'};   // Premium members never spend credits
  const confirmCopy=(h,amt)=>{const note=spendCredit();setCopied([...copied,{handle:h,amt}]);setCash(cash-amt);if(AUTH.live)AUTH.callRpc('copy_start',{p_handle:h,p_amt:amt}).then(r=>{if(!r.ok){setCopied(c=>c.filter(x=>x.handle!==h));toast(r.error);loadSim()}});toast('Now copying @'+h+'.'+note)};
  const addPost=(x,call)=>{const lim=SHIELD.rate('post',6,60000);if(!lim.ok){toast('Slow down: too many posts. Try again in '+lim.wait+'s');return}setPosts(ps=>[{id:'m'+Date.now(),u:me.handle,h:0,x,l:0,c:0,rp:0,...(call?{call,up:0,dn:0}:{})},...ps]);toast(call?'Call posted. Others can vote on it':'Posted to Hub');social.engage(call?'call':'post')};
  // Facts the model may use: quotes and basics for the matched companies, plus the user's practice account.
  const agentContext=(sy,a)=>(sy||[]).slice(0,3).map(q=>{const c=COMP[q];return `${q} ${c.name}: price ${price(c)}, day ${pct(c.chg)}${c.ytd!=null?', 2026 YTD '+pct(c.ytd):''}, market cap ${cap(c.mcap)}, P/E ${pe1(c)}, dividend yield ${dv(c)}, sector ${c.sector}, CEO ${c.ceo}. ${c.blurb}`}).join('\n')+`\nUser practice account: cash ${usd(a.cash)}, realized return ${rp(a.simRet)}, positions: ${Object.keys(a.holdings).join(', ')||'none'}.`;
  // Agent turn: plan locally (grounded in Stocker data), animate the work steps, then stream the answer. In live mode a real LLM
  // writes the opening paragraph (AUTH.agent); if it is slow or fails we fall back to the local text, so the chat never hangs.
  const send=text=>{const lim=SHIELD.rate('chat',12,60000);if(!lim.ok){toast('Too many messages. Try again in '+lim.wait+'s');return}const id=idc.current++;const lastAi=[...msgs].reverse().find(m=>m.role==='ai'&&m.syms&&m.syms.length);
    const rf=(text.match(/^(More concise|Add details|More formal):\s*/)||[])[1];const qtext=rf?text.replace(/^[^:]+:\s*/,''):text;
    const p=planSmart(qtext,{last:lastAi&&lastAi.syms,focus:route.page==='terminal'?(route.sym||'MCD'):null,holdings,cash,simRet,gems,vouchers,dailyReady,following:following.length,name:me.name,simLeague:leagueFor(me,true,simRet),credits:me.credits,ref:me.ref?SITE.domain+'/r/'+me.ref:''});
    if(rf==='More concise'){const fp=p.blocks.find(b=>b.t==='p');p.blocks=[fp?{...fp,x:fp.x.split(/(?<=[.!?])\s+/).slice(0,2).join(' ')}:{t:'p',x:'Here is the short version.'},...p.blocks.filter(b=>b.t==='actions')];p.steps=['Tightening the answer']}
    else if(rf==='More formal'){p.steps=['Rewriting in a formal register'];p.blocks=p.blocks.map(b=>b.t==='p'?{...b,x:b.x.replace(/\bisn\u2019t\b/g,'is not').replace(/\bdon\u2019t\b/g,'do not').replace(/\bit\u2019s\b/gi,'it is').replace(/\byou\u2019re\b/gi,'you are')}:b)}
    else if(rf==='Add details'){p.steps=[...p.steps,'Adding supporting detail']}
    const t0=Date.now();
    const llm=AUTH.live?Promise.race([AUTH.agent({text,history:msgs.slice(-8).map(m=>({role:m.role==='u'?'user':'assistant',text:m.role==='u'?m.text:(m.blocks.find(b=>b.t==='p')||{}).x||''})),syms:p.syms,context:agentContext(p.syms,{cash,simRet,holdings})}),new Promise(r=>setTimeout(()=>r(null),9000))]).catch(()=>null):null;
    setMsgs(m=>[...m,{id:'u'+id,role:'u',text,at:Date.now()},{id:'a'+id,role:'ai',prompt:text,steps:p.steps,blocks:p.blocks,follow:p.follow,syms:p.syms,fresh:true,stepIdx:0,shown:0,phase:'think',secs:0}]);
    const upd=f=>setMsgs(m=>m.map(x=>x.id==='a'+id&&!halted.current['a'+id]?f(x):x));
    p.steps.forEach((_,i)=>{if(i>0)setTimeout(()=>upd(x=>({...x,stepIdx:i})),i*650)});
    const tw=Math.max(1,p.steps.length)*650;
    setTimeout(async()=>{const r=llm?await llm:null;let blocks=p.blocks;if(r&&r.text)blocks=[{t:'p',x:r.text},...p.blocks.filter(b=>b.t!=='p')];
      upd(x=>({...x,blocks,phase:'write',secs:Math.max(2,Math.round((Date.now()-t0)/1000)),shown:1}));
      let at=0;blocks.forEach((b,i)=>{if(i===0)return;const prev=blocks[i-1];at+=(prev.t==='p'?Math.min(2400,(prev.x||'').split(/\s+/).length*34):300)+250;setTimeout(()=>upd(x=>({...x,shown:i+1})),at)});
      setTimeout(()=>upd(x=>({...x,fresh:false})),at+4000)},tw)};
  const halted=useRef({});
  const stopMsg=mid=>{halted.current[mid]=true;setMsgs(m=>m.map(x=>x.id===mid?{...x,phase:'write',stopped:true,fresh:false,blocks:[{t:'p',x:'Stopped. Ask again or change the question whenever you are ready.'}],follow:[],shown:1,secs:Math.max(1,x.secs||1)}:x))};
  const stopLast=()=>{const l=[...msgs].reverse().find(x=>x.role==='ai'&&x.phase==='think');if(l)stopMsg(l.id)};
  const askAgent=text=>{setMode('agent');send(text)};
  const act=a=>{if(a.type==='term')go('terminal',{sym:a.sym,cmp:a.cmp,tab:a.tab});else if(a.type==='watch'){const add=a.syms.filter(s=>!watch.includes(s));setWatch([...watch,...add]);toast(add.length?'Added '+add.join(', ')+' to watchlist':'Already on your watchlist')}else if(a.type==='trade')openTrade(a.sym,a.side);else if(a.type==='page')go(a.page);else if(a.type==='profile')openProfile(a.handle);else if(a.type==='tour')startTour();else if(a.type==='gemshop')setModal({t:'gemshop'});else toast(a.m||'Done')};
  useEffect(()=>{const k=e=>{if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();setModal({t:'search'})}if((e.metaKey||e.ctrlKey)&&e.key===','){e.preventDefault();go('settings')}if(e.key==='Escape')setModal(null);if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){const t=e.target,tg=t&&t.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||(t&&t.isContentEditable))return;const c=document.getElementById('composer-input');if(PREFS.cmdkey==='/'&&!c){e.preventDefault();setModal({t:'search'});return}if(c){e.preventDefault();c.focus();}}};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[]);
  const S={alerts,addAlert,removeAlert,ccyMode,setCcyMode,ccyCtx,setCcyCtx,dispCcy,me,setMe,logout,premium,setPremium,route,go,mode,setMode,dock,setDock,dockSide,setDockSide,collapsed,setCollapsed,sub,setSub,hubTab,setHubTab,watch,fav,toggleWatch,toggleFav,following,toggleFollow,holdings,cash,realPL,simRet,copyTrade,fastForward,acct,setAcct,gems,gemLg,dailyReady,lastClaim,pending,claimDaily,spinDaily,claimSpin,vouchers,buyCash,openGemShop,redeemCash,gemNew,setGemNew,lgMoves,claimable,flags,setFlag,paper,paperOn,gemsOn,reloadOn,realStatus,setRealStatus,setPaperMoney,claimedWk,wkN,claimWeek,skipWeek,copied,posts,modal,msgs,theme,setTheme,fills,orders,addOrder,cancelOrder,importTrades,
    jumpOnb:null,...social,online,feedStale,tradeBlock,tour,startTour,tourGo,endTour,toast,trade,openTrade,openPremium,startCopy,confirmCopy,addPost,send,stopMsg,stopLast,addExits,askAgent,act,openProfile,closeModal:()=>setModal(null),openSearch:()=>setModal({t:'search'}),openGift:()=>setModal({t:'gift'}),openLegal:setLegal};
  /* Screen jumper helpers: restart onboarding at any step, or leave it with a demo profile filled in */
  const demo=m=>({...m,credits:m.credits==null?3:m.credits,name:m.name||'Alex Morgan',handle:m.handle||'alex_morgan',bio:m.bio||'',hue:m.hue==null?2:m.hue});
  // Guest mode: the full app with a local $5,000 play-money account and no sign-up. Nothing is saved until the person signs up.
  const enterGuest=(pg)=>{setLegalRaw(null);setPub(null);pushPath('/');setGuest(true);setMe({...demo(blankMe()),name:'Guest',handle:'guest'});setModal(null);setStage('app');
    if(pg==='advertise'||pg==='premium'){go('home');return}const m={home:['home',{}],leaderboard:['hub',{tab:'Leaderboard'}],copy:['hub',{tab:'Leaderboard'}],hub:['hub',{tab:'Feed'}],terminal:['terminal',{sym:'NVDA'}]}[pg]||[pg,{}];go(m[0],m[1])};
  S.guest=guest;S.guestSignup=()=>{setGuest(false);setMe(blankMe());setModal(null);setOnbStep(0);setStage('onb');nav('/')};S.jumpOnb=n=>{setMe(demo);setModal(null);setOnbStep(n);setStage('onb')};S.setMsgs=setMsgs;S.setModal=setModal;
  const goApp=fn=>{if(stage==='onb'){setMe(demo);setStage('app')}setModal(null);fn()};
  const SJ={...S,go:(...a)=>goApp(()=>go(...a)),openPremium:(...a)=>goApp(()=>openPremium(...a)),openTrade:(...a)=>goApp(()=>openTrade(...a)),openProfile:(...a)=>goApp(()=>openProfile(...a)),send:(...a)=>goApp(()=>send(...a))};
  useEffect(()=>{if(pub&&pub.t!=='notfound'&&pub.t!=='status'&&stage==='app'&&!booting){const sy=pub.sym,hd=pub.handle,ch=pub.t==='challenge';setPub(null);pushPath('/');if(ch)go('challenge');else if(sy)go('terminal',{sym:sy});else if(hd)S.openProfile(hd)}},[pub,stage,booting]);   // signed-in people open the Terminal, not the public page
  useTouchGestures(S);   // a hook: must run before any early return below, or live sign-in (booting) breaks the hook order
  if(booting)return <div role="status" aria-label="Loading" style={{display:'grid',placeItems:'center',minHeight:'100vh'}}><Wordmark size={34}/></div>;
  if(legal)return <Ctx.Provider value={S}><LegalPage doc={legal} setDoc={setLegal} signedIn={stage==='app'} onSignup={()=>nav('/')} onLogin={()=>{setOnbStep('login');nav('/')}} onApp={pg=>{setLegal(null);if(stage!=='app'){nav('/');return}if(pg==='advertise'){setModal({t:'advertise'});return}if(pg==='premium'){go('settings',{sec:'billing'});return}const m={leaderboard:['hub',{tab:'Leaderboard'}],copy:['hub',{tab:'Leaderboard'}],hub:['hub',{tab:'Feed'}],terminal:['terminal',{sym:'NVDA'}]}[pg]||[pg,{}];go(m[0],m[1])}}/></Ctx.Provider>;
  if(pub&&pub.t==='status')return <Ctx.Provider value={S}><StatusPage nav={nav} onSignup={()=>nav('/')} onLogin={()=>{setOnbStep('login');nav('/')}}/></Ctx.Provider>;
  if(pub&&pub.t==='notfound')return <Ctx.Provider value={S}><NotFound nav={nav} path={pub.path} onSignup={()=>nav('/')} onLogin={()=>{setOnbStep('login');nav('/')}}/></Ctx.Provider>;
  if(pub&&stage!=='app'&&pub.t==='challenge')return <Ctx.Provider value={S}><PublicChallenge nav={nav} onSignup={()=>nav('/')} onLogin={()=>{setOnbStep('login');nav('/')}}/></Ctx.Provider>;
  if(pub&&stage!=='app'&&pub.t==='user')return <Ctx.Provider value={S}><PublicProfile handle={pub.handle} nav={nav} onSignup={()=>nav('/')} onLogin={()=>{setOnbStep('login');nav('/')}}/></Ctx.Provider>;
  if(pub&&stage!=='app')return <Ctx.Provider value={S}><PublicCompany sym={pub.sym} missing={pub.t==='missing'} nav={nav} onSignup={()=>nav('/')} onLogin={()=>{setOnbStep('login');nav('/')}}/></Ctx.Provider>;
  if(stage==='onb')return <Ctx.Provider value={S}><Onboarding key={onbStep} setModal={setModal} start={onbStep} me={me} setMe={u=>setMe(u)} setPremium={setPremium} onAuthed={routeAuth} onDone={()=>{setMe(demo);setStage('app');openInit();if(AUTH.live)AUTH.touchStreak().then(t=>t&&setMe(m=>({...m,streak:t.streak,best:t.best})))}}/><Ctx.Provider value={SJ}><ScreensMenu/></Ctx.Provider><Modals key={modal?modal.t:'none'}/>{toastMsg&&<ToastBox m={toastMsg} lg={toastLg} onHold={toastHold} onRelease={toastRelease} onClose={toastClose}/>}</Ctx.Provider>;
  const pg=route.page;const ctxSym=pg==='terminal'?(route.sym||'MCD'):null;
  const Page=pg==='home'?HomePanel:pg==='markets'?Markets:pg==='terminal'?Terminal:pg==='watchlist'?Watchlist:pg==='portfolio'?Portfolio:pg==='trending'?Trending:pg==='hub'?Hub:pg==='profile'?Profile:pg==='settings'?Settings:pg==='challenge'?ChallengePage:HomePanel;
  return <Ctx.Provider value={S}><div className={'app'+(collapsed?' col':'')}><Sidebar/><div className="main"><TopBar/><StatusBanner/>{guest&&<GuestBar/>}<Tape/><div className="body">
    {mode==='agent'?<Chat full/>:<>{dockSide==='left'&&dock&&<aside className={'dock '+dockSide} aria-label="Stocker Agent"><div className="row" style={{padding:'12px 16px',borderBottom:'1px solid var(--line)'}}><span className="logo sm"><Icon n="spark" s={12}/></span><b className="sp">Stocker Agent</b><button className="ib sm hide-sm" onClick={()=>setDockSide(dockSide==='left'?'right':'left')} aria-label={'Move panel to the '+(dockSide==='left'?'right':'left')} title={'Move panel to the '+(dockSide==='left'?'right':'left')}><Icon n="panel" s={16}/></button><button className="ib sm" onClick={()=>setMsgs([])} aria-label="New chat" title="New chat"><Icon n="plus" s={16}/></button><button className="ib sm" onClick={()=>setDock(false)} aria-label="Close"><Icon n="x" s={16}/></button></div><Chat ctxSym={ctxSym}/></aside>}<main className="page" id="main"><Page key={pg+(route.sym||route.user||'')}/><div className="pagefoot"><SiteFooter signedIn onSignup={()=>logout()} onLogin={()=>logout().then(()=>setOnbStep('login'))} nav={p=>p==='/challenge'?go('challenge'):location.assign(p)} setDoc={setLegal} onApp={pp=>pp==='advertise'?setModal({t:'advertise'}):pp==='premium'?openPremium():pp==='leaderboard'?go('hub',{tab:'Leaderboard'}):pp==='copy'?go('hub',{tab:'Copy trades'}):go(pp)}/></div></main>{dockSide==='right'&&dock&&<aside className={'dock '+dockSide} aria-label="Stocker Agent"><div className="row" style={{padding:'12px 16px',borderBottom:'1px solid var(--line)'}}><span className="logo sm"><Icon n="spark" s={12}/></span><b className="sp">Stocker Agent</b><button className="ib sm hide-sm" onClick={()=>setDockSide(dockSide==='left'?'right':'left')} aria-label={'Move panel to the '+(dockSide==='left'?'right':'left')} title={'Move panel to the '+(dockSide==='left'?'right':'left')}><Icon n="panel" s={16}/></button><button className="ib sm" onClick={()=>setMsgs([])} aria-label="New chat" title="New chat"><Icon n="plus" s={16}/></button><button className="ib sm" onClick={()=>setDock(false)} aria-label="Close"><Icon n="x" s={16}/></button></div><Chat ctxSym={ctxSym}/></aside>}</>}
    </div></div><Ctx.Provider value={SJ}><ScreensMenu/></Ctx.Provider><Modals key={modal?(modal.t==='wheel'?'gemshop':modal.t)+(modal.sym||modal.handle||''):'none'}/><Tour/><TourOffer/>{toastMsg&&<ToastBox m={toastMsg} lg={toastLg} onHold={toastHold} onRelease={toastRelease} onClose={toastClose}/>}</div></Ctx.Provider>}
export {App, FLAG_DEFAULTS, ToastBox, useFeatureFlags};
