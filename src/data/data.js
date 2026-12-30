import React,{useState,useEffect,useRef,useMemo,useCallback,useContext,createContext} from 'react';
import {cap, historyFor, price} from '../lib/helpers';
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
['MSFT','Microsoft Corp.','NASDAQ','USD',466.63,1.4,3420,24.4,0.8,'Technology',13,'Satya Nadella','Amy Hood','Cloud, productivity software and AI platforms.',.011],
['MCD','McDonald\'s Corp.','NYSE','USD',282.56,-0.28,211,22.8,2.73,'Consumer',14,'Chris Kempczinski','Ian Borden','Global quick-service restaurant franchisor.',.008],
['KO','Coca-Cola Co.','NYSE','USD',95.83,-1.26,413,28,2.21,'Consumer Staples',17,'Henrique Braun','John Murphy','Beverages sold in more than 200 countries. Henrique Braun became CEO on Mar 31, 2026.',.007],
['JPM','JPMorgan Chase','NYSE','USD',290.41,null,895,12.2,2.27,'Financials',16,'Jamie Dimon','Jeremy Barnum','Global universal bank.',.01],
['ANT','Anthropic, PBC','NASDAQ','USD',137.5,4.64,1880,null,0,'Technology',27,'Dario Amodei','Krishna Rao','AI research and products including Claude. Priced its IPO at $83 on Nov 18, 2026, raising $81.3B, the largest IPO on record.',.025],
['SPCX','SpaceX','NASDAQ','USD',147.21,-1.37,2000,null,0,'Industrials',28,'Elon Musk','Bret Johnsen','Launch, Starlink satellite broadband and space infrastructure. IPO priced at $135 on Jun 12, 2026.',.022],
['AAPL','Apple Inc.','NASDAQ','USD',345.67,0.95,5080,36,0.4,'Technology',31,'Tim Cook','Kevan Parekh','iPhone, Mac, wearables and a fast-growing services business.',.012],
['GOOGL','Alphabet Inc.','NASDAQ','USD',292.91,1.21,3520,15.3,0.3,'Technology',32,'Sundar Pichai','Anat Ashkenazi','Search, YouTube, Google Cloud, Waymo and Gemini AI.',.014],
['AMZN','Amazon.com','NASDAQ','USD',274.21,0.35,2950,36,0,'Consumer',33,'Andy Jassy','Brian Olsavsky','E-commerce, AWS cloud, advertising and Kuiper satellites.',.014],
['META','Meta Platforms','NASDAQ','USD',736.89,0.91,1860,24,0.3,'Technology',34,'Mark Zuckerberg','Susan Li','Facebook, Instagram, WhatsApp and AI glasses.',.016],
['AVGO','Broadcom Inc.','NASDAQ','USD',396.88,null,1870,70,0.6,'Technology',35,'Hock Tan','Kirsten Spears','Custom AI accelerators, networking chips and infrastructure software.',.02],
['MRNA','Moderna Inc.','NASDAQ','USD',250.86,null,101.35,null,0,'Healthcare',36,'Stephane Bancel','Jamey Mock','mRNA medicines and vaccines. The best performer in the S&P 500 in 2026.',.03],
['LLY','Eli Lilly and Co.','NYSE','USD',1343,null,1240,44.4,0.6,'Healthcare',37,'Dave Ricks','Lucas Montarce','GLP-1 obesity and diabetes drugs including Zepbound and Mounjaro.',.014],
['NVO','Novo Nordisk','NYSE','USD',38,null,170,12,3.1,'Healthcare',38,'Mike Doustdar','Karsten Munk Knudsen','Danish maker of Ozempic, Wegovy and the new Glemway.',.018],
['INSM','Insmed Inc.','NASDAQ','USD',170.5,0,36,null,0,'Healthcare',39,'Will Lewis','Sara Bonstein','Rare lung disease drugs. Sanofi agreed to buy it at $175 a share.',.012],
['REGN','Regeneron','NASDAQ','USD',1030.65,null,110,20,0.3,'Healthcare',40,'Leonard Schleifer','Christopher Fenimore','Antibody medicines for eye disease, allergy and cancer.',.014],
['MU','Micron Technology','NASDAQ','USD',760.19,null,850,20,0.1,'Technology',41,'Sanjay Mehrotra','Mark Murphy','DRAM and high-bandwidth memory for AI servers.',.03],
['AMD','Advanced Micro Devices','NASDAQ','USD',486.76,null,790,95,0,'Technology',42,'Lisa Su','Jean Hu','CPUs, Instinct GPUs and adaptive chips for data centers and PCs.',.03],
['INTC','Intel Corp.','NASDAQ','USD',57.81,null,280,null,0,'Technology',43,'Lip-Bu Tan','David Zinsner','x86 processors and a US foundry business.',.025],
['DELL','Dell Technologies','NYSE','USD',360.77,null,240,22,1,'Technology',44,'Michael Dell','Yvonne McGill','AI servers, PCs and enterprise storage.',.026],
['SNDK','Sandisk Corp.','NASDAQ','USD',87.46,0.2,13,null,0,'Technology',45,'David Goeckeler','Luis Visoso','NAND flash storage. Spun out of Western Digital in 2025.',.04],
['WDC','Western Digital','NASDAQ','USD',361,null,125,null,0.3,'Technology',46,'Irving Tan','Kris Sennesael','Hard disk drives for cloud and AI data storage.',.03],
['STX','Seagate Technology','NASDAQ','USD',604,null,130,null,0.4,'Technology',47,'Dave Mosley','Gianluca Romano','Hard drives and mass-capacity storage.',.03],
['PANW','Palo Alto Networks','NASDAQ','USD',494.5,1.1,400.2,null,0,'Technology',48,'Nikesh Arora','Dipak Golechha','Network, cloud and AI security platforms.',.022],
['CRWD','CrowdStrike','NASDAQ','USD',259.6,null,267.58,null,0,'Technology',49,'George Kurtz','Burt Podbere','Cloud endpoint and AI security.',.024],
['FTNT','Fortinet Inc.','NASDAQ','USD',194.8,null,139.49,61.6,0,'Technology',50,'Ken Xie','Christiane Ohlgart','Firewalls and secure networking.',.022],
['OKTA','Okta Inc.','NASDAQ','USD',228.7,null,40,null,0,'Technology',51,'Todd McKinnon','Brett Tighe','Workforce and customer identity management.',.026],
['PLTR','Palantir Technologies','NASDAQ','USD',182.96,6.47,429,120,0,'Technology',29,'Alex Karp','David Glazer','Data analytics and AI software for government and enterprise.',.026],
];
// as-of dates and data notes (real fields only)
const META={
 NVDA:{asof:'Dec 17, 2026 close',note:'Market cap uses about 24.1B shares. P/E and yield approximate. Down about 24% in 2026.',pe:'approx.',ytd:-23.6},
 MCD:{asof:'Dec 9, 2026 close',note:'Quarterly dividend $1.93. 52-week range $229.20 to $341.75.',pe:'approx.'},
 KO:{asof:'Dec 9, 2026 close',note:'52-week range $67.27 to $100.56.',pe:'approx.'},
 JPM:{asof:'Dec 15, 2026, last trade seen',note:'52-week range $279.10 to $366.50. Daily change not sourced.',pe:'approx.'},
 ANT:{asof:'Dec 17, 2026 close',note:'IPO priced $83 on Nov 18. First-day close $97.17. Joined the Nasdaq-100 on Dec 21, 2026. Consensus targets from 18 analysts.',recent:{date:'Nov 19, 2026',px:83,hist:21},tgReal:true},
 SPCX:{asof:'Dec 16, 2026 close',note:'IPO priced $135 on Jun 12. 52-week range $104.83 to $225.64. Loss-making, no dividend. Consensus targets from 42 analysts.',recent:{date:'Jun 12, 2026',px:135,hist:130},tgReal:true},
 MSFT:{asof:'Dec 24, 2026 close',note:'Price, change, market cap and P/E from the Dec 24 session.',pe:'approx.',ytd:-2.7},
 AAPL:{asof:'Dec 24, 2026 close',note:'Best performer of the Magnificent Seven in 2026. Market cap and P/E approximate. Leadership: verify.',pe:'approx.',ytd:27.6},
 GOOGL:{asof:'Dec 24, 2026 close',note:'Market cap $3.52T. P/E as reported by one source, approximate.',pe:'approx.'},
 AMZN:{asof:'Dec 24, 2026 close',note:'Market cap approximate.',pe:'approx.'},
 META:{asof:'Dec 24, 2026 close',note:'Up about 12% in 2026. Market cap approximate.',pe:'approx.',ytd:12},
 AVGO:{asof:'Dec 24, 2026, approximate',note:'Daily change not sourced.',pe:'approx.'},
 MRNA:{asof:'Dec 24, 2026 close',note:'Up about 751% in 2026 on a $29.49 start. Largest S&P 500 gainer. No dividend.',pe:'n/a',ytd:750.7},
 LLY:{asof:'Dec 2026, approximate',note:'52-week high $1,475.25. Retatrutide beat Zepbound head-to-head on Dec 7. Dividend raised 15%.',pe:'approx.',ytd:24.9},
 NVO:{asof:'Dec 2026, approximate',note:'Down about 24% in 2026. FDA approved Glemway in December. Price approximate.',pe:'approx.',ytd:-24.4},
 INSM:{asof:'Dec 5, 2026 close',note:'Sanofi agreed to acquire Insmed at $175 a share, about $41B. Deal pending.',pe:'n/a'},
 REGN:{asof:'Dec 7, 2026 close',note:'Near its 52-week high. P/E approximate.',pe:'approx.'},
 MU:{asof:'Dec 24, 2026 close',note:'Up about 166% in 2026 on AI memory demand. Market cap and P/E approximate.',pe:'approx.',ytd:166.4},
 AMD:{asof:'Dec 24, 2026 close',note:'Up about 125% in 2026. Market cap and P/E approximate.',pe:'approx.',ytd:124.6},
 INTC:{asof:'Dec 24, 2026 close',note:'Market cap approximate.',pe:'n/a'},
 DELL:{asof:'Dec 23, 2026 close',note:'Up about 194% in 2026 on AI server demand.',pe:'approx.',ytd:193.7},
 SNDK:{asof:'Dec 24, 2026 close',note:'Up about 195% in 2026 but far below its June high of $291.88.',pe:'n/a',ytd:194.8},
 WDC:{asof:'Dec 24, 2026, approximate',note:'Up about 112% in 2026 on the Nasdaq-100.',pe:'n/a',ytd:112},
 STX:{asof:'Dec 24, 2026, approximate',note:'Up about 123% in 2026 on the Nasdaq-100.',pe:'n/a',ytd:123},
 PANW:{asof:'Dec 23, 2026 intraday',note:'Record close $493.26 on Dec 21. Up about 172% in 2026. 52-week range $139.57 to $503.50.',pe:'n/a',ytd:172},
 CRWD:{asof:'Dec 2026, approximate',note:'Up about 118% in 2026. Market cap $267.6B. Price derived from market cap.',pe:'n/a',ytd:118},
 FTNT:{asof:'Dec 2026, approximate',note:'Up about 155% in 2026. Price derived from the Feb 24 low of $75.23 and the reported gain.',pe:'approx.',ytd:154.6},
 OKTA:{asof:'Dec 8, 2026 close',note:'Up about 167% in 2026. Market cap approximate.',pe:'n/a',ytd:166.5},
 PLTR:{asof:'Dec 17, 2026 close',note:'52-week range $106.38 to $212.94.',pe:'approx.'},

};
const TGREAL={ANT:{low:105,avg:148.3,high:170,n:18,rating:'Buy'},SPCX:{low:70,avg:252.42,high:800,n:42,rating:'Buy'}};
const COMP={};
RAW.forEach(([sym,name,ex,ccy,price,chg,mcap,pe,div,sector,seed,ceo,cfo,blurb,vol],ix)=>{
  // Demo lift: add 2 points to every sourced daily move (and the price with it) so the prototype shows more green
  if(chg!=null){price=+(price*(1+(chg+2)/100)/(1+chg/100)).toFixed(2);chg=+(chg+2).toFixed(2)}
  const m=META[sym]||{};
  const c={sym,name,ex,ccy,price,chg,mcap,pe,div,sector,seed,ceo,cfo,blurb,ipo:false,recent:m.recent||null,asof:m.asof,note:m.note,peNote:m.pe,ytd:m.ytd==null?null:m.ytd,fx:FX[ccy],hue:ix};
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
// Company facts shown on each profile: [website, founded, headquarters, employees, industry, annual dividend per share (USD), payout frequency].
// Compiled from public company profiles and filings (Yahoo Finance, Google Finance and CNN Business list the same fields) and rounded.
// Employee counts are the latest annual figure; dividends are the current regular rate. Approximate: verify against a licensed data feed before launch.
// null = not available, shown as "N/A". A company that pays no dividend also shows N/A.
const FACTS={
 NVDA:['https://www.nvidia.com',1993,'Santa Clara, CA',36000,'Semiconductors',0.04,'Quarterly'],
 MSFT:['https://www.microsoft.com',1975,'Redmond, WA',228000,'Software, infrastructure',3.32,'Quarterly'],
 MCD:['https://www.mcdonalds.com',1955,'Chicago, IL',150000,'Restaurants',7.08,'Quarterly'],
 KO:['https://www.coca-colacompany.com',1892,'Atlanta, GA',69700,'Beverages, non-alcoholic',2.04,'Quarterly'],
 JPM:['https://www.jpmorganchase.com',1799,'New York, NY',317000,'Banks, diversified',6.00,'Quarterly'],
 ANT:['https://www.anthropic.com',2021,'San Francisco, CA',null,'Software, AI',null,null],
 SPCX:['https://www.spacex.com',2002,'Starbase, TX',null,'Aerospace and defense',null,null],
 PLTR:['https://www.palantir.com',2003,'Denver, CO',4000,'Software, infrastructure',null,null],
 AAPL:['https://www.apple.com',1976,'Cupertino, CA',150000,'Consumer electronics',1.04,'Quarterly'],
 GOOGL:['https://abc.xyz',1998,'Mountain View, CA',190000,'Internet content and information',0.84,'Quarterly'],
 AMZN:['https://www.aboutamazon.com',1994,'Seattle, WA',1556000,'Internet retail',null,null],
 META:['https://about.meta.com',2004,'Menlo Park, CA',74000,'Internet content and information',2.10,'Quarterly'],
 AVGO:['https://www.broadcom.com',1961,'Palo Alto, CA',37000,'Semiconductors',2.36,'Quarterly'],
 MRNA:['https://www.modernatx.com',2010,'Cambridge, MA',5800,'Biotechnology',null,null],
 LLY:['https://www.lilly.com',1876,'Indianapolis, IN',47000,'Drug manufacturers, general',6.00,'Quarterly'],
 NVO:['https://www.novonordisk.com',1923,'Bagsvaerd, Denmark',77000,'Drug manufacturers, general',null,'Semi-annual'],
 INSM:['https://www.insmed.com',1988,'Bridgewater, NJ',1000,'Biotechnology',null,null],
 REGN:['https://www.regeneron.com',1988,'Tarrytown, NY',15000,'Biotechnology',3.52,'Quarterly'],
 MU:['https://www.micron.com',1978,'Boise, ID',48000,'Semiconductors',0.46,'Quarterly'],
 AMD:['https://www.amd.com',1969,'Santa Clara, CA',28000,'Semiconductors',null,null],
 INTC:['https://www.intel.com',1968,'Santa Clara, CA',109000,'Semiconductors',null,null],
 DELL:['https://www.delltechnologies.com',1984,'Round Rock, TX',108000,'Computer hardware',1.78,'Quarterly'],
 SNDK:['https://www.sandisk.com',1988,'Milpitas, CA',11000,'Computer hardware',null,null],
 WDC:['https://www.westerndigital.com',1970,'San Jose, CA',null,'Computer hardware',0.40,'Quarterly'],
 STX:['https://www.seagate.com',1979,'Fremont, CA',33000,'Computer hardware',2.88,'Quarterly'],
 PANW:['https://www.paloaltonetworks.com',2005,'Santa Clara, CA',15000,'Software, infrastructure',null,null],
 CRWD:['https://www.crowdstrike.com',2011,'Austin, TX',10000,'Software, infrastructure',null,null],
 FTNT:['https://www.fortinet.com',2000,'Sunnyvale, CA',13500,'Software, infrastructure',null,null],
 OKTA:['https://www.okta.com',2009,'San Francisco, CA',6000,'Software, infrastructure',null,null]};
const SYMS=RAW.map(r=>r[0]);
// Private companies: no ticker, no live price. Valuation is the last reported round (null = not disclosed). Most rows: valueaddvc, Dec 30, 2026. Biotech rows and leadership: company announcements to mid-2026, verify.
// id,name,group,sector,hq,founded,valuation $B,last round,date,leader,blurb
const PRIVATE_RAW=[
['openai','OpenAI','AI','Artificial intelligence','San Francisco, CA',2015,1250,'Secondary / private round','Nov 6, 2026','Sam Altman','Maker of ChatGPT and frontier AI models.'],
['databricks','Databricks','AI','Data and AI platform','San Francisco, CA',2013,236,'$4B round','Dec 16, 2026','Ali Ghodsi','Lakehouse data platform and AI agents for enterprises.'],
['stripe','Stripe','Fintech','Payments','San Francisco, CA',2010,159,'Tender offer','2026','Patrick and John Collison','Payments and financial infrastructure for the internet.'],
['blueorigin','Blue Origin','Defense and space','Space','Kent, WA',2000,140,'Private round','Dec 7, 2026','Dave Limp','Reusable New Glenn rockets and lunar landers.'],
['waymo','Waymo','Robotics','Autonomous driving','Mountain View, CA',2009,126,'Private round','Feb 2, 2026','Tekedra Mawakana and Dmitri Dolgov','Fully driverless ride-hailing, owned by Alphabet.'],
['revolut','Revolut','Fintech','Neobank','London, UK',2015,115,'Secondary sale','2026','Nik Storonsky','Digital bank and trading app with tens of millions of customers.'],
['anduril','Anduril','Defense and space','Defense technology','Costa Mesa, CA',2017,90,'Private round','Oct 17, 2026','Palmer Luckey and Brian Schimpf','Autonomous systems and the Lattice defense software platform.'],
['cognition','Cognition','AI','AI software agents','San Francisco, CA',2023,78,'$3B+ round','Dec 3, 2026','Scott Wu','Devin, an AI software engineer, and the Windsurf editor.'],
['ramp','Ramp','Fintech','Corporate cards and spend','New York, NY',2019,78,'$3B round','Dec 16, 2026','Eric Glyman','Finance automation for corporate spend.'],
['ripple','Ripple','Fintech','Crypto payments','San Francisco, CA',2012,50,'Private round','2026','Brad Garlinghouse','Cross-border payments and the XRP ledger.'],
['canva','Canva','Other tech','Design software','Sydney, Australia',2013,42,'Secondary sale','2026','Melanie Perkins','Design and presentation tools for 200M+ people.'],
['kalshi','Kalshi','Fintech','Prediction markets','New York, NY',2018,40,'$1B round','Oct 29, 2026','Tarek Mansour','US-regulated event contracts exchange.'],
['figure','Figure AI','Robotics','Humanoid robots','San Jose, CA',2022,39,'Private round','2026','Brett Adcock','General-purpose humanoid robots for work and home.'],
['perplexity','Perplexity','AI','AI search','San Francisco, CA',2022,35,'Private round','Dec 14, 2026','Aravind Srinivas','Answer engine with cited sources.'],
['ssi','Safe Superintelligence','AI','Frontier AI research','Palo Alto, CA',2024,32,'Private round','2026','Ilya Sutskever','Research lab focused on safe superintelligence.'],
['crusoe','Crusoe','AI','AI data centers','Denver, CO',2018,30.9,'Private round','2026','Chase Lochmiller','Energy-first AI cloud and data centers.'],
['baseten','Baseten','AI','AI inference','San Francisco, CA',2019,30,'Private round','Dec 3, 2026','Tuhin Srivastava','Infrastructure for serving AI models in production.'],
['sierra','Sierra','AI','Customer service agents','San Francisco, CA',2023,30,'Private round','2026','Bret Taylor and Clay Bavor','AI agents for customer support.'],
['shieldai','Shield AI','Defense and space','Defense technology','San Diego, CA',2015,28.8,'Private round','2026','Ryan Tseng','Hivemind autonomy for aircraft and drones.'],
['clickhouse','ClickHouse','Other tech','Analytics database','San Francisco, CA',2021,25,'Private round','2026','Aaron Katz','Fast open-source analytical database.'],
['reflection','Reflection AI','AI','Open frontier models','New York, NY',2024,25,'Private round','2026','Misha Laskin','Open-weight frontier model lab.'],
['boring','The Boring Company','Other tech','Tunneling','Austin, TX',2016,23,'Private round','2026','Steve Davis','Tunnels for urban transport.'],
['zipline','Zipline','Robotics','Drone delivery','South San Francisco, CA',2014,21.5,'Private round','2026','Keller Rinaudo Cliffton','Autonomous drone delivery of medical supplies and goods.'],
['etched','Etched','AI','AI chips','Cupertino, CA',2022,21,'Private round','2026','Gavin Uberti','Transformer-specific inference chips.'],
['kraken','Kraken','Fintech','Crypto exchange','San Francisco, CA',2011,21,'Private round','2026','Arjun Sethi','Crypto trading and custody.'],
['polymarket','Polymarket','Fintech','Prediction markets','New York, NY',2020,21,'Private round','2026','Shayne Coplan','Event prediction market.'],
['physint','Physical Intelligence','Robotics','Robot foundation models','San Francisco, CA',2024,20.6,'Private round','2026','Karol Hausman','General-purpose AI models for robots.'],
['cohere','Cohere','AI','Enterprise AI','Toronto, Canada',2019,20.5,'Private round','2026','Aidan Gomez','Language models for enterprises.'],
['cyera','Cyera','Other tech','Data security','New York, NY',2021,20,'Private round','2026','Tamar Bar-Ilan','AI-native data security.'],
['mercor','Mercor','AI','AI talent marketplace','San Francisco, CA',2023,20,'Private round','2026','Brendan Foody','Expert talent for AI training.'],
['whatnot','Whatnot','Other tech','Live shopping','Los Angeles, CA',2019,20,'Private round','2026','Grant LaFontaine','Live-video marketplace for collectibles.'],
['harvey','Harvey','AI','Legal AI','San Francisco, CA',2022,15.5,'Private round','2026','Winston Weinberg','AI assistant for law firms.'],
['helion','Helion','Other tech','Fusion energy','Everett, WA',2013,15.5,'Private round','2026','David Kirtley','Pulsed fusion power plants.'],
['skild','Skild AI','Robotics','Robot brains','Pittsburgh, PA',2023,14,'Private round','2026','Deepak Pathak','Foundation model for robots.'],
['openevidence','OpenEvidence','Pharma and biotech','Medical AI','Miami, FL',2022,12,'Private round','2026','Daniel Nadler','AI search used by US doctors.'],
['thinking','Thinking Machines Lab','AI','Frontier AI research','San Francisco, CA',2025,12,'Private round','2026','Mira Murati','AI research lab and products.'],
['poolside','Poolside','AI','AI for code','Paris, France',2023,12,'Private round','2026','Jason Warner','Models for software development.'],
['isomorphic','Isomorphic Labs','Pharma and biotech','AI drug discovery','London, UK',2021,null,'$600M round','2025','Demis Hassabis','Alphabet spin-out designing medicines with AI.'],
['xaira','Xaira Therapeutics','Pharma and biotech','AI drug discovery','San Francisco, CA',2024,null,'$1B launch round','2024','Marc Tessier-Lavigne','AI-led drug discovery from a $1B launch.'],
['formation','Formation Bio','Pharma and biotech','AI drug development','New York, NY',2016,null,'Private round','2025','Ben Liu','Buys and develops drug assets using AI.'],
['insitro','insitro','Pharma and biotech','Machine learning drug discovery','South San Francisco, CA',2018,null,'Private round','2024','Daphne Koller','Machine learning and biology to find new medicines.'],
['lila','Lila Sciences','Pharma and biotech','Autonomous science','Cambridge, MA',2023,null,'Private round','2025','Geoffrey von Maltzahn','Scientific superintelligence and autonomous labs.'],
['chai','Chai Discovery','Pharma and biotech','AI drug discovery','San Francisco, CA',2024,null,'Private round','2025','Joshua Meier','Molecular design models for antibodies.'],
];
const BAY=/San Francisco|Palo Alto|Mountain View|San Jose|Cupertino|South San Francisco|Menlo Park/;
const PRIVATE=PRIVATE_RAW.map(([id,name,grp,sector,hq,founded,val,round,date,leader,blurb],i)=>({id,name,grp,sector,hq,founded,val,round,date,leader,blurb,sv:BAY.test(hq),hue:i%12}));

// Index levels: S&P 500 and Dow are Dec 18, 2026 closes; DAX and FTSE 100 are Dec 18 closes; Nikkei and Hang Seng are approximate Dec 18 levels.
const INDICES=[['S&P 500',7301.33,1.46,31],['Dow Jones',49574.63,1.23,32],['DAX',25479,1.21,33],['Nikkei 225',60000,1.0,34],['FTSE 100',10684.83,.84,35],['Hang Seng',22006.64,.6,36]].map(([n,v,c,s])=>({n,v,c,d:bridge(s,40,v/(1+c/100),v,.003)}));
const SESS=[['Tokyo','TSE · Nikkei 225',[[0,6]]],['Hong Kong','HKEX · Hang Seng',[[1.5,8]]],['Sydney','ASX 200',[[23,24],[0,5]]],['Frankfurt','XETRA · DAX',[[8,16.5]]],['London','LSE · FTSE 100',[[8,16.5]]],['New York','NYSE · NASDAQ',[[14.5,21]]]];
const FILES=['Q3-model.xlsx','Holdings-export.csv'],REPORTS=['NVDA-research-Dec26.pdf','ANT-due-diligence.pdf'];
const HANDLES=['alpha_ren','quietmoney','dax_dan','nikkei_nora','value_vik','theta_tess','macro_mei','divi_dave','ipo_ivy','blue_chip_ben','yen_carry','sigma_sam','tokyo_tom','fund_flow','ledger_lia','risk_remy','bull_basil','kappa_kai','gamma_gus','delta_dee','cashflow_cal','moat_maya','float_finn','spread_sue','basis_bo','carry_cleo','swing_sol','tape_tara','vega_vic','whale_wen','pivot_pia','margin_max','block_bea','options_ozzy','rally_rex','hedge_hana','arb_arlo','quant_quinn','dip_dara','trend_tao','yield_yara','range_ray','volt_vera','earn_eli','gap_gwen','index_ines','short_sid','tick_tia','flow_felix','liquid_lou','coil_cora','ember_ed','north_nia','orbit_otto','prime_pru','stoic_stan','tide_tori','unit_uma','vale_vince','wave_wes','xenon_xia','yonder_yu','zen_zack','amber_abe','bravo_bree','cobalt_cam','dune_dot','echo_eden','forge_fay','grid_gil','halo_hugo','iron_isla','jade_jax','kilo_kit','lumen_lex','mesa_mo','nova_ned','onyx_olly','pulse_pat','quill_quin','rook_rae','slate_seb','topaz_tye','umbra_una','vector_vi','willow_wil','xray_xan','yarrow_yas','zephyr_zed','atlas_ana','birch_bo','cedar_cy','delta_dru','elm_eve','fjord_fen','gale_gia','harbor_hal','ivory_ike','juno_jin','karma_kofi'];
const FIRST=['Ren','Mina','Dan','Nora','Vik','Tess','Mei','Dave','Ivy','Ben','Kenji','Sam','Tomas','Fiona','Lia','Remy','Basil','Kai','Gus','Dee','Priya','Omar','Hana','Luca','Sofia','Yuki','Marco','Aisha','Jonas','Elena','Raj','Chloe','Mateo','Ingrid','Tariq','Zoe','Arjun','Nadia','Felix','Leila'];
const USERS=HANDLES.slice(0,100).concat([]).length?(()=>{const out=[];for(let i=0;i<100;i++){const r=mulberry(500+i);const h=HANDLES[i];out.push({rank:i+1,handle:h,name:FIRST[(i*7)%40]+' '+String.fromCharCode(65+(i*3)%26)+'.',sid:String(100000+Math.floor(r()*900000)),ret:+(186-i*1.45+r()*6).toFixed(1),win:Math.round(78-i*.22+r()*4),fol:Math.round(24000/(1+i*.35)+r()*400),cop:Math.round(5200/(1+i*.4)+r()*60),risk:2+Math.floor(r()*7),hue:i,founder:i<6||i%17===0,power:i<14||i%9===4,aum:Math.round((4200000/(1+i*.18)+r()*90000)/1000)*1000,tpm:Math.round(310/(1+i*.07)+r()*18),prem:i%3!==2,bio:['Global macro, 24h watcher.','Dividend growth and quality compounders.','Semis and AI supply chain.','Event-driven, earnings plays.','Long-only, concentrated.'][i%5]})}return out})():[];
// Leaderboard returns follow the six league bands (pyramid: few Diamond, many Green). Named demo profiles are spread across every league.
(()=>{const bands=[[6,230,155],[8,148,103],[16,98,53],[25,49,27],[30,24,3.5],[15,2,-4]];let i=0;bands.forEach(([n,hi,lo])=>{for(let k=0;k<n;k++,i++){const r=mulberry(900+i);USERS[i].ret=+(hi-(hi-lo)*(n>1?k/(n-1):0)+(k&&k<n-1?(r()-.5)*1.2:0)).toFixed(1)}});
 const NAMED=[[0,'Neos','neos_nx'],[6,'Tyler','tyler_ltd'],[5,'Ty','ty_theta'],[9,'Simon','simon_sigma'],[13,'Kelly','kelly_carry'],[19,'Molly','molly_margin'],[27,'Ken','ken_kappa'],[35,'Peter','peter_pivot'],[44,'Kim','kim_quant'],[52,'Snir','snir_swing'],[61,'Ali','ali_arb'],[70,'Saide','saide_spread'],[78,'Randal','randal_range'],[88,'Warren','warren_value'],[95,'Lucida','lucida_liquid'],
  [3,'Nina','nina_nav'],[11,'Omar','omar_orbit'],[23,'Priya','priya_pips'],[48,'Leo','leo_ledger'],[66,'Zara','zara_zen']];   // 20 named demo profiles in total
 NAMED.forEach(([k,n,h],j)=>{USERS[k].handle=h;USERS[k].name=n+' '+String.fromCharCode(65+(j*5)%26)+'.';USERS[k].pub=true});
 // Tyler is the demo poster child: Iridium league, founder, power trader, a long record of strong trades (see historyFor)
 {const ty=USERS[6];ty.name='Tyler L.';ty.win=93;ty.risk=6;ty.founder=true;ty.power=true;ty.prem=true;ty.fol=31840;ty.cop=6420;ty.aum=5200000;ty.tpm=96;ty.bio='Momentum and AI infrastructure. Poster child for copy trading on Stockr.'}
 USERS.sort((a,b)=>b.ret-a.ret).forEach((u,k)=>u.rank=k+1);
 // Demo socials: named profiles get all four, the rest a random subset (seeded, so stable)
 const named=new Set(NAMED.map(x=>x[2]));
 USERS.forEach(u=>{const r=mulberry(parseInt(u.sid,10)),all=named.has(u.handle),h=u.handle,sl=h.replace(/_/g,'-');
  u.demo=true;u.socials={linkedin:all||r()<.45?'https://www.linkedin.com/in/'+sl:'',x:all||r()<.7?h.replace(/_/g,'').slice(0,15):'',telegram:all||r()<.35?(h.length>=5?h:h+'_tg').slice(0,32):'',discord:all||r()<.3?h.replace(/[^a-z0-9_]/g,'').slice(0,32):''}})})();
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
export {AVC, BAY, COMP, FACTS, FILES, FIRST, FX, HANDLES, INDICES, META, NEWS, POSTS, PRIVATE, PRIVATE_RAW, RAW, REPORTS, SESS, SYM, SYMS, TGREAL, TOP100, UMAP, USERS, bridge, gauss, mulberry, walk};
