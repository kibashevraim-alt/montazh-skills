// node chunks.mjs <procs> <chunks>: renders the part in many short pieces (fresh browser each), retrying a crashed one
import {spawn} from 'child_process';import fs from 'fs';
const [P,N]=process.argv.slice(2).map(Number);let q=[...Array(N).keys()].filter(i=>!fs.existsSync(`ok${i}`));const tries={};
const one=async()=>{while(q.length){const i=q.shift();const c=await new Promise(r=>spawn('node',['render2.mjs','full',i,N],{stdio:['ignore','ignore','inherit']}).on('close',r));if(c===0){fs.writeFileSync(`ok${i}`,'');console.log('ok',i,new Date().toISOString().slice(11,19))}else{tries[i]=(tries[i]||0)+1;console.log('fail',i,tries[i]);if(tries[i]<4)q.push(i)}}};
await Promise.all([...Array(P)].map((_,k)=>new Promise(r=>setTimeout(r,k*9000)).then(one)));console.log('ALL DONE');
