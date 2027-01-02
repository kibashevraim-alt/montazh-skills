// Яркая обложка: всё важное в середине кадра (y 420..1500), чтобы сетка профиля не обрезала
const _cx=document.createElement('canvas').getContext('2d');
const tw=(t,s)=>{_cx.font=`${s}px M`;return _cx.measureText(t).width};
const fit=(t,w,m)=>Math.min(m,Math.floor(w/tw(t,100)*100));
const rays=(a,b)=>R(-200,-300,1500,2600,a)+rep(12,i=>{const q=i*Math.PI/6+TT*.05,w=.13;return `<path d="M540 1050L${540+2600*Math.cos(q-w)} ${1050+2600*Math.sin(q-w)}L${540+2600*Math.cos(q+w)} ${1050+2600*Math.sin(q+w)}Z" fill="${b}"/>`});
const plq=(x,y,t,w,m,col='#fff',bg='#140a12',rot=-2)=>{const s=fit(t,w-70,m),W=tw(t,s)+70;return `<g transform="translate(${x} ${y}) rotate(${rot})">${R(-W/2,-s*.62,W,s*1.16,bg,0,20)}<text y="${s*.31}" font-size="${s}" text-anchor="middle" font-family="M" fill="${col}">${t}</text></g>`};
const badge=n=>`<g transform="translate(540 452)">${R(-150,-36,300,72,'#fff',7,36)}${T(0,15,42,'СЕРИЯ '+n,INK)}</g>`;
const three=l=>plq(540,575,l[0],980,140)+plq(540,718,l[1],980,140,'#fff','#140a12',1.5)+plq(540,908,l[2],1000,175,'#FFD23F','#c4122f',-2);
const COV={
1:()=>rays('#e8503a','#f2744f')+ch('raya',300,2090,1.62,{work:1,mood:'sad',tear:1,look:.8})+ch('karina',790,2130,1.62,{mood:'angry',look:-.8,mute:1})+bread(545,1690,1.5)+three(['УВОЛИЛА','КАССИРШУ','ЗА ХЛЕБ']),
2:()=>rays('#1f9aa0','#35b3b5')+ch('guard',760,2170,1.6,{mood:'tired',arms:'stop',look:-1})+ch('raya',300,2110,1.65,{coat:1,mood:'angry',mouth:.8,look:1})+three(['НЕ ПУСТИЛИ','В СВОЙ ЖЕ','МАГАЗИН']),
3:()=>rays('#f0962e','#f7b04a')+ch('nura',760,2010,1.65,{mood:'happy',look:-.7})+ch('raya',310,2100,1.65,{coat:1,mood:'scared',tear:1,arms:'bag',look:.8})+three(['КОМУ ОНА','НОСИЛА','ХЛЕБ?']),
4:()=>rays('#5b3fa8','#7355c4')+ch('oleg',760,2130,1.62,{mood:'cold',arms:'box',look:-.9})+ch('raya',290,2100,1.65,{coat:1,mood:'scared',look:.9})+three(['КТО ВОРОВАЛ','ПО НОЧАМ','В МАГАЗИНЕ?']),
5:()=>rays('#f7b916','#ffd04a')+sheet(135,1210,-14,'ГАЛЯ','УВОЛЕНА',-9,.62)+sheet(950,1200,13,'МАРАТ','УВОЛЕН',-9,.62)+sheet(150,1540,8,'СВЕТА','УВОЛЕНА',-9,.62)+sheet(940,1530,-9,'ДИНА','УВОЛЕНА',-9,.62)
 +`<text x="250" y="955" font-size="640" text-anchor="middle" font-family="M" fill="#e0142f" stroke="#fff" stroke-width="30" stroke-linejoin="round" paint-order="stroke">5</text>`
 +plq(755,590,'УВОЛЕНЫ',600,130)+plq(755,716,'НИ ЗА',600,130,'#fff','#140a12',1.5)+plq(755,893,'ЧТО!',600,175,'#FFD23F','#c4122f',-2)+ch('raya',540,2230,1.8,{coat:1,mood:'scared',look:0})};
COV[6]=()=>rays('#1fa463','#35bd7a')+ch('pharm',770,2100,1.62,{mood:'cold',arms:'cross',look:-.9})+ch('raya',300,2100,1.65,{coat:1,mood:'scared',tear:1,look:.8})+three(['СЫН ГОРИТ,','А В КАРМАНЕ','120 ₽']);
COV[7]=()=>rays('#d63f7e','#ea5f98')+ch('galya',215,2110,1.45,{mood:'angry',look:.8,arms:'cross'})+ch('dina',870,2110,1.45,{mood:'sad',look:-.8})+ch('raya',540,2190,1.62,{coat:1,mood:'scared',tear:1,look:0})+three(['ПРИШЛА','К ТЕМ, КОГО','УВОЛИЛА']);
COV[8]=()=>R(-200,-300,1500,2600,'#1f9aa0')+`<path d="M600 -300H1400V2300H480Z" fill="#c4264f"/>`+ch('raya',275,2150,1.68,{coat:1,mood:'scared',look:.9})+ch('karina',805,2150,1.68,{mood:'cold',arms:'cross',look:-.9})+three(['ОНА','ВСТРЕТИЛА','САМУ СЕБЯ!']);
COV[9]=()=>rays('#e0a520','#f2bf45')+ch('karina',290,2150,1.66,{mood:'scared',tear:1,arms:'down',look:.9})+ch('oleg',800,2140,1.62,{mood:'happy',look:-.9})+three(['БОГАТАЯ','ЖИЗНЬ ЗА','1 ПОДПИСЬ']);
function coverArt(n){return COV[n]()+badge(n)}
