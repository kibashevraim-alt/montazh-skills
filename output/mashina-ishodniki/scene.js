import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {NOISE} from './glsl.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), PI=Math.PI;
const W=+new URLSearchParams(location.search).get('w')||720, H=Math.round(W*16/9);
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}, mix=(a,b,k)=>a+(b-a)*k;
const hash=n=>{const x=Math.sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)};
function n2(x,y){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const h=(a,b)=>hash(a*1.37+b*57.31);
 return mix(mix(h(i,j),h(i+1,j),u),mix(h(i,j+1),h(i+1,j+1),u),v)}
const fbm=(x,y,o=5)=>{let a=.5,s=0;for(let k=0;k<o;k++){s+=a*n2(x,y);x=x*2.03+11;y=y*2.03+5;a*=.5}return s};
const ridge=(x,y,o=6)=>{let a=.5,s=0,w=1;for(let k=0;k<o;k++){let n=1-Math.abs(n2(x,y)*2-1);n*=n;s+=a*n*w;w=clamp(n*1.6);x=x*2.1+3;y=y*2.1+9;a*=.5}return s};

const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
renderer.setSize(W,H);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.NoToneMapping;document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(38,W/H,.3,2500);
const U={uSnow:{value:0},uReal:{value:0},uGrow:{value:0},uTime:{value:0},uRoad:{value:0}};

// материалы
const mats={};
function patch(m,kind=''){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vLP;varying vec3 vWN;varying float vId;uniform float uGrow;'+NOISE)
 .replace('#include <begin_vertex>',`#include <begin_vertex>
 vLP=position;vId=0.;
 #ifdef USE_INSTANCING
 vId=h31(instanceMatrix[3].xyz+1.7);
 ${kind=='tree'?`{float g=clamp(uGrow*1.7-vId*.7,0.,1.);g=g<1.?1.-pow(1.-g,3.)*cos(g*7.):1.;transformed*=max(g,.0001);}`:''}
 #endif`)
 .replace('#include <project_vertex>',`#include <project_vertex>
 {vec4 q=vec4(transformed,1.);vec3 nn=objectNormal;
 #ifdef USE_INSTANCING
 q=instanceMatrix*q;nn=mat3(instanceMatrix)*(nn/vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2])));
 #endif
 vWP=(modelMatrix*q).xyz;vWN=normalize(mat3(modelMatrix)*nn);}`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vLP;varying vec3 vWN;varying float vId;uniform float uSnow,uReal,uRoad;float gSnow;'+NOISE)
 .replace('#include <color_fragment>',`#include <color_fragment>
 vec3 wn=normalize(vWN);gSnow=0.;
 ${kind=='wood'?`{float g=fb(vec3(vLP.x*9.,vLP.y*9.,vLP.z*2.)+vId*40.);diffuseColor.rgb*=mix(.75+.5*vId,(.45+.9*g)*(.6+.7*vId),.35+.65*uReal);}`:''}
 ${kind=='metal'?`{float g=fb(vLP*3.);diffuseColor.rgb*=mix(1.,.6+.8*g,uReal);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.05,.03),uReal*.35*smoothstep(.52,.72,fb(vLP*1.7+9.)));}`:''}
 ${kind=='tree'?`{diffuseColor.rgb*=smoothstep(-.02,.17,length(vLP.xz)+vLP.y*.09)*(.6+1.0*vId)*(.45+.75*vn(vLP*vec3(9.,6.,9.)+vId*20.));}`:''}
 ${kind=='road'?`{float d=length(vWP.xz)-220.;float f=fb(vWP*1.3),f2=fb(vWP*7.);float tr=smoothstep(.75,.3,abs(abs(d+.2)-1.5));
  vec3 g=mix(vec3(.13,.125,.12),vec3(.30,.28,.26),f*.6+f2*.5);g*=1.-.28*tr;g*=.82+.36*smoothstep(.5,.68,f2);diffuseColor.rgb=mix(vec3(.30,.31,.35),g,uRoad);}`:''}
 ${kind=='terrain'?`{float sl=wn.y;float f=fb(vWP*.09),f2=fb(vWP*.6);
  vec3 rock=mix(vec3(.13,.13,.15),vec3(.33,.32,.34),f*1.1)*(.55+.9*f2);vec3 gr=mix(vec3(.045,.075,.03),vec3(.11,.13,.055),f2);
  vec3 c=mix(rock,gr,smoothstep(.62,.8,sl+f*.12)*(1.-smoothstep(55.,95.,vWP.y+f*40.)));
  float cap=smoothstep(45.,95.,vWP.y+f*55.)*smoothstep(.40,.60,f2*.35+f*.45+sl*.42);c=mix(c,vec3(.8,.84,.92),cap);diffuseColor.rgb=c;}`:''}
 {float th=${kind=='tree'?'.12':kind=='terrain'?'.30':'.62'};float n=fb(vWP*${kind=='terrain'?'.5':'2.6'});
 ${kind=='road'?`{float d=length(vWP.xz)-220.;float tr=smoothstep(.85,.35,abs(abs(d+.2)-1.5));n-=tr*(.75+.3*fb(vWP*3.));}`:''}
 ${kind=='car'?'n=fb(vLP*2.6);':''}
 gSnow=smoothstep(th,th+.16,wn.y+(n-.5)*${kind=='tree'?'1.5':'.9'}-(1.-uSnow)*1.6);${kind=='tree'?'gSnow*=.85;':''}
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${kind=='tree'?'.27,.32,.41':kind=='terrain'?'.55,.59,.70':kind=='wood'?'.42,.46,.54':kind=='road'?'.52,.57,.68':'.68,.73,.83'}),gSnow);}`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 ${kind=='terrain'?`{float e=.9;float d=length(vWP-cameraPosition);vec3 q=vWP*.16;float b=fb(q);vec3 g=vec3(fb(q+vec3(e*.16,0.,0.))-b,fb(q+vec3(0.,e*.16,0.))-b,fb(q+vec3(0.,0.,e*.16))-b)/e;normal=normalize(normal-mat3(viewMatrix)*g*mix(2.,4.5,smoothstep(80.,250.,d))*(.6+.4*uReal));}`:''}`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,gSnow);'+(kind=='metal'?'roughnessFactor=clamp(roughnessFactor+uReal*(fb(vLP*5.)-.45)*.5,.12,1.);':''))
 .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-gSnow;')
 .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=1.-gSnow;');
 };m.customProgramCacheKey=()=>'p'+kind;return m}
function M(name,toy,real,{tr=.55,tm=0,rr=.45,rm=.8,kind='metal',em=0,side,cc=0}={}){const m=patch(new THREE.MeshPhysicalMaterial({color:toy,roughness:tr,metalness:tm}),kind);
 if(side)m.side=side;m.userData={toy:new THREE.Color(toy),real:new THREE.Color(real),tr,tm,rr,rm,em,cc};mats[name]=m;return m}
M('body',0xe01020,0x0b0c0f,{rr:.42,rm:.55,cc:1});M('trim',0xf2c200,0x101114,{rr:.62,rm:.2});M('frame',0x3b3f48,0x0e0f11,{rr:.7,rm:.2});M('chrome',0xc9ced8,0xb4bac4,{rr:.16,rm:1});M('steel',0x9aa0ac,0x565b63,{rr:.38,rm:1});M('tire',0x26272b,0x0c0c0d,{rr:.92,rm:0});M('rim',0xd5d9e2,0x33363c,{rr:.3,rm:1});M('amber',0xf08a10,0x9a4506,{rr:.25,rm:0});M('red',0xc4121f,0x6a0508,{rr:.25,rm:0});M('wood',0x9a4a1c,0x5b4433,{kind:'wood',tr:.8,rr:.88,rm:0});M('rock',0x8d90a0,0x4b484a,{kind:'',tr:.9,rr:.95,rm:0});M('rail',0xdcdfee,0x767a80,{rr:.42,rm:.9});M('snow',0xc4cde0,0xc4cde0,{kind:'',tr:.95,rr:.95,rm:0});
const glass=new THREE.MeshPhysicalMaterial({color:0x9fd0ff,roughness:.08,metalness:0,clearcoat:1});const lampM=new THREE.MeshBasicMaterial({color:0xfff3cf});const drl=new THREE.MeshBasicMaterial({color:0xffffff});
// сборка
const R=220, P=(s,x=0,y=0)=>{const f=s/R;return V(-(R-x)*Math.cos(f),y,(R-x)*Math.sin(f))};
class Kit{constructor(){this.g={}}
 add(m,g,x=0,y=0,z=0,rx=0,ry=0,rz=0){g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).setPosition(x,y,z));(this.g[m]??=[]).push(g);return this}
 box(m,w,h,d,x,y,z,rx,ry,rz){return this.add(m,new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)}
 cyl(m,r1,r2,l,x,y,z,ax='y',n=28){return this.add(m,new THREE.CylinderGeometry(r1,r2,l,n),x,y,z,ax=='z'?PI/2:0,0,ax=='x'?PI/2:0)}
 sph(m,r,x,y,z,n=10){return this.add(m,new THREE.SphereGeometry(r,n,Math.max(5,n>>1)),x,y,z)}
 tor(m,r,t,x,y,z,ax='z',n=36){return this.add(m,new THREE.TorusGeometry(r,t,8,n),x,y,z,ax=='y'?PI/2:0,ax=='x'?PI/2:0)}
 pipe(m,pts,r){return this.add(m,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),false,'catmullrom',.12),pts.length*8,r,7))}
 bar(m,a,b,r,n=8){a=V(...a);b=V(...b);const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r,r,d.length(),n);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));return this.add(m,g,...a.add(b).multiplyScalar(.5).toArray())}
 build(cast=true){const G=new THREE.Group();for(const k in this.g){const o=new THREE.Mesh(mergeGeometries(this.g[k]),k=='glass'?glass:k=='lamp'?lampM:k=='drl'?drl:mats[k]||toyM[k]);o.castShadow=o.receiveShadow=cast&&k!='lamp'&&k!='drl';G.add(o)}return G}}
const toyM={};for(const[k,c]of Object.entries({tR:0xe01020,tY:0xf2c200,tB:0x1546c8,tG:0x149a38,tW:0x9fd0ff,tK:0x33343a}))toyM[k]=new THREE.MeshStandardMaterial({color:c,roughness:.55});

// снежная шапка
function pad(w,l,h,sd=0){const nx=Math.max(4,Math.round(w/.09)),nz=Math.max(4,Math.round(l/.12)),g=new THREE.PlaneGeometry(w,l,nx,nz);g.rotateX(-PI/2);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),ex=1-Math.pow(Math.abs(x)/(w/2),4),ez=1-Math.pow(Math.abs(z)/(l/2),8),n=fbm(x*2+sd,z*1.6+sd*3,3);p.setY(i,h*(.15+1.5*n)*Math.pow(Math.max(0,ex*ez),.5)-.03);p.setX(i,x*(1+.25*(n-.45)))}g.computeVertexNormals();return g}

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
// ---------- дорога
const S0=-280,S1=340;const beams=[];function beam(a,b,w,h,s,mat='wood'){beams.push({a,b,w,h,s,mat})}
for(let s=S0;s<=S1;s+=5){beam(P(s,6.7,-1.2),P(s,6.7,1.15),.32,.32,s);if(s+5<=S1){beam(P(s,6.52,.98),P(s+5,6.52,.98),.3,.07,s+2,'rail');beam(P(s,6.46,.83),P(s+5,6.46,.83),.1,.05,s+2,'rail');beam(P(s,6.46,1.13),P(s+5,6.46,1.13),.1,.05,s+2,'rail')}}
for(let s=S0;s<=S1;s+=20){beam(P(s,-6.6,-.5),P(s,-6.6,3.2),.13,.13,s,'red')}
const bm={};const _q=new THREE.Quaternion(),_m=new THREE.Matrix4(),_s=V(),_b=new THREE.Matrix4();
for(const mt of['wood','rail','red']){const L=beams.filter(b=>b.mat==mt),I=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mats[mt],L.length);I.castShadow=I.receiveShadow=true;I.frustumCulled=false;
 L.forEach((b,i)=>{const d=b.b.clone().sub(b.a),l=d.length();d.normalize();const x=V(0,1,0).cross(d);if(x.length()<.01)x.copy(P(b.s)).setY(0);x.normalize();const y=d.clone().cross(x);b.m=new THREE.Matrix4().makeBasis(x.multiplyScalar(mt=='rail'?b.h:b.w),y.multiplyScalar(mt=='rail'?b.w:b.h),d.multiplyScalar(l));b.c=b.a.clone().add(b.b).multiplyScalar(.5);b.m.setPosition(b.c);I.setMatrixAt(i,b.m);b.r=[hash(i),hash(i+.31),hash(i+.77),hash(i+.53)]});bm[mt]={I,L,dirty:false};scene.add(I)}
const roadM=patch(new THREE.MeshStandardMaterial({roughness:.95}),'road');
const road=(()=>{const g=new THREE.PlaneGeometry(1,1,36,1500),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i),s=mix(S0,S1,p.getY(i)+.5),X=u*14.6,e=Math.abs(u)*2;const tr=Math.max(0,1-Math.abs(Math.abs(X-.2)-1.5)/.6);let y=-.02-tr*.07+(fbm(X*1.6,s*1.2,3)-.5)*.16+ss(.8,.97,e)*(fbm(X+3,s*.6,3))*.55-ss(.95,1,e)*.9;const v=P(s,X,y);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();if(g.attributes.normal.getY(20000)<0){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}g.computeVertexNormals()}
 const m=new THREE.Mesh(g,roadM);m.receiveShadow=true;scene.add(m);return m})();
// сугробы по краям
const banks=(()=>{const gs=[];for(const[X,w,h,sd]of[[-6.3,2.6,1.0,3],[5.9,1.5,.6,8]]){const g=new THREE.PlaneGeometry(1,1,12,1300),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i),s=mix(S0,S1,p.getY(i)+.5),e=Math.sqrt(Math.max(0,1-Math.pow(Math.abs(u)*2,2.4)));const n=fbm(s*.55+sd,u*2+sd,4);const v=P(s,X+u*w*(1+.6*(n-.5)),h*(.35+1.2*n)*e-(e<.05?.4:0));p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();if(g.attributes.normal.getY(8000)<0){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}g.computeVertexNormals()}gs.push(g)}
 const m=new THREE.Mesh(mergeGeometries(gs),mats.snow);m.receiveShadow=true;scene.add(m);return m})();
// камни у обочины
const rocks=(()=>{const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.7+.6*fbm(x*1.7+y+5,z*1.7+y*2+5,3);p.setXYZ(i,x*k,y*k*.8,z*k)}g.computeVertexNormals();const I=new THREE.InstancedMesh(g,mats.rock,420);for(let i=0;i<420;i++){const s=mix(S0,S1,rnd()),L=rnd()<.75,X=L?-7.2-rnd()*2.2:6.9+rnd()*1.2,z=.25+Math.pow(rnd(),3)*(L?1.7:.7);_m.compose(P(s,X,z*.2),_q.setFromEuler(new THREE.Euler(rnd()*3,rnd()*6,rnd()*3)),_s.set(z,z,z));I.setMatrixAt(i,_m)}I.castShadow=I.receiveShadow=true;I.frustumCulled=false;scene.add(I);return I})();
// ---------- земля
const terrH=(r,f)=>{const x=-r*Math.cos(f),z=r*Math.sin(f),d=r-R,a=Math.abs(d);if(a<6.4)return -.9;const n=fbm(x*.03+50,z*.03+50,5),c=ridge(x*.075+9,z*.075+4,5),w=ss(6.6,13,a);let h=-.9;
 if(d>0){h+=ss(6.8,14,d)*(3+c*6)+ss(16,110,d)*19+w*(n-.5)*8+ss(12,30,d)*(c-.4)*4;const mk=ss(140,430,d);h+=mk*(ridge(x*.0072+20,z*.0072+7,7)*215-12)+ss(100,200,d)*(ridge(x*.02,z*.02,5)-.3)*26}
 else{h-=ss(7,24,a)*31+w*(n-.3)*7+ss(8,22,a)*(c-.4)*8-ss(75,170,a)*42*(.4+n)}return h+w*(fbm(x*.2,z*.2,3)-.5)*2.4};
const terr=(()=>{const na=1300,rs=[];let r=20,dr;while(r<R+640){rs.push(r);const a=Math.abs(r-R);r+=a<24?1.1:a<70?2.2:a<200?3.6:5.5}
 const g=new THREE.BufferGeometry(),p=new Float32Array(rs.length*(na+1)*3),ix=[];let q=0;for(const r of rs)for(let a=0;a<=na;a++){const f=a/na*PI*2-PI;p[q++]=-r*Math.cos(f);p[q++]=terrH(r,f);p[q++]=r*Math.sin(f)}
 for(let i=0;i<rs.length-1;i++)for(let a=0;a<na;a++){const o=i*(na+1)+a;ix.push(o,o+1,o+na+1,o+1,o+na+2,o+na+1)}
 g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const nn=g.attributes.normal;if(nn.getY(5000)<0){for(let i=0;i<nn.count*3;i++)nn.array[i]*=-1;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}g.setIndex(ix)}
 const m=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({roughness:1}),'terrain'));m.receiveShadow=true;scene.add(m);return m})();
const waterM=new THREE.MeshStandardMaterial({color:0x2f86e8,roughness:.35});const water=new THREE.Mesh(new THREE.CircleGeometry(R-20,90).rotateX(-PI/2),waterM);water.position.y=-34;scene.add(water);
const toyLand=new THREE.Group();{const gM=new THREE.MeshStandardMaterial({color:0x3fc24a,roughness:.9,side:2}),mM=new THREE.MeshStandardMaterial({color:0x8f97c2,roughness:.9}),tM=new THREE.MeshStandardMaterial({color:0x1f9c4d,roughness:.8}),kM=new THREE.MeshStandardMaterial({color:0x7a4a22,roughness:.8});
 const ring=new THREE.Mesh(new THREE.RingGeometry(R-9,1100,160,1).rotateX(-PI/2),gM);ring.position.y=-.35;toyLand.add(ring);const isl=new THREE.Mesh(new THREE.CircleGeometry(R-70,60).rotateX(-PI/2),gM);isl.position.y=-31;toyLand.add(isl);const wall=new THREE.Mesh(new THREE.CylinderGeometry(R-9,R-9,40,160,1,true),gM);wall.position.y=-20.4;toyLand.add(wall);
 for(let i=0;i<60;i++){const f=i/60*PI*2+hash(i)*.08,r=R+250+hash(i+.5)*130,h=70+hash(i+.2)*85;const c=new THREE.Mesh(new THREE.ConeGeometry(h*.62,h,7+(i%4)),mM);c.position.set(-r*Math.cos(f),h/2-8,r*Math.sin(f));toyLand.add(c)}
 for(let i=0;i<300;i++){const f=-1.3+hash(i+.1)*2.6,r=R+11+hash(i+.9)*80,h=7+hash(i+.4)*6;const c=new THREE.Mesh(new THREE.ConeGeometry(h*.3,h,8),tM);c.position.set(-r*Math.cos(f),h/2+1,r*Math.sin(f));const t=new THREE.Mesh(new THREE.CylinderGeometry(.4,.4,2,8),kM);t.position.set(c.position.x,.6,c.position.z);toyLand.add(c,t)}}
scene.add(toyLand);
const trees=[];{const mk=(lay,seg,jag)=>{const gs=[];for(let i=0;i<lay;i++){const u=i/lay,y0=.1+u*.82,rad=.24*(1-u)*(1+.12*Math.sin(i*5)),h=.95/lay*2.1;const g=new THREE.ConeGeometry(rad,h,seg,1,true);const p=g.attributes.position;for(let j=0;j<p.count;j++)if(p.getY(j)<0){const c=j%(seg+1)%seg,k=(c%2?.55:1.15)*(.85+.3*hash(c+i*17));p.setX(j,p.getX(j)*k);p.setZ(j,p.getZ(j)*k);p.setY(j,p.getY(j)+(c%2?.03:-.015))}g.rotateY(i*1.7);g.translate(0,y0+h/2-.05,0);gs.push(g.toNonIndexed())}
  const t=new THREE.CylinderGeometry(.012,.02,.2,5).toNonIndexed();t.translate(0,.08,0);gs.push(t);const g=mergeGeometries(gs);g.computeVertexNormals();return g};
 const tm=patch(new THREE.MeshStandardMaterial({color:0x1c4a28,roughness:.9,side:THREE.DoubleSide}),'tree');const near=[],far=[];let n=0,i=0;while(n<9000&&i<300000){i++;const f=-1.75+rnd()*2.9,out=rnd()<.8;const r=out?R+15+Math.pow(rnd(),1.25)*215:R-20-rnd()*150;const h=terrH(r,f);if(h>66||h<-33)continue;const x=-r*Math.cos(f),z=r*Math.sin(f);if(fbm(x*.03,z*.03,3)<.33&&r>R+60)continue;n++;(out&&r<R+62?near:far).push([x,h-.5,z,(out&&r<R+40?7:9)+rnd()*8,rnd()*6])}window.TREES=[near.length,far.length];
 for(const[L,g,c]of[[near,mk(11,16),true],[far,mk(6,8),false]]){const I=new THREE.InstancedMesh(g,tm,L.length);L.forEach((t,i)=>{_m.compose(V(t[0],t[1],t[2]),_q.setFromAxisAngle(V(0,1,0),t[4]),_s.set(t[3]*.95,t[3],t[3]*.95));I.setMatrixAt(i,_m)});I.frustumCulled=false;I.receiveShadow=c;scene.add(I);trees.push(I)}}
// глыбы лавины
const NB=260,blocks=new THREE.InstancedMesh(rocks.geometry,mats.snow,NB);blocks.frustumCulled=false;blocks.castShadow=blocks.receiveShadow=true;scene.add(blocks);
// небо, свет
const skyU={uG:{value:0},uSun:{value:V(0,0,-1)},uTime:U.uTime};
const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:NOISE+`varying vec3 d;uniform float uG;uniform vec3 uSun;uniform float uTime;void main(){vec3 v=normalize(d);float y=v.y;
 vec3 day=mix(vec3(.16,.42,.85),vec3(.015,.075,.36),smoothstep(-.02,.42,y));
 float s=max(dot(v,uSun),0.);vec3 g=mix(vec3(.40,.23,.20),vec3(.026,.019,.046),smoothstep(.02,.44,y));
 g+=vec3(.72,.32,.08)*pow(s,9.)*smoothstep(.46,.10,y)*.8;g+=vec3(1.2,.6,.22)*pow(s,70.)*.42;g+=vec3(5.,3.,1.3)*pow(s,1800.);
 float c=fb(vec3(v.x*3.,y*11.,v.z*3.)+vec3(uTime*.012,0.,3.));float cl=smoothstep(.46,.72,c)*smoothstep(.02,.2,y);
 g=mix(g,mix(vec3(.06,.045,.075),vec3(.62,.26,.12),pow(s,3.)*smoothstep(.45,.1,y)),cl*.75);
 gl_FragColor=vec4(mix(day,g,uG),1.);}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(2000,48,32),skyM);scene.add(sky);
const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:260});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0xbfd4ff,0x55604a,1);scene.add(hemi);
const fill=new THREE.DirectionalLight(0x9db4ff,.5);scene.add(fill,fill.target);
const spot=new THREE.SpotLight(0xffd79a,0,70,.42,.7,1.2);scene.add(spot,spot.target);const cabL=new THREE.PointLight(0xff6a20,0,9,1.6);scene.add(cabL);const nose=new THREE.PointLight(0xffc878,0,9,1.5);scene.add(nose);
scene.fog=new THREE.FogExp2(0x88a0c8,.0008);
const pm=new THREE.PMREMGenerator(renderer);function env(g){const s=new THREE.Scene(),m=skyM.clone();m.uniforms={uG:{value:g},uSun:{value:V(-.42,.1,-.9).normalize()},uTime:{value:0}};s.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),m));const f=new THREE.Mesh(new THREE.CircleGeometry(49,24).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:g?0x2a2630:0x56604f}));f.position.y=-3;s.add(f);
 const k=new THREE.Mesh(new THREE.PlaneGeometry(26,9),new THREE.MeshBasicMaterial({color:new THREE.Color(g?1.6:2.2,g?1.5:2.2,g?1.8:2.4),side:2}));k.position.set(18,22,16);k.lookAt(0,0,0);s.add(k);return pm.fromScene(s,.02).texture}
const envDay=env(0),envDusk=env(1);

// дым: атлас клубов (альфа + нормали)
const puffT=(()=>{const rt=new THREE.WebGLRenderTarget(1536,1536,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});const m=new THREE.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:NOISE+`varying vec2 u;
 float bil(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*abs(vn(p)*2.-1.);p=p*2.07+3.1;a*=.44;}return s;}
 float H(vec2 p,float id){vec3 q=vec3(p*1.55,id*7.3);q.xy+=.35*vec2(vn(q*1.6+5.),vn(q*1.6+15.));float r=length(p);return sqrt(max(0.,1.-r*r*1.25))*.95+(bil(q)-.30)*1.0;}
 void main(){vec2 g=u*3.;vec2 c=floor(g);vec2 p=(fract(g)*2.-1.)*1.12;float id=c.x+c.y*3.;float h=H(p,id),e=.012;float hx=H(p+vec2(e,0),id)-h,hy=H(p+vec2(0,e),id)-h;
 vec3 n=normalize(vec3(-hx/e*.30,-hy/e*.30,1.));float a=smoothstep(.02,.62,h)*smoothstep(1.,.62,length(p));gl_FragColor=vec4(n*.5+.5,a);}`});
 const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),m));renderer.setRenderTarget(rt);renderer.render(s,new THREE.Camera());renderer.setRenderTarget(null);return rt.texture})();
const NP=980;const pg=new THREE.InstancedBufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));pg.setIndex([0,1,2,0,2,3]);
const aP=new THREE.InstancedBufferAttribute(new Float32Array(NP*4),4),aQ=new THREE.InstancedBufferAttribute(new Float32Array(NP*4),4),aC=new THREE.InstancedBufferAttribute(new Float32Array(NP*4),4);pg.setAttribute('aP',aP);pg.setAttribute('aQ',aQ);pg.setAttribute('aC',aC);
const puM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:puffT},uL:{value:V(0,0,1)},uSC:{value:V(1,1,1)},uAC:{value:V(1,1,1)}},vertexShader:`attribute vec4 aP,aQ,aC;varying vec2 u;varying vec4 q,c;varying float z;void main(){u=position.xy;q=aQ;c=aC;vec4 m=viewMatrix*vec4(aP.xyz,1.);float a=aQ.x;m.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*aP.w;z=-m.z;gl_Position=projectionMatrix*m;}`,
 fragmentShader:`uniform sampler2D t;uniform vec3 uL,uSC,uAC;varying vec2 u;varying vec4 q,c;varying float z;void main(){vec2 g=(u*.5+.5)*.98+.01;vec2 cell=vec2(mod(q.y,3.),floor(q.y/3.));vec4 s=texture2D(t,(g+cell)/3.,1.3);float al=s.a*q.z*smoothstep(2.,8.,z);if(al<.004)discard;
 vec3 n=s.xyz*2.-1.;float a=q.x;n.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*n.xy;n=normalize(n+vec3(u*mat2(1,0,0,1)*.0,0.));float w=dot(n,uL)*.5+.5;w=w*w;float ao=.45+.55*n.z;
 vec3 col=c.rgb*(uAC*ao*(.55+.45*n.y)+uSC*w*1.25*q.w);col+=c.rgb*c.a*vec3(3.2,1.5,.45)*(.4+.6*ao);gl_FragColor=vec4(col,al);}`});
const puffs=new THREE.Mesh(pg,puM);puffs.frustumCulled=false;puffs.renderOrder=5;scene.add(puffs);
// игрушечный дым
const toyPuffs=new THREE.InstancedMesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshStandardMaterial({color:0xf2f4fa,roughness:.9}),26);toyPuffs.frustumCulled=false;scene.add(toyPuffs);
// снегопад
const NS=9000,sg=new THREE.BufferGeometry();{const p=new Float32Array(NS*3);for(let i=0;i<NS*3;i++)p[i]=rnd();sg.setAttribute('position',new THREE.BufferAttribute(p,3))}
const snU={uTime:U.uTime,uC:{value:V()},uA:{value:0},uH:{value:H}};const flakes=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:snU,vertexShader:`uniform float uTime,uH;uniform vec3 uC;varying float a;varying float vS;void main(){vec3 B=vec3(46.,34.,46.);vec3 p=position*B;float k=fract(position.x*91.7);p+=uTime*vec3(4.5+2.*k,-(3.2+2.4*k),1.8)+vec3(sin(uTime*1.7+k*40.)*.4,0.,cos(uTime*1.3+k*70.)*.4);p=mod(p-uC,B)-B*.5+uC;vec4 m=viewMatrix*vec4(p,1.);float d=-m.z;a=smoothstep(.8,3.,d)*smoothstep(30.,14.,d);vS=k;gl_PointSize=clamp((.05+.05*k)*uH*2.6/max(d,.4),1.5,34.);a*=mix(.95,.42,smoothstep(8.,34.,gl_PointSize));gl_Position=projectionMatrix*m;}`,
 fragmentShader:`uniform float uA;varying float a,vS;void main(){vec2 p=gl_PointCoord*2.-1.;float c=.86,s=.5;p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);p.y*=2.6;float e=smoothstep(1.,.25,length(p));gl_FragColor=vec4(vec3(.82,.84,.95),e*a*uA);}`}));flakes.frustumCulled=false;flakes.renderOrder=8;scene.add(flakes);
// свечение фар
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,235,190,.6)');g.addColorStop(.4,'rgba(255,190,110,.16)');g.addColorStop(1,'rgba(255,160,80,0)');x.fillStyle=g;x.fillRect(0,0,256,256);return new THREE.CanvasTexture(c)})();
const glows=[[-1.28,2.3,4.85,3.3],[1.28,2.3,4.85,3.3],[-1.32,1.28,5.1,1.3],[1.32,1.28,5.1,1.3],[-.7,4.98,1.1,2.3],[0,4.98,1.1,2.6],[.7,4.98,1.1,2.3]].map(([x,y,z,s])=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,fog:false}));o.position.set(x,y,z);o.scale.setScalar(s);o.renderOrder=9;body.add(o);return o});
const beamM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0},uTime:U.uTime},vertexShader:'varying vec3 p;varying float f;void main(){p=position;vec3 n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);f=abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}',fragmentShader:NOISE+'varying vec3 p;varying float f;uniform float uA,uTime;void main(){float k=clamp(p.y/20.,0.,1.);float a=pow(1.-k,2.2)*pow(f,1.6)*(.6+.8*fb(p*.5+uTime));gl_FragColor=vec4(vec3(1.,.78,.46)*a*uA,1.);}'});
for(const x of[-1.28,1.28]){const g=new THREE.CylinderGeometry(3.2,.3,20,36,16,true);g.translate(0,10,0);const b=new THREE.Mesh(g,beamM);b.rotation.x=PI/2+.07;b.position.set(x,2.3,4.6);b.renderOrder=7;body.add(b)}

// пост
const rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:4});const comp=new EffectComposer(renderer,rt);comp.setPixelRatio(1);comp.addPass(new RenderPass(scene,cam));
const bloom=new UnrealBloomPass(new THREE.Vector2(W/2,H/2),0,.75,.9);comp.addPass(bloom);
const fin=new ShaderPass({uniforms:{tDiffuse:{value:null},uG:{value:0},uS:{value:new THREE.Vector2(.2,.7)},uRay:{value:0},uT:{value:0},uF:{value:0},uE:{value:1.25}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform float uG,uRay,uT,uF,uE;uniform vec2 uS;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec3 c=texture2D(tDiffuse,u).rgb;
 if(uRay>.001){vec2 d=(uS-u)/26.;vec2 p=u+d*h(u+uT)*.9;vec3 a=vec3(0.);float w=1.;for(int i=0;i<26;i++){vec3 s=texture2D(tDiffuse,p).rgb;float l=max(max(s.r,s.g),s.b)*smoothstep(.5,.1,length((p-uS)*vec2(.7,1.)));a+=min(s,vec3(1.6))*smoothstep(.42,1.1,l)*w;w*=.955;p+=d;}
  float fall=smoothstep(1.1,.0,length((uS-u)*vec2(.75,1.)));c+=a/26.*uRay*fall*vec3(1.,.74,.52);}
 c+=uF*vec3(1.,.93,.82);
 vec3 toy=pow(clamp(c,0.,1.),vec3(1./2.2));
 vec3 g=aces(c*uE);g=pow(g,vec3(1./2.2));float l=dot(g,vec3(.3,.59,.11));g=mix(vec3(l),g,1.04);g+=vec3(.012,.0,.03)*(1.-l);g=mix(g,g*g*(3.-2.*g),.35);
 float v=1.-uG*.42*smoothstep(.45,1.05,length((u-vec2(.5,.48))*vec2(1.05,1.)));
 vec3 o=mix(toy,g,uG)*v;o+=(h(u*vec2(720.,1280.)+fract(uT)*91.)-.5)*.035*uG;gl_FragColor=vec4(o,1.);}`});comp.addPass(fin);

// ---------- состояние кадра
function placeVeh(o,s){o.position.copy(P(s));o.rotation.set(0,s/R,0)}
const wL=(s,x,y,z)=>V(x,y,z).applyAxisAngle(V(0,1,0),s/R).add(P(s));const VEL=17,UP=V(0,1,0);
const gnd=(s,X)=>terrH(R-X,s/R);
function apply(st){const L=st.L,k=st.k??1,on=n=>L>n?1:(L==n?ss(0,1,k):0),s=st.s,t=st.t;U.uTime.value=t+20;
 const toyT=L<1,real=on(4),gold=on(5),snow=on(8),sOf=st.sOf;U.uReal.value=real;U.uSnow.value=snow;U.uRoad.value=L>2?1:on(2);
 toy.visible=toyT;loco.visible=!toyT;
 for(const n in mats){const m=mats[n],u=m.userData;m.color.lerpColors(u.toy,u.real,real);m.roughness=mix(u.tr,u.rr,real);m.metalness=mix(u.tm,u.rm,real);m.envMapIntensity=real;m.clearcoat=u.cc*real;m.clearcoatRoughness=.06}
 glass.color.set(0x9fd0ff).lerp(new THREE.Color(0x06080b),real);glass.roughness=mix(.3,.05,real);glass.clearcoat=real;
 placeVeh(toy,s);placeVeh(loco,s);const bmp=q=>(Math.sin(q*1.9)+Math.sin(q*3.37+1)*.6+Math.sin(q*.83)*.8);const fz=bmp(s+2.8),rz=bmp(s-2.8);
 body.position.y=(fz+rz)*.018;body.rotation.x=(rz-fz)*.007;body.rotation.z=Math.sin(s*.9)*.012-.012;toy.position.y=Math.abs(Math.sin(t*9))*.12;toy.rotation.z=Math.sin(t*9)*.02;
 for(const w of toyW)w.rotation.x=s/1.05;for(const w of wheels){w.m.rotation.x=s/1.07;w.st.position.y=1.07+bmp(s+w.z+w.s)*.012;w.st.rotation.y=w.z>0?.055+.03*Math.sin(t*1.3):0}
 const brk=st.brk||(()=>-1e9),fallT=q=>{if(brk(t)<q)return -1;let a=t-12,b=t;if(brk(a)>=q)return 12;for(let i=0;i<22;i++){const m=(a+b)/2;brk(m)<q?a=m:b=m}return t-b};
 loco.userData.snow.visible=snow>.35;banks.visible=snow>.02;banks.position.y=-(1-snow)*1.3;rocks.visible=L>=2;road.visible=true;
 for(const n in bm){const B=bm[n];if(st.brk||B.dirty){B.L.forEach((b,i)=>{const f=st.brk?fallT(b.s):-1;if(f<0){B.I.setMatrixAt(i,b.m);return}const r=b.r;_q.setFromAxisAngle(_s.set(r[1]-.5,r[2]-.5,r[3]-.5).normalize(),(r[0]*5+2)*f);_b.copy(b.m).setPosition(0,0,0);_m.makeRotationFromQuaternion(_q).multiply(_b);const o=P(b.s+f*9*r[0],6.6+f*(5+8*r[1]),b.c.y+f*(5+7*r[2])-6*f*f);_m.setPosition(o);B.I.setMatrixAt(i,_m)});B.I.instanceMatrix.needsUpdate=true;B.dirty=!!st.brk}}
 bm.red.I.visible=L>=1;
 toyLand.visible=L<2;terr.visible=L>=2;if(L==2){const g=1-Math.pow(1-ss(0,1,k),2);terr.scale.y=mix(.05,1,g)}else terr.scale.y=1;
 trees.forEach(o=>o.visible=L>=3);U.uGrow.value=L>3?1:clamp(k);
 waterM.color.set(0x2f86e8).lerp(new THREE.Color(0x141a26),gold);waterM.roughness=mix(.35,.14,gold);
 // свет: солнце держим в кадре, поворачиваем вместе с дорогой
 const yaw=s/R*.85,sd=V(-.36,.235,-.90).normalize().applyAxisAngle(UP,yaw),dayD=V(.55,.75,.6).normalize().applyAxisAngle(UP,yaw);skyU.uSun.value.copy(sd);skyU.uG.value=gold;
 const D=dayD.clone().lerp(V(-.42,.46,-.42).normalize().applyAxisAngle(UP,yaw),gold).normalize(),tg=wL(s,0,0,-2);sun.position.copy(tg).addScaledVector(D,130);sun.target.position.copy(tg);
 sun.color.set(0xffffff).lerp(new THREE.Color(0xffb27c),gold);sun.intensity=mix(2.6,L<7?4.4:3.7,gold)*(1-.4*snow);sun.castShadow=L>=6;sun.shadow.intensity=on(6);
 hemi.color.set(0xcfe0ff).lerp(new THREE.Color(0x6f78a8),gold);hemi.groundColor.set(0x6a7060).lerp(new THREE.Color(0x2b2430),gold);hemi.intensity=mix(1.7,.75,gold);
 fill.position.copy(wL(s,14,12,22));fill.target.position.copy(tg);fill.color.set(0xffffff).lerp(new THREE.Color(0x93a4e0),gold);fill.intensity=mix(.6,1.25,gold)*(real?1:.6)+(L==4?1.6*real:0);
 scene.environment=real>0?(gold>.5?envDusk:envDay):null;scene.environmentIntensity=mix(.6,1.15,gold);scene.environmentRotation.y=yaw;
 scene.fog.color.set(0x7f9cd0).lerp(new THREE.Color(0x6b5650),gold).lerp(new THREE.Color(0x676479),snow);scene.fog.density=mix(L<2?.0002:.0006,.0027,gold)+.0004*snow;
 lampM.color.setRGB(1,.95,.8).multiplyScalar(mix(1,.42,gold)+on(10)*3.3);drl.color.setRGB(1,1,1).multiplyScalar(mix(1,1.1,gold)+on(10)*1.5);
 cabL.intensity=0;const hl=on(10);nose.position.copy(wL(s,0,2.2,6.6));nose.intensity=8*hl;
 spot.position.copy(wL(s,0,2.6,5));spot.target.position.copy(wL(s,.6,0,22));spot.intensity=150*hl;beamM.uniforms.uA.value=.13*hl;const fl=.96+.04*Math.sin(t*31);glows.forEach((g,i)=>g.material.opacity=(i<2?.72:i<4?.5:.42)*hl*fl);
 bloom.strength=mix(0,.16,gold)+.16*hl;bloom.enabled=gold>0;snU.uA.value=on(9);flakes.visible=L>=9;
 const sh=st.shake||0,c=wL(s,...st.cam);c.x+=Math.sin(t*37)*.05*sh;c.y+=Math.sin(t*43+1)*.06*sh;cam.position.copy(c);cam.fov=st.fov||44;cam.lookAt(wL(s,...st.look));cam.rotateZ(Math.sin(t*29)*.004*sh);cam.updateProjectionMatrix();cam.updateMatrixWorld();sky.position.copy(c);snU.uC.value.copy(c);
 const sv=c.clone().addScaledVector(sd,1000).project(cam);fin.uniforms.uS.value.set(sv.x*.5+.5,sv.y*.5+.5);fin.uniforms.uRay.value=.95*gold*(1-.3*snow);fin.uniforms.uG.value=ss(0,1,real*.35+gold*.65);fin.uniforms.uT.value=t%7;fin.uniforms.uE.value=mix(1.25,1.0,snow);fin.uniforms.uF.value=st.flash||0;
 // игрушечная пыль — шарики
 const vol=on(7),toyD=L<4;toyPuffs.visible=toyD;puffs.visible=!toyD;
 if(toyD){for(let i=0;i<26;i++){const id=Math.floor(t*16)-i,a=t-id/16,h=hash(id),o=P(sOf(t-a)-4.8,(id%2?1.6:-1.6)+(h-.5)*a*2,.5+a*2.2);_m.compose(o,_q.identity(),_s.setScalar(Math.max(.01,(.35+a*.9)*ss(1.65,1.1,a))));toyPuffs.setMatrixAt(i,_m)}toyPuffs.instanceMatrix.needsUpdate=true}
 else{const list=[];const add=(o,sz,r,cell,al,sc,cr,cg,cb)=>list.push([o.x,o.y,o.z,sz,r,cell,al,sc,cr,cg,cb,0]);
  // объёмная пыль из-под колёс
  const rate=mix(26,88,vol),life=mix(1.1,3.4,vol),e0=Math.floor((t+50)*rate);for(let i=0;i<life*rate;i++){const id=e0-i,te=id/rate-50,a=t-te;if(a<0||a>life)continue;const h1=hash(id),h2=hash(id+.37),h3=hash(id+.71),fr=h3<.16;const side=id%2?1:-1;
   const o=P(sOf(te)+(fr?1.8:-3.9)+2.5*(1-Math.exp(-a*3)),side*(1.7+(fr?.35:0))+(h1-.5)*(1+a*2.6)+side*a*.5+a*a*.25,.45+a*(1.1+2.1*h2)*(1-.12*a)*mix(.6,1,vol));const u=a/life,al=ss(0,.1,a)*ss(1,.35,u)*mix(.22,fr?.3:.62,vol)*ss(-.1,.5,a+.1);
   const cr=mix(mix(.46,.36,gold),.66,snow),cg=mix(mix(.38,.27,gold),.70,snow),cb=mix(mix(.30,.20,gold),.80,snow);add(o,(.45+a*mix(.8,1.25,vol))*(fr?.7:1)*(.8+.5*h2),h1*6.28+a*(h2-.5),Math.floor(h3*8.99),al,1.1,cr,cg,cb)}
  // лавина: клубы катятся за машиной и накрывают склон
  if(st.brk){const ra=92,li=3.6,e1=Math.floor((t+50)*ra);for(let i=0;i<ra*li;i++){const id=e1-i,te=id/ra-50,a=t-te;if(a<0||a>li)continue;const b=brk(te);if(b<S0)continue;const h1=hash(id+.23),h2=hash(id+.67),h3=hash(id+.91),h4=hash(id+.11);const X=mix(11,-62,Math.pow(h1,1.25)),up=-X/62;const lead=3*(h4-.5)-Math.max(0,up)*14*0+6*Math.max(0,up);
    const q=b+lead+VEL*.62*(1-Math.exp(-a*1.1))/1.1*1.0,XX=X+a*5.5*(1-.35*a/li);const g=Math.max(gnd(q,XX),-22);const o=P(q,XX,g+1.2+a*(2.2+3.4*h2));const sz=(1.7+a*2.3)*(.75+.6*h3);add(o,sz,h2*6.28+a*(h1-.5)*.9,Math.floor(h3*8.99),.80*ss(0,.22,a)*ss(li,1.4,a),1.15,.60,.64,.74)}}
  const f=V();cam.getWorldDirection(f);for(const q of list)q.d=(q[0]-c.x)*f.x+(q[1]-c.y)*f.y+(q[2]-c.z)*f.z;const l2=list.filter(q=>q.d>1);l2.sort((a,b)=>b.d-a.d);const n=Math.min(NP,l2.length);for(let i=0;i<n;i++){const q=l2[i];aP.array.set(q.slice(0,4),i*4);aQ.array.set(q.slice(4,8),i*4);aC.array.set(q.slice(8,12),i*4)}aP.needsUpdate=aQ.needsUpdate=aC.needsUpdate=true;pg.instanceCount=n;
  puM.uniforms.uL.value.copy(D).applyMatrix4(new THREE.Matrix4().extractRotation(cam.matrixWorldInverse)).normalize();puM.uniforms.uSC.value.set(2.2,2.2,2.2).lerp(V(2.7,1.95,1.5),gold);puM.uniforms.uAC.value.set(1.1,1.15,1.25).lerp(V(.46,.45,.60),gold)}
 blocks.visible=!!st.brk;if(st.brk){const ra=130,e=Math.floor((t+50)*ra);for(let i=0;i<NB;i++){const id=e-i,te=id/ra-50,a=t-te,h1=hash(id+.29),h2=hash(id+.61),h3=hash(id+.83),X=mix(7,-36,h1)+a*(7+5*h2),q=brk(te)+a*VEL*(.75+.5*h3)+2;const gy=Math.max(gnd(q,X),-25),b=Math.abs(Math.sin(a*(3+3*h2)))*(1.2+3*h3)*Math.exp(-a*.5);const z=(.18+Math.pow(h2,3)*1.5)*ss(2,1.5,a)+.001;_m.compose(P(q,X,gy+b+z*.4),_q.setFromEuler(new THREE.Euler(a*6*h1,a*5*h2,h3*6)),_s.setScalar(z));blocks.setMatrixAt(i,_m)}blocks.instanceMatrix.needsUpdate=true}
}
window.shot=st=>{const s0=st.s0??0,v=st.v??VEL;st.sOf??=q=>s0+v*q;st.s=st.sOf(st.t);if(st.brkA!=null)st.brk=q=>st.sOf(q)+Math.min(st.brkA+(st.brkV||0)*q,st.gap??-13);apply(st);comp.render();return renderer.domElement};
window.grab=(q=.95)=>renderer.domElement.toDataURL('image/jpeg',q);window.READY=1;
