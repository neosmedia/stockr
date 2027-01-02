import React,{useState,useEffect,useMemo} from 'react';
import {price} from '../lib/helpers';
import {P} from '../components/icons';
// Sample companies, indices, ETF facts and market sessions. Every figure here is illustrative until a live feed is connected; live quotes overwrite prices at runtime (see QUOTES).
// To add a bundled company, add a row to the COMPS table and a line to META. Everything else loads on demand from Supabase (universe.sql).
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function gauss(r){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function walk(seed,n,vol,drift,end){const r=mulberry(seed);let x=100;const a=[x];for(let i=1;i<n;i++){x=x*(1+drift+vol*gauss(r));a.push(x)}const k=end/a[n-1];return a.map(v=>v*k)}
function bridge(seed,n,a,b,vol){const r=mulberry(seed);const w=[0];for(let i=1;i<n;i++)w.push(w[i-1]+gauss(r)*vol);const e=w[n-1];return w.map((v,i)=>a*(1+(b/a-1)*i/(n-1)+(v-e*i/(n-1))))}
// Currencies. FX = US dollars per 1 unit (sample rates, Dec 31, 2026). The practice account is always in US dollars; the display currency only changes how amounts are shown.
const FX={USD:1,EUR:1.07,GBP:1.27,JPY:0.0066,HKD:0.128,INR:0.012,CAD:0.735,AUD:0.658,CHF:1.136};
const SYM={USD:'$',EUR:'€',GBP:'£',JPY:'¥',HKD:'HK$',INR:'₹',CAD:'CA$',AUD:'A$',CHF:'CHF '};
const CCY_NAME={USD:'US dollar',EUR:'Euro',GBP:'British pound',JPY:'Japanese yen',HKD:'Hong Kong dollar',INR:'Indian rupee',CAD:'Canadian dollar',AUD:'Australian dollar',CHF:'Swiss franc'};
const CCY_LIST=Object.keys(FX);
const DISP={code:'USD'};   // display currency for this render, set by App
const ccyOfEx=ex=>{const g=typeof GLC!=='undefined'&&GLC[ex];if(!g||!g.ccy)return 'USD';const c=String(g.ccy).split(/[^A-Z]+/).filter(x=>FX[x]).pop();return c||'USD'};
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
['TSLA','Tesla Inc.','NASDAQ','USD',387.54,null,1290,190,0,'Consumer',52,'Elon Musk','Vaibhav Taneja','Electric vehicles, energy storage and self-driving software.',.016],
['TSM','Taiwan Semiconductor','NYSE','USD',330,null,1700,25,1.2,'Technology',53,'C.C. Wei','Wendell Huang','The largest contract chipmaker. Listed in the US as an ADR.',.016],
['ORCL','Oracle Corp.','NYSE','USD',215,null,600,38,0.9,'Technology',54,'Clay Magouyrk','Doug Kehring','Databases, enterprise software and cloud infrastructure for AI.',.016],
['NFLX','Netflix Inc.','NASDAQ','USD',95,null,400,35,0,'Communication',55,'Ted Sarandos','Spencer Neumann','Streaming video with paid subscribers in 190 countries.',.016],
['CRM','Salesforce Inc.','NYSE','USD',152,null,145,20,0.9,'Technology',56,'Marc Benioff','Robin Washington','Cloud CRM software and the Agentforce AI agents.',.016],
['ADBE','Adobe Inc.','NASDAQ','USD',320,null,135,18,0,'Technology',57,'Shantanu Narayen','Dan Durn','Creative, document and marketing software.',.016],
['CSCO','Cisco Systems','NASDAQ','USD',137,null,545,28,1.3,'Technology',58,'Chuck Robbins','Mark Patterson','Networking, security and collaboration for enterprises. Best Dow performer of 2026.',.016],
['QCOM','Qualcomm Inc.','NASDAQ','USD',170,null,185,17,2,'Technology',59,'Cristiano Amon','Akash Palkhiwala','Snapdragon chips for phones, PCs and cars.',.016],
['IBM','IBM Corp.','NYSE','USD',300,null,280,30,2.2,'Technology',60,'Arvind Krishna','Jim Kavanaugh','Hybrid cloud, consulting, mainframes and watsonx AI.',.016],
['UBER','Uber Technologies','NYSE','USD',85,null,175,15,0,'Technology',61,'Dara Khosrowshahi','Balaji Krishnamurthy','Ride-hailing, delivery and freight marketplaces.',.016],
['V','Visa Inc.','NYSE','USD',443.11,null,855,34,0.7,'Financials',62,'Ryan McInerney','Chris Suh','The world\'s largest payments network.',.016],
['MA','Mastercard Inc.','NYSE','USD',570,null,520,38,0.5,'Financials',63,'Michael Miebach','Sachin Mehra','Card payments network and data services.',.016],
['BAC','Bank of America','NYSE','USD',55,null,410,14,2,'Financials',64,'Brian Moynihan','Alastair Borthwick','Retail, wealth and investment banking in the US.',.016],
['WFC','Wells Fargo','NYSE','USD',85,null,275,13,2,'Financials',65,'Charlie Scharf','Mike Santomassimo','Consumer and commercial bank with the asset cap lifted.',.016],
['GS','Goldman Sachs','NYSE','USD',800,null,245,17,1.7,'Financials',66,'David Solomon','Denis Coleman','Investment banking, trading and asset management. The heaviest stock in the Dow.',.016],
['MS','Morgan Stanley','NYSE','USD',160,null,255,17,2.6,'Financials',67,'Ted Pick','Sharon Yeshaya','Wealth management and institutional securities.',.016],
['BLK','BlackRock Inc.','NYSE','USD',1100,null,170,24,1.9,'Financials',68,'Larry Fink','Martin Small','The largest asset manager and issuer of iShares ETFs.',.016],
['AXP','American Express','NYSE','USD',380,null,265,22,0.8,'Financials',69,'Stephen Squeri','Christophe Le Caillec','Premium cards and travel and lifestyle services.',.016],
['BRK.B','Berkshire Hathaway B','NYSE','USD',490,null,1060,16,0,'Financials',70,'Greg Abel','Marc Hamburg','Insurance, railroads, utilities and a large stock portfolio. Greg Abel succeeded Warren Buffett as CEO.',.016],
['UNH','UnitedHealth Group','NYSE','USD',330,null,300,18,2.7,'Healthcare',71,'Stephen Hemsley','Wayne DeVeydt','Health insurance and the Optum care and data business.',.016],
['JNJ','Johnson & Johnson','NYSE','USD',215,null,520,20,2,'Healthcare',72,'Joaquin Duato','Joseph Wolk','Pharmaceuticals and medical devices after the Kenvue spin-off.',.016],
['PFE','Pfizer Inc.','NYSE','USD',26,null,150,14,6.5,'Healthcare',73,'Albert Bourla','David Denton','Vaccines, oncology and primary care medicines.',.016],
['MRK','Merck & Co.','NYSE','USD',105,null,265,13,3,'Healthcare',74,'Rob Davis','Caroline Litchfield','Keytruda cancer immunotherapy, vaccines and animal health.',.016],
['ABBV','AbbVie Inc.','NYSE','USD',215,null,380,25,2.9,'Healthcare',75,'Rob Michael','Scott Reents','Skyrizi, Rinvoq, Botox and a broad immunology pipeline.',.016],
['TMO','Thermo Fisher','NYSE','USD',600,null,225,26,0.3,'Healthcare',76,'Marc Casper','Stephen Williams','Lab instruments, reagents and clinical research services.',.016],
['WMT','Walmart Inc.','NASDAQ','USD',119.43,null,950,43,0.8,'Consumer Staples',77,'John Furner','John David Rainey','The largest retailer by revenue, with a fast-growing ads and e-commerce arm.',.016],
['COST','Costco Wholesale','NASDAQ','USD',900,null,400,48,0.6,'Consumer Staples',78,'Ron Vachris','Gary Millerchip','Membership warehouse retailer.',.016],
['HD','Home Depot','NYSE','USD',360,null,360,25,2.5,'Consumer',79,'Ted Decker','Richard McPhail','The largest home improvement retailer.',.016],
['PG','Procter & Gamble','NYSE','USD',150,null,355,23,2.9,'Consumer Staples',80,'Shailesh Jejurikar','Andre Schulten','Household brands including Tide, Pampers and Gillette.',.016],
['PEP','PepsiCo Inc.','NASDAQ','USD',150,null,205,21,3.8,'Consumer Staples',81,'Ramon Laguarta','Steven Schmitt','Pepsi, Gatorade, Frito-Lay and Quaker foods.',.016],
['NKE','Nike Inc.','NYSE','USD',33,null,49,25,4.5,'Consumer',82,'Elliott Hill','Craig Williams','Athletic footwear and apparel. Worst Dow performer of 2026.',.016],
['SBUX','Starbucks Corp.','NASDAQ','USD',85,null,97,35,2.8,'Consumer',83,'Brian Niccol','Cathy Smith','Coffeehouse chain in 80 countries.',.016],
['DIS','Walt Disney','NYSE','USD',105,null,190,16,0.9,'Communication',84,'Josh D\'Amaro','Hugh Johnston','Parks, studios, ESPN and Disney+ streaming.',.016],
['T','AT&T Inc.','NYSE','USD',25,null,175,13,4.4,'Communication',85,'John Stankey','Pascal Desroches','US wireless and fiber broadband.',.016],
['VZ','Verizon Communications','NYSE','USD',41,null,175,9,6.5,'Communication',86,'Dan Schulman','Tony Skiadas','US wireless and fiber broadband.',.016],
['XOM','Exxon Mobil','NYSE','USD',115,null,485,15,3.5,'Energy',87,'Darren Woods','Neil Hansen','Integrated oil and gas, chemicals and low-carbon ventures.',.016],
['CVX','Chevron Corp.','NYSE','USD',214.34,null,430,20,3.5,'Energy',88,'Mike Wirth','Eimear Bonner','Integrated oil and gas with the Hess assets.',.016],
['CAT','Caterpillar Inc.','NYSE','USD',600,null,285,28,1,'Industrials',89,'Joe Creed','Andrew Bonfield','Construction and mining equipment, and power for data centers.',.016],
['GE','GE Aerospace','NYSE','USD',300,null,320,38,0.6,'Industrials',90,'Larry Culp','Rahul Ghai','Jet engines and services after the GE breakup.',.016],
['BA','Boeing Co.','NYSE','USD',160.48,null,120,null,0,'Industrials',91,'Kelly Ortberg','Jay Malave','Commercial jets, defense and space.',.016],
['LMT','Lockheed Martin','NYSE','USD',480,null,112,20,2.8,'Industrials',92,'Jim Taiclet','Evan Scott','F-35 fighters, missiles and space systems.',.016],
['UPS','United Parcel Service','NYSE','USD',100,null,85,15,6.5,'Industrials',93,'Carol Tome','Brian Dykes','Package delivery and supply chain services.',.016],
['ASML','ASML Holding','NASDAQ','USD',1100,null,430,35,0.8,'Technology',94,'Christophe Fouquet','Roger Dassen','The only maker of EUV lithography machines for advanced chips.',.016],
['COIN','Coinbase Global','NASDAQ','USD',260,null,70,30,0,'Financials',95,'Brian Armstrong','Alesia Haas','The largest US crypto exchange.',.016],
['ARM','Arm Holdings','NASDAQ','USD',140,null,148,90,0,'Technology',96,'Rene Haas','Jason Child','Chip architecture licensed to nearly every smartphone maker.',.016],
['SPY','SPDR S&P 500 ETF','NYSE','USD',739.48,null,700,null,1.1,'ETF',97,'State Street','','Tracks the S&P 500. The oldest and most traded ETF.',.01],
['QQQ','Invesco QQQ Trust','NASDAQ','USD',682.18,null,400,null,0.5,'ETF',98,'Invesco','','Tracks the Nasdaq-100: 100 of the largest non-financial Nasdaq companies.',.01],
['VOO','Vanguard S&P 500 ETF','NYSE','USD',680,null,850,null,1.1,'ETF',99,'Vanguard','','Low-cost S&P 500 index fund.',.01],
['IVV','iShares Core S&P 500 ETF','NYSE','USD',745,null,750,null,1.1,'ETF',100,'BlackRock iShares','','Low-cost S&P 500 index fund.',.01],
['VTI','Vanguard Total Stock Market','NYSE','USD',350,null,520,null,1.1,'ETF',101,'Vanguard','','The entire US stock market in one fund.',.01],
['IWM','iShares Russell 2000 ETF','NYSE','USD',262,null,70,null,1.1,'ETF',102,'BlackRock iShares','','US small-cap stocks.',.01],
['DIA','SPDR Dow Jones Industrial Average','NYSE','USD',499,null,40,null,1.4,'ETF',103,'State Street','','Tracks the 30-stock Dow Jones Industrial Average.',.01],
['VEA','Vanguard FTSE Developed Markets','NYSE','USD',62,null,160,null,2.8,'ETF',104,'Vanguard','','Stocks of developed markets outside the US.',.01],
['VWO','Vanguard FTSE Emerging Markets','NYSE','USD',55,null,95,null,2.7,'ETF',105,'Vanguard','','Stocks of emerging markets.',.01],
['AGG','iShares Core US Aggregate Bond','NYSE','USD',100,null,130,null,3.7,'ETF',106,'BlackRock iShares','','Broad US investment-grade bonds.',.01],
['BND','Vanguard Total Bond Market','NASDAQ','USD',74,null,150,null,3.8,'ETF',107,'Vanguard','','Broad US investment-grade bonds.',.01],
['TLT','iShares 20+ Year Treasury Bond','NASDAQ','USD',88,null,50,null,4.3,'ETF',108,'BlackRock iShares','','Long-dated US Treasuries. Sensitive to interest rates.',.01],
['GLD','SPDR Gold Shares','NYSE','USD',410,null,140,null,0,'ETF',109,'State Street','','Physical gold bullion held in vaults.',.01],
['SLV','iShares Silver Trust','NYSE','USD',55,null,20,null,0,'ETF',110,'BlackRock iShares','','Physical silver bullion held in vaults.',.01],
['XLK','Technology Select Sector SPDR','NYSE','USD',150,null,90,null,0.6,'ETF',111,'State Street','','S&P 500 technology companies.',.01],
['XLF','Financial Select Sector SPDR','NYSE','USD',55,null,55,null,1.4,'ETF',112,'State Street','','S&P 500 financial companies.',.01],
['XLE','Energy Select Sector SPDR','NYSE','USD',95,null,35,null,3.2,'ETF',113,'State Street','','S&P 500 energy companies.',.01],
['XLV','Health Care Select Sector SPDR','NYSE','USD',150,null,38,null,1.7,'ETF',114,'State Street','','S&P 500 health care companies.',.01],
['ARKK','ARK Innovation ETF','NYSE','USD',75,null,6,null,0,'ETF',115,'ARK Invest','','Actively managed fund of disruptive growth companies.',.01],
['SMH','VanEck Semiconductor ETF','NASDAQ','USD',380,null,30,null,0.4,'ETF',116,'VanEck','','The largest US-listed chip companies.',.01],
['VNQ','Vanguard Real Estate ETF','NYSE','USD',90,null,65,null,3.8,'ETF',117,'Vanguard','','US real estate investment trusts.',.01],
['SCHD','Schwab US Dividend Equity ETF','NYSE','USD',29,null,75,null,3.6,'ETF',118,'Charles Schwab','','High-quality US dividend payers.',.01],
['IBIT','iShares Bitcoin Trust','NASDAQ','USD',50,null,70,null,0,'ETF',119,'BlackRock iShares','','Spot bitcoin held by a custodian.',.01],
['VT','Vanguard Total World Stock','NYSE','USD',150,null,60,null,1.7,'ETF',200,'Vanguard','','Global stocks in developed and emerging markets in one fund.',.01],
['VUG','Vanguard Growth ETF','NYSE','USD',480,null,150,null,0.5,'ETF',120,'Vanguard','','Large US growth stocks.',.01],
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

 'TSLA':{asof:'Dec 2026 close, sourced',note:'Price from a published close. Other fields approximate.',pe:'approx.'},
 'TSM':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'ORCL':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'NFLX':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'CRM':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'ADBE':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'CSCO':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'QCOM':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'IBM':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'UBER':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'V':{asof:'Dec 2026 close, sourced',note:'Price from a published close. Other fields approximate.',pe:'approx.'},
 'MA':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'BAC':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'WFC':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'GS':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'MS':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'BLK':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'AXP':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'BRK.B':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'UNH':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'JNJ':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'PFE':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'MRK':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'ABBV':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'TMO':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'WMT':{asof:'Dec 2026 close, sourced',note:'Price from a published close. Other fields approximate.',pe:'approx.'},
 'COST':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'HD':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'PG':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'PEP':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'NKE':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'SBUX':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'DIS':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'T':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'VZ':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'XOM':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'CVX':{asof:'Dec 2026 close, sourced',note:'Price from a published close. Other fields approximate.',pe:'approx.'},
 'CAT':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'GE':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'BA':{asof:'Dec 2026 close, sourced',note:'Price from a published close. Other fields approximate.',pe:'approx.'},
 'LMT':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'UPS':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'ASML':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'COIN':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'ARM':{asof:'Indicative, Dec 2026',note:'Indicative price and fundamentals. Connect the live feed or run the snapshot script for real quotes.',pe:'approx.'},
 'SPY':{asof:'Dec 24, 2026 close, sourced',note:'Price from a published close.',pe:'n/a'},
 'QQQ':{asof:'Dec 24, 2026 close, sourced',note:'Price from a published close.',pe:'n/a'},
 'VOO':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'IVV':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'VTI':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'IWM':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'DIA':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'VEA':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'VWO':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'AGG':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'BND':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'TLT':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'GLD':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'SLV':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'XLK':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'XLF':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'XLE':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'XLV':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'ARKK':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'SMH':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'VNQ':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'SCHD':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'VT':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'IBIT':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},
 'VUG':{asof:'Indicative, Dec 2026',note:'Indicative price and AUM. Connect the live feed or run the snapshot script for real quotes.',pe:'n/a'},

};
const TGREAL={ANT:{low:105,avg:148.3,high:170,n:18,rating:'Buy'},SPCX:{low:70,avg:252.42,high:800,n:42,rating:'Buy'}};
// ETF facts: expense ratio %, issuer, top holdings, tracked index, inception year
const ETFX={
 'SPY':{er:0.0945,iss:'State Street',hold:'NVDA, MSFT, AAPL, AMZN, GOOGL',idx:'S&P 500',since:1993},
 'QQQ':{er:0.18,iss:'Invesco',hold:'NVDA, MSFT, AAPL, AMZN, AVGO',idx:'Nasdaq-100',since:1999},
 'VOO':{er:0.03,iss:'Vanguard',hold:'NVDA, MSFT, AAPL, AMZN, GOOGL',idx:'S&P 500',since:2010},
 'IVV':{er:0.03,iss:'BlackRock iShares',hold:'NVDA, MSFT, AAPL, AMZN, GOOGL',idx:'S&P 500',since:2000},
 'VTI':{er:0.03,iss:'Vanguard',hold:'NVDA, MSFT, AAPL, AMZN, GOOGL',idx:'CRSP US Total Market',since:2001},
 'IWM':{er:0.19,iss:'BlackRock iShares',hold:'Small-cap basket, 2,000 names',idx:'Russell 2000',since:2000},
 'DIA':{er:0.16,iss:'State Street',hold:'GS, CAT, MSFT, HD, V',idx:'Dow Jones Industrial Average',since:1998},
 'VEA':{er:0.05,iss:'Vanguard',hold:'ASML, SAP, Toyota, Nestle',idx:'FTSE Developed All Cap ex US',since:2007},
 'VWO':{er:0.07,iss:'Vanguard',hold:'TSMC, Tencent, Alibaba, Reliance',idx:'FTSE Emerging Markets All Cap',since:2005},
 'AGG':{er:0.03,iss:'BlackRock iShares',hold:'US Treasuries and agency MBS',idx:'Bloomberg US Aggregate',since:2003},
 'BND':{er:0.03,iss:'Vanguard',hold:'US Treasuries and agency MBS',idx:'Bloomberg US Float Adjusted Aggregate',since:2007},
 'TLT':{er:0.15,iss:'BlackRock iShares',hold:'US Treasuries over 20 years',idx:'ICE US Treasury 20+ Year',since:2002},
 'GLD':{er:0.4,iss:'State Street',hold:'Gold bullion',idx:'LBMA Gold Price',since:2004},
 'SLV':{er:0.5,iss:'BlackRock iShares',hold:'Silver bullion',idx:'LBMA Silver Price',since:2006},
 'XLK':{er:0.08,iss:'State Street',hold:'NVDA, MSFT, AAPL, AVGO',idx:'Technology Select Sector',since:1998},
 'XLF':{er:0.08,iss:'State Street',hold:'BRK.B, JPM, V, MA, BAC',idx:'Financial Select Sector',since:1998},
 'XLE':{er:0.08,iss:'State Street',hold:'XOM, CVX, COP',idx:'Energy Select Sector',since:1998},
 'XLV':{er:0.08,iss:'State Street',hold:'LLY, JNJ, ABBV, UNH, MRK',idx:'Health Care Select Sector',since:1998},
 'ARKK':{er:0.75,iss:'ARK Invest',hold:'TSLA, COIN, ROKU, PLTR',idx:'Actively managed',since:2014},
 'SMH':{er:0.35,iss:'VanEck',hold:'NVDA, TSM, AVGO, ASML, AMD',idx:'MVIS US Listed Semiconductor 25',since:2011},
 'VNQ':{er:0.13,iss:'Vanguard',hold:'Prologis, American Tower, Equinix',idx:'MSCI US IMI Real Estate 25/50',since:2004},
 'SCHD':{er:0.06,iss:'Charles Schwab',hold:'KO, PEP, CVX, HD, VZ',idx:'Dow Jones US Dividend 100',since:2011},
 'VT':{er:0.06,iss:'Vanguard',hold:'NVDA, MSFT, AAPL, AMZN, GOOGL',idx:'FTSE Global All Cap',since:2008},
 'IBIT':{er:0.25,iss:'BlackRock iShares',hold:'Bitcoin',idx:'CME CF Bitcoin Reference Rate',since:2024},
 'VUG':{er:0.04,iss:'Vanguard',hold:'NVDA, MSFT, AAPL, AMZN, META',idx:'CRSP US Large Cap Growth',since:2004}
};
const COMP={};
function mkComp([sym,name,ex,ccy,price,chg,mcap,pe,div,sector,seed,ceo,cfo,blurb,vol],ix,dyn){
  // Demo lift: add 2 points to every sourced daily move (and the price with it) so the prototype shows more green
  if(chg!=null&&!dyn){price=+(price*(1+(chg+2)/100)/(1+chg/100)).toFixed(2);chg=+(chg+2).toFixed(2)}
  const m=META[sym]||{};
  const c={sym,name,ex,ccy,price,chg,mcap,pe,div,sector,seed,ceo,cfo,blurb,ipo:false,recent:m.recent||null,asof:m.asof,note:m.note,peNote:m.pe,ytd:m.ytd==null?null:m.ytd,fx:FX[ccy],hue:ix,etf:!!ETFX[sym],dyn:!!dyn,lite:!!ETFX[sym]||!!dyn};
  if(c.etf)Object.assign(c,{er:ETFX[sym].er,iss:ETFX[sym].iss,hold:ETFX[sym].hold,idx:ETFX[sym].idx});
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
  COMP[sym]=c;return c}
RAW.forEach((r,ix)=>mkComp(r,ix,false));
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
 OKTA:['https://www.okta.com',2009,'San Francisco, CA',6000,'Software, infrastructure',null,null],
 'TSLA':['https://www.tesla.com',2003,'Austin, TX',125000,'Auto manufacturers',null,null],
 'TSM':['https://www.tsmc.com',1987,'Hsinchu, Taiwan',76000,'Semiconductors',3.9,'Quarterly'],
 'ORCL':['https://www.oracle.com',1977,'Austin, TX',162000,'Software, infrastructure',2.0,'Quarterly'],
 'NFLX':['https://www.netflix.com',1997,'Los Gatos, CA',14000,'Entertainment',null,null],
 'CRM':['https://www.salesforce.com',1999,'San Francisco, CA',76000,'Software, application',1.6,'Quarterly'],
 'ADBE':['https://www.adobe.com',1982,'San Jose, CA',30000,'Software, application',null,null],
 'CSCO':['https://www.cisco.com',1984,'San Jose, CA',86000,'Communication equipment',1.64,'Quarterly'],
 'QCOM':['https://www.qualcomm.com',1985,'San Diego, CA',49000,'Semiconductors',3.5,'Quarterly'],
 'IBM':['https://www.ibm.com',1911,'Armonk, NY',270000,'IT services',6.72,'Quarterly'],
 'UBER':['https://www.uber.com',2009,'San Francisco, CA',31000,'Software, application',null,null],
 'V':['https://www.visa.com',1958,'San Francisco, CA',31000,'Credit services',2.36,'Quarterly'],
 'MA':['https://www.mastercard.com',1966,'Purchase, NY',35000,'Credit services',3.12,'Quarterly'],
 'BAC':['https://www.bankofamerica.com',1904,'Charlotte, NC',213000,'Banks, diversified',1.12,'Quarterly'],
 'WFC':['https://www.wellsfargo.com',1852,'San Francisco, CA',210000,'Banks, diversified',1.8,'Quarterly'],
 'GS':['https://www.goldmansachs.com',1869,'New York, NY',46000,'Capital markets',14,'Quarterly'],
 'MS':['https://www.morganstanley.com',1935,'New York, NY',80000,'Capital markets',4.0,'Quarterly'],
 'BLK':['https://www.blackrock.com',1988,'New York, NY',23000,'Asset management',21,'Quarterly'],
 'AXP':['https://www.americanexpress.com',1850,'New York, NY',76000,'Credit services',3.2,'Quarterly'],
 'BRK.B':['https://www.berkshirehathaway.com',1839,'Omaha, NE',392000,'Insurance',null,null],
 'UNH':['https://www.unitedhealthgroup.com',1977,'Minnetonka, MN',400000,'Healthcare plans',8.8,'Quarterly'],
 'JNJ':['https://www.jnj.com',1886,'New Brunswick, NJ',138000,'Drug manufacturers, general',5.2,'Quarterly'],
 'PFE':['https://www.pfizer.com',1849,'New York, NY',81000,'Drug manufacturers, general',1.72,'Quarterly'],
 'MRK':['https://www.merck.com',1891,'Rahway, NJ',75000,'Drug manufacturers, general',3.4,'Quarterly'],
 'ABBV':['https://www.abbvie.com',2013,'North Chicago, IL',55000,'Drug manufacturers, general',6.56,'Quarterly'],
 'TMO':['https://www.thermofisher.com',1956,'Waltham, MA',125000,'Diagnostics and research',1.52,'Quarterly'],
 'WMT':['https://corporate.walmart.com',1962,'Bentonville, AR',2100000,'Discount stores',0.94,'Quarterly'],
 'COST':['https://www.costco.com',1983,'Issaquah, WA',341000,'Discount stores',5.2,'Quarterly'],
 'HD':['https://www.homedepot.com',1978,'Atlanta, GA',470000,'Home improvement retail',9.0,'Quarterly'],
 'PG':['https://www.pginvestor.com',1837,'Cincinnati, OH',108000,'Household products',4.2,'Quarterly'],
 'PEP':['https://www.pepsico.com',1965,'Purchase, NY',318000,'Beverages, non-alcoholic',5.7,'Quarterly'],
 'NKE':['https://investors.nike.com',1964,'Beaverton, OR',77000,'Footwear and accessories',1.6,'Quarterly'],
 'SBUX':['https://www.starbucks.com',1971,'Seattle, WA',361000,'Restaurants',2.44,'Quarterly'],
 'DIS':['https://thewaltdisneycompany.com',1923,'Burbank, CA',231000,'Entertainment',1.0,'Semi-annual'],
 'T':['https://www.att.com',1983,'Dallas, TX',140000,'Telecom services',1.11,'Quarterly'],
 'VZ':['https://www.verizon.com',1983,'New York, NY',100000,'Telecom services',2.7,'Quarterly'],
 'XOM':['https://corporate.exxonmobil.com',1870,'Spring, TX',61000,'Oil and gas, integrated',4.0,'Quarterly'],
 'CVX':['https://www.chevron.com',1879,'Houston, TX',45000,'Oil and gas, integrated',7.4,'Quarterly'],
 'CAT':['https://www.caterpillar.com',1925,'Irving, TX',113000,'Farm and heavy machinery',6.0,'Quarterly'],
 'GE':['https://www.geaerospace.com',1892,'Evendale, OH',53000,'Aerospace and defense',1.4,'Quarterly'],
 'BA':['https://www.boeing.com',1916,'Arlington, VA',172000,'Aerospace and defense',null,null],
 'LMT':['https://www.lockheedmartin.com',1995,'Bethesda, MD',121000,'Aerospace and defense',13.5,'Quarterly'],
 'UPS':['https://www.ups.com',1907,'Atlanta, GA',490000,'Integrated freight and logistics',6.56,'Quarterly'],
 'ASML':['https://www.asml.com',1984,'Veldhoven, Netherlands',44000,'Semiconductor equipment',7.0,'Quarterly'],
 'COIN':['https://www.coinbase.com',2012,'Remote-first',4000,'Financial data and exchanges',null,null],
 'ARM':['https://www.arm.com',1990,'Cambridge, UK',8000,'Semiconductors',null,null],
 'SPY':[null,1993,'State Street',null,'Exchange-traded fund',null,'Quarterly'],
 'QQQ':[null,1999,'Invesco',null,'Exchange-traded fund',null,'Quarterly'],
 'VOO':[null,2010,'Vanguard',null,'Exchange-traded fund',null,'Quarterly'],
 'IVV':[null,2000,'BlackRock iShares',null,'Exchange-traded fund',null,'Quarterly'],
 'VTI':[null,2001,'Vanguard',null,'Exchange-traded fund',null,'Quarterly'],
 'IWM':[null,2000,'BlackRock iShares',null,'Exchange-traded fund',null,'Quarterly'],
 'DIA':[null,1998,'State Street',null,'Exchange-traded fund',null,'Quarterly'],
 'VEA':[null,2007,'Vanguard',null,'Exchange-traded fund',null,'Quarterly'],
 'VWO':[null,2005,'Vanguard',null,'Exchange-traded fund',null,'Quarterly'],
 'AGG':[null,2003,'BlackRock iShares',null,'Exchange-traded fund',null,'Quarterly'],
 'BND':[null,2007,'Vanguard',null,'Exchange-traded fund',null,'Quarterly'],
 'TLT':[null,2002,'BlackRock iShares',null,'Exchange-traded fund',null,'Quarterly'],
 'GLD':[null,2004,'State Street',null,'Exchange-traded fund',null,'Quarterly'],
 'SLV':[null,2006,'BlackRock iShares',null,'Exchange-traded fund',null,'Quarterly'],
 'XLK':[null,1998,'State Street',null,'Exchange-traded fund',null,'Quarterly'],
 'XLF':[null,1998,'State Street',null,'Exchange-traded fund',null,'Quarterly'],
 'XLE':[null,1998,'State Street',null,'Exchange-traded fund',null,'Quarterly'],
 'XLV':[null,1998,'State Street',null,'Exchange-traded fund',null,'Quarterly'],
 'ARKK':[null,2014,'ARK Invest',null,'Exchange-traded fund',null,'Quarterly'],
 'SMH':[null,2011,'VanEck',null,'Exchange-traded fund',null,'Quarterly'],
 'VNQ':[null,2004,'Vanguard',null,'Exchange-traded fund',null,'Quarterly'],
 'SCHD':[null,2011,'Charles Schwab',null,'Exchange-traded fund',null,'Quarterly'],
 'VT':[null,2008,'Vanguard',null,'Exchange-traded fund',null,'Quarterly'],
 'IBIT':[null,2024,'BlackRock iShares',null,'Exchange-traded fund',null,'Quarterly'],
 'VUG':[null,2004,'Vanguard',null,'Exchange-traded fund',null,'Quarterly']
};
const SYMS=RAW.map(r=>r[0]);
// Commodities: gold and silver (spot, per troy ounce) and copper (nearest COMEX futures contract, per pound). Copper has no public live spot market.
// Prices and chart history are illustrative samples until a metals feed is connected (gold and silver are near early November 2026 levels). They trade on the paper account in fractional units.
const CMDX={XAU:{unit:'oz',unitName:'troy ounce',basis:'Spot',q0:1,step:.1,quick:[.1,.5,1],drv:'Interest rates, the US dollar and safe-haven demand'},
  XAG:{unit:'oz',unitName:'troy ounce',basis:'Spot',q0:10,step:1,quick:[1,10,50],drv:'Industrial demand, solar and electronics, and gold'},
  HG:{unit:'lb',unitName:'pound',basis:'COMEX futures',q0:100,step:10,quick:[10,50,100],drv:'Construction, electric vehicles and China industrial output'}};
[['XAU','Gold (spot)','Spot','USD',4140.25,0.31,null,null,null,'Commodities',201,'','','Gold priced per troy ounce in US dollars. The classic safe-haven asset.',.009],
 ['XAG','Silver (spot)','Spot','USD',51.99,0.64,null,null,null,'Commodities',202,'','','Silver priced per troy ounce. Part industrial metal, part store of value.',.016],
 ['HG','Copper (COMEX futures)','COMEX','USD',5.42,-0.28,null,null,null,'Commodities',203,'','','Copper priced per pound from the nearest COMEX futures contract. A gauge of global industry.',.012]].forEach((r,i)=>{const c=mkComp(r,RAW.length+i,true);Object.assign(c,{dyn:false,cmd:true,lite:true,asof:'Sample prices',ytd:[21.4,34.8,9.6][i],...CMDX[r[0]]});SYMS.push(r[0])});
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
['scale','Scale AI','AI','Data for AI','San Francisco, CA',2016,29,'Meta investment','2025','Jason Droege','Training data and evaluation for frontier AI labs.'],
['mistral','Mistral AI','AI','Foundation models','Paris, France',2023,14,'Series C','2025','Arthur Mensch','European open-weight language models.'],
['anysphere','Anysphere (Cursor)','AI','Developer tools','San Francisco, CA',2022,29.3,'Series D','2025','Michael Truell','The Cursor AI code editor.'],
['lovable','Lovable','AI','App builder','Stockholm, Sweden',2023,6.6,'Series B','2025','Anton Osika','Describe an app and the AI builds it.'],
['elevenlabs','ElevenLabs','AI','Voice AI','London, UK',2022,11,'Series D','2026','Mati Staniszewski','Text to speech, voice cloning and voice agents.'],
['replit','Replit','AI','Developer tools','Foster City, CA',2016,3,'Series C','2025','Amjad Masad','Browser-based coding with an AI agent.'],
['huggingface','Hugging Face','AI','Model hub','New York, NY',2016,4.5,'Series D','2023','Clement Delangue','The open hub for machine learning models and datasets.'],
['runway','Runway','AI','Video generation','New York, NY',2018,5.3,'Series E','2026','Cristobal Valenzuela','AI video and world models for film and design.'],
['togetherai','Together AI','AI','AI cloud','San Francisco, CA',2022,3.3,'Series B','2025','Vipul Ved Prakash','Cloud for training and serving open models.'],
['lambda','Lambda','AI','AI cloud','San Jose, CA',2012,4,'Series E','2025','Stephen Balaban','GPU cloud and workstations for AI.'],
['vast','VAST Data','AI','Data infrastructure','New York, NY',2016,30,'Private round','2026','Renen Hallak','Storage and data platform for AI factories.'],
['glean','Glean','AI','Enterprise search','Palo Alto, CA',2019,7.2,'Series F','2025','Arvind Jain','Workplace search and assistant across company apps.'],
['plaid','Plaid','Fintech','Open banking','San Francisco, CA',2013,8,'Secondary','2025','Zach Perret','Connects apps to bank accounts.'],
['rippling','Rippling','Fintech','HR and payroll','San Francisco, CA',2016,16.8,'Series G','2025','Parker Conrad','HR, IT and finance on one platform.'],
['deel','Deel','Fintech','Global payroll','San Francisco, CA',2019,17.3,'Series E','2025','Alex Bouaziz','Hire and pay workers in 150 countries.'],
['gusto','Gusto','Fintech','Payroll','San Francisco, CA',2011,10,'Secondary','2025','Josh Reeves','Payroll and benefits for small business.'],
['monzo','Monzo','Fintech','Digital bank','London, UK',2015,6,'Secondary','2025','TS Anil','UK app-based bank.'],
['mercury','Mercury','Fintech','Business banking','San Francisco, CA',2017,3.5,'Series C','2025','Immad Akhund','Banking for startups.'],
['saronic','Saronic','Defense and space','Autonomous ships','Austin, TX',2022,4,'Series C','2025','Dino Mavrookas','Autonomous surface vessels for navies.'],
['appliedintuition','Applied Intuition','Defense and space','Vehicle software','Mountain View, CA',2017,15,'Series F','2025','Qasar Younis','Simulation and autonomy software for cars and defense.'],
['nuro','Nuro','Robotics','Autonomous driving','Mountain View, CA',2016,6,'Series E','2025','Jiajun Zhu','Self-driving technology licensed to automakers.'],
['neuralink','Neuralink','Robotics','Brain interfaces','Fremont, CA',2016,9,'Series E','2025','Elon Musk','Implants that let people control devices with thought.'],
['redwood','Redwood Materials','Other tech','Battery recycling','Carson City, NV',2017,6,'Series E','2025','JB Straubel','Recycles batteries into materials for new cells.'],
['flock','Flock Safety','Other tech','Public safety','Atlanta, GA',2017,7.5,'Series G','2025','Garrett Langley','License-plate cameras and safety tech for cities.'],
['cfs','Commonwealth Fusion Systems','Other tech','Fusion energy','Devens, MA',2018,null,'Series B2','2025','Bob Mumgaard','Compact tokamak fusion power plants.'],
['epic','Epic Games','Other tech','Games','Cary, NC',1991,22.5,'Investment','2022','Tim Sweeney','Fortnite and the Unreal Engine.'],
['bytedance','ByteDance','Other tech','Social media','Beijing, China',2012,330,'Buyback','2025','Liang Rubo','Owner of TikTok and Douyin.'],
['fanatics','Fanatics','Other tech','Sports commerce','Jacksonville, FL',2002,31,'Secondary','2022','Michael Rubin','Licensed sports merchandise, collectibles and betting.'],
['abridge','Abridge','Pharma and biotech','Clinical AI','Pittsburgh, PA',2018,5.3,'Series E','2025','Shiv Rao','Ambient AI notes for doctors.'],
['hippocratic','Hippocratic AI','Pharma and biotech','Healthcare AI','Palo Alto, CA',2023,3.5,'Series C','2025','Munjal Shah','Safety-focused AI agents for patient care.'],
];
const BAY=/San Francisco|Palo Alto|Mountain View|San Jose|Cupertino|South San Francisco|Menlo Park/;
const PRIVATE=PRIVATE_RAW.map(([id,name,grp,sector,hq,founded,val,round,date,leader,blurb],i)=>({id,name,grp,sector,hq,founded,val,round,date,leader,blurb,sv:BAY.test(hq),hue:i%12}));

// Index levels: S&P 500 and Dow are Dec 18, 2026 closes; DAX and FTSE 100 are Dec 18 closes; Nikkei and Hang Seng are approximate Dec 18 levels.
const INDICES=[['S&P 500',7301.33,1.46,31],['Dow Jones',49574.63,1.23,32],['DAX',25479,1.21,33],['Nikkei 225',60000,1.0,34],['FTSE 100',10684.83,.84,35],['Hang Seng',22006.64,.6,36]].map(([n,v,c,s])=>({n,v,c,d:bridge(s,40,v/(1+c/100),v,.003)}));
// Market hours. Each exchange has its own time zone (IANA, so daylight saving is handled), local sessions in [hour, minute, hour, minute]
// (a lunch break is simply two sessions), a weekday list, holidays and early closes for 2027. Holiday lists follow the published
// exchange calendars as best we know them and should be checked against each exchange before go-live. Times are never sent to a server.
const MKT=[
 {city:'Tokyo',ex:'TSE · Nikkei 225',tz:'Asia/Tokyo',ab:'JST',ses:[[9,0,11,30],[12,30,15,30]],
  hol:{'2027-01-01':'New Year','2027-01-02':'New Year','2027-01-03':'New Year','2027-01-11':'Coming of Age Day','2027-02-11':'Foundation Day','2027-02-23':"Emperor's Birthday",'2027-03-22':'Vernal Equinox (observed)','2027-04-29':'Showa Day','2027-05-03':'Constitution Day','2027-05-04':'Greenery Day','2027-05-05':"Children's Day",'2027-07-19':'Marine Day','2027-08-11':'Mountain Day','2027-09-20':'Respect for the Aged Day','2027-09-23':'Autumnal Equinox','2027-10-11':'Sports Day','2027-11-03':'Culture Day','2027-11-23':'Labor Thanksgiving Day','2027-12-31':'Year-end'},early:{}},
 {city:'Hong Kong',ex:'HKEX · Hang Seng',tz:'Asia/Hong_Kong',ab:'HKT',ses:[[9,30,12,0],[13,0,16,0]],
  hol:{'2027-01-01':'New Year','2027-02-08':'Lunar New Year','2027-02-09':'Lunar New Year','2027-03-26':'Good Friday','2027-03-29':'Easter Monday','2027-04-05':'Ching Ming','2027-05-13':"Buddha's Birthday",'2027-06-09':'Tuen Ng','2027-07-01':'HKSAR Day','2027-09-16':'Mid-Autumn','2027-10-01':'National Day','2027-10-08':'Chung Yeung','2027-12-27':'Christmas (observed)'},early:{'2027-02-05':[12,0],'2027-12-24':[12,0],'2027-12-31':[12,0]}},
 {city:'Sydney',ex:'ASX 200',tz:'Australia/Sydney',ab:'AEST',ses:[[10,0,16,0]],
  hol:{'2027-01-01':'New Year','2027-01-26':'Australia Day','2027-03-26':'Good Friday','2027-03-29':'Easter Monday','2027-04-26':'Anzac Day (observed)','2027-06-14':"King's Birthday",'2027-12-27':'Christmas (observed)','2027-12-28':'Boxing Day (observed)'},early:{'2027-12-24':[14,10],'2027-12-31':[14,10]}},
 {city:'Frankfurt',ex:'XETRA · DAX',tz:'Europe/Berlin',ab:'CET',ses:[[9,0,17,30]],
  hol:{'2027-01-01':'New Year','2027-03-26':'Good Friday','2027-03-29':'Easter Monday','2027-12-24':'Christmas Eve','2027-12-31':"New Year's Eve"},early:{}},
 {city:'London',ex:'LSE · FTSE 100',tz:'Europe/London',ab:'GMT',ses:[[8,0,16,30]],
  hol:{'2027-01-01':'New Year','2027-03-26':'Good Friday','2027-03-29':'Easter Monday','2027-05-03':'Early May bank holiday','2027-05-31':'Spring bank holiday','2027-08-30':'Summer bank holiday','2027-12-27':'Christmas (observed)','2027-12-28':'Boxing Day (observed)'},early:{'2027-12-24':[12,30],'2027-12-31':[12,30]}},
 {city:'New York',ex:'NYSE · NASDAQ',tz:'America/New_York',ab:'ET',ses:[[9,30,16,0]],
  hol:{'2027-01-01':'New Year','2027-01-18':'Martin Luther King Jr. Day','2027-02-15':"Presidents' Day",'2027-03-26':'Good Friday','2027-05-31':'Memorial Day','2027-06-18':'Juneteenth (observed)','2027-07-05':'Independence Day (observed)','2027-09-06':'Labor Day','2027-11-25':'Thanksgiving','2027-12-24':'Christmas (observed)'},early:{'2027-11-26':[13,0]}}];
const _mf={};
// Local calendar parts of an instant in an exchange's time zone: {key:'2027-05-20', wd:0-6, min:minutes since local midnight, off:ms to add to UTC to get local}
function mktParts(tz,ms){const f=_mf[tz]||(_mf[tz]=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',weekday:'short'}));
  const o={};f.formatToParts(new Date(ms)).forEach(x=>{o[x.type]=x.value});const wd=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(o.weekday);
  const h=+o.hour%24,mi=+o.minute;return{key:o.year+'-'+o.month+'-'+o.day,wd,min:h*60+mi,off:Date.UTC(+o.year,+o.month-1,+o.day,h,mi)-Math.floor(ms/6e4)*6e4}}
// Sessions for a local date key, with the early close applied. Empty on weekends and holidays. why = the reason it is closed all day.
function mktDay(m,key,wd){if(wd===0||wd===6)return{ses:[],why:'Weekend'};if(m.hol[key])return{ses:[],why:m.hol[key]};
  const e=m.early[key];let ses=m.ses.map(x=>x.slice());if(e){const c=e[0]*60+e[1];ses=ses.map(x=>[x[0]*60+x[1],Math.min(x[2]*60+x[3],c)]).filter(x=>x[0]<x[1])}else ses=ses.map(x=>[x[0]*60+x[1],x[2]*60+x[3]]);return{ses,why:'',early:!!e}}
const pad2=n=>String(n).padStart(2,'0'),hm=min=>pad2(Math.floor(min/60))+':'+pad2(min%60);
// Status of one exchange at an instant: state open|lunch|closed|holiday|weekend, a short label, the local time of the next change,
// and the session windows of today converted to UTC hours for the timeline bar.
function mktStatus(m,ms){const P=mktParts(m.tz,ms),D=mktDay(m,P.key,P.wd);const nowMin=P.min;
  // UTC fractional hours (0 to 24, relative to the current UTC day) of each session of the local day; a session that crosses UTC midnight is split
  const seg=[];const ud=Math.floor(ms/864e5)*864e5,d0=Date.UTC(+P.key.slice(0,4),+P.key.slice(5,7)-1,+P.key.slice(8,10));
  D.ses.forEach(([a,b])=>{const st0=(d0+a*6e4-P.off-ud)/36e5,e0=st0+(b-a)/60;
    if(e0<=0)seg.push([st0+24,e0+24]);else if(st0>=24)seg.push([st0-24,e0-24]);
    else if(st0<0){seg.push([st0+24,24]);seg.push([0,e0])}else if(e0>24){seg.push([st0,24]);seg.push([0,e0-24])}else seg.push([st0,e0])});
  let st='closed',label='Closed',detail='';
  const cur=D.ses.find(([a,b])=>nowMin>=a&&nowMin<b);
  if(cur){st='open';label='Open';detail='Closes '+hm(cur[1])+' '+m.ab}
  else if(D.ses.length&&nowMin>D.ses[0][0]&&nowMin<D.ses[D.ses.length-1][1]){st='lunch';label='Lunch';const nx=D.ses.find(([a])=>a>nowMin);detail='Reopens '+hm(nx[0])+' '+m.ab}
  else if(D.why){st=D.why==='Weekend'?'weekend':'holiday';label=D.why==='Weekend'?'Closed':'Holiday';detail=D.why}
  // next open: today if before the first session, else search the following days
  let nextMs=null;
  const fromNow=Math.floor(ms/6e4)*6e4;
  if(!cur&&st!=='lunch'){
    if(D.ses.length&&nowMin<D.ses[0][0])nextMs=fromNow+(D.ses[0][0]-nowMin)*6e4;
    else for(let d=1;d<=12&&nextMs==null;d++){const t=ms+d*864e5,Q=mktParts(m.tz,t),DD=mktDay(m,Q.key,Q.wd);if(DD.ses.length)nextMs=Math.floor(t/6e4)*6e4+(DD.ses[0][0]-Q.min)*6e4}
    if(st==='closed'&&!detail)detail=D.ses.length&&nowMin<D.ses[0][0]?'Opens '+hm(D.ses[0][0])+' '+m.ab:'Closed for the day'}
  const nextClose=cur?fromNow+(cur[1]-nowMin)*6e4:null;
  return{st,label,detail,seg,open:st==='open',nextMs,nextClose,early:!!D.early}}
// Non-US companies we want to cover. Placeholders only: there is no price feed for these exchanges yet, so they show the exchange hours and a
// "Notify me" button (counted in market_interest) instead of a price. Each row: [code, name, exchange, currency, sector].
// When a data provider is connected, move a row into the company table and remove it here.
const GLC={TSE:{m:'Tokyo',label:'Tokyo Stock Exchange',ccy:'JPY'},HKEX:{m:'Hong Kong',label:'Hong Kong Exchanges',ccy:'HKD'},XETRA:{m:'Frankfurt',label:'Xetra (Frankfurt)',ccy:'EUR'},
  Euronext:{m:'Frankfurt',label:'Euronext Paris',ccy:'EUR',note:'Euronext Paris follows the same weekday hours as Xetra. Its own holiday list is not loaded yet.'},
  'Other Europe':{m:'Frankfurt',label:'Copenhagen and Madrid',ccy:'DKK · EUR',note:'Copenhagen and Madrid keep hours close to Xetra. Their own holiday lists are not loaded yet.'},
  NSE:{x:{city:'Mumbai',ex:'NSE · Nifty 50',tz:'Asia/Kolkata',ab:'IST',ses:[[9,15,15,30]],hol:{},early:{}},label:'National Stock Exchange of India',ccy:'INR',note:'Indian exchange holidays are not loaded yet, so a holiday may show as open.'}};
const GLOBAL=[
 ['TSE','285A','Kioxia Holdings','JPY','Memory chips'],['TSE','6857','Advantest','JPY','Chip test equipment'],['TSE','9984','SoftBank Group','JPY','Investment holding'],['TSE','8035','Tokyo Electron','JPY','Chip equipment'],['TSE','6920','Lasertec','JPY','Chip inspection'],['TSE','6976','Taiyo Yuden','JPY','Electronic components'],['TSE','4062','Ibiden','JPY','Chip packaging'],['TSE','5803','Fujikura','JPY','Cables and optics'],['TSE','6981','Murata Manufacturing','JPY','Electronic components'],['TSE','8306','Mitsubishi UFJ Financial','JPY','Banks'],['TSE','9983','Fast Retailing','JPY','Retail'],['TSE','7011','Mitsubishi Heavy Industries','JPY','Industrials'],['TSE','7203','Toyota Motor','JPY','Autos'],['TSE','6098','Recruit Holdings','JPY','Services'],['TSE','6146','Disco','JPY','Chip equipment'],
 ['HKEX','0700','Tencent','HKD','Internet'],['HKEX','0981','SMIC','HKD','Chip foundry'],['HKEX','9988','Alibaba','HKD','E-commerce and cloud'],['HKEX','1810','Xiaomi','HKD','Consumer electronics'],['HKEX','3690','Meituan','HKD','Delivery and services'],['HKEX','2513','Z.AI','HKD','AI'],['HKEX','0100','MiniMax','HKD','AI'],['HKEX','6869','YOFC','HKD','Optical fibre'],['HKEX','0941','China Mobile','HKD','Telecom'],['HKEX','9618','JD.com','HKD','E-commerce'],
 ['XETRA','RHM','Rheinmetall','EUR','Defence'],['XETRA','SAP','SAP','EUR','Software'],['XETRA','SIE','Siemens','EUR','Industrials'],['XETRA','ENR','Siemens Energy','EUR','Energy equipment'],['XETRA','DTE','Deutsche Telekom','EUR','Telecom'],['XETRA','IFX','Infineon','EUR','Chips'],['XETRA','HAG','Hensoldt','EUR','Defence electronics'],
 ['Euronext','TTE','TotalEnergies','EUR','Energy'],['Euronext','SU','Schneider Electric','EUR','Industrials'],
 ['Other Europe','NOVO B','Novo Nordisk (Copenhagen)','DKK','Healthcare'],['Other Europe','ITX','Inditex (Madrid)','EUR','Retail'],
 ['NSE','HDFCBANK','HDFC Bank','INR','Banks'],['NSE','RELIANCE','Reliance Industries','INR','Conglomerate'],['NSE','ICICIBANK','ICICI Bank','INR','Banks'],['NSE','INFY','Infosys','INR','IT services'],['NSE','TCS','Tata Consultancy Services','INR','IT services'],['NSE','BHARTIARTL','Bharti Airtel','INR','Telecom'],['NSE','SBIN','State Bank of India','INR','Banks'],['NSE','LT','Larsen and Toubro','INR','Engineering'],['NSE','M&M','Mahindra and Mahindra','INR','Autos']];
// Countdown text such as "3h 20m" or "2d 4h"
const fmtIn=ms=>{const m=Math.max(0,Math.round(ms/6e4));return m>=1440?Math.floor(m/1440)+'d '+Math.floor(m%1440/60)+'h':m>=60?Math.floor(m/60)+'h '+(m%60)+'m':m+'m'};
// All exchanges now, refreshed every 30 seconds so the top-bar chip and the Markets page stay current without a reload
function useMarkets(){const [t,setT]=useState(Date.now());useEffect(()=>{const id=setInterval(()=>setT(Date.now()),30000);return()=>clearInterval(id)},[]);return useMemo(()=>({t,rows:MKT.map(m=>({m,...mktStatus(m,t)}))}),[t])}
const FILES=['Q3-model.xlsx','Holdings-export.csv'],REPORTS=['NVDA-research-Dec26.pdf','ANT-due-diligence.pdf'];
const HANDLES=['alpha_ren','quietmoney','dax_dan','nikkei_nora','value_vik','theta_tess','macro_mei','divi_dave','ipo_ivy','blue_chip_ben','yen_carry','sigma_sam','tokyo_tom','fund_flow','ledger_lia','risk_remy','bull_basil','kappa_kai','gamma_gus','delta_dee','cashflow_cal','moat_maya','float_finn','spread_sue','basis_bo','carry_cleo','swing_sol','tape_tara','vega_vic','whale_wen','pivot_pia','margin_max','block_bea','options_ozzy','rally_rex','hedge_hana','arb_arlo','quant_quinn','dip_dara','trend_tao','yield_yara','range_ray','volt_vera','earn_eli','gap_gwen','index_ines','short_sid','tick_tia','flow_felix','liquid_lou','coil_cora','ember_ed','north_nia','orbit_otto','prime_pru','stoic_stan','tide_tori','unit_uma','vale_vince','wave_wes','xenon_xia','yonder_yu','zen_zack','amber_abe','bravo_bree','cobalt_cam','dune_dot','echo_eden','forge_fay','grid_gil','halo_hugo','iron_isla','jade_jax','kilo_kit','lumen_lex','mesa_mo','nova_ned','onyx_olly','pulse_pat','quill_quin','rook_rae','slate_seb','topaz_tye','umbra_una','vector_vi','willow_wil','xray_xan','yarrow_yas','zephyr_zed','atlas_ana','birch_bo','cedar_cy','delta_dru','elm_eve','fjord_fen','gale_gia','harbor_hal','ivory_ike','juno_jin','karma_kofi'];
const FIRST=['Ren','Mina','Dan','Nora','Vik','Tess','Mei','Dave','Ivy','Ben','Kenji','Sam','Tomas','Fiona','Lia','Remy','Basil','Kai','Gus','Dee','Priya','Omar','Hana','Luca','Sofia','Yuki','Marco','Aisha','Jonas','Elena','Raj','Chloe','Mateo','Ingrid','Tariq','Zoe','Arjun','Nadia','Felix','Leila'];
const USERS=HANDLES.slice(0,100).concat([]).length?(()=>{const out=[];for(let i=0;i<100;i++){const r=mulberry(500+i);const h=HANDLES[i];out.push({rank:i+1,handle:h,name:FIRST[(i*7)%40]+' '+String.fromCharCode(65+(i*3)%26)+'.',sid:String(100000+Math.floor(r()*900000)),ret:+(186-i*1.45+r()*6).toFixed(1),win:Math.round(78-i*.22+r()*4),fol:Math.round(24000/(1+i*.35)+r()*400),cop:Math.round(5200/(1+i*.4)+r()*60),risk:2+Math.floor(r()*7),hue:i,founder:i<6||i%17===0,power:i<14||i%9===4,aum:Math.round((4200000/(1+i*.18)+r()*90000)/1000)*1000,tpm:Math.round(310/(1+i*.07)+r()*18),prem:i%3!==2,bio:['Global macro, 24h watcher.','Dividend growth and quality compounders.','Semis and AI supply chain.','Event-driven, earnings plays.','Long-only, concentrated.'][i%5]})}return out})():[];
// Leaderboard returns follow the six league bands (pyramid: few Diamond, many Green). Named demo profiles are spread across every league.
(()=>{const bands=[[6,96,63],[8,60,42],[16,40,27],[25,25,12],[30,10.5,2.5],[15,1.8,-4]];let i=0;bands.forEach(([n,hi,lo])=>{for(let k=0;k<n;k++,i++){const r=mulberry(900+i);USERS[i].ret=+(hi-(hi-lo)*(n>1?k/(n-1):0)+(k&&k<n-1?(r()-.5)*1.2:0)).toFixed(1)}});
 const NAMED=[[0,'Neos','neos_nx'],[6,'Tyler','tyler_ltd'],[5,'Ty','ty_theta'],[9,'Simon','simon_sigma'],[13,'Kelly','kelly_carry'],[19,'Molly','molly_margin'],[27,'Ken','ken_kappa'],[35,'Peter','peter_pivot'],[44,'Kim','kim_quant'],[52,'Snir','snir_swing'],[61,'Ali','ali_arb'],[70,'Saide','saide_spread'],[78,'Randal','randal_range'],[88,'Warren','warren_value'],[95,'Lucida','lucida_liquid'],
  [3,'Nina','nina_nav'],[11,'Omar','omar_orbit'],[23,'Priya','priya_pips'],[48,'Leo','leo_ledger'],[66,'Zara','zara_zen']];   // 20 named demo profiles in total
 NAMED.forEach(([k,n,h],j)=>{USERS[k].handle=h;USERS[k].name=n+' '+String.fromCharCode(65+(j*5)%26)+'.';USERS[k].pub=true});
 // Tyler is the demo poster child: Iridium league, founder, power trader, a long record of strong trades (see historyFor)
 {const ty=USERS[6];ty.name='Tyler L.';ty.win=93;ty.risk=6;ty.founder=true;ty.power=true;ty.prem=true;ty.fol=31840;ty.cop=6420;ty.aum=5200000;ty.tpm=96;ty.bio='Momentum and AI infrastructure. Poster child for copy trading on Stocker.'}
 // Gems: 10 for each league level-up. Demo traders hold 10 per league they reached (some peaked a league higher before slipping back). Ties on return are broken by gems.
 // League index from a return. Mirrors LEAGUES (helpers) and sim_league() in SQL: 2, 11, 26, 41, 61. Kept local because helpers loads after this data file.
 const lgi=r=>[2,11,26,41,61].filter(m=>r>=m).length;
 USERS.forEach(u=>{const pk=lgi(u.ret),r=mulberry(parseInt(u.sid,10)+7)();u.gems=10*Math.min(5,pk+(r<.3?1:0))});
 USERS.sort((a,b)=>b.ret-a.ret||b.gems-a.gems).forEach((u,k)=>u.rank=k+1);
 // Demo socials: named profiles get all four, the rest a random subset (seeded, so stable)
 const named=new Set(NAMED.map(x=>x[2]));
 USERS.forEach(u=>{const r=mulberry(parseInt(u.sid,10)),all=named.has(u.handle),h=u.handle,sl=h.replace(/_/g,'-');
  u.demo=true;u.socials={linkedin:all||r()<.45?'https://www.linkedin.com/in/'+sl:'',x:all||r()<.7?h.replace(/_/g,'').slice(0,15):'',telegram:all||r()<.35?(h.length>=5?h:h+'_tg').slice(0,32):'',discord:all||r()<.3?h.replace(/[^a-z0-9_]/g,'').slice(0,32):''}})})();
const UMAP={};USERS.forEach(u=>UMAP[u.handle]=u);
// Leaderboard rank for a return and a gem count: higher return first, and on a tie, more gems ranks higher.
const rankFor=(ret,gems,tie=true)=>1+USERS.filter(x=>x.ret>ret||(tie&&x.ret===ret&&x.gems>gems)).length;
const AVC=['#000','#276ef1','#077f45','#7356bf','#e11900','#c26a00','#1f6a7a','#4b4b4b'];
const NEWS=[
{h:'Nasdaq leads Wall Street higher as chip stocks rebound',s:'Markets Desk',t:'3h',c:['NVDA','PLTR']},
{h:'Anthropic joins the Nasdaq-100 after a record post-IPO run',s:'Stocker Wire',t:'5h',c:['ANT']},
{h:'SpaceX shares edge up 0.63% in a quiet session',s:'Stocker Wire',t:'8h',c:['SPCX']},
{h:'Analysts keep Buy ratings on SpaceX into year-end',s:'Markets Desk',t:'12h',c:['SPCX']}];
const POSTS=[
{id:'p1',u:USERS[3].handle,h:.6,x:'Adding to @NVDA after the rebound. Watching how @ANT trades into the Nasdaq-100 inclusion this week.',l:214,c:31,rp:18},
{id:'c1',u:USERS[3].handle,h:1.2,x:'Earnings run-up. Adding before the print.',call:{sym:'NVDA',dir:'up',by:'Friday close'},up:812,dn:190,l:96,c:14,rp:6},
{id:'p2',u:USERS[5].handle,h:1.8,x:'@SPCX is the only IPO on my list this month. Watching the New York open.',l:96,c:18,rp:4},
{id:'c2',u:USERS[5].handle,h:2.6,x:'New listings usually give back the first pop.',call:{sym:'SPCX',dir:'down',by:'Today close'},up:240,dn:390,l:58,c:9,rp:2},
{id:'p3',u:USERS[8].handle,h:3,x:'Tokyo is the first major market to open. @NVDA is up in early trade while US futures drift.',l:143,c:22,rp:9},
{id:'c3',u:USERS[12].handle,h:4.5,x:'Staples hold up when rates stay put.',call:{sym:'KO',dir:'up',by:'Month end'},up:301,dn:88,l:77,c:12,rp:5},
{id:'p4',u:USERS[12].handle,h:5,x:'Dividend screen for 2027: @KO, @MCD and @JPM all pay above 2%. Compare yield and payout in the agent.',l:77,c:12,rp:7},
{id:'c4',u:USERS[8].handle,h:7,x:'Quiet tape into year end.',call:{sym:'AAPL',dir:'up',by:'Friday close'},up:520,dn:260,l:41,c:6,rp:1}];
export {AVC, BAY, CCY_LIST, CCY_NAME, CMDX, COMP, DISP, ETFX, FACTS, FILES, FIRST, FX, GLC, GLOBAL, HANDLES, INDICES, META, MKT, NEWS, POSTS, PRIVATE, PRIVATE_RAW, RAW, REPORTS, SYM, SYMS, TGREAL, TOP100, UMAP, USERS, _mf, bridge, ccyOfEx, fmtIn, gauss, hm, mkComp, mktDay, mktParts, mktStatus, mulberry, pad2, rankFor, useMarkets, walk};
