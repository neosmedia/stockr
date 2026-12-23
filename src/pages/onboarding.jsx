import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {AVC, HANDLES, SYM, TOP100} from '../data/data';
import {fmt, pct, price} from '../lib/helpers';
import {Avatar, Icon, Wordmark} from '../components/icons';
import {Inline, Progress, WORKFLOWS, plan} from '../components/chat';
import {Hub, Markets, Premium, Profile, Terminal} from './pages';
import {up} from '../components/shell';
function LiveQuotes({count=4}){
  // Onboarding only: a random handful of top blue-chip and tech names each visit, skewed to gainers. Each quote drifts up or down 0.1% every 3 seconds.
  const rows=useMemo(()=>{const pool=[...TOP100];for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
    return pool.slice(0,count).map(c=>{const chg=+(0.3+Math.random()*4.2).toFixed(2);return {...c,chg,price:+(c.price*(1+chg/100)).toFixed(2)}}).sort((x,y)=>y.chg-x.chg)},[]);
  const syms=rows.map(r=>r.sym);const base=Object.fromEntries(rows.map(r=>[r.sym,r]));
  const [q,setQ]=useState(()=>Object.fromEntries(rows.map(r=>[r.sym,r.price])));const [mv,setMv]=useState({});const [tick,setTick]=useState(0);
  useEffect(()=>{const id=setInterval(()=>{const m={};syms.forEach(s=>m[s]=Math.random()<.5?1:-1);setQ(p=>{const n={};syms.forEach(s=>n[s]=+(p[s]*(1+m[s]*.001)).toFixed(2));return n});setMv(m);setTick(t=>t+1)},3000);return()=>clearInterval(id)},[]);
  return <div className="col" style={{gap:0,maxWidth:420}}>{syms.map(s=>{const c=base[s];const prev=c.price/(1+c.chg/100);const ch=(q[s]/prev-1)*100;
    return <div key={s} className="row" style={{padding:'12px 0',borderTop:'1px solid #2a2a2a'}}><b className="sp" title={c.name}>{s}</b><span className="mono" style={{color:'#8f8f8f'}}>{c.ex}</span>
      <span key={tick} className={'mono lq'+(mv[s]>0?' up':mv[s]<0?' dn':'')} style={{width:90,textAlign:'right'}}>{SYM[c.ccy]}{fmt(q[s])}</span>
      <span className="mono" style={{width:70,textAlign:'right',color:ch>=0?'#1ed760':'#ff6a5c'}}>{pct(ch)}</span></div>})}</div>}
function TypedHead({lines}){const full=lines.join('\n');const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;const [n,setN]=useState(reduce?full.length:0);
  useEffect(()=>{if(n>=full.length)return;const id=setTimeout(()=>setN(n+1),n===0?600:(full[n-1]==='.'?320:64));return()=>clearTimeout(id)},[n]);
  const [a,b]=full.slice(0,n).split('\n');
  return <h1 aria-label={lines.join(' ')} style={{fontSize:44,lineHeight:1.05,minHeight:93}}><span aria-hidden="true">{a}{b!==undefined&&<><br/>{b}</>}<span className="caret"/></span></h1>}
function Onboarding({me,setMe,onDone,setPremium,start=0}){const [step,setStep]=useState(start);const [email,setEmail]=useState('');const [mk,setMk]=useState(['NASDAQ','XETRA']);const [lvl,setLvl]=useState('Intermediate');const [goal,setGoal]=useState('Grow');const [plan,setPlan]=useState('Free');const [wf,setWf]=useState(['research','div']);const [copied,setCopied]=useState(false);
  useEffect(()=>{const o=document.querySelector('.onb');o&&o.scrollTo&&o.scrollTo(0,0)},[step]);
  // Toggle a value in a multi-select list
  const tog=(a,s,v)=>s(a.includes(v)?a.filter(x=>x!==v):[...a,v]);
  // Step labels shown next to the progress bar so people know where they are
  const STEPS=['Account','Profile','Interests','Plan','Agent'];
  // Inline validation: errors only appear after the field was touched (blur), never while typing the first time
  const [touched,setTouched]=useState({});const touch=k=>setTouched(t=>({...t,[k]:true}));
  const emOk=/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  const hv=me.handle||'';
  // Usernames used by the sample community count as taken (stand-in for a server-side availability check)
  const hErr=hv.length<3?'Use at least 3 letters, numbers or underscores':HANDLES.includes(hv)?'@'+hv+' is already taken':'';
  const bio=me.bio||'';
  const sso=n=>{setMe({...me,name:me.name||(n==='Apple'?'Jordan Lee':'Alex Morgan'),handle:me.handle||(n==='Apple'?'jordan_lee':'alex_morgan'),provider:n});setStep(1)};
  // Gate the Continue button per step: profile needs a name and a free username, interests need at least one market
  const ok=step===1?!!(me.name.trim()&&!hErr):step===2?mk.length>0:true;
  const next=()=>{if(step===3&&plan==='Premium')setPremium(true);step<4?setStep(step+1):onDone()};
  const mkts=['NASDAQ','NYSE','XETRA','TSE','LSE','Euronext','HKEX','ASX'];
  return <div className={'onb'+(step>0?' deep':'')}><div className="brand"><div className="row"><Wordmark size={34} inv/></div>
      <div className="col brandmid" style={{gap:20}}><TypedHead lines={['Every market.','Around the clock.']}/><p style={{color:'#9b9b9b',maxWidth:420,fontSize:16}}>AI trading terminal + agent that researches and compares company profiles from Tokyo to New York.</p>
        <div className="col" style={{gap:0,maxWidth:420}}><LiveQuotes/></div></div>
      <span className="brandfoot" style={{color:'#888',fontSize:13}}>stockr.ai · Quotes as of 5 mins ago</span></div>
    <div className="r"><div className="show-sm onbwm" style={{paddingBottom:14}}><Wordmark size={30}/></div><div className="row" style={{gap:16}}>{/* Progress bar + "Step n of 5 · Name" label */}<div className="prog sp" style={{maxWidth:320}} role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={step+1} aria-label="Onboarding progress">{[0,1,2,3,4].map(i=><i key={i} className={i<=step?'on':''}/>)}</div><span className="stepname">Step {step+1} of 5 · {STEPS[step]}</span><span className="sp"/>{step>0&&<button className="btn sm out" onClick={onDone}>Skip setup</button>}</div>
      <div className="form">
      {step===0&&<><div className="col" style={{gap:6}}><h1>Create your account</h1><p className="muted">Free to join. Upgrade to Premium when you want copy trading.</p></div>
        <button className="sso blk2" onClick={()=>sso('Google')}>{/* official four-colour Google "G" on a white tile so it keeps its brand colours on the black button */}<span className="gtile" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18A10.98 10.98 0 0 0 1 12c0 1.78.43 3.46 1.18 4.94l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg></span>Continue with Google</button>
        <button className="sso" onClick={()=>sso('Apple')}><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M16.500 12.600c0-2.300 1.900-3.400 2-3.500-1.100-1.600-2.800-1.800-3.400-1.800-1.400-.1-2.800.9-3.500.9s-1.800-.8-3-.8c-1.500 0-3 .9-3.800 2.300-1.600 2.800-.4 7 1.200 9.300.8 1.100 1.700 2.400 2.900 2.300 1.200 0 1.600-.8 3-.8s1.800.8 3 .7c1.300 0 2-1.100 2.800-2.200.9-1.300 1.200-2.500 1.300-2.600-.1 0-2.500-1-2.500-3.800zM14.200 5.800c.6-.8 1.100-1.800.9-2.800-.9 0-2 .6-2.600 1.400-.6.700-1.100 1.700-.9 2.700 1 .1 2-.5 2.600-1.300z"/></svg>Continue with Apple</button>
        <div className="row muted"><hr className="sp" style={{border:0,borderTop:'1px solid var(--line)'}}/>or<hr className="sp" style={{border:0,borderTop:'1px solid var(--line)'}}/></div>
        {/* Email sign-up is a real form so Enter submits; the error shows after the field is blurred */}
        <form className="col" style={{gap:14}} noValidate onSubmit={e=>{e.preventDefault();if(!emOk){touch('em');return}setMe({...me,name:me.name||'New Trader',handle:me.handle||email.split('@')[0].replace(/[^a-z0-9_]/gi,'_').toLowerCase()});setStep(1)}}>
          <div className="fld"><label className="l" htmlFor="em">Email</label>
            <input id="em" className={'in'+(touched.em?(emOk?' good':' bad'):'')} type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} onBlur={()=>email&&touch('em')} aria-invalid={!!touched.em&&!emOk} aria-describedby="em-h"/>
            <div id="em-h" className={'hint'+(touched.em?(emOk?' good':' bad'):'')}>{touched.em?(emOk?<><Icon n="check" s={12} sw={3}/>Looks good</>:'Enter a valid email, like you@example.com'):'We will send a one-time code. No password to remember.'}</div></div>
          <button type="submit" className="btn lg block pri" disabled={!email}>Continue with email</button></form>
        <p className="muted" style={{fontSize:12}}>By continuing you agree to the Terms and Privacy Policy. Already have an account? <button style={{textDecoration:'underline',fontWeight:600}} onClick={()=>sso('Google')}>Log in</button></p></>}
      {step===1&&<><div className="col" style={{gap:6}}><h1>Set up your profile</h1><p className="muted">This is how the community sees you. Your Stockr ID is assigned once.</p></div>
        <div className="row" style={{gap:16}}><Avatar u={me} s={72}/><div className="row wrap">{AVC.slice(0,6).map((c,i)=><button key={c} aria-label={'Avatar color '+(i+1)} onClick={()=>setMe({...me,hue:i})} style={{width:28,height:28,borderRadius:'50%',background:c,boxShadow:(me.hue||0)===i?'0 0 0 2px var(--bg),0 0 0 4px var(--fg)':'none'}}/>)}</div></div>
        <div className="fld"><label className="l" htmlFor="dn">Display name</label><input id="dn" className="in" maxLength={40} autoComplete="name" value={me.name} onChange={e=>setMe({...me,name:e.target.value})}/></div>
        {/* Username: lowercase letters, numbers, underscore. Availability is checked live */}
        <div className="fld"><label className="l" htmlFor="hd">Username</label>
          <div className="pre"><span>@</span><input id="hd" className={'in'+(hv?(hErr?' bad':' good'):'')} maxLength={20} autoCapitalize="none" autoCorrect="off" spellCheck={false} value={me.handle} onChange={e=>setMe({...me,handle:e.target.value.replace(/[^a-z0-9_]/gi,'').toLowerCase()})} aria-invalid={!!hErr} aria-describedby="hd-h"/></div>
          <div id="hd-h" className={'hint'+(hv?(hErr?' bad':' good'):'')}>{hv?(hErr||<><Icon n="check" s={12} sw={3}/>@{hv} is available</>):'This is your public handle in Hub'}</div></div>
        {/* Optional bio with a live character counter */}
        <div className="fld"><label className="l" htmlFor="bi">Bio <span className="muted" style={{fontWeight:400}}>(optional)</span></label><textarea id="bi" className="in" rows={2} maxLength={140} placeholder="What do you invest in?" value={bio} onChange={e=>setMe({...me,bio:e.target.value})}/><div className="hint" style={{justifyContent:'flex-end'}}>{bio.length}/140</div></div>
        <div className="card flat row"><Icon n="lock" s={16}/><div className="sp"><div className="muted" style={{fontSize:12,fontWeight:600}}>Your Stockr ID</div><b className="mono" style={{fontSize:18}}>{me.sid}</b></div><button className="btn sm out" onClick={()=>{try{navigator.clipboard.writeText(me.sid)}catch(e){}setCopied(true)}}>{copied?'Copied':'Copy'}</button></div>
        <div className="row"><div className="sp"><b>Public profile</b><div className="muted" style={{fontSize:12}}>Appear on the leaderboard and let others copy you</div></div><button className={'switch'+(me.pub?' on':'')} role="switch" aria-checked={!!me.pub} aria-label="Public profile" onClick={()=>setMe({...me,pub:!me.pub})}><i/></button></div></>}
      {step===2&&<><div className="col" style={{gap:6}}><h1>What do you follow?</h1><p className="muted">We use this to tune Home, trending and your agent.</p></div>
        <div className="fld"><label className="l">Markets <span className="muted" style={{fontWeight:400}}>· {mk.length} selected</span></label><div className="row wrap">{mkts.map(m=><button key={m} className={'chip'+(mk.includes(m)?' on':'')} aria-pressed={mk.includes(m)} onClick={()=>tog(mk,setMk,m)}>{m}</button>)}</div>{!mk.length&&<div className="hint bad">Pick at least one market to continue</div>}</div>
        <div><label className="l">Experience</label><div className="seg">{['Beginner','Intermediate','Pro'].map(v=><button key={v} className={lvl===v?'on':''} onClick={()=>setLvl(v)}>{v}</button>)}</div></div>
        <div><label className="l">Main goal</label><div className="seg">{['Grow','Income','Trade actively'].map(v=><button key={v} className={goal===v?'on':''} onClick={()=>setGoal(v)}>{v}</button>)}</div></div></>}
      {step===3&&<><div className="col" style={{gap:6}}><h1>Choose your plan</h1><p className="muted">Change anytime. No card needed for Free.</p></div>
        {/* Plan cards: radio-style choice with a short feature list each */}
        {[['Free','$0',['Terminal and global markets','Agent research and compare','Watchlists, Hub and leaderboard','Supported by ads']],['Premium','$19 / month',['Everything in Free','Founders perks and connected partners','Copy trades and VIP experience','14-day free trial, no ads']]].map(([n,p,fs])=><button key={n} role="radio" aria-checked={plan===n} className={'opt'+(plan===n?' on':'')} onClick={()=>setPlan(n)}><span className="chk" style={{borderRadius:'50%'}}>{plan===n&&<Icon n="check" s={12} sw={3}/>}</span><div className="col sp" style={{gap:8}}><div className="row"><b style={{fontSize:16}}>{n}</b>{n==='Premium'&&<span className="tag inv">Best for traders</span>}<span className="sp"/><b className="mono">{p}</b></div><div className="col" style={{gap:4}}>{fs.map(f=><span key={f} className="feat"><Icon n="check" s={14} sw={2.5}/>{f}</span>)}</div></div></button>)}</>}
      {step===4&&<><div className="col" style={{gap:6}}><h1>Meet your agent</h1><p className="muted">Pick the workflows you want pinned to Home. Mention companies, users and files with @ in any chat.</p></div>
        <div className="col">{WORKFLOWS.map(w=><button key={w.id} className={'opt'+(wf.includes(w.id)?' on':'')} style={{padding:12,alignItems:'center'}} onClick={()=>tog(wf,setWf,w.id)}><span className="chk">{wf.includes(w.id)&&<Icon n="check" s={12} sw={3}/>}</span><Icon n={w.i} s={18}/><b className="sp">{w.l}</b></button>)}</div></>}
      {step>0&&<div className="row" style={{marginTop:4}}><button className="btn out" onClick={()=>setStep(step-1)} aria-label={'Back to '+STEPS[step-1]}>Back</button><span className="sp"/><button className="btn pri lg" disabled={!ok} onClick={next}>{step===4?'Open Stockr':step===3&&plan==='Premium'?'Start free trial':'Continue'}</button></div>}
      </div></div></div>}
export {LiveQuotes, Onboarding, TypedHead};
