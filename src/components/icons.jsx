import React,{useState,useEffect,useRef} from 'react';
import {AVC} from '../data/data';
import {QSTAT} from '../lib/quotes';
// Icon set (stroke icons by name), avatars and the Stocker loader. Each mark is defined once and reused.
const P={
shield:'M12 3l8 3v6c0 4.5-3.2 8.2-8 9-4.8-.8-8-4.5-8-9V6z',card:'M3 6h18v12H3zM3 10h18M7 15h4',mail:'M3 5h18v14H3zM3 7l9 6 9-6',keyboard:'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10',key:'M14 8a4 4 0 1 1 1.2 2.8L11 15v2H9v2H6v-2.5l6.2-6.2A4 4 0 0 1 14 8z',phone:'M7 3h10v18H7zM11 18h2',
home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',trend:'M3 17l6-6 4 4 8-8M15 7h6v6',thumb:'M7 10v11H3V10zM7 10l4-8c1.7 0 3 1.3 3 3v3h5.5a2 2 0 0 1 2 2.3l-1.4 8a2 2 0 0 1-2 1.7H7',arrowdown:'M12 5v14M6 13l6 6 6-6',ext:'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',warn:'M12 3 2 20h20zM12 10v5M12 17.5v.5',lock:'M6 11V8a6 6 0 0 1 12 0v3M5 11h14v10H5z',more:'M5 12h.01M12 12h.01M19 12h.01',back:'M15 6l-6 6 6 6',terminal:'M4 17l6-6-6-6M12 19h8',
orch:'M12 3a2 2 0 1 1 0 4a2 2 0 1 1 0-4zM5 17a2 2 0 1 1 0 4a2 2 0 1 1 0-4zM19 17a2 2 0 1 1 0 4a2 2 0 1 1 0-4zM12 7v4M12 11l-6 6M12 11l6 6',star:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',pie:'M21 12A9 9 0 1 1 12 3v9zM15 3.5A9 9 0 0 1 20.5 9H15z',
search:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',out:'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',help:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5M12 17h.01',user:'M20 21a8 8 0 0 0-16 0M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',pct:'M19 5 5 19M8 9.5a2.2 2.2 0 1 0 0-.01M16 18a2.2 2.2 0 1 0 0-.01',gem:'M6 3h12l4 6-10 12L2 9zM2 9h20M12 21 8 9l4-6 4 6z',
gift:'M20 12.5v9H4v-9M2 7.5h20v5H2zM12 21.5V7.5M12 7.5H7.5a2.5 2.5 0 1 1 0-5C11 2.5 12 7.5 12 7.5zM12 7.5h4.5a2.5 2.5 0 1 0 0-5C13 2.5 12 7.5 12 7.5z',
sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
moon:'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',left:'M19 12H5M11 6l-6 6 6 6',plus:'M12 5v14M5 12h14',up:'M12 19V5M5 12l7-7 7 7',right:'M5 12h14M13 6l6 6-6 6',check:'M5 12.5l4.5 4.5L19 7.5',
x:'M6 6l12 12M18 6 6 18',down:'M6 9l6 6 6-6',chev:'M9 6l6 6-6 6',users:'M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-1.5a4 4 0 0 0-3-3.9M16 4.2a3.5 3.5 0 0 1 0 6.6',
trophy:'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',copy:'M9 9h11v11H9zM5 15H4V4h11v1',file:'M14 3H6v18h12V7zM14 3v4h4',
panel:'M3 4h18v16H3zM9 4v16',gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',sliders:'M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6',spark:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
lgGreen:'M5 19c0-8 5-14 14-14 0 9-6 14-14 14zM5 19l7-7',lgBronze:'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',lgSilver:'M8 3l4 6 4-6M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12z',lgGold:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',lgPlatinum:'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 8l4 2.2v4.6L12 17l-4-2.2v-4.6z',lgDiamond:'M6 3h12l4 6-10 12L2 9zM2 9h20M9 3l3 6 3-6M12 21L9 9M12 21l3-12',link:'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
flame:'M12 22c4 0 7-2.7 7-6.5 0-3-2-5-3-7-1 1.5-2 2-3 2 0-3-1-6-4-8 0 4-4 6-4 12 0 4 3 7.5 7 7.5z',download:'M12 4v11M7 11l5 5 5-5M5 20h14',
lock:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',bolt:'M13 2 4 14h7l-1 8 9-12h-7z',globe:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
clip:'M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L14 7',refresh:'M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5',
share:'M4 12v7h16v-7M12 16V4M7 9l5-5 5 5',bell:'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',building:'M4 21V4h10v17M14 9h6v12M8 8h2M8 12h2M8 16h2',
clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',heart:'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z',msg:'M4 5h16v11H9l-5 4z',chat:'M12 3.5c4.7 0 8.5 3.2 8.5 7.2s-3.8 7.2-8.5 7.2c-.9 0-1.8-.1-2.6-.3L4.8 20l1.2-3.6C4.5 15.1 3.5 13 3.5 10.7 3.5 6.7 7.3 3.5 12 3.5z',
min:'M5 12h14',crown:'M3 8l4 4 5-7 5 7 4-4-2 11H5z',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'};
const Dots=()=><span className="dots" aria-hidden="true"><i/><i/><i/></span>;
const Loader=({s=16,cls=''})=><span className={"ldr "+cls} aria-hidden="true" style={{"--s":s+"px"}}><i/><i/><i/></span>;
const Busy=({on,label,children})=>on?<><Loader s={16}/>{label}</>:children;
const Icon=({n,s=18,sw=1.8,fill,color})=><svg className="ico" style={{width:s,height:s,...(color?{color}:null)}} width={s} height={s} viewBox="0 0 24 24" fill={fill||'none'} stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]}/></svg>;
/* Wordmark: type only, no icon (Uber-style). Heavy weight, tight tracking. "S" alone is used when the sidebar is collapsed. */
/* Relative freshness label: starts at 5 min and ticks up every minute */
const Ago=()=>{const [m,setM]=React.useState(5);const [,r]=React.useState(0);React.useEffect(()=>{const t=setInterval(()=>{setM(x=>x+1);r(x=>x+1)},15000);return ()=>clearInterval(t)},[]);
  if(QSTAT.mode==='live'&&QSTAT.at){const sec=Math.max(0,Math.round((Date.now()-QSTAT.at)/1000));return <span>{sec<45?'seconds':Math.round(sec/60)+' min'} ago (live)</span>}
  if(QSTAT.mode==='snapshot')return <span>{QSTAT.asof||'the last snapshot'} (snapshot)</span>;
  return <span>{m} mins ago</span>};
// Onboarding wordmark: hover, focus or tap reveals a light-green "Up" (StockerUp). Decorative, so the name stays "Stocker".
function WordmarkUp({size=28,inv}){const [on,setOn]=useState(false);const t=useRef(0);
  const tap=()=>{setOn(true);clearTimeout(t.current);t.current=setTimeout(()=>setOn(false),2600)};useEffect(()=>()=>clearTimeout(t.current),[]);
  return <button type="button" className={'wm wmup'+(on?' on':'')} style={{fontSize:size,color:inv?'#fff':'var(--fg)'}} aria-label="Stocker" onMouseEnter={()=>setOn(true)} onMouseLeave={()=>{clearTimeout(t.current);setOn(false)}} onFocus={()=>setOn(true)} onBlur={()=>setOn(false)} onClick={tap}>Stocker<span className="up" aria-hidden="true">Up</span></button>}
const Wordmark=({size=28,inv,short})=><span className="wm" style={{fontSize:size,color:inv?'#fff':'var(--fg)'}} role="img" aria-label="Stocker">{short?'S':'Stocker'}</span>;
// Company letter circles were removed: they repeated the ticker and added no information. User avatars are separate (Avatar) and stay.
const CoLogo=()=>null;
const Avatar=({u,s=36})=>{const [bad,setBad]=useState(false);const ph=u.photo&&!bad&&/^https:\/\//.test(u.photo)?u.photo:null;   // profile photo (from Google sign-in), falling back to initials
  return <span className="av" style={{width:s,height:s,fontSize:s*.38,background:AVC[(u.hue||0)%AVC.length],overflow:'hidden'}}>{ph?<img src={ph} alt="" width={s} height={s} referrerPolicy="no-referrer" onError={()=>setBad(true)} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>:(u.name||u.handle||'?').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}</span>};
export {Ago, Avatar, Busy, CoLogo, Dots, Icon, Loader, P, Wordmark, WordmarkUp};
