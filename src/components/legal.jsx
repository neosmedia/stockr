import React,{useState,useEffect} from 'react';
import {Busy, Icon, Wordmark} from './icons';
import {SITE} from '../lib/context';
import {FEAT, FEATURES} from './routes';
import {HumanCheck, SHIELD, useShield} from './shield';
import {Hint} from './ui';
import {AUTH} from '../lib/auth';
// Plain-language placeholder terms for the prototype. Have a lawyer review before launch (see the note at the bottom of each page).
const LEGAL_UPDATED='December 31, 2026';
const LEGAL={
 terms:{title:'Terms of Use',intro:'These terms cover your use of Stocker at '+SITE.domain+', an early prototype of a markets terminal and trading community. By creating an account or using Stocker you agree to them.',secs:[
  ['Using Stocker','You must be at least 18 and able to enter a binding agreement. You are responsible for your account and for what you post. Keep your sign-in details to yourself.'],
  ['Not investment advice','Stocker, including the SI agent, shows information and tools. It is not investment, tax or legal advice and it is not a recommendation to buy or sell anything. Your decisions are yours. Past performance does not predict future results.'],
  ['Illustrative data','Prices, financials, forecasts and company facts in this prototype are illustrative, can be delayed or wrong, and are not a live market feed. Do not rely on them to trade.'],
  ['Paper trading and simulated results','Everything in the Practice account, the Weekly Paper Trading Challenge, leagues, the leaderboard and copy trades is paper trading. Paper trading uses play money. No real orders are placed, no securities are bought or sold, no funds are held, and nothing you do there moves real money. Stocker is not a broker-dealer, exchange, investment adviser or bank. Simulated results have limits. They do not reflect real trading, liquidity, fees, taxes, slippage or the pressure of real money, and trades are filled at the price Stocker shows, which can be delayed, illustrative or wrong. Hypothetical and simulated performance does not predict or guarantee real results, and nobody should expect similar results with real money. Returns are measured on the starting $5,000 of play money and only closed trades count. Real-money trading is not available yet. If it launches it will need a separate agreement.'],
  ['Play money, gems and paper cash','Play money, paper cash, gems, leagues, ranks and badges have no cash value. They cannot be sold, transferred, redeemed for money or used to buy securities. Gems and paper cash are features of the service that we may change, limit or remove at any time. Gems carry over from week to week and are not part of the weekly reset. Each week balances and open positions may reset, and season and year standings reset on their own schedules. A reset, a price correction or a technical error can change your balance, league or rank. We may cancel or reverse orders filled at a wrong or stale price, remove results that come from errors, bugs or abuse, and correct the leaderboard. Weekly challenge placings are bragging rights unless we publish separate official rules.'],
  ['Weekly challenge, AI agents and calls','The Weekly Paper Trading Challenge is an educational model-evaluation benchmark. The Stocker AI agents trade play money under fixed strategies so you can compare your own paper results. Their results are hypothetical and are not advice or recommendations. A call is a member\'s opinion about where a price may close. Crowd votes, odds and track records are not verified, are not predictions and are not offers to trade. Copying a trader in paper trading only mirrors their trades with play money, and it does not mean we vouch for that trader.'],
  ['Community and copy trades','Other members are not advisors. Copying a trade or a portfolio is your choice and your risk. Profiles and posts you make are visible to other members according to your settings.'],
  ['Acceptable use','Do not use bots, scripts or scrapers against Stocker, create fake or duplicate accounts, post spam or misleading promotions, manipulate the leaderboard, the challenge, gems or referrals, harass others, or try to break or probe the service. We may limit, hide or remove accounts and content that break these rules.'],
  ['Advertising and promoted content','Companies can pay to be featured. Promoted content is labelled and is not a recommendation by Stocker. Advertisers are responsible for the accuracy of what they submit and for following the securities rules that apply to them. We can decline or remove any ad.'],
  ['Premium and payments','Stocker Premium is billed through our payment provider, Stripe. Plans renew until cancelled and you can cancel any time. Prices and features may change with notice. Ad payments are one-time and refunded if the ad is not approved.'],
  ['Our content','Stocker, its design and software belong to us or our licensors. You keep what you post and give us permission to display it in the service.'],
  ['No warranty and limits','Stocker is provided as is, without promises that it will be available, accurate or error-free. To the extent the law allows, we are not liable for losses from using it, including trading losses.'],
  ['Changes and contact','We may update these terms and will post the new date here. Questions: '+SITE.mail('hello')+'.']]},
 privacy:{title:'Privacy Policy',intro:'We keep this simple: we collect as little as we can to run Stocker at '+SITE.domain+', and we do not sell your data.',secs:[
  ['What we collect','The email address you sign in with, the profile details you choose to add (name, username, bio, links), and what you do in the app, such as watchlists, simulated trades and posts. We do not ask for your home address, government ID or bank details. We do not collect sensitive personal data.'],
  ['How we use it','To sign you in, run your profile, watchlists, practice account and leaderboard, send the one-time codes you request, keep the service safe from bots and spam, and improve Stocker.'],
  ['What other members see','Your username, display name, Stocker ID, league and public trading history are visible to other members. You control the rest in Settings under Privacy and social.'],
  ['Payments','Card payments are handled by Stripe. Card numbers go to Stripe and never reach Stocker. We keep only your plan and billing status.'],
  ['Service providers','We use a small number of providers to run the service, such as hosting, authentication and email delivery, payments, and the language model behind the SI agent. They process data only to provide those services for us.'],
  ['We do not sell your data','We do not sell your personal data and we do not use it for third-party advertising profiles. Ads on Stocker are placed by company, not by tracking you around the web.'],
  ['Cookies and storage','We use essential storage to keep you signed in and remember settings such as light or dark mode. We do not use advertising cookies.'],
  ['Your choices','You can edit your profile any time, and ask us to export or delete your account and data by emailing '+SITE.mail('privacy')+'.'],
  ['Security','Sign-in uses one-time codes. Secret keys stay on our servers and never in the app. No system is perfectly secure, so use a strong email password and tell us if something looks wrong.'],
  ['Changes and contact','We may update this policy and will post the new date here. Questions: '+SITE.mail('privacy')+'.']]}};
function SiteFooter({nav,signedIn,onSignup,onLogin,onApp,setDoc}){
  const A=({to,children})=><a href={to} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();(setDoc&&/^\/(terms|privacy|about|careers|contact|features\/[a-z-]+)$/.test(to))?setDoc(to.slice(1)):nav?nav(to):location.assign(to)}}>{children}</a>;
  const B=({page,children})=><button type="button" onClick={()=>onApp(page)}>{children}</button>;
  const cols=[['Product',[['markets','Markets'],['terminal','Terminal'],['watchlist','Watchlist'],['portfolio','Portfolio'],['trending','Trending']]],['Community',[['leaderboard','Leaderboard'],['copy','Copy trades'],['hub','Community hub'],['advertise','Advertise']]]];
  return <footer className="sfoot" aria-label="Site"><div className="sfoot-in"><div className="sfoot-top"><div className="col" style={{gap:10,maxWidth:340}}><Wordmark size={30} inv/><p className="sfoot-tag">Every market. Around the clock.</p><p className="sfoot-sm">Research with agents, compare companies on one chart and practice trading on a practice account.</p></div>
    <nav className="sfoot-cols" aria-label="Site map">{cols.map(([h,l])=><div key={h} className="sfoot-col"><h3>{h}</h3>{l.map(([k,t])=><B key={k} page={k}>{t}</B>)}{h==='Community'&&<A to="/challenge">Weekly challenge</A>}</div>)}
      <div className="sfoot-col"><h3>Account</h3>{signedIn?<B page="settings">Settings</B>:<><button type="button" onClick={onSignup}>Sign up</button><button type="button" onClick={onLogin}>Log in</button></>}<B page="premium">Stocker Premium</B></div>
      <div className="sfoot-col"><h3>Features</h3>{FEATURES.map(f=><A key={f.slug} to={'/features/'+f.slug}>{f.name.charAt(0).toUpperCase()+f.name.slice(1)}</A>)}</div>
      <div className="sfoot-col"><h3>Company</h3><A to="/about">About</A><A to="/careers">Careers</A><A to="/contact">Contact</A><A to="/status">Status</A></div>
      <div className="sfoot-col"><h3>Legal</h3><A to="/terms">Terms</A><A to="/privacy">Privacy</A></div></nav></div>
    <p className="sfoot-disc">The Weekly Paper Trading Challenge is a paper-trading, educational model-evaluation benchmark. Nothing here is investment advice.</p>
    <div className="sfoot-bot"><span>© 2027 Stocker · {SITE.domain}. Illustrative data. Not investment advice.</span>{!signedIn&&<span className="row" style={{gap:8}}><button type="button" className="btn sm" style={{background:'#fff',color:'#000'}} onClick={onSignup}>Sign up free</button><button type="button" className="btn sm out sfoot-out" onClick={onLogin}>Log in</button></span>}</div></div></footer>}
function LegalPage(p){return /^features\//.test(p.doc)?<FeaturePage {...p}/>:CO_PAGES.includes(p.doc)?<CompanyPage {...p}/>:<LegalDoc {...p}/>}
function LegalDoc({doc,setDoc,signedIn,onSignup,onLogin,onApp}){const d=LEGAL[doc];
  useEffect(()=>{window.scrollTo(0,0);const k=e=>{if(e.key==='Escape')setDoc(null)};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[doc]);
  return <div className="legal"><header className="legal-h"><Wordmark size={24}/><span className="sp"/><nav aria-label="Legal pages" className="row" style={{gap:6}}>{[['terms','Terms'],['privacy','Privacy']].map(([k,l])=><a key={k} href={'/'+k} className={'chip'+(doc===k?' on':'')} aria-current={doc===k?'page':undefined} onClick={e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();setDoc(k)}}>{l}</a>)}</nav><button className="btn sm out" onClick={()=>setDoc(null)}>{signedIn?'Back to Stocker':'Back to sign up'}</button></header>
    <main className="legal-b" id="main"><h1>{d.title}</h1><p className="muted">Last updated {LEGAL_UPDATED}</p><p className="legal-intro">{d.intro}</p>
      {d.secs.map(([h,t])=><section key={h}><h2>{h}</h2><p>{t}</p></section>)}
      <p className="muted" style={{fontSize:12,marginTop:32}}>This is a plain-language draft for the Stocker prototype. It is not legal advice and should be reviewed by a lawyer before launch.</p></main><SiteFooter setDoc={setDoc} signedIn={signedIn} onSignup={onSignup} onLogin={onLogin} onApp={onApp}/></div>}

// ---- Company pages (About, Careers, Contact), part of the legal module ----
// Public pages at /about, /careers and /contact. They open over everything, like Terms and Privacy, and share the site footer.
// Contact saves to the contact_messages table (AUTH.submitContact); nothing here holds an email address.
const CO_PAGES=['about','careers','contact'];
function CompanyPage({doc,setDoc,signedIn,onSignup,onLogin,onApp}){
  useEffect(()=>{window.scrollTo(0,0);const k=e=>{if(e.key==='Escape')setDoc(null)};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[doc]);
  const tabs=[['about','About'],['careers','Careers'],['contact','Contact']];
  return <div className="legal co"><header className="legal-h"><Wordmark size={24}/><span className="sp"/><nav aria-label="Company pages" className="row" style={{gap:6}}>{tabs.map(([k,l])=><a key={k} href={'/'+k} className={'chip'+(doc===k?' on':'')} aria-current={doc===k?'page':undefined} onClick={e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();setDoc(k)}}>{l}</a>)}</nav><button className="btn sm out" onClick={()=>setDoc(null)}>{signedIn?'Back to Stocker':'Back to sign up'}</button></header>
    <main className="co-b" id="main">{doc==='about'?<AboutPage setDoc={setDoc} signedIn={signedIn} onSignup={onSignup}/>:doc==='careers'?<CareersPage setDoc={setDoc}/>:<ContactPage onApp={onApp}/>}</main>
    <SiteFooter setDoc={setDoc} signedIn={signedIn} onSignup={onSignup} onLogin={onLogin} onApp={onApp}/></div>}
function FeaturePage({doc,setDoc,signedIn,onSignup,onLogin,onApp}){const f=FEAT[doc.replace('features/','')];
  useEffect(()=>{window.scrollTo(0,0);const k=e=>{if(e.key==='Escape')setDoc(null)};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[doc]);
  if(!f)return null;
  return <div className="legal co"><header className="legal-h"><a href="/" onClick={e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();setDoc(null)}} aria-label="Stocker home"><Wordmark size={24}/></a><span className="sp"/><nav aria-label="Features" className="row wrap" style={{gap:6}}>{FEATURES.map(x=><a key={x.slug} href={'/features/'+x.slug} className={'chip'+(x.slug===f.slug?' on':'')} aria-current={x.slug===f.slug?'page':undefined} onClick={e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();setDoc('features/'+x.slug)}}>{x.name}</a>)}</nav><button className="ib" onClick={()=>setDoc(null)} aria-label="Close"><Icon n="x"/></button></header>
    <main className="co-b" id="main"><section className="co-hero"><h1>{f.h1}</h1><p className="co-lede">{f.lede}</p><div className="row wrap" style={{gap:10,marginTop:18}}>{!signedIn?<button className="btn go lg" onClick={onSignup}>Try Stocker free</button>:<button className="btn go lg" onClick={()=>onApp('terminal')}>Open the terminal</button>}</div></section>
      <section aria-labelledby="ft-h"><h2 id="ft-h" className="co-h">What you get</h2><div className="co-list">{f.points.map(([t,d])=><div key={t} className="co-li"><b>{t}</b><p>{d}</p></div>)}</div></section>
      <section aria-labelledby="ft-q"><h2 id="ft-q" className="co-h">Questions</h2><div className="co-list">{f.faq.map(([q,a])=><div key={q} className="co-li"><b>{q}</b><p>{a}</p></div>)}</div></section>
      <p className="muted" style={{fontSize:12,marginTop:24}}>Illustrative data. Not investment advice.</p></main>
    <SiteFooter setDoc={setDoc} signedIn={signedIn} onSignup={onSignup} onLogin={onLogin} onApp={onApp}/></div>}
function AboutPage({setDoc,signedIn,onSignup}){
  const facts=[['Founded','2026'],['Based in','Vancouver and London'],['Team','3 people, and hiring soon']];
  const pillars=[['globe','Terminal','Every market, all day','NASDAQ, NYSE, DAX, Nikkei and more in one view, with company profiles, leadership and comparison charts.','blue'],['spark','Agent','SI does the legwork','Research, due diligence, dividends, balance sheets and earnings, explained in plain language.','purple'],['users','Network','Learn from other investors','Follow, rank and copy investors, and see which companies are trending right now.','green']];
  const ways=[['Practise first','Everyone starts with play money and real quotes, so you can learn a market before you risk a dollar.'],['Explain, do not just show','Numbers come with the story behind them. If a chart moves, you can ask why.'],['Be honest about data','Where a number is a sample or an estimate, we label it. Sponsored content is always marked.']];
  return <><section className="co-hero"><h1>Every market. Around the clock.</h1><p className="co-lede">Stocker is a 24-hour trading terminal with an AI research agent and a community of investors. Research any company, compare it with others on one chart and practice trading on a practice account. Free to start.</p>
      <div className="co-facts">{facts.map(([k,v])=><div key={k} className="co-fact"><span>{k}</span><b>{v}</b></div>)}</div></section>
    <section aria-labelledby="co-b1"><h2 id="co-b1" className="co-h">What we are building</h2><div className="co-grid3">{pillars.map(([ic,k,t,d,c])=><div key={k} className="co-card"><span className={'tile sm '+c}><Icon n={ic} s={18}/></span><div className="co-k">{k}</div><h3>{t}</h3><p>{d}</p></div>)}</div></section>
    <section aria-labelledby="co-b2"><h2 id="co-b2" className="co-h">How we work</h2><div className="co-list">{ways.map(([t,d])=><div key={t} className="co-li"><b>{t}</b><p>{d}</p></div>)}</div></section>
    <section className="co-partner" aria-labelledby="co-b3"><div className="col" style={{gap:10,flex:'1 1 320px'}}><h2 id="co-b3">Looking for partners</h2><p>We are a small team building fast, and we would like to work with people who share the goal. We are especially interested in:</p><ul><li>Market data providers and exchanges</li><li>Brokers and custody partners</li><li>Companies that want to reach active investors</li></ul></div>
      <div className="col" style={{gap:10,alignItems:'flex-start'}}><button className="btn go lg" onClick={()=>setDoc('contact')}>Talk to us</button>{!signedIn&&<button className="btn lg out co-out" onClick={onSignup}>Try Stocker free</button>}</div></section></>}
function CareersPage({setDoc}){
  const areas=[['Engineering','Web, data and agent systems.'],['Design','Product and brand.'],['Markets and data','Coverage, quality and partnerships.']];
  return <><section className="co-hero"><span className="tag co-soon">Coming soon</span><h1>Careers at Stocker</h1><p className="co-lede">We are a team of three in Vancouver and London, and we are not hiring just yet. Open roles will be listed here when we are.</p></section>
    <section aria-labelledby="co-c1"><h2 id="co-c1" className="co-h">Where we expect to hire first</h2><div className="co-grid3">{areas.map(([t,d])=><div key={t} className="co-card off"><h3>{t}</h3><p>{d}</p><span className="muted" style={{fontSize:12}}>No open roles yet</span></div>)}</div></section>
    <section className="co-partner"><div className="col" style={{gap:10,flex:'1 1 320px'}}><h2>Want to hear first?</h2><p>Send us a note about what you do and what you would like to build. We read every message.</p></div><button className="btn go lg" onClick={()=>setDoc('contact')}>Get in touch</button></section></>}
function ContactPage({onApp}){
  const TOPICS=['General','Partnership','Advertising','Careers','Support'];
  const [f,setF]=useState({name:'',email:'',topic:'General',message:''});const [er,setEr]=useState({});const [busy,setBusy]=useState(false);const [fail,setFail]=useState('');const [done,setDone]=useState(false);const sh=useShield();
  const set=(k,v)=>{setF(o=>({...o,[k]:v}));setEr(o=>({...o,[k]:''}));setFail('')};
  const submit=async e=>{e.preventDefault();const v={name:f.name.trim(),email:f.email.trim(),topic:f.topic,message:f.message.trim()};const x={};
    if(!v.name)x.name='Enter your name.';
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email))x.email='Enter an email we can reply to.';
    if(v.message.length<10)x.message='Write a few words so we can help.';
    if(SHIELD.links(v.message)>2)x.message='Use at most 2 links in your message.';
    setEr(x);if(Object.keys(x).length)return;
    const bad=sh.check();if(bad){setFail(bad);return}const lim=SHIELD.rate('contact',3,3600000);if(!lim.ok){setFail('You have sent several messages. Try again in '+Math.ceil(lim.wait/60)+' minutes.');return}
    setBusy(true);const r=await AUTH.submitContact(v);setBusy(false);if(!r.ok){setFail(r.error);return}setDone(true)};
  return <><section className="co-hero"><h1>Contact us</h1><p className="co-lede">Partnerships, advertising, press or a question about Stocker. Send a message and we will reply by email.</p></section>
    <div className="co-contact"><div className="co-card co-form">{done?<div className="col" style={{gap:12,alignItems:'flex-start'}} role="status"><span className="tile sm green"><Icon n="check" s={18}/></span><h2 style={{fontSize:22}}>Message sent</h2><p className="muted">Thank you. We read every message and will reply to {f.email.trim()}.</p><button className="btn out" onClick={()=>{setDone(false);setF({name:'',email:'',topic:'General',message:''})}}>Send another</button></div>
      :<form className="col" style={{gap:16}} noValidate onSubmit={submit} aria-label="Contact form">
        <div><span className="l" id="ct-l">What is this about?</span><div className="row wrap" style={{gap:8}} role="radiogroup" aria-labelledby="ct-l">{TOPICS.map(t=><button type="button" key={t} role="radio" aria-checked={f.topic===t} className={'chip'+(f.topic===t?' on':'')} onClick={()=>set('topic',t)}>{t}</button>)}</div></div>
        <div className="grid g2" style={{gap:12}}><div><label className="l" htmlFor="ct-n">Name</label><input id="ct-n" className="in" autoComplete="name" maxLength={80} value={f.name} onChange={e=>set('name',e.target.value)} aria-invalid={!!er.name}/>{er.name&&<Hint t={er.name}/>}</div>
          <div><label className="l" htmlFor="ct-e">Email</label><input id="ct-e" type="email" className="in" autoComplete="email" maxLength={120} value={f.email} onChange={e=>set('email',e.target.value)} aria-invalid={!!er.email} placeholder="you@example.com"/>{er.email&&<Hint t={er.email}/>}</div></div>
        <div><label className="l" htmlFor="ct-m">Message</label><textarea id="ct-m" className="in" rows={6} maxLength={2000} value={f.message} onChange={e=>set('message',e.target.value)} aria-invalid={!!er.message} style={{resize:'vertical',height:'auto',padding:12}}/>{er.message&&<Hint t={er.message}/>}<div className="muted" style={{fontSize:12,textAlign:'right',marginTop:4}}>{f.message.length>1800?f.message.length+' / 2000':''}</div></div>
        {sh.Trap}<HumanCheck onChange={sh.setHuman} compact/>
        {fail&&<Hint t={fail}/>}
        <div className="row"><button type="submit" className="btn go lg" disabled={busy}><Busy on={busy} label="Sending…">Send message</Busy></button></div></form>}</div>
      <aside className="co-side" aria-label="Other ways to reach us"><div className="co-li"><b>Advertising</b><p>Promote your company with the form inside Stocker.</p><button className="btn sm out" onClick={()=>onApp('advertise')}>Open the advertise form</button></div>
        <div className="co-li"><b>Bug or idea?</b><p>Use Send feedback in the account menu. It goes straight to the team.</p></div>
        <div className="co-li"><b>Social</b><p>Our X account is coming soon.</p></div>
        <div className="co-li"><b>Where we are</b><p>Vancouver and London. Email only, no phone line.</p></div></aside></div></>}
export {AboutPage, CO_PAGES, CareersPage, CompanyPage, ContactPage, FeaturePage, LEGAL, LEGAL_UPDATED, LegalDoc, LegalPage, SiteFooter};
