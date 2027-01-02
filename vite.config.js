import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';

// Static copies of every public page (/terms, /privacy, /company/SYMBOL) so search engines and link previews get the right
// title, description and text without running JavaScript. The React app still loads on top of them. Data comes from seo-pages.json.
// To move to your own domain, set VITE_SITE_URL in Vercel (for example https://stockerup.com) and redeploy.
const DEFAULT_SITE='https://stockr-term.vercel.app';
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const jsonLd=o=>JSON.stringify(o).replace(/</g,'\\u003c');

function seoPages(){
  let root='',out='dist';
  return {
    name:'stocker-seo-pages',apply:'build',
    configResolved(c){root=c.root;out=join(c.root,c.build.outDir)},
    closeBundle(){
      const site=(process.env.VITE_SITE_URL||DEFAULT_SITE).replace(/\/+$/,'');
      // Static legal text names the domain in email addresses: follow VITE_SITE_URL when it is set.
      const host=site.replace(/^https?:\/\//,'').replace(/^www\./,'');
      const raw=readFileSync(join(root,'seo-pages.json'),'utf8');
      const data=JSON.parse(process.env.VITE_SITE_URL?raw.split('stockerup.com').join(host):raw);
      const indexPath=join(out,'index.html');if(!existsSync(indexPath))return;
      let base=readFileSync(indexPath,'utf8');
      // 1) point the home page at the real site address
      base=base.split(DEFAULT_SITE).join(site);writeFileSync(indexPath,base);
      const urls=[{loc:site+'/',pri:'1.0'}];
      const make=({path,title,desc,body,ld})=>{
        const url=site+path;let h=base;
        h=h.replace(/<title>[\s\S]*?<\/title>/,()=>'<title>'+esc(title)+'</title>')
          .replace(/(<meta name="description" content=")[^"]*(")/,(_,a,b)=>a+esc(desc)+b)
          .replace(/(<link rel="canonical" href=")[^"]*(")/,'$1'+url+'$2')
          .replace(/(<meta property="og:title" content=")[^"]*(")/,(_,a,b)=>a+esc(title)+b)
          .replace(/(<meta property="og:description" content=")[^"]*(")/,(_,a,b)=>a+esc(desc)+b)
          .replace(/(<meta property="og:url" content=")[^"]*(")/,(_,a,b)=>a+url+b)
          .replace(/(<meta name="twitter:title" content=")[^"]*(")/,(_,a,b)=>a+esc(title)+b)
          .replace(/(<meta name="twitter:description" content=")[^"]*(")/,(_,a,b)=>a+esc(desc)+b)
          .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,()=>'<script type="application/ld+json">'+jsonLd(ld)+'</script>')
          .replace(/<noscript>[\s\S]*?<\/noscript>/,()=>'<noscript><main style="font-family:system-ui,sans-serif;max-width:720px;margin:48px auto;padding:0 20px;line-height:1.5">'+body+'</main></noscript>');
        const dir=join(out,path);mkdirSync(dir,{recursive:true});writeFileSync(join(dir,'index.html'),h);
        urls.push({loc:url,pri:path.startsWith('/company')?'0.8':'0.3'});
      };
      const nav='<p><a href="/">Stocker home</a> · <a href="/features/ai-stock-research">AI stock research</a> · <a href="/features/trading-terminal">Trading terminal</a> · <a href="/features/paper-trading">Paper trading</a> · <a href="/about">About</a> · <a href="/careers">Careers</a> · <a href="/contact">Contact</a> · <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a></p>';
      const crumbs=(name,path)=>({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Stocker',item:site+'/'},{'@type':'ListItem',position:2,name,item:site+path}]});
      // 2) legal pages
      for(const k of ['terms','privacy']){
        const d=data.legal[k];const path='/'+k;
        const title=k==='terms'?'Terms of Service | Stocker':'Privacy Policy | Stocker';
        const desc=k==='terms'?'The terms for using Stocker: simulated trading, community content, advertising and your account.':'What Stocker collects, how it is used and the choices you have. We collect as little as we can.';
        make({path,title,desc,ld:{'@context':'https://schema.org','@graph':[{'@type':'WebPage',name:d.title,url:site+path,dateModified:'2026-12-30',isPartOf:{'@type':'WebSite',url:site+'/'}},crumbs(d.title,path)]},
          body:nav+'<h1>'+esc(d.title)+'</h1><p>Last updated '+esc(data.updated)+'</p><p>'+esc(d.intro)+'</p>'+d.secs.map(([h,t])=>'<h2>'+esc(h)+'</h2><p>'+esc(t)+'</p>').join('')});
      }
      // 2b) company pages
      const CO={about:['About Stocker | Every market, around the clock','Stocker is a 24-hour trading terminal with an AI research agent and a community of investors. Founded in 2026, with a small team in Vancouver and London.','About Stocker','<p>Stocker is a 24-hour trading terminal with an AI research agent and a community of investors. Research any company, compare it with others on one chart and practise trading on a simulated account. Free to start.</p><p>Founded in 2026. Based in Vancouver and London. A team of three, looking for partners: market data providers and exchanges, brokers and custody partners, and companies that want to reach active investors.</p>'],
        careers:['Careers | Stocker','Stocker is a small team of three in Vancouver and London. Open roles are coming soon.','Careers at Stocker','<p>Coming soon. We are a team of three in Vancouver and London and are not hiring just yet. Open roles will be listed here.</p>'],
        contact:['Contact | Stocker','Get in touch with the Stocker team about partnerships, advertising, press or support.','Contact us','<p>Partnerships, advertising, press or a question about Stocker. Use the form on this page and we will reply by email.</p>']};
      for(const k of Object.keys(CO)){const [title,desc,h,body]=CO[k];const path='/'+k;
        make({path,title,desc,ld:{'@context':'https://schema.org','@graph':[{'@type':k==='contact'?'ContactPage':k==='about'?'AboutPage':'WebPage',name:h,url:site+path,isPartOf:{'@type':'WebSite',url:site+'/'}},crumbs(h,path)]},body:nav+'<h1>'+esc(h)+'</h1>'+body});}
      // 2c) feature pages (AI stock research, terminal, paper trading, compare, copy trading) with FAQ structured data
      for(const f of (data.features||[])){const path='/features/'+f.slug;
        make({path,title:f.title,desc:f.desc,
          ld:{'@context':'https://schema.org','@graph':[{'@type':'WebPage',name:f.h1,url:site+path,description:f.desc,isPartOf:{'@type':'WebSite',url:site+'/'}},crumbs(f.name.charAt(0).toUpperCase()+f.name.slice(1),path),
            {'@type':'FAQPage',mainEntity:f.faq.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}]},
          body:nav+'<h1>'+esc(f.h1)+'</h1><p>'+esc(f.lede)+'</p><h2>What you get</h2><ul>'+f.points.map(([t,d])=>'<li><b>'+esc(t)+'</b>: '+esc(d)+'</li>').join('')+'</ul><h2>Questions</h2>'+f.faq.map(([q,a])=>'<h3>'+esc(q)+'</h3><p>'+esc(a)+'</p>').join('')
            +'<p>More: '+data.features.filter(x=>x.slug!==f.slug).map(x=>'<a href="/features/'+x.slug+'">'+esc(x.name)+'</a>').join(' · ')+'</p><p><a href="/">Try Stocker free</a>. Illustrative data. Not investment advice.</p>'});
        urls[urls.length-1].pri='0.9';
      }
      // 3) one page per company
      for(const c of data.pages){
        const path='/company/'+c.sym;const f=c.facts||[];
        const title=c.name+' ('+c.ex+': '+c.sym+'): profile, due diligence and trading | Stocker';
        const desc=c.name+' ('+c.sym+') on '+c.ex+'. '+(c.blurb||'')+' Research '+c.sym+' with agentic due diligence, compare it with other companies on one chart and practise trading on a simulated account.';
        const rel=data.pages.filter(x=>x.sym!==c.sym&&x.sector===c.sector).slice(0,8);
        const ld={'@context':'https://schema.org','@graph':[
          {'@type':'Corporation',name:c.name,tickerSymbol:c.ex+': '+c.sym,description:c.blurb||undefined,url:f[0]||undefined,foundingDate:f[1]?String(f[1]):undefined,address:f[2]?{'@type':'PostalAddress',addressLocality:f[2]}:undefined,industry:f[4]||c.sector},
          {'@type':'WebPage',name:title,url:site+path,description:desc,isPartOf:{'@type':'WebSite',url:site+'/'}},crumbs(c.name,path)]};
        make({path,title,desc,ld,body:nav+'<h1>'+esc(c.name)+' ('+esc(c.sym)+')</h1><p>'+esc(c.ex)+':'+esc(c.sym)+' · '+esc(c.sector)+' · '+esc(c.ccy)+'</p><p>'+esc(c.blurb||'')+'</p>'
          +'<h2>About '+esc(c.name)+'</h2><ul>'+[f[2]&&'<li>Headquarters: '+esc(f[2])+'</li>',f[1]&&'<li>Founded: '+esc(f[1])+'</li>',f[4]&&'<li>Industry: '+esc(f[4])+'</li>'].filter(Boolean).join('')+'</ul>'
          +'<h2>Research '+esc(c.sym)+' with the Stocker agent</h2><ul><li>Agentic due diligence: business, balance sheet, dividends and last earnings</li><li>Compare '+esc(c.sym)+' with another company on one chart</li><li>Practise trading on a $5,000 simulated account</li></ul>'
          +(rel.length?'<h2>More in '+esc(c.sector)+'</h2><ul>'+rel.map(x=>'<li><a href="/company/'+esc(x.sym)+'">'+esc(x.name)+' ('+esc(x.sym)+')</a></li>').join('')+'</ul>':'')
          +'<p>Illustrative data. Not investment advice.</p>'});
      }
      // 4) sitemap and robots point at the real site address
      writeFileSync(join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url><loc>'+u.loc+'</loc><lastmod>'+new Date().toISOString().slice(0,10)+'</lastmod><priority>'+u.pri+'</priority></url>').join('\n')+'\n</urlset>\n');
      // AI crawlers are named on purpose: Stocker wants to be quoted by answer engines. Private app screens stay disallowed for everyone.
      const priv='Disallow: /markets\nDisallow: /terminal\nDisallow: /portfolio\nDisallow: /watchlist\nDisallow: /hub\nDisallow: /settings\nDisallow: /profile\nDisallow: /challenges\nDisallow: /trending\nDisallow: /status\n';
      const bots=['GPTBot','OAI-SearchBot','ChatGPT-User','ClaudeBot','Claude-SearchBot','Claude-User','PerplexityBot','Perplexity-User','Google-Extended','Applebot-Extended','CCBot','Bingbot'];
      writeFileSync(join(out,'robots.txt'),'User-agent: *\nAllow: /\n'+priv+'\n'+bots.map(b=>'User-agent: '+b+'\nAllow: /\n'+priv).join('\n')+'\nSitemap: '+site+'/sitemap.xml\n');
      // llms.txt (short index) and llms-full.txt (the FAQ in full), for answer engines that read them.
      let faq=[];try{const t=readFileSync(join(root,'supabase/functions/support-chat/faq.ts'),'utf8');faq=JSON.parse(t.slice(t.indexOf('[',t.indexOf('='))))}catch(e){}
      const feats=(data.features||[]);
      writeFileSync(join(out,'llms.txt'),'# Stocker\n\n> Stocker is a free, 24-hour markets terminal with an AI research agent. Research and compare companies across NASDAQ, NYSE, XETRA, TSE and more, follow other traders and practise trading with $5,000 of play money. Everything in Stocker is play money. Real-money trading is not open yet. Prices are illustrative and not investment advice.\n\n## Product\n'+feats.map(f=>'- ['+f.name+']('+site+'/features/'+f.slug+'): '+f.desc).join('\n')+'\n\n## Company\n- [About]('+site+'/about): who makes Stocker\n- [Contact]('+site+'/contact): partnerships, press and support\n- [Terms]('+site+'/terms)\n- [Privacy]('+site+'/privacy)\n\n## Optional\n- [Full FAQ]('+site+'/llms-full.txt)\n- [Sitemap]('+site+'/sitemap.xml)\n');
      writeFileSync(join(out,'llms-full.txt'),'# Stocker: questions and answers\n\nStocker ('+site+') is a free 24-hour markets terminal with an AI research agent and play-money trading. Nothing in Stocker is investment advice.\n\n'+faq.map(([q,a])=>'## '+q+'\n'+a).join('\n\n')+'\n\n'+feats.map(f=>'## '+f.h1+'\n'+f.lede+'\n'+f.faq.map(([q,a])=>'### '+q+'\n'+a).join('\n')).join('\n\n')+'\n');
    }
  };
}

// Code splitting: src/lib/lazy.jsx loads the big screens (pages, share cards, payment, discover) with dynamic import(), so Vite
// emits them as separate chunks. React and ReactDOM go in their own long-cached vendor chunk.
export default defineConfig({
  plugins:[react(),seoPages()],
  build:{rollupOptions:{output:{manualChunks:{react:['react','react-dom']}}}}
});
