import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {fmt} from '../lib/helpers';
import {Icon, Loader} from './icons';
import {Premium} from '../pages/pages';
import {AUTH} from '../lib/auth';
// Payment screen shared by Premium (onboarding and the Premium dialog) and Advertise.
// Demo mode: a sandbox card form that validates the format and charges nothing. Card details are never stored or sent anywhere.
// Live mode: no card fields are drawn here. We never touch card data; the button hands off to Stripe Checkout (hosted by Stripe),
// which keeps us out of PCI scope. onLive() must return {url} or {error}.
const luhn=n=>{let s=0,d=false;for(let i=n.length-1;i>=0;i--){let x=+n[i];if(d){x*=2;if(x>9)x-=9}s+=x;d=!d}return n.length>=13&&s%10===0};
const cardBrand=n=>/^4/.test(n)?'Visa':/^(5[1-5]|2[2-7])/.test(n)?'Mastercard':/^3[47]/.test(n)?'Amex':'';
function PaymentForm({title,items,due,then,cta,onPaid,onBack,onLive,email,note}){
  const [f,setF]=useState({num:'',exp:'',cvc:'',name:'',zip:''});const [er,setEr]=useState({});const [busy,setBusy]=useState(false);const [fail,setFail]=useState('');
  const set=(k,v)=>setF(o=>({...o,[k]:v}));
  const digits=f.num.replace(/\D/g,'');const brand=cardBrand(digits);
  const pay=async()=>{setFail('');
    if(AUTH.live){setBusy(true);const r=await onLive();setBusy(false);if(r&&r.url)window.location.assign(r.url);else setFail((r&&r.error)||'Could not open checkout. Try again.');return}
    const e={};const m=/^(\d{2})\s*\/?\s*(\d{2})$/.exec(f.exp.trim());const now=new Date();
    if(!luhn(digits))e.num='Enter a valid card number.';
    if(!m||+m[1]<1||+m[1]>12||(2000+ +m[2])*12+ +m[1]<now.getFullYear()*12+now.getMonth()+1)e.exp='Enter a future date as MM / YY.';
    if(!/^\d{3,4}$/.test(f.cvc))e.cvc='3 or 4 digits.';
    if(!f.name.trim())e.name='Enter the name on the card.';
    if(!f.zip.trim())e.zip='Enter your postal code.';
    setEr(e);if(Object.keys(e).length)return;
    setBusy(true);setTimeout(()=>{setBusy(false);onPaid()},900)};   // demo: pretend the charge succeeded
  const fld=(k,l,o={})=><div style={o.span?{gridColumn:'1 / -1'}:undefined}><label className="l" htmlFor={'pay-'+k}>{l}</label><input id={'pay-'+k} className={'in'+(o.num?' num':'')} inputMode={o.num?'numeric':undefined} autoComplete={o.ac} placeholder={o.ph} maxLength={o.max} value={f[k]} aria-invalid={!!er[k]} onChange={e=>set(k,o.fmt?o.fmt(e.target.value):e.target.value)}/>{er[k]&&<div className="hint bad" role="alert">{er[k]}</div>}</div>;
  return <div className="col" style={{gap:16}}>
    <div className="col" style={{gap:4}}><h2>{title}</h2><p className="muted" style={{fontSize:13}}>{AUTH.live?'You will finish on Stripe\u2019s secure page.':'Sandbox: nothing is charged or stored.'}</p></div>
    <div className="card flat col" style={{gap:10}} aria-label="Order summary">{items.map(([k,v])=><div key={k} className="row"><span className="sp">{k}</span><span className="num">{v}</span></div>)}
      <div className="row" style={{borderTop:'1px solid var(--line)',paddingTop:10}}><b className="sp">Due today</b><b className="num" style={{fontSize:18}}>{due}</b></div>{then&&<div className="muted" style={{fontSize:12}}>{then}</div>}</div>
    {!AUTH.live&&<div className="col" style={{gap:12}}>
      <div className="grid" style={{gridTemplateColumns:'1fr 1fr',gap:12}}>
        <div style={{gridColumn:'1 / -1'}}><label className="l" htmlFor="pay-num">Card number{brand&&<span className="muted" style={{fontWeight:400}}> · {brand}</span>}</label><input id="pay-num" className="in num" inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242" maxLength={23} value={f.num} aria-invalid={!!er.num} onChange={e=>set('num',e.target.value.replace(/\D/g,'').slice(0,19).replace(/(.{4})/g,'$1 ').trim())}/>{er.num&&<div className="hint bad" role="alert">{er.num}</div>}</div>
        {fld('exp','Expiry',{num:1,ac:'cc-exp',ph:'MM / YY',max:7,fmt:v=>{const d=v.replace(/\D/g,'').slice(0,4);return d.length>2?d.slice(0,2)+' / '+d.slice(2):d}})}
        {fld('cvc','CVC',{num:1,ac:'cc-csc',ph:'123',max:4,fmt:v=>v.replace(/\D/g,'')})}
        {fld('name','Name on card',{ac:'cc-name',span:1})}
        {fld('zip','Postal code',{ac:'postal-code',span:1,max:10})}</div>
      <div className="muted" style={{fontSize:12}}>Test card: 4242 4242 4242 4242, any future date, any CVC.</div></div>}
    {email&&<div className="muted" style={{fontSize:12}}>Receipt goes to {email}.</div>}{note&&<div className="muted" style={{fontSize:12}}>{note}</div>}
    {fail&&<div className="hint bad" role="alert">{fail}</div>}
    <div className="row"><button className="btn out" onClick={onBack} disabled={busy}>Back</button><span className="sp"/><button className="btn pri lg" disabled={busy} onClick={pay}>{busy?<><Loader/>Processing…</>:AUTH.live?cta+' on Stripe':cta}</button></div>
    {/* Stripe attribution. Swap this text for Stripe's official logo asset (stripe.com/newsroom/brand-assets) before launch. */}
    <div className="row" style={{justifyContent:'center',gap:6,color:'var(--fg3)',fontSize:12}}><Icon n="lock" s={12}/><span>Payments secured by</span><b style={{letterSpacing:'-.02em',fontSize:14}}>Stripe</b></div></div>}
export {PaymentForm, cardBrand, luhn};
