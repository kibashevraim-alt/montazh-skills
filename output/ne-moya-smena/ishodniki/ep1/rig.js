// Герои сериала: hero(name,{mood,mouth 0..1,blink 0..1,look -1..1,arms}) -> SVG, ноги в (0,0)
const INK='#3a2230';
const S=(w=6)=>`stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const P=(d,f,w=6,x='')=>`<path d="${d}" fill="${f}" ${S(w)} ${x}/>`;
const L=(d,w=6,c=INK)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const E=(x,y,rx,ry,f,w=0)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${w?S(w):''}/>`;
const limb=(d,w,c)=>L(d,w+12)+L(d,w,c);
const MOOD={ // внутренний и внешний край брови, веко, изгиб рта
 calm:[0,0,.12,4],sad:[-15,8,.22,-13],angry:[13,-9,.2,-9],scared:[-13,-4,0,-9],cold:[4,-5,.34,-3],happy:[-5,-3,.05,17],tired:[-7,5,.4,-5]};
function face(o,c){const [bi,bo,lid,mc]=MOOD[o.mood||'calm'];const lk=(o.look||0)*9,bl=Math.max(lid,o.blink||0);let s='';
 for(const k of[-1,1]){const x=k*39,id='e'+c.id+k;
  s+=`<clipPath id="${id}"><ellipse cx="${x}" cy="4" rx="25" ry="${c.eh}"/></clipPath>`+E(x,4,25,c.eh,'#fffaf2')
  +`<g clip-path="url(#${id})">`+E(x+lk,7,15,17,c.iris)+E(x+lk,7,8,9.5,'#1f1218')+E(x+lk+5,0,4.5,5,'#fff')
  +`<rect x="${x-30}" y="${4-c.eh-2}" width="60" height="${(c.eh*2+3)*bl}" fill="${c.lid}"/>`
  +(bl>.03?L(`M${x-28} ${2-c.eh+(c.eh*2+3)*bl}h56`,4):'')+'</g>'
  +`<ellipse cx="${x}" cy="4" rx="25" ry="${c.eh}" fill="none" ${S(4.5)}/>`;
  if(bl>.9)s+=L(`M${x-22} 8Q${x} 22 ${x+22} 8`,6);
  if(c.lash)s+=L(`M${x+k*21} ${-9}l${k*12} -8M${x+k*24} 0l${k*12} -3`,5);
  if(c.bags)s+=L(`M${x-15} ${c.eh+13}q15 9 30 0`,3.5,c.shade);
  s+=L(`M${x-k*21} ${-c.eh-13+bi}Q${x} ${-c.eh-23+(bi+bo)/2} ${x+k*24} ${-c.eh-13+bo}`,c.bw,c.brow);}
 s+=L('M-3 28q9 11 -6 15',5,c.nose);
 if(c.wr)s+=L('M-52 48q-9 12 -4 24M52 48q9 12 4 24M-22 -62q22 -7 44 0',3.5,c.shade);
 const m=o.mouth||0;
 if(m>.06&&mc<0){const w=17+5*m,h=5+20*m,y=68;s+=`<clipPath id="m${c.id}"><ellipse cx="0" cy="${y}" rx="${w}" ry="${h}"/></clipPath><g clip-path="url(#m${c.id})"><rect x="-40" y="30" width="80" height="90" fill="#6d1f33"/><rect x="-40" y="${y-h-2}" width="80" height="${h*.5}" fill="#fff"/>${E(0,y+h,15,h*.55,'#e0707c')}</g><ellipse cx="0" cy="${y}" rx="${w}" ry="${h}" fill="none" stroke="${c.lips||INK}" stroke-width="5"/>`;}
 else if(m>.06){const w=21+6*m,h=8+25*m;s+=`<clipPath id="m${c.id}"><path d="M${-w} 62Q0 ${58-mc*.3} ${w} 62Q${w*.8} ${62+h} 0 ${62+h}Q${-w*.8} ${62+h} ${-w} 62Z"/></clipPath><g clip-path="url(#m${c.id})"><rect x="-40" y="50" width="80" height="60" fill="#6d1f33"/><rect x="-40" y="50" width="80" height="17" fill="#fff"/>${E(0,64+h,17,h*.42,'#e0707c')}</g>`+L(`M${-w} 62Q0 ${58-mc*.3} ${w} 62Q${w*.8} ${62+h} 0 ${62+h}Q${-w*.8} ${62+h} ${-w} 62Z`,5,c.lips||INK);}
 else s+=L(`M-20 ${66-mc*.35}Q0 ${66+mc} 20 ${66-mc*.35}`,c.lips?8:5.5,c.lips||INK);
 if(o.tear)s+=P('M46 34q13 20 0 25q-13 -5 0 -25Z','#a9def2',3);
 return s;}
const head=(c)=>E(-91,8,15,21,c.skin,6)+E(91,8,15,21,c.skin,6)+P('M-90 -22C-92 -112 92 -112 90 -22C94 52 52 104 0 104C-52 104 -94 52 -90 -22Z',c.skin);
const blush=E(-61,44,16,10,'#e8706055')+E(61,44,16,10,'#e8706055');
const hand=(x,y,c)=>E(x,y,17,18,c,6);
const armDown=(sh,y,c,sk,k,len=170)=>limb(`M${k*sh} ${y}Q${k*(sh+30)} ${y+len*.5} ${k*(sh+16)} ${y+len}`,34,c)+hand(k*(sh+15),y+len+20,sk);
const armsCross=(sh,y,c,sk)=>limb(`M${sh} ${y}Q${sh+46} ${y+86} ${-sh+34} ${y+104}`,34,c)+hand(-sh+24,y+102,sk)+limb(`M${-sh} ${y}Q${-sh-46} ${y+100} ${sh-30} ${y+122}`,34,c)+hand(sh-18,y+120,sk);
const at=(y,s,g,r=0)=>`<g transform="translate(0 ${y}) scale(${s}) rotate(${r})">${g}</g>`;
const shadow=w=>E(0,2,w,15,'#20101833');

function raya(o){const c={id:'r',skin:'#f3c6a4',shade:'#c98d78',nose:'#b9735f',lid:'#e3ab8d',iris:'#5b7f8f',brow:'#7b4a2c',bw:8,eh:27,bags:1},H='#b8763f',D=o.work?'#f1ebdd':'#8fb9b4';
 return shadow(105)+limb('M-32 -165V-22',32,c.skin)+limb('M32 -165V-22',32,c.skin)
 +P('M-60 -2q-4 -32 28 -32q28 0 26 32Z','#d98a8f')+P('M60 -2q4 -32 -28 -32q-28 0 -26 32Z','#d98a8f')
 +at(-560,1,P('M-88 0C-112 60 -104 128 -74 150C-60 100 60 100 74 150C104 128 112 60 88 0Z',H))
 +P('M-24 -482h48v48h-48Z',c.skin)
 +P('M-74 -442Q0 -470 74 -442Q88 -300 104 -150Q0 -128 -104 -150Q-88 -300 -74 -442Z',D)
 +P('M-30 -454Q0 -408 30 -454Z',c.skin,5)
 +(o.work?P('M-56 -400Q0 -386 56 -400L84 -160Q0 -140 -84 -160Z','#3f7d62')+L('M-56 -400L-40 -448M56 -400L40 -448',12,'#3f7d62')+P('M14 -368h50v24h-50Z','#fff',4)+L('M22 -356h32',4,'#c9584d')+P('M-44 -290h88v52q-44 14 -88 0Z','#4c9074',5):'')+[[-50,-370],[30,-350],[-20,-300],[56,-270],[-66,-240],[8,-225],[-34,-180],[64,-185]].map(p=>o.work?'':E(...p,8,8,'#e6f0e4')).join('')
 +(o.work?'':L('M0 -418V-330',4)+E(0,-392,5,5,INK)+E(0,-355,5,5,INK))
 +(o.arms=='cross'?armsCross(70,-425,D,c.skin):armDown(74,-420,D,c.skin,-1)+(o.arms=='phone'?limb('M74 -420Q150 -340 118 -500',34,D)+`<rect x="96" y="-590" width="30" height="92" rx="8" fill="#2c2f3d" ${S(5)}/>`+hand(116,-528,c.skin):armDown(74,-420,D,c.skin,1)))
 +at(-560,1,head(c)+blush+face(o,c)
 +P('M-94 6C-112 -118 -30 -134 12 -118C94 -124 112 -50 94 8C84 -32 62 -58 22 -76C-14 -50 -74 -46 -94 6Z',H)
 +L('M20 -100C-6 -76 -44 -70 -70 -44M34 -96C60 -84 74 -64 80 -42',4,'#8d5429')
 +L('M-30 -118q-14 -20 -30 -16M4 -122q2 -18 18 -22',5,H),o.tilt||0);}

function karina(o){const c={id:'k',skin:'#f0bd98',shade:'#c4846c',nose:'#b06b55',lid:'#8f6472',iris:'#4b6a3f',brow:'#2a1a22',bw:8,eh:25,lash:1,lips:'#b3213f'},H='#2f2130',J='#7a1f3d';
 return shadow(100)+limb('M-26 -200V-40',28,'#d9a58a')+limb('M26 -200V-40',28,'#d9a58a')
 +P('M-52 0q2 -38 26 -42q20 4 18 42h-10l-4 -14l-16 14Z','#1f1820')+P('M52 0q-2 -38 -26 -42q-20 4 -18 42h10l4 -14l16 14Z','#1f1820')
 +at(-580,1,P('M-98 -10C-120 60 -112 104 -96 118L-44 96H44L96 118C112 104 120 60 98 -10Z',H))
 +P('M-22 -500h44v44h-44Z',c.skin)
 +P('M-62 -290H62L72 -165Q0 -152 -72 -165Z','#2b2230')
 +P('M-80 -462Q-40 -478 -26 -470L0 -360L26 -470Q40 -478 80 -462Q76 -360 62 -330L78 -262Q0 -244 -78 -262L-62 -330Q-76 -360 -80 -462Z',J)
 +P('M-26 -470L0 -360L26 -470Z','#fff4e8',5)+P('M-28 -474L-50 -424L-30 -412L0 -350L30 -412L50 -424L28 -474L0 -372Z','#5d142d',5)
 +E(0,-312,7,7,'#e9b95b',4)
 +(o.arms=='phone'?armDown(76,-440,J,c.skin,-1)+limb('M76 -440Q156 -356 122 -515',34,J)+`<rect x="100" y="-606" width="30" height="92" rx="8" fill="#e9b95b" ${S(5)}/>`+hand(120,-545,c.skin):o.arms=='down'?armDown(76,-440,J,c.skin,-1)+armDown(76,-440,J,c.skin,1):armsCross(74,-438,J,c.skin))
 +at(-580,1,head(c)+blush+face(o,c)
 +P('M-98 100C-122 -30 -110 -128 0 -124C110 -128 122 -30 98 100C78 70 90 -8 74 -50C40 -40 -10 -54 -34 -78C-44 -50 -80 -30 -78 6C-78 50 -80 74 -98 100Z',H)
 +L('M-34 -104C-60 -90 -84 -60 -90 -20M10 -106C50 -100 82 -76 90 -30',4,'#5a4058')
 +E(-91,42,8,8,'#e9b95b',4)+E(91,42,8,8,'#e9b95b',4),o.tilt||0);}

function timur(o){const c={id:'t',skin:'#f3c6a4',shade:'#c98d78',nose:'#b9735f',lid:'#e3ab8d',iris:'#5b7f8f',brow:'#6d3f24',bw:8,eh:30},H='#a8642f',G='#d9a441';
 return shadow(82)+limb('M-26 -120V-22',36,'#4f6386')+limb('M26 -120V-22',36,'#4f6386')
 +P('M-54 -2q-2 -28 26 -28q26 0 24 28Z','#e7e2d6')+P('M54 -2q2 -28 -26 -28q-26 0 -24 28Z','#c9584d')
 +P('M-66 -290Q0 -312 66 -290Q80 -200 76 -108Q0 -92 -76 -108Q-80 -200 -66 -290Z',G)
 +L('M-70 -226Q0 -210 70 -226M-74 -200Q0 -184 74 -200',9,'#fff0cf')+L('M-74 -124Q0 -108 74 -124',4)
 +P('M-34 -300Q0 -268 34 -300Q30 -316 0 -316Q-30 -316 -34 -300Z','#c28b2f',5)
 +P('M28 -160l26 -4l3 27l-27 3Z','#7d93b8',4)
 +(o.arms=='hold'?limb('M-62 -272Q-96 -200 -26 -192',30,G)+limb('M62 -272Q96 -200 26 -192',30,G)+P('M-34 -236q34 -24 68 0v44q-34 10 -68 0Z','#c98a4a',5)+L('M-16 -226l6 12M4 -230l6 12M22 -226l4 12',4,'#8f5a2a')+hand(-34,-196,c.skin)+hand(34,-196,c.skin)
  :armDown(64,-270,G,c.skin,-1,112)+armDown(64,-270,G,c.skin,1,112))
 +at(-392,1,head(c)+blush+face(o,c)
 +[[-34,30],[-24,38],[34,30],[25,38]].map(p=>E(...p,2.6,2.6,'#c07f5c')).join('')
 +P('M-94 -4C-116 -92 -70 -122 -52 -112C-48 -140 -8 -140 0 -120C16 -146 56 -134 56 -112C92 -112 110 -60 94 -4C86 -30 80 -44 68 -54L46 -36L30 -62L4 -38L-14 -64L-40 -36L-58 -58C-78 -44 -88 -28 -94 -4Z',H)
 +L('M-12 -122q-2 -26 16 -34M4 -120q8 -18 24 -20',7,H),o.tilt||0);}
const hero=(n,o={})=>({raya,karina,timur})[n](o);
