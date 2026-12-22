import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {COMP, SYM} from '../data/data';
const fmt=(n,d=2)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const price=c=>SYM[c.ccy]+fmt(c.price,c.price>=1000?0:2);
const pct=n=>n==null?'—':(n>=0?'+':'−')+Math.abs(n).toFixed(2)+'%';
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
  const names={apple:'AAPL',nvidia:'NVDA',microsoft:'MSFT',mcdonald:'MCD',coca:'KO',jpmorgan:'JPM',anthropic:'ANT',spacex:'SPCX',palantir:'PLTR',toyota:'7203'};
  const l=t.toLowerCase();Object.keys(names).forEach(k=>{if(l.includes(k))add(names[k])});if(/\bsap\b/.test(l))add('SAP');return out}
export {DAYS, MON, cap, dir, dv, findSyms, fmt, labelAt, pct, pe1, price, rangeData, ret1y, usd};
