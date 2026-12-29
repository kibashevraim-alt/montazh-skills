import {createRequire} from 'module';import fs from 'fs';const {chromium}=createRequire(import.meta.url)('playwright');
const D='/home/user/montazh-skills/work/molasses-real/th/',O='/home/user/montazh-skills/output/molasses/';const img=fs.readFileSync(D+'rD.jpg','base64'),f=fs.readFileSync(D+'f/package/files/anton-latin-400-normal.woff2','base64');
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
for(const [n,a,c] of [['oblozhka-1','THEY','KNEW'],['oblozhka-2','NOT','WATER']]){
await p.setContent(`<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${f})}*{margin:0}body{width:1280px;height:720px;overflow:hidden;position:relative;background:#000}
.i{position:absolute;width:1440px;height:810px;left:-130px;top:-46px;background:url(data:image/jpeg;base64,${img});background-size:cover;filter:contrast(1.08) saturate(1.12) brightness(1.15)}
.g{position:absolute;inset:0;background:radial-gradient(ellipse 760px 430px at 22% 88%,#0009,#0000 75%),radial-gradient(ellipse at 55% 45%,#0000 60%,#0008)}
.t{position:absolute;left:44px;bottom:30px;font:400 226px/1.02 A;letter-spacing:1px;transform:rotate(-3deg);transform-origin:0 100%;-webkit-text-stroke:20px #140a05;paint-order:stroke fill;text-shadow:0 10px 26px #000c}.t b{display:block;font-weight:400;color:#fff}.t b+b{color:#ffcf1f}</style><div class=i></div><div class=g></div><div class=t><b>${a}</b><b>${c}</b></div>`);
await p.evaluate(()=>document.fonts.load('226px A'));await p.waitForTimeout(300);await p.screenshot({path:O+n+'.jpg',type:'jpeg',quality:92})}
await b.close();
