import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {COMP, SYM} from '../data/data';
export const fmt=(n,d=2)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
export const price=c=>SYM[c.ccy]+fmt(c.price,c.price>=1000?0:2);
export const pct=n=>n==null?'—':(n>=0?'+':'−')+Math.abs(n).toFixed(2)+'%';
export const cap=b=>b>=1000?'$'+(b/1000).toFixed(2)+'T':'$'+b.toFixed(b<10?1:0)+'B';
export const usd=n=>'$'+fmt(n,0);
export const dir=n=>n==null?'':n>=0?'pos':'neg';
export const pe1=c=>c.pe?c.pe.toFixed(1)+'x':'n/a';
export const dv=c=>c.div==null?'n/a':c.div.toFixed(2)+'%';
export function rangeData(c,r){if(r==='1D')return c.D1;if(r==='1W')return c.W1;const h=c.hist||1300;const n={'1M':22,'3M':65,'1Y':260}[r];if(n)return c.Y.slice(-Math.min(n,h));const k=h<300?1:5;return c.Y.slice(-h).filter((_,i)=>i%k===k-1)}
export const DAYS={'1W':7,'1M':30,'3M':91,'1Y':365,'5Y':1826};
export const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export function labelAt(range,f){if(range==='1D'){const m=570+390*f;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.round(m%60)).padStart(2,'0')}
  const d=new Date(Date.now()-DAYS[range]*864e5*(1-f));return range==='5Y'?MON[d.getMonth()]+' '+String(d.getFullYear()).slice(2):MON[d.getMonth()]+' '+d.getDate()}
export function ret1y(c){const y=c.Y.slice(-Math.min(260,c.hist||1300));return (y[y.length-1]/y[0]-1)*100}
export function findSyms(t){const out=[];const add=s=>{if(COMP[s]&&!out.includes(s))out.push(s)};
  (t.match(/@[A-Za-z0-9]+/g)||[]).forEach(m=>add(m.slice(1).toUpperCase()));
  const names={apple:'AAPL',nvidia:'NVDA',microsoft:'MSFT',mcdonald:'MCD',coca:'KO',jpmorgan:'JPM',anthropic:'ANT',spacex:'SPCX',palantir:'PLTR',toyota:'7203'};
  const l=t.toLowerCase();Object.keys(names).forEach(k=>{if(l.includes(k))add(names[k])});if(/\bsap\b/.test(l))add('SAP');return out}
