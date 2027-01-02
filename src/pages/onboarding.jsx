import React,{useState,useEffect,useRef,useMemo} from 'react';
import {AVC, CCY_LIST, COMP, HANDLES, SYM, SYMS, TOP100} from '../data/data';
import {fmt, pct} from '../lib/helpers';
import {Avatar, Busy, Icon, Loader, WordmarkUp} from '../components/icons';
import {SITE, useS} from '../lib/context';
import {WORKFLOWS, plan} from '../components/chat';
import {HumanCheck, SHIELD, useShield} from '../components/shield';
import {PaymentForm} from '../lib/lazy';
import {Hint} from '../components/ui';
import {AUTH} from '../lib/auth';
// Sign up, verify, profile and agent setup. Each step is a full-screen card.
function LiveQuotes({count=4}){
  // Onboarding only: a random handful of top blue-chip and tech names each visit, skewed to gainers. Each quote drifts up or down 0.1% every 3 seconds.
  const rows=useMemo(()=>{const shuf=l=>{for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};
    // Always show two of 2026's best performers, then fill with random blue chips
    const top=shuf(SYMS.filter(x=>COMP[x].ytd>100).map(x=>({sym:x,name:COMP[x].name,ex:COMP[x].ex,ccy:COMP[x].ccy,price:COMP[x].price}))).slice(0,Math.min(2,count));
    const used=new Set(top.map(t=>t.sym));const pool=shuf(TOP100.filter(t=>!used.has(t.sym)));
    return top.concat(pool.slice(0,count-top.length)).map(c=>{const chg=+(0.3+Math.random()*4.2).toFixed(2);return {...c,chg,price:+(c.price*(1+chg/100)).toFixed(2)}}).sort((x,y)=>y.chg-x.chg)},[]);
  const syms=rows.map(r=>r.sym);const base=Object.fromEntries(rows.map(r=>[r.sym,r]));
  const [q,setQ]=useState(()=>Object.fromEntries(rows.map(r=>[r.sym,r.price])));const [mv,setMv]=useState({});const [tick,setTick]=useState(0);
  useEffect(()=>{const id=setInterval(()=>{const m={};syms.forEach(s=>m[s]=Math.random()<.5?1:-1);setQ(p=>{const n={};syms.forEach(s=>n[s]=+(p[s]*(1+m[s]*.001)).toFixed(2));return n});setMv(m);setTick(t=>t+1)},3000);return()=>clearInterval(id)},[]);
  return <div className="col" style={{gap:0,maxWidth:420}}>{syms.map(s=>{const c=base[s];const prev=c.price/(1+c.chg/100);const ch=(q[s]/prev-1)*100;
    return <div key={s} className="row" style={{padding:'12px 0',borderTop:'1px solid #2a2a2a'}}><b className="sp" title={c.name}>{s}</b><span className="mono" style={{color:'#8f8f8f'}}>{c.ex}</span>
      <span key={tick} className={'mono lq'+(mv[s]>0?' up':mv[s]<0?' dn':'')} style={{width:90,textAlign:'right'}}>{SYM[c.ccy]}{fmt(q[s])}</span>
      <span className="mono" style={{width:70,textAlign:'right',color:ch>=0?'var(--green-l)':'#FF8A70'}}>{pct(ch)}</span></div>})}</div>}
// Headline that types one set of lines, holds, fades out, then types the next set. The last set stays on screen.
function TypedHead({sets}){const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [k,setK]=useState(0);const full=sets[k].join('\n');const [n,setN]=useState(reduce?full.length:0);const [fade,setFade]=useState(false);
  useEffect(()=>{
    if(n<full.length){const id=setTimeout(()=>setN(n+1),n===0?(k?250:600):(full[n-1]==='.'?200:38));return()=>clearTimeout(id)}
    if(reduce)return;
    const last=k>=sets.length-1;const wait=last?6000:2200;                              // the last set stays 6 seconds, then the whole animation loops
    const hold=setTimeout(()=>setFade(true),wait);                                      // pause with the full sentence showing
    const next=setTimeout(()=>{setK(last?0:k+1);setN(0);setFade(false)},wait+700);      // after the fade, start the next set (or the first again)
    return()=>{clearTimeout(hold);clearTimeout(next)}},[n,k]);
  const [a,b]=full.slice(0,n).split('\n');
  return <h1 className="typed-h" aria-label={sets[sets.length-1].join(' ')} style={{opacity:fade?0:1,transition:'opacity .7s ease'}}><span aria-hidden="true">{a}{b!==undefined&&<><br/><span className="l2">{b}</span></>}<span className={'caret'+(n>=full.length?' done':'')}/></span></h1>}
function OtpEntry({email,onVerified,onBack,demoErr,login}){
  // One-time code screen. Prototype rule: 123456 works, anything else shows the error states (3 wrong tries locks the form until a new code is requested).
  const blank=['','','','','',''];
  const [d,setD]=useState(demoErr?['1','2','3','4','5','0']:blank);
  const [err,setErr]=useState(demoErr?'That code is not right. 2 attempts left.':'');
  const [tries,setTries]=useState(demoErr?1:0);const [cool,setCool]=useState(demoErr?0:30);const [sent,setSent]=useState(false);const [shake,setShake]=useState(demoErr?1:0);const [busy,setBusy]=useState(false);
  const refs=useRef([]);const locked=tries>=3||busy;
  useEffect(()=>{if(cool<=0)return;const t=setTimeout(()=>setCool(c=>c-1),1000);return()=>clearTimeout(t)},[cool]);
  useEffect(()=>{if(!demoErr&&refs.current[0])refs.current[0].focus()},[]);
  const submit=async arr=>{const code=arr.join('');if(code.length<6){setErr('Enter all 6 digits.');return}
    if(busy)return;setBusy(true);const r=await AUTH.verify(email,code);setBusy(false);
    if(r.ok){setErr('');onVerified();return}
    if(r.error==='rate'){setErr('Too many attempts. Wait a minute and try again.');setShake(x=>x+1);return}
    const n=tries+1;setTries(n);setShake(x=>x+1);setSent(false);setD(blank);setTimeout(()=>{if(refs.current[0])refs.current[0].focus()},40);
    if(n>=3){setErr('Too many incorrect attempts. Request a new code to try again.');setCool(0)}
    else setErr((AUTH.live?'That code is not right or has expired. ':'That code is not right. ')+(3-n)+(3-n===1?' attempt':' attempts')+' left.')};
  const change=(i,raw)=>{const v=raw.replace(/\D/g,'');const nd=[...d];setSent(false);
    if(!v){nd[i]='';setD(nd);return}
    if(v.length>1){v.slice(0,6-i).split('').forEach((c,k)=>nd[i+k]=c)}else nd[i]=v;
    setD(nd);if(err&&!locked)setErr('');
    const last=Math.min(i+v.length,5);if(refs.current[last])refs.current[last].focus();
    if(nd.every(Boolean))submit(nd)};
  const key=(i,e)=>{if(e.key==='Backspace'&&!d[i]&&i>0){refs.current[i-1].focus()}if(e.key==='ArrowLeft'&&i>0)refs.current[i-1].focus();if(e.key==='ArrowRight'&&i<5)refs.current[i+1].focus()};
  const resend=async()=>{if(cool>0)return;const lim=SHIELD.rate('otp-send',5,3600000);if(!lim.ok){setErr('Too many emails requested. Try again in '+Math.ceil(lim.wait/60)+' minutes.');return}const r=await AUTH.sendCode(email,login);if(!r.ok){setErr(r.error);return}setD(blank);setErr('');setTries(0);setCool(30);setSent(true);setShake(0);if(refs.current[0])refs.current[0].focus()};
  return <div className="col" style={{gap:20}}>
    <button type="button" className="row muted" style={{alignSelf:'flex-start',fontWeight:600,gap:6}} onClick={onBack}><Icon n="left" s={16}/>Use a different email</button>
    <div className="col" style={{gap:6}}><h1>Enter your code</h1><p className="muted">We sent a 6-digit code to <b style={{color:'var(--fg)'}}>{email||'alex@example.com'}</b>. It expires in 10 minutes.</p></div>
    <form className="col" style={{gap:14}} noValidate onSubmit={e=>{e.preventDefault();if(!locked)submit(d)}}>
      <div key={shake} className={'otp'+(err?' bad':'')+(shake?' shake':'')} role="group" aria-label="One-time code">{d.map((c,i)=><input key={i} ref={el=>refs.current[i]=el} className="otpc" inputMode="numeric" autoComplete={i===0?'one-time-code':'off'} maxLength={6} value={c} disabled={locked} aria-label={'Digit '+(i+1)+' of 6'} aria-invalid={!!err} aria-describedby="otp-h" onChange={e=>change(i,e.target.value)} onKeyDown={e=>key(i,e)} onFocus={e=>e.target.select()}/>)}</div>
      <div id="otp-h" role="alert" className={'hint'+(err?' bad':sent?' good':'')} style={{minHeight:18}}>{err||(sent?<><Icon n="check" s={12} sw={3}/>New code sent</>:'')}</div>
      <button type="submit" className="btn lg block go" disabled={locked}><Busy on={busy} label="Checking…">Verify and continue</Busy></button></form>
    <div className="row muted" style={{justifyContent:'center',gap:6,fontSize:14}}>Did not get it?<button type="button" style={{fontWeight:600,textDecoration:cool>0?'none':'underline',opacity:cool>0?.6:1,color:cool>0?'inherit':'var(--fg)'}} disabled={cool>0} onClick={resend}>{cool>0?'Resend code in '+cool+'s':'Resend code'}</button></div>
    {!AUTH.live&&<div className="tag info tcode" role="note">Testing: enter the code <b className="num">123456</b></div>}</div>}
function LinkSent({email,onDone,onBack,login,onCode}){
  // Magic-link screen (live mode, and the 'link' jump in the prototype). The person taps the link in their email. If they do it in this browser, the session appears here and we move on by ourselves.
  const [cool,setCool]=useState(30);const [msg,setMsg]=useState('');const [bad,setBad]=useState(false);const [busy,setBusy]=useState(false);
  useEffect(()=>{if(cool<=0)return;const t=setTimeout(()=>setCool(c=>c-1),1000);return()=>clearTimeout(t)},[cool]);
  // Move on the moment the link is opened in this browser: poll, react to Supabase's cross-tab sign-in event, and re-check when this tab is shown again.
  useEffect(()=>{if(!AUTH.live)return;let done=false;const check=async()=>{if(done)return;if(await AUTH.session()){done=true;onDone()}};
    const iv=setInterval(check,1500);const vis=()=>{if(!document.hidden)check()};document.addEventListener('visibilitychange',vis);window.addEventListener('focus',check);window.addEventListener('storage',check);
    const off=AUTH.onSignedIn(check);
    return()=>{done=true;clearInterval(iv);document.removeEventListener('visibilitychange',vis);window.removeEventListener('focus',check);window.removeEventListener('storage',check);off()}},[]);
  const resend=async()=>{if(cool>0||busy)return;const lim=SHIELD.rate('otp-send',5,3600000);if(!lim.ok){setBad(true);setMsg('Too many emails requested. Try again in '+Math.ceil(lim.wait/60)+' minutes.');return}setBusy(true);const r=await AUTH.sendCode(email,login);setBusy(false);if(!r.ok){setBad(true);setMsg(r.error);return}setBad(false);setMsg('New link sent');setCool(30)};
  return <div className="col" style={{gap:20}}>
    <button type="button" className="row muted" style={{alignSelf:'flex-start',fontWeight:600,gap:6}} onClick={onBack}><Icon n="left" s={16}/>Use a different email</button>
    <span className="ptile" style={{width:56,height:56,borderRadius:16}} aria-hidden="true"><Icon n="mail" s={26}/></span>
    <div className="col" style={{gap:6}}><h1>Check your email</h1><p className="muted">We sent a sign-in link to <b style={{color:'var(--fg)'}}>{email||'alex@example.com'}</b>. Tap it on this device to {login?'log in':'finish creating your account'}. This page continues on its own.</p></div>
    <div role="status" aria-live="polite" className={'hint'+(bad?' bad':msg?' good':'')} style={{minHeight:18}}>{msg&&<>{!bad&&<Icon n="check" s={12} sw={3}/>}{msg}</>}</div>
    <div className="col" style={{gap:6}}><div className="row muted" style={{justifyContent:'center',gap:6,fontSize:14}}>Did not get it?<button type="button" style={{fontWeight:600,textDecoration:cool>0?'none':'underline',opacity:cool>0?.6:1,color:cool>0?'inherit':'var(--fg)'}} disabled={cool>0||busy} onClick={resend}>{cool>0?'Resend link in '+cool+'s':'Resend link'}</button></div><p className="muted" style={{fontSize:12,textAlign:'center'}}>Check your spam folder. The link can be used once.</p>{AUTH.live&&onCode&&<p className="muted" style={{fontSize:13,textAlign:'center'}}>Opened the link on another device? <button type="button" className="legal-link" style={{textDecoration:'none',fontWeight:600}} onClick={onCode}>Enter the code instead</button></p>}</div>
    {!AUTH.live&&<button type="button" className="btn out block" onClick={onDone}>Prototype: pretend I tapped the link</button>}</div>}
function Onboarding({me,setMe,onDone,setPremium,setModal,start=0,onAuthed}){const S0=useS();const {openLegal}=S0;const [step,setStep]=useState(typeof start==='number'?start:0);const [codeMode,setCodeMode]=useState(false);const [otp,setOtp]=useState(typeof start==='string'&&(start.indexOf('otp')===0||start==='link'));const [login,setLogin]=useState(start==='login');const [email,setEmail]=useState('');const [mk,setMk]=useState(['NASDAQ','XETRA']);const [lvl,setLvl]=useState('Intermediate');const [goal,setGoal]=useState('Grow');const [plan,setPlan]=useState('Free');const [wf,setWf]=useState([]);const [copied,setCopied]=useState(false);const [busy,setBusy]=useState(false);const [formErr,setFormErr]=useState('');const [hFree,setHFree]=useState(null);
  useEffect(()=>{const o=document.querySelector('.onb');o&&o.scrollTo&&o.scrollTo(0,0)},[step,login,otp]);
  // Toggle a value in a multi-select list
  const tog=(a,s,v)=>s(a.includes(v)?a.filter(x=>x!==v):[...a,v]);
  // Step labels shown next to the progress bar so people know where they are
  const STEPS=['Account','Profile','Interests','Plan','Agent'];
  // Inline validation: errors only appear after the field was touched (blur), never while typing the first time
  const [touched,setTouched]=useState({});const touch=k=>setTouched(t=>({...t,[k]:true}));const sh=useShield();
  const emOk=/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  const hv=me.handle||'';
  // Usernames used by the sample community count as taken (stand-in for a server-side availability check)
  const hErr=hv.length<3?'Use at least 3 letters, numbers or underscores':SHIELD.botHandle(hv)?'Pick a more personal username. Long number strings are blocked to keep bots out.':HANDLES.includes(hv)||hFree===false?'@'+hv+' is already taken':'';
  // Live mode: ask the database whether the username is free (debounced)
  useEffect(()=>{setHFree(null);if(!AUTH.live||step!==1||hv.length<3)return;let on=true;const t=setTimeout(()=>{AUTH.handleFree(hv).then(v=>{if(on)setHFree(v===null?true:v)})},350);return()=>{on=false;clearTimeout(t)}},[hv,step]);
  const sso=n=>{if(AUTH.live){setFormErr('');if(n==='Google'||n==='GitHub'||n==='X'){AUTH.oauth(n.toLowerCase()).then(r=>{if(!r.ok)setFormErr(n+' sign-in is not available right now. Use your email instead.')})}else setFormErr('Apple sign-in is coming soon. Use your email, Google, GitHub or X.');return}if(login){onDone();return}setMe({...me,name:me.name||(n==='Apple'?'Jordan Lee':'Alex Morgan'),handle:me.handle||(n==='Apple'?'jordan_lee':'alex_morgan'),provider:n});setStep(1)};
  // Gate the Continue button per step: profile needs a name and a free username, interests need at least one market
  const ok=step===1?!!(me.name.trim()&&!hErr&&hFree!==null||me.name.trim()&&!hErr&&!AUTH.live):step===2?mk.length>0:true;
  // Each step saves to the database in live mode before moving on
  const finish=async()=>{if(AUTH.live){setBusy(true);const r=await AUTH.save(null,{onboarded:true,workflows:wf});setBusy(false);if(!r.ok){setFormErr(r.error);return}}onDone()};
  const [paying,setPaying]=useState(false);
  const next=async()=>{setFormErr('');
    if(AUTH.live&&step===1){setBusy(true);const r=await AUTH.save(me);setBusy(false);if(!r.ok){setFormErr(r.error);return}}
    if(AUTH.live&&step===2){setBusy(true);const r=await AUTH.save(null,{markets:mk,level:lvl,goal});setBusy(false);if(!r.ok){setFormErr(r.error);return}}
    if(step===3&&plan==='Premium'){setPaying(true);return}   // Premium needs a payment method first (Stripe), then continues to step 4
    step<4?setStep(step+1):finish()};
  const mkts=['NASDAQ','NYSE','XETRA','TSE','LSE','Euronext','HKEX','ASX'];
  return <div className={'onb'+(step>0?' deep':'')}><div className="brand"><div className="row"><WordmarkUp size={34} inv/></div>
      <div className="col brandmid" style={{gap:20}}><TypedHead sets={[['Every market.','Around the clock.'],['Stalk stocks.','Agentic due diligence.']]}/><p style={{color:'#9b9b9b',maxWidth:420,fontSize:16}}>AI trading terminal + agent that researches and compares company profiles from Tokyo to New York.</p>
        <div className="col" style={{gap:0,maxWidth:420}}><LiveQuotes/></div></div>
      <span className="brandfoot" style={{color:'#888',fontSize:13}}>{SITE.domain} · <button className="lnk" onClick={()=>openLegal('terms')}>Terms</button> · <button className="lnk" onClick={()=>openLegal('privacy')}>Privacy</button> · Quotes as of 5 mins ago · <button className="lnk" onClick={()=>setModal({t:'advertise'})}>Add company</button></span></div>
    <div className={'r'+(login?' login':'')}><div className="show-sm onbwm" style={{paddingBottom:14}}><WordmarkUp size={30}/></div><div className="row" style={{gap:16}}>{/* Progress bar + "Step n of 5 · Name" label */}<div className="prog sp" style={{maxWidth:320}} role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={step+1} aria-label="Onboarding progress">{[0,1,2,3,4].map(i=><i key={i} className={i<=step?'on':''}/>)}</div><span className="stepname">Step {step+1} of 5 · {STEPS[step]}</span><span className="sp"/>{step>(AUTH.live?1:0)&&<button className="btn sm out" disabled={busy} onClick={finish}>Skip setup</button>}</div>
      <div className="form">
      {step===0&&otp&&((AUTH.live||start==='link')&&!codeMode?<LinkSent email={email} login={login} onCode={()=>setCodeMode(true)} onBack={()=>setOtp(false)} onDone={()=>{if(AUTH.live){onAuthed&&onAuthed();return}if(login){onDone();return}setMe({...me,name:me.name||'New Trader',handle:me.handle||(email||SITE.mail('new_trader')).split('@')[0].replace(/[^a-z0-9_]/gi,'_').toLowerCase()});setOtp(false);setStep(1)}}/>:<OtpEntry email={email} login={login} demoErr={start==='otp-err'} onBack={()=>codeMode?setCodeMode(false):setOtp(false)} onVerified={()=>{if(AUTH.live){onAuthed&&onAuthed();return}if(login){onDone();return}setMe({...me,name:me.name||'New Trader',handle:me.handle||(email||SITE.mail('new_trader')).split('@')[0].replace(/[^a-z0-9_]/gi,'_').toLowerCase()});setOtp(false);setStep(1)}}/>)}
      {step===0&&!otp&&<><div className="col" style={{gap:6}}><h1>{login?'Log in to Stocker':'Create your free account'}</h1><p className="muted">{login?'Welcome back. Pick up where you left off.':'Start with $5k in play money to try trades, no card needed.'}</p></div>
        <button className="sso" onClick={()=>sso('Google')}>{/* official four-colour Google "G" on a white tile so it keeps its brand colours on the black button */}<span className="gtile" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18A10.98 10.98 0 0 0 1 12c0 1.78.43 3.46 1.18 4.94l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg></span>Continue with Google</button>
        <button className="sso" onClick={()=>sso('GitHub')}><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>Continue with GitHub</button>
        <button className="sso" onClick={()=>sso('X')}><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>Continue with X</button>
        {/* Apple sign-in is off for now (needs an Apple Developer account). Uncomment when it is set up:
        <button className="sso" disabled aria-disabled="true" title="Apple sign-in is coming soon" onClick={()=>sso('Apple')}><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M16.500 12.600c0-2.300 1.900-3.400 2-3.500-1.100-1.600-2.800-1.800-3.400-1.800-1.400-.1-2.800.9-3.500.9s-1.800-.8-3-.8c-1.500 0-3 .9-3.800 2.300-1.600 2.800-.4 7 1.200 9.300.8 1.100 1.700 2.400 2.900 2.300 1.200 0 1.600-.8 3-.8s1.800.8 3 .7c1.300 0 2-1.100 2.800-2.200.9-1.300 1.200-2.500 1.300-2.600-.1 0-2.500-1-2.500-3.800zM14.200 5.800c.6-.8 1.100-1.800.9-2.800-.9 0-2 .6-2.600 1.400-.6.700-1.100 1.700-.9 2.700 1 .1 2-.5 2.600-1.300z"/></svg>Continue with Apple</button>
        */}
        <div className="row muted"><hr className="sp" style={{border:0,borderTop:'1px solid var(--line)'}}/>or<hr className="sp" style={{border:0,borderTop:'1px solid var(--line)'}}/></div>
        {/* Email sign-up is a real form so Enter submits; the error shows after the field is blurred */}
        <form className="col" style={{gap:14}} noValidate onSubmit={async e=>{e.preventDefault();if(!emOk){touch('em');return}const bad=sh.check();if(bad){setFormErr(bad);return}const lim=SHIELD.rate('otp-send',5,3600000);if(!lim.ok){setFormErr('Too many emails requested. Try again in '+Math.ceil(lim.wait/60)+' minutes.');return}setFormErr('');if(AUTH.live){setBusy(true);const r=await AUTH.sendCode(email.trim(),login,sh.human);setBusy(false);if(!r.ok){setFormErr(r.error);return}}setOtp(true)}}>
          <div className="fld"><label className="l" htmlFor="em">Email</label>
            <input id="em" className={'in'+(touched.em?(emOk?' good':' bad'):'')} type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} onBlur={()=>email&&touch('em')} aria-invalid={!!touched.em&&!emOk} aria-describedby="em-h"/>
            <div id="em-h" className={'hint'+(touched.em?(emOk?' good':' bad'):'')}>{touched.em?(emOk?<><Icon n="check" s={12} sw={3}/>Looks good</>:'Enter a valid email, like you@example.com'):"We'll send a magic link. No password to remember."}</div></div>
          {sh.Trap}<HumanCheck onChange={sh.setHuman}/>
          {formErr&&<Hint t={formErr}/>}<button type="submit" className="btn lg block go" disabled={!email||busy}><Busy on={busy} label="Sending…">Continue with email</Busy></button></form>
        {login?<p className="muted" style={{fontSize:14,textAlign:'center'}}>New to Stocker? <button style={{textDecoration:'underline',fontWeight:600,color:'var(--fg)'}} onClick={()=>{setLogin(false);setTouched({})}}>Sign up</button></p>:<p className="muted" style={{fontSize:14,textAlign:'center'}}>Have an account? <button style={{textDecoration:'underline',fontWeight:600}} onClick={()=>{setLogin(true);setTouched({})}}>Login</button></p>}</>}
      {step===1&&<><div className="col" style={{gap:6}}><h1>Set up your profile</h1><p className="muted">This is how the community sees you.</p></div>
        <div className="row" style={{gap:16}}><Avatar u={me} s={72}/><div className="row wrap">{AVC.slice(0,6).map((c,i)=><button key={c} aria-label={'Avatar color '+(i+1)} onClick={()=>setMe({...me,hue:i})} style={{width:28,height:28,borderRadius:'50%',background:c,boxShadow:(me.hue||0)===i?'0 0 0 2px var(--bg),0 0 0 4px var(--fg)':'none'}}/>)}</div></div>
        <div className="fld"><label className="l" htmlFor="dn">Display name</label><input id="dn" className="in" maxLength={40} autoComplete="name" value={me.name} onChange={e=>setMe({...me,name:e.target.value})}/></div>
        {/* Username: lowercase letters, numbers, underscore. Availability is checked live */}
        <div className="fld"><label className="l" htmlFor="hd">Username</label>
          <div className="pre"><span>@</span><input id="hd" className={'in'+(hv?(hErr?' bad':' good'):'')} maxLength={20} autoCapitalize="none" autoCorrect="off" spellCheck={false} value={me.handle} onChange={e=>setMe({...me,handle:e.target.value.replace(/[^a-z0-9_]/gi,'').toLowerCase()})} aria-invalid={!!hErr} aria-describedby="hd-h"/></div>
          <div id="hd-h" className={'hint'+(hv?(hErr?' bad':' good'):'')}>{hv?(hErr||<><Icon n="check" s={12} sw={3}/>@{hv} is available</>):'This is your public handle in Hub'}</div></div>
        <div className="row"><div className="sp"><b>Public profile</b><div className="muted" style={{fontSize:12}}>Appear on the leaderboard and let others copy you</div></div><button className={'switch'+(me.pub?' on':'')} role="switch" aria-checked={!!me.pub} aria-label="Public profile" onClick={()=>setMe({...me,pub:!me.pub})}><i/></button></div></>}
      {step===2&&<><div className="col" style={{gap:6}}><h1>What do you follow?</h1><p className="muted">We use this to tune Home, trending and your agent.</p></div>
        <div className="fld"><label className="l">Markets <span className="muted" style={{fontWeight:400}}>· {mk.length} selected</span></label><div className="row wrap">{mkts.map(m=><button key={m} className={'chip'+(mk.includes(m)?' on':'')} aria-pressed={mk.includes(m)} onClick={()=>tog(mk,setMk,m)}>{m}</button>)}</div>{!mk.length&&<div className="hint bad">Pick at least one market to continue</div>}</div>
        <div className="fld"><label className="l">Currency <span className="muted" style={{fontWeight:400}}>· change anytime</span></label><div className="row wrap" role="radiogroup" aria-label="Currency"><button role="radio" aria-checked={S0.ccyMode==='auto'} className={'chip'+(S0.ccyMode==='auto'?' on':'')} onClick={()=>S0.setCcyMode('auto')}>Follow the market</button>{CCY_LIST.map(k=><button key={k} role="radio" aria-checked={S0.ccyMode===k} className={'chip'+(S0.ccyMode===k?' on':'')} onClick={()=>S0.setCcyMode(k)}>{SYM[k].trim()===k?k:SYM[k].trim()+' '+k}</button>)}</div><div className="hint">Your practice account stays in US dollars. This only changes how amounts are shown.</div></div>
        <div><label className="l">Experience</label><div className="seg">{['Beginner','Intermediate','Pro'].map(v=><button key={v} className={lvl===v?'on':''} onClick={()=>setLvl(v)}>{v}</button>)}</div></div>
        <div><label className="l">Main goal</label><div className="seg">{['Grow','Income','Trade actively'].map(v=><button key={v} className={goal===v?'on':''} onClick={()=>setGoal(v)}>{v}</button>)}</div></div></>}
      {step===3&&paying&&<PaymentForm title="Start your free trial" items={[['Stocker Premium · Monthly','$9.95 / month']]} due="$0.00" then="Free for 14 days, then $9.95 / month. Cancel anytime." cta="Start free trial" email={me.email} onBack={()=>setPaying(false)} onLive={()=>AUTH.checkout('monthly')} onPaid={()=>{setPremium(true);setPaying(false);setStep(4)}}/>}
      {step===3&&!paying&&<><div className="col" style={{gap:6}}><h1>Choose your plan</h1><p className="muted">Change anytime. No card needed for Free.</p></div>
        {/* Plan cards: radio-style choice with a short feature list each */}
        {[['Free','$0',['Terminal and global markets','Agent research and compare','Watchlists, Hub and leaderboard','Supported by ads']],['Premium','$9.95 / month',['Everything in Free','Founders perks and connected partners','Copy trades and VIP experience','14-day free trial, no ads']]].map(([n,p,fs])=><button key={n} role="radio" aria-checked={plan===n} className={'opt'+(plan===n?' on':'')} onClick={()=>setPlan(n)}><span className="chk" style={{borderRadius:'50%'}}>{plan===n&&<Icon n="check" s={12} sw={3}/>}</span><div className="col sp" style={{gap:8}}><div className="row"><b style={{fontSize:16}}>{n}</b>{n==='Premium'&&<span className="tag inv">Best for traders</span>}<span className="sp"/><b className="mono">{p}</b></div><div className="col" style={{gap:4}}>{fs.map(f=><span key={f} className="feat"><Icon n="check" s={14} sw={2.5}/>{f}</span>)}</div></div></button>)}</>}
      {step===4&&<><div className="col" style={{gap:6}}><h1>Meet your agent</h1><p className="muted">Pick the workflows you want pinned to Home. Mention companies, users and files with @ in any chat.</p></div>
        <div className="col">{WORKFLOWS.map(w=><button key={w.id} className={'opt'+(wf.includes(w.id)?' on':'')} style={{padding:12,alignItems:'center'}} onClick={()=>tog(wf,setWf,w.id)}><span className="chk">{wf.includes(w.id)&&<Icon n="check" s={12} sw={3}/>}</span><b className="sp">{w.l}</b></button>)}</div></>}
      {step>0&&!paying&&<>{formErr&&<Hint t={formErr}/>}{(step===1||step===2)&&<p className="muted" style={{fontSize:12}}>By continuing you agree to the <button type="button" className="legal-link" onClick={()=>openLegal('terms')}>Terms</button> and <button type="button" className="legal-link" onClick={()=>openLegal('privacy')}>Privacy Policy</button>.</p>}<div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginTop:4}}><button className="btn out lg" onClick={()=>setStep(step-1)} aria-label={'Back to '+STEPS[step-1]}>Back</button><button className="btn go lg" disabled={!ok} onClick={next}>{busy?<><Loader/>Saving…</>:step===4?'Done':step===3&&plan==='Premium'?'Continue to payment':'Continue'}</button></div></>}
      </div></div></div>}
export {LinkSent, LiveQuotes, Onboarding, OtpEntry, TypedHead};
