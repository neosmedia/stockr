import React,{useState,useEffect,useRef} from 'react';
import {SYM} from '../data/data';
import {fmt, labelAt} from '../lib/helpers';
import {up} from './shell';
// Line, bar and donut charts drawn with SVG. They read the chart palette variables so they follow the theme and the color-blind setting.
function useWidth(){const ref=useRef(null);const [w,setW]=useState(640);useEffect(()=>{const el=ref.current;if(!el)return;const ro=new ResizeObserver(e=>setW(Math.max(180,Math.floor(e[0].contentRect.width))));ro.observe(el);setW(Math.max(180,el.clientWidth||640));return()=>ro.disconnect()},[]);return [ref,w]}
function Spark({data,w=88,h=28,up}){const mn=Math.min(...data),mx=Math.max(...data),sp=mx-mn||1;const u=up!==undefined?up:data[data.length-1]>=data[0];
  const pts=data.map((v,i)=>(i/(data.length-1)*w).toFixed(1)+','+(h-2-(v-mn)/sp*(h-4)).toFixed(1)).join(' ');
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{display:'block'}}><polyline points={pts} fill="none" strokeWidth="1.6" strokeLinejoin="round" style={{stroke:u?'var(--pos)':'var(--neg)'}}/></svg>}
// Line chart with an optional candlestick layer. Candles are built from the same plotted prices: each candle groups consecutive points (open = previous close, close = last point, high and low = the extremes), so no data is invented.
// Chart indicators, computed from the plotted series only. Each returns an array the same length as the input, with null where there is not enough history yet.
const IND=[['sma20','SMA 20','#F2A900'],['sma50','SMA 50','#8E5CF6'],['ema20','EMA 20','#12A594'],['rsi','RSI 14',null],['macd','MACD',null]];
function smaA(d,p){return d.map((_,i)=>{if(i<p-1)return null;let t=0;for(let j=i-p+1;j<=i;j++)t+=d[j];return t/p})}
function emaA(d,p){const k=2/(p+1);let e=null;return d.map((v,i)=>{if(i<p-1)return null;if(e==null){let t=0;for(let j=0;j<p;j++)t+=d[j];e=t/p}else e=v*k+e*(1-k);return e})}
function rsiA(d,p=14){const o=d.map(()=>null);if(d.length<=p)return o;let g=0,l=0;for(let i=1;i<=p;i++){const x=d[i]-d[i-1];x>=0?g+=x:l-=x}g/=p;l/=p;o[p]=l?100-100/(1+g/l):100;
  for(let i=p+1;i<d.length;i++){const x=d[i]-d[i-1];g=(g*(p-1)+(x>0?x:0))/p;l=(l*(p-1)+(x<0?-x:0))/p;o[i]=l?100-100/(1+g/l):100}return o}
function macdA(d){const a=emaA(d,12),b=emaA(d,26);const m=d.map((_,i)=>a[i]!=null&&b[i]!=null?a[i]-b[i]:null);const first=m.findIndex(x=>x!=null);const sig=m.map(()=>null);
  if(first>=0){const t=emaA(m.slice(first).map(x=>x),9);t.forEach((x,i)=>{sig[first+i]=x})}return {m,sig,h:m.map((x,i)=>x!=null&&sig[i]!=null?x-sig[i]:null)}}
function SubPane({kind,data,w,pad,hi,n}){const h=96,iw=w-pad.l-pad.r,X=i=>pad.l+iw*i/(n-1);const T=10,B=10,ih=h-T-B;
  const path=(a,Y)=>{let o='',on=false;a.forEach((v,i)=>{if(v==null){on=false;return}o+=(on?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1);on=true});return o};
  let body,label,val;
  if(kind==='rsi'){const r=rsiA(data);const Y=v=>T+ih*(1-v/100);const last=[...r].reverse().find(x=>x!=null);val=hi!=null&&r[hi]!=null?r[hi]:last;label='RSI 14';
    body=<><rect x={pad.l} y={Y(70)} width={iw} height={Y(30)-Y(70)} style={{fill:'var(--bg3)',opacity:.6}}/>{[30,70].map(v=><g key={v}><line x1={pad.l} x2={w-pad.r} y1={Y(v)} y2={Y(v)} strokeDasharray="2 4" style={{stroke:'var(--line2)'}}/><text x={w-pad.r+8} y={Y(v)+4} fontSize="11" className="mono" style={{fill:'var(--fg3)'}}>{v}</text></g>)}<path d={path(r,Y)} fill="none" strokeWidth="1.6" strokeLinejoin="round" style={{stroke:'var(--fg)'}}/></>}
  else{const M=macdA(data);const all=[...M.m,...M.sig,...M.h].filter(x=>x!=null);const mx=Math.max(1e-9,...all.map(Math.abs));const Y=v=>T+ih*(1-(v+mx)/(2*mx));const bw=Math.max(1,Math.min(6,iw/n*.7));
    const last=[...M.h].reverse().find(x=>x!=null);val=hi!=null&&M.h[hi]!=null?M.h[hi]:last;label='MACD 12, 26, 9';
    body=<><line x1={pad.l} x2={w-pad.r} y1={Y(0)} y2={Y(0)} style={{stroke:'var(--line2)'}}/>{M.h.map((v,i)=>v==null?null:<rect key={i} x={X(i)-bw/2} width={bw} y={Math.min(Y(0),Y(v))} height={Math.max(.5,Math.abs(Y(v)-Y(0)))} style={{fill:v>=0?'var(--pos)':'var(--neg)',opacity:.55}}/>)}<path d={path(M.m,Y)} fill="none" strokeWidth="1.6" style={{stroke:'var(--fg)'}}/><path d={path(M.sig,Y)} fill="none" strokeWidth="1.6" strokeDasharray="4 3" style={{stroke:'#F2A900'}}/></>}
  return <div style={{position:'relative'}}><div className="row" style={{position:'absolute',left:pad.l+4,top:0,gap:8,fontSize:11,pointerEvents:'none'}}><b>{label}</b><span className="mono muted">{val==null?'':kind==='rsi'?val.toFixed(1):(val>=0?'+':'−')+Math.abs(val).toFixed(2)}</span></div>
    <svg width={w} height={h} style={{display:'block'}} role="img" aria-label={label+' indicator'}>{body}{hi!=null&&<line x1={X(hi)} x2={X(hi)} y1={T} y2={h-B} style={{stroke:'var(--fg3)'}}/>}</svg></div>}
function LineChart({series,range,height=300,pctMode,candle,ind=[]}){
  const [ref,w]=useWidth();const [hi,setHi]=useState(null);const gid='g'+React.useId().replace(/:/g,'');
  const pad={l:4,r:62,t:14,b:24};const n=series[0].data.length;
  const vals=series.map(s=>pctMode?s.data.map(v=>(v/s.data[0]-1)*100):s.data);
  const ov=(!pctMode&&series.length===1)?IND.filter(x=>x[2]&&ind.includes(x[0])).map(x=>({k:x[0],c:x[2],v:x[0]==='sma20'?smaA(series[0].data,20):x[0]==='sma50'?smaA(series[0].data,50):emaA(series[0].data,20)})):[];
  const all=vals.flat().concat(ov.flatMap(o=>o.v.filter(z=>z!=null)));let mn=Math.min(...all),mx=Math.max(...all);const sp=(mx-mn)||1;mn-=sp*.08;mx+=sp*.08;
  const iw=w-pad.l-pad.r,ih=height-pad.t-pad.b;const X=i=>pad.l+iw*i/(n-1),Y=v=>pad.t+ih*(1-(v-mn)/(mx-mn));
  const ticks=[0,1,2,3].map(k=>mn+(mx-mn)*(k/3+(k===0?.04:k===3?-.04:0)));
  const fv=v=>pctMode?(v>=0?'+':'−')+Math.abs(v).toFixed(1)+'%':fmt(v,v>=1000?0:2);
  const move=e=>{const r=e.currentTarget.getBoundingClientRect();const f=(e.clientX-r.left-pad.l)/iw;setHi(Math.max(0,Math.min(n-1,Math.round(f*(n-1)))))};
  const cm=!!candle&&series.length===1&&!pctMode;const G=cm?Math.max(1,Math.ceil(n/Math.max(10,Math.floor(iw/9)))):1;
  const cs=cm?(()=>{const d=series[0].data,o=[];for(let i=0;i<n;i+=G){const sl=d.slice(i,i+G),op=i?d[i-1]:d[0],cl=sl[sl.length-1];o.push({x:i+(sl.length-1)/2,o:op,c:cl,h:Math.max(op,...sl),l:Math.min(op,...sl),i})}return o})():[];
  const ci=cm&&hi!==null?Math.min(cs.length-1,Math.floor(hi/G)):null;const cw=cm?Math.max(2,Math.min(14,iw/Math.max(1,cs.length)*.6)):0;
  const hx=hi!==null?X(cm&&ci!==null?cs[ci].x:hi):0;
  return <div className="chartwrap" ref={ref}>
    <svg width={w} height={height} onMouseMove={move} onMouseLeave={()=>setHi(null)} style={{display:'block',touchAction:'none'}} role="img" aria-label={cm?"Candlestick price chart":"Price chart"}>
      <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{stopColor:series[0].color,stopOpacity:.28}}/><stop offset="1" style={{stopColor:series[0].color,stopOpacity:0}}/></linearGradient><filter id={gid+'g'} x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="3" result="b"/><feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 .45 0" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      {ticks.map((t,i)=><g key={i}><line x1={pad.l} x2={w-pad.r} y1={Y(t)} y2={Y(t)} style={{stroke:'var(--line)'}} strokeDasharray="2 4"/><text x={w-pad.r+8} y={Y(t)+4} fontSize="11" className="mono" style={{fill:'var(--fg3)'}}>{fv(t)}</text></g>)}
      {pctMode&&<line x1={pad.l} x2={w-pad.r} y1={Y(0)} y2={Y(0)} style={{stroke:'var(--line2)'}}/>}
      {[0,1/3,2/3,1].map((f,i)=><text key={i} x={pad.l+iw*f} y={height-6} fontSize="11" textAnchor={i===0?'start':i===3?'end':'middle'} style={{fill:'var(--fg3)'}}>{labelAt(range,f)}</text>)}
      {series.length===1&&!pctMode&&!cm&&<path d={vals[0].map((v,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)).join('')+`L${X(n-1)} ${pad.t+ih}L${X(0)} ${pad.t+ih}Z`} fill={`url(#${gid})`}/>}
      {ov.map(o=>{let d='',on=false;o.v.forEach((q,i)=>{if(q==null){on=false;return}d+=(on?'L':'M')+X(i).toFixed(1)+' '+Y(q).toFixed(1);on=true});return <path key={o.k} d={d} fill="none" strokeWidth="1.5" strokeLinejoin="round" style={{stroke:o.c}}/>})}
      {vals.map((v,si)=>{const col=series[si].color;const last=v[n-1];return <g key={si}>
        {!cm&&<path d={v.map((q,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(q).toFixed(1)).join('')} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" filter={`url(#${gid}g)`} style={{stroke:col}} strokeDasharray={series[si].dash||'none'}/>}
        {!cm&&<circle cx={X(n-1)} cy={Y(last)} r="4" style={{fill:col}}/>}
        <g transform={`translate(${w-pad.r+6},${Y(last)-10})`}><rect width="54" height="20" rx="10" style={{fill:col}}/><text x="27" y="14" fontSize="11" textAnchor="middle" className="mono" style={{fill:'var(--bg)',fontWeight:600}}>{fv(last)}</text></g></g>})}
      {cm&&<g aria-hidden="true">{cs.map((k,i)=>{const up=k.c>=k.o,col=up?'var(--pos)':'var(--neg)',x=X(k.x),yo=Y(k.o),yc=Y(k.c);return <g key={i} opacity={ci===null||ci===i?1:.55}><line x1={x} x2={x} y1={Y(k.h)} y2={Y(k.l)} strokeWidth="1.5" style={{stroke:col}}/><rect x={x-cw/2} y={Math.min(yo,yc)} width={cw} height={Math.max(1.5,Math.abs(yo-yc))} rx="1" style={{fill:up?col:col}}/></g>})}</g>}
      {hi!==null&&<g><line x1={hx} x2={hx} y1={pad.t} y2={pad.t+ih} style={{stroke:'var(--fg3)'}}/>{!cm&&vals.map((v,si)=><circle key={si} cx={hx} cy={Y(v[hi])} r="4.5" strokeWidth="2" style={{fill:'var(--bg)',stroke:series[si].color}}/>)}</g>}
    </svg>
    {!pctMode&&series.length===1&&['rsi','macd'].filter(k=>ind.includes(k)).map(k=><SubPane key={k} kind={k} data={series[0].data} w={w} pad={pad} hi={hi} n={n}/>)}
    {hi!==null&&cm&&ci!==null&&(()=>{const k=cs[ci],ch=k.o?(k.c/k.o-1)*100:0;return <div className="tip" style={{left:Math.min(Math.max(hx-60,0),w-150)}}><div style={{opacity:.7}}>{labelAt(range,Math.min(1,k.x/(n-1)))}</div>{[['Open',k.o],['High',k.h],['Low',k.l],['Close',k.c]].map(([l,v])=><div key={l} className="mono" style={{display:'flex',gap:8,justifyContent:'space-between'}}><span>{l}</span><b>{fv(v)}</b></div>)}<div className={'mono '+(ch>=0?'pos':'neg')} style={{textAlign:'right'}}>{(ch>=0?'+':'−')+Math.abs(ch).toFixed(2)+'%'}</div></div>})()}
    {hi!==null&&!cm&&<div className="tip" style={{left:Math.min(Math.max(hx-60,0),w-150)}}><div style={{opacity:.7}}>{labelAt(range,hi/(n-1))}</div>{series.map((s,si)=><div key={si} className="mono" style={{display:'flex',gap:8,justifyContent:'space-between'}}><span>{s.name}</span><b>{fv(vals[si][hi])}</b></div>)}</div>}
  </div>}
function Bars({c}){const [ref,w]=useWidth();const h=210,pad={l:36,b:26,t:10};const yrs=['2022','2023','2024','2025','2026E'];const mx=Math.max(...c.rev)*1.1;
  const bw=Math.min(28,(w-pad.l)/yrs.length/3);const gw=(w-pad.l)/yrs.length;
  return <div ref={ref}><svg width={w} height={h} role="img" aria-label="Revenue and net income">
    {[0,.5,1].map((f,i)=>{const y=pad.t+(h-pad.t-pad.b)*(1-f);return <g key={i}><line x1={pad.l} x2={w} y1={y} y2={y} style={{stroke:'var(--line)'}} strokeDasharray="2 4"/><text x={0} y={y+4} fontSize="11" className="mono" style={{fill:'var(--fg3)'}}>{fmt(mx*f,0)}</text></g>})}
    {yrs.map((yr,i)=>{const x=pad.l+gw*i+gw/2;const H=h-pad.t-pad.b;const r=c.rev[i]/mx*H,n=c.ni[i]/mx*H;return <g key={yr}>
      <rect x={x-bw-1} y={pad.t+H-r} width={bw} height={r} rx="3" style={{fill:'var(--fg)',opacity:i===4?.45:1}}/><rect x={x+1} y={pad.t+H-n} width={bw} height={n} rx="3" style={{fill:'var(--info)',opacity:i===4?.45:1}}/>
      <text x={x} y={h-8} fontSize="11" textAnchor="middle" style={{fill:'var(--fg3)'}}>{yr}</text></g>})}
  </svg></div>}
function Donut({parts,size=140}){let acc=0;const R=52,C=2*Math.PI*R;const tot=parts.reduce((a,p)=>a+p.v,0);
  return <svg width={size} height={size} viewBox="0 0 140 140" role="img" aria-label="Allocation"><g transform="rotate(-90 70 70)">{parts.map((p,i)=>{const len=p.v/tot*C;const el=<circle key={i} cx="70" cy="70" r={R} fill="none" strokeWidth="18" strokeDasharray={`${Math.max(len-2,0)} ${C}`} strokeDashoffset={-acc} style={{stroke:`var(--k${(i%5)+1})`}}/>;acc+=len;return el})}</g></svg>}
function TargetRange({c}){const {low,avg,high}=c.tg;const mn=Math.min(low,c.price)*.96,mx=Math.max(high,c.price)*1.04;const p=v=>((v-mn)/(mx-mn)*100)+'%';
  return <div style={{padding:'28px 0 34px',position:'relative'}}><div style={{height:8,background:'var(--bg3)',borderRadius:9,position:'relative'}}>
    <div style={{position:'absolute',left:p(low),right:(100-parseFloat(p(high)))+'%',top:0,bottom:0,background:'var(--c4)',borderRadius:9}}/>
    {[['Low',low],['Average',avg],['High',high]].map(([k,v])=><div key={k} style={{position:'absolute',left:p(v),top:-6,transform:'translateX(-50%)',textAlign:'center'}}><div style={{width:2,height:20,background:'var(--fg)',margin:'0 auto'}}/><div className="mono" style={{fontSize:12,fontWeight:600,marginTop:4}}>{SYM[c.ccy]}{fmt(v,0)}</div><div className="muted" style={{fontSize:11}}>{k}</div></div>)}
    <div style={{position:'absolute',left:p(c.price),top:-34,transform:'translateX(-50%)'}}><span className="tag inv">{c.ipo?'Range mid':'Now'} {SYM[c.ccy]}{fmt(c.price,0)}</span></div></div></div>}
export {Bars, Donut, IND, LineChart, Spark, SubPane, TargetRange, emaA, macdA, rsiA, smaA, useWidth};
