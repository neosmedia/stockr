import React,{useState,useEffect,useRef} from 'react';
import {CCY_LIST, CCY_NAME, COMP, DISP, INDICES, SYM, SYMS, UMAP, USERS, fmtIn, useMarkets} from '../data/data';
import {SIM_START, copyText, dir, errMsg, fmt, mny, mnyShort, pct, price, rp, usd} from '../lib/helpers';
import {Avatar, CoLogo, Icon, Loader, P, Wordmark} from './icons';
import {SITE, useS} from '../lib/context';
import {SHIELD} from './shield';
import {AdvertiseForm} from './advertise';
import {CoinIco, Empty, GemIco, Hint, PM_ICON, RedDot} from './ui';
import {CurrencyModal, DailyWheel, GemShopModal} from '../lib/lazy';
import {ShareCardModal} from '../lib/lazy';
import {BellMenu} from './network';
import {CopyTradeForm, ImportTrades, OrderTicket, Premium} from '../lib/lazy';
import {AUTH, SB} from '../lib/auth';
import {REMOTE, ensureCompany, searchSecurities} from '../lib/quotes';
// App frame: sidebar, top bar (market chip, balance, gems, Ask SI), command bar, modals and the trade ticket.
/* =====================================================================
   SETTINGS
   Data-driven: SET describes every section, group and control, and
   <Settings/> renders them. Control types:
     seg    segmented choice (up to 4 options)      sel   dropdown
     tog    on/off switch                           chips multi-select chips
     num    number with unit                        text  text field
     btn    action button                           matrix alert x channel grid
     keys   editable keyboard shortcuts             ref   read-only reference table
     list   rows with an action (devices, brokers)
   p:1 marks Stocker Premium items. Values live in PREFS (kept for the session).
   Modelled on Bloomberg PDF/PRFL defaults, thinkorswim Application Settings,
   TradingView chart settings and typical broker order defaults.
   ===================================================================== */
const PREFS={};
// Section groups for the settings nav, and a one-line description for each section header.
const SGROUPS=[['Account',['general','privacy','security','billing']],['Trading',['trading','risk','markets','charts']],['Workspace',['layout','alerts','agents','keys']],['More',['data','access']]];
const SDESC={general:'Appearance and everyday preferences for your account.',markets:'Choose the exchanges, currencies and data you see.',trading:'Defaults for the order ticket and how orders are confirmed.',risk:'Limits that protect you from oversized or accidental orders.',charts:'Chart types, indicators and how price history is drawn.',layout:'Saved workspaces, watchlists and what opens at start.',alerts:'Choose what Stocker tells you about, and where.',agents:'How the SI agent works for you.',keys:'Keyboard shortcuts and the command bar.',privacy:'What other members can see about you.',security:'Sign-in methods, bot protection and active sessions.',billing:'Your plan, payment method and receipts.',data:'Export your data and manage API access.',access:'Text size, contrast and motion preferences.'};
const SET=[
{id:'general',l:'General',i:'gear',g:[
 {t:'Appearance',r:[
  {k:'ccy',l:'Currency',h:'Show amounts in one currency, or let them follow the market you are viewing. Your account stays in US dollars.',c:'ccy'},
  {k:'theme',l:'Theme',h:'Light, dark, or follow your system',c:'seg',o:['Light','Dark','System'],d:'Light'},
  {k:'density',l:'Density',h:'Compact fits more rows on screen, like a terminal',c:'seg',o:['Comfortable','Compact'],d:'Comfortable'},
  {k:'homeview',l:'Open Home in',h:'Dashboard or the full-screen agent chat',c:'seg',o:['Dashboard','Chat'],d:'Chat'}]},
 {t:'Region and format',r:[
  {k:'lang',l:'Language',c:'sel',o:['English','Deutsch','日本語','Français','Español','中文'],d:'English'},
  {k:'region',l:'Region',h:'Sets default exchanges and news sources',c:'sel',o:['United States','Canada','Germany','United Kingdom','Japan','Hong Kong','Australia'],d:'Canada'},
  {k:'tz',l:'Time zone',h:'Used for quotes, charts and alerts',c:'sel',o:['Exchange local time','My time zone (Vancouver)','UTC'],d:'Exchange local time'},
  {k:'numfmt',l:'Number format',c:'sel',o:['1,234.56','1.234,56','1 234,56'],d:'1,234.56'},
  {k:'datefmt',l:'Date format',c:'sel',o:['Dec 21, 2026','21 Dec 2026','2026-12-21','12/21/2026'],d:'Dec 21, 2026'},
  {k:'ccy',l:'Display currency',h:'Convert portfolio and watchlist values. Quotes keep their listing currency.',c:'sel',o:['Listing currency','USD','EUR','JPY','CAD'],d:'Listing currency'}]}]},

{id:'markets',l:'Markets and data',i:'globe',g:[
 {t:'Coverage',r:[
  {k:'exch',l:'Exchanges',h:'Controls the Markets tabs and search results',c:'chips',o:['NASDAQ','NYSE','XETRA','TSE','LSE','Euronext','HKEX','ASX'],d:['NASDAQ','NYSE','XETRA','TSE']},
  {k:'defex',l:'Default exchange',h:'Like Bloomberg equity exchange defaults: type NVDA without a suffix',c:'sel',o:['NASDAQ','NYSE','XETRA','TSE','LSE'],d:'NASDAQ'},
  {k:'sector',l:'Market sector preference',c:'sel',o:['Equity','Equity + ETF','All asset classes'],d:'Equity'}]},
 {t:'Quotes',r:[
  {k:'quote',l:'Quote delay',h:'Real-time quotes need an exchange data subscription',c:'seg',o:['Delayed 15 min','Real-time'],d:'Delayed 15 min',p:1},
  {k:'ext',l:'Pre-market and after-hours',h:'Show extended-session prices and volume',c:'tog',d:true},
  {k:'overnight',l:'24-hour session',h:'Include overnight trading where the venue offers it',c:'tog',d:false},
  {k:'pxfield',l:'Price shown',c:'seg',o:['Last','Mid','Bid / Ask'],d:'Last'},
  {k:'adj',l:'Adjust history for splits and dividends',c:'tog',d:true},
  {k:'level2',l:'Level 2 market depth',h:'Order book on the Terminal page',c:'tog',d:false,p:1}]},
 {t:'News and research',r:[
  {k:'news',l:'News sources',c:'chips',o:['Newswires','Filings (SEC, EDGAR)','Earnings transcripts','Analyst notes','Community posts'],d:['Newswires','Filings (SEC, EDGAR)','Earnings transcripts']},
  {k:'newsbar',l:'Scrolling news ticker',h:'Headline bar at the bottom of every page',c:'tog',d:false},
  {k:'langnews',l:'Translate foreign-language news',c:'tog',d:true}]}]},

{id:'trading',l:'Trading',i:'trend',g:[
 {t:'Paper money and rewards',r:[
  {k:'paper',l:'Paper money',h:'Trade on the $5,000 play-money account, with leagues, gems and weekly reloads. Turn it off to use real funds only. Real funds need a verified account.',c:'paper'},
  {k:'rstat',l:'Real funds',h:'Where your real-funds account stands. It opens once a brokerage partner is live.',c:'rstat'}]},
 {t:'Feature switches (prototype preview)',r:[
  {k:'fl1',l:'Paper money',h:'Global switch. Off hides play money for everyone.',c:'flag',f:'paper_money'},
  {k:'fl2',l:'Weekly reload',h:'A new $5,000 each week, claimed by hand.',c:'flag',f:'weekly_reload'},
  {k:'fl3',l:'Leagues',h:'League badges, cards and promotions.',c:'flag',f:'leagues'},
  {k:'fl5',l:'Streaks',h:'Daily streak counter and streak badges.',c:'flag',f:'streaks'},
  {k:'fl6',l:'League webhooks',h:'Send league, gem, streak and reload events to webhook endpoints.',c:'flag',f:'league_webhooks'},
  {k:'fl7',l:'Real funds',h:'Real-money trading and funding. Keep off until a brokerage partner is live.',c:'flag',f:'real_funds'}]},
 {t:'Order defaults',r:[
  {k:'acct',l:'Default account',c:'sel',o:['Stocker Cash (USD)','Stocker Cash (EUR)','Paper trading'],d:'Stocker Cash (USD)'},
  {k:'otype',l:'Order type',c:'seg',o:['Market','Limit','Stop','Stop limit'],d:'Market'},
  {k:'tif',l:'Time in force',h:'DAY expires at the close. GTC stays until cancelled.',c:'seg',o:['DAY','GTC','IOC','FOK'],d:'DAY'},
  {k:'qty',l:'Default quantity',c:'num',u:'shares',d:10},
  {k:'amt',l:'Default amount',h:'Used when you trade by dollar value',c:'num',u:'USD',d:1000},
  {k:'frac',l:'Fractional shares',c:'tog',d:true},
  {k:'extord',l:'Allow orders in extended hours',c:'tog',d:false},
  {k:'costbasis',l:'Cost-basis method',h:'Used for realised gains and tax lots',c:'sel',o:['FIFO','LIFO','Average cost','Specific lot'],d:'FIFO'}]},
 {t:'Brackets and exits',r:[
  {k:'tp',l:'Default take profit',h:'Adds a take-profit leg to new orders. 0 means off.',c:'num',u:'%',d:0},
  {k:'sl',l:'Default stop loss',c:'num',u:'%',d:0},
  {k:'trail',l:'Default trailing stop',c:'num',u:'%',d:0},
  {k:'oco',l:'Link exits as one-cancels-other',c:'tog',d:true}]},
 {t:'Confirmation',r:[
  {k:'confirm',l:'Review before sending',h:'Two-step Review then Confirm on every ticket',c:'tog',d:true},
  {k:'oneclick',l:'One-click trading',h:'Skips the ticket from charts and watchlists. Use with risk limits.',c:'tog',d:false,p:1},
  {k:'ordsound',l:'Sound on fill or reject',c:'tog',d:true}]}]},

{id:'risk',l:'Risk controls',i:'shield',g:[
 {t:'Pre-trade guards',r:[
  {k:'maxord',l:'Maximum order value',h:'Orders above this are blocked',c:'num',u:'USD',d:25000},
  {k:'fat',l:'Fat-finger price check',h:'Warn when a limit price is far from the last price',c:'num',u:'% away',d:5},
  {k:'conc',l:'Concentration warning',h:'Warn when one position exceeds this share of your portfolio',c:'num',u:'%',d:30},
  {k:'dup',l:'Block duplicate orders within',c:'num',u:'seconds',d:5},
  {k:'shorts',l:'Short selling and margin',h:'Off until your account is approved',c:'tog',d:false,p:1}]},
 {t:'Account limits',r:[
  {k:'dloss',l:'Daily loss limit',h:'Pause trading for the day after this loss. 0 means no limit.',c:'num',u:'USD',d:0},
  {k:'copycap',l:'Copy-trade allocation cap',h:'Most you can put into copied traders in total',c:'num',u:'USD',d:5000,p:1},
  {k:'kill',l:'Kill switch',h:'Cancel all open orders and pause copy trades now',c:'btn',b:'Cancel all orders',m:'No open orders to cancel'}]}]},

{id:'charts',l:'Charts',i:'pie',g:[
 {t:'Defaults',r:[
  {k:'range',l:'Default range',c:'seg',o:['1D','1M','3M','1Y','5Y'],d:'1Y'},
  {k:'ctype',l:'Chart type',c:'sel',o:['Line','Area','Candles','Bars','Heikin Ashi','Renko'],d:'Line'},
  {k:'scale',l:'Price scale',h:'Percent rebases every line to 0% so companies compare fairly',c:'seg',o:['Linear','Log','Percent'],d:'Percent'},
  {k:'cmp',l:'Compare mode',h:'Overlay a second company on the same chart',c:'tog',d:true},
  {k:'ctz',l:'Chart time zone',c:'sel',o:['Exchange','My time zone','UTC'],d:'Exchange'}]},
 {t:'Indicators',r:[
  {k:'ind',l:'Show by default',c:'chips',o:['Volume','SMA 50','SMA 200','EMA 20','VWAP','Bollinger','RSI','MACD'],d:['Volume']},
  {k:'earnev',l:'Mark earnings, dividends and splits on chart',c:'tog',d:true},
  {k:'newsev',l:'Mark news on chart',c:'tog',d:false}]},
 {t:'Look',r:[
  {k:'crosshair',l:'Crosshair',c:'seg',o:['Off','Cursor','Full'],d:'Full'},
  {k:'grid',l:'Grid lines',c:'tog',d:true},
  {k:'status',l:'Status line values',h:'OHLC, change and volume beside the ticker',c:'tog',d:true},
  {k:'hilo',l:'Show high and low labels',c:'tog',d:true},
  {k:'drawsync',l:'Sync drawings across layouts',c:'tog',d:true,p:1}]}]},

{id:'layout',l:'Layout and watchlists',i:'panel',g:[
 {t:'Workspace',r:[
  {c:'ws'},
  {k:'dockopen',l:'Open the agent dock on Terminal',c:'tog',d:false},
  {k:'link',l:'Link panels by symbol',h:'Changing the company in one panel updates linked panels',c:'tog',d:true},
  {k:'sbcollapse',l:'Collapse the sidebar',c:'tog',d:false}]},
 {t:'Watchlist columns',r:[
  {k:'cols',l:'Columns',c:'chips',o:['Price','Change','Market cap','P/E','Yield','Volume','52-week range','Next earnings','Analyst target','Sparkline'],d:['Price','Change','Market cap','P/E','Sparkline']},
  {k:'wsort',l:'Default sort',c:'sel',o:['Manual','Symbol','Change','Market cap','Volume'],d:'Manual'},
  {k:'wgroup',l:'Group by',c:'sel',o:['None','Exchange','Sector','Currency'],d:'None'},
  {k:'flash',l:'Flash cells when price ticks',c:'tog',d:true}]}]},

{id:'alerts',l:'Alerts and notifications',i:'bell',g:[
 {t:'What to send, and where',r:[
  {c:'matrix',cols:['In app','Push','Email','SMS'],rows:[
   ['Price and % move targets',[1,1,0,0]],['Volume spikes',[1,0,0,0]],['Earnings dates and results',[1,1,1,0]],['Dividend ex-dates',[1,0,1,0]],
   ['News on watched companies',[1,0,0,0]],['Analyst rating and target changes',[1,0,1,0]],['SEC and regulatory filings',[1,0,1,0]],['IPO pricing and listings',[1,1,0,0]],
   ['Copy-trade fills',[1,1,0,0]],['Mentions and replies',[1,0,0,0]],['Agent finished a task',[1,1,0,0]]]}]},
 {t:'Delivery',r:[
  {k:'quiet',l:'Quiet hours',h:'Hold non-urgent alerts overnight',c:'tog',d:true},
  {k:'quietfrom',l:'Quiet hours window',c:'sel',o:['22:00 to 07:00','23:00 to 06:00','00:00 to 08:00'],d:'22:00 to 07:00'},
  {k:'digest',l:'Daily digest',h:'One summary instead of many pings',c:'sel',o:['Off','Before US open','After US close','Both'],d:'Before US open'},
  {k:'asound',l:'Alert sound',c:'tog',d:true},
  {k:'trigger',l:'Alert trigger',h:'Once, once per day, or every time',c:'seg',o:['Once','Daily','Every time'],d:'Once'}]}]},

{id:'agents',l:'Agents',i:'spark',g:[
 {t:'Behaviour',r:[
  {k:'auto',l:'Autonomy',h:'Ask first confirms each step. Read-only agents may fetch and analyse without asking.',c:'seg',o:['Ask first','Read-only auto','Full auto'],d:'Read-only auto'},
  {k:'agtrade',l:'Agents may place trades',h:'Always needs your confirmation, even in Full auto',c:'tog',d:false},
  {k:'cite',l:'Show sources and as-of dates',h:'Every figure carries its source',c:'tog',d:true},
  {k:'verb',l:'Answer length',c:'seg',o:['Brief','Standard','Detailed'],d:'Standard'},
  {k:'out',l:'Reports as',c:'sel',o:['In chat','PDF','Doc','Sheet'],d:'In chat'}]},
 {t:'Sources and memory',r:[
  {k:'src',l:'Sources agents can use',c:'chips',o:['Market data','Filings','Transcripts','News','Community posts','My files','My portfolio'],d:['Market data','Filings','Transcripts','News','My portfolio']},
  {k:'mem',l:'Remember my preferences',h:'Watch themes, risk limits and favourite workflows',c:'tog',d:true},
  {k:'clearmem',l:'Agent memory',c:'btn',b:'Clear memory',m:'Agent memory cleared'}]},
 {t:'Scheduled agents',r:[
  {k:'brief',l:'Morning brief',h:'Overnight moves, earnings today and your watchlist',c:'sel',o:['Off','Weekdays 7:00','Weekdays 8:30'],d:'Weekdays 7:00'},
  {k:'weekly',l:'Weekly portfolio review',c:'sel',o:['Off','Friday after close','Sunday evening'],d:'Friday after close'},
  {k:'earnwatch',l:'Auto due diligence before earnings',h:'Runs 24 hours before a company you hold reports',c:'tog',d:false,p:1}]}]},

{id:'keys',l:'Shortcuts and command bar',i:'keyboard',g:[
 {t:'Command bar',r:[
  {k:'cmdbar',l:'Function codes',h:'In search, type a company then a code, as on Bloomberg. Try NVDA GP, MCD COMP NVDA or PORT.',c:'tog',d:true},
  {k:'cmdkey',l:'Open command bar with',c:'sel',o:['⌘ K','/','Ctrl K'],d:'⌘ K'},
  {c:'ref',cols:['Code','Opens'],rows:[['GP','Price chart'],['DES','Company profile and leadership'],['FA','Financial statements'],['ERN','Earnings history and next date'],['DVD','Dividends'],['ANR','Analyst targets and forecasts'],['COMP','Compare two companies'],['N','News for the company'],['ALRT','Create an alert'],['PORT','Portfolio'],['WL','Watchlist'],['SET','Settings'],['HELP','List all codes']]}]},
 {t:'Keyboard shortcuts',r:[
  {c:'keys',rows:[['Search','⌘ K'],['Ask SI','⌘ J'],['Sell','S'],['Buy','B'],['Add to watchlist','W'],['Toggle chat or dashboard','⌘ \\'],['Next panel','Tab'],['Cancel all orders','⇧ ⌘ X'],['Switch theme','⌥ T']]}]}]},

{id:'privacy',l:'Privacy and social',i:'users',g:[
 {t:'Profile',r:[
  {k:'pub',l:'Public profile',h:'Appear on the leaderboard and let others copy you',c:'tog',d:true,me:'pub'},
  {k:'showhold',l:'Show holdings',c:'seg',o:['Public','Followers','Private'],d:'Followers'},
  {k:'showret',l:'Show returns',c:'seg',o:['Public','Followers','Private'],d:'Public'},
  {k:'lb',l:'List me on the Top 100 leaderboard',c:'tog',d:true},
  {k:'allowcopy',l:'Allow others to copy my trades',h:'Followers copy fills after a delay you choose',c:'tog',d:false,p:1},
  {k:'copydelay',l:'Copy delay',c:'sel',o:['None','15 minutes','1 hour','End of day'],d:'15 minutes'}]},
 {t:'Community',r:[
  {k:'mention',l:'Who can @mention me',c:'seg',o:['Everyone','Followers','Nobody'],d:'Everyone'},
  {k:'dm',l:'Who can message me',c:'seg',o:['Everyone','Followers','Nobody'],d:'Followers'},
  {k:'blocked',l:'Blocked users',c:'btn',b:'Manage (0)',m:'You have not blocked anyone'}]},
 {t:'Ads and data',r:[
  {k:'adper',l:'Personalised sponsored content',h:'Uses companies you follow. Never uses your balances or orders.',c:'tog',d:false},
  {k:'analytics',l:'Share usage analytics',c:'tog',d:true}]}]},

{id:'security',l:'Security and account',i:'lock',g:[
 {t:'Sign in',r:[
  {c:'prov',rows:[['mail','Email','One-time code to tyler@example.com','Enabled','Email sign-in is on'],['G','Google','Sign in with your Google account','Enabled','Google is connected'],['GH','GitHub','Sign in with your GitHub account','Enabled','GitHub is available'],['X','X (Twitter)','Sign in with your X account','Enabled','X is available'],['A','Apple','Coming soon','Disabled','Coming soon'],['key','Passkeys','Use Face ID, Touch ID or a security key','Beta','Coming soon']]},
  {k:'2fa',l:'Two-factor authentication',h:'Required for trading and withdrawals',c:'tog',d:true},
  {k:'loginalert',l:'Alert me about new sign-ins',c:'tog',d:true}]},
 {t:'Bot protection',r:[
  {k:'human',l:'Human verification',h:'Checked at sign-up and re-checked on unusual activity',c:'btn',b:'Verified',m:'You are verified as a human'},
  {k:'limits',l:'Rate limits',h:'Orders, chat and code requests are throttled to stop scripts',c:'text',d:'10 orders and 12 chats a minute'},
  {k:'flags',l:'Spam and bot reports',h:'Reported accounts are hidden from the leaderboard while under review',c:'btn',b:'How it works',m:'Reports go to a moderator queue (prototype)'}]},
 {t:'Sessions',r:[
  {c:'list',rows:[['MacBook Pro · Vancouver','This device','Current'],['iPhone · Vancouver','Active 2 hours ago','Sign out'],['Chrome · Frankfurt','Active 3 days ago','Sign out']]},
  {k:'timeout',l:'Sign out after inactivity',c:'sel',o:['15 minutes','1 hour','8 hours','Never'],d:'1 hour'},
  {k:'ipallow',l:'Restrict sign-in to trusted IPs',c:'tog',d:false,p:1}]}]},

{id:'billing',l:'Billing and Premium',i:'card',g:[
 {t:'Plan',r:[{c:'plan'}]},
 {t:'Payment',r:[
  {k:'card',l:'Payment method',h:'No card on file',c:'btn',b:'Add card',m:'Coming soon'},
  {k:'inv',l:'Invoices',c:'btn',b:'Download all',m:'No invoices yet'},
  {k:'tax',l:'Tax residency',c:'sel',o:['Canada','United States','Germany','United Kingdom','Japan'],d:'Canada'}]}]},

{id:'data',l:'Data and API',i:'download',g:[
 {t:'Export',r:[
  {k:'ex1',l:'Trades',h:'All orders and fills',c:'btn',b:'Export CSV',m:'Trades exported'},
  {k:'ex2',l:'Holdings and tax lots',c:'btn',b:'Export CSV',m:'Holdings exported'},
  {k:'ex3',l:'Watchlists and alerts',c:'btn',b:'Export JSON',m:'Watchlists exported'}]},
 {t:'Connected partners',r:[
  {c:'list',rows:[['Brokerage link','Not connected','Connect'],['Bank account','Not connected','Connect'],['Tax software','Not connected','Connect']]}]},
 {t:'Developers',r:[
  {k:'api',l:'API keys',h:'Read-only quotes and portfolio. Orders need Premium.',c:'btn',b:'Create key',m:'Coming soon',p:1},
  {k:'hook',l:'Webhooks for alerts',h:'POST to your URL when an alert fires',c:'text',d:'',ph:'https://',p:1}]},
 {t:'Danger zone',r:[
  {k:'del',l:'Delete account',h:'Removes your profile, Stocker ID and community posts',c:'btn',b:'Delete account',m:'Account deletion is not available yet',danger:1}]}]},

{id:'access',l:'Accessibility',i:'eye',g:[
 {t:'Display',r:[
  {k:'palette',l:'Up and down colours',h:'Colour-blind safe uses blue and orange instead of green and red',c:'seg',o:['Green / red','Colour-blind safe'],d:'Green / red'},
  {k:'fs',l:'Text size',c:'seg',o:['Small','Default','Large'],d:'Default'},
  {k:'contrast',l:'High contrast',c:'tog',d:false},
  {k:'motion',l:'Reduce motion',h:'Turns off hover lifts, pops and page transitions',c:'tog',d:false}]},
 {t:'Assistive tech',r:[
  {k:'sr',l:'Describe charts in text',h:'Adds a summary of each chart for screen readers',c:'tog',d:true},
  {k:'focus',l:'Always show focus rings',c:'tog',d:true}]}]}
];

/* Apply the preferences that visibly change the prototype. Others are stored only. */
function applyPref(k,v,S){const el=document.documentElement;
  if(k==='theme')S.setTheme(v==='System'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):v.toLowerCase());
  if(k==='density')el.dataset.density=v==='Compact'?'compact':'';
  if(k==='palette')el.dataset.palette=v==='Colour-blind safe'?'cb':'';
  if(k==='fs')el.dataset.fs=v.toLowerCase();
  if(k==='contrast')el.dataset.contrast=v?'high':'';
  if(k==='motion')el.dataset.motion=v?'reduce':'';
  if(k==='sbcollapse')S.setCollapsed(!!v);
  if(k==='pub'){S.setMe({...S.me,pub:!!v});AUTH.live&&AUTH.save(null,{pub:!!v})}
}

/* A shortcut you can re-record: click it, then press the new keys. */
function KeyCap({id,def}){const [rec,setRec]=useState(false);const [v,setV]=useState(PREFS[id]||def);
  const onKey=e=>{e.preventDefault();if(e.key==='Escape'){setRec(false);return}if(['Meta','Control','Alt','Shift'].includes(e.key))return;
    const c=(e.metaKey?'⌘ ':'')+(e.ctrlKey?'Ctrl ':'')+(e.altKey?'⌥ ':'')+(e.shiftKey?'⇧ ':'')+(e.key.length===1?e.key.toUpperCase():e.key);PREFS[id]=c;setV(c);setRec(false)};
  return <button className={'kbd'+(rec?' rec':'')} onClick={()=>setRec(true)} onKeyDown={rec?onKey:undefined} onBlur={()=>setRec(false)} aria-label={'Shortcut '+v+'. Click to change'}>{rec?'Press keys':v}</button>}

function Settings(){const S=useS();const {me,premium,openPremium,theme,toast,go}=S;
  const [sec,setSec]=useState(S.route.sec||'general');useEffect(()=>{if(S.route.sec)setSec(S.route.sec)},[S.route]);   // ALRT and other deep links choose the section
  const [q,setQ]=useState('');const [,bump]=useState(0);const [saved,setSaved]=useState(false);const tm=useRef(null);
  const val=it=>it.k==='theme'&&PREFS.theme===undefined?(theme==='dark'?'Dark':'Light'):it.me?!!me[it.me]:PREFS[it.k]!==undefined?PREFS[it.k]:it.d;
  /* every change is saved immediately, so show a quiet confirmation instead of a Save button */
  const set=(it,v)=>{PREFS[it.k]=v;applyPref(it.k,v,S);bump(n=>n+1);setSaved(true);clearTimeout(tm.current);tm.current=setTimeout(()=>setSaved(false),1600)};
  const gate=it=>it.p&&!premium;
  const lock=it=>gate(it)&&<button className="tag inv dia" onClick={()=>openPremium('settings')} title="Needs Stocker Premium"><Icon n="lock" s={11}/>Premium</button>;
  const ctl=it=>{const v=val(it),dis=gate(it);
    if(it.c==='ccy')return <select className="in" style={{width:210,height:38}} aria-label="Currency" value={S.ccyMode} onChange={e=>{S.setCcyMode(e.target.value);setSaved(true);clearTimeout(tm.current);tm.current=setTimeout(()=>setSaved(false),1600)}}><option value="auto">Follow the market</option>{CCY_LIST.map(k=><option key={k} value={k}>{k} · {CCY_NAME[k]}</option>)}</select>;
    if(it.c==='paper')return <button className={'switch'+(S.paper?' on':'')} role="switch" aria-checked={!!S.paper} aria-label="Paper money" onClick={()=>S.setPaperMoney(!S.paper)}><i/></button>;
    if(it.c==='flag')return <button className={'switch'+(S.flags[it.f]?' on':'')} role="switch" aria-checked={!!S.flags[it.f]} aria-label={it.l} onClick={()=>S.setFlag(it.f,!S.flags[it.f])}><i/></button>;
    if(it.c==='rstat')return <div className="seg" role="group" aria-label="Real funds status">{[['none','Not started'],['waitlist','Waitlist'],['kyc','Verifying'],['active','Active']].map(([k,l])=><button key={k} className={S.realStatus===k?'on':''} aria-pressed={S.realStatus===k} onClick={()=>S.setRealStatus(k)}>{l}</button>)}</div>;
    if(it.c==='tog')return <button className={'switch'+(v?' on':'')} role="switch" aria-checked={!!v} aria-label={it.l} disabled={dis} onClick={()=>set(it,!v)}><i/></button>;
    if(it.c==='seg')return <div className="seg" role="radiogroup" aria-label={it.l}>{it.o.map(o=><button key={o} role="radio" aria-checked={v===o} className={v===o?'on':''} disabled={dis} onClick={()=>set(it,o)}>{o}</button>)}</div>;
    if(it.c==='sel')return <select className="in" style={{width:210,height:38}} aria-label={it.l} value={v} disabled={dis} onChange={e=>set(it,e.target.value)}>{it.o.map(o=><option key={o}>{o}</option>)}</select>;
    if(it.c==='chips')return <div className="row wrap" style={{justifyContent:'flex-end',maxWidth:440}}>{it.o.map(o=>{const on=v.includes(o);return <button key={o} className={'chip'+(on?' on':'')} aria-pressed={on} disabled={dis} onClick={()=>set(it,on?v.filter(x=>x!==o):[...v,o])}>{on&&<Icon n="check" s={12}/>}{o}</button>})}</div>;
    if(it.c==='num')return <div className="row" style={{gap:8}}><input className="in num" type="number" min="0" style={{width:110,height:38,textAlign:'right'}} aria-label={it.l} value={v} disabled={dis} onChange={e=>set(it,Math.max(0,+e.target.value))}/><span className="muted" style={{fontSize:13,minWidth:52}}>{it.u}</span></div>;
    if(it.c==='text')return <input className="in" style={{width:260,height:38}} aria-label={it.l} placeholder={it.ph||''} value={v} disabled={dis} onChange={e=>set(it,e.target.value)}/>;
    if(it.c==='btn')return <button className={'btn sm '+(it.danger?'out danger':'out')} disabled={dis} onClick={()=>{toast(it.m);setSaved(false)}}>{it.b}</button>;
    return null};
  const block=it=>{
    if(it.c==='matrix')return <div className="scroll"><table className="tbl mx"><thead><tr><th style={{textAlign:'left'}}>Alert</th>{it.cols.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{it.rows.map(([n,d])=><tr key={n}><td style={{textAlign:'left',fontWeight:600}}>{n}</td>{it.cols.map((c,j)=>{const id='al.'+n+'.'+j;const on=PREFS[id]!==undefined?PREFS[id]:!!d[j];return <td key={c}><button className={'switch sm'+(on?' on':'')} role="switch" aria-checked={on} aria-label={n+' by '+c} onClick={()=>set({k:id},!on)}><i/></button></td>})}</tr>)}</tbody></table></div>;
    if(it.c==='ref')return <table className="tbl ref"><thead><tr>{it.cols.map(c=><th key={c} style={{textAlign:'left'}}>{c}</th>)}</tr></thead><tbody>{it.rows.map(([a,b])=><tr key={a}><td style={{textAlign:'left'}}><span className="kbd">{a}</span></td><td style={{textAlign:'left'}}>{b}</td></tr>)}</tbody></table>;
    if(it.c==='keys')return <table className="tbl ref"><tbody>{it.rows.map(([a,k])=><tr key={a}><td style={{textAlign:'left',fontWeight:600}}>{a}</td><td><KeyCap id={'hk.'+a} def={k}/></td></tr>)}<tr><td colSpan={2} style={{textAlign:'right',borderBottom:0}}><button className="btn sm out" onClick={()=>{Object.keys(PREFS).filter(x=>x.startsWith('hk.')).forEach(x=>delete PREFS[x]);bump(n=>n+1);toast('Shortcuts reset')}}>Reset to defaults</button></td></tr></tbody></table>;
    if(it.c==='list')return <div>{it.rows.map(([a,b,c])=><div key={a} className="srow"><div className="sp"><b>{a}</b><div className="hint">{b}</div></div>{c==='Current'?<span className="tag pos">{c}</span>:<button className="btn sm out" onClick={()=>toast(c==='Sign out'?'Signed out of '+a:'Coming soon')}>{c}</button>}</div>)}</div>;
    if(it.c==='prov')return <div className="prov">{it.rows.map(([ic,n,d,st,m])=><button key={n} className="prow" onClick={()=>toast(m)}><span className="ptile" aria-hidden="true">{P[ic]?<Icon n={ic} s={18}/>:ic}</span><span className="sp"><b>{n}</b><span className="hint">{d}</span></span><span className={'spill '+st.toLowerCase()}>{st}</span><Icon n="right" s={16}/></button>)}</div>;
    if(it.c==='ws')return <Workspaces/>;
    if(it.c==='plan')return <div className="row wrap" style={{gap:16,padding:'6px 0'}}><div className="sp"><b style={{fontSize:16}}>{premium?'Stocker Premium':'Stocker Free'}</b><div className="hint">{premium?'Founders, connected partners, copy trades and VIP. Trial ends Jan 4, 2027.':'Upgrade for real-time data, copy trades, connected partners and VIP events.'}</div></div>{premium?<button className="btn out sm" onClick={()=>toast('Plan changes are coming soon')}>Manage plan</button>:<button className="btn pri sm" onClick={()=>openPremium('settings')}>Try Premium free</button>}</div>;
    return null};
  const ql=q.trim().toLowerCase();
  const match=it=>!ql||[it.l,it.h,it.b,...(it.o||[]),...(it.rows||[]).flat(2).filter(x=>typeof x==='string')].some(x=>x&&String(x).toLowerCase().includes(ql));
  const secs=(ql?SET:SET.filter(s=>s.id===sec)).map(s=>({...s,g:s.g.map(g=>({...g,r:g.r.filter(match)})).filter(g=>g.r.length)})).filter(s=>s.g.length);
  return <div className="in-page"><div className="row wrap"><div className="col" style={{gap:2}}><h1>Settings</h1><p className="muted" style={{fontSize:14}}>Your account, trading defaults and workspace.</p></div><span className={'savedtag'+(saved?' on':'')} role="status" aria-live="polite"><Icon n="check" s={13}/>Saved</span><span className="sp"/>
      <div className="searchbox"><Icon n="search" s={16}/><input aria-label="Search settings" placeholder="Search settings" value={q} onChange={e=>setQ(e.target.value)}/>{q&&<button className="ib sm" aria-label="Clear" onClick={()=>setQ('')}><Icon n="x" s={14}/></button>}</div></div>
    <div className="set">
      <nav className="setnav" aria-label="Settings sections">{SGROUPS.map(([gl,ids])=><div key={gl} className="ngrp"><div className="nlbl">{gl}</div>{ids.map(id=>{const s=SET.find(x=>x.id===id);return <button key={id} className={!ql&&sec===id?'on':''} aria-current={!ql&&sec===id?'page':undefined} onClick={()=>{setSec(id);setQ('')}}><Icon n={s.i} s={17}/><span>{s.l}</span></button>})}</div>)}</nav>
      <div className="col" style={{gap:24,minWidth:0}}>
        {!secs.length&&<Empty icon="search" title={'No settings match "'+q+'"'} text="Try a broader word like order, alert, chart or privacy." action="Clear search" onAction={()=>setQ('')}/>}
        {secs.map(s=><div key={s.id} className="col" style={{gap:16}}>{ql&&<h2 className="muted" style={{fontSize:13,textTransform:'uppercase',letterSpacing:'.06em'}}>{s.l}</h2>}{!ql&&<div className="shead"><h2>{s.l}</h2><p className="muted">{SDESC[s.id]}</p></div>}
          {s.g.map(g=><section key={g.t} className="sgroup"><h3>{g.t}</h3><div className="card setcard">{g.r.map((it,i)=>it.k||it.c==='btn'?<div key={it.k||i} className="srow"><div className="sp"><div className="row" style={{gap:8}}><b>{it.l}</b>{lock(it)}</div>{it.h&&<div className="hint">{it.h}</div>}</div>{ctl(it)}</div>:<div key={i}>{block(it)}</div>)}</div></section>)}</div>)}
      </div></div></div>}

/* =====================================================================
   SCREEN JUMPER ("Screens" button, bottom left)
   A prototype aid: one click to any key screen from the design boards, in any order.
   Each item mirrors a board in the Stocker design canvas.
   ===================================================================== */
const JUMPS=[
 ['Onboarding',[['Log in',S=>S.jumpOnb('login')],['1 Sign up (with human check)',S=>S.jumpOnb(0)],['1b One-time code',S=>S.jumpOnb('otp')],['1c One-time code: wrong code error',S=>S.jumpOnb('otp-err')],['1d Check your email (magic link)',S=>S.jumpOnb('link')],['2 Profile and Stocker ID',S=>S.jumpOnb(1)],['3 Interests',S=>S.jumpOnb(2)],['4 Plan',S=>S.jumpOnb(3)],['5 Choose agent workflows',S=>S.jumpOnb(4)],['Legal: Terms of Use',S=>S.openLegal('terms')],['Legal: Privacy Policy',S=>S.openLegal('privacy')],['Advertise: add your company',S=>S.setModal({t:'advertise'})]]],
 ['Home and agent',[['Home: Chat view',S=>{S.setMsgs([]);S.go('home')}],['Home: Dashboard view',S=>{S.go('home');S.setMode('panel')}],['Agent chat: compare two companies',S=>{S.setMsgs([]);S.go('home');setTimeout(()=>S.send('Compare NVDA and MCD on one chart'),60)}],['Agent: market wrap',S=>{S.setMsgs([]);S.go('home');setTimeout(()=>S.send('How is the market today?'),60)}],['Agent: desk read on a setup',S=>{S.setMsgs([]);S.go('home');setTimeout(()=>S.send('Should I buy AMD?'),60)}],['Agent: levels and trend',S=>{S.setMsgs([]);S.go('home');setTimeout(()=>S.send('Show me the levels on NVDA'),60)}],['Agent: size a trade',S=>{S.setMsgs([]);S.go('home');setTimeout(()=>S.send('How should I size a trade on MU?'),60)}],['Agent: valuation vs sector',S=>{S.setMsgs([]);S.go('home');setTimeout(()=>S.send('Is NVDA expensive against its sector?'),60)}]]],
 ['Terminal',[['Compare two companies and trade',S=>S.go('terminal',{sym:'MCD',cmp:'NVDA'})],['Marketplace: order book and orders',S=>S.go('terminal',{sym:'NVDA',tab:'Orders'})],['Recent IPO with price targets',S=>S.go('terminal',{sym:'ANT',tab:'Forecast'})]]],
 ['Markets and portfolio',[['Markets',S=>S.go('markets')],['Watchlist',S=>S.go('watchlist')],['Portfolio',S=>S.go('portfolio')],['Portfolio: import trades',S=>{S.go('portfolio');setTimeout(()=>S.setModal({t:'import'}),80)}],['Trending',S=>S.go('trending')],['Trade ticket (quick % and planned stop)',S=>{S.go('terminal',{sym:'NVDA'});S.openTrade('NVDA','buy')}],['Markets: sortable columns',S=>S.go('markets')],['Top performers',S=>S.go('markets',{sub:'Top performers'})],['Good buys (screens)',S=>S.go('markets',{sub:'Top performers'})],['Startups',S=>S.go('markets',{sub:'Startups'})]]],
 ['Community',[['Hub: Feed',S=>S.go('hub',{tab:'Feed'})],['Hub: Leaderboard and copy trades',S=>S.go('hub',{tab:'Leaderboard'})],['Profile',S=>S.openProfile('alpha_ren')],['Profile: Tyler, Platinum (history and winning trades)',S=>S.openProfile('tyler_ltd')],['Stocker Premium',S=>{S.go('markets');S.openPremium('Menu')}]]],
 ['Settings',[['Trading defaults',S=>S.go('settings',{sec:'trading'})],['Alerts and notifications',S=>S.go('settings',{sec:'alerts'})],['Charts and indicators',S=>S.go('settings',{sec:'charts'})],['Saved workspaces',S=>S.go('settings',{sec:'layout'})],['Command bar and shortcuts',S=>S.go('settings',{sec:'keys'})],['Security and bot protection',S=>S.go('settings',{sec:'security'})],['Billing and Premium',S=>S.go('settings',{sec:'billing'})]]],
 ['Look',[['Light mode',S=>S.setTheme('light')],['Dark mode',S=>S.setTheme('dark')]]]];
function ScreensMenu(){const S=useS();const [open,setOpen]=useState(false);const [hidden,setHidden]=useState(false);
  useEffect(()=>{if(!open)return;const k=e=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[open]);
  if(hidden)return null;
  return <div className="jump">{open&&<div className="jumppop" role="menu" aria-label="Jump to a screen">
      <div className="row" style={{padding:'4px 4px 8px'}}><b className="sp">Jump to a screen</b><button className="ib sm" aria-label="Hide this menu" title="Hide this menu" onClick={()=>setHidden(true)}><Icon n="eye" s={15}/></button><button className="ib sm" aria-label="Close" onClick={()=>setOpen(false)}><Icon n="x" s={15}/></button></div>
      <div className="jumpscroll">{JUMPS.map(([g,items])=><div key={g}><div className="jgh">{g}</div>{items.map(([l,fn])=><button key={l} role="menuitem" className="jitem" onClick={()=>{fn(S);setOpen(false)}}>{l}<Icon n="right" s={14}/></button>)}</div>)}</div></div>}
    <button className="jumpbtn" aria-label="Screens" title="Screens" aria-expanded={open} onClick={()=>setOpen(!open)}><Icon n="panel" s={15}/><span className="jlbl">Screens</span></button></div>}

/* =====================================================================
   SAVED WORKSPACES (Settings, Layout and watchlists)
   A workspace remembers a page and its layout. Open, rename, duplicate, delete, choose the one that opens at start.
   ===================================================================== */
const WS0=[
 {id:1,name:'Morning scan',desc:'Watchlist, overnight movers, headlines and the agent dock',p:[[4,6,44,56],[52,6,44,26],[52,36,44,26],[4,66,92,28]],tags:['Watchlist','Movers','News','Agent'],key:'⌘ 1',to:{page:'watchlist'}},
 {id:2,name:'Earnings week',desc:'Compare chart, last earnings, analyst targets and financials',p:[[4,6,60,50],[68,6,28,50],[4,60,46,34],[54,60,42,34]],tags:['Compare','Targets','Financials'],key:'⌘ 2',to:{page:'terminal',sym:'NVDA',cmp:'MCD'}},
 {id:3,name:'Global overnight',desc:'Tokyo, Frankfurt and Hong Kong boards with FX and futures',p:[[4,6,30,88],[38,6,28,88],[70,6,26,40],[70,50,26,44]],tags:['Nikkei','DAX','Hang Seng','FX'],key:'⌘ 3',to:{page:'markets',sub:'Stocks'}},
 {id:4,name:'Last used',desc:'Restored automatically from your previous session',p:[[4,6,92,56],[4,66,44,28],[52,66,44,28]],tags:['Terminal','Portfolio','Agent'],key:'',to:{page:'terminal',sym:'MCD'}}];
const up=t=>t.charAt(0).toUpperCase()+t.slice(1);   // capitalise a page name (cap() is the market-cap formatter)
function Workspaces(){const S=useS();const [,bump]=useState(0);const [edit,setEdit]=useState(null);const [nm,setNm]=useState('');const [newName,setNewName]=useState('');
  const list=PREFS.ws||(PREFS.ws=WS0.map(x=>({...x})));const start=PREFS.wsStart||1;
  const put=l=>{PREFS.ws=l;bump(n=>n+1)};
  const thumb=p=><span className="wsthumb" aria-hidden="true">{p.map((r,i)=><span key={i} style={{left:r[0]+'%',top:r[1]+'%',width:r[2]+'%',height:r[3]+'%',background:i?'var(--bg)':'var(--bg3)'}}/>)}</span>;
  const open=w=>{S.toast('Opened '+w.name);S.go(w.to.page,w.to)};
  const dup=w=>put([...list,{...w,id:Date.now(),name:w.name+' copy',key:''}]);
  const del=w=>{if(w.id===start){S.toast('Pick another layout first');return}put(list.filter(x=>x.id!==w.id));S.toast('Deleted '+w.name)};
  const commit=w=>{if(nm.trim())put(list.map(x=>x.id===w.id?{...x,name:nm.trim()}:x));setEdit(null)};
  const save=()=>{const n=newName.trim()||'Workspace '+(list.length+1);put([...list,{id:Date.now(),name:n,desc:'Saved from '+up(S.route.page),p:[[4,6,92,56],[4,66,44,28],[52,66,44,28]],tags:[up(S.route.page)],key:'',to:{...S.route}}]);setNewName('');S.toast('Saved workspace "'+n+'"')};
  return <div className="col" style={{gap:10,padding:'10px 0 6px'}}>
    {list.map(w=><div key={w.id} className="wscard">{thumb(w.p)}
      <div className="sp" style={{minWidth:0}}><div className="row" style={{gap:8}}>{edit===w.id?<input className="in" autoFocus aria-label="Workspace name" style={{height:34,width:200}} value={nm} onChange={e=>setNm(e.target.value)} onBlur={()=>commit(w)} onKeyDown={e=>{if(e.key==='Enter')commit(w);if(e.key==='Escape')setEdit(null)}}/>:<b style={{fontSize:15}}>{w.name}</b>}{w.id===start&&<span className="tag pos">Opens at start</span>}</div>
        <div className="hint">{w.desc}</div><div className="row wrap" style={{gap:6,marginTop:8}}>{w.tags.map(t=><span key={t} className="tag">{t}</span>)}</div></div>
      <div className="col" style={{alignItems:'flex-end',gap:8}}><span className="mono muted" style={{fontSize:12}}>{w.key}</span>
        <div className="row" style={{gap:6}}><button className="btn sm pri" onClick={()=>open(w)}>Open</button><button className="btn sm out" onClick={()=>{setEdit(w.id);setNm(w.name)}}>Rename</button><button className="btn sm out" onClick={()=>dup(w)}>Duplicate</button></div>
        <div className="row" style={{gap:12,fontSize:12}}>{w.id!==start&&<button className="link" onClick={()=>{PREFS.wsStart=w.id;bump(n=>n+1);S.toast(w.name+' will open at start')}}>Open at start</button>}<button className="link neg" onClick={()=>del(w)}>Delete</button></div></div></div>)}
    <div className="row wrap" style={{gap:10,paddingTop:8}}><input className="in" style={{maxWidth:260,height:38}} aria-label="New workspace name" placeholder="Name this layout" value={newName} onChange={e=>setNewName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')save()}}/><button className="btn sm pri" onClick={save}><Icon n="plus" s={14}/>Save current layout</button><span className="muted" style={{fontSize:12}}>Saves the page you are on now</span></div></div>}

const SUPPORT_FAQ=[
[
"What is Stocker?",
"Stocker is a 24-hour markets terminal. You can research companies with the AI agent, compare them on one chart, follow other traders and practice trading with $5,000 of play money. Real-money trading is not open yet, and you can join the waitlist from Portfolio."
],
[
"Is the money real?",
"No. Everything in Stocker right now is play money. Play money, paper cash, gems, leagues and ranks have no cash value and can't be sold, transferred or redeemed."
],
[
"How does the weekly reload work?",
"Weeks run Friday to Thursday and reset Friday at 00:00 UTC. When a new week starts, a Claim button appears on your profile and Portfolio. Claim it to load a fresh $5,000. Your old cash balance and open positions reset. Your gems, league and trade history stay."
],
[
"Do my gems reset?",
"No. Gems carry over from week to week and are never part of the weekly reset. Only your cash balance and open positions reset."
],
[
"How do I earn gems?",
"You earn gems from the daily bonus spin, from moving up a league, from streaks and from referrals. You can spend them in the Store to top up your paper cash."
],
[
"How does the daily spin work?",
"You can spin once every 24 hours, counted from your last claim, not from midnight. The Store shows a countdown to your next spin. The wheel has 10 segments from 1 to 10 gems with equal odds, and the result is decided on the server."
],
[
"What is paper cash and how do I buy it?",
"Paper cash is extra play money you buy with gems in the Store. It goes straight onto your balance and raises how many trades you can open. Your return is still measured against the starting $5,000, so it doesn't inflate your rank."
],
[
"How do leagues and the leaderboard work?",
"Your return comes from the trades you close, measured against the starting $5,000. That return sets your league. The leaderboard ranks everyone by return, and ties are broken by gems."
],
[
"What is the Weekly Paper Trading Challenge?",
"A free weekly challenge that runs Friday to Thursday. You and the eight Stocker AI agents all start from $5,000 in play money, and your score is the return on trades you close during the week. Week 1 opened Friday, January 1, 2027."
],
[
"How do copy trades work?",
"Open a trader's profile and choose to copy them. Their trades are mirrored into your practice account with play money. Copies end with the old balance when a new week starts."
],
[
"How do I set a price alert?",
"Open a company page and use the alert button to set a price level. You get a notification when the price crosses it. You can review and remove alerts from your alerts list."
],
[
"Are the prices live?",
"Prices in Stocker are illustrative and can be delayed or out of date, so please don't use them for real trading. Nothing in Stocker is investment advice."
],
[
"What is Premium?",
"Premium adds extra features such as Founders, Connected partners, Copy trades and VIP. Open Premium from the menu to see what each one includes and the current price."
],
[
"How do I sign in or change how I sign in?",
"You can sign up free with Google, GitHub, X or email. Each account gets a unique Stocker ID, which you can copy from your profile."
],
[
"How do I change my currency?",
"Open Settings and choose Currency, or use the Currency item in the profile menu. You can show prices in another currency without changing your practice account."
],
[
"How do I share my results?",
"Open your profile and choose Share my card. You can pick profile, trade or challenge cards, in dark or light, and copy your profile link."
],
[
"How do I delete my account or export my data?",
"Email privacy@stockerup.com from the address on your account and we'll export or delete your data."
],
[
"How do I contact the team?",
"Use this chat to send a message to the team, or email hello@stockerup.com."
]
];

function supTokens(t){return String(t).toLowerCase().replace(/[^a-z0-9$ ]+/g,' ').split(/\s+/).filter(w=>w.length>2&&!['the','and','for','how','what','does','can','you','with','this','that','are','is','my','not','why','your','have','has','when','from','about','please','help','need','want'].includes(w))}
// Demo-mode support agent: answers from the FAQ by word overlap. In live mode the support-chat Edge Function does this with a real model.
function supportLocal(text,kind,turn,page){
  const q=supTokens(text);let best=null,bs=0;
  for(const [fq,fa] of SUPPORT_FAQ){const ft=new Set(supTokens(fq+' '+fa));const fqt=new Set(supTokens(fq));let sc=0;for(const w of q){if(fqt.has(w))sc+=2;else if(ft.has(w))sc+=1}if(sc>bs){bs=sc;best=fa}}
  if(kind==='bug'){
    if(turn===0)return {text:'Thanks for flagging that, and sorry about the hassle. What did you expect to happen instead?'};
    if(turn===1)return {text:'Got it. Is this on your phone or a computer, and does it happen every time? I can already see you were on the '+(page||'home')+' page.'};
    return {text:'That helps a lot, thank you. I have put it all together for the team. Tap Send to the team and we will look into it.',ticket:{kind:'bug'}};
  }
  if(bs>=2)return {text:best+' Does that answer it?'};
  if(turn===0)return {text:'I want to get this right. Could you tell me a bit more about what you are trying to do?'};
  return {text:'I am not sure I have the answer for that one. I can pass it to the team with our chat attached, and they will email you back.',ticket:{kind:'support'}};
}
function SupportChat({kind,close}){const S=useS();const first=kind==='bug'?'Hi, this is Sam from Stocker support. What went wrong?':'Hi, this is Sam from Stocker support. What can I help with?';
  const [msgs,setMsgs]=useState([{r:'a',t:first}]);const [txt,setTxt]=useState('');const [typing,setTyping]=useState(false);const [ticket,setTicket]=useState(null);const [sent,setSent]=useState(false);const [err,setErr]=useState('');const [busy,setBusy]=useState(false);const end=useRef(null);
  useEffect(()=>{setMsgs([{r:'a',t:first}]);setTicket(null);setSent(false);setErr('')},[kind]);
  useEffect(()=>{if(end.current&&end.current.scrollIntoView)end.current.scrollIntoView({block:'end'})},[msgs,typing,ticket]);
  const turn=msgs.filter(m=>m.r==='u').length;
  const ask=async()=>{const t=txt.trim();if(!t||typing)return;const lim=SHIELD.rate('support',14,60000);if(!lim.ok){setErr('Slow down a little. Try again in '+lim.wait+'s.');return}
    setErr('');setTxt('');const hist=[...msgs,{r:'u',t}];setMsgs(hist);setTyping(true);const t0=Date.now();
    let r=null;if(AUTH.live)r=await Promise.race([AUTH.support({kind,page:S.route.page||'',history:hist.map(m=>({role:m.r==='u'?'user':'assistant',text:m.t}))}),new Promise(x=>setTimeout(()=>x(null),15000))]).catch(()=>null);
    if(!r)r=supportLocal(t,kind,turn,S.route.page);
    const wait=Math.max(0,Math.min(2600,700+r.text.length*14)-(Date.now()-t0));
    setTimeout(()=>{setTyping(false);setMsgs(m=>[...m,{r:'a',t:r.text}]);if(r.ticket)setTicket(r.ticket)},wait)};
  const sendTeam=async()=>{const users=msgs.filter(m=>m.r==='u');if(!users.length||busy)return;const lim=SHIELD.rate('feedback',5,3600000);if(!lim.ok){setErr('You have sent several messages. Try again in '+Math.ceil(lim.wait/60)+' minutes.');return}
    setBusy(true);setErr('');const summary=((ticket&&ticket.summary)||users.map(m=>m.t).join(' / ')).slice(0,1900);const transcript=msgs.map(m=>(m.r==='u'?'You: ':'Sam: ')+m.t).join('\n').slice(0,7900);
    if(AUTH.live){try{const {error}=await SB.from('feedback').insert({kind:kind==='bug'?'bug':'support',message:summary,transcript,page:S.route.page||'',ua:String(navigator.userAgent||'').slice(0,200)});if(error){setBusy(false);setErr(errMsg(error.message)||'We could not send this. Try again.');return}}catch(e){setBusy(false);setErr('We could not send this. Check your connection and try again.');return}}
    setBusy(false);setSent(true)};
  if(sent)return <div className="col" style={{gap:14,alignItems:'flex-start'}}><p><b>Sent to the team.</b></p><p className="muted">We have your chat and the page you were on. If we need more, we will email you at the address on your account.</p><button className="btn pri" onClick={close}>Done</button></div>;
  return <div className="col" style={{gap:10}}>
    <div className="sup-log" role="log" aria-live="polite" aria-label="Support chat">
      {msgs.map((m,i)=><div key={i} className={'sup-m '+m.r}><span>{m.t}</span></div>)}
      {typing&&<div className="sup-m a"><span className="sup-dots" aria-label="Sam is typing"><i/><i/><i/></span></div>}
      {ticket&&!typing&&<div className="sup-tk"><span className="muted" style={{fontSize:13}}>Want a person to look at this? We will attach this chat.</span><button className="btn sm go" disabled={busy} onClick={sendTeam}>{busy?<><Loader/>Sending…</>:'Send to the team'}</button></div>}
      <div ref={end}/></div>
    {err&&<Hint t={err}/>}
    <div className="row" style={{gap:8,alignItems:'flex-end'}}><textarea className="in sup-in" rows={1} maxLength={1000} value={txt} aria-label="Your message" placeholder="Type your message" onChange={e=>{setTxt(e.target.value);setErr('')}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask()}}}/><button className="btn pri" disabled={!txt.trim()||typing} onClick={ask}>Send</button></div>
    <div className="row wrap" style={{gap:8}}><span className="muted" style={{fontSize:12}}>Sam is Stocker&rsquo;s AI support assistant.</span><span className="sp"/>{!ticket&&turn>0&&<button className="btn sm out" disabled={busy} onClick={sendTeam}>Send to the team</button>}</div></div>}
function FeedbackForm({close}){const S=useS();const [kind,setKind]=useState('support');const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);const [err,setErr]=useState('');const [done,setDone]=useState(false);
  const chat=kind==='support'||kind==='bug';
  const send=async()=>{const t=msg.trim();if(t.length<3){setErr('Write a few words so we can act on it.');return}
    const lim=SHIELD.rate('feedback',5,3600000);if(!lim.ok){setErr('You have sent several messages. Try again in '+Math.ceil(lim.wait/60)+' minutes.');return}
    setErr('');setBusy(true);
    if(AUTH.live){try{const {error}=await SB.from('feedback').insert({kind,message:t,page:S.route.page||'',ua:String(navigator.userAgent||'').slice(0,200)});if(error){setBusy(false);setErr(errMsg(error.message)||'We could not send your feedback. Try again.');return}}catch(e){setBusy(false);setErr('We could not send your feedback. Check your connection and try again.');return}}
    setBusy(false);setDone(true)};
  if(done)return <div className="col" style={{gap:14,alignItems:'flex-start'}}><div className="row" style={{width:'100%'}}><h2 className="sp">Thank you</h2><button className="ib sm" onClick={close} aria-label="Close"><Icon n="x"/></button></div><p className="muted">We read every message. If you asked for a feature, we will add it to the list.</p><button className="btn pri" onClick={close}>Done</button></div>;
  return <div className="col" style={{gap:14}}><div className="row"><h2 className="sp">Help and feedback</h2><button className="ib sm" onClick={close} aria-label="Close"><Icon n="x"/></button></div>
    <div className="seg sup-seg" role="radiogroup" aria-label="Help or feedback type">{[['support','Get help'],['bug','Report a bug'],['idea','Idea'],['other','Other']].map(([k,l])=><button key={k} role="radio" aria-checked={kind===k} className={kind===k?'on':''} onClick={()=>{setKind(k);setErr('')}}>{l}</button>)}</div>
    {chat?<SupportChat kind={kind} close={close}/>:<>
    <p className="muted">Tell us what to build, fix or change.</p>
    <div><label className="l" htmlFor="fbmsg">{kind==='idea'?'What would you like to see?':'Your message'}</label><textarea id="fbmsg" className="in" rows={5} maxLength={2000} value={msg} onChange={e=>{setMsg(e.target.value);setErr('')}} placeholder="Write here" style={{resize:'vertical',height:'auto',padding:12}}/><div className="muted" style={{fontSize:12,textAlign:'right',marginTop:4}}>{msg.length>1800?msg.length+' / 2000':''}</div></div>
    {err&&<Hint t={err}/>}
    <div className="row"><span className="sp"/><button className="btn out" onClick={close}>Cancel</button><button className="btn pri" disabled={busy} onClick={send}>{busy?<><Loader/>Sending…</>:'Send feedback'}</button></div></>}</div>}
function ProfileMenu(){const S=useS();const {me,go,route}=S;const [open,setOpen]=useState(false);const [pos,setPos]=useState(null);const btn=useRef(null);const box=useRef(null);
  const toggle=()=>{if(open){setOpen(false);return}const r=btn.current.getBoundingClientRect();setPos({left:Math.max(8,Math.min(r.left,window.innerWidth-256)),bottom:window.innerHeight-r.top+8});setOpen(true)};
  useEffect(()=>{if(!open)return;const off=e=>{if(box.current&&!box.current.contains(e.target)&&btn.current&&!btn.current.contains(e.target))setOpen(false)};const esc=e=>{if(e.key==='Escape')setOpen(false)};document.addEventListener('mousedown',off);document.addEventListener('touchstart',off);document.addEventListener('keydown',esc);return()=>{document.removeEventListener('mousedown',off);document.removeEventListener('touchstart',off);document.removeEventListener('keydown',esc)}},[open]);
  const item=(ic,l,fn,extra)=><button role="menuitem" className="pm-i" onClick={()=>{setOpen(false);fn()}}><Icon n={ic} s={18}/><span className="sp">{l}</span>{extra}</button>;
  return <><button ref={btn} className="row sp pm-btn" aria-haspopup="menu" aria-expanded={open} onClick={toggle} title={S.gemNew||S.claimable?'Account: new rewards':'Account'}><span className="has-dot" style={{display:'inline-flex'}}><Avatar u={me} s={36}/><RedDot on={S.gemNew||S.claimable}/></span><div className="col lbl" style={{gap:0,minWidth:0,flex:1}}><b style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{me.name}</b><span className="muted mono" style={{fontSize:11}}>{me.sid}</span></div><span className="lbl pm-chev"><Icon n="chev" s={14}/></span></button>
  {open&&pos&&<div ref={box} className="pm" role="menu" aria-label="Account" style={{left:pos.left,bottom:pos.bottom}}>
    <div className="pm-h">{S.guest?'Guest':(me.email||(me.handle?'@'+me.handle:me.name))}</div>
    {item('user','Profile',()=>S.openProfile(me.handle))}
    {item('globe','Currency: '+S.dispCcy,()=>S.setModal({t:'currency'}))}
    {item('gear','Settings',()=>go('settings'),<span className="muted pm-k">⌘ ,</span>)}
    {item('help','Tour',()=>S.startTour())}
    {item('msg','Help and feedback',()=>S.setModal({t:'feedback'}))}
    <div className="pm-sep"/>
    {S.guest?item('user','Create account',()=>S.guestSignup()):item('out','Log out',()=>S.logout())}
  </div>}</>}
function Sidebar(){const S=useS();const {route,go,collapsed,setCollapsed,fav,me,premium,openPremium,hubTab,setHubTab}=S;const on=p=>route.page===p&&S.mode==='panel'||(p==='home'&&S.mode==='agent'&&route.page==='home');
  const nav=[['home','Home','home'],['markets','Markets','trend'],['terminal','Terminal','terminal'],['watchlist','Watchlist','star'],['portfolio','Portfolio','pie']];
  return <nav className="sb" aria-label="Main"><div className="row" style={{padding:'4px 4px 12px'}}><button onClick={()=>go('home')} aria-label="Stocker home" className="wmbtn"><span className="lbl"><Wordmark size={24}/></span>{collapsed&&<Wordmark size={26} short/>}</button><span className="sp lbl"/><button className="ib sm lbl" onClick={()=>setCollapsed(true)} aria-label="Collapse sidebar"><Icon n="panel" s={16}/></button></div>
    {collapsed&&<button className="ib sm" style={{alignSelf:'center',marginBottom:6}} onClick={()=>setCollapsed(false)} aria-label="Expand sidebar"><Icon n="panel" s={16}/></button>}
    {nav.map(([p,l,i])=><button key={p} data-tour={'nav-'+p} className={'nav has-dot'+(on(p)?' on':'')} onClick={()=>go(p)} title={p==='portfolio'&&S.claimable?'Portfolio: weekly $5,000 ready to claim':l}><Icon n={i} s={20}/><span className="lbl">{l}</span>{p==='portfolio'&&<RedDot on={S.claimable||S.dailyReady}/>}</button>)}
    <div className="sec">Favs</div>{!fav.length&&<div className="muted lbl" style={{fontSize:12,padding:'4px 12px'}}>Star a company to pin it here</div>}{fav.slice(0,4).map(s=>{const c=COMP[s];return <button key={s} className="fav" onClick={()=>go('terminal',{sym:s})} title={s}><CoLogo c={c} cls="sm"/><b>{s}</b><span className="sp meta"/><span className={'num meta '+dir(c.chg)} style={{fontSize:12}}>{c.ipo?'IPO':pct(c.chg)}</span></button>})}
    <div className="sec">Trending</div><button className={'nav'+(route.page==='trending'&&S.mode==='panel'?' on':'')} style={{height:38}} onClick={()=>go('trending')} title="Trending"><Icon n="flame" s={18}/><span className="lbl">Trending companies</span></button>
    <div className="sec">Hub</div>{[['Feed','msg'],['Network','users'],['Leaderboard','trophy'],['Copy trades','copy']].map(([t,i])=><button key={t} data-tour={'hub-'+t} className={'nav'+(route.page==='hub'&&hubTab===t&&S.mode==='panel'?' on':'')} style={{height:38}} onClick={()=>{setHubTab(t);go('hub')}} title={t}><Icon n={i} s={18}/><span className="lbl">{t}</span></button>)}<button data-tour="nav-challenge" className={'nav'+(route.page==='challenge'&&S.mode==='panel'?' on':'')} style={{height:38}} onClick={()=>go('challenge')} title="Weekly challenge"><Icon n="trophy" s={18}/><span className="lbl">Challenge</span></button>
    <span className="sp"/>
    {!premium&&<div className="card upsell col prem-card" style={{padding:14,gap:8,marginTop:12}}><div className="row"><span className="tag inv dia">Premium</span></div><b style={{fontSize:13}}>Copy the top 100 traders</b><button className="btn sm pri" onClick={()=>openPremium()}>Try free for 14 days</button></div>}
    <div className="row" style={{padding:'12px 4px 4px',borderTop:'1px solid var(--line)',marginTop:12}}><ProfileMenu/></div></nav>}
/* Ticker tape: Bloomberg-style scrolling quotes under the top bar. Pauses on hover; static when motion is reduced. */
function Tape(){const {go}=useS();
  const items=[...INDICES.map(i=>({k:i.n,p:fmt(i.v),c:i.c})),...SYMS.filter(s=>!COMP[s].ipo&&COMP[s].chg!=null).map(s=>({k:s,p:price(COMP[s]),c:COMP[s].chg,s}))];
  const row=(suffix)=>items.map(t=><button key={t.k+suffix} className="tk" tabIndex={suffix?-1:0} aria-hidden={suffix?true:undefined} onClick={()=>t.s&&go('terminal',{sym:t.s})}><b>{t.k}</b><span className="num">{t.p}</span><span className={'num '+dir(t.c)}>{t.c>=0?'▲':'▼'} {Math.abs(t.c).toFixed(2)}%</span></button>);
  return <div className="tape" role="region" aria-label="Market quotes"><div className="tapetrack" style={{animationDuration:Math.max(120,Math.round(items.length*6))+'s'}}>{row('')}{row('b')}</div></div>}
function TopBar(){const S=useS();const {mode,setMode,theme,setTheme,dock,setDock,openSearch,openPremium,openGift,route,premium}=S;
  const mk=useMarkets(),n=mk.rows.filter(r=>r.open).length,mtip=mk.rows.map(r=>r.m.city+': '+r.label.toLowerCase()+(r.open?', closes in '+fmtIn(r.nextClose-mk.t):r.nextMs?', opens in '+fmtIn(r.nextMs-mk.t):'')).join('\n');
  return <header className="top">
    <button className="wmbtn show-sm" onClick={()=>S.go('home')} aria-label="Stocker home"><Wordmark size={22}/></button>
    <span className={'tag hide-sm'+(n?' pos':'')} title={mtip}><span className={'dot'+(n?'':' off')}/>{n} of {mk.rows.length} markets open</span><span className="sp"/>
    <div className="balchip" data-tour="balance" role="group" aria-label="Balance and gems"><button className="bc" onClick={()=>S.go('portfolio')} aria-label={'Cash balance '+mny(S.cash==null?SIM_START:S.cash)+'. Open portfolio'} title={DISP.code==='USD'?'Paper cash balance':'Paper cash balance, '+usd(S.cash==null?SIM_START:S.cash)+' USD'}><b className="num hide-sm">{mny(S.cash==null?SIM_START:S.cash)}</b><b className="num show-sm">{mnyShort(S.cash==null?SIM_START:S.cash)}</b><span className="hide-sm" style={{display:"inline-flex"}}><CoinIco s={18}/></span></button><button className="bc bgem" onClick={S.openGemShop} aria-label={(S.gems||0)+' gems. Open the Diamond Store'} title="Gem shop"><GemIco s={14}/><b className="num">{S.gems||0}</b></button></div>
    {mode==='panel'&&<button className={'ib'+(dock?' on':'')} aria-label="Ask SI" title="Ask SI" aria-pressed={dock} onClick={()=>setDock(!dock)}><Icon n="chat" s={21}/></button>}
    <button className="ib" data-tour="search" onClick={openSearch} aria-label="Search"><Icon n="search" s={21}/></button><button className={'ib'+(premium?' pm-on':'')} onClick={()=>openPremium()} aria-label="Premium" title="Stocker Premium"><Icon n={PM_ICON} s={19}/></button><button className="ib hide-sm" onClick={openGift} aria-label="Invite friends"><Icon n="gift" s={19}/></button><BellMenu/>
    <button className="ib" onClick={()=>setTheme(theme==='dark'?'light':'dark')} aria-label="Toggle theme" title="Light or dark"><Icon n={theme==='dark'?'sun':'moon'} s={21}/></button></header>}
/* ---- Command bar: Bloomberg-style function codes -------------------------------------------
   Type a company then a code in search, for example  NVDA GP  or  MCD COMP NVDA  or  PORT.
   CMDS maps a code to [description, needsCompany, action(S, company, secondCompany)].       */
const CMDS={
  GP:['Price chart',1,(S,a)=>S.go('terminal',{sym:a,tab:COMP[a].ipo?'Forecast':'Overview'})],
  DES:['Company profile and leadership',1,(S,a)=>S.go('terminal',{sym:a,tab:'Leadership'})],
  FA:['Financial statements',1,(S,a)=>COMP[a].ipo?(S.toast(a+' is a recent IPO: showing forecast'),S.go('terminal',{sym:a,tab:'Forecast'})):S.go('terminal',{sym:a,tab:'Financials'})],
  ERN:['Last earnings and next date',1,(S,a)=>S.askAgent('Summarize last earnings for @'+a)],
  DVD:['Dividends',1,(S,a)=>S.askAgent('Show dividends for @'+a)],
  ANR:['Analyst targets and forecasts',1,(S,a)=>S.go('terminal',{sym:a,tab:'Forecast'})],
  COMP:['Compare two companies',1,(S,a,b)=>S.go('terminal',{sym:a,cmp:b||(a==='MCD'?'NVDA':'MCD')})],
  N:['News for the company',1,(S,a)=>S.go('terminal',{sym:a,tab:'News'})],
  ALRT:['Alert settings',0,S=>S.go('settings',{sec:'alerts'})],
  PORT:['Portfolio',0,S=>S.go('portfolio')],
  GEMS:['Diamond Store',0,S=>S.openGemShop()],
  TOUR:['Guided tour',0,S=>S.startTour()],
  WL:['Watchlist',0,S=>S.go('watchlist')],
  SET:['Settings',0,S=>S.go('settings')],
  HELP:['List all function codes',0,null]};
/* Turn "nvda gp", "GP NVIDIA", "NVDA US Equity GP" or "MCD COMP NVDA" into {code, a, b} or null. */
function parseCmd(text,cur){const t=text.trim().toUpperCase().split(/\s+/).filter(x=>x&&x!=='US'&&x!=='EQUITY');if(!t.length)return null;
  const code=t.find(x=>CMDS[x]);if(!code)return null;const rest=t.filter(x=>x!==code);
  const find=x=>SYMS.find(s=>s.toUpperCase()===x)||(x.length>=3?SYMS.find(s=>COMP[s].name.toUpperCase().startsWith(x)):null);
  const syms=rest.map(find).filter(Boolean);const c=CMDS[code];
  if(!c[1])return rest.length?null:{code,a:null,b:null};            // PORT, SET, ALRT, HELP take no company
  if(t.length<2&&code.length<3)return null;                          // a lone "N" or "FA" is just a search
  if(rest.length&&!syms.length)return null;                          // a code followed by something that is not a company
  return {code,a:syms[0]||cur||'MCD',b:syms[1]||null}}
// Press and hold a company anywhere (touch) for quick actions. A buzz confirms it on phones that support it.
// Price alerts: tell me when a price crosses a level. Stored on this device. Checked on every quote update, and fires once.
function AlertModal({sym,close}){const S=useS();const c=COMP[sym];if(!c)return null;const cur=c.price;
  const [dir,setDir]=useState('above');const [px,setPx]=useState(String(+(cur*1.05).toFixed(2)));const [err,setErr]=useState('');
  const mine=S.alerts.filter(a=>a.sym===sym);const n=parseFloat(px);
  const quick=[['+5%',1.05],['+10%',1.1],['−5%',.95],['−10%',.9]];
  const add=()=>{if(!(n>0)){setErr('Enter a price above zero');return}if(dir==='above'&&n<=cur){setErr('Pick a price above the current '+SYM[c.ccy]+fmt(cur)+', or switch to Below');return}if(dir==='below'&&n>=cur){setErr('Pick a price below the current '+SYM[c.ccy]+fmt(cur)+', or switch to Above');return}if(S.alerts.filter(a=>!a.fired).length>=20){setErr('You can have up to 20 active alerts');return}setErr('');S.addAlert(sym,dir,n);S.toast('Alert set: '+sym+' '+dir+' '+SYM[c.ccy]+fmt(n))};
  return <div className="col" style={{gap:14}} aria-label={'Price alert for '+sym}><div className="row" style={{gap:10}}><CoLogo c={c}/><div className="col sp" style={{gap:0}}><h2 className="sp" style={{fontSize:20}}>Alert for {sym}</h2><span className="muted" style={{fontSize:13}}>Now {SYM[c.ccy]}{fmt(cur)}</span></div><button className="ib sm" onClick={close} aria-label="Close"><Icon n="x"/></button></div>
    <div><span className="l" id="al-d">Notify me when the price goes</span><div className="seg" role="radiogroup" aria-labelledby="al-d" style={{marginTop:6}}>{['above','below'].map(d=><button key={d} role="radio" aria-checked={dir===d} className={dir===d?'on':''} onClick={()=>{setDir(d);setPx(String(+(cur*(d==='above'?1.05:.95)).toFixed(2)));setErr('')}}>{d==='above'?'Above':'Below'}</button>)}</div></div>
    <div className="fld"><label className="l" htmlFor="al-p">Price ({c.ccy})</label><input id="al-p" className={'in num'+(err?' bad':'')} inputMode="decimal" value={px} onChange={e=>{setPx(e.target.value.replace(/[^0-9.]/g,''));setErr('')}} aria-invalid={!!err} aria-describedby="al-e"/><div className="row wrap" style={{gap:6,marginTop:8}}>{quick.map(([l,m])=><button key={l} type="button" className="chip" onClick={()=>{setDir(m>1?'above':'below');setPx(String(+(cur*m).toFixed(2)));setErr('')}}>{l}</button>)}</div>{err&&<div id="al-e"><Hint t={err}/></div>}</div>
    <button className="btn go lg" onClick={add}><Icon n="bell" s={16}/>Set alert</button>
    {mine.length>0&&<div className="col" style={{gap:0}}><span className="l">Your alerts for {sym}</span>{mine.map(a=><div key={a.id} className="row" style={{padding:'10px 0',borderTop:'1px solid var(--line)',gap:10}}><span className="sp">{a.dir==='above'?'Above':'Below'} <b className="num">{SYM[c.ccy]}{fmt(a.px)}</b>{a.fired&&<span className="muted" style={{fontSize:12}}> · triggered</span>}</span><button className="btn sm out" onClick={()=>S.removeAlert(a.id)} aria-label={'Remove alert '+a.dir+' '+a.px}>Remove</button></div>)}</div>}
    <p className="muted" style={{fontSize:12,margin:0}}>Alerts appear in your bell and as a message while Stocker is open. Email and push arrive with the full launch.</p></div>}
// Morning brief: a quick read of what moved on your watchlist. Built from the prices we hold, nothing is sent anywhere.
function MorningBrief(){const S=useS();const {watch,go,askAgent,alerts}=S;
  const KEY='stocker.brief.closed';const day=new Date().toLocaleDateString('en-CA');const [closed,setClosed]=useState(()=>{try{return localStorage.getItem(KEY)===day}catch(e){return false}});
  const rows=watch.map(q=>COMP[q]).filter(c=>c&&!c.ipo&&c.chg!=null);if(closed||rows.length<1)return null;
  const up=rows.filter(c=>c.chg>=0).length,dn=rows.length-up;const best=[...rows].sort((a,b)=>b.chg-a.chg)[0],worst=[...rows].sort((a,b)=>a.chg-b.chg)[0];const avg=rows.reduce((a,c)=>a+c.chg,0)/rows.length;
  const hr=new Date().getHours();const hi=alerts.filter(a=>a.fired&&Date.now()-(a.firedAt||0)<864e5).length;
  const close=()=>{try{localStorage.setItem(KEY,day)}catch(e){}setClosed(true)};
  return <section className="card col brief" aria-label="Your brief" style={{gap:10,padding:16}}><div className="row" style={{gap:10}}><span className="tile sm green"><Icon n="spark" s={18}/></span><div className="col sp" style={{gap:0}}><b>{hr<12?'Your morning brief':hr<18?'Your afternoon brief':'Your evening brief'}</b><span className="muted" style={{fontSize:12}}>From your watchlist of {rows.length}</span></div><button className="ib sm" onClick={close} aria-label="Dismiss brief for today"><Icon n="x"/></button></div>
    <p style={{margin:0,lineHeight:1.5}}>{up} up and {dn} down, {avg>=0?'averaging ':'averaging '}<b className={avg>=0?'pos':'neg'}>{pct(avg)}</b>. Best: <button className="ulink" onClick={()=>go('terminal',{sym:best.sym})}>{best.sym}</button> <span className="pos num">{pct(best.chg)}</span>. Lagging: <button className="ulink" onClick={()=>go('terminal',{sym:worst.sym})}>{worst.sym}</button> <span className={'num '+(worst.chg>=0?'pos':'neg')}>{pct(worst.chg)}</span>.{hi>0?' '+hi+' of your alerts triggered.':''}</p>
    <div className="row wrap" style={{gap:8}}><button className="btn sm out" onClick={()=>askAgent('Why is @'+worst.sym+' '+(worst.chg>=0?'up':'down')+' today?')}>Why {worst.sym}?</button><button className="btn sm out" onClick={()=>askAgent('How is the market today?')}>Market wrap</button>{!alerts.some(a=>!a.fired)&&<button className="btn sm out" onClick={()=>S.setModal({t:'alert',sym:best.sym})}><Icon n="bell" s={14}/>Set a price alert</button>}</div></section>}
function QuickActions({sym,close}){const S=useS();const c=COMP[sym];if(!c)return null;const w=S.watch.includes(sym),f=S.fav.includes(sym);
  const A=(ic,l,fn,cls)=><button className={'qa-i '+(cls||'')} onClick={()=>{close();fn()}}><Icon n={ic} s={18}/><span>{l}</span></button>;
  return <div className="col qa" style={{gap:4}} aria-label={'Quick actions for '+sym}><div className="row" style={{gap:12,padding:'0 4px 10px'}}><CoLogo c={c}/><div className="col sp" style={{gap:0}}><b>{c.sym}</b><span className="muted" style={{fontSize:12}}>{c.name}</span></div><button className="ib sm" onClick={close} aria-label="Close"><Icon n="x"/></button></div>
    {A('trend','Open in Terminal',()=>S.go('terminal',{sym}))}
    {!c.ipo&&A('min','Sell '+sym,()=>S.openTrade(sym,'sell'),'neg')}{!c.ipo&&A('check','Buy '+sym,()=>S.openTrade(sym,'buy'),'pos')}
    {A('star',w?'Remove from watchlist':'Add to watchlist',()=>S.toggleWatch(sym))}
    {A('heart',f?'Remove from favourites':'Add to favourites',()=>S.toggleFav(sym))}
    {!c.ipo&&A('bell','Set price alert',()=>S.setModal({t:'alert',sym}))}
    {!c.ipo&&c.chg!=null&&A('trend','Why '+(c.chg>=0?'up':'down')+' today?',()=>S.askAgent('Why is @'+sym+' '+(c.chg>=0?'up':'down')+' today?'))}
    {A('spark','Ask SI about '+sym,()=>S.askAgent('Give me a quick read on '+sym))}</div>}
function useTouchGestures(S){const ref=useRef(S);ref.current=S;
  useEffect(()=>{let t=0,sx=0,sy=0,el=null;const clear=()=>{clearTimeout(t);t=0};
    const start=e=>{if(e.touches.length!==1){clear();return}el=e.target.closest&&e.target.closest('[data-sym]');if(!el||ref.current.modal)return;sx=e.touches[0].clientX;sy=e.touches[0].clientY;clear();
      t=setTimeout(()=>{t=0;const sym=el&&el.getAttribute('data-sym');if(!sym)return;try{navigator.vibrate&&navigator.vibrate(12)}catch(x){}ref.current.setModal({t:'qa',sym});window.__lp=Date.now()},520)};
    const move=e=>{if(!t)return;const q=e.touches[0];if(Math.abs(q.clientX-sx)>10||Math.abs(q.clientY-sy)>10)clear()};
    const stopClick=e=>{if(window.__lp&&Date.now()-window.__lp<700&&!(e.target.closest&&e.target.closest('.modal'))){e.preventDefault();e.stopPropagation();window.__lp=0}};   // the release after a long press should not also open the company
    const ctx=e=>{if(e.target.closest&&e.target.closest('[data-sym]')&&matchMedia('(pointer:coarse)').matches)e.preventDefault()};
    document.addEventListener('touchstart',start,{passive:true});document.addEventListener('touchmove',move,{passive:true});document.addEventListener('touchend',clear);document.addEventListener('touchcancel',clear);document.addEventListener('click',stopClick,true);document.addEventListener('contextmenu',ctx);
    return()=>{clear();document.removeEventListener('touchstart',start);document.removeEventListener('touchmove',move);document.removeEventListener('touchend',clear);document.removeEventListener('touchcancel',clear);document.removeEventListener('click',stopClick,true);document.removeEventListener('contextmenu',ctx)}},[])}
function Modals(){const S=useS();const m=S.modal;
  const [q,setQ]=useState('');const [rem,setRem]=useState([]);const [opening,setOpening]=useState('');
  useEffect(()=>{if(!REMOTE||!m||m.t!=='search'||q.trim().length<1){setRem([]);return}let dead=false;const t=setTimeout(async()=>{const r=await searchSecurities(q);if(!dead)setRem(r)},220);return()=>{dead=true;clearTimeout(t)}},[q,m&&m.t]);
  const openRemote=async sym=>{setOpening(sym);const c=await ensureCompany(sym);setOpening('');if(c){close();S.go('terminal',{sym})}else S.toast('Could not load '+sym+' right now')};
  const [side,setSide]=useState((m&&m.side)||'buy');const [amt,setAmt]=useState(1000);
  const mt=m&&m.t;
  useEffect(()=>{if(!mt)return;const prev=document.activeElement;
    const raf=requestAnimationFrame(()=>{const d=document.querySelector('.modal[role="dialog"]');if(!d||d.contains(document.activeElement))return;const f=d.querySelector('input:not([type=hidden]),select,textarea')||d.querySelector('button:not(.ib)')||d;try{f.focus({preventScroll:true})}catch(e){}});
    const trap=e=>{if(e.key!=='Tab')return;const d=document.querySelector('.modal[role="dialog"]');if(!d)return;const els=[...d.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(x=>x.offsetParent!==null);if(!els.length)return;const f=els[0],l=els[els.length-1];if(!d.contains(document.activeElement)){e.preventDefault();f.focus()}else if(e.shiftKey&&document.activeElement===f){e.preventDefault();l.focus()}else if(!e.shiftKey&&document.activeElement===l){e.preventDefault();f.focus()}};
    document.addEventListener('keydown',trap);
    return()=>{cancelAnimationFrame(raf);document.removeEventListener('keydown',trap);try{prev&&prev.focus&&document.contains(prev)&&prev.focus({preventScroll:true})}catch(e){}}},[mt]);
  if(!m)return null;
  const close=S.closeModal;
  let body=null,wide=false;
  if(m.t==='trade')body=<><div className="row" style={{marginBottom:16}}><h2 className="sp">Place order</h2><button className="ib sm" onClick={close} aria-label="Close"><Icon n="x"/></button></div><OrderTicket sym={m.sym} side={side} setSide={setSide} onDone={close}/></>;
  if(m.t==='share'){wide=true;body=<ShareCardModal init={m} close={close}/>}
  if(m.t==='feedback'){body=<FeedbackForm close={close}/>}
  if(m.t==='wheel'){body=<DailyWheel close={close}/>}
  if(m.t==='copytrade'){body=<CopyTradeForm handle={m.handle} t={m.trade} close={close}/>}
  if(m.t==='advertise'){wide=true;body=<AdvertiseForm close={close}/>}
  if(m.t==='import'){wide=true;body=<ImportTrades close={close}/>}
  if(m.t==='premium'){wide=true;body=<><button className="ib sm" style={{position:'absolute',right:16,top:16}} onClick={close} aria-label="Close"><Icon n="x"/></button><Premium ctx={m.ctx}/></>}
  if(m.t==='gift')body=<><div className="row" style={{marginBottom:12}}><h2 className="sp">Invite friends</h2><button className="ib sm" onClick={close} aria-label="Close"><Icon n="x"/></button></div><p className="muted" style={{marginBottom:16}}>Friends get a free month of Premium. You get one for each friend who joins.</p><div className="row"><input id="ref" className="in mono" readOnly value={SITE.domain+'/r/'+S.me.sid}/><button className="btn pri" onClick={async()=>{S.toast(await copyText(SITE.domain+'/r/'+S.me.sid)?'Invite link copied':'Could not copy. Your link is '+SITE.domain+'/r/'+S.me.sid)}}>Copy</button></div></>;
  if(m.t==='gemshop'){body=<GemShopModal close={close}/>}
  if(m.t==='currency'){body=<CurrencyModal close={close}/>}
  if(m.t==='qa'){body=<QuickActions sym={m.sym} close={close}/>}
  if(m.t==='alert'){body=<AlertModal sym={m.sym} close={close}/>}
  if(m.t==='copy'){const u=UMAP[m.handle];body=<><div className="row" style={{marginBottom:16}}><h2 className="sp">Copy @{u.handle}</h2><button className="ib sm" onClick={close} aria-label="Close"><Icon n="x"/></button></div><div className="row" style={{marginBottom:16}}><Avatar u={u} s={48}/><div className="sp"><b>{u.name}</b><div className="muted">{rp(u.ret)} practice return · risk {u.risk}/10</div></div></div><label className="l" htmlFor="amt">Amount to allocate (USD)</label><input id="amt" className="in num" value={amt} onChange={e=>setAmt(Math.max(0,parseInt(e.target.value)||0))}/><div className="row wrap" style={{margin:'12px 0 20px'}}>{[500,1000,2500,5000].map(a=><button key={a} className={'chip'+(amt===a?' on':'')} onClick={()=>setAmt(a)}>{usd(a)}</button>)}</div><p className="muted" style={{fontSize:12,marginBottom:16}}>New trades by @{u.handle} are mirrored in proportion. You can stop copying at any time. Past returns do not predict future results.</p><button className="btn pri lg block" disabled={!amt||amt>S.cash} onClick={()=>{S.confirmCopy(u.handle,amt);close()}}>Start copying</button>{amt>S.cash&&<p className="neg" style={{marginTop:8,fontSize:12}}>Amount is above your buying power of {usd(S.cash)}.</p>}</>}
  if(m.t==='search'){const l=q.toLowerCase();const cs=SYMS.filter(s=>!l||s.toLowerCase().includes(l)||COMP[s].name.toLowerCase().includes(l)).slice(0,6);const us=l?USERS.filter(u=>u.handle.includes(l)||u.sid.toLowerCase().includes(l)).slice(0,3):USERS.slice(0,2);
    const cmdOn=PREFS.cmdbar!==false;const cmd=cmdOn?parseCmd(q,S.route.sym):null;
    const run=c=>{close();if(CMDS[c.code][2])CMDS[c.code][2](S,c.a,c.b)};
    const lone=cmdOn&&/^\S+\s$/.test(q)?SYMS.find(s=>s.toUpperCase()===q.trim().toUpperCase()):null;   // "NVDA " shows the codes you can add
    body=<><div className="row"><Icon n="search"/><input id="gs" className="in" autoFocus placeholder={cmdOn?'Search, or type a function: NVDA GP':'Search companies, traders or a Stocker ID'} value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&cmd&&cmd.code!=='HELP')run(cmd);else if(e.key==='Enter'&&!cmd&&q.trim().length>2&&(q.trim().split(/\s+/).length>=3||/\?$/.test(q.trim()))){close();S.askAgent(q.trim())}}} style={{background:'transparent'}}/><button className="ib sm" onClick={close} aria-label="Close"><Icon n="x"/></button></div>{!cmd&&q.trim().split(/\s+/).length>=3&&<button className="row" style={{padding:'12px 4px',marginTop:8,textAlign:'left',gap:10,width:'100%'}} onClick={()=>{close();S.askAgent(q.trim())}}><span className="logo sm"><Icon n="spark" s={12}/></span><span className="sp"><b>Ask SI</b> <span className="muted">{q.trim()}</span></span><span className="kbd">Enter</span></button>}{cmd&&<><div className="muted gh" style={{fontSize:11,fontWeight:700,margin:'14px 0 4px',textTransform:'uppercase'}}>Function</div>{cmd.code==='HELP'?<table className="tbl ref"><tbody>{Object.entries(CMDS).map(([k,v])=><tr key={k}><td style={{textAlign:'left'}}><span className="kbd">{k}</span></td><td style={{textAlign:'left'}}>{v[0]}</td><td className="muted" style={{textAlign:'left',fontSize:12}}>{v[1]?'NVDA '+k:k}</td></tr>)}</tbody></table>:<button className="row cmdrow" style={{width:'100%',padding:'10px 8px',textAlign:'left'}} onClick={()=>run(cmd)}><span className="logo alt sm"><Icon n="bolt" s={15}/></span><b className="mono">{cmd.a?cmd.a+' ':''}{cmd.code}{cmd.b?' '+cmd.b:''}</b><span className="muted sp">{CMDS[cmd.code][0]}{cmd.a?' for '+COMP[cmd.a].name:''}{cmd.b?' vs '+COMP[cmd.b].name:''}</span><span className="kbd">⏎</span></button>}</>}{lone&&<div className="row wrap" style={{margin:'12px 0 0'}}>{['GP','DES','FA','ERN','DVD','ANR','N','COMP'].map(k=><button key={k} className="chip line" onClick={()=>setQ(lone+' '+k)}><span className="mono">{k}</span><span className="muted">{CMDS[k][0]}</span></button>)}</div>}{!cmd&&!cs.length&&!us.length&&!rem.length&&<Empty compact icon="search" title={'No matches for "'+q+'"'} text="Try a ticker like NVDA, a company name, a username or a Stocker ID."/>}{!!cs.length&&<div className="gh muted" style={{fontSize:11,fontWeight:700,margin:'14px 0 4px',textTransform:'uppercase'}}>Companies</div>}{cs.map(s=><button key={s} className="row" style={{width:'100%',padding:'8px 4px',textAlign:'left'}} onClick={()=>{close();S.go('terminal',{sym:s})}}><CoLogo c={COMP[s]} cls="sm"/><b>{s}</b><span className="muted sp">{COMP[s].name}</span><span className="muted" style={{fontSize:12}}>{COMP[s].ex}</span></button>)}{!cmd&&!!rem.length&&<div className="gh muted" style={{fontSize:11,fontWeight:700,margin:'14px 0 4px',textTransform:'uppercase'}}>More companies</div>}{!cmd&&rem.map(x=><button key={x.sym} className="row" style={{width:'100%',padding:'8px 4px',textAlign:'left'}} disabled={!!opening} onClick={()=>openRemote(x.sym)}><span className="logo alt sm">{x.sym.slice(0,2)}</span><b>{x.sym}</b><span className="muted sp">{x.name}</span>{opening===x.sym?<Loader s={14} cls="mono"/>:<span className="muted" style={{fontSize:12}}>{x.kind==='etf'?'ETF · ':''}{x.ex}</span>}</button>)}{!!us.length&&<div className="muted" style={{fontSize:11,fontWeight:700,margin:'14px 0 4px',textTransform:'uppercase'}}>Traders</div>}{us.map(u=><button key={u.handle} className="row" style={{width:'100%',padding:'8px 4px',textAlign:'left'}} onClick={()=>{close();S.openProfile(u.handle)}}><Avatar u={u} s={22}/><b>@{u.handle}</b><span className="muted sp mono" style={{fontSize:12}}>{u.sid}</span></button>)}</>}
  // Touch: drag a sheet down from the top to dismiss it (only when it is scrolled to the top)
  const drag=useRef(null);
  const ts=e=>{const mo=e.currentTarget;if(mo.scrollTop>0||e.touches.length!==1){drag.current=null;return}drag.current={y:e.touches[0].clientY,dy:0,mo}};
  const tm=e=>{const d=drag.current;if(!d)return;d.dy=e.touches[0].clientY-d.y;if(d.dy>0){d.mo.style.transform='translateY('+Math.min(d.dy,220)+'px)';d.mo.style.transition='none'}else d.mo.style.transform=''};
  const te=()=>{const d=drag.current;drag.current=null;if(!d)return;d.mo.style.transition='transform .18s ease';if(d.dy>110)close();else d.mo.style.transform=''};
  return <div className="scrim" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className={'modal'+(wide?' wide':'')+(m.t==='qa'?' sheet':'')} role="dialog" aria-modal="true" aria-label={({trade:"Place order",share:"Share my card",feedback:"Send feedback",wheel:"Daily wheel",copytrade:"Copy trade",advertise:"Advertise",import:"Import trades",premium:"Stocker Premium",search:"Search",qa:"Quick actions"})[m.t]||"Dialog"} tabIndex={-1} style={m.t==='premium'?{maxWidth:720}:{}} onTouchStart={ts} onTouchMove={tm} onTouchEnd={te} onTouchCancel={te}>{body}</div></div>}
export {AlertModal, CMDS, FeedbackForm, JUMPS, KeyCap, Modals, MorningBrief, PREFS, ProfileMenu, QuickActions, SDESC, SET, SGROUPS, SUPPORT_FAQ, ScreensMenu, Settings, Sidebar, SupportChat, Tape, TopBar, WS0, Workspaces, applyPref, parseCmd, supTokens, supportLocal, up, useTouchGestures};
