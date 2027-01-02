// Prints the size of every built file (raw and gzip) and warns when the first load is over budget.
// Run after a build:  npm run build && node scripts/size-report.mjs
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {join} from 'node:path';
const dir='dist/assets',BUDGET_KB=230;   // gzip KB for the scripts every visitor downloads first (main and shared chunks)
let files;try{files=readdirSync(dir)}catch{console.error('No dist/assets folder. Run "npm run build" first.');process.exit(1)}
const rows=files.filter(f=>/\.(js|css)$/.test(f)).map(f=>{const b=readFileSync(join(dir,f));return {f,raw:b.length,gz:gzipSync(b).length}}).sort((a,b)=>b.gz-a.gz);
const kb=n=>(n/1024).toFixed(1).padStart(8)+' KB';
console.log('file'.padEnd(42)+'    raw        gzip');
rows.forEach(r=>console.log(r.f.padEnd(42)+kb(r.raw)+kb(r.gz)));
const html=readFileSync('dist/index.html','utf8');
const first=rows.filter(r=>html.includes(r.f));   // files named in index.html are downloaded on first load
const tot=first.reduce((a,r)=>a+r.gz,0)/1024;
console.log('\nFirst load (gzip): '+tot.toFixed(1)+' KB, budget '+BUDGET_KB+' KB'+(tot>BUDGET_KB?'  OVER BUDGET':'  ok'));
process.exit(tot>BUDGET_KB?1:0);
