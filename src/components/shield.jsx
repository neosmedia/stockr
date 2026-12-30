import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {Icon} from './icons';
import {useS} from '../lib/context';
// Placeholder anti-bot layer. These are speed bumps in the browser, not security: anything a script can skip, a bot will skip.
// Real enforcement must run on the server (see SETUP-SHIELD.md): a Turnstile or hCaptcha token verified by Supabase Auth, per-user
// and per-IP rate limits in the edge functions, and link and content checks before anything is saved or shown to other people.
const SHIELD={
  minFillMs:2500,                                                     // a human cannot fill and submit a form faster than this
  _hits:{},
  // Sliding-window limiter. rate('order',8,60000) allows 8 orders a minute. Returns {ok, wait} (wait in seconds).
  rate(key,max,ms){const now=Date.now(),h=(this._hits[key]||[]).filter(t=>now-t<ms);if(h.length>=max){this._hits[key]=h;return {ok:false,wait:Math.ceil((ms-(now-h[0]))/1000)}}h.push(now);this._hits[key]=h;return {ok:true,wait:0}},
  links:t=>(String(t||'').match(/https?:\/\/|www\.|t\.me\/|bit\.ly/gi)||[]).length,
  botHandle:h=>/\d{6,}/.test(h)||/^(user|trader|stock|bot|crypto)\d{3,}$/i.test(h)||/(.)\1{5,}/.test(h),
  // Stand-in for the token a real widget returns. In live mode this is where the Turnstile or hCaptcha token would be sent to Supabase.
  verify:()=>new Promise(r=>setTimeout(()=>r({ok:true,token:'demo-'+Math.random().toString(36).slice(2,10)}),1100)),
};
// One hook per form: a hidden honeypot field, the time the form was opened, and the human-check token.
function useShield(){const t0=useRef(Date.now());const [trap,setTrap]=useState('');const [human,setHuman]=useState(null);
  // returns an error string if the form should not go through, else ''
  const check=()=>trap?'We could not verify this request. Please try again.':!human?'Confirm you are human first.':Date.now()-t0.current<SHIELD.minFillMs?'That was very fast. Wait a moment and try again.':'';
  const Trap=<div aria-hidden="true" style={{position:'absolute',left:-9999,top:'auto',width:1,height:1,overflow:'hidden'}}><label>Company website<input tabIndex={-1} autoComplete="off" name="company_website" value={trap} onChange={e=>setTrap(e.target.value)}/></label></div>;
  return {check,Trap,human,setHuman}}
// Checkbox-style human check. Swap the body for the Turnstile or hCaptcha widget; keep the onChange(token|null) contract.
function HumanCheck({onChange,compact}){const [st,setSt]=useState('idle');
  const run=async()=>{if(st!=='idle')return;setSt('checking');const r=await SHIELD.verify();setSt('ok');onChange&&onChange(r.token)};
  return <div className={'human'+(st==='ok'?' ok':'')+(compact?' sm':'')} role="group" aria-label="Human check">
    <button type="button" className="hbox" onClick={run} role="checkbox" aria-checked={st==='ok'} aria-busy={st==='checking'} disabled={st==='ok'}>
      <span className="hchk">{st==='checking'?<span className="hspin"/>:st==='ok'?<Icon n="check" s={14} sw={3}/>:null}</span>
      <span className="hlbl">{st==='ok'?'Verified human':st==='checking'?'Checking this browser…':'I am not a bot'}</span></button>
    <span className="hbrand" title="Placeholder for Cloudflare Turnstile or hCaptcha"><Icon n="lock" s={13}/><span>Stockr Shield</span></span></div>}
// Small button on profiles and posts. Real version writes to a reports table that moderators review.
function ReportButton({what,handle}){const {toast}=useS();const [open,setOpen]=useState(false);
  return <span style={{position:'relative'}}><button className="btn xs out" onClick={()=>setOpen(o=>!o)} aria-haspopup="menu" aria-expanded={open}><Icon n="bell" s={13}/>Report</button>
    {open&&<div className="rmenu" role="menu" style={{position:'absolute',right:0,top:'110%',zIndex:30,minWidth:210}}>{['Spam or promotion','Looks like a bot','Fake or misleading results','Impersonation'].map(r=><button key={r} role="menuitem" className="rmi" onClick={()=>{setOpen(false);toast('Thanks. We will review '+(handle?'@'+handle:what)+' and may remove it.')}}>{r}</button>)}</div>}</span>}
export {HumanCheck, ReportButton, SHIELD, useShield};
