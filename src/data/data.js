import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {cap, price} from '../lib/helpers';
import {P} from '../components/icons';
import {Block} from '../components/chat';
import {Markets} from '../pages/pages';
import {up} from '../components/shell';
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function gauss(r){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function walk(seed,n,vol,drift,end){const r=mulberry(seed);let x=100;const a=[x];for(let i=1;i<n;i++){x=x*(1+drift+vol*gauss(r));a.push(x)}const k=end/a[n-1];return a.map(v=>v*k)}
function bridge(seed,n,a,b,vol){const r=mulberry(seed);const w=[0];for(let i=1;i<n;i++)w.push(w[i-1]+gauss(r)*vol);const e=w[n-1];return w.map((v,i)=>a*(1+(b/a-1)*i/(n-1)+(v-e*i/(n-1))))}
const FX={USD:1,EUR:1.07,JPY:0.0066};
const SYM={USD:'$',EUR:'€',JPY:'¥'};
// Demo pool: top blue-chip and tech names. Prices are rounded, illustrative values, not live quotes.
const TOP100=`NVDA:NVIDIA:NASDAQ:140|MSFT:Microsoft:NASDAQ:450|AAPL:Apple:NASDAQ:225|AMZN:Amazon:NASDAQ:205|GOOGL:Alphabet:NASDAQ:185|META:Meta Platforms:NASDAQ:620|AVGO:Broadcom:NASDAQ:230|TSLA:Tesla:NASDAQ:380|TSM:Taiwan Semiconductor:NYSE:205|ORCL:Oracle:NYSE:190|NFLX:Netflix:NASDAQ:900|AMD:Advanced Micro Devices:NASDAQ:125|CRM:Salesforce:NYSE:330|ADBE:Adobe:NASDAQ:430|CSCO:Cisco:NASDAQ:62|INTC:Intel:NASDAQ:24|QCOM:Qualcomm:NASDAQ:165|TXN:Texas Instruments:NASDAQ:190|IBM:IBM:NYSE:225|NOW:ServiceNow:NYSE:1000|INTU:Intuit:NASDAQ:640|AMAT:Applied Materials:NASDAQ:175|MU:Micron:NASDAQ:100|LRCX:Lam Research:NASDAQ:78|KLAC:KLA:NASDAQ:720|ASML:ASML:NASDAQ:720|SAP:SAP:NYSE:260|PANW:Palo Alto Networks:NASDAQ:190|CRWD:CrowdStrike:NASDAQ:380|PLTR:Palantir:NASDAQ:75|SNOW:Snowflake:NYSE:170|SHOP:Shopify:NASDAQ:105|UBER:Uber:NYSE:80|ABNB:Airbnb:NASDAQ:135|BKNG:Booking Holdings:NASDAQ:5000|PYPL:PayPal:NASDAQ:85|SQ:Block:NYSE:80|ADP:ADP:NASDAQ:300|ACN:Accenture:NYSE:350|JPM:JPMorgan Chase:NYSE:245|V:Visa:NYSE:310|MA:Mastercard:NYSE:520|BAC:Bank of America:NYSE:45|WFC:Wells Fargo:NYSE:72|GS:Goldman Sachs:NYSE:590|MS:Morgan Stanley:NYSE:125|BLK:BlackRock:NYSE:960|AXP:American Express:NYSE:300|C:Citigroup:NYSE:70|SPGI:S&P Global:NYSE:500|BRK.B:Berkshire Hathaway:NYSE:470|UNH:UnitedHealth:NYSE:520|JNJ:Johnson & Johnson:NYSE:155|LLY:Eli Lilly:NYSE:800|PFE:Pfizer:NYSE:26|MRK:Merck:NYSE:100|ABBV:AbbVie:NYSE:180|TMO:Thermo Fisher:NYSE:540|ABT:Abbott:NYSE:125|DHR:Danaher:NYSE:230|AMGN:Amgen:NASDAQ:280|ISRG:Intuitive Surgical:NASDAQ:560|MDT:Medtronic:NYSE:85|WMT:Walmart:NYSE:95|COST:Costco:NASDAQ:960|HD:Home Depot:NYSE:390|PG:Procter & Gamble:NYSE:170|KO:Coca-Cola:NYSE:63|PEP:PepsiCo:NASDAQ:150|MCD:McDonald's:NYSE:288|NKE:Nike:NYSE:75|SBUX:Starbucks:NASDAQ:95|LOW:Lowe's:NYSE:250|TGT:Target:NYSE:130|DIS:Disney:NYSE:112|CMCSA:Comcast:NASDAQ:38|T:AT&T:NYSE:23|VZ:Verizon:NYSE:42|TMUS:T-Mobile US:NASDAQ:240|XOM:Exxon Mobil:NYSE:115|CVX:Chevron:NYSE:150|COP:ConocoPhillips:NYSE:100|NEE:NextEra Energy:NYSE:72|DUK:Duke Energy:NYSE:115|CAT:Caterpillar:NYSE:390|DE:Deere:NYSE:470|GE:GE Aerospace:NYSE:200|HON:Honeywell:NASDAQ:220|BA:Boeing:NYSE:180|LMT:Lockheed Martin:NYSE:470|RTX:RTX:NYSE:125|UPS:UPS:NYSE:125|UNP:Union Pacific:NYSE:235|MMM:3M:NYSE:135|F:Ford:NYSE:11|GM:General Motors:NYSE:50|LIN:Linde:NASDAQ:450|COIN:Coinbase:NASDAQ:260|SPCX:SpaceX:NASDAQ:150|ANET:Arista Networks:NYSE:100|DELL:Dell Technologies:NYSE:120|SMCI:Super Micro Computer:NASDAQ:40|ARM:Arm Holdings:NASDAQ:140`.split('|').map(r=>{const [sym,name,ex,price]=r.split(':');return {sym,name,ex,price:+price,ccy:'USD'}});
// sym,name,exchange,ccy,price,chg%(null=n/a),mcap $B,pe(null=n/a),div%(null=n/a),sector,seed,ceo,cfo,blurb,vol
// Price, change, market cap, P/E and yield are real quotes as of the date in META. Charts, statements and most targets are illustrative.
const RAW=[
['NVDA','NVIDIA Corp.','NASDAQ','USD',137.95,11.9,3320,14.8,0.03,'Technology',12,'Jensen Huang','Colette Kress','Accelerated computing and AI infrastructure.',.022],
['MSFT','Microsoft Corp.','NASDAQ','USD',421,null,3130,22,0.93,'Technology',13,'Satya Nadella','Amy Hood','Cloud, productivity software and AI platforms.',.011],
['MCD','McDonald\'s Corp.','NYSE','USD',282.56,-0.28,211,22.8,2.73,'Consumer',14,'Chris Kempczinski','Ian Borden','Global quick-service restaurant franchisor.',.008],
['KO','Coca-Cola Co.','NYSE','USD',95.83,-1.26,413,28,2.21,'Consumer Staples',17,'Henrique Braun','John Murphy','Beverages sold in more than 200 countries. Henrique Braun became CEO on Mar 31, 2026.',.007],
['JPM','JPMorgan Chase','NYSE','USD',290.41,null,895,12.2,2.27,'Financials',16,'Jamie Dimon','Jeremy Barnum','Global universal bank.',.01],
['ANT','Anthropic, PBC','NASDAQ','USD',137.5,4.64,1880,null,0,'Technology',27,'Dario Amodei','Krishna Rao','AI research and products including Claude. Priced its IPO at $83 on Nov 18, 2026, raising $81.3B, the largest IPO on record.',.025],
['SPCX','SpaceX','NASDAQ','USD',147.21,-1.37,2000,null,0,'Industrials',28,'Elon Musk','Bret Johnsen','Launch, Starlink satellite broadband and space infrastructure. IPO priced at $135 on Jun 12, 2026.',.022],
['PLTR','Palantir Technologies','NASDAQ','USD',182.96,6.47,429,120,0,'Technology',29,'Alex Karp','David Glazer','Data analytics and AI software for government and enterprise.',.026],
];
// as-of dates and data notes (real fields only)
const META={
 NVDA:{asof:'Dec 17, 2026 close',note:'Market cap uses about 24.1B shares. P/E and yield approximate.',pe:'approx.'},
 MSFT:{asof:'Dec 17, 2026, approximate',note:'Price derived from market cap and dividend yield. Daily change not sourced.',pe:'approx.'},
 MCD:{asof:'Dec 9, 2026 close',note:'Quarterly dividend $1.93. 52-week range $229.20 to $341.75.',pe:'approx.'},
 KO:{asof:'Dec 9, 2026 close',note:'52-week range $67.27 to $100.56.',pe:'approx.'},
 JPM:{asof:'Dec 15, 2026, last trade seen',note:'52-week range $279.10 to $366.50. Daily change not sourced.',pe:'approx.'},
 ANT:{asof:'Dec 17, 2026 close',note:'IPO priced $83 on Nov 18. First-day close $97.17. Joined the Nasdaq-100 on Dec 21, 2026. Consensus targets from 18 analysts.',recent:{date:'Nov 19, 2026',px:83,hist:21},tgReal:true},
 SPCX:{asof:'Dec 16, 2026 close',note:'IPO priced $135 on Jun 12. 52-week range $104.83 to $225.64. Loss-making, no dividend. Consensus targets from 42 analysts.',recent:{date:'Jun 12, 2026',px:135,hist:130},tgReal:true},
 PLTR:{asof:'Dec 17, 2026 close',note:'52-week range $106.38 to $212.94.',pe:'approx.'},

};
const TGREAL={ANT:{low:105,avg:148.3,high:170,n:18,rating:'Buy'},SPCX:{low:70,avg:252.42,high:800,n:42,rating:'Buy'}};
const COMP={};
RAW.forEach(([sym,name,ex,ccy,price,chg,mcap,pe,div,sector,seed,ceo,cfo,blurb,vol],ix)=>{
  // Demo lift: add 2 points to every sourced daily move (and the price with it) so the prototype shows more green
  if(chg!=null){price=+(price*(1+(chg+2)/100)/(1+chg/100)).toFixed(2);chg=+(chg+2).toFixed(2)}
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
const SYMS=RAW.map(r=>r[0]);
// Index levels: S&P 500 and Dow are Dec 18, 2026 closes; DAX and FTSE 100 are Dec 18 closes; Nikkei and Hang Seng are approximate Dec 18 levels.
const INDICES=[['S&P 500',7301.33,1.46,31],['Dow Jones',49574.63,1.23,32],['DAX',25479,1.21,33],['Nikkei 225',60000,1.0,34],['FTSE 100',10684.83,.84,35],['Hang Seng',22006.64,.6,36]].map(([n,v,c,s])=>({n,v,c,d:bridge(s,40,v/(1+c/100),v,.003)}));
const SESS=[['Tokyo','TSE · Nikkei 225',[[0,6]]],['Hong Kong','HKEX · Hang Seng',[[1.5,8]]],['Sydney','ASX 200',[[23,24],[0,5]]],['Frankfurt','XETRA · DAX',[[8,16.5]]],['London','LSE · FTSE 100',[[8,16.5]]],['New York','NYSE · NASDAQ',[[14.5,21]]]];
const FILES=['Q3-model.xlsx','Holdings-export.csv'],REPORTS=['NVDA-research-Dec26.pdf','ANT-due-diligence.pdf'];
const HANDLES=['alpha_ren','quietmoney','dax_dan','nikkei_nora','value_vik','theta_tess','macro_mei','divi_dave','ipo_ivy','blue_chip_ben','yen_carry','sigma_sam','tokyo_tom','fund_flow','ledger_lia','risk_remy','bull_basil','kappa_kai','gamma_gus','delta_dee','cashflow_cal','moat_maya','float_finn','spread_sue','basis_bo','carry_cleo','swing_sol','tape_tara','vega_vic','whale_wen','pivot_pia','margin_max','block_bea','options_ozzy','rally_rex','hedge_hana','arb_arlo','quant_quinn','dip_dara','trend_tao','yield_yara','range_ray','volt_vera','earn_eli','gap_gwen','index_ines','short_sid','tick_tia','flow_felix','liquid_lou','coil_cora','ember_ed','north_nia','orbit_otto','prime_pru','stoic_stan','tide_tori','unit_uma','vale_vince','wave_wes','xenon_xia','yonder_yu','zen_zack','amber_abe','bravo_bree','cobalt_cam','dune_dot','echo_eden','forge_fay','grid_gil','halo_hugo','iron_isla','jade_jax','kilo_kit','lumen_lex','mesa_mo','nova_ned','onyx_olly','pulse_pat','quill_quin','rook_rae','slate_seb','topaz_tye','umbra_una','vector_vi','willow_wil','xray_xan','yarrow_yas','zephyr_zed','atlas_ana','birch_bo','cedar_cy','delta_dru','elm_eve','fjord_fen','gale_gia','harbor_hal','ivory_ike','juno_jin','karma_kofi'];
const FIRST=['Ren','Mina','Dan','Nora','Vik','Tess','Mei','Dave','Ivy','Ben','Kenji','Sam','Tomas','Fiona','Lia','Remy','Basil','Kai','Gus','Dee','Priya','Omar','Hana','Luca','Sofia','Yuki','Marco','Aisha','Jonas','Elena','Raj','Chloe','Mateo','Ingrid','Tariq','Zoe','Arjun','Nadia','Felix','Leila'];
const USERS=HANDLES.slice(0,100).concat([]).length?(()=>{const out=[];for(let i=0;i<100;i++){const r=mulberry(500+i);const h=HANDLES[i];out.push({rank:i+1,handle:h,name:FIRST[(i*7)%40]+' '+String.fromCharCode(65+(i*3)%26)+'.',sid:'SID-'+(40000000+Math.floor(r()*59999999)),ret:+(186-i*1.45+r()*6).toFixed(1),win:Math.round(78-i*.22+r()*4),fol:Math.round(24000/(1+i*.35)+r()*400),cop:Math.round(5200/(1+i*.4)+r()*60),risk:2+Math.floor(r()*7),hue:i,founder:i<6||i%17===0,power:i<14||i%9===4,aum:Math.round((4200000/(1+i*.18)+r()*90000)/1000)*1000,tpm:Math.round(310/(1+i*.07)+r()*18),prem:i%3!==2,bio:['Global macro, 24h watcher.','Dividend growth and quality compounders.','Semis and AI supply chain.','Event-driven, earnings plays.','Long-only, concentrated.'][i%5]})}return out})():[];
const UMAP={};USERS.forEach(u=>UMAP[u.handle]=u);
const AVC=['#000','#276ef1','#077f45','#7356bf','#e11900','#c26a00','#1f6a7a','#4b4b4b'];
const NEWS=[
{h:'Nasdaq leads Wall Street higher as chip stocks rebound',s:'Markets Desk',t:'3h',c:['NVDA','PLTR']},
{h:'Anthropic joins the Nasdaq-100 after a record post-IPO run',s:'Stockr Wire',t:'5h',c:['ANT']},
{h:'SpaceX shares edge up 0.63% in a quiet session',s:'Stockr Wire',t:'8h',c:['SPCX']},
{h:'Analysts keep Buy ratings on SpaceX into year-end',s:'Markets Desk',t:'12h',c:['SPCX']}];
const POSTS=[
{u:'alpha_ren',t:'38m',x:'Adding to @NVDA after the rebound. Watching how @ANT trades into the Nasdaq-100 inclusion this week.',l:214,c:31},
{u:'dax_dan',t:'1h',x:'@SPCX is the only IPO on my list this month. Watching the New York open.',l:96,c:18},
{u:'nikkei_nora',t:'3h',x:'Tokyo is the first major market to open. @NVDA is up in early trade while US futures drift.',l:143,c:22},
{u:'divi_dave',t:'5h',x:'Dividend screen for 2027: @KO, @MCD and @JPM all pay above 2%. Compare yield and payout in the agent.',l:77,c:12}];
export {AVC, COMP, FILES, FIRST, FX, HANDLES, INDICES, META, NEWS, POSTS, RAW, REPORTS, SESS, SYM, SYMS, TGREAL, TOP100, UMAP, USERS, bridge, gauss, mulberry, walk};
