// node render.mjs still | node render.mjs k n
import http from 'http';import fs from 'fs';import path from 'path';import {createRequire} from 'module';const {chromium}=createRequire('/opt/')('playwright');
const DIR=import.meta.dirname,T={'.js':'text/javascript','.html':'text/html','.json':'application/json'};const s=http.createServer((r,o)=>{fs.readFile(path.join(DIR,decodeURIComponent(r.url.split('?')[0])),(e,d)=>{if(e){o.writeHead(404);return o.end()}o.writeHead(200,{'content-type':T[path.extname(r.url.split('?')[0])]||'application/octet-stream'});o.end(d)})});await new Promise(r=>s.listen(0,'127.0.0.1',r));
const shots=JSON.parse(fs.readFileSync(DIR+'/shots.json')),a=process.argv.slice(2),still=a[0]=='still';const jobs=[];
shots.forEach((q,j)=>{if(still){if(a.length<2||a.slice(1).includes(q.n))for(const k of q.st||[.6])jobs.push([q,q.a+(q.b-q.a)*k,`still/${q.n}_${k}`])}else for(let f=Math.floor(q.a*30);f<Math.ceil(q.b*30);f++)jobs.push([q,f/30,`fr/${String(f).padStart(5,0)}`])});
fs.mkdirSync('still',{recursive:true});fs.mkdirSync('fr',{recursive:true});
const my=still?jobs:jobs.filter((_,i)=>Math.floor(i*+a[1]/jobs.length)==+a[0]);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog']});const p=await b.newPage();p.setDefaultTimeout(0);p.on('console',m=>{const t=m.text();if(!/GPU stall|GL Driver/.test(t))console.log('LOG',t.slice(0,700))});p.on('pageerror',e=>console.log('ERR',e.message,e.stack?.slice(0,500)));
await p.goto(`http://127.0.0.1:${s.address().port}/index.html`);await p.waitForFunction('window.READY',null,{timeout:60000});let c=0,t0=Date.now();
for(const[q,t,o]of my){if(!still&&fs.existsSync(o+'.json'))continue;const r=await p.evaluate(([n,t,k,x])=>shot(n,t,k,x),[q.n,t,(t-q.a)/(q.b-q.a),q.x||null]);fs.writeFileSync(o+'.jpg',Buffer.from(r.url.split(',')[1],'base64'));fs.writeFileSync(o+'.d',Buffer.from(r.d,'base64'));fs.writeFileSync(o+'.json',JSON.stringify({sun:r.sun,n:q.n}));c++;if(still||c%20==0)console.log(o,Math.round((Date.now()-t0)/c),'ms/кадр')}
await b.close();s.close();console.log('DONE',c)
