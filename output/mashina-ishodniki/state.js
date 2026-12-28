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
