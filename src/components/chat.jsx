import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {COMP, FILES, HANDLES, INDICES, REPORTS, SYM, SYMS, UMAP, USERS} from '../data/data';
import {cap, dv, findSyms, fmt, pct, pe1, price, ret1y} from '../lib/helpers';
import {Avatar, CoLogo, Dots, Icon, P} from './icons';
import {useS} from '../lib/context';
import {ChartCard} from './ui';
import {Markets, Terminal} from '../pages/pages';
import {up} from './shell';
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
function Block({b}){const S=useS();
  if(b.t==='p')return <p style={{lineHeight:1.6}}><Inline text={b.x}/></p>;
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
    <div className="think"><button onClick={()=>setOpen(!open)}>{think?<span className="orch"><Icon n={m.stepIdx>0?'orch':'spark'} s={15}/></span>:<Icon n="check" s={15}/>}{think?<span className="thk" role="status">{m.stepIdx>0?'Orchestrating agents':'Thinking'}<Dots/></span>:`Worked for ${m.secs}s · ${m.steps.length} steps`}<span className="sp"/><Icon n="down" s={15}/></button>
      {open&&<div className="st">{m.steps.slice(0,m.stepIdx+1).map((s,i)=><div key={i}>{i<m.stepIdx||!think?<Icon n="check" s={14}/>:<span className="spin" style={{marginTop:2}}/>}<span><Inline text={s}/></span></div>)}</div>}</div>
    {m.blocks.slice(0,m.shown).map((b,i)=><div key={i} className="blk"><Block b={b}/></div>)}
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
const SUGG=['Compare @NVDA and @MCD on one chart over the past year','Summarize the last earnings for @MCD and flag surprises','What is moving Tokyo and Frankfurt while New York is closed?'];
/* Dashboard / Chat switch. Sits inside the Home content (both views) instead of the top bar.
   Internally "panel" = dashboard, "agent" = full-screen chat. */
function ViewSwitch(){const {mode,setMode,go}=useS();return <div className="seg" role="tablist" aria-label="Home view"><button role="tab" aria-selected={mode==='panel'} className={mode==='panel'?'on':''} onClick={()=>{go('home');setMode('panel')}}><Icon n="home" s={14}/>Dashboard</button><button role="tab" aria-selected={mode==='agent'} className={mode==='agent'?'on':''} onClick={()=>setMode('agent')}><Icon n="spark" s={14}/>Chat</button></div>}
function Chat({full,ctxSym}){const S=useS();const {msgs,send}=S;const end=useRef(null);
  useEffect(()=>{end.current&&end.current.scrollIntoView({block:'end'})},[msgs]);
  const empty=msgs.length===0;const live=msgs.some(m=>m.role!=='u'&&m.phase==='think');
  if(empty&&full)return <div className="chat full"><div className="viewbar"><ViewSwitch/></div><div className="hero">
    <div className="col" style={{alignItems:'center',gap:10}}><h1>Ready when you are</h1><p className="muted">Ask about any company on NASDAQ, NYSE, XETRA, TSE and more, any hour of the day.</p></div>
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
export {AiMsg, Block, Cell, Chat, Chip, Composer, Inline, Progress, SUGG, ViewSwitch, WORKFLOWS, plan};
