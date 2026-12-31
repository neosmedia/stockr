import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {Wordmark} from './icons';
import {SITE} from '../lib/context';
import {plan} from './chat';
import {Markets, Portfolio, Premium, Terminal, Trending, Watchlist} from '../pages/pages';
import {Settings, up} from './shell';
// Plain-language placeholder terms for the prototype. Have a lawyer review before launch (see the note at the bottom of each page).
const LEGAL_UPDATED='December 30, 2026';
const LEGAL={
 terms:{title:'Terms of Use',intro:'These terms cover your use of Stockr, an early prototype of a markets terminal and trading community. By creating an account or using Stockr you agree to them.',secs:[
  ['Using Stockr','You must be at least 18 and able to enter a binding agreement. You are responsible for your account and for what you post. Keep your sign-in details to yourself.'],
  ['Not investment advice','Stockr, including the SI agent, shows information and tools. It is not investment, tax or legal advice and it is not a recommendation to buy or sell anything. Your decisions are yours. Past performance does not predict future results.'],
  ['Illustrative data','Prices, financials, forecasts and company facts in this prototype are illustrative, can be delayed or wrong, and are not a live market feed. Do not rely on them to trade.'],
  ['Simulated trading','Orders and balances in the Simulated Money account are play money. No real orders are placed and nothing you do there moves real funds. Leagues, returns and the leaderboard are based on simulated results only. Real-money trading is not available yet.'],
  ['Community and copy trades','Other members are not advisors. Copying a trade or a portfolio is your choice and your risk. Profiles and posts you make are visible to other members according to your settings.'],
  ['Acceptable use','Do not use bots, scripts or scrapers against Stockr, create fake or duplicate accounts, post spam or misleading promotions, manipulate the leaderboard, harass others, or try to break or probe the service. We may limit, hide or remove accounts and content that break these rules.'],
  ['Advertising and promoted content','Companies can pay to be featured. Promoted content is labelled and is not a recommendation by Stockr. Advertisers are responsible for the accuracy of what they submit and for following the securities rules that apply to them. We can decline or remove any ad.'],
  ['Premium and payments','Stockr Premium is billed through our payment provider, Stripe. Plans renew until cancelled and you can cancel any time. Prices and features may change with notice. Ad payments are one-time and refunded if the ad is not approved.'],
  ['Our content','Stockr, its design and software belong to us or our licensors. You keep what you post and give us permission to display it in the service.'],
  ['No warranty and limits','Stockr is provided as is, without promises that it will be available, accurate or error-free. To the extent the law allows, we are not liable for losses from using it, including trading losses.'],
  ['Changes and contact','We may update these terms and will post the new date here. Questions: '+SITE.mail('hello')+'.']]},
 privacy:{title:'Privacy Policy',intro:'We keep this simple: we collect as little as we can to run Stockr, and we do not sell your data.',secs:[
  ['What we collect','The email address you sign in with, the profile details you choose to add (name, username, bio, links), and what you do in the app, such as watchlists, simulated trades and posts. We do not ask for your home address, government ID or bank details. We do not collect sensitive personal data.'],
  ['How we use it','To sign you in, run your profile, watchlists, simulated account and leaderboard, send the one-time codes you request, keep the service safe from bots and spam, and improve Stockr.'],
  ['What other members see','Your username, display name, Stockr ID, league and public trading history are visible to other members. You control the rest in Settings under Privacy and social.'],
  ['Payments','Card payments are handled by Stripe. Card numbers go to Stripe and never reach Stockr. We keep only your plan and billing status.'],
  ['Service providers','We use a small number of providers to run the service, such as hosting, authentication and email delivery, payments, and the language model behind the SI agent. They process data only to provide those services for us.'],
  ['We do not sell your data','We do not sell your personal data and we do not use it for third-party advertising profiles. Ads on Stockr are placed by company, not by tracking you around the web.'],
  ['Cookies and storage','We use essential storage to keep you signed in and remember settings such as light or dark mode. We do not use advertising cookies.'],
  ['Your choices','You can edit your profile any time, and ask us to export or delete your account and data by emailing '+SITE.mail('privacy')+'.'],
  ['Security','Sign-in uses one-time codes. Secret keys stay on our servers and never in the app. No system is perfectly secure, so use a strong email password and tell us if something looks wrong.'],
  ['Changes and contact','We may update this policy and will post the new date here. Questions: '+SITE.mail('privacy')+'.']]}};
function SiteFooter({nav,signedIn,onSignup,onLogin,onApp,setDoc}){
  const A=({to,children})=><a href={to} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();(setDoc&&/^\/(terms|privacy)$/.test(to))?setDoc(to.slice(1)):nav?nav(to):location.assign(to)}}>{children}</a>;
  const B=({page,children})=><button type="button" onClick={()=>onApp(page)}>{children}</button>;
  const cols=[['Product',[['markets','Markets'],['terminal','Terminal'],['watchlist','Watchlist'],['portfolio','Portfolio'],['trending','Trending']]],['Community',[['leaderboard','Leaderboard'],['copy','Copy trades'],['hub','Community hub'],['advertise','Advertise']]]];
  return <footer className="sfoot" aria-label="Site"><div className="sfoot-in"><div className="sfoot-top"><div className="col" style={{gap:10,maxWidth:340}}><Wordmark size={30} inv/><p className="sfoot-tag">Every market. Around the clock.</p><p className="sfoot-sm">Research with agents, compare companies on one chart and practise trading on a simulated account.</p></div>
    <nav className="sfoot-cols" aria-label="Site map">{cols.map(([h,l])=><div key={h} className="sfoot-col"><h3>{h}</h3>{l.map(([k,t])=><B key={k} page={k}>{t}</B>)}{h==='Community'&&<A to="/challenge">Weekly challenge</A>}</div>)}
      <div className="sfoot-col"><h3>Account</h3>{signedIn?<B page="settings">Settings</B>:<><button type="button" onClick={onSignup}>Sign up</button><button type="button" onClick={onLogin}>Log in</button></>}<B page="premium">Stockr Premium</B></div>
      <div className="sfoot-col"><h3>Legal</h3><A to="/terms">Terms</A><A to="/privacy">Privacy</A></div></nav></div>
    <div className="sfoot-bot"><span>© 2026 Stockr. Illustrative data. Not investment advice.</span>{!signedIn&&<span className="row" style={{gap:8}}><button type="button" className="btn sm" style={{background:'#fff',color:'#000'}} onClick={onSignup}>Sign up free</button><button type="button" className="btn sm out sfoot-out" onClick={onLogin}>Log in</button></span>}</div></div></footer>}
function LegalPage({doc,setDoc,signedIn,onSignup,onLogin,onApp}){const d=LEGAL[doc];
  useEffect(()=>{window.scrollTo(0,0);const k=e=>{if(e.key==='Escape')setDoc(null)};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[doc]);
  return <div className="legal"><header className="legal-h"><Wordmark size={24}/><span className="sp"/><nav aria-label="Legal pages" className="row" style={{gap:6}}>{[['terms','Terms'],['privacy','Privacy']].map(([k,l])=><a key={k} href={'/'+k} className={'chip'+(doc===k?' on':'')} style={{textDecoration:'none',color:'inherit'}} aria-current={doc===k?'page':undefined} onClick={e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();setDoc(k)}}>{l}</a>)}</nav><button className="btn sm out" onClick={()=>setDoc(null)}>{signedIn?'Back to Stockr':'Back to sign up'}</button></header>
    <main className="legal-b" id="main"><h1>{d.title}</h1><p className="muted">Last updated {LEGAL_UPDATED}</p><p className="legal-intro">{d.intro}</p>
      {d.secs.map(([h,t])=><section key={h}><h2>{h}</h2><p>{t}</p></section>)}
      <p className="muted" style={{fontSize:12,marginTop:32}}>This is a plain-language draft for the Stockr prototype. It is not legal advice and should be reviewed by a lawyer before launch.</p></main><SiteFooter setDoc={setDoc} signedIn={signedIn} onSignup={onSignup} onLogin={onLogin} onApp={onApp}/></div>}
export {LEGAL, LEGAL_UPDATED, LegalPage, SiteFooter};
