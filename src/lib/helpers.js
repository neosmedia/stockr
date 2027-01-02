import React from 'react';
import {COMP, DISP, FX, SYM, SYMS, mulberry} from '../data/data';
import {streakFor} from '../components/league';
const REF_GEMS=25;   // gems the referrer earns for each person who joins with their link. Mirrors claim_referral() in supabase/referral-gems.sql.
// Pure helpers with no UI: number and date formatting, seeded random walks for illustrative charts, league definitions, and trade maths.
const fmt=(n,d=2)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const price=c=>SYM[c.ccy]+fmt(c.price,c.price>=1000?0:2);
const pct=n=>n==null?'—':(n>=0?'+':'−')+Math.abs(n).toFixed(2)+'%';
// Leagues, lowest to highest. Everyone starts in Green with a $5,000 practice account. The league is set by realized return on it
// (profit and loss from closed trades, as a % of the $5,000). Returns are calculated by the server, never editable by the user.
const SIM_START=5000;
const LEAGUES=[
 {k:'green',n:'Green',min:-Infinity,rng:'Under 2%',ic:'lgGreen',col:'#53AD68',note:'Where every trader starts'},
 {k:'bronze',n:'Bronze',min:2,rng:'2% to 10%',ic:'lgBronze',col:'#C77B30',note:'Learning the ropes'},
 {k:'silver',n:'Silver',min:11,rng:'11% to 25%',ic:'lgSilver',col:'#8a94a0',note:'Steady and consistent'},
 {k:'gold',n:'Gold',min:26,rng:'26% to 40%',ic:'lgGold',col:'#d99a00',note:'A trusted voice in the Hub'},
 {k:'platinum',n:'Platinum',min:41,rng:'41% to 60%',ic:'lgPlatinum',col:'#8490A0',note:'Rare, hard-earned form'},
 {k:'diamond',n:'Diamond',min:61,rng:'61% or more',ic:'lgDiamond',col:'#4A86EE',note:'The top of the ladder'}];
const leagueOf=ret=>{let i=0;LEAGUES.forEach((l,j)=>{if((ret||0)>=l.min)i=j});return i};
const rp=n=>(n>=0?'+':'−')+Math.abs(n).toFixed(1)+'%';
// ---- History: one timeline of everything a trader did: buys, sells (with realized %) and rewards (streaks, league promotions, join bonus).
// Fake traders get a deterministic, randomized history seeded by their Stocker ID, so it is stable between visits. Live users read their own fills.
const TODAY=new Date(2026,11,30);
const dayLabel=(ago,min)=>{const d=new Date(TODAY);d.setDate(d.getDate()-ago);return d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})+(min==null?'':' · '+String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0'))};
const HIST={};
function historyFor(u){
  if(HIST[u.handle])return HIST[u.handle];
  const r=mulberry(parseInt(u.sid,10)||7);const ev=[];let id=0;const w=(u.win||60)/100;
  const add=(ago,min,o)=>ev.push({id:u.handle+(id++),ago,min,d:dayLabel(ago,min),...o});
  const star=u.handle==='tyler_ltd';const pool=star?['MU','AMD','SNDK','DELL','PANW','CRWD','OKTA','FTNT','NVDA','AVGO','STX','WDC','PLTR','MRNA']:SYMS;   // Tyler trades the 2026 leaders
  const n=star?48:14+Math.floor(r()*16);
  for(let k=0;k<n;k++){
    const sym=pool[Math.floor(r()*pool.length)],c=COMP[sym];const px=+(c.price*(.85+r()*.3)).toFixed(2);
    const qty=Math.max(1,Math.round((60+r()*320)/(px*c.fx)));const ago=1+Math.floor(r()*88),min=Math.floor(r()*1440);
    add(ago,min,{t:'buy',sym,qty,px});
    if(r()<(star?.85:.55)){const pl=r()<w?+((star?4:1)+r()*(star?36:14)).toFixed(1):-+(1+r()*(star?4:8)).toFixed(1);add(Math.max(0,ago-1-Math.floor(r()*18)),Math.floor(r()*1440),{t:'sell',sym,qty,px:+(px*(1+pl/100)).toFixed(2),plPct:pl})}}
  const st=streakFor(u,false);[7,14,30,60].forEach(m=>{if(m<=st.best)add(Math.floor(r()*80),Math.floor(r()*1440),{t:'reward',title:m+'-day streak',detail:'Streak badge earned'})});
  const lg=leagueOf(u.ret);for(let i=1;i<=lg;i++)add(Math.floor(r()*70),Math.floor(r()*1440),{t:'reward',title:'Promoted to '+LEAGUES[i].n,detail:'Return reached '+LEAGUES[i].rng.replace(' or more','+')});
  add(95+Math.floor(r()*60),Math.floor(r()*1440),{t:'reward',title:'Joined Stocker',detail:'$5,000 play money added'});
  ev.sort((a,b)=>a.ago-b.ago||a.min-b.min);return HIST[u.handle]=ev}
// Winning trades: a trader's closed trades with a gain, best first. Each has an entry and exit price so it can be copied at today's price.
function winningTrades(u){return historyFor(u).filter(e=>e.t==='sell'&&e.plPct>0).sort((a,b)=>b.plPct-a.plPct).slice(0,5).map(e=>({...e,entry:+(e.px/(1+e.plPct/100)).toFixed(2)}))}
// Socials: validate and normalise. Returns {v:value to store or '', err}.
const SOCIALS=[
 {k:'linkedin',db:'linkedin',l:'LinkedIn URL',ph:'https://www.linkedin.com/in/yourname',ic:'link',url:v=>v},
 {k:'x',db:'x_handle',l:'X username',ph:'yourname',ic:'x',pre:'@',url:v=>'https://x.com/'+v},
 {k:'telegram',db:'telegram',l:'Telegram username',ph:'yourname',ic:'msg',pre:'@',url:v=>'https://t.me/'+v},
 {k:'discord',db:'discord',l:'Discord handle',ph:'yourname',ic:'users',pre:'@',url:null}];
function cleanSocial(k,raw){let v=(raw||'').trim();if(!v)return {v:''};
 if(k==='linkedin'){if(!/^https:\/\/([a-z0-9-]+\.)?linkedin\.com\/[A-Za-z0-9_%.\/?=&-]{1,200}$/i.test(v))return {v:'',err:'Enter a full LinkedIn link that starts with https://www.linkedin.com/'};return {v}}
 v=v.replace(/^@/,'');
 if(k==='x')return /^[A-Za-z0-9_]{1,15}$/.test(v)?{v}:{v:'',err:'X usernames use letters, numbers and _ (up to 15).'};
 if(k==='telegram')return /^[A-Za-z0-9_]{5,32}$/.test(v)?{v}:{v:'',err:'Telegram usernames are 5 to 32 letters, numbers or _.'};
 v=v.toLowerCase();return /^[a-z0-9_.]{2,32}$/.test(v)?{v}:{v:'',err:'Discord handles use lowercase letters, numbers, _ and . (2 to 32).'}}
const cap=b=>b==null?'n/a':b>=1000?'$'+(b/1000).toFixed(2)+'T':'$'+b.toFixed(b<10?1:0)+'B';
const usd=n=>'$'+fmt(n,0);
// Account amounts (US dollars) shown in the display currency. Whole units, like usd().
const mny=(n,code)=>{code=code||DISP.code;const v=Number(n)/(FX[code]||1);return (v<0?'−':'')+(SYM[code]||'$')+fmt(Math.abs(v),0)};
// Short form for tight spaces: $950, $5.1K, $1.2M. One decimal, a trailing .0 is dropped.
const mnyShort=(n,code)=>{code=code||DISP.code;const v=Number(n)/(FX[code]||1),a=Math.abs(v),sg=(v<0?'−':'')+(SYM[code]||'$');if(a<1000)return sg+fmt(a,0);let k=Math.round(a/100)/10;if(k<1000)return sg+String(k)+'K';let m=Math.round(a/1e5)/10;return sg+String(m)+'M'};
const dir=n=>n==null?'':n>=0?'pos':'neg';
const pe1=c=>c.pe?c.pe.toFixed(1)+'x':'n/a';
const dv=c=>c.div==null?'n/a':c.div.toFixed(2)+'%';
function rangeData(c,r){if(r==='1D')return c.D1;if(r==='1W')return c.W1;const h=c.hist||1300;const n={'1M':22,'3M':65,'1Y':260}[r];if(n)return c.Y.slice(-Math.min(n,h));const k=h<300?1:5;return c.Y.slice(-h).filter((_,i)=>i%k===k-1)}
const DAYS={'1W':7,'1M':30,'3M':91,'1Y':365,'5Y':1826};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function labelAt(range,f){if(range==='1D'){const m=570+390*f;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.round(m%60)).padStart(2,'0')}
  const d=new Date(Date.now()-DAYS[range]*864e5*(1-f));return range==='5Y'?MON[d.getMonth()]+' '+String(d.getFullYear()).slice(2):MON[d.getMonth()]+' '+d.getDate()}
function ret1y(c){const y=c.Y.slice(-Math.min(260,c.hist||1300));return (y[y.length-1]/y[0]-1)*100}
// Company lookup from free text: @mentions, tickers (NVDA, or lowercase nvda for 3+ letters) and company names.
let _NI=null;const NAMEIDX=()=>_NI||(_NI=(()=>{const m={};SYMS.forEach(q=>{const n=COMP[q].name.toLowerCase().replace(/[.,'\u2019]/g,'');m[n]=q;m[n.split(' ')[0]]=q});
  return Object.assign(m,{google:'GOOGL',alphabet:'GOOGL',novo:'NVO','novo nordisk':'NVO',lilly:'LLY','eli lilly':'LLY','palo alto':'PANW','western digital':'WDC',jpmorgan:'JPM','jp morgan':'JPM',mcdonalds:'MCD',mcdonald:'MCD',coke:'KO',cocacola:'KO','coca-cola':'KO','micro devices':'AMD',facebook:'META',tpu:'GOOGL'})})());
function findSyms(t){const out=[];const add=q=>{if(COMP[q]&&!out.includes(q))out.push(q)};
  (t.match(/@[A-Za-z0-9]+/g)||[]).forEach(m=>add(m.slice(1).toUpperCase()));
  (t.match(/\b[A-Za-z]{2,5}\b/g)||[]).forEach(w=>{const u=w.toUpperCase();if(COMP[u]&&(w===u||w.length>=3)&&!['IT','AI','ANT'].includes(u)||(u==='ANT'&&w==='ANT'))add(u)});
  const l=t.toLowerCase().replace(/[.,'\u2019]/g,'');const NI=NAMEIDX();Object.keys(NI).forEach(k=>{if(k.length>=4&&new RegExp('\\b'+k.replace(/[-\/\\^$*+?.()|[\]{}]/g,'\\$&')+'\\b').test(l))add(NI[k])});
  if(/\banthropic\b/i.test(t))add('ANT');return out}

/* Numbers are set in mono. Leaf elements whose text is a number get data-n; jumbo numbers (28px and up) get data-j and keep DM Sans. */
const MONO_RE=/^[\s$\u20ac\u00a3\u00a5+\-\u2212\u2013~\u2248<>.,%()\d\/:xX\u00d7KMBTkmbt\u2191\u2193\u25b2\u25bc#]*\d[\s$\u20ac\u00a3\u00a5+\-\u2212\u2013~\u2248<>.,%()\d\/:xX\u00d7KMBTkmbt\u2191\u2193\u25b2\u25bc#]*$/;
function monoScan(root){
  if(!root||root.nodeType!==1)return;
  const els=[root,...root.querySelectorAll('td,th,span,b,strong,div,p,small,em,i,li,a,button,label,dd,dt,output,text,tspan')];
  for(const el of els){
    if(el.childElementCount>0&&!(el.children.length===1&&!el.textContent.trim().replace(el.children[0].textContent,'')))continue;
    const t=el.textContent;if(!t||t.length>24)continue;
    const ok=MONO_RE.test(t.trim());
    if(ok){if(!el.hasAttribute('data-n')){const fs=parseFloat(getComputedStyle(el).fontSize)||0;el.setAttribute('data-n',fs>=28?'j':'')}}
    else if(el.hasAttribute('data-n'))el.removeAttribute('data-n');
  }
}
function installMono(){
  if(typeof MutationObserver==='undefined'||window.__monoOn)return;window.__monoOn=true;
  const q=new Set();let raf=0;
  const flush=()=>{raf=0;const a=[...q];q.clear();a.forEach(n=>{if(n.isConnected)monoScan(n)})};
  const add=n=>{if(n&&n.nodeType===3)n=n.parentElement;if(n&&n.nodeType===1){q.add(n);if(!raf)raf=requestAnimationFrame(flush)}};
  new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')add(m.target.parentElement);else m.addedNodes.forEach(add)}}).observe(document.body,{childList:true,subtree:true,characterData:true});
  add(document.body);
}


// Plain-language text for server and network errors. Never shows raw database messages to people.
function errMsg(raw){const t=String(raw&&raw.message||raw||'');
  const M=[[/failed to fetch|networkerror|load failed|network request failed|fetch failed/i,'Cannot reach Stocker. Check your connection and try again.'],[/not signed in|jwt|session|expired/i,'Your session expired. Sign in again.'],
    [/not enough buying power/i,'Not enough buying power for that order.'],[/not enough shares/i,'You do not hold enough shares to sell that many.'],[/price moved/i,'Price moved. Refresh and try again.'],[/too many orders/i,'Slow down: too many orders. Try again in a minute.'],
    [/not enough gems/i,'You need 10 gems for that.'],[/no paper cash/i,'You have no paper cash to add.'],[/already copying/i,'You are already copying that trader.'],[/not copying/i,'You are not copying that trader.'],
    [/nothing to claim/i,'Nothing to claim yet. The next week has not started.'],[/weekly reload is off/i,'The weekly reload is off right now.'],[/paper money is off/i,'Paper money is off for this account.'],[/rate limit|429|too many requests/i,'Too many requests. Wait a moment and try again.'],[/bad order|bad copy|bad side/i,'That order is not valid. Check the quantity and price.']];
  for(const [r,m] of M)if(r.test(t))return m;return 'Something went wrong. Try again.'}
// Copy to the clipboard with a fallback for browsers that block it. Resolves true when copied.
async function copyText(text){try{await navigator.clipboard.writeText(text);return true}catch(e){}
  try{const a=document.createElement('textarea');a.value=text;a.setAttribute('readonly','');a.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(a);a.select();const ok=document.execCommand('copy');document.body.removeChild(a);return !!ok}catch(e){return false}}
export {DAYS, HIST, LEAGUES, MON, MONO_RE, NAMEIDX, REF_GEMS, SIM_START, SOCIALS, TODAY, _NI, cap, cleanSocial, copyText, dayLabel, dir, dv, errMsg, findSyms, fmt, historyFor, installMono, labelAt, leagueOf, mny, mnyShort, monoScan, pct, pe1, price, rangeData, ret1y, rp, usd, winningTrades};
