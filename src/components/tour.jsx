import React,{useState,useEffect,useRef} from 'react';
import {Icon} from './icons';
import {useS} from '../lib/context';
// Optional mini tour. Pops over the real screen, ringing each spot with a pulsing dot. Offered once after sign-up; also reachable from the agent ("show me around") and the command bar (TOUR).
const TOUR_KEY='stocker_tour';
const TOUR_STEPS=[
 {t:'Welcome to Stocker',b:'A one minute tour of where things are. Use the buttons or the arrow keys, and skip any time.'},
 {sel:'[data-tour=composer]',page:'home',t:'Ask Stocker Intelligence',b:'Type a question or @mention a company. It researches, compares and draws tables and charts. Try: Compare @NVDA and @AMD.'},
 {sel:'[data-tour=nav-markets]',t:'Markets',b:'Every exchange in one place. Browse stocks and IPOs, open a company, and buy or sell from its page.'},
 {sel:'[data-tour=search]',t:'Search and commands',b:'Find any company or trader. Type a code such as NVDA GP for a chart or PORT for your portfolio.'},
 {sel:'[data-tour=nav-portfolio]',page:'portfolio',t:'Your $5,000 play money account',b:'Practice with no risk. Closed trades set your league. A red dot means something is ready to claim.'},
 {sel:'[data-tour=gemshop]',page:'portfolio',t:'Gems',b:'Spin the daily wheel for 1 to 10 free gems every 24 hours. Spend 10 gems on $5,000 more paper cash and add it to your balance whenever you like.'},
 {sel:'[data-tour=hub-Feed]',page:'hub',t:'Hub: feed and network',b:'Follow traders, like and reply, copy a trader, and make a call on where a stock closes. Others vote and the crowd odds update.'},
 {sel:'[data-tour=nav-challenge]',t:'Weekly challenge',b:'Every week you and eight AI agents start with $5,000. See who finishes on top.'},
 {sel:'[data-tour=bell]',t:'Notifications',b:'Follows, likes, replies, copies and votes land here. A red dot means something is new.'},
 {t:'You are set',b:'Ask the agent for help any time. Try: How do gems work? or Show me around.'}];
const tourSeen=()=>{try{return !!localStorage.getItem(TOUR_KEY)}catch(e){return false}};
const tourMark=v=>{try{localStorage.setItem(TOUR_KEY,v)}catch(e){}};

function Tour(){const S=useS();const i=S.tour;const st=i!=null?TOUR_STEPS[i]:null;const [r,setR]=useState(null);const nextRef=useRef(null);const last=i===TOUR_STEPS.length-1;
  useEffect(()=>{if(i==null)return;const s=TOUR_STEPS[i];if(s.page&&S.route.page!==s.page)S.go(s.page)},[i]);
  useEffect(()=>{if(i==null){setR(null);return}let alive=true,t;const s=TOUR_STEPS[i];let first=true;
    const find=()=>{if(!alive)return;const el=s.sel?document.querySelector(s.sel):null;
      if(el&&el.offsetParent!==null){if(first){first=false;try{el.scrollIntoView({block:'nearest'})}catch(e){}}const b=el.getBoundingClientRect();setR(o=>o&&o.x===b.x&&o.y===b.y&&o.w===b.width&&o.h===b.height?o:{x:b.x,y:b.y,w:b.width,h:b.height})}else setR(o=>o?null:o);
      t=setTimeout(find,250)};
    find();return()=>{alive=false;clearTimeout(t)}},[i,S.route.page,S.mode]);
  useEffect(()=>{if(i==null)return;const k=e=>{if(e.key==='Escape')S.endTour(false);else if(e.key==='ArrowRight')S.tourGo(1);else if(e.key==='ArrowLeft')S.tourGo(-1)};document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k)},[i]);
  useEffect(()=>{if(i!=null&&nextRef.current)nextRef.current.focus({preventScroll:true})},[i]);
  if(i==null)return null;
  const vw=window.innerWidth,vh=window.innerHeight,W=Math.min(330,vw-24),small=vw<600;let pos;
  if(small)pos={left:12,right:12,bottom:12};
  else if(!r)pos={left:Math.max(12,(vw-W)/2),top:Math.max(12,vh/2-110)};
  else if(r.x+r.w+16+W<vw-12&&r.x<280)pos={left:r.x+r.w+16,top:Math.max(12,Math.min(vh-230,r.y-8))};
  else{const top=r.y+r.h+16;pos={left:Math.max(12,Math.min(vw-W-12,r.x+r.w/2-W/2)),top:top+210>vh?Math.max(12,r.y-226):top}}
  return <><div className={'tour-shield'+(r?'':' dim')} onClick={e=>e.stopPropagation()}/>
    {r&&<><div className="tour-ring" style={{left:r.x-6,top:r.y-6,width:r.w+12,height:r.h+12}}/><span className="tour-dot" style={{left:r.x+r.w-2,top:r.y-10}} aria-hidden="true"/></>}
    <div className="tour-pop" role="dialog" aria-modal="true" aria-label="Guided tour" aria-live="polite" style={{...pos,width:small?'auto':W}}>
      <div className="row" style={{gap:8}}><b className="sp" style={{fontSize:16}}>{st.t}</b><button className="ib sm" onClick={()=>S.endTour(false)} aria-label="Close tour"><Icon n="x" s={16}/></button></div>
      <p className="muted" style={{fontSize:14,lineHeight:1.55}}>{st.b}</p>
      <div className="row" style={{gap:8}}><div className="tour-dots" aria-label={'Step '+(i+1)+' of '+TOUR_STEPS.length}>{TOUR_STEPS.map((_,k)=><i key={k} className={k===i?'on':k<i?'done':''}/>)}</div><span className="sp"/>
        {!last&&<button className="btn xs out" onClick={()=>S.endTour(false)}>Skip</button>}{i>0&&<button className="btn xs out" onClick={()=>S.tourGo(-1)}>Back</button>}
        <button ref={nextRef} className="btn xs go" onClick={()=>last?S.endTour(true):S.tourGo(1)}>{last?'Done':i===0?'Start':'Next'}</button></div></div></>}

// One-time offer after sign-up. Never forced.
function TourOffer(){const S=useS();const [show,setShow]=useState(false);
  useEffect(()=>{if(tourSeen()||S.tour!=null)return;const t=setTimeout(()=>setShow(true),1800);return()=>clearTimeout(t)},[]);
  if(!show||S.tour!=null||S.modal||S.route.page!=='home'||tourSeen())return null;   // only on Home, so it never covers order tickets or forms
  return <div className="tour-offer card col" role="region" aria-label="Quick tour"><b>Want a one minute tour?</b><span className="muted" style={{fontSize:13}}>We will point out the main spots. You can skip it.</span>
    <div className="row" style={{gap:8}}><button className="btn xs out" onClick={()=>{tourMark('skip');setShow(false)}}>No thanks</button><button className="btn xs pri" onClick={()=>{setShow(false);S.startTour()}}>Show me around</button></div></div>}
export {TOUR_KEY, TOUR_STEPS, Tour, TourOffer, tourMark, tourSeen};
