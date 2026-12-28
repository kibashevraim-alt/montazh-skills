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
const U={uSnow:{value:0},uReal:{value:0},uGrow:{value:0},uTime:{value:0}};

// ---------- материалы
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
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vLP;varying vec3 vWN;varying float vId;uniform float uSnow,uReal;float gSnow;'+NOISE)
 .replace('#include <color_fragment>',`#include <color_fragment>
 vec3 wn=normalize(vWN);gSnow=0.;
 ${kind=='wood'?`{float g=fb(vec3(vLP.x*9.,vLP.y*9.,vLP.z*2.)+vId*40.);diffuseColor.rgb*=mix(.75+.5*vId,(.45+.9*g)*(.6+.7*vId),.35+.65*uReal);}`:''}
 ${kind=='metal'?`{float g=fb(vLP*3.);diffuseColor.rgb*=mix(1.,.6+.8*g,uReal);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.05,.03),uReal*.35*smoothstep(.52,.72,fb(vLP*1.7+9.)));}`:''}
 ${kind=='tree'?`{diffuseColor.rgb*=smoothstep(-.02,.17,length(vLP.xz)+vLP.y*.09)*(.6+1.0*vId)*(.45+.75*vn(vLP*vec3(9.,6.,9.)+vId*20.));}`:''}
 ${kind=='terrain'?`{float sl=wn.y;float f=fb(vWP*.09),f2=fb(vWP*.6);
  vec3 rock=mix(vec3(.13,.13,.15),vec3(.33,.32,.34),f*1.1)*(.55+.9*f2);vec3 gr=mix(vec3(.045,.075,.03),vec3(.11,.13,.055),f2);
  vec3 c=mix(rock,gr,smoothstep(.62,.8,sl+f*.12)*(1.-smoothstep(55.,95.,vWP.y+f*40.)));
  float cap=smoothstep(45.,95.,vWP.y+f*55.)*smoothstep(.40,.60,f2*.35+f*.45+sl*.42);c=mix(c,vec3(.8,.84,.92),cap);diffuseColor.rgb=c;}`:''}
 {float th=${kind=='tree'?'.12':kind=='terrain'?'.30':'.62'};float n=fb(vWP*${kind=='terrain'?'.5':'2.6'});
 ${kind=='car'?'n=fb(vLP*2.6);':''}
 gSnow=smoothstep(th,th+.16,wn.y+(n-.5)*${kind=='tree'?'1.5':'.9'}-(1.-uSnow)*1.6);${kind=='tree'?'gSnow*=.85;':''}
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${kind=='tree'?'.27,.32,.41':kind=='terrain'?'.55,.59,.70':kind=='wood'?'.42,.46,.54':'.72,.77,.86'}),gSnow);}`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 ${kind=='terrain'?`{float e=.9;float d=length(vWP-cameraPosition);vec3 q=vWP*.16;float b=fb(q);vec3 g=vec3(fb(q+vec3(e*.16,0.,0.))-b,fb(q+vec3(0.,e*.16,0.))-b,fb(q+vec3(0.,0.,e*.16))-b)/e;normal=normalize(normal-mat3(viewMatrix)*g*mix(2.,4.5,smoothstep(80.,250.,d))*(.6+.4*uReal));}`:''}`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,gSnow);'+(kind=='metal'?'roughnessFactor=clamp(roughnessFactor+uReal*(fb(vLP*5.)-.45)*.5,.12,1.);':''))
 .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-gSnow;')
 .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=1.-gSnow;');
 };m.customProgramCacheKey=()=>'p'+kind;return m}
function M(name,toy,real,{tr=.55,tm=0,rr=.45,rm=.8,kind='metal',em=0,side}={}){const m=patch(new THREE.MeshStandardMaterial({color:toy,roughness:tr,metalness:tm}),kind);
 if(side)m.side=side;m.userData={toy:new THREE.Color(toy),real:new THREE.Color(real),tr,tm,rr,rm,em};mats[name]=m;return m}
M('body',0x1546c8,0x14161b,{rr:.38});M('boiler',0xc4121f,0x191b20,{rr:.34,rm:.85});M('frame',0x3b3f48,0x15161a,{rr:.55});
M('trim',0xc4121f,0x3d0d10,{rr:.5,rm:.4});M('brass',0xf0b41c,0xb57a2c,{rr:.26,rm:1});M('steel',0xc9ced8,0x8d929c,{rr:.3,rm:1});
M('dark',0x24262c,0x0d0e11,{rr:.6,rm:.5});M('coal',0x111111,0x08080a,{rr:.8,rm:0});
M('carA',0x1546c8,0x2b1210,{rr:.5,rm:.15});M('roof',0x33363e,0x141519,{rr:.6,rm:.4});
M('wood',0x9a4a1c,0x4a2f20,{kind:'wood',tr:.8,rr:.88,rm:0});M('plank',0xa04c1c,0x4e3122,{kind:'wood',tr:.8,rr:.85,rm:0});
M('rail',0xdcdfee,0x6d6a6c,{rr:.32,rm:1});M('snow',0xdfe6f5,0xdfe6f5,{kind:'',tr:.95,rr:.95,rm:0});
const glass=new THREE.MeshStandardMaterial({color:0x2a2018,emissive:0xff4e12,emissiveIntensity:0,roughness:.2});
const lampM=new THREE.MeshBasicMaterial({color:0xfff3cf});

// ---------- сборка
const R=110, P=(s,x=0,y=0)=>{const f=s/R;return V(-(R-x)*Math.cos(f),y,(R-x)*Math.sin(f))};
class Kit{constructor(){this.g={}}
 add(m,g,x=0,y=0,z=0,rx=0,ry=0,rz=0){g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).setPosition(x,y,z));(this.g[m]??=[]).push(g);return this}
 box(m,w,h,d,x,y,z,rx,ry,rz){return this.add(m,new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)}
 cyl(m,r1,r2,l,x,y,z,ax='y',n=28){return this.add(m,new THREE.CylinderGeometry(r1,r2,l,n),x,y,z,ax=='z'?PI/2:0,0,ax=='x'?PI/2:0)}
 sph(m,r,x,y,z,n=10){return this.add(m,new THREE.SphereGeometry(r,n,Math.max(5,n>>1)),x,y,z)}
 tor(m,r,t,x,y,z,ax='z',n=36){return this.add(m,new THREE.TorusGeometry(r,t,8,n),x,y,z,ax=='y'?PI/2:0,ax=='x'?PI/2:0)}
 pipe(m,pts,r){return this.add(m,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),false,'catmullrom',.12),pts.length*8,r,7))}
 bar(m,a,b,r,n=8){a=V(...a);b=V(...b);const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r,r,d.length(),n);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));return this.add(m,g,...a.add(b).multiplyScalar(.5).toArray())}
 build(cast=true){const G=new THREE.Group();for(const k in this.g){const o=new THREE.Mesh(mergeGeometries(this.g[k]),k=='glass'?glass:k=='lamp'?lampM:mats[k]||toyM[k]);o.castShadow=o.receiveShadow=cast&&k!='lamp';G.add(o)}return G}}
const toyM={};for(const[k,c]of Object.entries({tR:0xd0101e,tY:0xf2c200,tB:0x1546c8,tG:0x149a38,tW:0x9fd0ff,tK:0x33343a}))toyM[k]=new THREE.MeshStandardMaterial({color:c,roughness:.55});

// игрушечный поезд
const toy=(()=>{const k=new Kit();k.box('tR',2.6,.7,9.2,0,1.5,.8).cyl('tR',1.15,1.15,6.2,0,2.85,1.9,'z').cyl('tY',1.25,1.25,.5,0,2.85,5.1,'z').box('tY',3.3,.55,.7,0,1.0,5.8)
 .cyl('tB',.62,.42,1.6,0,4.5,3.9).cyl('tY',.45,.45,.6,0,4.3,5.0,'z').cyl('lamp',.38,.38,.1,0,4.3,5.33,'z').box('tB',2.8,3,2.8,0,3.0,-2.6).box('tY',3.2,.3,3.3,0,4.65,-2.6)
 .box('tW',2.84,1.1,1.6,0,3.7,-2.6);for(const x of[-1.1,1.1])for(const z of[-2.6,-.8,1,2.8]){k.cyl('tR',.8,.8,.3,x,.85,z,'x').cyl('tY',.35,.35,.36,x,.85,z,'x')}return k.build()})();
const toyCar=c=>{const k=new Kit();k.box(c,2.7,2.7,9.4,0,2.5,0).box('tY',3,.3,9.8,0,4,0).box('tK',2.2,.3,9.4,0,1,0);for(const x of[-1,1])for(const z of[-3.4,-2.2,2.2,3.4])k.cyl('tK',.5,.5,.25,x,.5,z,'x');return k.build()};

// снежная шапка
function pad(w,l,h,sd=0){const nx=Math.max(4,Math.round(w/.09)),nz=Math.max(4,Math.round(l/.12)),g=new THREE.PlaneGeometry(w,l,nx,nz);g.rotateX(-PI/2);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),ex=1-Math.pow(Math.abs(x)/(w/2),4),ez=1-Math.pow(Math.abs(z)/(l/2),8),n=fbm(x*2+sd,z*1.6+sd*3,3);p.setY(i,h*(.15+1.5*n)*Math.pow(Math.max(0,ex*ez),.5)-.03);p.setX(i,x*(1+.25*(n-.45)))}g.computeVertexNormals();return g}

// детальный паровоз
const loco=new THREE.Group(), wheels=[], rods=[];
(()=>{const k=new Kit(),sn=new Kit();
 k.cyl('boiler',.98,.98,7.4,0,2.62,.9,'z',40).cyl('body',1.05,1.05,1.5,0,2.62,5.2,'z',40);
 for(const z of[-2.2,-.9,.4,1.7,3,4.3])k.tor('brass',.995,.035,0,2.62,z);
 k.cyl('body',1.0,1.05,.16,0,2.62,6.02,'z',40).add('body',new THREE.SphereGeometry(1.5,32,10,0,PI*2,0,.6),0,2.62,4.92,PI/2);
 k.tor('brass',.33,.045,0,2.62,6.44).cyl('dark',.31,.31,.08,0,2.62,6.42,'z').cyl('steel',.07,.07,.25,0,2.62,6.5,'z');k.tor('steel',1.03,.05,0,2.62,6.05);
 for(let i=0;i<24;i++){const a=i/24*PI*2;k.sph('steel',.052,Math.cos(a)*.93,2.62+Math.sin(a)*.93,6.12,8)}
 for(const y of[2.2,3.04])k.box('dark',.75,.08,.08,.5,y,6.3);k.bar('steel',[-.75,3.35,6.1],[.75,3.35,6.1],.03);
 for(const z of[4.5,5.9])for(let i=0;i<22;i++){const a=i/22*PI-.0;k.sph('steel',.032,Math.cos(a)*1.06,2.62+Math.sin(a)*1.06,z,6)}
 k.cyl('body',.36,.46,.5,0,3.8,5.1).cyl('body',.34,.34,.8,0,4.3,5.1).cyl('body',.68,.36,.62,0,4.95,5.1).tor('brass',.68,.05,0,5.26,5.1,'y').cyl('coal',.6,.6,.03,0,5.24,5.1).tor('brass',.37,.04,0,4.6,5.1,'y');
 k.box('dark',.7,.1,.6,0,3.78,6.05).cyl('body',.4,.4,.55,0,4.2,6.1,'z').tor('brass',.4,.06,0,4.2,6.4).cyl('lamp',.35,.35,.06,0,4.2,6.4,'z').box('body',.3,.2,.3,0,4.66,6.05);
 k.cyl('boiler',.45,.5,.6,0,3.75,2.8).add('boiler',new THREE.SphereGeometry(.45,24,10,0,PI*2,0,PI/2),0,4.05,2.8).tor('brass',.47,.04,0,4.03,2.8,'y');
 k.cyl('brass',.4,.45,.7,0,3.75,.8).add('brass',new THREE.SphereGeometry(.4,24,10,0,PI*2,0,PI/2),0,4.1,.8);
 k.cyl('brass',.05,.05,.5,.18,3.9,-1.2).cyl('brass',.09,.06,.18,.18,4.2,-1.2).cyl('brass',.05,.05,.5,-.18,3.9,-1.2);
 k.add('brass',new THREE.SphereGeometry(.24,16,8,0,PI*2,0,PI/2),0,3.95,1.8).bar('brass',[-.3,3.6,1.8],[-.3,4.25,1.8],.035).bar('brass',[.3,3.6,1.8],[.3,4.25,1.8],.035).bar('brass',[-.3,4.25,1.8],[.3,4.25,1.8],.035);
 for(const s of[-1,1]){const X=s*1.32;
  k.box('frame',.62,.09,9.2,X*.98,1.72,1.5).box('trim',.05,.2,9.2,s*1.62,1.66,1.5);
  for(let z=-3;z<6;z+=.32)k.sph('steel',.026,s*1.655,1.66,z,6);
  k.pipe('brass',[[s*1.02,3.0,-2.6],[s*1.06,3.0,-.4],[s*1.06,2.6,.2],[s*1.06,2.6,2.3],[s*1.06,3.05,2.9],[s*1.03,3.05,4.4],[s*.7,3.5,5]],.05);
  k.pipe('steel',[[s*1.08,2.25,-2.6],[s*1.1,2.25,4.3],[s*1.1,1.8,4.7]],.04);k.pipe('dark',[[s*.8,3.35,-2.5],[s*.82,3.35,4.2]],.045);
  for(const z of[-1.6,.2,2,3.8])k.box('brass',.1,.12,.1,s*1.07,z>.1&&z<2.5?2.6:3.0,z);
  k.pipe('steel',[[s*1.0,3.45,-2.6],[s*1.25,3.3,-2.2],[s*1.27,3.25,5.2],[s*1.3,3.0,5.9],[s*1.45,1.8,6.5]],.034);
  for(const z of[-1.2,1,3.2,5.2])k.bar('steel',[s*1.0,3.0,z],[s*1.27,3.26,z],.022);
  k.cyl('dark',.3,.3,1.0,s*1.33,2.1,3.2,'y').cyl('brass',.12,.12,.2,s*1.33,2.7,3.2);
  k.cyl('dark',.25,.25,2.4,s*1.4,1.35,-.9,'z');
  k.cyl('body',.5,.5,1.35,s*1.35,1.0,4.5,'z').cyl('steel',.4,.4,.08,s*1.35,1.0,5.2,'z').tor('brass',.5,.035,s*1.35,1,5.18).tor('brass',.5,.035,s*1.35,1,3.84).cyl('body',.3,.3,1.3,s*1.4,1.62,4.5,'z');
  k.bar('steel',[s*1.35,.98,3.9],[s*1.35,.98,2.6],.05).box('steel',.08,.08,1.6,s*1.35,1.24,3.1).box('steel',.08,.08,1.6,s*1.35,.72,3.1);
  k.box('dark',.1,.6,.7,s*1.35,.6,-3.5).box('steel',.35,.06,.5,s*1.4,.55,-3.6);
  // фонари на буфере
  k.box('brass',.2,.1,.2,s*1.25,1.78,6.6).cyl('brass',.17,.17,.3,s*1.25,2.0,6.6).cyl('lamp',.12,.12,.04,s*1.25,2.0,6.78,'z').cyl('brass',.1,.16,.12,s*1.25,2.22,6.6);
  k.cyl('dark',.25,.25,.1,s*.95,1.25,7.02,'z').cyl('steel',.1,.1,.3,s*.95,1.25,6.9,'z');
 }
 k.box('trim',3.3,.55,.26,0,1.32,6.62).box('frame',3.1,.07,1.1,0,1.68,6.15);for(let x=-1.5;x<=1.5;x+=.2){k.sph('brass',.035,x,1.52,6.76,6);k.sph('brass',.035,x,1.12,6.76,6)}
 k.box('dark',.3,.3,.5,0,1.15,6.95).box('steel',.2,.35,.12,0,1.15,7.2);
 // скотосбрасыватель
 for(let i=-13;i<=13;i++){const u=i/13,z=8.25-Math.abs(u)*1.0;k.bar('frame',[u*1.15,1.05,6.8],[u*1.62,.2,z],.042,6)}
 k.bar('trim',[-1.68,.2,7.2],[0,.2,8.3],.07).bar('trim',[1.68,.2,7.2],[0,.2,8.3],.07).box('trim',2.6,.12,.12,0,1.05,6.82);
 k.box('frame',1.0,.5,9.5,0,1.15,1.6);
 // будка
 const cz=-3.75;k.box('body',.09,1.3,2.5,1.42,2.35,cz).box('body',.09,1.3,2.5,-1.42,2.35,cz).box('body',2.9,.09,2.5,0,1.72,cz);
 for(const s of[-1,1]){for(const z of[-4.95,-3.75,-2.55])k.box('body',.1,1.3,.16,s*1.42,3.6,z);k.box('body',.1,.18,2.5,s*1.42,4.2,cz).box('glass',.03,1.1,2.3,s*1.38,3.55,cz).box('brass',.06,.05,2.5,s*1.47,3.0,cz).box('dark',.06,1.1,.05,s*1.42,3.55,-3.15).box('dark',.06,1.1,.05,s*1.42,3.55,-4.35).box('dark',.06,.05,2.4,s*1.42,3.55,cz).box('brass',.03,.4,.9,s*1.475,2.4,cz)}
 k.box('body',2.9,1.35,.09,0,2.35,-2.52).box('body',2.9,.35,.09,0,4.25,-2.52);for(const x of[-1.4,-.62,.62,1.4])k.box('body',.18,1.3,.09,x,3.6,-2.52);for(const s of[-1,1])k.box('glass',.72,1,.03,s*1,3.6,-2.52).box('dark',.04,1,.06,s*1,3.6,-2.48).box('dark',.7,.04,.06,s*1,3.6,-2.48);
 k.add('roof',new THREE.CylinderGeometry(2.6,2.6,3.2,24,1,false,-.63,1.26),0,2.45,cz,-PI/2,0,0).box('roof',1.0,.18,1.4,0,5.1,cz);
 k.box('body',2.9,1.6,.08,0,2.4,-4.98);
 // тендер
 k.box('body',2.8,1.9,5.6,0,2.4,-8.5).box('frame',2.6,.3,5.9,0,1.25,-8.5).box('coal',2.4,.4,4.6,0,3.4,-8.5);k.box('body',2.9,.12,5.7,0,3.38,-8.5).box('brass',2.86,.05,5.64,0,3.2,-8.5);
 for(let i=0;i<150;i++){const r=.14+rnd()*.17;k.add('coal',new THREE.IcosahedronGeometry(r,0),(rnd()-.5)*2.2,3.5+rnd()*.35*(1),-6.2-rnd()*4.6,rnd()*3,rnd()*3)}
 for(const s of[-1,1]){for(let z=-11.1;z<-5.8;z+=.36)for(const y of[1.6,3.1])k.sph('steel',.028,s*1.42,y,z,6);k.box('brass',.02,.6,2,s*1.41,2.4,-8.5);
  for(const z of[-10.4,-9.4,-7.6,-6.6])k.cyl('dark',.45,.45,.14,s*.78,.47,z,'x',24).cyl('steel',.46,.46,.05,s*.72,.47,z,'x',24);k.box('frame',.14,.4,1.9,s*1.0,.55,-9.9).box('frame',.14,.4,1.9,s*1.0,.55,-7.1)}
 loco.add(k.build());
 // колёса
 const mk=(r,n,X)=>{const w=new Kit();w.tor('steel',r-.03,.05,0,0,0,'x',44).add('dark',new THREE.TorusGeometry(r-.1,.075,8,44),0,0,0,0,PI/2).cyl('dark',.2,.2,.24,0,0,0,'x').cyl('steel',.09,.09,.3,0,0,0,'x');
  for(let i=0;i<n;i++){const a=i/n*PI*2;w.bar('dark',[0,Math.cos(a)*.15,Math.sin(a)*.15],[0,Math.cos(a)*(r-.1),Math.sin(a)*(r-.1)],.04,6)}
  if(r>.6){w.box('dark',.1,.34,.9,0,-.5,0).cyl('steel',.09,.09,.35,X>0?.12:-.12,.38,0,'x')}return w.build()};
 for(const s of[-1,1]){for(const z of[-2.4,-.5,1.4]){const w=mk(.86,14,s);w.position.set(s*.85,.86,z);w.userData={r:.86,ph:s>0?0:PI/2};loco.add(w);wheels.push(w)}
  for(const z of[4.0,5.4]){const w=mk(.42,9,s);w.position.set(s*.85,.42,z);w.userData={r:.42,ph:0};loco.add(w);wheels.push(w)}
  const sr=new Kit();sr.box('steel',.07,.13,4.0,0,0,-.5);for(const z of[-2.4,-.5,1.4])sr.cyl('steel',.14,.14,.1,0,0,z,'x').cyl('brass',.07,.07,.13,0,0,z,'x');const S=sr.build();S.position.set(s*1.12,.86,0);loco.add(S);
  const mr=new Kit();mr.box('steel',.07,.15,1,0,0,.5);const Mr=mr.build();loco.add(Mr);const ch=new Kit().box('steel',.22,.42,.36,0,0,0).build();loco.add(ch);rods.push({S,Mr,ch,s,ph:s>0?0:PI/2})}
 // снег на паровозе
 const sp=(w,l,h,x,y,z,sd)=>sn.add('snow',pad(w,l,h,sd),x,y,z);
 for(const s of[-1,1])sp(.6,8.6,.13,s*1.3,1.77,1.6,s*3);sp(3.2,.6,.16,0,1.6,6.6,9);sp(2.9,.9,.12,0,1.72,6.15,2);sp(.7,.7,.12,0,4.6,6.1,4);sp(2.3,3.0,.14,0,5.0,cz,7);sp(1,1.3,.16,0,5.2,cz,8);sp(.8,.8,.1,0,4.48,2.8,5);
 for(const[z,l]of[[4.0,1.4],[1.8,1.0],[-.4,1.2],[-1.9,1.1]])sp(1.1,l,.13,0,3.56,z,z);sp(2.6,5.2,.18,0,3.55,-8.5,6);
 const g=sn.build();g.name='snow';loco.add(g);loco.userData.snow=g})();

function makeCar(){const G=new THREE.Group(),k=new Kit(),L=11.2;k.box('carA',2.8,1.25,L,0,1.95,0).box('carA',2.8,.35,L,0,3.75,0).box('frame',2.5,.35,L,0,1.12,0).box('brass',2.84,.05,L,0,2.55,0).box('glass',2.7,1.1,L-.3,0,3.1,0);
 for(let z=-L/2+.2;z<=L/2;z+=1.2)for(const s of[-1,1])k.box('carA',.1,1.1,.42,s*1.36,3.1,z);for(const z of[-L/2,L/2])k.box('carA',2.8,2.4,.1,0,2.7,z);
 for(let z=-L/2+.8;z<L/2;z+=1.2)for(const s of[-1,1])k.box('dark',.06,.04,.8,s*1.37,3.2,z);
 k.add('roof',new THREE.CylinderGeometry(2.7,2.7,L+.7,20,1,false,-.6,1.2),0,1.95,0,-PI/2,0,0).box('roof',1.1,.35,L-1,0,4.7,0);
 for(const s of[-1,1])for(const z of[-4.6,-3.4,3.4,4.6])k.cyl('dark',.45,.45,.14,s*.78,.47,z,'x',20).box('frame',.12,.35,2,s*1,.55,z>0?4:-4);G.add(k.build());
 const sn=new Kit();sn.add('snow',pad(2.5,L+.4,.14,3),0,4.55,0).add('snow',pad(1.1,L-1,.13,5),0,4.86,0);const g=sn.build();G.add(g);G.userData.snow=g;return G}
const cars=[0,1,2,3].map(makeCar), toyCars=['tG','tR','tB','tG'].map(toyCar);
scene.add(loco,toy,...cars,...toyCars);
const carS=[-17.6,-29.6,-41.6,-53.6], toyS=[-9.6,-20,-30.4,-40.8];

// ---------- мост
const S0=-170,S1=150,BH=30;
const groundAt=(s)=>-BH;
const beams=[];function beam(a,b,w,h,s,mat='wood'){beams.push({a,b,w,h,s,mat})}
for(let s=S0;s<=S1;s+=4){const x=[-1.7,-.6,.6,1.7],o=[-7.2,-2.4,2.4,7.2];const at=(i,y)=>P(s,mix(x[i],o[i],-y/BH),y-.9);
 for(let i=0;i<4;i++)beam(at(i,0),at(i,-BH),.4,.4,s);
 for(let j=0;j<=5;j++){const y=-j*6;beam(P(s,mix(-2.2,-7.6,j/5),y-1),P(s,mix(2.2,7.6,j/5),y-1),.34,.36,s);
  if(j<5){beam(at(0,y),at(3,y-6),.12,.3,s);beam(at(3,y),at(0,y-6),.12,.3,s);
   if(s+4<=S1)for(const i of[0,3]){const n=y2=>P(s+4,mix(x[i],o[i],-y2/BH),y2-.9);beam(at(i,y-6),n(y-6),.22,.28,s+2);if((s/4+j)%2)beam(at(i,y),n(y-6),.12,.26,s+2);else beam(at(i,y-6),n(y),.12,.26,s+2)}}}
 for(const X of[-1.6,-.75,.75,1.6])if(s+4<=S1)beam(P(s,X,-.55),P(s+4,X,-.55),.34,.5,s+2);
 for(const X of[-1.85,1.85])if(s+4<=S1)beam(P(s,X,.12),P(s+4,X,.12),.2,.22,s+2,'plank')}
for(let s=S0;s<=S1;s+=.62){const j=(hash(s)-.5)*.25;beam(P(s,-2.15+j,-.16),P(s,2.15+j,-.16),.34,.28,s,'plank')}
for(let i=0;i<5;i++)for(let s=S0;s<S1;s+=3.1){const X=-.5+i*.25,q=s+hash(i)*3;beam(P(q,X,.0),P(q+3.06,X,.0),.235,.06,q,'plank')}
const bm={};const _q=new THREE.Quaternion(),_m=new THREE.Matrix4(),_s=V(),_b=new THREE.Matrix4();
for(const mt of['wood','plank']){const L=beams.filter(b=>b.mat==mt),I=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mats[mt],L.length);I.castShadow=I.receiveShadow=true;I.frustumCulled=false;
 L.forEach((b,i)=>{const d=b.b.clone().sub(b.a),l=d.length();d.normalize();const x=V(0,1,0).cross(d);if(x.length()<.01)x.set(1,0,0);x.normalize();const y=d.clone().cross(x);b.m=new THREE.Matrix4().makeBasis(x.multiplyScalar(b.w),y.multiplyScalar(b.h),d.multiplyScalar(l));b.c=b.a.clone().add(b.b).multiplyScalar(.5);b.m.setPosition(b.c);I.setMatrixAt(i,b.m);
  b.r=[hash(i),hash(i+.31),hash(i+.77),hash(i+.53)]});bm[mt]={I,L,dirty:false};scene.add(I)}
// рельсы и сугробы кусками, чтобы могли падать
const segs=[];for(let s=S0;s<S1;s+=4){const G=new THREE.Group(),k=new Kit();const sn=new Kit(),c=P(s+2);
 const strip=(X,w,h,y,m)=>{const g=new THREE.BoxGeometry(w,h,4.02,1,1,2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const v=P(s+2+p.getZ(i),X+p.getX(i),y+p.getY(i)).sub(c);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();k.add(m,g)};
 for(const X of[-.78,.78]){strip(X,.08,.12,.14,'rail');strip(X,.16,.03,.06,'rail');strip(X,.05,.08,.09,'dark')}
 const drift=(X,w,h,y,sd,thr)=>{const g=new THREE.PlaneGeometry(w,4.02,thr!=null?18:12,40);g.rotateX(-PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),q=s+2+p.getZ(i);const e=Math.sqrt(Math.max(0,1-Math.pow(Math.abs(x)/(w/2),2.5)));let n=fbm(q*.8+sd,x*1.5+sd,4);
   const hh=thr!=null?((fbm(q*.45+sd,x*1.3+sd,4)-thr)*1.1):h*(.45+1.1*n)*e;const v=P(q,X+x*(thr!=null?1:1+.5*(n-.5)),y+Math.min(hh,.14+h)-(e<.05?.25:0)).sub(c);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();sn.add('snow',g)};
 drift(-1.95,.95,.42,.1,3);drift(1.95,.95,.42,.1,8);drift(0,1.36,.06,-.0,5,.44);
 const A=k.build(),B=sn.build();G.add(A,B);G.position.copy(c);G.userData={s:s+2,c,snow:B};scene.add(G);segs.push(G)}

// ---------- земля
const terrH=(r,f)=>{const x=-r*Math.cos(f),z=r*Math.sin(f),d=r-R;let h=-BH-2;
 const n=fbm(x*.03+50,z*.03+50,5);
 h+=ss(9,60,d)*27+ss(50,150,d)*8+(n-.5)*12*ss(6,30,d);
 const mk=ss(150,420,d);h+=mk*(ridge(x*.0075+20,z*.0075+7,7)*205-12)+ss(100,200,d)*(ridge(x*.02,z*.02,5)-.3)*26;
 h+=ss(R-55,R-90,r)*0; const e=ss(-28,-62,d);h+=e*(14+n*22);
 const riv=Math.exp(-Math.pow((d+19)/9,2));h-=riv*5*1;return h+(fbm(x*.18,z*.18,3)-.5)*2.5};
const terr=(()=>{const na=720,rs=[];for(let r=6;r<R+60;r+=2.4)rs.push(r);let r=R+60,dr=2.6;while(r<760){rs.push(r);dr*=1.013;r+=dr}
 const g=new THREE.BufferGeometry(),p=new Float32Array(rs.length*(na+1)*3),ix=[];let q=0;for(const r of rs)for(let a=0;a<=na;a++){const f=a/na*PI*2-PI;p[q++]=-r*Math.cos(f);p[q++]=terrH(r,f);p[q++]=r*Math.sin(f)}
 for(let i=0;i<rs.length-1;i++)for(let a=0;a<na;a++){const o=i*(na+1)+a;ix.push(o,o+1,o+na+1,o+1,o+na+2,o+na+1)}
 g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const nn=g.attributes.normal;if(nn.getY(5000)<0){for(let i=0;i<nn.count*3;i++)nn.array[i]*=-1}
 const m=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({roughness:1,side:THREE.DoubleSide}),'terrain'));m.receiveShadow=true;scene.add(m);return m})();
const waterM=new THREE.MeshStandardMaterial({color:0x2f86e8,roughness:.35});const water=new THREE.Mesh(new THREE.CircleGeometry(R+30,80).rotateX(-PI/2),waterM);water.position.y=-BH-4.2;scene.add(water);
// игрушечная земля
const toyLand=new THREE.Group();{const gM=new THREE.MeshStandardMaterial({color:0x3fc24a,roughness:.9}),mM=new THREE.MeshStandardMaterial({color:0x8f97c2,roughness:.9,flatShading:false}),tM=new THREE.MeshStandardMaterial({color:0x1f9c4d,roughness:.8});
 const ring=new THREE.Mesh(new THREE.RingGeometry(R+9,900,90,1).rotateX(-PI/2),gM);ring.position.y=-6;toyLand.add(ring);const isl=new THREE.Mesh(new THREE.CircleGeometry(R-34,60).rotateX(-PI/2),gM);isl.position.y=-BH+1;toyLand.add(isl);
 const wall=new THREE.Mesh(new THREE.CylinderGeometry(R+9,R+9,BH,90,1,true),gM);gM.side=2;wall.position.y=-6-BH/2;toyLand.add(wall);
 for(let i=0;i<46;i++){const f=i/46*PI*2+hash(i)*.08,r=R+230+hash(i+.5)*130,h=62+hash(i+.2)*75;const c=new THREE.Mesh(new THREE.ConeGeometry(h*.62,h,7+(i%4)),mM);c.position.set(-r*Math.cos(f),h/2-12,r*Math.sin(f));toyLand.add(c)}
 for(let i=0;i<260;i++){const f=-1.4+hash(i+.1)*2.4,r=R+13+hash(i+.9)*70,h=5+hash(i+.4)*4;const c=new THREE.Mesh(new THREE.ConeGeometry(h*.3,h,8),tM);c.position.set(-r*Math.cos(f),-6+h/2,r*Math.sin(f));toyLand.add(c)}}
scene.add(toyLand);
// деревья
const trees=[];{const mk=(lay,seg,jag)=>{const gs=[];for(let i=0;i<lay;i++){const u=i/lay,y0=.1+u*.82,rad=.24*(1-u)*(1+.12*Math.sin(i*5)),h=.95/lay*2.1;const g=new THREE.ConeGeometry(rad,h,seg,1,true);const p=g.attributes.position;for(let j=0;j<p.count;j++)if(p.getY(j)<0){const c=j%(seg+1)%seg,k=jag?(c%2?.55:1.15)*(0.85+.3*hash(c+i*17)):1;p.setX(j,p.getX(j)*k);p.setZ(j,p.getZ(j)*k);if(jag)p.setY(j,p.getY(j)+(c%2?.03:-.015))}g.rotateY(i*1.7);g.translate(0,y0+h/2-.05,0);gs.push(g.toNonIndexed())}
  const t=new THREE.CylinderGeometry(.012,.02,.2,5).toNonIndexed();t.translate(0,.08,0);gs.push(t);const g=mergeGeometries(gs);g.computeVertexNormals();return g};
 const tm=patch(new THREE.MeshStandardMaterial({color:0x1c4a28,roughness:.9,side:THREE.DoubleSide}),'tree');const near=[],far=[];
 let n=0,i=0;while(n<9000&&i<200000){i++;const f=-2.3+rnd()*3.3,out=rnd()<.86;const r=out?R+11+Math.pow(rnd(),1.5)*210:18+rnd()*(R-75);const h=terrH(r,f);if(h>62||h<-BH-1)continue;const x=-r*Math.cos(f),z=r*Math.sin(f);if(fbm(x*.03,z*.03,3)<.33&&out&&r>R+60)continue;n++;(r<R+58&&out?near:far).push([x,h-.4,z,7+rnd()*8,rnd()*6])}
 window.TREES=[near.length,far.length];
 for(const[L,g,c]of[[near,mk(11,16,true),true],[far,mk(6,8,true),false]]){const I=new THREE.InstancedMesh(g,tm,L.length);L.forEach((t,i)=>{_m.compose(V(t[0],t[1],t[2]),_q.setFromAxisAngle(V(0,1,0),t[4]),_s.set(t[3]*.95,t[3],t[3]*.95));I.setMatrixAt(i,_m)});I.frustumCulled=false;I.receiveShadow=c;scene.add(I);trees.push(I)}}

// ---------- небо, свет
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
const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:260});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0xbfd4ff,0x55604a,1);scene.add(hemi);
const fill=new THREE.DirectionalLight(0x9db4ff,.5);scene.add(fill,fill.target);
const spot=new THREE.SpotLight(0xffd79a,0,70,.42,.7,1.2);scene.add(spot,spot.target);const cabL=new THREE.PointLight(0xff6a20,0,9,1.6);scene.add(cabL);const nose=new THREE.PointLight(0xffc878,0,9,1.5);scene.add(nose);
scene.fog=new THREE.FogExp2(0x88a0c8,.0008);
const pm=new THREE.PMREMGenerator(renderer);function env(g){const s=new THREE.Scene(),m=skyM.clone();m.uniforms={uG:{value:g},uSun:{value:V(-.42,.1,-.9).normalize()},uTime:{value:0}};s.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),m));const f=new THREE.Mesh(new THREE.CircleGeometry(49,24).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:g?0x2a2630:0x56604f}));f.position.y=-3;s.add(f);
 const k=new THREE.Mesh(new THREE.PlaneGeometry(26,9),new THREE.MeshBasicMaterial({color:new THREE.Color(g?1.6:2.2,g?1.5:2.2,g?1.8:2.4),side:2}));k.position.set(18,22,16);k.lookAt(0,0,0);s.add(k);return pm.fromScene(s,.02).texture}
const envDay=env(0),envDusk=env(1);

// ---------- дым: атлас клубов (альфа + нормали)
const puffT=(()=>{const rt=new THREE.WebGLRenderTarget(1536,1536,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});const m=new THREE.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:NOISE+`varying vec2 u;
 float bil(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*abs(vn(p)*2.-1.);p=p*2.07+3.1;a*=.44;}return s;}
 float H(vec2 p,float id){vec3 q=vec3(p*1.55,id*7.3);q.xy+=.35*vec2(vn(q*1.6+5.),vn(q*1.6+15.));float r=length(p);return sqrt(max(0.,1.-r*r*1.25))*.95+(bil(q)-.30)*1.0;}
 void main(){vec2 g=u*3.;vec2 c=floor(g);vec2 p=(fract(g)*2.-1.)*1.12;float id=c.x+c.y*3.;float h=H(p,id),e=.012;float hx=H(p+vec2(e,0),id)-h,hy=H(p+vec2(0,e),id)-h;
 vec3 n=normalize(vec3(-hx/e*.30,-hy/e*.30,1.));float a=smoothstep(.02,.62,h)*smoothstep(1.,.62,length(p));gl_FragColor=vec4(n*.5+.5,a);}`});
 const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),m));renderer.setRenderTarget(rt);renderer.render(s,new THREE.Camera());renderer.setRenderTarget(null);return rt.texture})();
const NP=620;const pg=new THREE.InstancedBufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));pg.setIndex([0,1,2,0,2,3]);
const aP=new THREE.InstancedBufferAttribute(new Float32Array(NP*4),4),aQ=new THREE.InstancedBufferAttribute(new Float32Array(NP*4),4),aC=new THREE.InstancedBufferAttribute(new Float32Array(NP*4),4);pg.setAttribute('aP',aP);pg.setAttribute('aQ',aQ);pg.setAttribute('aC',aC);
const puM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:puffT},uL:{value:V(0,0,1)},uSC:{value:V(1,1,1)},uAC:{value:V(1,1,1)}},vertexShader:`attribute vec4 aP,aQ,aC;varying vec2 u;varying vec4 q,c;varying float z;void main(){u=position.xy;q=aQ;c=aC;vec4 m=viewMatrix*vec4(aP.xyz,1.);float a=aQ.x;m.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*aP.w;z=-m.z;gl_Position=projectionMatrix*m;}`,
 fragmentShader:`uniform sampler2D t;uniform vec3 uL,uSC,uAC;varying vec2 u;varying vec4 q,c;varying float z;void main(){vec2 g=(u*.5+.5)*.98+.01;vec2 cell=vec2(mod(q.y,3.),floor(q.y/3.));vec4 s=texture2D(t,(g+cell)/3.);float al=s.a*q.z*smoothstep(1.5,7.,z);if(al<.004)discard;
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
const glows=[[0,4.2,6.75,4.2],[-1.25,2,6.95,1],[1.25,2,6.95,1]].map(([x,y,z,s])=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,fog:false}));o.position.set(x,y,z);o.scale.setScalar(s);o.renderOrder=9;loco.add(o);return o});
const beamM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0},uTime:U.uTime},vertexShader:'varying vec3 p;varying float f;void main(){p=position;vec3 n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);f=abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}',fragmentShader:NOISE+'varying vec3 p;varying float f;uniform float uA,uTime;void main(){float k=clamp(p.y/22.,0.,1.);float a=pow(1.-k,2.2)*pow(f,1.6)*(.6+.8*fb(p*.5+uTime));gl_FragColor=vec4(vec3(1.,.72,.38)*a*uA,1.);}'});
{const g=new THREE.CylinderGeometry(4.6,.35,22,40,20,true);g.translate(0,11,0);const b=new THREE.Mesh(g,beamM);b.rotation.x=PI/2+.13;b.position.set(0,4.2,6.5);b.renderOrder=7;loco.add(b)}

// ---------- пост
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
function placeVeh(o,s,half=0){if(!half){o.position.copy(P(s));o.rotation.set(0,s/R,0)}else{const a=P(s-half),b=P(s+half);o.position.copy(a).add(b).multiplyScalar(.5);o.rotation.set(0,Math.atan2(b.x-a.x,b.z-a.z),0)}}
const wL=(s,x,y,z)=>V(x,y,z).applyAxisAngle(V(0,1,0),s/R).add(P(s));
const VEL=6.5;
/* st: {L:уровень 0..11, k:прогресс появления, s:позиция, t:время сцены, cam:[x,y,z], look:[x,y,z], fov, brk:функция времени->s обрыва} */
function apply(st){const L=st.L,k=st.k??1,on=n=>L>n?1:(L==n?ss(0,1,k):0),s=st.s,t=st.t;U.uTime.value=t+20;
 const toyT=L<1,real=on(4),gold=on(5),snow=on(8);U.uReal.value=real;U.uSnow.value=snow;
 toy.visible=toyT;loco.visible=!toyT;cars.forEach(c=>c.visible=!toyT);toyCars.forEach(c=>c.visible=toyT);
 for(const n in mats){const m=mats[n],u=m.userData;m.color.lerpColors(u.toy,u.real,real);m.roughness=mix(u.tr,u.rr,real);m.metalness=mix(u.tm,u.rm,real);m.envMapIntensity=mix(.0,1,real)}
 placeVeh(toy,s);placeVeh(loco,s);loco.position.y=Math.sin(t*23)*.008*(L>0);loco.rotation.z=Math.sin(t*5.1)*.004;
 for(const w of wheels)w.rotation.x=(s/w.userData.r)+w.userData.ph;
 for(const r of rods){const a=s/.86+r.ph,py=.38*Math.cos(a),pz=.38*Math.sin(a);r.S.position.set(r.s*1.14,.86+py,pz);const cz=-.5+pz+Math.sqrt(3.2*3.2-Math.pow(.86+py-.98,2));r.ch.position.set(r.s*1.35,.98,cz);const dy=.98-(.86+py),dz=cz-(-.5+pz);r.Mr.position.set(r.s*1.24,.86+py,-.5+pz);r.Mr.rotation.x=-Math.atan2(dy,dz);r.Mr.scale.z=Math.hypot(dy,dz)}
 const brk=st.brk||(()=>-1e9),fallT=q=>{/* когда обрыв дошёл до q */if(brk(t)<q)return -1;let a=t-12,b=t;if(brk(a)>=q)return 12;for(let i=0;i<22;i++){const m=(a+b)/2;brk(m)<q?a=m:b=m}return t-b};
 cars.forEach((c,i)=>{const q=s+carS[i];placeVeh(c,q,4);c.userData.snow.visible=snow>.4;c.visible=!toyT;if(st.brk){/* вагон падает, когда обрыв под его серединой */
   const sv=t2=>st.sOf(t2)+carS[i]+1;let f=-1;if(brk(t)>sv(t)){let a=t-12,b=t;if(brk(a)>sv(a))f=12;else{for(let j=0;j<22;j++){const m=(a+b)/2;brk(m)<sv(m)?a=m:b=m}f=t-b}}
   if(f>=0){const s0=sv(t-f)-1,ds=VEL*f*Math.exp(-f*.35);placeVeh(c,s0+ds,4);c.position.y-=Math.min(4.6*f*f,60);c.rotation.order='YXZ';c.rotation.x=-Math.min(1.5,.62*f*f+.1*f);c.rotation.z=(i%2?-1:1)*.28*f;if(f>4)c.visible=false}}});
 toyCars.forEach((c,i)=>placeVeh(c,s+toyS[i],3));
 loco.userData.snow.visible=snow>.4;loco.userData.snow.scale.set(1,1,1);
 // мост
 for(const n in bm){const B=bm[n];if(st.brk||B.dirty){B.L.forEach((b,i)=>{const f=st.brk?fallT(b.s+(b.r[0]-.5)*5+(-b.c.y/BH)*-3.5):-1;if(f<0){B.I.setMatrixAt(i,b.m);return}
   const r=b.r,sp=b.mat=='plank'?1.6:1;const vx=(r[1]-.5)*7*sp,vy=(r[2]*4.5-.6)*sp,vz=(r[3]-.35)*6*sp;const dl=f;_q.setFromAxisAngle(_s.set(r[1]-.5,r[2]-.5,r[3]-.5).normalize(),(r[0]*2.6+.5)*dl*sp);
   _b.copy(b.m).setPosition(0,0,0);_m.makeRotationFromQuaternion(_q).multiply(_b);_m.setPosition(b.c.x+vx*f,Math.max(b.c.y+vy*f-4.6*f*f,-BH-3+r[1]*2),b.c.z+vz*f);B.I.setMatrixAt(i,_m)});B.I.instanceMatrix.needsUpdate=true;B.dirty=!!st.brk}}
 for(const g of segs){const u=g.userData,f=st.brk?fallT(u.s):-1;u.snow.visible=snow>.02;u.snow.position.y=-(1-snow)*.4;g.position.copy(u.c);g.rotation.set(0,0,0);g.visible=f<3.5;if(f>0){const h=hash(u.s);g.position.y-=4.6*f*f;g.position.x+=(h-.5)*3*f;g.rotation.set((h-.5)*1.6*f,h*f*.5,(hash(u.s+.5)-.5)*2*f)}}
 // земля
 toyLand.visible=L<2;terr.visible=L>=2;terr.scale.y=1;if(L==2){const g=ss(0,1,k);terr.scale.y=mix(.12,1,1-Math.pow(1-g,2));terr.position.y=mix(-BH*.88,0,g)}else terr.position.y=0;
 trees.forEach(o=>o.visible=L>=3);U.uGrow.value=L>3?1:clamp(k);
 waterM.color.set(0x2f86e8).lerp(new THREE.Color(0x141a26),gold);waterM.roughness=mix(.35,.14,gold);waterM.metalness=.0;
 // свет
 const sd=V(-.36,.235,-.90).normalize(),dayD=V(.55,.75,.6).normalize();skyU.uSun.value.copy(sd);skyU.uG.value=gold;sky.position.copy(cam.position);
 const D=dayD.clone().lerp(V(-.62,.42,-.35).normalize(),gold).normalize(),tg=wL(s,0,0,-4);sun.position.copy(tg).addScaledVector(D,130);sun.target.position.copy(tg);
 sun.color.set(0xffffff).lerp(new THREE.Color(0xffb27c),gold);sun.intensity=mix(2.6,L<7?5.6:3.6,gold)*(1-.4*snow);sun.castShadow=L>=6;sun.shadow.intensity=on(6);
 hemi.color.set(0xcfe0ff).lerp(new THREE.Color(0x6f78a8),gold);hemi.groundColor.set(0x6a7060).lerp(new THREE.Color(0x2b2430),gold);hemi.intensity=mix(1.7,.75,gold);
 fill.position.copy(wL(s,14,12,22));fill.target.position.copy(tg);fill.color.set(0xffffff).lerp(new THREE.Color(0x93a4e0),gold);fill.intensity=mix(.6,1.05,gold)*(real?1:.6)+(L==4?1.6*real:0);
 scene.environment=real>0?(gold>.5?envDusk:envDay):null;scene.environmentIntensity=mix(.7,1.0,gold);
 scene.fog.color.set(0x7f9cd0).lerp(new THREE.Color(0x6b5650),gold).lerp(new THREE.Color(0x676479),snow);scene.fog.density=mix(L<2?.0002:.0007,.0030,gold)+.0004*snow;
 glass.emissiveIntensity=mix(0,1.5,gold);glass.color.set(0xcfe6ff).lerp(new THREE.Color(0x2a2018),real);lampM.color.setRGB(1,.95,.8).multiplyScalar(mix(1,1.3,gold)+on(10)*2.2);
 cabL.position.copy(wL(s,0,3.4,-3.7));cabL.intensity=14*gold;const hl=on(10);nose.position.copy(wL(s,0,3.6,8.4));nose.intensity=9*hl;
 spot.position.copy(wL(s,0,4.2,6.6));spot.target.position.copy(wL(s,1.2,0,24));spot.intensity=260*hl;beamM.uniforms.uA.value=.16*hl;const fl=.94+.06*Math.sin(t*31);glows[0].material.opacity=.95*hl*fl;glows[1].material.opacity=glows[2].material.opacity=.7*hl;
 bloom.strength=mix(0,.16,gold)+.16*hl;bloom.enabled=gold>0;snU.uA.value=on(9);flakes.visible=L>=9;
 // камера
 const sh=st.shake||0,c=wL(s,...st.cam);c.x+=Math.sin(t*37)*.05*sh;c.y+=Math.sin(t*43+1)*.06*sh;cam.position.copy(c);cam.fov=st.fov||38;cam.lookAt(wL(s,...st.look));cam.rotateZ(Math.sin(t*29)*.004*sh);cam.updateProjectionMatrix();cam.updateMatrixWorld();sky.position.copy(c);snU.uC.value.copy(c);
 const sv=c.clone().addScaledVector(sd,1000).project(cam);fin.uniforms.uS.value.set(sv.x*.5+.5,sv.y*.5+.5);fin.uniforms.uRay.value=mix(0,.95,gold)*(1-.35*on(7))*(1-.3*snow);fin.uniforms.uG.value=ss(.0,1,real*.35+gold*.65);fin.uniforms.uT.value=t%7;fin.uniforms.uE.value=mix(1.25,.98,snow);fin.uniforms.uF.value=st.flash||0;
 // дым
 const vol=on(7),toySm=L<4;toyPuffs.visible=toySm;puffs.visible=!toySm;
 if(toySm){const top=L<1?[0,5.4,3.9]:[0,5.4,5.1];for(let i=0;i<26;i++){const u=(i+(t*2.2)%1)/26,b=wL(s,top[0]+u*u*4+u*.8,top[1]+u*7,top[2]-u*4);_m.compose(b,_q.identity(),_s.setScalar(.42+u*1.25));toyPuffs.setMatrixAt(i,_m)}toyPuffs.instanceMatrix.needsUpdate=true}
 else{const list=[];const sOf=st.sOf,rate=52,life=mix(3.6,7.2,vol),e0=Math.floor((t+50)*rate);
  for(let i=0;i<Math.min(340,life*rate);i++){const id=e0-i,te=id/rate-50,a=t-te;if(a<0||a>life)continue;const h1=hash(id),h2=hash(id+.37),h3=hash(id+.71),u=a/life;const o=wL(sOf(te),0,5.3,5.1);const up=9.5*(1-Math.exp(-a*.75))+a*.55,sprd=.25+a*.42*vol+.12*a;
   const chug=.75+.25*Math.sin(te*19);o.x+=1.35*a+.12*a*a*(1+vol)+(h1-.5)*sprd*2;o.y+=up*(.8+.35*h2)*mix(.8,1,vol)+Math.sin(a*1.4+h1*6)*.3*vol;o.z+=-.75*a+(h3-.5)*sprd*2;
   const sz=(.62+a*mix(.42,.95,vol)+(h2*.5)*a*.3)*chug;const al=ss(0,.12,a)*ss(1,.45,u)*mix(.42,.78,vol);const dk=mix(.42,mix(.17,.09,h3)*(1-.3*u),vol);list.push([o.x,o.y,o.z,sz,h1*6.28+a*(h2-.5)*.5,Math.floor(h3*8.99),al,mix(.8,1.25,vol),dk*1.03,dk,dk*1.02,.16*gold*Math.exp(-a*3)])}
  // пар у цилиндров
  if(real&&!st.dry)for(let i=0;i<60;i++){const id=Math.floor((t+50)*34)-i,te=id/34-50,a=t-te;if(a>1.7)continue;const h1=hash(id+.13),h2=hash(id+.57),sd2=1;if(Math.sin(te*9.5)<-.2)continue;const o=wL(sOf(te),sd2*(1.7+a*2.4*(.5+h1)),.9+a*.8*h2,4.9-a*1.2);list.push([o.x,o.y,o.z,.2+a*.75,h1*6.28,Math.floor(h2*8.99),.17*ss(0,.1,a)*ss(1.7,.4,a),1,.62,.62,.68,0])}
  // пыль обрушения
  if(st.brk)for(let i=0;i<150;i++){const id=Math.floor((t+50)*36)-i,te=id/36-50,a=t-te;if(a<0||a>4)continue;const b=brk(te);if(b<S0)continue;const h1=hash(id+.23),h2=hash(id+.67),h3=hash(id+.91);const o=P(b-1+(h1-.5)*5,(h2-.5)*7,-1-h3*13);o.x+=a*2*h1;o.y+=a*(1.2+h2)-a*a*.35;list.push([o.x,o.y,o.z,1.1+a*1.7,h1*6.28+a*.2,Math.floor(h3*8.99),.34*ss(0,.25,a)*ss(4,.8,a),.8,.52,.50,.56,0])}
  const f=V();cam.getWorldDirection(f);for(const q of list)q.d=(q[0]-c.x)*f.x+(q[1]-c.y)*f.y+(q[2]-c.z)*f.z;list.sort((a,b)=>b.d-a.d);const n=Math.min(NP,list.length);for(let i=0;i<n;i++){const q=list[i];aP.array.set(q.slice(0,4),i*4);aQ.array.set(q.slice(4,8),i*4);aC.array.set(q.slice(8,12),i*4)}aP.needsUpdate=aQ.needsUpdate=aC.needsUpdate=true;pg.instanceCount=n;
  puM.uniforms.uL.value.copy(D).applyMatrix4(new THREE.Matrix4().extractRotation(cam.matrixWorldInverse)).normalize();puM.uniforms.uSC.value.set(2.2,2.2,2.2).lerp(V(2.9,2.1,1.65),gold);puM.uniforms.uAC.value.set(1.1,1.15,1.25).lerp(V(.42,.40,.52),gold)}
}
window.VEL=VEL;
window.shot=st=>{const s0=st.s0??0,v=st.v??VEL;st.sOf??=q=>s0+v*q;st.s=st.sOf(st.t);if(st.brkA!=null)st.brk=q=>st.sOf(q)+Math.min(st.brkA+(st.brkV||0)*q,-12.8);apply(st);comp.render();return renderer.domElement};
window.grab=(q=.95)=>renderer.domElement.toDataURL('image/jpeg',q);
window.READY=1;
