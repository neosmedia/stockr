import React,{useState} from 'react';
import {cleanSocial} from '../lib/helpers';
import {Busy, Icon} from './icons';
import {useS} from '../lib/context';
import {HumanCheck, SHIELD, useShield} from './shield';
import {PaymentForm} from '../lib/lazy';
import {AUTH} from '../lib/auth';
import {QSTAT, QuoteStatus} from '../lib/quotes';
function Footer(){const {setModal,go,openLegal}=useS();return <footer className="foot"><button className="btn xs out" onClick={()=>setModal({t:'advertise'})}><Icon n="spark" s={12}/>Advertise</button><span className="muted">Stocker · {QSTAT.mode==='live'||QSTAT.mode==='snapshot'?<><QuoteStatus/>. </>:null}Not investment advice.</span><span className="sp"/><span className="muted" style={{fontSize:12}}><button className="legal-link" onClick={()=>openLegal('about')}>About</button> · <button className="legal-link" onClick={()=>openLegal('careers')}>Careers</button> · <button className="legal-link" onClick={()=>openLegal('contact')}>Contact</button> · <button className="legal-link" onClick={()=>openLegal('terms')}>Terms</button> · <button className="legal-link" onClick={()=>openLegal('privacy')}>Privacy</button></span></footer>}
const AD_PACKS=[['featured','Featured company showcase'],['promoted','Promoted profile'],['sponsored','Sponsored slot in Trending']];
function AdvertiseForm({close}){const {toast,me}=useS();
  const [f,setF]=useState({company:'',symbol:'',price:'',target:'',website:'',linkedin:'',x:'',telegram:'',discord:'',email:me.email||'',pack:'featured',pitch:'',ok:false});
  const [er,setEr]=useState({});const [busy,setBusy]=useState(false);const [done,setDone]=useState(false);const [fail,setFail]=useState('');const [pay,setPay]=useState(false);const [clean,setClean]=useState(null);
  const set=(k,v)=>setF(o=>({...o,[k]:v}));const sh=useShield();
  const num=v=>{const n=parseFloat(String(v).replace(/[$,\s]/g,''));return isFinite(n)&&n>0?n:null};
  const submit=async()=>{const e={};const v={...f};
    if(!v.company.trim())e.company='Enter your company name.';
    v.symbol=v.symbol.trim().toUpperCase().replace(/^\$/,'');if(!/^[A-Z0-9.\-]{1,8}$/.test(v.symbol))e.symbol='Use the ticker, up to 8 characters. Enter TBD if you have not listed.';
    if(v.price&&!num(v.price))e.price='Enter a number above 0.';
    if(v.target&&!num(v.target))e.target='Enter a number above 0.';
    if(!/^https:\/\/[^\s]+\.[^\s]+$/i.test(v.website.trim()))e.website='Enter a full link that starts with https://';
    ['linkedin','x','telegram','discord'].forEach(k=>{if(v[k].trim()){const r=cleanSocial(k,v[k]);if(r.err)e[k]=r.err;else v[k]=r.v}});
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))e.email='Enter an email we can reply to.';
    if(v.target&&!v.ok)e.ok='Confirm this before you submit.';
    if(SHIELD.links(v.pitch)>2)e.pitch='Use at most 2 links in the pitch. Add your website and socials in their own fields.';
    setEr(e);if(Object.keys(e).length)return;
    const bad=sh.check();if(bad){setFail(bad);return}const lim=SHIELD.rate('ad',3,3600000);if(!lim.ok){setFail('You have sent several requests. Try again in '+Math.ceil(lim.wait/60)+' minutes.');return}
    if(AUTH.live&&!(await AUTH.session())){setFail('Create a free account or log in first, then add your company.');return}
    setFail('');setClean(v);setPay(true)};   // valid: go to the $19.95 payment screen. The request is only sent once payment succeeds (or at Stripe hand-off in live mode).
  const send=async()=>{const v=clean;
    setBusy(true);setFail('');
    const r=await AUTH.submitAd({company:v.company.trim(),symbol:v.symbol,price:num(v.price),target_price:num(v.target),website:v.website.trim(),linkedin:v.linkedin.trim()||null,x_handle:v.x.trim()||null,telegram:v.telegram.trim()||null,discord:v.discord.trim()||null,email:v.email.trim(),package:v.pack,pitch:v.pitch.trim()||null});
    setBusy(false);if(!r.ok){setFail(r.error);return false}return true};
  const fld=(k,l,o={})=><div style={o.span?{gridColumn:'1 / -1'}:undefined}><label className="l" htmlFor={'ad-'+k}>{l}{o.opt&&<span className="muted" style={{fontWeight:400}}> (optional)</span>}</label>{o.area?<textarea id={'ad-'+k} className="in" rows={2} maxLength={200} value={f[k]} placeholder={o.ph} onChange={e=>set(k,e.target.value)}/>:<input id={'ad-'+k} className={'in'+(o.num?' num':'')} inputMode={o.num?'decimal':undefined} value={f[k]} placeholder={o.ph} maxLength={o.max||120} aria-invalid={!!er[k]} onChange={e=>set(k,e.target.value)}/>}{er[k]&&<div className="neg" role="alert" style={{fontSize:12,marginTop:4}}>{er[k]}</div>}</div>;
  const pk=AD_PACKS.find(a=>a[0]===f.pack)[1];
  if(pay&&!done)return <PaymentForm title="Pay for your ad" items={[[pk,'$19.95'],['Company',f.company.trim()+' ('+f.symbol.trim().toUpperCase().replace(/^\$/,'')+')']]} due="$19.95" then="One-time fee for review and a 30-day Sponsored listing." note="If we do not approve your ad, you are refunded in full." cta="Pay $19.95" email={f.email} onBack={()=>setPay(false)}
    onLive={async()=>{if(!(await send()))return {error:'Could not send your request. Try again.'};return AUTH.adCheckout({pack:f.pack,company:f.company.trim(),symbol:f.symbol.trim().toUpperCase()})}}
    onPaid={async()=>{if(await send()){setDone(true);toast('Payment received. Ad request sent')}else setPay(false)}}/>;
  if(done)return <div className="col" style={{gap:14,alignItems:'flex-start'}}><span className="logo" style={{background:'var(--pos)',color:'#fff'}}><Icon n="check" s={18}/></span><h2>Payment received</h2><p className="muted">Thanks. We review every request and reply to {f.email} within 2 business days. Approved ads are always labelled Sponsored.</p><button className="btn pri" onClick={close}>Done</button></div>;
  return <div className="col" style={{gap:16,maxHeight:'calc(100vh - 96px)',overflowY:'auto',padding:'2px 4px 2px 2px'}}><div className="row"><div className="col sp" style={{gap:2}}><h2>Advertise on Stocker</h2><p className="muted" style={{fontSize:13}}>Promote your company profile to traders who are researching stocks right now.</p></div><button className="ib sm" onClick={close} aria-label="Close"><Icon n="x"/></button></div>
   <div className="adgrid">{fld('company','Company',{max:80})}{fld('symbol','Symbol',{max:9,ph:'e.g. ACME'})}{fld('price','Current price (USD)',{opt:1,num:1,ph:'0.00'})}{fld('target','Projected price (USD)',{opt:1,num:1,ph:'12-month target'})}
    {fld('website','Website',{ph:'https://'})}{fld('email','Contact email',{ph:'you@company.com'})}
    {fld('linkedin','LinkedIn URL',{opt:1,span:1,ph:'https://www.linkedin.com/company/'})}{fld('x','X username',{opt:1,ph:'@'})}{fld('telegram','Telegram username',{opt:1,ph:'@'})}{fld('discord','Discord handle',{opt:1,ph:'@'})}
    <div><label className="l" htmlFor="ad-pack">What do you want to run?</label><select id="ad-pack" className="in" value={f.pack} onChange={e=>set('pack',e.target.value)}>{AD_PACKS.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></div>
    {fld('pitch','One line about your company',{opt:1,area:1,span:1,ph:'What you do and who it is for'})}</div>
   <div><label className="row" style={{gap:10,alignItems:'flex-start',cursor:'pointer'}}><input type="checkbox" checked={f.ok} onChange={e=>set('ok',e.target.checked)} style={{marginTop:3}}/><span style={{fontSize:13}}>The projected price is my own estimate, not Stocker advice. It will be shown as a sponsored estimate with this label.</span></label>{er.ok&&<div className="neg" role="alert" style={{fontSize:12,marginTop:4}}>{er.ok}</div>}</div>
   {sh.Trap}<HumanCheck onChange={sh.setHuman} compact/>
   {fail&&<div className="neg" role="alert">{fail}</div>}
   <div className="row"><span className="muted sp" style={{fontSize:12}}>$19.95 one-time. Refunded if not approved.</span><button className="btn out" onClick={close}>Cancel</button><button className="btn pri" disabled={busy} onClick={submit}><Busy on={busy} label="Working…">Continue to payment</Busy></button></div></div>}
export {AD_PACKS, AdvertiseForm, Footer};
