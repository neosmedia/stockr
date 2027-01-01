import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';

// Static copies of every public page (/terms, /privacy, /company/SYMBOL) so search engines and link previews get the right
// title, description and text without running JavaScript. The React app still loads on top of them. Data comes from seo-pages.json.
// To move to your own domain, set VITE_SITE_URL in Vercel (for example https://stockrr.ai) and redeploy.
const DEFAULT_SITE='https://stockr-term.vercel.app';
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const jsonLd=o=>JSON.stringify(o).replace(/</g,'\\u003c');

function seoPages(){
  let root='',out='dist';
  return {
    name:'stockr-seo-pages',apply:'build',
    configResolved(c){root=c.root;out=join(c.root,c.build.outDir)},
    closeBundle(){
      const site=(process.env.VITE_SITE_URL||DEFAULT_SITE).replace(/\/+$/,'');
      // Static legal text names the domain in email addresses: follow VITE_SITE_URL when it is set.
      const host=site.replace(/^https?:\/\//,'').replace(/^www\./,'');
      const raw=readFileSync(join(root,'seo-pages.json'),'utf8');
      const data=JSON.parse(process.env.VITE_SITE_URL?raw.split('stockrr.ai').join(host):raw);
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
      const nav='<p><a href="/">Stockr home</a> · <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a></p>';
      const crumbs=(name,path)=>({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Stockr',item:site+'/'},{'@type':'ListItem',position:2,name,item:site+path}]});
      // 2) legal pages
      for(const k of ['terms','privacy']){
        const d=data.legal[k];const path='/'+k;
        const title=k==='terms'?'Terms of Service | Stockr':'Privacy Policy | Stockr';
        const desc=k==='terms'?'The terms for using Stockr: simulated trading, community content, advertising and your account.':'What Stockr collects, how it is used and the choices you have. We collect as little as we can.';
        make({path,title,desc,ld:{'@context':'https://schema.org','@graph':[{'@type':'WebPage',name:d.title,url:site+path,dateModified:'2026-12-30',isPartOf:{'@type':'WebSite',url:site+'/'}},crumbs(d.title,path)]},
          body:nav+'<h1>'+esc(d.title)+'</h1><p>Last updated '+esc(data.updated)+'</p><p>'+esc(d.intro)+'</p>'+d.secs.map(([h,t])=>'<h2>'+esc(h)+'</h2><p>'+esc(t)+'</p>').join('')});
      }
      // 3) one page per company
      for(const c of data.pages){
        const path='/company/'+c.sym;const f=c.facts||[];
        const title=c.name+' ('+c.ex+': '+c.sym+'): profile, due diligence and trading | Stockr';
        const desc=c.name+' ('+c.sym+') on '+c.ex+'. '+(c.blurb||'')+' Research '+c.sym+' with agentic due diligence, compare it with other companies on one chart and practise trading on a simulated account.';
        const rel=data.pages.filter(x=>x.sym!==c.sym&&x.sector===c.sector).slice(0,8);
        const ld={'@context':'https://schema.org','@graph':[
          {'@type':'Corporation',name:c.name,tickerSymbol:c.ex+': '+c.sym,description:c.blurb||undefined,url:f[0]||undefined,foundingDate:f[1]?String(f[1]):undefined,address:f[2]?{'@type':'PostalAddress',addressLocality:f[2]}:undefined,industry:f[4]||c.sector},
          {'@type':'WebPage',name:title,url:site+path,description:desc,isPartOf:{'@type':'WebSite',url:site+'/'}},crumbs(c.name,path)]};
        make({path,title,desc,ld,body:nav+'<h1>'+esc(c.name)+' ('+esc(c.sym)+')</h1><p>'+esc(c.ex)+':'+esc(c.sym)+' · '+esc(c.sector)+' · '+esc(c.ccy)+'</p><p>'+esc(c.blurb||'')+'</p>'
          +'<h2>About '+esc(c.name)+'</h2><ul>'+[f[2]&&'<li>Headquarters: '+esc(f[2])+'</li>',f[1]&&'<li>Founded: '+esc(f[1])+'</li>',f[4]&&'<li>Industry: '+esc(f[4])+'</li>'].filter(Boolean).join('')+'</ul>'
          +'<h2>Research '+esc(c.sym)+' with the Stockr agent</h2><ul><li>Agentic due diligence: business, balance sheet, dividends and last earnings</li><li>Compare '+esc(c.sym)+' with another company on one chart</li><li>Practise trading on a $1,000 simulated account</li></ul>'
          +(rel.length?'<h2>More in '+esc(c.sector)+'</h2><ul>'+rel.map(x=>'<li><a href="/company/'+esc(x.sym)+'">'+esc(x.name)+' ('+esc(x.sym)+')</a></li>').join('')+'</ul>':'')
          +'<p>Illustrative data. Not investment advice.</p>'});
      }
      // 4) sitemap and robots point at the real site address
      writeFileSync(join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url><loc>'+u.loc+'</loc><lastmod>2026-12-30</lastmod><priority>'+u.pri+'</priority></url>').join('\n')+'\n</urlset>\n');
      writeFileSync(join(out,'robots.txt'),'User-agent: *\nAllow: /\n\nSitemap: '+site+'/sitemap.xml\n');
    }
  };
}

// Code splitting: src/lib/lazy.jsx loads the big screens (pages, share cards, payment, discover) with dynamic import(), so Vite
// emits them as separate chunks. React and ReactDOM go in their own long-cached vendor chunk.
export default defineConfig({
  plugins:[react(),seoPages()],
  build:{rollupOptions:{output:{manualChunks:{react:['react','react-dom']}}}}
});
