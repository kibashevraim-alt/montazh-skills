import {createRequire} from 'module';import fs from 'fs';const {chromium}=createRequire(import.meta.url)('playwright');
const D='/home/user/montazh-skills/work/molasses-real/th/',O='/home/user/montazh-skills/output/molasses/';const img=fs.readFileSync(D+'rD.jpg','base64'),f=fs.readFileSync(D+'f/package/files/anton-latin-400-normal.woff2','base64');
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
const h=fs.readFileSync(D+'rD.jpg','base64');
await p.setContent(`<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${f})}*{margin:0}body{width:1280px;height:720px;overflow:hidden;position:relative;background:#000}
.i{position:absolute;width:1480px;height:832px;left:-170px;top:-30px;background:url(data:image/jpeg;base64,${h});background-size:cover;filter:contrast(1.12) saturate(1.1) brightness(1.18)}
.s{position:absolute;inset:0;background:linear-gradient(#1c2a40d0,#1c2a4000 24%);mix-blend-mode:multiply}
.g{position:absolute;inset:0;background:linear-gradient(90deg,#050302b8,#05030266 24%,#0000 44%),radial-gradient(ellipse at 62% 48%,#0000 52%,#000a)}
.t{position:absolute;left:36px;bottom:26px;font:400 112px/1 A;color:#fff;-webkit-text-stroke:16px #0c0603;paint-order:stroke fill;text-shadow:0 8px 26px #000}.t b{display:block;font-weight:400}.t b+b{font-size:232px;line-height:1.08;color:#ffc51a}</style><div class=i></div><div class=s></div><div class=g></div><div class=t><b>FLOOD OF</b><b>SYRUP</b></div>`);
await p.evaluate(()=>document.fonts.load('226px A'));await p.waitForTimeout(300);await p.screenshot({path:O+'oblozhka-3.jpg',type:'jpeg',quality:92});
await b.close();
