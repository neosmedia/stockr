import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {COMP, POSTS, SYM} from './data/data';
import {fmt} from './lib/helpers';
import {Icon, Wordmark} from './components/icons';
import {Ctx} from './lib/context';
import {Chat, plan} from './components/chat';
import {Footer} from './components/advertise';
import {HomePanel, Hub, Markets, Portfolio, Profile, Terminal, Trending, Watchlist, applyTrades} from './pages/pages';
import {Modals, ScreensMenu, Settings, Sidebar, Tape, TopBar} from './components/shell';
import {AUTH, blankMe, rowToMe} from './lib/auth';
import {Onboarding} from './pages/onboarding';
function App(){
  const [stage,setStage]=useState('onb');const [onbStep,setOnbStep]=useState(0);const [booting,setBooting]=useState(AUTH.live);
  const [theme,setThemeS]=useState(()=>{try{return document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){return 'light'}});
  const setTheme=t=>{setThemeS(t);document.documentElement.dataset.theme=t};
  useEffect(()=>{document.documentElement.dataset.theme=theme},[]);
  const [me,setMe]=useState(blankMe);
  const [premium,setPremium]=useState(false);
  // Live mode: restore the session on load, route returning users to the app and new users to the profile step
  const routeAuth=async()=>{const ss=await AUTH.session();if(!ss){setBooting(false);return}const p=await AUTH.profile();
    if(p&&p.onboarded){const m0=rowToMe(p,ss.user);setMe(m0);AUTH.touchStreak().then(t=>t&&setMe(m=>({...m,streak:t.streak,best:t.best})));setStage('app');setRoute({page:'home'})}else{setMe(rowToMe(p,ss.user));setOnbStep(1);setStage('onb')}
    setBooting(false)};
  useEffect(()=>{if(!AUTH.live)return;routeAuth();return AUTH.onSignedOut(()=>{setMe(blankMe());setPremium(false);setOnbStep(0);setStage('onb')})},[]);
  const logout=async()=>{await AUTH.signOut();setMe(blankMe());setPremium(false);setOnbStep(0);setStage('onb')};
  const [route,setRoute]=useState({page:'home'});const [mode,setMode]=useState('agent');const [dock,setDock]=useState(false);const [collapsed,setCollapsed]=useState(false);
  const [sub,setSub]=useState('Stocks');const [hubTab,setHubTab]=useState('Feed');
  const [watch,setWatch]=useState(['NVDA','MCD','ANT','SPCX']);const [fav,setFav]=useState(['MCD','NVDA','ANT','SPCX']);
  const [holdings,setHoldings]=useState({NVDA:{sh:120,avg:118.4},ANT:{sh:25,avg:96.5},MCD:{sh:30,avg:301.4},KO:{sh:60,avg:78.1}});const [cash,setCash]=useState(12480.5);
  const [copied,setCopied]=useState([]);const [posts,setPosts]=useState(POSTS);
  const [fills,setFills]=useState([{id:'s1',d:'Dec 10, 2026',sym:'NVDA',side:'buy',qty:20,px:129.4,src:'order'},{id:'s2',d:'Dec 3, 2026',sym:'MCD',side:'buy',qty:10,px:291.1,src:'order'},{id:'s3',d:'Nov 21, 2026',sym:'KO',side:'sell',qty:15,px:97.2,src:'order'}]);
  const [orders,setOrders]=useState([{id:'so1',sym:'NVDA',side:'buy',qty:30,px:131.5,ts:'Today'}]);
  const [modal,setModal]=useState(null);const [toastMsg,setToastMsg]=useState(null);const [msgs,setMsgs]=useState([]);
  const idc=useRef(1);const tt=useRef(null);
  const toast=m=>{setToastMsg(m);clearTimeout(tt.current);tt.current=setTimeout(()=>setToastMsg(null),2600)};
  const go=(page,o={})=>{setRoute({page,...o});setMode(page==='home'?'agent':'panel');if(page==='markets'&&o.sub)setSub(o.sub);if(page==='hub'&&o.tab)setHubTab(o.tab)};
  const openProfile=h=>{setModal(null);go('profile',{user:h})};
  const toggleWatch=s=>{const had=watch.includes(s);setWatch(had?watch.filter(x=>x!==s):[...watch,s]);toast(had?'Removed '+s+' from watchlist':'Added '+s+' to watchlist')};
  const toggleFav=s=>setFav(fav.includes(s)?fav.filter(x=>x!==s):[...fav,s]);
  const trade=(sym,qty,p,side)=>{const c=COMP[sym];const val=qty*p*c.fx;setFills(f=>[{id:'f'+idc.current++,d:'Today',sym,side,qty,px:p,src:'order'},...f]);
    if(side==='buy'){const h=holdings[sym]||{sh:0,avg:0};setHoldings({...holdings,[sym]:{sh:h.sh+qty,avg:(h.sh*h.avg+qty*p)/(h.sh+qty)}});setCash(cash-val);toast(`Bought ${qty} ${sym} at ${SYM[c.ccy]}${fmt(p)}`)}
    else{const h=holdings[sym];const left=h.sh-qty;const n={...holdings};if(left<=0)delete n[sym];else n[sym]={...h,sh:left};setHoldings(n);setCash(cash+val);toast(`Sold ${qty} ${sym} at ${SYM[c.ccy]}${fmt(p)}`)}};
  const addOrder=o=>{setOrders(x=>[{...o,id:'o'+idc.current++,ts:'Today'},...x]);toast(`Limit ${o.side} placed: ${o.qty} ${o.sym} at ${SYM[COMP[o.sym].ccy]}${fmt(o.px)}`)};
  const cancelOrder=id=>{setOrders(x=>x.filter(o=>o.id!==id));toast('Order cancelled')};
  const importTrades=rows=>{const r=applyTrades(holdings,rows);setHoldings(r.h);const nf=r.rows.filter(x=>x.ok).map(x=>({id:'i'+idc.current++,d:x.date||'Imported',sym:x.sym,side:x.side,qty:x.qty,px:x.px,src:'import'}));setFills(f=>[...nf.reverse(),...f]);toast(`Imported ${nf.length} trades · ${new Set(nf.map(x=>x.sym)).size} positions updated`)};
  const openTrade=(sym,side)=>setModal({t:'trade',sym,side});
  const openPremium=ctx=>setModal({t:'premium',ctx});
  const startCopy=h=>{if(!premium){openPremium('Copy trades');return}if(copied.some(c=>c.handle===h)){setCopied(copied.filter(c=>c.handle!==h));toast('Stopped copying @'+h);return}setModal({t:'copy',handle:h})};
  const confirmCopy=(h,amt)=>{setCopied([...copied,{handle:h,amt}]);setCash(cash-amt);toast('Now copying @'+h)};
  const addPost=x=>{setPosts([{u:me.handle,t:'now',x,l:0,c:0},...posts]);toast('Posted to Hub')};
  const send=text=>{const id=idc.current++;const p=plan(text);const t0=Date.now();
    setMsgs(m=>[...m,{id:'u'+id,role:'u',text},{id:'a'+id,role:'ai',prompt:text,steps:p.steps,blocks:p.blocks,follow:p.follow,stepIdx:0,shown:0,phase:'think',secs:0}]);
    const upd=f=>setMsgs(m=>m.map(x=>x.id==='a'+id?f(x):x));
    p.steps.forEach((_,i)=>{if(i>0)setTimeout(()=>upd(x=>({...x,stepIdx:i})),i*750)});
    const tw=p.steps.length*750;setTimeout(()=>upd(x=>({...x,phase:'write',secs:Math.max(2,Math.round((Date.now()-t0)/1000)),shown:1})),tw);
    p.blocks.forEach((_,i)=>{if(i>0)setTimeout(()=>upd(x=>({...x,shown:i+1})),tw+i*550)})};
  const askAgent=text=>{setMode('agent');send(text)};
  const act=a=>{if(a.type==='term')go('terminal',{sym:a.sym,cmp:a.cmp,tab:a.tab});else if(a.type==='watch'){const add=a.syms.filter(s=>!watch.includes(s));setWatch([...watch,...add]);toast(add.length?'Added '+add.join(', ')+' to watchlist':'Already on your watchlist')}else if(a.type==='trade')openTrade(a.sym,a.side);else if(a.type==='page')go(a.page);else toast(a.m||'Done')};
  useEffect(()=>{const k=e=>{if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();setModal({t:'search'})}if(e.key==='Escape')setModal(null)};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[]);
  const S={me,setMe,logout,premium,setPremium,route,go,mode,setMode,dock,setDock,collapsed,setCollapsed,sub,setSub,hubTab,setHubTab,watch,fav,toggleWatch,toggleFav,holdings,cash,copied,posts,modal,msgs,theme,setTheme,fills,orders,addOrder,cancelOrder,importTrades,
    jumpOnb:null,toast,trade,openTrade,openPremium,startCopy,confirmCopy,addPost,send,askAgent,act,openProfile,closeModal:()=>setModal(null),openSearch:()=>setModal({t:'search'}),openGift:()=>setModal({t:'gift'})};
  /* Screen jumper helpers: restart onboarding at any step, or leave it with a demo profile filled in */
  const demo=m=>({...m,name:m.name||'Alex Morgan',handle:m.handle||'alex_morgan',bio:m.bio||'',hue:m.hue==null?2:m.hue});
  S.jumpOnb=n=>{setMe(demo);setModal(null);setOnbStep(n);setStage('onb')};S.setMsgs=setMsgs;S.setModal=setModal;
  const goApp=fn=>{if(stage==='onb'){setMe(demo);setStage('app')}setModal(null);fn()};
  const SJ={...S,go:(...a)=>goApp(()=>go(...a)),openPremium:(...a)=>goApp(()=>openPremium(...a)),openTrade:(...a)=>goApp(()=>openTrade(...a)),openProfile:(...a)=>goApp(()=>openProfile(...a)),send:(...a)=>goApp(()=>send(...a))};
  if(booting)return <div role="status" aria-label="Loading" style={{display:'grid',placeItems:'center',minHeight:'100vh'}}><Wordmark size={34}/></div>;
  if(stage==='onb')return <Ctx.Provider value={S}><Onboarding key={onbStep} start={onbStep} me={me} setMe={u=>setMe(u)} setPremium={setPremium} onAuthed={routeAuth} onDone={()=>{setMe(demo);setStage('app')}}/><Ctx.Provider value={SJ}><ScreensMenu/></Ctx.Provider>{toastMsg&&<div className="toast"><Icon n="check" s={16}/>{toastMsg}</div>}</Ctx.Provider>;
  const pg=route.page;const ctxSym=pg==='terminal'?(route.sym||'MCD'):null;
  const Page=pg==='home'?HomePanel:pg==='markets'?Markets:pg==='terminal'?Terminal:pg==='watchlist'?Watchlist:pg==='portfolio'?Portfolio:pg==='trending'?Trending:pg==='hub'?Hub:pg==='profile'?Profile:pg==='settings'?Settings:HomePanel;
  return <Ctx.Provider value={S}><div className={'app'+(collapsed?' col':'')}><Sidebar/><div className="main"><TopBar/><Tape/><div className="body">
    {mode==='agent'?<Chat full/>:<><main className="page" id="main"><Page key={pg+(route.sym||route.user||'')}/></main>{dock&&<aside className="dock" aria-label="Stockr Agent"><div className="row" style={{padding:'12px 16px',borderBottom:'1px solid var(--line)'}}><span className="logo sm"><Icon n="spark" s={12}/></span><b className="sp">Stockr Agent</b><button className="ib sm" onClick={()=>setMsgs([])} aria-label="New chat" title="New chat"><Icon n="plus" s={16}/></button><button className="ib sm" onClick={()=>setDock(false)} aria-label="Close"><Icon n="x" s={16}/></button></div><Chat ctxSym={ctxSym}/></aside>}</>}
    </div><Footer/></div><Ctx.Provider value={SJ}><ScreensMenu/></Ctx.Provider><Modals key={modal?modal.t+(modal.sym||modal.handle||''):'none'}/>{toastMsg&&<div className="toast"><Icon n="check" s={16}/>{toastMsg}</div>}</div></Ctx.Provider>}
export {App};
