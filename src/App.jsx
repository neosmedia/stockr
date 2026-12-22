import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {COMP, POSTS, SYM} from './data/data';
import {fmt} from './lib/helpers';
import {Icon} from './components/icons';
import {Ctx} from './lib/context';
import {Chat, plan} from './components/chat';
import {HomePanel, Hub, Markets, Portfolio, Profile, Terminal, Trending, Watchlist} from './pages/pages';
import {Modals, ScreensMenu, Settings, Sidebar, TopBar} from './components/shell';
import {Onboarding} from './pages/onboarding';
function App(){
  const [stage,setStage]=useState('onb');const [onbStep,setOnbStep]=useState(0);
  const [theme,setThemeS]=useState(()=>{try{return document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){return 'light'}});
  const setTheme=t=>{setThemeS(t);document.documentElement.dataset.theme=t};
  useEffect(()=>{document.documentElement.dataset.theme=theme},[]);
  const [me,setMe]=useState({name:'',handle:'',hue:0,pub:true,bio:'',sid:'SID-'+String(40000000+Math.floor(Math.random()*59999999)),rank:0});
  const [premium,setPremium]=useState(false);
  const [route,setRoute]=useState({page:'home'});const [mode,setMode]=useState('agent');const [dock,setDock]=useState(false);const [collapsed,setCollapsed]=useState(false);
  const [sub,setSub]=useState('Stocks');const [hubTab,setHubTab]=useState('Feed');
  const [watch,setWatch]=useState(['NVDA','AAPL','ANT','MCD','SAP']);const [fav,setFav]=useState(['AAPL','NVDA','ANT','SAP']);
  const [holdings,setHoldings]=useState({AAPL:{sh:40,avg:271.2},NVDA:{sh:120,avg:118.4},ANT:{sh:25,avg:96.5},MCD:{sh:30,avg:301.4},KO:{sh:60,avg:78.1}});const [cash,setCash]=useState(12480.5);
  const [copied,setCopied]=useState([]);const [posts,setPosts]=useState(POSTS);
  const [modal,setModal]=useState(null);const [toastMsg,setToastMsg]=useState(null);const [msgs,setMsgs]=useState([]);
  const idc=useRef(1);const tt=useRef(null);
  const toast=m=>{setToastMsg(m);clearTimeout(tt.current);tt.current=setTimeout(()=>setToastMsg(null),2600)};
  const go=(page,o={})=>{setRoute({page,...o});setMode(page==='home'?'agent':'panel');if(page==='markets'&&o.sub)setSub(o.sub);if(page==='hub'&&o.tab)setHubTab(o.tab)};
  const openProfile=h=>{setModal(null);go('profile',{user:h})};
  const toggleWatch=s=>{const had=watch.includes(s);setWatch(had?watch.filter(x=>x!==s):[...watch,s]);toast(had?'Removed '+s+' from watchlist':'Added '+s+' to watchlist')};
  const toggleFav=s=>setFav(fav.includes(s)?fav.filter(x=>x!==s):[...fav,s]);
  const trade=(sym,qty,p,side)=>{const c=COMP[sym];const val=qty*p*c.fx;
    if(side==='buy'){const h=holdings[sym]||{sh:0,avg:0};setHoldings({...holdings,[sym]:{sh:h.sh+qty,avg:(h.sh*h.avg+qty*p)/(h.sh+qty)}});setCash(cash-val);toast(`Bought ${qty} ${sym} at ${SYM[c.ccy]}${fmt(p)}`)}
    else{const h=holdings[sym];const left=h.sh-qty;const n={...holdings};if(left<=0)delete n[sym];else n[sym]={...h,sh:left};setHoldings(n);setCash(cash+val);toast(`Sold ${qty} ${sym} at ${SYM[c.ccy]}${fmt(p)}`)}};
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
  const S={me,setMe,premium,setPremium,route,go,mode,setMode,dock,setDock,collapsed,setCollapsed,sub,setSub,hubTab,setHubTab,watch,fav,toggleWatch,toggleFav,holdings,cash,copied,posts,modal,msgs,theme,setTheme,
    jumpOnb:null,toast,trade,openTrade,openPremium,startCopy,confirmCopy,addPost,send,askAgent,act,openProfile,closeModal:()=>setModal(null),openSearch:()=>setModal({t:'search'}),openGift:()=>setModal({t:'gift'})};
  /* Screen jumper helpers: restart onboarding at any step, or leave it with a demo profile filled in */
  const demo=m=>({...m,name:m.name||'Alex Morgan',handle:m.handle||'alex_morgan',bio:m.bio||'',hue:m.hue||0});
  S.jumpOnb=n=>{setMe(demo);setModal(null);setOnbStep(n);setStage('onb')};S.setMsgs=setMsgs;S.setModal=setModal;
  const goApp=fn=>{if(stage==='onb'){setMe(demo);setStage('app')}setModal(null);fn()};
  const SJ={...S,go:(...a)=>goApp(()=>go(...a)),openPremium:(...a)=>goApp(()=>openPremium(...a)),openTrade:(...a)=>goApp(()=>openTrade(...a)),openProfile:(...a)=>goApp(()=>openProfile(...a)),send:(...a)=>goApp(()=>send(...a))};
  if(stage==='onb')return <Ctx.Provider value={S}><Onboarding key={onbStep} start={onbStep} me={me} setMe={u=>setMe(u)} setPremium={setPremium} onDone={()=>{setMe(demo);setStage('app');toast('Welcome to Stockr')}}/><Ctx.Provider value={SJ}><ScreensMenu/></Ctx.Provider>{toastMsg&&<div className="toast"><Icon n="check" s={16}/>{toastMsg}</div>}</Ctx.Provider>;
  const pg=route.page;const ctxSym=pg==='terminal'?(route.sym||'AAPL'):null;
  const Page=pg==='home'?HomePanel:pg==='markets'?Markets:pg==='terminal'?Terminal:pg==='watchlist'?Watchlist:pg==='portfolio'?Portfolio:pg==='trending'?Trending:pg==='hub'?Hub:pg==='profile'?Profile:pg==='settings'?Settings:HomePanel;
  return <Ctx.Provider value={S}><div className={'app'+(collapsed?' col':'')}><Sidebar/><div className="main"><TopBar/><div className="body">
    {mode==='agent'?<Chat full/>:<><main className="page" id="main"><Page key={pg+(route.sym||route.user||'')}/></main>{dock&&<aside className="dock" aria-label="Stockr Agent"><div className="row" style={{padding:'12px 16px',borderBottom:'1px solid var(--line)'}}><span className="logo sm"><Icon n="spark" s={12}/></span><b className="sp">Stockr Agent</b><button className="ib sm" onClick={()=>setMsgs([])} aria-label="New chat" title="New chat"><Icon n="plus" s={16}/></button><button className="ib sm" onClick={()=>setDock(false)} aria-label="Close"><Icon n="x" s={16}/></button></div><Chat ctxSym={ctxSym}/></aside>}</>}
    </div></div><Ctx.Provider value={SJ}><ScreensMenu/></Ctx.Provider><Modals key={modal?modal.t+(modal.sym||modal.handle||''):'none'}/>{toastMsg&&<div className="toast"><Icon n="check" s={16}/>{toastMsg}</div>}</div></Ctx.Provider>}
export {App};
