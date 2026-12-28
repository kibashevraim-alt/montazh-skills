src=open('../poezd/scene.js').read()
parts=src.split('// ---------- ')
P={p.split('\n')[0].split(':')[0].strip():p for p in parts[1:]}
head=parts[0].replace("uTime:{value:0}};","uTime:{value:0},uRoad:{value:0}};")
mat=P['материалы']
i=mat.index("M('body'")
mat=mat[:i]
mat=mat.replace("new THREE.MeshStandardMaterial({color:toy,roughness:tr,metalness:tm})","new THREE.MeshPhysicalMaterial({color:toy,roughness:tr,metalness:tm})").replace("side}={}","side,cc=0}={}").replace("rr,rm,em};","rr,rm,em,cc};")
# дорога: гравий, колеи, снег
mat=mat.replace("${kind=='terrain'?`{float sl","""${kind=='road'?`{float d=length(vWP.xz)-220.;float f=fb(vWP*1.3),f2=fb(vWP*7.);float tr=smoothstep(.75,.3,abs(abs(d+.2)-1.5));
  vec3 g=mix(vec3(.13,.125,.12),vec3(.30,.28,.26),f*.6+f2*.5);g*=1.-.28*tr;g*=.82+.36*smoothstep(.5,.68,f2);diffuseColor.rgb=mix(vec3(.30,.31,.35),g,uRoad);}`:''}
 ${kind=='terrain'?`{float sl""",1)
mat=mat.replace(":'.72,.77,.86'}",":kind=='road'?'.52,.57,.68':'.68,.73,.83'}")
mat=mat.replace('uniform float uSnow,uReal;','uniform float uSnow,uReal,uRoad;')
mat=mat.replace("${kind=='car'?","${kind=='road'?`{float d=length(vWP.xz)-220.;float tr=smoothstep(.85,.35,abs(abs(d+.2)-1.5));n-=tr*(.75+.3*fb(vWP*3.));}`:''}\n ${kind=='car'?",1)
kitA=P['сборка']
kit=kitA[:kitA.index('// игрушечный поезд')].replace("R=110","R=220").replace("0xd0101e,tY","0xe01020,tY")
pad=kitA[kitA.index('// снежная шапка'):kitA.index('// детальный паровоз')]
car=open('car.js').read(); land=open('land.js').read(); state=open('state.js').read()
sky=P['небо, свет'].replace("left:-42,right:42,top:42,bottom:-42","left:-34,right:34,top:34,bottom:-34")
dym=P['дым'].replace('(g+cell)/3.)','(g+cell)/3.,1.3)').replace("NP=620","NP=980").replace("smoothstep(1.5,7.,z)","smoothstep(2.,8.,z)")
j=dym.index("const glows=["); dym=dym[:j]+open('lights.js').read()
post=P['пост']
out=head+'// '+mat+"M('body',0xe01020,0x0b0c0f,{rr:.42,rm:.55,cc:1});M('trim',0xf2c200,0x101114,{rr:.62,rm:.2});M('frame',0x3b3f48,0x0e0f11,{rr:.7,rm:.2});M('chrome',0xc9ced8,0xb4bac4,{rr:.16,rm:1});M('steel',0x9aa0ac,0x565b63,{rr:.38,rm:1});M('tire',0x26272b,0x0c0c0d,{rr:.92,rm:0});M('rim',0xd5d9e2,0x33363c,{rr:.3,rm:1});M('amber',0xf08a10,0x9a4506,{rr:.25,rm:0});M('red',0xc4121f,0x6a0508,{rr:.25,rm:0});M('wood',0x9a4a1c,0x5b4433,{kind:'wood',tr:.8,rr:.88,rm:0});M('rock',0x8d90a0,0x4b484a,{kind:'',tr:.9,rr:.95,rm:0});M('rail',0xdcdfee,0x767a80,{rr:.42,rm:.9});M('snow',0xc4cde0,0xc4cde0,{kind:'',tr:.95,rr:.95,rm:0});\nconst glass=new THREE.MeshPhysicalMaterial({color:0x9fd0ff,roughness:.08,metalness:0,clearcoat:1});const lampM=new THREE.MeshBasicMaterial({color:0xfff3cf});const drl=new THREE.MeshBasicMaterial({color:0xffffff});\n// "+kit+pad+car+land+'// '+sky+'// '+dym+'// '+post+state
out=out.replace("k=='lamp'?lampM:","k=='lamp'?lampM:k=='drl'?drl:").replace("k!='lamp'","k!='lamp'&&k!='drl'")
open('scene.js','w').write(out)
