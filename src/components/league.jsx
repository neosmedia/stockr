import React from 'react';
import {mulberry} from '../data/data';
import {LEAGUES, leagueOf} from '../lib/helpers';
import {useS} from '../lib/context';
import {AUTH} from '../lib/auth';
// League shields, the streak flame and the trade import flow. League colors come from LEAGUES in HELPERS.
const streakBonus=n=>n>=30?2:n>=7?1:0;
function leagueFor(u,self,simRet){const base=leagueOf(self?simRet:u.ret);return Math.min(LEAGUES.length-1,base+streakBonus(streakFor(u,self).n))}
function streakFor(u,self){if(self)return AUTH.live?{n:u.streak||0,best:u.best||0}:{n:12,best:31};const r=mulberry((u.rank||1)*13);const n=Math.round(4+r()*60);return {n,best:n+Math.round(r()*40)}}
// League icons: each league has its own shape (leaf, shield with 1 chevron, shield with 2 chevrons, shield with a star, hexagon, gem) so they read without colour. Tinted fill in the league colour.
const LG_SHIELD='M12 2.5 L19.5 5.5 V11.5 C19.5 16.5 16.2 20 12 21.5 C7.8 20 4.5 16.5 4.5 11.5 V5.5 Z';
const LeagueBadge=React.memo(LeagueBadgeBase);
function LeagueBadgeBase({i,s=40,tile}){const l=LEAGUES[i],c=l.col,k=l.k,tint={fill:c,fillOpacity:.16,stroke:c,strokeWidth:1.7,strokeLinejoin:'round',strokeLinecap:'round'},ln={fill:'none',stroke:c,strokeWidth:1.7,strokeLinejoin:'round',strokeLinecap:'round'};
  const g=<svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" style={{flex:'none',display:'inline-block'}}>
    {k==='green'&&<path d="M4 20 C4 11 11 4.5 20 4 L18.4 13 H14.5 V16.1 C11.5 17.9 8.6 17.4 6.2 17.3 V20 Z" {...tint} fillOpacity=".55"/>}
    {(k==='bronze'||k==='silver'||k==='gold')&&<path d={LG_SHIELD} {...tint} fillOpacity=".55"/>}
    {k==='bronze'&&<path d="M8.5 11.5 L12 14.5 L15.5 11.5" {...ln} stroke="#7A4210"/>}
    {k==='silver'&&<path d="M8.5 9.5 L12 12.5 L15.5 9.5 M8.5 13.5 L12 16.5 L15.5 13.5" {...ln} stroke="#4A5460"/>}
    {k==='gold'&&<polygon points="12,7.4 13.2,10.3 16.4,10.5 13.9,12.5 14.8,15.6 12,13.9 9.2,15.6 10.1,12.5 7.6,10.5 10.8,10.3" fill="#7A5200" stroke="#7A5200" strokeWidth=".8" strokeLinejoin="round"/>}
    {k==='platinum'&&<><defs><linearGradient id="lgPlatA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F3F5F8"/><stop offset="1" stopColor="#8F9BAA"/></linearGradient><clipPath id="lgPlatC"><path d="M12 2.5 L20 7.25 V16.75 L12 21.5 L4 16.75 V7.25 Z"/></clipPath></defs><path d="M12 2.5 L20 7.25 V16.75 L12 21.5 L4 16.75 V7.25 Z" fill="url(#lgPlatA)" stroke="#6F7B8A" strokeWidth="1.7" strokeLinejoin="round"/><g clipPath="url(#lgPlatC)"><path d="M2 14.5 L14.5 2 H18 L5.5 16.5 Z" fill="#fff" fillOpacity=".65"/><path d="M9 22 L22 9 V12 L12 22 Z" fill="#fff" fillOpacity=".35"/></g></>}
    {k==='diamond'&&<><path d="M7 4 H17 L21.5 9.5 L12 21 L2.5 9.5 Z" {...tint} fillOpacity=".55"/><path d="M2.5 9.5 H21.5 M8.5 9.5 L12 15 L15.5 9.5" {...ln} stroke="#1B4BA6"/></>}
  </svg>;
  return tile?<span style={{display:'grid',placeItems:'center',flex:'none',width:Math.round(s*1.45),height:Math.round(s*1.45),borderRadius:Math.round(s*.42),background:`color-mix(in srgb,${c} 16%,var(--bg))`}}>{g}</span>:g}
// League ladder: all six badges with the return each needs. The trader's current league is marked.
function LeagueLadder(){const S=useS();const cur=leagueFor(S.me,true,S.simRet);
  return <div className="card flat col" style={{gap:6}} aria-label="League ladder"><div className="muted" style={{fontSize:12,fontWeight:600,marginBottom:2}}>League ladder</div>
    {LEAGUES.map((l,i)=>i).reverse().map(i=>{const l=LEAGUES[i],on=i===cur;return <div key={l.k} className="row" style={{gap:10,alignItems:'center',padding:'5px 8px',borderRadius:8,background:on?'var(--bg2)':'transparent'}}><LeagueBadge i={i} s={24}/><b style={{fontSize:14,fontWeight:on?700:500}}>{l.n}</b><span className="sp"/>{on&&<span className="tag">You</span>}<span className="muted num" style={{fontSize:12}}>{l.rng}</span></div>})}
    <div className="muted" style={{fontSize:12,marginTop:2}}>Set by realized return on your practice account. A streak can lift you one league.</div></div>}
// Streak badge: same drawing style as the league badges (tinted fill, round line, solid centre). A flame in orange; grey when there is no streak.
const STREAK_COL='#f2700c';
function StreakFlame({s=40,tile,on=true}){const c=on?STREAK_COL:'var(--fg3)',tint={fill:c,fillOpacity:.16,stroke:c,strokeWidth:1.7,strokeLinejoin:'round',strokeLinecap:'round'};
  const g=<svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" style={{flex:'none',display:'inline-block'}}><path d="M12.4 2.5C13 6 15.2 7.6 17 9.8 18.6 11.7 19.5 13.5 19.5 15.6 19.5 19.2 16.2 21.8 12 21.8S4.5 19.2 4.5 15.6C4.5 13.2 5.6 11.5 7 10.2 7.3 11.8 8.1 12.7 9.1 13.1 8.7 9.2 10 5.2 12.4 2.5Z" {...tint}/><path d="M12 21.8C9.7 21.8 8.3 20.3 8.3 18.4 8.3 16.3 10 15.2 10.7 13.4 12.6 14.8 15.7 16.2 15.7 18.4 15.7 20.3 14.3 21.8 12 21.8Z" fill={c} stroke={c} strokeWidth="1" strokeLinejoin="round"/></svg>;
  return tile?<span style={{display:'grid',placeItems:'center',flex:'none',width:Math.round(s*1.45),height:Math.round(s*1.45),borderRadius:Math.round(s*.42),background:`color-mix(in srgb,${c} 16%,var(--bg))`}}>{g}</span>:g}
function applyTrades(h0,rows){const h={...h0};const out=rows.map(r=>{if(r.err)return r;const x=h[r.sym]||{sh:0,avg:0};
    if(r.side==='buy'){h[r.sym]={sh:x.sh+r.qty,avg:(x.sh*x.avg+r.qty*r.px)/(x.sh+r.qty)};return {...r,ok:true}}
    if(r.qty>x.sh+1e-9)return {...r,err:'Sells '+r.qty+' but only '+x.sh+' held'};
    const left=x.sh-r.qty;if(left<=1e-9)delete h[r.sym];else h[r.sym]={...x,sh:left};return {...r,ok:true}});
  return {h,rows:out}}
export {LG_SHIELD, LeagueBadge, LeagueBadgeBase, LeagueLadder, STREAK_COL, StreakFlame, applyTrades, leagueFor, streakBonus, streakFor};
