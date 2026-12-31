import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {COMP, FACTS, FILES, FX, HANDLES, INDICES, NEWS, REPORTS, SYM, SYMS, TOP100, UMAP, USERS} from '../data/data';
import {LEAGUES, cap, dv, findSyms, fmt, leagueOf, pct, pe1, price, ret1y, rp, usd, winningTrades} from '../lib/helpers';
import {Avatar, CoLogo, Dots, Icon, P} from './icons';
import {useS} from '../lib/context';
import {ChartCard} from './ui';
import {Hub, Markets, PlayMoney, Portfolio, Premium, Terminal} from '../pages/pages';
import {Tape, up} from './shell';
import {AUTH} from '../lib/auth';
function Chip({tok}){const {go,openProfile}=useS();const u=UMAP[tok];const c=COMP[tok.toUpperCase()];
  if(c)return <button className="mchip" onClick={()=>go('terminal',{sym:c.sym})}><CoLogo c={c} cls="sm"/>{c.sym}</button>;
  if(u)return <button className="mchip" onClick={()=>openProfile(u.handle)}><Avatar u={u} s={16}/>{u.handle}</button>;
  if(FILES.includes(tok)||REPORTS.includes(tok))return <span className="mchip" style={{paddingLeft:6}}><Icon n="file" s={13}/>{tok}</span>;
  return <span>@{tok}</span>}
function Inline({text}){const parts=text.split(/(@[\w\-]+(?:\.[A-Za-z0-9]+)?)/g);return <>{parts.map((p,i)=>p[0]==='@'&&p.length>1?<Chip key={i} tok={p.slice(1)}/>:<React.Fragment key={i}>{p}</React.Fragment>)}</>}
function Cell({v}){const s=String(v);const cl=/^\+\d/.test(s)?'pos':/^[−-]\d/.test(s)?'neg':'';return <td className={'num '+cl} style={{textAlign:'right'}}><Inline text={s}/></td>}
function Progress({b}){const [p,setP]=useState(0);useEffect(()=>{const t=setInterval(()=>setP(x=>{if(x>=100){clearInterval(t);return 100}return x+10}),180);return()=>clearInterval(t)},[]);
  return <div className="card flat" style={{padding:16}}><div className="row" style={{marginBottom:10}}><b>{b.label}</b><span className="sp"/><span className="mono muted">{p}%</span></div><div className="bar"><i style={{width:p+'%'}}/></div>
    <div className="col" style={{gap:6,marginTop:12,fontSize:13}}>{b.steps.map((s,i)=>{const done=p>=(i+1)*(100/b.steps.length);return <div key={i} className="row" style={{color:done?'var(--fg)':'var(--fg3)'}}>{done?<Icon n="check" s={14}/>:<span className="dot off" style={{margin:'0 3px'}}/>}{s}</div>})}</div></div>}
// Reveals text word by word like a model streaming tokens. Only used for the newest reply; older messages render whole.
function Typed({text,on}){const words=useMemo(()=>text.split(/(\s+)/),[text]);const [n,setN]=useState(on?0:words.length);const ref=useRef(null);
  useEffect(()=>{if(!on||n>=words.length)return;const t=setTimeout(()=>{setN(x=>Math.min(words.length,x+2));ref.current&&ref.current.scrollIntoView({block:'nearest'})},22+Math.random()*30);return()=>clearTimeout(t)},[n,on,words.length]);
  return <span ref={ref}><Inline text={words.slice(0,n).join('')}/>{on&&n<words.length&&<span className="caret" aria-hidden="true"/>}</span>}
function Block({b,fresh}){const S=useS();
  if(b.t==='p')return <p style={{lineHeight:1.6}}><Typed text={b.x} on={!!fresh}/></p>;
  if(b.t==='list')return <ul style={{margin:0,paddingLeft:20,display:'flex',flexDirection:'column',gap:6}}>{b.items.map((x,i)=><li key={i}><Inline text={x}/></li>)}</ul>;
  if(b.t==='progress')return <Progress b={b}/>;
  if(b.t==='table')return <div><div className="scroll card" style={{padding:0}}><table className="tbl"><thead><tr>{b.cols.map((c,i)=><th key={i}>{c}</th>)}</tr></thead><tbody>{b.rows.map((r,i)=><tr key={i}>{r.map((v,j)=>j===0?<td key={j}><Inline text={String(v)}/></td>:<Cell key={j} v={v}/>)}</tr>)}</tbody></table></div>{b.cap&&<div className="muted" style={{fontSize:12,marginTop:6}}>{b.cap}</div>}</div>;
  if(b.t==='bars')return <div className="card flat col" style={{gap:10}}>{b.rows.map((r,i)=><div key={i} className="row"><span style={{width:90,fontWeight:600}}><Inline text={r.l}/></span><div className="bar sp"><i style={{width:r.w+'%'}}/></div><span className="mono" style={{width:70,textAlign:'right'}}>{r.v}</span></div>)}</div>;
  if(b.t==='chart')return <ChartCard syms={b.syms} compact/>;
  if(b.t==='sources')return <div className="row wrap" style={{gap:6}}>{b.items.map((s,i)=><span key={i} className="src"><b>{i+1}</b>{s}</span>)}</div>;
  if(b.t==='file')return <div className="filecard"><div className="fi"><Icon n="file"/></div><div className="sp"><b>{b.name}</b><div className="muted" style={{fontSize:12}}>{b.meta}</div></div><button className="btn sm out" onClick={()=>S.toast('Saved to Reports')}><Icon n="download" s={15}/>Save</button></div>;
  if(b.t==='actions')return <div className="row wrap">{b.items.map((a,i)=><button key={i} className={'btn sm '+(i===0?'pri':'out')} onClick={()=>S.act(a)}>{a.l}</button>)}</div>;
  return null}
function AiMsg({m,onFollow}){const [open,setOpen]=useState(true);const think=m.phase==='think';
  useEffect(()=>{if(m.phase==='write')setOpen(false)},[m.phase]);
  const done=m.shown>=m.blocks.length&&m.phase==='write';
  return <div className="msg"><div className="ai">
    <div className="aihd"><span className="logo sm"><Icon n="spark" s={12}/></span>Stockr Agent</div>
    <div className="think"><button onClick={()=>setOpen(!open)}>{think?<span className="orch"><Icon n={m.stepIdx>0?'orch':'spark'} s={15}/></span>:<Icon n="check" s={15}/>}{think?<span className="thk" role="status">{m.stepIdx>0?'Orchestrating agents':'Thinking'}<Dots/></span>:`Worked for ${m.secs}s · ${m.steps.length} step${m.steps.length===1?'':'s'}`}<span className="sp"/><Icon n="down" s={15}/></button>
      {open&&<div className="st">{m.steps.slice(0,m.stepIdx+1).map((s,i)=><div key={i}>{i<m.stepIdx||!think?<Icon n="check" s={14}/>:<span className="spin" style={{marginTop:2}}/>}<span><Inline text={s}/></span></div>)}</div>}</div>
    {m.blocks.slice(0,m.shown).map((b,i)=><div key={i} className="blk"><Block b={b} fresh={m.fresh}/></div>)}
    {done&&<div className="row blk" style={{gap:2,color:'var(--fg3)'}}><button className="ib sm" title="Copy"><Icon n="copy" s={15}/></button><button className="ib sm" title="Helpful"><Icon n="heart" s={15}/></button><button className="ib sm" title="Regenerate" onClick={()=>onFollow(m.prompt)}><Icon n="refresh" s={15}/></button></div>}
    {done&&m.follow&&<div className="follow blk">{m.follow.map((f,i)=><button key={i} onClick={()=>onFollow(f)}><Icon n="right" s={16}/><span><Inline text={f}/></span></button>)}</div>}
  </div></div>}
function Composer({onSend,ctxSym,placeholder='Ask SI to research, compare or trade…',autoFocus,live}){
  const [text,setText]=useState('');const [att,setAtt]=useState([]);const [menu,setMenu]=useState(false);const ref=useRef(null);
  const q=(text.match(/@([\w\-.]*)$/)||[])[1];
  const items=useMemo(()=>{if(q===undefined)return[];const l=q.toLowerCase();const o=[];
    SYMS.filter(s=>s.toLowerCase().startsWith(l)||COMP[s].name.toLowerCase().startsWith(l)).slice(0,4).forEach(s=>o.push({g:'Companies',tok:s,l:s,sub:COMP[s].name,c:COMP[s]}));
    USERS.filter(u=>u.handle.startsWith(l)).slice(0,2).forEach(u=>o.push({g:'Users',tok:u.handle,l:'@'+u.handle,sub:u.sid,u}));
    FILES.concat(REPORTS).filter(f=>f.toLowerCase().startsWith(l)).slice(0,2).forEach(f=>o.push({g:FILES.includes(f)?'Files':'Reports',tok:f,l:f,sub:'Attached source'}));
    return o},[q]);
  const pick=it=>{setText(text.replace(/@[\w\-.]*$/,'@'+it.tok+' '));ref.current&&ref.current.focus()};
  const submit=()=>{let t=text.trim();if(!t&&!att.length)return;if(ctxSym&&!/@/.test(t))t+=' @'+ctxSym;t=t+(att.length?' '+att.map(a=>'@'+a).join(' '):'');onSend(t);setText('');setAtt([])};
  useEffect(()=>{if(ref.current){ref.current.style.height='auto';ref.current.style.height=Math.min(ref.current.scrollHeight,160)+'px'}},[text]);
  useEffect(()=>{if(autoFocus&&ref.current)ref.current.focus()},[]);
  return <div className={'composer edge'+(live?' work':'')}>
    {(att.length>0||ctxSym)&&<div className="row wrap" style={{marginBottom:6}}>{ctxSym&&<span className="tag info" title="Page context">Context: {ctxSym}</span>}{att.map(a=><span key={a} className="chip" style={{height:28}}><Icon n="file" s={13}/>{a}<button onClick={()=>setAtt(att.filter(x=>x!==a))} aria-label="Remove"><Icon n="x" s={12}/></button></span>)}</div>}
    <textarea ref={ref} id="composer-input" rows={1} value={text} placeholder={placeholder} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if((e.key==='Enter'&&!e.shiftKey||e.key==='Tab')&&items.length){e.preventDefault();pick(items[0])}else if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submit()}}}/>
    <div className="row" style={{marginTop:6}}>
      <div style={{position:'relative'}}><button className="ib sm" onClick={()=>setMenu(!menu)} aria-label="Add" style={{background:'var(--bg3)'}}><Icon n="plus" s={16}/></button>
        {menu&&<div className="pop" style={{minWidth:230}}>
          <button onClick={()=>{setAtt([...att,'Upload-'+(att.length+1)+'.pdf']);setMenu(false)}}><Icon n="clip" s={16}/>Upload a file</button>
          <button onClick={()=>{setText(text+'@');setMenu(false);ref.current&&ref.current.focus()}}><Icon n="building" s={16}/>Mention a company</button>
          <button onClick={()=>{setAtt([...att,REPORTS[0]]);setMenu(false)}}><Icon n="file" s={16}/>Attach a report</button>
          <button onClick={()=>{setText(text+'@'+HANDLES[0]+' ');setMenu(false);ref.current&&ref.current.focus()}}><Icon n="users" s={16}/>Mention a trader</button></div>}</div>
      <span className="sp"/><span className="muted hide-sm" style={{fontSize:12}}>Type @ to mention companies, users, files</span>
      <button className="send" disabled={!text.trim()&&!att.length} onClick={submit} aria-label="Send"><Icon n="up" s={18} sw={2.2}/></button></div>
    {items.length>0&&<div className="pop" style={{left:12,bottom:'calc(100% + 6px)'}}>{items.map((it,i)=>{const prev=items[i-1];return <React.Fragment key={it.tok+i}>{(!prev||prev.g!==it.g)&&<div className="gh">{it.g}</div>}<button className={i===0?'hl':''} onClick={()=>pick(it)}>{it.c?<CoLogo c={it.c} cls="sm"/>:it.u?<Avatar u={it.u} s={22}/>:<Icon n="file" s={16}/>}<span><b>{it.l}</b> <span className="muted">{it.sub}</span></span></button></React.Fragment>})}</div>}
  </div>}
const WORKFLOWS=[
 {id:'research',l:'Research',i:'search',p:'Run a research brief on @NVDA'},
 {id:'dd',l:'Due diligence',i:'file',p:'Run due diligence on @ANT'},
 {id:'div',l:'Dividends',i:'gem',p:'Compare dividends for @KO @MCD @JPM'},
 {id:'bs',l:'Balance sheet',i:'building',p:'Show the balance sheet for @MSFT'},
 {id:'mcap',l:'Market cap',i:'pie',p:'Rank the largest companies by market cap'},
 {id:'earn',l:'Last earnings',i:'bolt',p:'Summarize last earnings for @MCD @NVDA'}];
const SUGG=['How is the market today?','Read the tape on @NVDA: levels, trend and risk to reward','Is @MU expensive against its sector?','Compare @NVDA and @AMD on one chart over the past year','What is moving Tokyo and Frankfurt while New York is closed?'];
/* Dashboard / Chat switch. Sits inside the Home content (both views) instead of the top bar.
   Internally "panel" = dashboard, "agent" = full-screen chat. */
function ViewSwitch(){const {mode,setMode,go}=useS();return <div className="seg" role="tablist" aria-label="Home view"><button role="tab" aria-selected={mode==='panel'} className={mode==='panel'?'on':''} onClick={()=>{go('home');setMode('panel')}}><Icon n="home" s={14}/>Dashboard</button><button role="tab" aria-selected={mode==='agent'} className={mode==='agent'?'on':''} onClick={()=>setMode('agent')}><Icon n="spark" s={14}/>Chat</button></div>}
function Chat({full,ctxSym}){const S=useS();const {msgs,send}=S;const end=useRef(null);
  useEffect(()=>{end.current&&end.current.scrollIntoView({block:'end'})},[msgs]);
  const empty=msgs.length===0;const live=msgs.some(m=>m.role!=='u'&&m.phase==='think');
  if(empty&&full)return <div className="chat full"><div className="viewbar"><ViewSwitch/></div><div className="hero">
    <div className="col" style={{alignItems:'center',gap:10}}><h1>{S.guest?'Welcome, guest':'Ready when you are'}</h1>{S.guest?<PlayMoney/>:!S.fills.length&&<PlayMoney/>}<p className="muted">Ask about any company on NASDAQ, NYSE, XETRA, TSE and more, any hour of the day.</p></div>
    <div style={{width:'100%',maxWidth:760}}><Composer onSend={send} autoFocus placeholder="Ask anything about the markets" live={live}/>
      <div className="row wrap" style={{marginTop:14,justifyContent:'center'}}>{WORKFLOWS.map(w=><button key={w.id} className="chip line" onClick={()=>send(w.p)}><Icon n={w.i} s={14}/>{w.l}</button>)}</div></div>
    <div className="sugg">{SUGG.map((s,i)=><button key={i} onClick={()=>send(s)}><span className="sp"><Inline text={s}/></span><Icon n="right" s={16}/></button>)}</div></div></div>;
  return <div className={'chat'+(full?' full':'')}>
    {full&&<div className="viewbar"><ViewSwitch/></div>}<div className="msgs">{empty&&<div className="col" style={{alignItems:'center',textAlign:'center',padding:'40px 8px',gap:12}}><span className="logo"><Icon n="spark" s={16}/></span><b>Ask about {ctxSym||'any company'}</b><p className="muted">Try a workflow or mention companies with @.</p>
      <div className="col" style={{width:'100%'}}>{(ctxSym?['Run due diligence on @'+ctxSym,'Summarize last earnings for @'+ctxSym,'Show dividends for @'+ctxSym]:SUGG).map((s,i)=><button key={i} className="btn out sm" style={{height:'auto',padding:'10px 14px',whiteSpace:'normal',textAlign:'left'}} onClick={()=>send(s)}>{s.replace(/@/g,'')}</button>)}</div></div>}
      {msgs.map(m=>m.role==='u'?<div key={m.id} className="msg u"><div className="bub"><Inline text={m.text}/></div></div>:<AiMsg key={m.id} m={m} onFollow={send}/>)}<div ref={end}/></div>
    <div className="cmp"><Composer onSend={send} ctxSym={ctxSym} live={live}/><div className="muted cmpnote" style={{fontSize:11,textAlign:'center',marginTop:8}}>Quotes as of 5 mins ago. Charts and financials are illustrative. Stockr Agent can make mistakes. Not investment advice.</div></div></div>}

/* ---- agent planning (scripted responses) ---- */
function plan(text){const t=text.toLowerCase();let syms=findSyms(text);const has=(...k)=>k.some(x=>t.includes(x));
  const cmp=has('compare',' vs ','versus','one chart')&&!has('dividend');
  if(cmp&&syms.length<2)syms=syms.concat(['NVDA','MCD','MSFT']).filter((s,i,a)=>a.indexOf(s)===i).slice(0,2);
  const global=has('moving','overnight','tokyo','frankfurt','nikkei','while new york');
  if(!syms.length&&!global&&!has('market cap','mcap','largest'))syms=['MCD'];
  const cs=syms.map(s=>COMP[s]);const tag=syms.map(s=>'@'+s).join(' ');
  const snap=c=>[c.ex,price(c),pct(c.chg),cap(c.mcap),c.pe?c.pe.toFixed(1)+'x':'n/a'];
  const act=(l,type,extra)=>Object.assign({l,type},extra||{});
  if(cmp&&syms.length>=2){const [a,b]=cs;const ra=ret1y(a),rb=ret1y(b);const win=ra>rb?a:b;
    return {steps:[`Resolve ${syms[0]} and ${syms[1]} to listings`,'Load 1Y adjusted closes in local currency','Rebase both series to 0% at the start date','Compute return, valuation and yield'],
      blocks:[{t:'p',x:`Over the past year @${win.sym} outperformed: ${a.name} returned ${pct(ra)} and ${b.name} returned ${pct(rb)}. Both series are rebased to 0% so the lines compare directly.`},{t:'chart',syms:[a.sym,b.sym]},
        {t:'table',cap:'Prices and market caps as of 5 mins ago. 1Y return is illustrative.',cols:['Company','Price','1Y return','Market cap','P/E','Yield'],rows:[a,b].map(c=>['@'+c.sym,price(c),pct(ret1y(c)),cap(c.mcap),pe1(c),dv(c)])},
        {t:'actions',items:[act('Open in Terminal','term',{sym:a.sym,cmp:b.sym}),act('Add both to watchlist','watch',{syms:[a.sym,b.sym]}),act('Export chart','toast',{m:'Chart exported to Reports'})]}],
      follow:[`Run due diligence on @${win.sym}`,`Show dividends for @${a.sym} @${b.sym}`,`Summarize last earnings for @${a.sym} @${b.sym}`]}}
  if(has('earning')){const l=cs.filter(c=>!c.ipo);return {steps:[`Find the latest report for ${tag}`,'Read press release and call transcript','Compare actual EPS and revenue with consensus'],
    blocks:[{t:'p',x:`Here is the most recent quarter for ${tag}. ${l.map(c=>`@${c.sym} ${c.earn.eps>=c.earn.est?'beat':'missed'} EPS by ${Math.abs((c.earn.eps/c.earn.est-1)*100).toFixed(1)}%`).join(' and ')}.`},
      {t:'table',cap:'Per share in local currency, revenue in $B',cols:['Company','Reported','EPS','Est.','Surprise','Revenue'],rows:l.map(c=>['@'+c.sym,c.earn.date,fmt(c.earn.eps),fmt(c.earn.est),pct((c.earn.eps/c.earn.est-1)*100),'$'+c.earn.rev.toFixed(1)+'B'])},
      {t:'sources',items:l.map(c=>c.sym+' Q results filing').concat(['Stockr consensus'])},{t:'actions',items:[act('Add to watchlist','watch',{syms:l.map(c=>c.sym)}),act('Open in Terminal','term',{sym:l[0].sym})]}],
    follow:[`Run due diligence on @${l[0].sym}`,`Show the balance sheet for @${l[0].sym}`]}}
  if(has('dividend')){const l=cs.filter(c=>!c.ipo);const top=[...l].sort((a,b)=>(b.div||0)-(a.div||0))[0];return {steps:[`Pull dividend history for ${tag}`,'Calculate payout ratio from trailing EPS','Check next ex-dividend dates'],
    blocks:[{t:'p',x:top.div?`${l.length>1?'Highest yield is':'Yield is'} @${top.sym} at ${top.div.toFixed(2)}%. Payout ratio is trailing dividends divided by earnings.`:`@${top.sym} does not pay a dividend.`},
      {t:'table',cap:'Yields real as of the quote date where sourced. Payout and ex-dates are illustrative.',cols:['Company','Yield','Annual / share','Payout','Next ex-date'],rows:l.map(c=>['@'+c.sym,dv(c),c.div?SYM[c.ccy]+fmt(c.price*c.div/100):'n/a',c.div&&c.pe?Math.min(99,c.div*c.pe).toFixed(0)+'%':'n/a',c.div?['Jan 9','Feb 12','Jan 23'][c.seed%3]+', 2027':'n/a'])},
      {t:'actions',items:[act('Add to watchlist','watch',{syms:l.map(c=>c.sym)}),act('Export table','toast',{m:'Table exported to Reports'})]}],follow:['Compare '+tag,`Run research on @${l[0].sym}`]}}
  if(has('balance','bal sheet')){const l=cs.filter(c=>!c.ipo);return {steps:[`Open latest balance sheet for ${tag}`,'Normalize to US$ billions','Compute leverage ratios'],
    blocks:[{t:'p',x:`Balance sheet snapshot for ${tag}. Net cash is cash minus total debt, so a negative value means net debt.`},
      {t:'table',cap:'US$ billions, illustrative',cols:['Company','Cash','Debt','Equity','Net cash','Debt / equity'],rows:l.map(c=>['@'+c.sym,c.bs.cash.toFixed(1),c.bs.debt.toFixed(1),c.bs.equity.toFixed(1),(c.bs.cash>=c.bs.debt?'+':'−')+Math.abs(c.bs.cash-c.bs.debt).toFixed(1),(c.bs.debt/c.bs.equity).toFixed(2)])},
      {t:'actions',items:[act('Open in Terminal','term',{sym:l[0].sym,tab:'Financials'}),act('Export','toast',{m:'Exported to Reports'})]}],follow:[`Run due diligence on @${l[0].sym}`]}}
  if(has('market cap','mcap','largest')){const l=[...SYMS].filter(s=>!COMP[s].ipo).sort((a,b)=>COMP[b].mcap-COMP[a].mcap).slice(0,6);const mx=COMP[l[0]].mcap;
    return {steps:['Collect market capitalization across 6 exchanges','Convert to US$ at spot','Rank'],blocks:[{t:'p',x:`@${l[0]} is the largest company in this universe at ${cap(COMP[l[0]].mcap)}, followed by @${l[1]} and @${l[2]}.`},{t:'bars',rows:l.map(s=>({l:'@'+s,w:COMP[s].mcap/mx*100,v:cap(COMP[s].mcap)}))},{t:'actions',items:[act('Open Markets','page',{page:'markets'}),act('Export','toast',{m:'Exported to Reports'})]}],follow:['Compare @NVDA and @MCD on one chart']}}
  if(global)return {steps:['Check which sessions are open right now','Pull index moves for Asia and Europe','Match with top company movers'],blocks:[{t:'p',x:'Tokyo and Frankfurt both closed higher on Friday, Dec 18, and Wall Street finished higher too. The Bank of Japan raised rates by 25 basis points. New York reopens in a few hours.'},
    {t:'table',cap:'Dec 18, 2026 closes. Nikkei and Hang Seng levels are approximate.',cols:['Index','Level','Change'],rows:INDICES.map(i=>[i.n,fmt(i.v),pct(i.c)])},{t:'p',x:'Latest movers: @NVDA '+pct(COMP.NVDA.chg)+', @PLTR '+pct(COMP.PLTR.chg)+', @MCD '+pct(COMP.MCD.chg)+'.'},{t:'actions',items:[act('Open Markets','page',{page:'markets'})]}],follow:['Compare @NVDA and @MCD on one chart']};
  if(has('diligence','research','brief')||true){const c=cs[0];const dd=has('diligence');
    const r=ret1y(c);return {steps:[`Resolve ${c.name} (${c.ex}:${c.sym})`,'Read latest annual report and earnings call','Pull consensus targets and peers','Draft the '+(dd?'due diligence':'research')+' brief'],
      blocks:[{t:'progress',label:(dd?'Due diligence':'Research')+' workflow',steps:['Company profile','Financial statements','Valuation and peers','Risks and catalysts']},
        {t:'p',x:`@${c.sym} (${c.name}) trades at ${price(c)} with a ${cap(c.mcap)} market cap and ${r>=0?'is up':'is down'} ${Math.abs(r).toFixed(1)}% over the past year. ${c.blurb}`},
        {t:'list',items:[`Strength: revenue grew about ${((c.rev[4]/c.rev[3]-1)*100).toFixed(0)}% last year with a ${(c.ni[4]/c.rev[4]*100).toFixed(0)}% net margin.`,(c.pe?`Valuation: ${c.pe.toFixed(1)}x earnings against a sector range of ${(c.pe*.7).toFixed(0)}x to ${(c.pe*1.3).toFixed(0)}x.`:'Valuation: not profitable on a trailing basis, so P/E is not meaningful.'),`Risk: ${c.sector==='Technology'?'customer concentration and export rules':c.sector==='Energy'?'commodity price swings':'margin pressure and demand cycles'}.`,`Street view: ${c.tg.rating} from ${c.tg.n} analysts, average target ${SYM[c.ccy]}${fmt(c.tg.avg,0)}.`]},
        {t:'table',cap:'Price, change, market cap and P/E real as of '+c.asof+'. Other figures illustrative.',cols:['Listing','Price','1D','Market cap','P/E'],rows:[['@'+c.sym].concat(snap(c).slice(1))]},
        {t:'file',name:`${c.sym}-${dd?'due-diligence':'research'}-Dec26.pdf`,meta:'12 pages · generated just now'},{t:'sources',items:[c.sym+' annual report','Earnings call transcript','Stockr consensus']},
        {t:'actions',items:[act('Open in Terminal','term',{sym:c.sym}),act('Add to watchlist','watch',{syms:[c.sym]}),act('Buy '+c.sym,'trade',{sym:c.sym,side:'buy'})]}],
      follow:[`Show dividends for @${c.sym}`,`Compare @${c.sym} and @${c.sym==='NVDA'?'MCD':'NVDA'} on one chart`,`Summarize last earnings for @${c.sym}`]}}}

/* ---- agent: smarter local engine ----------------------------------------------------------------------------
   planSmart(text, ctx) reads the question like a person would: it resolves company names and pronouns from the
   conversation ("what about its dividends?"), recognizes intent (quote, why did it move, should I buy, who runs it,
   my portfolio, top traders, order requests, small talk), answers from the data on screen, says plainly when it lacks
   something, and asks a clarifying question instead of guessing. Heavy reports (compare, earnings, dividends, balance
   sheet, due diligence) are delegated to plan(). In live mode the wording of the first paragraph comes from a real LLM
   (AUTH.agent); the tables and charts always come from here so numbers are grounded in Stockr's own data. */
const px$=(c,v)=>SYM[c.ccy]+fmt(v,v>=1000?0:2);
// Desk analytics from the price history we hold: 52-week range, moving averages, realized vol, 20-day levels, a rough spread and
// the sector-median P/E. Everything is derived from Stockr data; nothing here is a live feed.
const desk=c=>{const Y=c.Y||[c.price],n=Y.length,w=Y.slice(-Math.min(260,n)),hi=Math.max(...w),lo=Math.min(...w),px=Y[n-1];
  const ma=k=>{const q=Y.slice(-Math.min(k,n));return q.reduce((a,b)=>a+b,0)/q.length},m50=ma(50),m200=ma(200);
  const r=[];for(let i=Math.max(1,n-60);i<n;i++)r.push(Y[i]/Y[i-1]-1);const mu=r.reduce((a,b)=>a+b,0)/(r.length||1),vol=Math.sqrt(r.reduce((a,b)=>a+(b-mu)**2,0)/(r.length||1))*Math.sqrt(252)*100;
  const t=Y.slice(-20),sup=Math.min(...t),res=Math.max(...t),fromHi=(px/hi-1)*100,pos=(px-lo)/((hi-lo)||1)*100;
  const trend=px>m50&&m50>m200?'in an uptrend, above both the 50-day and 200-day with the 50 over the 200':px<m50&&m50<m200?'in a downtrend, below both averages with the 50 under the 200':px>m200?'above the 200-day but chopping around the 50-day':'below the 200-day, so the trend is damaged';
  const pe=SYMS.filter(q=>q!==c.sym&&COMP[q].sector===c.sector&&COMP[q].pe>0).map(q=>COMP[q].pe).sort((a,b)=>a-b),med=pe.length?pe[pe.length>>1]:null;
  return {hi,lo,px,m50,m200,vol,sup,res,fromHi,pos,trend,med,bps:Math.max(1,Math.round(2+80/Math.sqrt(Math.max(c.mcap||1,1))))}};
const rangeTxt=(c,d)=>d.pos>85?`pressing the top of its 52-week range (${px$(c,d.lo)} to ${px$(c,d.hi)})`:d.pos<15?`sitting near the bottom of its 52-week range (${px$(c,d.lo)} to ${px$(c,d.hi)})`:`mid-range on the year (${px$(c,d.lo)} to ${px$(c,d.hi)}), ${Math.abs(d.fromHi).toFixed(0)}% off the high`;
const GLOSS={'p/e':'P/E is price divided by trailing earnings per share: what you pay for a dollar of profit. Only compare it inside a sector, and be careful when earnings are cyclical or depressed.','peg':'PEG is P/E divided by expected earnings growth. Around 1 is read as fairly priced for the growth, well above 2 as paying up. It is only as good as the growth forecast behind it.','ev/ebitda':'EV/EBITDA is enterprise value (market cap plus net debt) over operating cash earnings. It strips out capital structure, so it travels better across companies than P/E.','beta':'Beta measures how much a stock moves per 1% move in the index. Above 1 amplifies the market, below 1 dampens it. It is backward looking.','bid':'The bid is the best price someone will pay right now, the ask the best price someone will sell at. The gap is the spread, a real cost on thin names. Use limit orders when it is wide.','limit order':'A limit order only fills at your price or better, so you control the entry and may not get filled. A market order fills now at whatever the ask is. On volatile or thin names a limit is usually the safer way in.','short squeeze':'A squeeze is shorts forced to buy back as price rises, which pushes it higher still. It tends to happen in heavily shorted, low-float names. It fades fast, and chasing one is a good way to get hurt.','stop':'A stop order turns into a market order once price trades through your level. It caps the loss you planned for, but in a gap it can fill well below the stop.','ytd':'YTD is the price change since the last close of the prior year. It is a momentum read, not a valuation read.','market cap':'Market cap is share price times shares outstanding: the equity value the market assigns the company. It says how big, not how cheap.'};
const dayTxt=c=>c.chg==null?'with no daily change on record':pct(c.chg)+' today';
function planSmart(text,ctx){
  const t=text.toLowerCase().replace(/[\u2019']/g,'').trim();const has=(...k)=>k.some(x=>t.includes(x));const rx=r=>r.test(t);
  let syms=findSyms(text);const carried=!syms.length&&ctx.last&&ctx.last.length&&(rx(/\b(it|its|that|this|them|those|these|both|same|again)\b/)||rx(/^(and|so|why|how about|what about|ok|then)\b/)||rx(/\b(levels?|support|resistance|technicals?|setup|size|sizing|risk.?reward|expensive|cheap|valuation|trend|stop)\b/));
  if(carried)syms=ctx.last.slice(0,2);
  // In the Terminal the open company is the default subject: "what about dividends?" means the one on screen.
  if(!syms.length&&ctx.focus&&rx(/\b(dividend|earnings|balance|ceo|cfo|price|valuation|risk|why|should|compare|diligence|research|employees|founded|buy|sell|worth|doing|outlook|bull|bear)\b/))syms=[ctx.focus];
  const A=(l,type,extra)=>Object.assign({l,type},extra||{});const tag=s=>s.map(x=>'@'+x).join(' ');
  const out=(steps,blocks,follow,s)=>({steps,blocks,follow:follow||[],syms:s||syms});
  const unknownNames=(text.match(/\b(tesla|netflix|oracle|nike|disney|boeing|visa|walmart|costco|berkshire|exxon|chevron|pfizer|uber|airbnb|coinbase|salesforce|adobe|intuit|qualcomm|cisco|ibm|arm|tsmc|asml|sap|shopify)\b/i)||[])[0];
  // --- small talk
  if(rx(/^(hi|hello|hey|yo|hiya|good (morning|afternoon|evening))\b/))return out(['Read your message'],[{t:'p',x:`Desk is open${ctx.name?', '+ctx.name.split(' ')[0]:''}. S&P is ${pct(INDICES[0].c)}. I can read the tape on a name, mark levels, size a trade, compare multiples against the sector, run diligence, or check your book and the leaderboard. What are you looking at?`}],['How is the market today?','Show me the levels on @NVDA','How is my portfolio doing?'],[]);
  if(rx(/^(thanks|thank you|thx|ty|cheers)\b/))return out(['Read your message'],[{t:'p',x:'You are welcome. Tell me if you want me to dig into anything else, or set up a watchlist from what we covered.'}],ctx.last&&ctx.last.length?[`Run due diligence on @${ctx.last[0]}`]:[],ctx.last||[]);
  if(has('what can you do','what do you do','help me','how do you work','who are you','what are you')||rx(/^help\b/))return out(['Read your message'],[{t:'p',x:'I am Stockr\u2019s agent. I answer from the market data in this app, and I show my work: the tables and charts come straight from it. I can:'},{t:'list',items:['Read the tape on a name: range, trend, levels, volatility, relative strength','Value a company against its sector, and size a trade to a stop','Compare two companies on one chart, or check dividends, earnings and balance sheets','Look at your simulated portfolio, league and rank','Show the leaderboard and each trader\u2019s best trades','Set up an order ticket for you. I never place orders myself.']},{t:'p',x:'I do not give personal investment advice, and my data is illustrative in this prototype.'}],['Run due diligence on @NVDA','Show the leaderboard','How is my portfolio doing?'],[]);
  // --- unknown listings (be honest instead of guessing)
  if(unknownNames&&!syms.length){const tp=TOP100.find(x=>x.name.toLowerCase().includes(unknownNames.toLowerCase()));return out(['Look for '+unknownNames+' in covered companies'],[{t:'p',x:`I do not have detailed data on ${unknownNames[0].toUpperCase()+unknownNames.slice(1)} in this prototype yet.${tp?` The Top 100 list shows ${tp.name} (${tp.sym}) around $${tp.price} on ${tp.ex}, but that is all I have.`:''} It is not one of the ${SYMS.length} companies I cover in depth. You can still find it in Markets, and I can run the same workflows on a covered company.`},{t:'actions',items:[A('Open Markets','page',{page:'markets'}),A('See top performers','page',{page:'markets'})]}],['Which of 2026\u2019s best performers should I look at?','Compare @NVDA and @AMD on one chart'],[]);}
  // --- portfolio
  if(rx(/\b(my (portfolio|positions|holdings|return|league|rank|account|cash|balance)|how am i doing|how (is|are) my)\b/)){
    const rows=Object.keys(ctx.holdings||{}).map(s=>{const c=COMP[s],h=ctx.holdings[s];const val=h.sh*c.price*c.fx,cost=h.sh*h.avg*c.fx;return {c,h,val,pl:val-cost,pp:(val/cost-1)*100}});
    const inv=rows.reduce((a,r)=>a+r.val,0),L=LEAGUES[leagueOf(ctx.simRet)],nx=LEAGUES[leagueOf(ctx.simRet)+1];
    const blocks=[{t:'p',x:rows.length?`Your simulated account is worth ${usd(inv+ctx.cash)}: ${usd(ctx.cash)} in cash and ${usd(inv)} across ${rows.length} position${rows.length>1?'s':''}. Realized return so far is ${rp(ctx.simRet)}, which puts you in ${L.n} league${nx?`, ${Math.max(0,nx.min-ctx.simRet).toFixed(1)}% short of ${nx.n}`:''}.`:`You have ${usd(ctx.cash)} of simulated cash and no open positions yet, so your return is ${rp(ctx.simRet)} and you are in ${L.n} league. Everyone starts there. Closing a trade at a profit is what moves you up.`}];
    if(rows.length)blocks.push({t:'table',cap:'Simulated account. Open P/L is marked to the latest quote and does not count toward your league until you sell.',cols:['Position','Shares','Value','Open P/L'],rows:rows.map(r=>['@'+r.c.sym,String(r.h.sh),usd(r.val),pct(r.pp)])});
    blocks.push({t:'actions',items:[A('Open Portfolio','page',{page:'portfolio'}),A('Browse top performers','page',{page:'markets'})]});
    return out(['Read your simulated account','Mark positions to the latest quotes','Check your league band'],blocks,['Which of 2026\u2019s best performers should I look at?','Show the leaderboard'],rows.map(r=>r.c.sym));}
  // --- leaderboard / copy
  if(has('leaderboard','top trader','best trader','who should i copy','who to copy','copy trade','power trader')){
    const top=USERS.slice(0,6);return out(['Rank public traders by simulated return','Find each trader\u2019s best closed trade'],[{t:'p',x:`The top of the leaderboard is led by @${top[0].handle} at ${rp(top[0].ret)}, then @${top[1].handle} and @${top[2].handle}. Returns come from a $1,000 simulated account, so they are comparable across traders. You can copy a whole portfolio or just one winning trade from a trader\u2019s profile. Copying needs Premium.`},
      {t:'table',cap:'Simulated returns. Past results do not predict future results.',cols:['Trader','League','Return','Best trade'],rows:top.map(u=>{const b=winningTrades(u)[0];return ['@'+u.handle,LEAGUES[leagueOf(u.ret)].n,rp(u.ret),b?rp(b.plPct)+' '+b.sym:'N/A']})},{t:'actions',items:[A('Open leaderboard','page',{page:'hub'}),A('See Premium','toast',{m:'Open Hub, Copy trades, to see Premium'})]}],['How is my portfolio doing?'],[]);}
  // --- best performers / ideas
  if(has('best perform','top perform','winners','biggest gain','hot stock','momentum','what should i look at','ideas','what to buy','good buys')||rx(/which of .*(best|top)/)){
    const l=SYMS.filter(s=>COMP[s].ytd!=null).sort((a,b)=>COMP[b].ytd-COMP[a].ytd).slice(0,6);return out(['Rank covered companies by 2026 price change','Check size and valuation of the leaders'],[{t:'p',x:`The strongest names in 2026 so far are @${l[0]} (${pct(COMP[l[0]].ytd)}), @${l[1]} (${pct(COMP[l[1]].ytd)}) and @${l[2]} (${pct(COMP[l[2]].ytd)}). Big moves cut both ways: fast gainers are often volatile and can already price in a lot. This is a ranking, not a recommendation.`},{t:'table',cap:'2026 year-to-date price change. Price only, dividends excluded.',cols:['Company','Price','2026 YTD','Market cap','P/E'],rows:l.map(s=>{const c=COMP[s];return ['@'+s,price(c),pct(c.ytd),cap(c.mcap),pe1(c)]})},{t:'actions',items:[A('Open top performers','page',{page:'markets'}),A('Add to watchlist','watch',{syms:l.slice(0,3)})]}],[`Run due diligence on @${l[0]}`,`Compare @${l[0]} and @${l[1]} on one chart`],l.slice(0,3));}
  // --- order request: propose, never execute
  if(rx(/\b(buy|sell|purchase|short)\b/)&&syms.length&&!rx(/\b(should i|worth|good time|is it)\b/)){
    const side=rx(/\b(sell|short)\b/)?'sell':'buy',c=COMP[syms[0]],q=(t.match(/\b(\d{1,5})\b/)||[])[1],held=(ctx.holdings[syms[0]]||{}).sh||0;
    const note=side==='sell'&&!held?` You do not hold any @${c.sym} right now, so there is nothing to sell.`:side==='buy'&&q&&q*c.price*c.fx>ctx.cash?` ${q} shares would cost about ${usd(q*c.price*c.fx)}, which is more than your ${usd(ctx.cash)} of buying power, so I would size it down.`:'';
    return out(['Resolve '+c.sym,'Check price and your buying power'],[{t:'p',x:`@${c.sym} last traded at ${price(c)} (${dayTxt(c)}). I do not place orders on my own. I can open the ticket${q?` with ${q} shares in mind`:''} and you review and confirm it.${note}`},{t:'actions',items:[A((side==='buy'?'Buy ':'Sell ')+c.sym,'trade',{sym:c.sym,side}),A('Open in Terminal','term',{sym:c.sym})]}],[`Run due diligence on @${c.sym}`],[c.sym]);}
  // --- glossary
  { const g=Object.keys(GLOSS).find(k=>rx(new RegExp('\\b(what is|whats|what does|explain|define|meaning of)\\b.*\\b'+k.replace('/','\\/')+'\\b'))||rx(new RegExp('^'+k.replace('/','\\/')+'\\??$')));
    if(g)return out(['Look up the term'],[{t:'p',x:GLOSS[g]}],syms.length?['Where does @'+syms[0]+' stand on that?']:['How is the market today?']);}
  // --- market wrap
  if(!syms.length&&rx(/\b(market wrap|how.?s the market|hows the market|markets? today|how are markets|what.?s moving|whats moving|the tape|indices|indexes|pre.?market|futures|risk.?on|risk.?off)\b/)){
    const up=SYMS.filter(q=>COMP[q].chg!=null),mv=up.sort((a,b)=>COMP[b].chg-COMP[a].chg),adv=up.filter(q=>COMP[q].chg>0).length,sp=INDICES[0];
    return out(['Pull index levels','Check breadth across covered names','Find the biggest movers'],[{t:'p',x:`Tape is ${sp.c>0.5?'firm':sp.c<-0.5?'heavy':'quiet'}: the S&P 500 is ${pct(sp.c)} at ${fmt(sp.v,0)}, the Dow ${pct(INDICES[1].c)}, the DAX ${pct(INDICES[2].c)} and the Nikkei ${pct(INDICES[3].c)}. Breadth across what I cover is ${adv} advancers to ${up.length-adv} decliners, so ${adv/up.length>.65?'this is a broad bid, not a few names carrying it':adv/up.length<.35?'selling is broad':'it is a stock-picker\u2019s tape'}. Leaders are @${mv[0]} (${pct(COMP[mv[0]].chg)}) and @${mv[1]} (${pct(COMP[mv[1]].chg)}); the laggard is @${mv[mv.length-1]} (${pct(COMP[mv[mv.length-1]].chg)}). Quotes are as of 5 minutes ago and I do not have rates, FX or futures in this feed.`},
      {t:'table',cap:'Index levels from Stockr\u2019s market data.',cols:['Index','Level','Change'],rows:INDICES.map(i=>[i.n,fmt(i.v,0),pct(i.c)])},{t:'actions',items:[A('Open Markets','page',{page:'markets'}),A('Run the global brief','toast',{m:'Ask: what is moving overnight in Tokyo and Frankfurt'})]}],['Which of 2026\u2019s best performers should I look at?','What is moving overnight in Tokyo and Frankfurt?'],[]);}
  // --- levels / technicals
  if(syms.length&&rx(/\b(levels?|support|resistance|technicals?|setup|trend|moving average|50.?day|200.?day|breakout|breakdown|entry|stop|rsi|volatil\w*|vol)\b/)&&!rx(/\b(dividend|earnings|balance)\b/)){
    const c=COMP[syms[0]],d=desk(c);
    return out(['Pull price history for '+c.sym,'Compute 50 and 200-day averages','Mark 20-day support and resistance','Measure realized volatility'],[{t:'p',x:`@${c.sym} is ${px$(c,d.px)}, ${rangeTxt(c,d)}, and ${d.trend}. Nearest support is the 20-day low at ${px$(c,d.sup)} and resistance is the 20-day high at ${px$(c,d.res)}. Realized vol is about ${d.vol.toFixed(0)}% annualized, which is ${d.vol>60?'wide: size down and expect gaps':d.vol>35?'normal for growth names':'calm for an equity'}. A close through ${px$(c,d.res)} on volume would be the breakout; a close under ${px$(c,d.sup)} breaks the recent range.`},
      {t:'table',cap:'Levels computed from the price history in Stockr. Not a live feed.',cols:['Level','Price','Vs last'],rows:[['52-week high',px$(c,d.hi),pct((d.hi/d.px-1)*100)],['20-day high',px$(c,d.res),pct((d.res/d.px-1)*100)],['50-day average',px$(c,d.m50),pct((d.m50/d.px-1)*100)],['200-day average',px$(c,d.m200),pct((d.m200/d.px-1)*100)],['20-day low',px$(c,d.sup),pct((d.sup/d.px-1)*100)],['52-week low',px$(c,d.lo),pct((d.lo/d.px-1)*100)]]},
      {t:'chart',syms:[c.sym]},{t:'actions',items:[A('Open in Terminal','term',{sym:c.sym}),A('Buy '+c.sym,'trade',{sym:c.sym,side:'buy'})]}],[`What is the risk/reward on @${c.sym}?`,`How should I size @${c.sym}?`],[c.sym]);}
  // --- position sizing / risk-reward
  if(syms.length&&rx(/\b(position siz\w*|size (it|my|a)|how (much|many shares)|risk.?reward|r\/r|risk per trade|how big)\b/)){
    const c=COMP[syms[0]],d=desk(c),stop=d.sup,risk=(d.px-stop)/d.px*100,rew=(d.res-d.px)/d.px*100,acct=Math.max(ctx.cash,0),maxLoss=acct*.01,sh=d.px>stop?Math.floor(maxLoss/((d.px-stop)*c.fx)):0;
    return out(['Set a stop at 20-day support','Measure distance to resistance','Size to a 1% account risk'],[{t:'p',x:`Standard desk math: decide where you are wrong first, then size to that. With a stop under the 20-day low at ${px$(c,stop)}, you risk ${risk.toFixed(1)}% to get to resistance at ${px$(c,d.res)}, a ${rew.toFixed(1)}% move, so the reward-to-risk is ${rew>0&&risk>0?(rew/risk).toFixed(1):'n/a'} to 1.${rew/risk<2?' That is thinner than the 2-to-1 most desks want before pressing.':''} Risking 1% of your ${usd(acct)} simulated cash is ${usd(maxLoss)}, ${sh<1?`and that is less than one share of @${c.sym} at this stop. The stop is too wide for the account, so either tighten it, accept risking more than 1%, or trade a smaller-priced name.`:`which works out to about ${sh} share${sh===1?'':'s'} of @${c.sym}.`} Gaps can blow through a stop, and I do not know your book, so treat this as a framework, not advice.`},{t:'actions',items:[A('Open ticket for '+c.sym,'trade',{sym:c.sym,side:'buy'}),A('See the levels','toast',{m:'Ask: levels on '+c.sym})]}],[`Show me the levels on @${c.sym}`,`Should I buy @${c.sym}?`],[c.sym]);}
  // --- valuation vs peers
  if(syms.length&&rx(/\b(valuation|valued|expensive|cheap|multiple|overvalued|undervalued|premium|discount)\b/)){
    const c=COMP[syms[0]],d=desk(c),g=c.rev&&c.rev[3]?(c.rev[4]/c.rev[3]-1)*100:null,nm=c.rev&&c.ni?c.ni[4]/c.rev[4]*100:null;
    const rel=c.pe&&d.med?(c.pe/d.med-1)*100:null,peg=c.pe&&g>0?c.pe/g:null;
    return out(['Pull multiples','Compare with sector median P/E','Cross-check growth and margin'],[{t:'p',x:c.pe?`@${c.sym} trades at ${c.pe.toFixed(1)}x trailing earnings${d.med?`, a ${Math.abs(rel).toFixed(0)}% ${rel>0?'premium':'discount'} to the ${c.sector} median of ${d.med.toFixed(1)}x`:''}.${g!=null?` Revenue grew ${g.toFixed(0)}% last year at a ${nm.toFixed(0)}% net margin${peg?`, which puts PEG near ${peg.toFixed(1)}`:''}.`:''} ${rel!=null&&rel>25&&(g==null||g<20)?'You are paying up without the growth to justify it, so the multiple needs a re-rating story or it is exposed on any miss.':rel!=null&&rel>25?'The premium is the market paying for growth, which is fine until growth decelerates.':rel!=null&&rel<-25?'The discount can be a value opportunity or a value trap; check what the market is worried about before calling it cheap.':'It is priced roughly in line with the group.'}`:`@${c.sym} has no trailing P/E because it is not profitable on that basis, so the debate is about revenue growth and the path to margins rather than earnings multiples.`},
      {t:'actions',items:[A('Run due diligence','toast',{m:'Ask: run due diligence on '+c.sym}),A('Compare with a peer','toast',{m:'Ask: compare '+c.sym+' and a peer'})]}],[`Show me the levels on @${c.sym}`,`Run due diligence on @${c.sym}`],[c.sym]);}
  // --- should I buy: a desk read of the setup, no directive
  if(syms.length&&rx(/\b(should i|worth (buying|it)|good (buy|time|investment|entry)|is it a good|safe to|what.?s the play|what do you think|thoughts on|bull case|bear case|outlook)\b/)){
    const c=COMP[syms[0]],d=desk(c),news=NEWS.filter(n=>n.c.includes(c.sym));const g=c.rev&&c.rev[3]?(c.rev[4]/c.rev[3]-1)*100:null,nm=c.rev&&c.ni?c.ni[4]/c.rev[4]*100:null;
    const risk=(d.px-d.sup)/d.px*100,rew=(d.res-d.px)/d.px*100;const bull=[],bear=[];
    if(d.px>d.m50&&d.m50>d.m200)bull.push('Trend is with you: above the 50-day and 200-day, with the 50 over the 200.');else if(d.px<d.m200)bear.push('Below the 200-day. Buying under it is catching a falling knife until it reclaims the level.');
    if(g!=null&&g>15)bull.push(`Revenue grew ${g.toFixed(0)}% last year at a ${nm.toFixed(0)}% net margin.`);else if(g!=null&&g<3)bear.push(`Growth is ${g.toFixed(0)}%, so there is little to offset a multiple squeeze.`);
    if(c.pe&&d.med&&c.pe<d.med*.8)bull.push(`${c.pe.toFixed(1)}x earnings is a discount to the ${d.med.toFixed(1)}x sector median.`);else if(c.pe&&d.med&&c.pe>d.med*1.3)bear.push(`${c.pe.toFixed(1)}x earnings is a premium to the ${d.med.toFixed(1)}x sector median, so a miss gets punished.`);else if(!c.pe)bear.push('No trailing earnings, so valuation rests on a growth story.');
    if(d.pos>90)bear.push('It is at the top of its 52-week range. Chasing extended names has a poor entry price even when the story is right.');else if(d.pos<20)bull.push('It is near the bottom of its 52-week range, so the downside to the lows is smaller, if the thesis is intact.');
    if(c.div>=2)bull.push(`${c.div.toFixed(2)}% yield pays you while you wait.`);if(d.vol>55)bear.push(`Realized vol is ${d.vol.toFixed(0)}%, so position size matters more than the call.`);
    if(!bull.length)bull.push('Nothing in the data stands out as a clear tailwind.');if(!bear.length)bear.push('No red flags in the data I hold, which is not the same as no risk.');
    return out(['Read the tape','Check valuation against the sector','Measure risk to reward','Scan headlines'],[{t:'p',x:`I will not tell you to pull the trigger: that depends on your book, your time frame and your risk. Here is how the setup reads. @${c.sym} is ${px$(c,d.px)}, ${rangeTxt(c,d)}, ${d.trend}. A stop under the 20-day low at ${px$(c,d.sup)} risks ${risk.toFixed(1)}% against ${rew.toFixed(1)}% to the 20-day high, about ${rew>0&&risk>0?(rew/risk).toFixed(1):'n/a'} to 1.`},{t:'p',x:'What the tape and numbers support'},{t:'list',items:bull},{t:'p',x:'What cuts against it'},{t:'list',items:bear},
      news.length?{t:'p',x:`Headline in the feed: ${news[0].h} (${news[0].s}, ${news[0].t} ago). I do not have an earnings calendar here, so check the print date before you size up.`}:{t:'p',x:'There are no headlines on it in the feed. I do not have an earnings calendar here, so check the print date before you size up.'},{t:'p',x:'Not investment advice. Data is illustrative.'},
      {t:'actions',items:[A('Open ticket for '+c.sym,'trade',{sym:c.sym,side:'buy'}),A('Open in Terminal','term',{sym:c.sym}),A('Add to watchlist','watch',{syms:[c.sym]})]}],[`How should I size @${c.sym}?`,`Show me the levels on @${c.sym}`,`Run due diligence on @${c.sym}`],[c.sym]);}
  // --- why did it move: relative strength and what is in the feed
  if(syms.length&&rx(/\b(why|whats driving|what is driving|what happened|whats going on|whats up with)\b/)&&rx(/\b(up|down|move|moving|drop|dropped|rally|rallied|jump|jumped|fall|fell|surge|slump|green|red|bid|offered)\b/)){
    const c=COMP[syms[0]],d=desk(c),news=NEWS.filter(n=>n.c.includes(c.sym)),peers=SYMS.filter(q=>q!==c.sym&&COMP[q].sector===c.sector&&COMP[q].chg!=null).slice(0,4),pm=peers.length?peers.reduce((a,q)=>a+COMP[q].chg,0)/peers.length:null,ix=INDICES[0].c,ex=c.chg==null?null:c.chg-ix;
    const read=c.chg==null?'There is no daily change on record, so I cannot read relative strength.':`The S&P is ${pct(ix)}, so ${Math.abs(c.chg)<Math.abs(ix)*1.2?'most of this is market beta':`it is ${ex>0?'outperforming':'underperforming'} the index by ${Math.abs(ex).toFixed(1)} points`}.${pm!=null?` ${c.sector} peers are ${pct(pm)}, so ${Math.abs(c.chg-pm)<1?'it is moving with the group':c.chg>pm?'there is a stock-specific bid on top of the sector':'there is stock-specific selling on top of the sector'}.`:''}`;
    return out(['Read '+c.sym+' price action','Compare with the S&P and sector peers','Check the news feed'],[{t:'p',x:`@${c.sym} is ${c.chg==null?'at '+price(c):pct(c.chg)+' at '+price(c)}${c.ytd!=null?` and ${pct(c.ytd)} for 2026`:''}. ${read} It is ${rangeTxt(c,d)}${d.pos>85&&c.chg>0?', so some of this is breakout momentum':''}. I only see end-of-day style data and Stockr\u2019s headlines, so I cannot see order flow, options positioning or what was said on a call.`},
      news.length?{t:'list',items:news.map(n=>`${n.h} (${n.s}, ${n.t} ago)`)}:{t:'p',x:'No headline in the feed explains it, so I would not invent a catalyst. If you see one, paste it and I will put it in context.'},{t:'actions',items:[A('Open in Terminal','term',{sym:c.sym}),A('Add to watchlist','watch',{syms:[c.sym]})]}],[`Show me the levels on @${c.sym}`,`Should I buy @${c.sym}?`,`Run due diligence on @${c.sym}`],[c.sym]);}
  // --- quick quote: tape read
  if(syms.length&&rx(/\b(price|quote|trading at|how is|hows|how are|doing|worth|cost|today|last)\b/)&&!rx(/\b(compare|earnings|dividend|balance|diligence|research)\b/)){
    const l=syms.map(s=>COMP[s]).filter(c=>!c.ipo);if(l.length){const one=l.length===1,d0=desk(l[0]);
      return out(['Fetch latest quotes for '+tag(syms),'Read the 52-week range and trend'],[{t:'p',x:one?`@${l[0].sym} ${price(l[0])}, ${dayTxt(l[0])}${l[0].ytd!=null?` and ${pct(l[0].ytd)} on the year`:''}. It is ${rangeTxt(l[0],d0)}, ${d0.trend}. Indicative spread is about ${d0.bps} bps with ${d0.vol.toFixed(0)}% realized vol.${l[0].pe&&d0.med?` ${l[0].pe.toFixed(1)}x earnings against a ${d0.med.toFixed(1)}x ${l[0].sector} median.`:''} Quotes are as of 5 minutes ago.`:l.map(c=>`@${c.sym} ${price(c)}, ${dayTxt(c)}${c.ytd!=null?` and ${pct(c.ytd)} YTD`:''}, ${desk(c).pos>85?'near 52-week highs':desk(c).pos<15?'near 52-week lows':'mid-range'}.`).join(' ')+' Quotes are as of 5 minutes ago.'},{t:'chart',syms:l.slice(0,2).map(c=>c.sym)},{t:'actions',items:[A('Open in Terminal','term',{sym:l[0].sym}),A('Buy '+l[0].sym,'trade',{sym:l[0].sym,side:'buy'})]}],one?[`Show me the levels on @${l[0].sym}`,`Should I buy @${l[0].sym}?`,`Why is it ${(l[0].chg||0)>=0?'up':'down'}?`]:[`Compare @${l[0].sym} and @${l[1].sym} on one chart`],l.map(c=>c.sym));}}
  // --- leadership and company facts
  if(syms.length&&rx(/\b(ceo|cfo|who runs|who leads|leadership|management|founded|founder|headquarter|based|employees|how many people|website)\b/)){
    const c=COMP[syms[0]],f=FACTS[c.sym]||[];const na='N/A';
    return out(['Look up leadership','Look up company facts'],[{t:'p',x:`@${c.sym} (${c.name}) is led by ${c.ceo||na} as CEO${c.cfo?` and ${c.cfo} as CFO`:''}. It was founded in ${f[1]||na}, is based in ${f[2]||na}${f[3]?` and has roughly ${f[3].toLocaleString()} employees`:''}. Website: ${f[0]?f[0].replace('https://',''):na}.`},{t:'actions',items:[A('Open in Terminal','term',{sym:c.sym,tab:'Leadership'})]}],[`Run due diligence on @${c.sym}`],[c.sym]);}
  // --- heavy workflows handled by plan()
  const heavy=rx(/\b(compare|versus|vs|earnings|dividend|balance|market cap|mcap|largest|diligence|research|brief|moving|overnight|tokyo|frankfurt|nikkei)\b/);
  if(heavy||syms.length){const p=plan(syms.length&&!/@/.test(text)?text+' '+tag(syms):text);return {...p,syms:syms.length?syms:findSyms(p.blocks.map(b=>b.x||'').join(' '))};}
  // --- nothing matched: ask, do not default to a random company
  return out(['Read your message'],[{t:'p',x:'I am not sure which company or question you mean. Name a company or ticker (for example @NVDA or Apple) and what you want to know, like valuation, dividends, earnings, or how it compares with another. I can also look at your portfolio or the leaderboard.'}],['Which of 2026\u2019s best performers should I look at?','How is my portfolio doing?','Show the leaderboard'],[]);
}
export {AiMsg, Block, Cell, Chat, Chip, Composer, GLOSS, Inline, Progress, SUGG, Typed, ViewSwitch, WORKFLOWS, dayTxt, desk, plan, planSmart, px$, rangeTxt};
