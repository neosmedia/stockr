import React,{useEffect} from 'react';
import {COMP, ETFX, FACTS, SYMS, mkComp} from '../data/data';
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
const _fl={k:'',t:0,p:null};   // one request at a time, and the same symbols are not asked for twice inside 15 seconds
async function fetchLive(syms){
  const k=syms.join(',');if(_fl.p&&_fl.k===k)return _fl.p;if(_fl.k===k&&Date.now()-_fl.t<15000)return null;
  _fl.k=k;_fl.p=fetchLive0(syms).finally(()=>{_fl.t=Date.now();_fl.p=null});return _fl.p}
async function fetchLive0(syms){
  const base=((typeof window!=='undefined'&&window.STOCKER_CONFIG&&window.STOCKER_CONFIG.supabaseUrl)||'').replace(/\/+$/,'');if(!base||!syms.length)return null;
  const key=window.STOCKER_CONFIG.supabaseAnonKey||'';
  try{const r=await fetch(base+'/functions/v1/quotes?symbols='+encodeURIComponent(syms.join(',')),{headers:{apikey:key,Authorization:'Bearer '+key}});if(!r.ok)return null;const j=await r.json();return j&&j.quotes?j.quotes:null}catch(e){return null}
}
// Symbols worth refreshing now: the open page, favourites and watchlist first, then the largest US-listed names. Capped so the free tier of the data provider is not exhausted.
function wantedQuotes(first,max=40){const seen=new Set(),out=[];const add=q=>{const c=COMP[q];if(c&&!c.ipo&&!c.cmd&&c.ccy==='USD'&&!seen.has(q)){seen.add(q);out.push(q)}};first.forEach(add);[...SYMS].sort((a,b)=>COMP[b].mcap-COMP[a].mcap).forEach(add);return out.slice(0,max)}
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
    const vis=()=>{if(!document.hidden&&!dead){clearTimeout(t);tick()}};   // refresh as soon as the tab is visible again
    document.addEventListener('visibilitychange',vis);
    return()=>{dead=true;clearTimeout(t);document.removeEventListener('visibilitychange',vis)};
  },[key]);
}

// ---- Universe: search every US ticker and load any company on demand (needs the Supabase setup in SETUP-UNIVERSE.md) ----
const REMOTE=(()=>{const c=(typeof window!=='undefined'&&window.STOCKER_CONFIG)||{};return /^https?:/.test(c.supabaseUrl||'')&&c.supabaseAnonKey?{url:c.supabaseUrl.replace(/\/+$/,''),key:c.supabaseAnonKey}:null})();
const remoteHeaders=()=>({apikey:REMOTE.key,Authorization:'Bearer '+REMOTE.key});
async function searchSecurities(q){
  const t=String(q||'').replace(/[^A-Za-z0-9 .&'-]/g,'').trim();if(!REMOTE||!t)return[];
  try{const r=await fetch(REMOTE.url+'/rest/v1/rpc/search_securities',{method:'POST',headers:{...remoteHeaders(),'Content-Type':'application/json'},body:JSON.stringify({q:t,lim:8})});if(!r.ok)return[];const j=await r.json();return Array.isArray(j)?j.filter(x=>x&&x.sym&&!COMP[x.sym]):[]}catch(e){return[]}
}
const _loading={};
async function ensureCompany(sym){
  sym=String(sym||'').toUpperCase();
  if(COMP[sym])return COMP[sym];
  if(!REMOTE||!/^[A-Z]{1,6}(\.[A-Z])?$/.test(sym))return null;
  if(_loading[sym])return _loading[sym];
  _loading[sym]=(async()=>{
    try{
      const r=await fetch(REMOTE.url+'/functions/v1/company?symbol='+encodeURIComponent(sym),{headers:remoteHeaders()});
      if(!r.ok)return null;const j=await r.json();const p=j&&j.profile;if(!p||!j.quote||!(j.quote.p>0))return null;
      const m=j.metrics||{},rt=j.rating;let seed=0;for(const ch of sym)seed=(seed*31+ch.charCodeAt(0))%9973;seed+=60;
      const etf=/\b(ETF|ETN|TRUST|FUND)\b/i.test(p.name||'')&&!p.sector;
      if(etf)ETFX[sym]={er:null,iss:'n/a',hold:'n/a',idx:'n/a'};
      const blurb=`${p.name} trades on ${p.ex}${p.sector?' in '+p.sector.toLowerCase():''}${p.country?' and is based in '+p.country:''}.`;
      const c=mkComp([sym,p.name,p.ex||'US','USD',+j.quote.p,j.quote.c==null?null:+j.quote.c,p.mcap||0,m.pe>0?+m.pe:null,m.div>0?+m.div:0,p.sector||'Other',seed,'Not available','',blurb,.02],900+seed%90,true);
      c.hi52=m.hi52||null;c.lo52=m.lo52||null;c.logoUrl=p.logo||null;
      if(rt){const n=rt.buy+rt.hold+rt.sell;if(n>0){c.tg.n=n;c.rating=rt.buy>=rt.hold&&rt.buy>=rt.sell?'Buy':rt.sell>rt.buy&&rt.sell>=rt.hold?'Sell':'Hold';c.tg.rating=c.rating}}
      c.live=true;c.asof=j.cached?'Provider data, cached for a day':'Provider data, just loaded';c.note='';
      FACTS[sym]=[p.website||null,null,p.country||null,null,p.sector||null,null,null];
      return c;
    }catch(e){return null}
  })();
  const out=await _loading[sym];delete _loading[sym];return out;
}
const QuoteStatus=()=>{const m=QSTAT.mode;const t=QSTAT.at?new Date(QSTAT.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'';
  if(m==='live')return <span className="muted" style={{display:'inline-flex',alignItems:'center',gap:6}}><span aria-hidden="true" style={{width:7,height:7,borderRadius:99,background:'var(--brand)'}}/>Live US quotes, updated {t}</span>;
  if(m==='snapshot')return <span className="muted">Prices from snapshot{QSTAT.asof?' of '+QSTAT.asof:''}</span>;
  return <span className="muted">Illustrative data</span>};
export {QSTAT, QuoteStatus, REMOTE, _fl, _loading, applyQuotes, ensureCompany, fetchLive, fetchLive0, loadSnapshot, remoteHeaders, searchSecurities, useQuoteFeed, wantedQuotes};
