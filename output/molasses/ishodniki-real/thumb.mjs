import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';import {spawn} from 'child_process';
const {chromium}=createRequire(import.meta.url)('playwright');const D=path.dirname(new URL(import.meta.url).pathname);const [,,mode,...a]=process.argv;const FPS=24;
const ST=process.env.ST||"st2";const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split("?")[0]),n=u.slice(1)||"indexT.html",f=[D+"/"+n,D+"/a/"+n,D+"/a/wine_barrel_01/"+n,D+"/a/street_lamp_01/"+n,D+"/a/wooden_bucket_01/"+n,D+"/a/wooden_crate_01/"+n].concat([D+"/a2/"+n]).find(x=>fs.existsSync(x))||D+"/none";if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('js')?'text/javascript':f.endsWith('html')?'text/html':'font/ttf'});fs.createReadStream(f).pipe(r)}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1920,height:1080}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(['error'].includes(m.type()))console.log('C',m.text().slice(0,600))});
await p.goto(`http://localhost:${srv.address().port}/indexT.html${process.env.Q||""}`);await p.waitForFunction('window.renderAt',null,{timeout:150000});
const shot=async t=>Buffer.from(await p.evaluate(async t=>{await renderAt(t);const c=document.querySelector('canvas');return c.toDataURL('image/jpeg',.95).split(',')[1]},t),'base64');
for(const v of process.argv.slice(2)){await p.evaluate(v=>{window.V=v},v);fs.writeFileSync(D+'/th/r'+v+'.jpg',await shot(160.4));console.log(v)}
await b.close();srv.close();

