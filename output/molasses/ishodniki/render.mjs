import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';import {spawn} from 'child_process';
const {chromium}=createRequire(import.meta.url)('playwright');const D=path.dirname(new URL(import.meta.url).pathname);const [,,mode,...a]=process.argv;const FPS=24;
const srv=http.createServer((q,r)=>{const f=path.join(D,path.basename(q.url)||'index.html');if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('js')?'text/javascript':f.endsWith('html')?'text/html':'font/ttf'});fs.createReadStream(f).pipe(r)}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1920,height:1080}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(['error'].includes(m.type()))console.log('C',m.text().slice(0,600))});
await p.goto(`http://localhost:${srv.address().port}/index.html`);await p.waitForFunction('window.renderAt',null,{timeout:60000});
const shot=async t=>Buffer.from(await p.evaluate(async t=>{renderAt(t);const c=document.querySelector('canvas');return c.toDataURL('image/jpeg',.95).split(',')[1]},t),'base64');
if(mode==='stills'){fs.mkdirSync(D+'/st',{recursive:true});let ts=a.map(Number);if(a[0]==='all'){const s=await p.evaluate('SHOTS.concat(DUR)');ts=s.slice(0,-1).map((x,i)=>x+(s[i+1]-x)*Number(a[1]||.6))}const t0=Date.now();for(const [i,t] of ts.entries())fs.writeFileSync(`${D}/st/${String(i).padStart(2,'0')}.jpg`,await shot(t));console.log(ts.length,'stills',(Date.now()-t0)/ts.length,'ms each')}
else{const [i,n]=a.map(Number),dur=await p.evaluate('DUR'),N=Math.round(dur*FPS),f0=Math.floor(N*i/n),f1=Math.floor(N*(i+1)/n);const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','fast','-crf','15','-threads','1','-pix_fmt','yuv420p',`${D}/part${i}.mp4`],{stdio:['pipe','inherit','inherit']});
for(let f=f0;f<f1;f++){if(!ff.stdin.write(await shot(f/FPS)))await new Promise(r=>ff.stdin.once('drain',r));if((f-f0)%60===0)console.log(i,f-f0,'/',f1-f0)}ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(i,'done')}
await b.close();srv.close();
