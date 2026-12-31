import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {COMP, SYMS} from '../data/data';
// Three sources, best first: live (Supabase edge function "quotes", which calls Finnhub with a server-side key), snapshot (public/quotes-snapshot.json, refreshed by scripts/quotes-snapshot.mjs) and sample data.
const QSTAT={mode:'sample',at:null,asof:null,n:0};
function applyQuotes(map,mode){
  let n=0;
  Object.entries(map||{}).forEach(([s,q])=>{
    const c=COMP[s];if(!c||!q||!(+q.p>0))return;
    const old=c.price,np=+(+q.p).toFixed(2);
    if(c.mcap&&old>0)c.mcap=+(c.mcap*np/old).toFixed(2);
    c.price=np;if(q.c!=null&&isFinite(q.c))c.chg=+(+q.c).toFixed(2);
    if(c.Y)c.Y[c.Y.length-1]=np;if(c.D1)c.D1[c.D1.length-1]=np;if(c.W1)c.W1[c.W1.length-1]=np;
    c.live=mode==='live';c.asof=mode==='live'?'Live quote':'Snapshot';c.note=mode==='live'?'Price and daily change from the live feed. Other fields are illustrative.':'Price and daily change from the latest snapshot. Other fields are illustrative.';
    n++;
  });
  if(n){QSTAT.mode=mode;QSTAT.at=Date.now();QSTAT.n=n}
  return n;
}
async function loadSnapshot(){
  try{const r=await fetch('/quotes-snapshot.json',{cache:'no-cache'});if(!r.ok)return 0;const j=await r.json();if(!j||!j.quotes)return 0;QSTAT.asof=j.asof||null;return applyQuotes(j.quotes,'snapshot')}catch(e){return 0}
}
async function fetchLive(syms){
  const base=((typeof window!=='undefined'&&window.STOCKR_CONFIG&&window.STOCKR_CONFIG.supabaseUrl)||'').replace(/\/+$/,'');if(!base||!syms.length)return null;
  const key=window.STOCKR_CONFIG.supabaseAnonKey||'';
  try{const r=await fetch(base+'/functions/v1/quotes?symbols='+encodeURIComponent(syms.join(',')),{headers:{apikey:key,Authorization:'Bearer '+key}});if(!r.ok)return null;const j=await r.json();return j&&j.quotes?j.quotes:null}catch(e){return null}
}
// Symbols worth refreshing now: the open page, favourites and watchlist first, then the largest US-listed names. Capped so the free tier of the data provider is not exhausted.
function wantedQuotes(first,max=40){const seen=new Set(),out=[];const add=q=>{const c=COMP[q];if(c&&!c.ipo&&c.ccy==='USD'&&!seen.has(q)){seen.add(q);out.push(q)}};first.forEach(add);[...SYMS].sort((a,b)=>COMP[b].mcap-COMP[a].mcap).forEach(add);return out.slice(0,max)}
function useQuoteFeed(first,onChange,ms=20000){
  const key=first.join(',');
  useEffect(()=>{
    let dead=false,t=0;
    const tick=async()=>{
      if(dead)return;
      if(!document.hidden){const q=await fetchLive(wantedQuotes(first));if(!dead&&q&&applyQuotes(q,'live'))onChange()}
      t=setTimeout(tick,ms);
    };
    loadSnapshot().then(n=>{if(!dead&&n)onChange()});
    tick();
    return()=>{dead=true;clearTimeout(t)};
  },[key]);
}
const QuoteStatus=()=>{const m=QSTAT.mode;const t=QSTAT.at?new Date(QSTAT.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'';
  if(m==='live')return <span className="muted" style={{display:'inline-flex',alignItems:'center',gap:6}}><span aria-hidden="true" style={{width:7,height:7,borderRadius:99,background:'var(--brand)'}}/>Live US quotes, updated {t}</span>;
  if(m==='snapshot')return <span className="muted">Prices from snapshot{QSTAT.asof?' of '+QSTAT.asof:''}</span>;
  return <span className="muted">Illustrative data</span>};
export {QSTAT, QuoteStatus, applyQuotes, fetchLive, loadSnapshot, useQuoteFeed, wantedQuotes};
