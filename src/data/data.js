import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {cap, price} from '../lib/helpers';
import {P} from '../components/icons';
import {Markets} from '../pages/pages';
export function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function gauss(r){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
export function walk(seed,n,vol,drift,end){const r=mulberry(seed);let x=100;const a=[x];for(let i=1;i<n;i++){x=x*(1+drift+vol*gauss(r));a.push(x)}const k=end/a[n-1];return a.map(v=>v*k)}
export function bridge(seed,n,a,b,vol){const r=mulberry(seed);const w=[0];for(let i=1;i<n;i++)w.push(w[i-1]+gauss(r)*vol);const e=w[n-1];return w.map((v,i)=>a*(1+(b/a-1)*i/(n-1)+(v-e*i/(n-1))))}
export const FX={USD:1,EUR:1.07,JPY:0.0066};
export const SYM={USD:'$',EUR:'€',JPY:'¥'};
// sym,name,exchange,ccy,price,chg%(null=n/a),mcap $B,pe(null=n/a),div%(null=n/a),sector,seed,ceo,cfo,blurb,vol
// Price, change, market cap, P/E and yield are real quotes as of the date in META. Charts, statements and most targets are illustrative.
export const RAW=[
['AAPL','Apple Inc.','NASDAQ','USD',328.73,0.66,5430,38,0.33,'Technology',11,'John Ternus','Kevan Parekh','Consumer devices, services and custom silicon. John Ternus succeeded Tim Cook as CEO on Sept 1, 2026.',.012],
['NVDA','NVIDIA Corp.','NASDAQ','USD',137.95,11.9,3320,14.8,0.03,'Technology',12,'Jensen Huang','Colette Kress','Accelerated computing and AI infrastructure.',.022],
['MSFT','Microsoft Corp.','NASDAQ','USD',421,null,3130,22,0.93,'Technology',13,'Satya Nadella','Amy Hood','Cloud, productivity software and AI platforms.',.011],
['MCD','McDonald\'s Corp.','NYSE','USD',282.56,-0.28,211,22.8,2.73,'Consumer',14,'Chris Kempczinski','Ian Borden','Global quick-service restaurant franchisor.',.008],
['KO','Coca-Cola Co.','NYSE','USD',95.83,-1.26,413,28,2.21,'Consumer Staples',17,'Henrique Braun','John Murphy','Beverages sold in more than 200 countries. Henrique Braun became CEO on Mar 31, 2026.',.007],
['JPM','JPMorgan Chase','NYSE','USD',290.41,null,895,12.2,2.27,'Financials',16,'Jamie Dimon','Jeremy Barnum','Global universal bank.',.01],
['ANT','Anthropic, PBC','NASDAQ','USD',137.5,4.64,1880,null,0,'Technology',27,'Dario Amodei','Krishna Rao','AI research and products including Claude. Priced its IPO at $83 on Nov 18, 2026, raising $81.3B, the largest IPO on record.',.025],
['SPCX','SpaceX','NASDAQ','USD',147.21,-1.37,2000,null,0,'Industrials',28,'Elon Musk','Bret Johnsen','Launch, Starlink satellite broadband and space infrastructure. IPO priced at $135 on Jun 12, 2026.',.022],
['PLTR','Palantir Technologies','NASDAQ','USD',182.96,6.47,429,120,0,'Technology',29,'Alex Karp','David Glazer','Data analytics and AI software for government and enterprise.',.026],
['SAP','SAP SE','XETRA','EUR',211.65,null,261,29.5,null,'Technology',18,'Christian Klein','Dominik Asam','Enterprise resource planning software.',.012],
['7203','Toyota Motor','TSE','JPY',3314,1.25,340,null,null,'Consumer',20,'Kenta Kon','Yoichi Miyazaki','Hybrid and electric vehicle maker. Kenta Kon became president and CEO on Apr 1, 2026.',.012]
];
// as-of dates and data notes (real fields only)
export const META={
 AAPL:{asof:'Dec 17, 2026 close',note:'Yield 0.33%. Next earnings about Jan 28, 2027.',pe:'approx.'},
 NVDA:{asof:'Dec 17, 2026 close',note:'Market cap uses about 24.1B shares. P/E and yield approximate.',pe:'approx.'},
 MSFT:{asof:'Dec 17, 2026, approximate',note:'Price derived from market cap and dividend yield. Daily change not sourced.',pe:'approx.'},
 MCD:{asof:'Dec 9, 2026 close',note:'Quarterly dividend $1.93. 52-week range $229.20 to $341.75.',pe:'approx.'},
 KO:{asof:'Dec 9, 2026 close',note:'52-week range $67.27 to $100.56.',pe:'approx.'},
 JPM:{asof:'Dec 15, 2026, last trade seen',note:'52-week range $279.10 to $366.50. Daily change not sourced.',pe:'approx.'},
 ANT:{asof:'Dec 17, 2026 close',note:'IPO priced $83 on Nov 18. First-day close $97.17. Joined the Nasdaq-100 on Dec 21, 2026. Consensus targets from 18 analysts.',recent:{date:'Nov 19, 2026',px:83,hist:21},tgReal:true},
 SPCX:{asof:'Dec 16, 2026 close',note:'IPO priced $135 on Jun 12. 52-week range $104.83 to $225.64. Loss-making, no dividend. Consensus targets from 42 analysts.',recent:{date:'Jun 12, 2026',px:135,hist:130},tgReal:true},
 PLTR:{asof:'Dec 17, 2026 close',note:'52-week range $106.38 to $212.94.',pe:'approx.'},
 SAP:{asof:'Nov 9, 2026 close (stale)',note:'Forward 2026E P/E. Market cap about €244B. Quote is older than the others.',pe:'forward'},
 '7203':{asof:'Dec 18, 2026, intraday',note:'Tokyo session. Market cap approximate. P/E and yield not sourced.'}
};
export const TGREAL={ANT:{low:105,avg:148.3,high:170,n:18,rating:'Buy'},SPCX:{low:70,avg:252.42,high:800,n:42,rating:'Buy'}};
export const COMP={};
RAW.forEach(([sym,name,ex,ccy,price,chg,mcap,pe,div,sector,seed,ceo,cfo,blurb,vol],ix)=>{
  const m=META[sym]||{};
  const c={sym,name,ex,ccy,price,chg,mcap,pe,div,sector,seed,ceo,cfo,blurb,ipo:false,recent:m.recent||null,asof:m.asof,note:m.note,peNote:m.pe,fx:FX[ccy],hue:ix};
  const hist=m.recent?m.recent.hist:1300;c.hist=hist;
  if(m.recent){const r=m.recent;c.Y=bridge(seed*101,hist,r.px*1.18,price,vol*.5);c.Y[0]=r.px*1.18;c.Y[hist-1]=price;c.Y=Array(1300-hist).fill(c.Y[0]).concat(c.Y)}
  else c.Y=walk(seed*101,1300,vol*.55,.0004,price);
  const ch=chg==null?0:chg;
  c.D1=bridge(seed*7,78,price/(1+ch/100),price,vol*.18);
  c.W1=bridge(seed*5,36,c.Y[1294],price,vol*.25);
  const ps=3+(seed*7)%9,g=.04+(seed%7)/60,mg=.08+(seed%5)*.045;
  const rev=mcap/ps;c.rev=[0,1,2,3,4].map(i=>rev/Math.pow(1+g,4-i));c.ni=c.rev.map(v=>v*mg);
  c.bs={cash:rev*.22,debt:rev*.3,assets:rev*1.7,equity:rev*.75};
  const eps=price/(pe||60);c.earn={date:['Oct 30','Nov 6','Nov 19','Oct 28','Nov 4'][seed%5]+', 2026',eps:eps/4,est:eps/4*(1-((seed%5)-1.5)*.02),rev:rev/4,revEst:rev/4*(1-((seed%4)-1)*.012)};
  c.tg=TGREAL[sym]?{...TGREAL[sym],real:true}:{low:price*.82,avg:price*1.12,high:price*1.38,n:18+seed%14,rating:seed%3?'Buy':'Hold',real:false};
  COMP[sym]=c;
});
export const SYMS=RAW.map(r=>r[0]);
// Index levels: S&P 500 and Dow are Dec 18, 2026 closes; DAX and FTSE 100 are Dec 18 closes; Nikkei and Hang Seng are approximate Dec 18 levels.
export const INDICES=[['S&P 500',7301.33,1.46,31],['Dow Jones',49574.63,1.23,32],['DAX',25479,1.21,33],['Nikkei 225',60000,1.0,34],['FTSE 100',10684.83,.84,35],['Hang Seng',22006.64,.6,36]].map(([n,v,c,s])=>({n,v,c,d:bridge(s,40,v/(1+c/100),v,.003)}));
export const SESS=[['Tokyo','TSE · Nikkei 225',[[0,6]]],['Hong Kong','HKEX · Hang Seng',[[1.5,8]]],['Sydney','ASX 200',[[23,24],[0,5]]],['Frankfurt','XETRA · DAX',[[8,16.5]]],['London','LSE · FTSE 100',[[8,16.5]]],['New York','NYSE · NASDAQ',[[14.5,21]]]];
export const FILES=['Q3-model.xlsx','Holdings-export.csv'],REPORTS=['NVDA-research-Dec26.pdf','ANT-due-diligence.pdf'];
export const HANDLES=['alpha_ren','quietmoney','dax_dan','nikkei_nora','value_vik','theta_tess','macro_mei','divi_dave','ipo_ivy','blue_chip_ben','yen_carry','sigma_sam','tokyo_tom','fund_flow','ledger_lia','risk_remy','bull_basil','kappa_kai','gamma_gus','delta_dee','cashflow_cal','moat_maya','float_finn','spread_sue','basis_bo','carry_cleo','swing_sol','tape_tara','vega_vic','whale_wen'];
export const FIRST=['Ren','Mina','Dan','Nora','Vik','Tess','Mei','Dave','Ivy','Ben','Kenji','Sam','Tomas','Fiona','Lia','Remy','Basil','Kai','Gus','Dee'];
export const USERS=HANDLES.slice(0,100).concat([]).length?(()=>{const out=[];for(let i=0;i<100;i++){const r=mulberry(500+i);const h=HANDLES[i%30]+(i>=30?String(i):'');out.push({rank:i+1,handle:h,name:FIRST[(i*7)%20]+' '+String.fromCharCode(65+(i*3)%26)+'.',sid:'SID-'+(40000000+Math.floor(r()*59999999)),ret:+(186-i*1.45+r()*6).toFixed(1),win:Math.round(78-i*.22+r()*4),fol:Math.round(24000/(1+i*.35)+r()*400),cop:Math.round(5200/(1+i*.4)+r()*60),risk:2+Math.floor(r()*7),hue:i,founder:i<6||i%17===0,prem:i%3!==2,bio:['Global macro, 24h watcher.','Dividend growth and quality compounders.','Semis and AI supply chain.','Event-driven, earnings plays.','Long-only, concentrated.'][i%5]})}return out})():[];
export const UMAP={};USERS.forEach(u=>UMAP[u.handle]=u);
export const AVC=['#000','#276ef1','#05944f','#7356bf','#e11900','#c26a00','#1f6a7a','#4b4b4b'];
export const NEWS=[
{h:'Nasdaq leads Wall Street higher as chip stocks rebound',s:'Markets Desk',t:'3h',c:['NVDA','PLTR']},
{h:'Anthropic joins the Nasdaq-100 after a record post-IPO run',s:'Stockr Wire',t:'5h',c:['ANT']},
{h:'DAX and FTSE 100 close higher into the weekend',s:'Stockr Wire',t:'8h',c:['SAP']},
{h:'Toyota shares gain in Tokyo after the Bank of Japan raises rates',s:'Markets Desk',t:'12h',c:['7203']}];
export const POSTS=[
{u:'alpha_ren',t:'38m',x:'Adding to @NVDA after the rebound. Watching how @ANT trades into the Nasdaq-100 inclusion this week.',l:214,c:31},
{u:'dax_dan',t:'1h',x:'@SAP is the only DAX name on my list this month. Watching the Frankfurt open.',l:96,c:18},
{u:'nikkei_nora',t:'3h',x:'Tokyo is the first major market to open. @7203 is up while US futures drift.',l:143,c:22},
{u:'divi_dave',t:'5h',x:'Dividend screen for 2027: @KO, @MCD and @JPM all pay above 2%. Compare yield and payout in the agent.',l:77,c:12}];
