import React,{useState,useEffect,useRef,useMemo} from 'react';
import {AVC, UMAP, USERS, gauss, mulberry} from '../data/data';
import {LEAGUES, copyText, rp, winningTrades} from '../lib/helpers';
import {Icon} from './icons';
import {SITE, useS} from '../lib/context';
import {AI_AGENTS, CHALLENGE, challengeBoard, challengeWeek} from './challengecore';
import {LG_SHIELD, leagueFor, streakFor} from './league';
import {AUTH} from '../lib/auth';
// Draws clean, watermarked trade cards, profile cards and head-to-head charts on a canvas, then exports them as PNG. No libraries.
const SC_THEMES={dark:{bg:'#000',fg:'#fff',fg2:'#a3a3a3',line:'#262626',panel:'#111111',up:'#53AD68',dn:'#E95C41',wm:'rgba(255,255,255,.035)',grid:'rgba(255,255,255,.04)',glow:'rgba(83,173,104,.07)',tile:'#0d0d0d'},light:{bg:'#fff',fg:'#000',fg2:'#5f5f5f',line:'#E5E5E5',panel:'#F7F7F7',up:'#2E7D44',dn:'#B93A22',wm:'rgba(0,0,0,.04)',grid:'rgba(0,0,0,.04)',glow:'rgba(83,173,104,.05)',tile:'#F7F7F7'}};
const SC_SIZES={wide:{w:1200,h:630,n:'Wide 1200×630'},square:{w:1080,h:1080,n:'Square 1080×1080'}};
const SC_BENCH={name:'S&P 500',ret:12.4};
function cardSeries(seed,final,n){const r=mulberry(seed),w=[0];for(let i=1;i<=n;i++)w.push(w[i-1]+gauss(r));const e=w[n];return w.map((v,i)=>final*i/n+(v-e*i/n)*(Math.abs(final)*.18+1.2))}
function scFont(px,wt){return (wt||500)+' '+px+'px "DM Sans",system-ui,-apple-system,Segoe UI,sans-serif'}
function scRound(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function scText(c,t,x,y,font,col,al){c.font=font;c.fillStyle=col;c.textAlign=al||'left';c.textBaseline='alphabetic';c.fillText(t,x,y)}
function scFit(c,t,max,px,wt){let p=px;c.font=scFont(p,wt);while(c.measureText(t).width>max&&p>12){p-=2;c.font=scFont(p,wt)}return p}
function scLine(c,pts,x,y,w,h,mn,mx,col,lw){c.strokeStyle=col;c.lineWidth=lw;c.lineJoin='round';c.lineCap='round';c.beginPath();pts.forEach((v,i)=>{const px=x+w*i/(pts.length-1),py=y+h*(1-(v-mn)/((mx-mn)||1));i?c.lineTo(px,py):c.moveTo(px,py)});c.stroke()}
function scAvatar(c,u,x,y,s,T){c.fillStyle=AVC[(u.hue||0)%AVC.length];c.beginPath();c.arc(x+s/2,y+s/2,s/2,0,7);c.fill();const ini=(u.name||u.handle||'S').split(/\s+/).map(p=>p[0]).slice(0,2).join('').toUpperCase();scText(c,ini,x+s/2,y+s/2+s*.18,scFont(s*.4,600),'#fff','center')}
function scBadge(c,col,x,y,s){c.save();c.translate(x,y);c.scale(s/24,s/24);const p=new Path2D(LG_SHIELD);c.fillStyle=col;c.fill(p);c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.4;c.beginPath();c.moveTo(8.5,12);c.lineTo(12,15);c.lineTo(15.5,12);c.stroke();c.restore()}
// Footer with the Stocker wordmark and link.
function scWatermark(c,W,H,T,handle,pad){
  const fy=H-pad-6;
  scText(c,'Stocker',pad,fy+4,scFont(44,300),T.fg);scText(c,SITE.domain+(handle?'/u/'+handle:''),W-pad,fy+2,scFont(22,600),T.fg,'right')}
function scHeader(c,W,T,pad,label,u){scAvatar(c,u,pad,pad,64,T);scText(c,'@'+u.handle,pad+82,pad+28,scFont(28,700),T.fg);scText(c,u.name||'',pad+82,pad+56,scFont(18,400),T.fg2);
  c.font=scFont(16,600);const tw=c.measureText(label).width+28;scRound(c,W-pad-tw,pad+10,tw,40,20);c.fillStyle=T.tile;c.fill();c.strokeStyle=T.line;c.lineWidth=2;c.stroke();scText(c,label,W-pad-tw/2,pad+36,scFont(16,600),T.fg,'center')}
// Stat as a rounded tile, like the cards in the app. x is the tile's left edge, y the value's baseline, w the tile width.
function scStat(c,x,y,label,val,T,col,w){w=w||200;scRound(c,x,y-54,w,104,16);c.fillStyle=T.tile;c.fill();c.strokeStyle=T.line;c.lineWidth=2;c.stroke();scText(c,val,x+22,y,scFont(36,700),col||T.fg);scText(c,label,x+22,y+30,scFont(16,500),T.fg2)}
// Background: pure black or white with a very soft green glow in one corner.
function scBackdrop(c,W,H,T){c.fillStyle=T.bg;c.fillRect(0,0,W,H);const g=c.createRadialGradient(0,H,0,0,H,Math.max(W,H)*.75);g.addColorStop(0,T.glow);g.addColorStop(1,'rgba(83,173,104,0)');c.fillStyle=g;c.fillRect(0,0,W,H)}
// card data: {kind,u,opp,trade,theme,size}
function drawCard(cv,o){const T=SC_THEMES[o.theme]||SC_THEMES.dark,Z=SC_SIZES[o.size]||SC_SIZES.wide,W=Z.w,H=Z.h,k=2;cv.width=W*k;cv.height=H*k;const c=cv.getContext('2d');c.setTransform(k,0,0,k,0,0);const pad=Math.round(W*.05);
  scBackdrop(c,W,H,T);const u=o.u,sq=o.size==='square';const top=pad+96,bot=H-pad-70;const cw=W-pad*2;const upc=v=>v>=0?T.up:T.dn;
  if(o.kind==='profile'){scHeader(c,W,T,pad,'Trader card',u);const L=LEAGUES[o.li];scBadge(c,L.col,W-pad-40,top+4,40);scText(c,L.n+' league',W-pad-50,top+34,scFont(20,600),T.fg,'right');
    scText(c,'Play-money return',pad,top+66,scFont(20,400),T.fg2);const rr=rp(u.ret);const fs=sq?200:150;scText(c,rr,pad-6,top+66+fs*.85,scFont(fs,700),upc(u.ret));
    const sy=sq?top+66+fs+96:top+66+fs*.85+92;const st=[['Streak',(o.st.n||0)+' days'],['Win rate',u.win!=null?Math.round(u.win)+'%':'n/a'],['Rank',u.rank?'#'+u.rank:'n/a'],['Followers',u.fol!=null?String(u.fol):'n/a']];
    const gap=cw/4;st.forEach((s,i)=>scStat(c,pad+gap*i,sy,s[0],s[1],T,null,gap-14));
    if(sq){const ch=bot-sy-120;if(ch>120){const s=cardSeries(parseInt(u.sid,10)||7,u.ret,40);const a=Math.min(...s,0),b=Math.max(...s,0);scLine(c,s,pad,sy+90,cw,ch,a,b,upc(u.ret),5)}}}
  else if(o.kind==='trade'){const t=o.trade;scHeader(c,W,T,pad,'Trade card',u);
    scText(c,(t.side==='buy'?'Bought':'Sold')+' '+t.sym,pad,top+50,scFont(34,600),T.fg2);const rr=rp(t.plPct);const fs=sq?220:170;scText(c,rr,pad-6,top+50+fs*.85,scFont(fs,700),upc(t.plPct));
    const sy=top+50+fs*.85+92;const st=[['Entry','$'+t.entry.toFixed(2)],['Exit','$'+t.px.toFixed(2)],['Shares',String(t.qty)],['Profit',(t.pl>=0?'+$':'−$')+Math.abs(Math.round(t.pl)).toLocaleString()]];const gap=cw/4;st.forEach((s,i)=>scStat(c,pad+gap*i,sy,s[0],s[1],T,i===3?upc(t.pl):null,gap-14));
    if(sq){const ch=bot-sy-110;if(ch>120){const s=cardSeries((t.qty||3)*17+t.sym.length,t.plPct,36);scLine(c,s,pad,sy+90,cw,ch,Math.min(...s),Math.max(...s),upc(t.plPct),5)}}}
  else if(o.kind==='challenge'){scHeader(c,W,T,pad,'Paper Trading Challenge No. '+CHALLENGE.no,u);scText(c,'Week '+o.week+' · $5,000 AI vs Human',pad,top+40,scFont(26,500),T.fg2);const fs=sq?200:130;scText(c,rp(o.ret),pad-6,top+40+fs*.85+20,scFont(fs,700),upc(o.ret));
    const sy=top+40+fs*.85+(sq?116:100);[['Rank','#'+o.rank+' of '+o.of],['Best human',rp(o.h)],['Best AI',rp(o.a)]].forEach((s,i)=>scStat(c,pad+cw/3*i,sy,s[0],s[1],T,null,cw/3-14));
    scText(c,o.beat?'Beat the best AI agent this week':'Chasing the AI agents',pad,sy+(sq?124:90),scFont(24,600),o.beat?T.up:T.fg2)}
  else{ // head to head
    const O=o.opp;scHeader(c,W,T,pad,'Head to head',u);const A=u.ret,B=O.ret;const chH=sq?bot-top-250:bot-top-160;const sA=cardSeries(parseInt(u.sid,10)||3,A,40),sB=cardSeries(O.seed||11,B,40);const mn=Math.min(...sA,...sB,0),mx=Math.max(...sA,...sB,0);
    const cx=pad,cy=top+(sq?224:132),chw=cw;
    // zero line and chart
    c.strokeStyle=T.line;c.lineWidth=1.5;c.setLineDash([6,6]);const zy=cy+(chH-4)*(1-(0-mn)/((mx-mn)||1));c.beginPath();c.moveTo(cx,zy);c.lineTo(cx+chw,zy);c.stroke();c.setLineDash([]);
    scLine(c,sB,cx,cy,chw,chH-4,mn,mx,'#8a6cf0',5);scLine(c,sA,cx,cy,chw,chH-4,mn,mx,T.fg,5);
    const lead=A>=B;scText(c,'@'+u.handle,pad,top+30,scFont(18,500),T.fg2);scText(c,rp(A),pad,top+(sq?116:104),scFont(sq?72:64,700),upc(A));
    c.textAlign='right';scText(c,O.name,W-pad,top+34,scFont(18,500),T.fg2,'right');scText(c,rp(B),W-pad,top+(sq?116:104),scFont(sq?72:64,700),'#8a6cf0','right');
    if(sq)scText(c,lead?'@'+u.handle+' leads by '+(A-B).toFixed(1)+' pts':O.name+' leads by '+(B-A).toFixed(1)+' pts',pad,cy+chH+40,scFont(26,600),T.fg)}
  scWatermark(c,W,H,T,u.handle,pad)}
function ShareCardModal({init,close}){const S=useS();const me=S.me;const [kind,setKind]=useState(init.kind||'profile');const [theme,setTheme]=useState('dark');const [size,setSize]=useState('wide');const cvRef=useRef(null);const [ready,setReady]=useState(false);const [oppId,setOppId]=useState('');const [tIdx,setTIdx]=useState(0);
  const self=!init.handle||init.handle===me.handle;const base=self?me:UMAP[init.handle]||me;
  const u=useMemo(()=>self?{...me,ret:S.simRet,win:me.win!=null?me.win:null,rank:me.rank,fol:me.fol}:{...base},[self,me,S.simRet,init.handle]);
  const li=leagueFor(base,self,S.simRet),st=streakFor(base,self);
  const opps=useMemo(()=>[...USERS.filter(x=>x.handle!==u.handle).slice(0,8).map(x=>({id:'u'+x.handle,name:'@'+x.handle,ret:x.ret,seed:x.rank*5+1})),...AI_AGENTS.slice(0,5).map(a=>({id:'a'+a.id,name:a.name,ret:a.all,seed:a.seed})),{id:'bench',name:SC_BENCH.name,ret:SC_BENCH.ret,seed:99}],[u.handle]);
  useEffect(()=>{if(!oppId){const pre=init.opp&&opps.find(o=>o.id==='u'+init.opp);setOppId(pre?pre.id:'bench')}},[opps]);
  const opp=opps.find(o=>o.id===oppId)||opps[0];
  const trades=useMemo(()=>{const real=(S.fills||[]).filter(f=>f.side==='sell'&&f.pl>0).map(f=>({...f,plPct:f.plPct||0,entry:f.px/(1+(f.plPct||0)/100)}));if(real.length||AUTH.live)return real;return winningTrades({rank:92,ret:S.simRet,handle:u.handle,sid:u.sid||'000042',win:62}).map(e=>({...e,sym:e.sym,side:'sell',qty:e.qty||5,pl:e.pl!=null?e.pl:(e.px-e.entry)*(e.qty||5)}))},[S.fills]);
  const trade=trades[tIdx]||trades[0];
  const ch=useMemo(()=>{const wk=challengeWeek(),B=challengeBoard(S,true,Date.now());return {week:B.wn,ret:B.you?B.you.ret:0,rank:B.you?B.you.rank:B.rows.length,of:B.rows.length,h:B.H[0].ret,a:B.A[0].ret,beat:B.you?B.you.ret>B.A[0].ret:false}},[]);
  const o=useMemo(()=>({kind,theme,size,u,li,st,opp,trade,...ch}),[kind,theme,size,u,li,opp,trade]);
  useEffect(()=>{let dead=false;const go=()=>{if(dead||!cvRef.current)return;if(kind==='trade'&&!trade)return;try{drawCard(cvRef.current,o);setReady(true)}catch(e){console.error(e)}};go();if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load('700 40px "DM Sans"'),document.fonts.load('300 40px "DM Sans"')]).then(go).catch(()=>{});return()=>{dead=true}},[o]);
  const fname='stocker-'+kind+'-'+(u.handle||'card')+'.png';
  const blob=()=>new Promise(r=>cvRef.current.toBlob(r,'image/png'));
  const dl=async()=>{const b=await blob();const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=fname;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);S.toast('Card saved as '+fname)};
  const link=location.origin+'/u/'+(u.handle||'');
  const caption=kind==='h2h'?`${rp(u.ret)} vs ${opp.name} ${rp(opp.ret)} on Stocker, play money. ${link}`:kind==='trade'&&trade?`${trade.side==='sell'?'Sold':'Bought'} ${trade.sym} ${rp(trade.plPct)} on Stocker, play money. ${link}`:kind==='challenge'?`Week ${ch.week} of Paper Trading Challenge No. ${CHALLENGE.no}: ${rp(ch.ret)}, rank #${ch.rank}. Beat the AI at ${SITE.domain}/challenge`:`${rp(u.ret)} play-money return on Stocker. ${link}`;
  const cp=async()=>{try{const b=await blob();await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);S.toast('Image copied')}catch(e){S.toast('Copy isn\u2019t available here. Use Download')}};
  const sh=async()=>{try{const b=await blob();const f=new File([b],fname,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],text:caption});else if(navigator.share)await navigator.share({text:caption,url:link});else{S.toast(await copyText(caption)?'Caption copied':'Could not copy the caption')}}catch(e){}};
  const cc=async()=>{S.toast(await copyText(caption)?'Caption copied':'Could not copy. Select the caption and copy it yourself')};
  const kinds=[['profile','Profile'],['trade','Best trade'],['h2h','Head to head'],['challenge','Challenge']];
  const Seg=({v,set,items,label})=><div className="seg" role="tablist" aria-label={label}>{items.map(([k,t])=><button key={k} role="tab" aria-selected={v===k} className={v===k?'on':''} onClick={()=>set(k)}>{t}</button>)}</div>;
  return <div className="col" style={{gap:16}}><div className="row" style={{gap:12}}><h2 style={{margin:0,fontSize:22}}>Share my card</h2><span className="sp"/><button className="btn sm out" onClick={close}>Close</button></div>
    <div className="row wrap" style={{gap:10}}><Seg v={kind} set={setKind} items={kinds} label="Card type"/><Seg v={theme} set={setTheme} items={[['dark','Dark'],['light','Light']]} label="Theme"/><Seg v={size} set={setSize} items={[['wide','Wide'],['square','Square']]} label="Size"/></div>
    {kind==='h2h'&&<label className="col" style={{gap:4,fontSize:13}}>Compare with<select className="inp" value={oppId} onChange={e=>setOppId(e.target.value)}>{opps.map(x=><option key={x.id} value={x.id}>{x.name} ({rp(x.ret)})</option>)}</select></label>}
    {kind==='trade'&&(trades.length?<label className="col" style={{gap:4,fontSize:13}}>Trade<select className="inp" value={tIdx} onChange={e=>setTIdx(+e.target.value)}>{trades.slice(0,10).map((t,i)=><option key={i} value={i}>{t.sym} {rp(t.plPct)}</option>)}</select></label>:<p className="muted">No winning trades yet. Close a trade in profit and it shows up here.</p>)}
    <div style={{background:'var(--bg2)',borderRadius:8,padding:12,display:'flex',justifyContent:'center'}}><canvas ref={cvRef} role="img" aria-label={'Preview of your '+kind+' card'} style={{width:'100%',maxWidth:size==='square'?420:760,height:'auto',borderRadius:6,boxShadow:'0 0 0 1px var(--line)'}}/></div>
    <div className="row wrap" style={{gap:8}}><button className="btn pri" onClick={dl} disabled={!ready||(kind==='trade'&&!trade)}><Icon n="download" s={16}/>Download PNG</button><button className="btn out" onClick={cp} disabled={!ready}>Copy image</button><button className="btn out" onClick={sh} disabled={!ready}><Icon n="share" s={16}/>Share</button><button className="btn out" onClick={cc}>Copy caption</button></div>
    <p className="muted" style={{fontSize:12,margin:0}}>Cards carry the Stocker name and your profile link. Results use play money.</p></div>}
export {SC_BENCH, SC_SIZES, SC_THEMES, ShareCardModal, cardSeries, drawCard, scAvatar, scBackdrop, scBadge, scFit, scFont, scHeader, scLine, scRound, scStat, scText, scWatermark};
