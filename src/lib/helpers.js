import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {COMP, SYM} from '../data/data';
import {Hub} from '../pages/pages';
import {up} from '../components/shell';
const fmt=(n,d=2)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const price=c=>SYM[c.ccy]+fmt(c.price,c.price>=1000?0:2);
const pct=n=>n==null?'—':(n>=0?'+':'−')+Math.abs(n).toFixed(2)+'%';
// Leagues, lowest to highest. Everyone starts in Green with a $1,000 simulated account. The league is set by realized return on it
// (profit and loss from closed trades, as a % of the $1,000). Returns are calculated by the server, never editable by the user.
const SIM_START=1000;
const LEAGUES=[
 {k:'green',n:'Green',min:-Infinity,rng:'2% or less',ic:'lgGreen',col:'#1f9d55',note:'Where every trader starts'},
 {k:'bronze',n:'Bronze',min:3,rng:'3% to 25%',ic:'lgBronze',col:'#b5651d',note:'Learning the ropes'},
 {k:'silver',n:'Silver',min:26,rng:'26% to 50%',ic:'lgSilver',col:'#8a94a0',note:'Steady and consistent'},
 {k:'gold',n:'Gold',min:51,rng:'51% to 100%',ic:'lgGold',col:'#d99a00',note:'A trusted voice in the Hub'},
 {k:'iridium',n:'Iridium',min:101,rng:'101% to 150%',ic:'lgIridium',col:'#6c4fe0',note:'Rare, hard-earned form'},
 {k:'diamond',n:'Diamond',min:151,rng:'151% or more',ic:'lgDiamond',col:'#1b86f0',note:'The top of the ladder'}];
const leagueOf=ret=>{let i=0;LEAGUES.forEach((l,j)=>{if((ret||0)>=l.min)i=j});return i};
const rp=n=>(n>=0?'+':'−')+Math.abs(n).toFixed(1)+'%';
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
const cap=b=>b>=1000?'$'+(b/1000).toFixed(2)+'T':'$'+b.toFixed(b<10?1:0)+'B';
const usd=n=>'$'+fmt(n,0);
const dir=n=>n==null?'':n>=0?'pos':'neg';
const pe1=c=>c.pe?c.pe.toFixed(1)+'x':'n/a';
const dv=c=>c.div==null?'n/a':c.div.toFixed(2)+'%';
function rangeData(c,r){if(r==='1D')return c.D1;if(r==='1W')return c.W1;const h=c.hist||1300;const n={'1M':22,'3M':65,'1Y':260}[r];if(n)return c.Y.slice(-Math.min(n,h));const k=h<300?1:5;return c.Y.slice(-h).filter((_,i)=>i%k===k-1)}
const DAYS={'1W':7,'1M':30,'3M':91,'1Y':365,'5Y':1826};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function labelAt(range,f){if(range==='1D'){const m=570+390*f;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.round(m%60)).padStart(2,'0')}
  const d=new Date(Date.now()-DAYS[range]*864e5*(1-f));return range==='5Y'?MON[d.getMonth()]+' '+String(d.getFullYear()).slice(2):MON[d.getMonth()]+' '+d.getDate()}
function ret1y(c){const y=c.Y.slice(-Math.min(260,c.hist||1300));return (y[y.length-1]/y[0]-1)*100}
function findSyms(t){const out=[];const add=s=>{if(COMP[s]&&!out.includes(s))out.push(s)};
  (t.match(/@[A-Za-z0-9]+/g)||[]).forEach(m=>add(m.slice(1).toUpperCase()));
  const names={nvidia:'NVDA',microsoft:'MSFT',mcdonald:'MCD',coca:'KO',jpmorgan:'JPM',anthropic:'ANT',spacex:'SPCX',palantir:'PLTR'};
  const l=t.toLowerCase();Object.keys(names).forEach(k=>{if(l.includes(k))add(names[k])});return out}
export {DAYS, LEAGUES, MON, SIM_START, SOCIALS, cap, cleanSocial, dir, dv, findSyms, fmt, labelAt, leagueOf, pct, pe1, price, rangeData, ret1y, rp, usd};
