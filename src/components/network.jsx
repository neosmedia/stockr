import React,{useState,useEffect,useRef,useMemo} from 'react';
import {COMP, HANDLES, UMAP, USERS} from '../data/data';
import {LEAGUES, copyText, dir, rp, usd} from '../lib/helpers';
import {Avatar, CoLogo, Icon} from './icons';
import {SITE, useS} from '../lib/context';
import {Inline} from './chat';
import {Empty, Hint, RedDot} from './ui';
import {LeagueBadge, leagueFor} from './league';
import {AUTH} from '../lib/auth';
// Networking layer. Borrowed on purpose:
//  Polymarket and Kalshi: a "call" is a small prediction with crowd odds, a clear resolve time and a public track record.
//  Reddit: Hot, New and Top sorting, threaded replies, a league badge next to the name like a flair.
//  LinkedIn: mutual connections, who viewed your profile, endorsements, share to your network.
//  Plus the core loop: follow, like, copy, share. In the prototype other people's reactions are simulated; the real tables are in supabase/social.sql.
const fmtAge=h=>h<1?Math.max(1,Math.round(h*60))+'m':h<24?Math.round(h)+'h':Math.round(h/24)+'d';
const trackFor=u=>{const n=8+(((u.hue||0)*7)%46);return {n,pct:Math.min(92,Math.max(48,Math.round((u.win||60)*.9)))}};
const hotScore=p=>(p.l+p.c*2+(p.call?(p.up+p.dn)/6:0)+1)/Math.pow(p.h+2,1.4);
const CALL_BY=['Today close','Friday close','Month end'];
const SKILLS=['Dividends','Semis','Macro','IPOs','Earnings','Asia'];
const SEED_COMMENTS={p1:[{u:USERS[9].handle,x:'Same view. The inclusion flow should help @ANT.',h:.4},{u:USERS[11].handle,x:'Watching the open interest first.',h:.2}],c1:[{u:USERS[6].handle,x:'Crowded trade. I am sitting this one out.',h:.8}]};
const SEED_NOTIFS=[{k:'follow',x:'@'+USERS[14].handle+' followed you',h:.3},{k:'like',x:'@'+USERS[3].handle+' and 12 others liked your post',h:1.5},{k:'copy',x:'@'+USERS[9].handle+' started copying your trades',h:5},{k:'call',x:'Your call on @NVDA has 41 votes and 78% agree',h:8},{k:'view',x:'14 people viewed your profile this week',h:26}];
const NOTIF_ICON={follow:'users',like:'heart',copy:'copy',call:'trend',view:'eye',comment:'msg',order:'check',gem:'gem',reload:'gift',alert:'bell'};

// Social state lives in App (so every screen shares it). Returns state plus the actions.
function useSocial({me,toast,posts,setPosts}){
  const [liked,setLiked]=useState({});const [votes,setVotes]=useState({});const [reposted,setReposted]=useState({});const [comments,setComments]=useState(SEED_COMMENTS);const [notifs,setNotifs]=useState(()=>SEED_NOTIFS.map((n,i)=>({...n,id:'s'+i,read:false})));
  const push=(k,x)=>setNotifs(n=>[{id:'n'+Date.now()+Math.random(),k,x,h:0,read:false},...n].slice(0,40));
  const isId=id=>/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(id));   // demo posts have short ids and stay local
  const like=id=>{const on=!liked[id];setLiked(l=>({...l,[id]:on}));if(AUTH.live&&isId(id))AUTH.callRpc('set_like',{p_post:id,p_on:on})};
  const vote=(id,dir)=>{const p=posts.find(x=>x.id===id);setVotes(v=>({...v,[id]:v[id]===dir?null:dir}));if(AUTH.live&&isId(id))AUTH.callRpc('set_vote',{p_post:id,p_dir:votes[id]===dir?null:dir});if(p&&votes[id]!==dir)toast('Voted '+(dir==='up'?'Up':'Down')+' on @'+p.call.sym)};
  const repost=id=>{const on=!reposted[id];setReposted(r=>({...r,[id]:on}));toast(on?'Reposted to your followers':'Repost removed');if(AUTH.live&&isId(id))AUTH.callRpc('set_repost',{p_post:id,p_on:on}).then(r=>{if(!r.ok){setReposted(x=>({...x,[id]:!on}));toast('Could not save the repost. Try again.')}})};
  const addComment=(id,x)=>{const t=x.trim();if(!t)return;const mine={u:me.handle,x:t,h:0};setComments(c=>({...c,[id]:[...(c[id]||[]),mine]}));setPosts(ps=>ps.map(p=>p.id===id?{...p,c:p.c+1}:p));
    if(AUTH.live&&isId(id))AUTH.callRpc('add_reply',{p_post:id,p_body:t}).then(r=>{if(!r.ok){setComments(c=>({...c,[id]:(c[id]||[]).filter(y=>y!==mine)}));setPosts(ps=>ps.map(p=>p.id===id?{...p,c:Math.max(0,p.c-1)}:p));toast(r.error||'Could not post the reply. Try again.')}})};
  // Loads the saved replies for one post (real posts only). Keeps any reply still being sent.
  const loadComments=id=>{if(!AUTH.live||!isId(id))return;AUTH.callRpc('post_replies',{p_post:id}).then(r=>{if(!r.ok||!Array.isArray(r.data))return;const rows=r.data.map(y=>({u:y.handle,x:y.body,h:Math.max(0,Math.round((Date.now()-new Date(y.created_at).getTime())/36e5))}));setComments(c=>({...c,[id]:rows}))})};
  // Demo only: a few seconds after you post, someone reacts so the loop is visible. Real reactions come from the database.
  const engage=(kind)=>{if(AUTH.live)return;setTimeout(()=>push('like','@'+USERS[3].handle+' liked your '+(kind==='call'?'call':'post')),3500);setTimeout(()=>push(kind==='call'?'call':'comment',kind==='call'?'@'+USERS[5].handle+' voted on your call':'@'+USERS[9].handle+' replied to your post'),8000)};
  const readNotifs=()=>setNotifs(n=>n.map(x=>({...x,read:true})));
  const hydrate=(l,v,rp)=>{setLiked(l);setVotes(v);if(rp)setReposted(rp)};
  return {hydrate,loadComments,liked,votes,reposted,comments,notifs,like,vote,repost,addComment,engage,readNotifs,pushNotif:push};
}

function FollowBtn({h}){const S=useS();const on=S.following.includes(h);return <button className={'btn xs '+(on?'out':'pri')} aria-pressed={on} onClick={e=>{e.stopPropagation();S.toggleFollow(h)}}>{on?<><Icon n="check" s={12} sw={3}/>Following</>:<><Icon n="plus" s={12} sw={3}/>Follow</>}</button>}

// Mutual connections, like LinkedIn: "Followed by @a, @b and 12 more".
function mutualFor(u,following){const pool=(following.length?following:HANDLES).filter(h=>h!==u.handle);if(!pool.length)return null;const k=(u.hue||0)%pool.length;const a=[pool[k],pool[(k+3)%pool.length]].filter((x,i,r)=>x&&r.indexOf(x)===i);return {a,more:Math.min(40,Math.round((u.fol||0)/1200))}}
const Mutual=({u})=>{const S=useS();const m=mutualFor(u,S.following);if(!m)return null;return <span className="muted" style={{fontSize:12}}>Followed by {m.a.map(h=>'@'+h).join(', ')}{m.more>0?' and '+m.more+' more':''}</span>};

// Share menu: copy link, image card, and the three places people actually post to.
function ShareMenu({path,text,cardHandle}){const S=useS();const [open,setOpen]=useState(false);const ref=useRef(null);
  useEffect(()=>{if(!open)return;const h=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false)};document.addEventListener('mousedown',h);return()=>document.removeEventListener('mousedown',h)},[open]);
  const url=SITE.url+path;const enc=encodeURIComponent;
  const out=u=>{let w=null;try{w=window.open(u,'_blank','noopener,noreferrer')}catch(e){}setOpen(false);if(!w)S.toast('Your browser blocked the window. Allow popups or copy the link')};
  const items=[['Copy link','link',async()=>{setOpen(false);S.toast(await copyText(url)?'Link copied: '+SITE.domain+path:'Could not copy. Your link is '+url)}],
    ['Share as image card','share',()=>{setOpen(false);S.setModal({t:'share',kind:'profile',handle:cardHandle})}],
    ['Post to X','share',()=>out('https://twitter.com/intent/tweet?text='+enc(text)+'&url='+enc(url))],
    ['Post to LinkedIn','share',()=>out('https://www.linkedin.com/sharing/share-offsite/?url='+enc(url))],
    ['Post to Reddit','share',()=>out('https://www.reddit.com/submit?url='+enc(url)+'&title='+enc(text))]];
  return <span ref={ref} style={{position:'relative'}}><button className="row" aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(o=>!o)}><Icon n="share" s={16}/>Share</button>
    {open&&<div className="rmenu" role="menu" style={{position:'absolute',right:0,top:'120%',zIndex:30,minWidth:210}}>{items.map(([l,i,f])=><button key={l} role="menuitem" className="row" style={{width:'100%',textAlign:'left',padding:'8px 10px'}} onClick={f}><Icon n={i} s={15}/>{l}</button>)}</div>}</span>}

// Crowd odds for a call (Polymarket style): share of voters who expect up or down.
function CallBlock({p}){const S=useS();const {call:c}=p;const co=COMP[c.sym];const mine=S.votes[p.id];const a=p.up+(mine==='up'?1:0),b=p.dn+(mine==='down'?1:0);const pc=Math.round(a/Math.max(1,a+b)*100);const own=p.u===S.me.handle;
  return <div className="callbox"><div className="row wrap" style={{gap:8}}><button className="mchip" onClick={()=>S.go('terminal',{sym:c.sym})}>{co&&<CoLogo c={co} cls="sm"/>}{c.sym}</button>
    <span className={'tag '+(c.dir==='up'?'pos':'neg')}><Icon n={c.dir==='up'?'up':'down'} s={12} sw={3}/>{c.dir==='up'?'Up':'Down'} by {c.by}</span>{c.px&&<span className="muted num" style={{fontSize:12}}>from {usd(c.px)}</span>}<span className="sp"/><span className="muted" style={{fontSize:12}}>Resolves at the official close</span></div>
    <div className="crowd" role="img" aria-label={pc+' percent of voters expect up'}><div className="cbar"><i style={{width:pc+'%'}}/></div><div className="row" style={{justifyContent:'space-between',fontSize:12}}><span className="pos"><b className="num">{pc}%</b> expect up</span><span className="muted num">{(a+b).toLocaleString()} votes</span><span className="neg"><b className="num">{100-pc}%</b> expect down</span></div></div>
    <div className="row" style={{gap:8}}>{own?<span className="muted" style={{fontSize:13}}>Your call</span>:<><button className={'btn sm '+(mine==='up'?'pri':'out')} aria-pressed={mine==='up'} onClick={()=>S.vote(p.id,'up')}><Icon n="up" s={14} sw={3}/>Up</button><button className={'btn sm '+(mine==='down'?'pri':'out')} aria-pressed={mine==='down'} onClick={()=>S.vote(p.id,'down')}><Icon n="down" s={14} sw={3}/>Down</button></>}<span className="sp"/><button className="btn sm out" onClick={()=>S.openTrade(c.sym,c.dir==='up'?'buy':'sell')}>{c.dir==='up'?'Buy':'Sell'} {c.sym}</button></div></div>}

function PostCard({p}){const S=useS();const {me,liked,reposted,comments}=S;const u=UMAP[p.u]||me;const self=p.u===me.handle;const [open,setOpen]=useState(false);const [reply,setReply]=useState('');const cs=comments[p.id]||[];useEffect(()=>{if(open)S.loadComments(p.id)},[open]);const tr=p.call&&!self?trackFor(u):null;
  const lgi=self?leagueFor(me,true,S.simRet):leagueFor(u,false);
  return <div className="card col" style={{gap:10}}>
    <div className="row wrap" style={{gap:10}}><button onClick={()=>S.openProfile(u.handle)} aria-label={'Open @'+u.handle}><Avatar u={u} s={40}/></button>
      <div className="sp" style={{minWidth:0}}><div className="row" style={{gap:6,flexWrap:'wrap'}}><b>{u.name}</b><LeagueBadge i={lgi} s={16}/><span className="muted" style={{fontSize:13}}>@{u.handle} · {fmtAge(p.h)}</span></div>{tr&&<span className="muted" style={{fontSize:12}} title="Share of this trader's resolved calls that were right">{tr.pct}% right on {tr.n} calls</span>}</div>
      {!self&&<><FollowBtn h={u.handle}/><button className="btn xs out" onClick={()=>S.startCopy(u.handle)} title="Copy this trader">{<Icon n="copy" s={12}/>}Copy</button></>}</div>
    <p style={{lineHeight:1.6}}><Inline text={p.x}/></p>
    {p.call&&<CallBlock p={p}/>}
    <div className="row muted" style={{gap:18}}>
      <button className={'row like'+(liked[p.id]?' on':'')} aria-pressed={!!liked[p.id]} aria-label="Like" onClick={()=>S.like(p.id)}><Icon n="heart" s={16} fill={liked[p.id]?'currentColor':'none'}/>{p.l+(liked[p.id]?1:0)}</button>
      <button className="row" aria-expanded={open} aria-label="Replies" onClick={()=>setOpen(!open)}><Icon n="msg" s={16}/>{p.c}</button>
      <button className={'row'+(reposted[p.id]?' on':'')} style={reposted[p.id]?{color:'var(--fg)',fontWeight:600}:null} aria-pressed={!!reposted[p.id]} aria-label="Repost" onClick={()=>S.repost(p.id)}><Icon n="refresh" s={16}/>{(p.rp||0)+(reposted[p.id]?1:0)}</button>
      <span className="sp"/><ShareMenu path={'/p/'+p.id} text={(u.name||'@'+u.handle)+' on Stocker: '+p.x.replace(/@/g,'').slice(0,110)} cardHandle={self?undefined:u.handle}/></div>
    {open&&<div className="col" style={{gap:8,borderTop:'1px solid var(--line)',paddingTop:10}}>{cs.map((c,i)=>{const cu=UMAP[c.u]||me;return <div key={i} className="row" style={{alignItems:'flex-start',gap:8}}><Avatar u={cu} s={26}/><div><b style={{fontSize:13}}>@{cu.handle}</b> <span className="muted" style={{fontSize:12}}>{fmtAge(c.h)}</span><div style={{fontSize:14,lineHeight:1.5}}><Inline text={c.x}/></div></div></div>})}
      <form className="row" onSubmit={e=>{e.preventDefault();S.addComment(p.id,reply);setReply('')}}><input className="in" aria-label="Write a reply" placeholder="Reply. Mention companies with @" value={reply} onChange={e=>setReply(e.target.value)}/><button className="btn sm pri" disabled={!reply.trim()}>Reply</button></form></div>}
  </div>}

function TrendingCalls(){const S=useS();const top=S.posts.filter(p=>p.call).sort((a,b)=>(b.up+b.dn)-(a.up+a.dn)).slice(0,3);if(!top.length)return null;
  return <div className="col" style={{gap:8}}><div className="row"><h3 className="sp">Trending calls</h3><span className="muted" style={{fontSize:12}}>Crowd odds update as people vote</span></div>
    <div className="tcalls">{top.map(p=>{const c=p.call;const m=S.votes[p.id];const a=p.up+(m==='up'?1:0),b=p.dn+(m==='down'?1:0);const pc=Math.round(a/Math.max(1,a+b)*100);return <div key={p.id} className="card col" style={{padding:14,gap:8}}>
      <div className="row"><CoLogo c={COMP[c.sym]} cls="sm"/><b className="sp">{c.sym}</b><span className={'tag '+(c.dir==='up'?'pos':'neg')}>{c.dir==='up'?'Up':'Down'}</span></div>
      <div className="row" style={{alignItems:'baseline',gap:6}}><span className="num" style={{fontSize:26,fontWeight:700}}>{pc}%</span><span className="muted" style={{fontSize:12}}>expect up · {(a+b).toLocaleString()} votes</span></div>
      <div className="cbar"><i style={{width:pc+'%'}}/></div><div className="muted" style={{fontSize:12}}>by {c.by}</div></div>})}</div></div>}

function CallComposer({onDone}){const S=useS();const [sym,setSym]=useState('NVDA');const [dir,setDir]=useState('up');const [by,setBy]=useState(CALL_BY[1]);const [note,setNote]=useState('');const syms=useMemo(()=>Object.keys(COMP).filter(k=>!COMP[k].ipo).sort(),[]);const dup=S.posts.some(p=>p.u===S.me.handle&&p.call&&p.call.sym===sym&&p.call.by===by);
  return <div className="card flat col"><b>Make a call</b><p className="muted" style={{fontSize:13}}>Say where a stock closes. Others vote, and your record of right and wrong calls is public on your profile.</p>
    <div className="row wrap" style={{gap:10}}><div><label className="l" htmlFor="cs">Company</label><select id="cs" className="in" value={sym} onChange={e=>setSym(e.target.value)}>{syms.map(s=><option key={s} value={s}>{s}</option>)}</select></div>
      <div><span className="l">Direction</span><div className="seg">{['up','down'].map(d=><button key={d} className={dir===d?'on':''} onClick={()=>setDir(d)}>{d==='up'?'Up':'Down'}</button>)}</div></div>
      <div><label className="l" htmlFor="cb">Resolves</label><select id="cb" className="in" value={by} onChange={e=>setBy(e.target.value)}>{CALL_BY.map(b=><option key={b}>{b}</option>)}</select></div></div>
    <input className="in" aria-label="Why" placeholder="Why? (optional)" maxLength={200} value={note} onChange={e=>setNote(e.target.value)}/>{dup&&<Hint t={'You already have an open call on '+sym+' that resolves at '+by.toLowerCase()+'. Pick a different time or stock.'}/>}
    <div className="row"><span className="muted sp" style={{fontSize:12}}>From {usd(COMP[sym].price)} now. Paper calls only, not investment advice.</span><button className="btn sm out" onClick={onDone}>Cancel</button><button className="btn sm pri" disabled={dup} onClick={()=>{S.addPost(note.trim()||('Calling @'+sym+' '+dir+' by '+by.toLowerCase()+'.'),{sym,dir,by,px:COMP[sym].price});onDone()}}>Post call</button></div></div>}

function WhoToFollow({n=4}){const S=useS();const list=USERS.filter(u=>!S.following.includes(u.handle)&&u.handle!==S.me.handle).slice(0,n);
  return <div className="card col"><h3>Who to follow</h3>{!list.length&&<p className="muted">You follow everyone on this list.</p>}{list.map(u=><div key={u.handle} className="row" style={{gap:10,alignItems:'flex-start'}}><button onClick={()=>S.openProfile(u.handle)} aria-label={'Open @'+u.handle}><Avatar u={u} s={34}/></button><div className="sp" style={{minWidth:0}}><button className="ulink" onClick={()=>S.openProfile(u.handle)}>@{u.handle}</button><div><Mutual u={u}/></div></div><FollowBtn h={u.handle}/></div>)}</div>}

function FeedTab(){const S=useS();const {me,posts,following}=S;const [sort,setSort]=useState('Hot');const [flt,setFlt]=useState('All');const [draft,setDraft]=useState('');const [mk,setMk]=useState(false);
  const list=useMemo(()=>{const l=posts.filter(p=>flt==='All'||(flt==='Following'&&(following.includes(p.u)||p.u===me.handle))||(flt==='Calls'&&p.call));return [...l].sort((a,b)=>sort==='New'?a.h-b.h:sort==='Top'?(b.l+(S.liked[b.id]?1:0))-(a.l+(S.liked[a.id]?1:0)):hotScore(b)-hotScore(a))},[posts,sort,flt,following,S.liked,me.handle]);
  return <div className="split"><div className="col" style={{gap:12}}>
    <TrendingCalls/>
    <div className="card col"><div className="row"><Avatar u={me} s={36}/><input id="post" className="in" aria-label="Share an idea" placeholder="Share an idea. Mention companies with @" maxLength={500} value={draft} onChange={e=>setDraft(e.target.value)}/></div><div className="row">{draft.length>=450&&<span className={'muted num'} style={{fontSize:12}} role="status">{draft.length}/500</span>}<button className="btn sm out" onClick={()=>setMk(!mk)} aria-expanded={mk}><Icon n="trend" s={14}/>Make a call</button><span className="sp"/><button className="btn sm pri" disabled={!draft.trim()} onClick={()=>{S.addPost(draft);setDraft('')}}>Post</button></div></div>
    {mk&&<CallComposer onDone={()=>setMk(false)}/>}
    <div className="row wrap" style={{gap:10}}><div className="seg" role="group" aria-label="Sort">{['Hot','New','Top'].map(k=><button key={k} className={sort===k?'on':''} onClick={()=>setSort(k)}>{k}</button>)}</div><div className="seg" role="group" aria-label="Filter">{['All','Following','Calls'].map(k=><button key={k} className={flt===k?'on':''} onClick={()=>setFlt(k)}>{k}</button>)}</div></div>
    {!list.length&&<Empty icon="users" title={flt==='Following'?'Nothing from people you follow yet':'No posts here yet'} text={flt==='Following'?'Follow a few traders and their posts and calls show up here.':'Share an idea or make a call to start.'} action={flt==='Following'?'See everyone':null} onAction={()=>setFlt('All')}/>}
    {list.map(p=><PostCard key={p.id} p={p}/>)}</div>
    <div className="col"><WhoToFollow/><div className="card col"><h3>Most copied this week</h3>{[...USERS].sort((a,b)=>b.cop-a.cop).slice(0,5).map(u=><button key={u.handle} className="row" style={{textAlign:'left'}} onClick={()=>S.openProfile(u.handle)}><Avatar u={u} s={30}/><span className="sp"><b>@{u.handle}</b></span><span className="muted num" style={{fontSize:12}}>{u.cop.toLocaleString()} copiers</span></button>)}<button className="btn sm out" onClick={()=>S.setHubTab('Leaderboard')}>See leaderboard</button></div></div></div>}

// Network tab (LinkedIn): who you follow, who to follow with mutuals, who viewed you, and invites.
function NetworkTab(){const S=useS();const {me,following,premium}=S;const viewers=USERS.slice(10,16);
  return <div className="col" style={{gap:16}}>
    <div className="grid g4">{[['Following',String(following.length)],['Followers',(me.fol||0).toLocaleString()],['Profile views, 7 days','14'],['Calls right','New']].map(([k,v])=><div key={k} className="card flat stat"><span className="k">{k}</span><span className="v num" style={{fontSize:20}}>{v}</span></div>)}</div>
    <div className="split"><div className="col" style={{gap:16}}>
      <div className="card col"><h3>People you may know</h3><div className="grid g2">{USERS.filter(u=>!following.includes(u.handle)&&u.handle!==me.handle).slice(0,8).map(u=><div key={u.handle} className="card flat row" style={{gap:10,alignItems:'flex-start'}}><button onClick={()=>S.openProfile(u.handle)} aria-label={'Open @'+u.handle}><Avatar u={u} s={40}/></button><div className="sp col" style={{gap:2,minWidth:0}}><button className="ulink" onClick={()=>S.openProfile(u.handle)}>@{u.handle}</button><span className="row" style={{gap:5,fontSize:12}}><LeagueBadge i={leagueFor(u,false)} s={16}/>{LEAGUES[leagueFor(u,false)].n} · <span className={u.ret>=0?'pos':'neg'}>{rp(u.ret)}</span></span><Mutual u={u}/></div><FollowBtn h={u.handle}/></div>)}</div></div>
      <div className="card col"><h3>Following ({following.length})</h3>{!following.length&&<Empty icon="users" title="You are not following anyone yet" text="Follow traders to fill your Following feed."/>}{following.map(h=>{const u=UMAP[h];if(!u)return null;return <div key={h} className="row" style={{gap:10}}><Avatar u={u} s={32}/><button className="ulink sp" onClick={()=>S.openProfile(h)}>@{h}</button><span className={'num '+(u.ret>=0?'pos':'neg')}>{rp(u.ret)}</span><FollowBtn h={h}/></div>})}</div></div>
    <div className="col"><div className="card col"><div className="row"><h3 className="sp">Viewed your profile</h3>{!premium&&<span className="tag inv dia">Premium</span>}</div>
      {viewers.map((u,i)=>{const hide=!premium&&i>=2;return <div key={u.handle} className="row" style={{gap:10}}><span className={hide?'blur':''}><Avatar u={u} s={30}/></span><span className={'sp'+(hide?' blur':'')} aria-hidden={hide}><b>@{u.handle}</b></span><span className="muted" style={{fontSize:12}}>{i+1}d</span></div>})}
      {!premium&&<button className="btn sm pri" onClick={()=>S.openPremium('Profile views')}><Icon n="lock" s={13}/>See everyone who viewed you</button>}</div>
      <div className="card col"><h3>Bring your network</h3><p className="muted" style={{fontSize:13}}>Friends who join with your link start with a follow to you, and you both earn gems.</p><button className="btn sm pri" onClick={S.openGift}><Icon n="gift" s={14}/>Invite friends</button></div></div></div></div>}

// LinkedIn style endorsements on a public profile.
function Endorse({u}){const S=useS();const sk=[0,1,2].map(i=>SKILLS[((u.hue||0)+i*2)%SKILLS.length]);const [done,setDone]=useState({});
  return <div className="card flat col"><b>Endorsements</b><div className="row wrap" style={{gap:8}}>{sk.map((k,i)=>{const n=((u.hue||0)*3+i*17)%40+5+(done[k]?1:0);return <button key={k} className={'chip'+(done[k]?' on':'')} aria-pressed={!!done[k]} onClick={()=>{setDone({...done,[k]:!done[k]});if(!done[k])S.toast('Endorsed @'+u.handle+' for '+k)}}>{done[k]?<Icon n="check" s={12} sw={3}/>:<Icon n="plus" s={12} sw={3}/>}{k} <span className="num muted">{n}</span></button>})}</div></div>}

function BellMenu(){const S=useS();const [open,setOpen]=useState(false);const ref=useRef(null);const unread=S.notifs.filter(n=>!n.read).length;
  useEffect(()=>{if(!open)return;const h=e=>{if(ref.current&&!ref.current.contains(e.target)){setOpen(false);S.readNotifs()}};const k=e=>{if(e.key==='Escape'){setOpen(false);S.readNotifs()}};document.addEventListener('mousedown',h);document.addEventListener('keydown',k);return()=>{document.removeEventListener('mousedown',h);document.removeEventListener('keydown',k)}},[open]);
  return <span ref={ref} style={{position:'relative'}}><button className="ib has-dot" data-tour="bell" aria-haspopup="dialog" aria-expanded={open} aria-label={'Notifications'+(unread?', '+unread+' new':'')} onClick={()=>{if(open)S.readNotifs();setOpen(!open)}}><Icon n="bell" s={20}/><RedDot on={unread>0}/></button>
    {open&&<div className="npanel" role="dialog" aria-label="Notifications"><div className="row" style={{padding:'6px 10px'}}><b className="sp">Notifications</b><button className="btn xs out" onClick={S.readNotifs}>Mark all read</button></div>
      {S.notifs.map(n=><div key={n.id} className={'nrow'+(n.read?'':' new')}><span className="logo sm alt" aria-hidden="true"><Icon n={NOTIF_ICON[n.k]||'bell'} s={14}/></span><div className="sp"><div style={{fontSize:14,lineHeight:1.4}}><Inline text={n.x} flat/></div><span className="muted" style={{fontSize:12}}>{n.h?fmtAge(n.h)+' ago':'just now'}</span></div>{!n.read&&<span className="sr-only">New</span>}</div>)}</div>}</span>}
export {BellMenu, CALL_BY, CallBlock, CallComposer, Endorse, FeedTab, FollowBtn, Mutual, NOTIF_ICON, NetworkTab, PostCard, SEED_COMMENTS, SEED_NOTIFS, SKILLS, ShareMenu, TrendingCalls, WhoToFollow, fmtAge, hotScore, mutualFor, trackFor, useSocial};
