const{chromium}=require('playwright'),fs=require('fs'),{spawn}=require('child_process');const[mode,A,B,out]=process.argv.slice(2);(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});
const u='file://'+__dirname+'/ep.html';await p.goto(u);await p.evaluate(()=>document.fonts.load('20px M'));
if(mode=='bg'){for(const n of['office','room','bed','bath','hall','kitchen','table']){await p.evaluate(n=>{drawBg(n);const s=document.querySelector('svg');s.setAttribute('viewBox','0 0 1080 1920')},n);await p.screenshot({path:`bg_${n}.png`})}}
else{await p.evaluate(async()=>{window.IMG={};window._k=[];for(const n of Object.keys(BG)){const i=new Image();i.src='bg_'+n+'.png';await i.decode();_k.push(i)}});
if(mode=='still'){for(const t of A.split(',')){await p.evaluate(async t=>{frame(+t);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))},t);await p.screenshot({path:`st_${t}.jpg`,quality:85,type:'jpeg'})}}
else{const f=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-threads','1',out],{stdio:['pipe','inherit','inherit']});
for(let i=+A;i<+B;i++){await p.evaluate(async t=>{frame(t);await new Promise(r=>requestAnimationFrame(r))},i/30);const s=await p.screenshot({type:'jpeg',quality:94});if(!f.stdin.write(s))await new Promise(r=>f.stdin.once('drain',r))}f.stdin.end();await new Promise(r=>f.on('close',r))}}
await b.close()})()
