import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
Kit.prototype.rb=function(m,w,h,d,x,y,z,r=.08,rx=0,ry=0,rz=0){return this.add(m,new RoundedBoxGeometry(w,h,d,3,r),x,y,z,rx,ry,rz)};
// тело вдоль X по боковому профилю [z,y]
Kit.prototype.prof=function(m,pts,w,bev=.08,x=0){const s=new THREE.Shape();pts.forEach(([z,y],i)=>i?s.lineTo(-z,y):s.moveTo(-z,y));const g=new THREE.ExtrudeGeometry(s,{depth:w-2*bev,bevelSize:bev,bevelThickness:bev,bevelSegments:3});g.translate(0,0,-(w/2-bev));g.rotateY(PI/2);return this.add(m,g,x,0,0)};
// игрушечная машинка
const toy=new THREE.Group(),toyW=[];{const k=new Kit();k.box('tR',3.7,1.5,8.8,0,1.95,0).box('tY',3.3,1.5,4.4,0,3.4,-1).box('tW',3.36,.95,3.7,0,3.4,-1).box('tW',2.8,.95,4.46,0,3.4,-1).box('tB',3.9,.5,.6,0,1.35,4.5).box('tB',3.9,.5,.6,0,1.35,-4.5);
 for(const x of[-1.25,1.25])k.cyl('lamp',.38,.38,.12,x,2.2,4.42,'z');toy.add(k.build());
 for(const x of[-1.75,1.75])for(const z of[-2.8,2.8]){const w=new Kit().cyl('tK',1.05,1.05,.75,0,0,0,'x').cyl('tY',.5,.5,.8,0,0,0,'x').box('tR',.84,.2,.7,0,0,0).build();w.position.set(x,1.05,z);toy.add(w);toyW.push(w)}}
// детальный внедорожник (масштаб 2:1)
const loco=new THREE.Group(), body=new THREE.Group(), wheels=[];loco.add(body);const plateT=(()=>{const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='#e9e9e4';x.fillRect(0,0,512,128);x.strokeStyle='#111';x.lineWidth=8;x.strokeRect(8,8,496,112);x.fillStyle='#111';x.font='bold 88px sans-serif';x.textAlign='center';x.fillText('К 011 НО',256,96);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
(()=>{const k=new Kit(),sn=new Kit();
 // нижний кузов с вырезами арок
 const arch=(zc,r,y0)=>{const a=[];for(let i=0;i<=12;i++){const t=PI*i/12;a.push([zc-Math.cos(t)*r,y0+Math.sin(t)*r*.98])}return a};
 const lo=[[-4.45,1.35],...arch(-2.8,1.28,1.15),...arch(2.8,1.28,1.15),[4.35,1.35],[4.42,2.55],[4.2,2.86],[1.75,2.98],[-4.45,2.98]];k.prof('body',lo,3.62,.07);
 k.prof('body',[[1.8,2.9],[4.05,2.8],[4.0,2.98],[1.8,3.1]],2.5,.06); // подъём капота
 for(const x of[-.75,.75])k.rb('trim',.5,.05,.7,x,3.1,2.6,.02,.04);
 // крыша, стойки, стёкла
 k.prof('body',[[-4.4,4.32],[1.0,4.32],[.9,4.55],[-4.3,4.55]],3.34,.09);
 k.prof('glass',[[-4.32,2.95],[1.62,2.95],[.95,4.36],[-4.3,4.36]],3.24,.05);
 for(const s of[-1,1]){const X=s*1.63;const P2=(a,b,w,d)=>{const dz=b[0]-a[0],dy=b[1]-a[1];k.rb('body',.14,Math.hypot(dz,dy)+.1,w,X,(a[1]+b[1])/2,(a[0]+b[0])/2,.04,Math.atan2(dz,dy))};
  P2([1.72,2.95],[1.0,4.4],.2);P2([-.55,2.95],[-.55,4.4],.24);P2([-2.45,2.95],[-2.45,4.4],.22);P2([-4.2,2.95],[-4.2,4.4],.36);
  k.rb('body',.16,.14,6.1,X,2.99,-1.3,.04).rb('trim',.05,.22,8.6,s*1.83,2.02,0,.02).rb('chrome',.03,.04,8.5,s*1.86,2.02,0,.01);
  // расширители арок
  for(const z of[-2.8,2.8]){const g=new THREE.TorusGeometry(1.33,.15,10,28,PI);g.scale(1,1,1.7);k.add('trim',g,s*1.82,1.12,z,0,PI/2)}
  // двери, ручки, петли
  for(const z of[1.42,-.55,-2.45])k.box('frame',.02,1.55,.035,s*1.815,2.2,z);k.box('frame',.02,.03,3.9,s*1.815,1.42,-.5);
  for(const z of[-.25,-2.15])k.rb('chrome',.08,.09,.42,s*1.86,2.72,z,.03).rb('frame',.03,.16,.5,s*1.82,2.7,z,.01);for(const z of[1.36,-.62])for(const y of[2.7,1.75])k.cyl('body',.06,.06,.2,s*1.85,y,z);
  // подножка, зеркало, шноркель
  k.rb('steel',.5,.1,3.2,s*1.98,1.0,0,.04);for(let z=-1.4;z<1.5;z+=.2)k.box('frame',.42,.02,.06,s*1.98,1.06,z);k.bar('steel',[s*1.6,1.2,1.1],[s*1.98,1.0,1.1],.05).bar('steel',[s*1.6,1.2,-1.1],[s*1.98,1.0,-1.1],.05);
  k.rb('body',.42,.52,.24,s*2.08,3.3,1.35,.09).rb('chrome',.34,.42,.03,s*2.08,3.3,1.22,.01).bar('frame',[s*1.65,3.1,1.45],[s*1.95,3.2,1.38],.05).rb('amber',.2,.06,.05,s*2.12,3.42,1.48,.02);
  // фары: круглые, с кольцом
  k.cyl('frame',.5,.5,.2,s*1.28,2.3,4.36,'z',36).tor('chrome',.47,.045,s*1.28,2.3,4.49).cyl('chrome',.42,.38,.08,s*1.28,2.3,4.45,'z',36).tor('drl',.36,.035,s*1.28,2.3,4.53).cyl('lamp',.2,.2,.05,s*1.28,2.3,4.53,'z',24);
  k.rb('amber',.34,.16,.4,s*1.42,3.02,3.75,.06).cyl('frame',.23,.23,.1,s*1.32,1.28,4.86,'z').tor('chrome',.22,.025,s*1.32,1.28,4.92).cyl('lamp',.15,.15,.04,s*1.32,1.28,4.92,'z');
  k.rb('red',.3,.7,.1,s*1.5,2.4,-4.5,.04);k.tor('red',.13,.045,s*.75,1.08,5.02,'x');
  k.rb('steel',.09,.1,5.0,s*1.45,4.82,-1.8,.03);for(const z of[.4,-1.1,-2.6,-4.0])k.box('steel',.09,.24,.12,s*1.45,4.68,z)}
 // лобовое с дворниками
 k.bar('frame',[-1.2,3.02,1.78],[-.25,3.72,1.42],.022).bar('frame',[.1,3.02,1.78],[1.05,3.72,1.42],.022).rb('body',3.2,.16,.24,0,4.4,1.0,.05);
 // решётка
 k.rb('frame',1.68,.86,.12,0,2.3,4.42,.05).rb('chrome',1.74,.07,.1,0,2.74,4.5,.02).rb('chrome',1.74,.07,.1,0,1.88,4.5,.02);for(let i=-6;i<=6;i++)k.rb('chrome',.045,.78,.09,i*.128,2.31,4.5,.015);
 // бампер, лебёдка, кенгурятник, защита
 k.rb('trim',3.95,.62,.62,0,1.34,4.55,.12).rb('steel',1.5,.5,.1,0,.98,4.72,.03,-.5).rb('frame',1.0,.24,.1,0,1.36,4.88,.03).cyl('steel',.09,.09,.8,0,1.36,4.9,'x');
 k.pipe('steel',[[-.95,1.2,4.95],[-.95,2.1,5.05],[-.85,2.62,4.95],[0,2.68,4.95],[.85,2.62,4.95],[.95,2.1,5.05],[.95,1.2,4.95]],.06).bar('steel',[-.95,1.8,5.03],[.95,1.8,5.03],.045);
 k.rb('trim',3.9,.5,.5,0,1.34,-4.55,.1);
 // багажник: балки, люстра, кофр, канистра, запаска
 for(let z=.3;z>-4.2;z-=.55)k.bar('steel',[-1.45,4.8,z],[1.45,4.8,z],.03);k.rb('frame',2.5,.3,.2,0,4.98,.75,.05);for(let i=-4;i<=4;i++)k.cyl('lamp',.1,.1,.03,i*.265,4.98,.87,'z',16);
 k.rb('trim',1.5,.52,1.5,-.55,5.12,-1.5,.08).rb('frame',1.54,.05,1.54,-.55,5.24,-1.5,.02).rb('red',.55,.7,.9,.75,5.2,-1.2,.08).rb('trim',1.9,.42,1.2,.1,5.06,-3.2,.12);
 k.cyl('tire',1,1,.55,.2,2.85,-4.85,'z',30).cyl('rim',.55,.55,.6,.2,2.85,-4.85,'z');k.cyl('frame',.02,.02,1.8,-1.5,3.9,1.9);
 k.box('frame',2.6,.4,8,0,1.15,0).cyl('steel',.14,.14,3.2,0,1.02,2.8,'x').cyl('steel',.14,.14,3.2,0,1.02,-2.8,'x').sph('steel',.38,.3,1.02,2.8).sph('steel',.38,.3,1.02,-2.8);
 body.add(k.build());const pl=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.26),new THREE.MeshStandardMaterial({map:plateT,roughness:.5}));pl.position.set(0,1.56,4.875);body.add(pl);loco.userData.plate=pl;
 // колёса
 for(const s of[-1,1])for(const z of[-2.8,2.8]){const w=new Kit();const pf=[[.62,-.36],[.96,-.40],[1.05,-.30],[1.06,0],[1.05,.30],[.96,.40],[.62,.36]].map(p=>new THREE.Vector2(...p));w.add('tire',new THREE.LatheGeometry(pf,44),0,0,0,0,0,PI/2);
  for(let i=0;i<26;i++){const a=i/26*PI*2;for(const q of[-1,1])w.box('tire',.3,.09,.15,q*.2,Math.cos(a+q*.06)*1.08,Math.sin(a+q*.06)*1.08,a);for(const q of[-1,1])w.box('tire',.06,.2,.1,q*.385,Math.cos(a)*.96,Math.sin(a)*.96,a)}
  w.tor('rim',.62,.05,s*.34,0,0,'x',40).cyl('frame',.6,.6,.3,0,0,0,'x').cyl('rim',.17,.2,.2,s*.3,0,0,'x').cyl('chrome',.09,.09,.24,s*.32,0,0,'x');for(let i=0;i<6;i++){const a=i/6*PI*2;w.box('rim',.09,.5,.17,s*.31,Math.cos(a)*.38,Math.sin(a)*.38,a);w.cyl('chrome',.03,.03,.06,s*.42,Math.cos(a+.5)*.13,Math.sin(a+.5)*.13,'x',8)}for(let i=0;i<18;i++){const a=i/18*PI*2;w.sph('chrome',.024,s*.385,Math.cos(a)*.62,Math.sin(a)*.62,6)}
  const st=new THREE.Group(),m=w.build();st.add(m);st.position.set(s*1.68,1.07,z);loco.add(st);wheels.push({st,m,z,s})}
 const sp=(w,l,h,x,y,z,sd)=>sn.add('snow',pad(w,l,h,sd),x,y,z);
 sp(3.0,2.2,.13,0,3.0,3.0,3);sp(3.1,5.0,.17,0,4.54,-1.7,7);sp(3.7,.6,.1,0,1.64,4.65,9);sp(1.5,1.5,.13,-.55,5.38,-1.5,4);sp(1.9,1.2,.15,.1,5.24,-3.2,2);sp(2.4,.3,.09,0,5.12,.72,5);for(const s of[-1,1]){sp(.45,3,.07,s*1.98,1.06,0,s);sp(.42,.26,.07,s*2.08,3.55,1.35,s+4)}
 const g=sn.build();body.add(g);loco.userData.snow=g})();
scene.add(loco,toy);
