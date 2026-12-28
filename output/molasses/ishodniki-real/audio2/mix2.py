import json,os,sys
os.chdir(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,'.')
import numpy as np
from dsp import *
from instruments import *
import sfx_gen as G
J=json.load(open('../times2.json'));L={l['id']:l for l in J['lines']};N=ns(J['total']);r=rng(4)
voice=read_wav('voice48.wav');voice=voice[0] if isinstance(voice,tuple) else voice;voice=st(np.asarray(voice))[:,:N];voice=np.pad(voice,((0,0),(0,N-voice.shape[1])))
s=lambda i:L[i]['s'];e=lambda i:L[i]['e']
fx=np.zeros((2,N));mu=np.zeros((2,N))
def F(x,t,db,p=0.,mode='momentary'):
    x=np.asarray(x,float)
    if x.ndim==1:x=pan(x,p)
    place(fx,norm_to(x,db,mode),t)
def rumble(d,sd,up=.3):
    q=rng(sd);n=ns(d);en=np.interp(np.arange(n)/SR,[0,up,d*.85,d],[0,1,1,0]);o=[]
    for c in range(2):
        z=lp(colored(n,q,1.6),190,2)*1.2+bp(colored(n,q,.7),160,1100,1)*.35*(.7+.3*smooth_noise(n,q,3.))+G.bubbles(d,q,45,130,650,(.02,.06))*.35
        o.append(z*en)
    return np.stack(o)
def pop(f=520): return modal(.2,[(f,1,.03),(f*2.1,.3,.015)],r,glide=.6,glide_tau=.03)
def plop(f=230): 
    t=tt(.4);return np.sin(phase(f*(1+1.6*t/.12*np.exp(-t/.09))))*np.exp(-t/.06)
def ding(m=88):return glock(m2f(m),.7,r)

def Z(d,lo,hi,sl=.8,sd=1,env=None):
    env=env or [0,1,1,0];return np.stack([bp(colored(ns(d),rng(sd+c),sl),lo,hi,1)*np.interp(tt(d),[0,min(.5,d*.25),d*.8,d],env) for c in range(2)])
def wh(t,db=-26,d=.4,sd=1):F(G.whoosh(d,rng(sd),.15),t,db)
def steps(a,b,n,db=-30,hard=.6):
    dt=.31/max(1,n)
    t=a;i=0
    while t<b:F(G.boot(rng(700+i),hard),t+.03*np.sin(i*7),db,((i*3)%7-3)*.2);t+=dt+.02*(i%3);i+=1
def groan(d,sd,db,t):
    q=rng(sd);n=ns(d);f=62*(1+.12*smooth_noise(n,q,1.2));x=np.sin(phase(f))+.6*np.sin(phase(f*2.03))+.4*np.sin(phase(f*3.1));x=np.tanh(x*(1+.8*smooth_noise(n,q,9.)))*np.interp(tt(d),[0,d*.25,d*.7,d],[0,1,.7,0]);y=G.creak(d,q,14,34);m=min(len(x),len(y));F(lp(x[:m],420)*.8+y[:m]*.5,t,db)
def boom(t,db=-15,f=42):F(modal(2.2,[(f,1,.8),(f*1.6,.6,.5),(f*2.7,.35,.25)],rng(int(t*10)),glide=.8,glide_tau=.08),t,db)
def clang(t,db=-20,k=1.,p=0.):F(modal(1.2,[(310*k,1,.35),(742*k,.8,.25),(1290*k,.6,.18),(2210*k,.4,.1),(3570*k,.25,.06)],rng(int(t*50))),t,db,p)
def birds(a,b,db=-34,sd=5):F(G.bird_chirps(b-a,rng(sd),.6),a,db)
def goo(t,db=-26,sd=1):F(bp(rng(sd).standard_normal(ns(.5)),300,1900,1)*np.hanning(ns(.5))*(.6+.4*np.sin(tt(.5)*170)),t,db)
for i in range(4):F(plop(180+30*i),.7+i*.85,-29,(-.4,.3)[i%2])
groan(3.4,31,-19,s('c2')+2.2);groan(3.4,32,-20,s('c3')+.1);F(brass(m2f(33),1.6,.6,r,'horn',fall=-2),s('c3')+1.8,-26,.3);F(Z(3.8,200,1500),s('c3'),-34)
F(whistle([(m2f(79),.0,.28),(m2f(83),.3,.25),(m2f(81),.6,.5)],rng(3)) if False else vibes(m2f(83),.4,r),s('c4')+1.9,-28)
clang(s('c5')-.1,-23,.8);wh(s('c6')-.2);F(pop(500),s('c6')+.2,-26)
for i in range(22):F(bp(rng(520+i).standard_normal(ns(.09)),1500,5000,1)*np.hanning(ns(.09)),s('c6')+.4+i*.14,-34,.2)
clang(s('c6')+3.7,-22,.6,-.3);clang(s('c6')+4.0,-23,.9,.3);F(ding(80),s('c6')+5.05,-27)
F(G.bolt_snap(rng(33)),s('c8')+.95,-15);clang(s('c8')+.97,-18,1.1);F(G.creak(1.4,rng(34),30,80),s('c9')+2.3,-24);F(ding(84),s('c9')+3.1,-27);F(G.bolt_snap(rng(35)),s('c9')+4.15,-16)
F(G.water_bed(1.8,rng(36)),s('c10')+1.3,-25);wh(s('c10')-.2);F(G.bubbles(2.4,rng(37),18,150,520,(.02,.05)),s('c11')+.2,-29);F(ding(76),s('c11')+.95,-27)
for i in range(3):F(plop(210-20*i),s('c12')+.7+i*.9,-26);F(G.creak(.5,rng(38+i),20,50),s('c12')+.4+i*.8,-29)
groan(2.2,41,-23,s('c13'));
for i in range(9):F(G.wood_crack(rng(42+i)),s('c14')+.9+i*.42,-31,(i%3-1)*.3)
F(plop(170),s('c14')+4,-25);groan(3.,43,-17,s('c16')+1.0);boom(s('c16')+1.1,-22)
wh(s('d1')-.4,-24);F(ding(81),s('d1')+.1,-28)
for i in range(4):F(G.hurrah(rng(60+i),(120,210,165,300)[i],1.),s('d2')+.05+i*.11,-25,(i-1.5)*.35)
F(G.applause(2.2,rng(65)),s('d2')+.2,-30)
for i in range(4):F(pop(420-50*i),s('d3')+2.45+i*.45,-25)
F(np.stack([lp(colored(ns(6.4),rng(66+c),1.2),300)*(.6+.4*np.sin(tt(6.4)*11)) for c in range(2)]),s('d4'),-31);steps(s('d4'),e('d4'),1,-33)
F(Z(6.8,200,1800,.8,68),s('d5')-.1,-33);F(brass(m2f(38),1.3,.6,r,'horn',fall=-1)+brass(m2f(45),1.3,.5,r,'horn'),s('d5')+.6,-25,.4)
F(G.bubbles(3.6,rng(70),30,90,420,(.03,.07)),s('d6'),-27);F(lp(colored(ns(3.6),rng(71),1.3),180)*(.7+.3*np.sin(tt(3.6)*9)),s('d6'),-28)
F(G.bubbles(4,rng(72),12,120,420,(.03,.07)),s('d7')+.2,-29);F(pop(620),s('d7')+1.2,-27);F(pop(360),s('d7')+2.6,-27)
for i in range(18):F(pop(400+i*28),s('d8')+1.5+i*.085,-34)
F(ding(88),s('d8')+3.05,-26)
for i in range(3):F(brass(m2f(57+3*i),.55,.8,r,'horn',scoop=300,fall=4),s('d9')+.7+i*.6,-26,(i-1)*.5)
wh(s('d9')+.4,-27,1.2)
F(Z(3.6,300,1600,1.,73),s('d10'),-32);
for i in range(14):F(pop(330+i*30),s('d10')+3.4+i*.2,-34)
F(ding(91),s('d10')+6.2,-26)
for i in range(3):F(G.hurrah(rng(74+i),(330,370,300)[i],1.25,True),s('d11')+.2+i*.75,-29,(i-1)*.4)
steps(s('d11'),e('d11')+.2,1,-34,.4);birds(s('d11'),e('d12')+.3)
for i in range(6):F(bp(rng(80+i).standard_normal(ns(.12)),900,3500,1)*np.hanning(ns(.12)),s('d12')+.3+i*.32,-33,(i%3-1)*.4)
F(G.bubbles(6.6,rng(81),26,110,620,(.03,.08)),s('d13')-.1,-26);groan(2.6,82,-18,s('d15')-.2)
F(G.creak(1.2,rng(83),18,40),s('d15')+1.6,-21)
for i in range(5):F(modal(.05,[(3100,1,.007),(5200,.5,.004)],rng(520+i)),s('e1')+i*.5,-29)
F(rumble(4.2,84,.4),s('e2')-.05,-21);F(G.rattle(1.6,rng(85),40.),s('e2')+.2,-25)
F(rumble(4.4,86,1.2),s('e3')-.2,-19);
for i in range(9):F(G.clink(rng(87+i),900,.12),s('e3')+.5+i*.38,-28,.6-i*.13)
n=0;t=s('e4')+.55
while t<e('e4')+.35:
    F(G.bolt_snap(rng(900+n)),t,-19-(n%4),((n*5)%9-4)*.18);t+=1/7.8;n+=1
F(rumble(7.2,99,1.),s('e4')-.2,-24);groan(3.,98,-19,s('e4')+3.6)
b0=s('e5')+.75;boom(b0,-11,38);F(G.timber_tear(rng(101),1.4),b0-.1,-14);F(G.splash_big(rng(102)),b0+.15,-14);F(rumble(3.6,103,.1),b0,-14);clang(b0+.35,-18,.5,-.4);clang(b0+.8,-19,.65,.5);clang(b0+1.4,-19,.45,.1)
F(G.boot(rng(104),.5),s('e6')+1.7,-31);
for i in range(5):F(pop(520+40*(i%2)),s('e6')+1.7+i*.34,-29)
wh(s('e7')-.2,-28);F(plop(150),s('e7')+3.6,-25)
F(rumble(s('e10')-s('e8'),110,.3),s('e8')-.2,-20);F(G.splash_big(rng(111)),s('e8')+2.9,-19);steps(s('e8'),s('e8')+2.8,3,-31)
for i in range(6):F(G.wood_crack(rng(112+i)),s('e9')+3.2+i*.42,-22,(i%3-1)*.4)
F(rumble(e('e10')-s('e10')+.3,118,.2),s('e10')-.2,-21);steps(s('e10'),e('e10'),1,-27,.9);wh(s('e10')+2.0,-27);wh(s('e10')-.1,-27)
F(G.timber_tear(rng(119),1.6),s('e11')+.1,-15);boom(s('e11')+.3,-15);F(G.timber_tear(rng(120),1.),s('e11')+1.1,-18);F(rumble(2.6,121,.1),s('e11'),-19)
F(G.whoosh(1.4,rng(122),.7),s('e12')-.1,-21);clang(s('e12')+.05,-20,.7);F(G.splash_big(rng(123)),s('e12')+1.42,-14);F(Z(2.,200,2000,.8,124),s('e12'),-32)
F(G.whoosh(1.6,rng(125),1.3),s('e13')+.05,-20);h=s('e13')+1.55;boom(h,-13,48);clang(h,-13,.42);clang(h+.12,-17,.8);F(G.creak(2.4,rng(126),24,60),h+.15,-18);F(G.rattle(1.2,rng(127),30.),h+.1,-22)
steps(s('e14'),e('e14'),1,-33,.4);birds(s('e14')-.2,e('e14'),-33,9)
F(rumble(6.2,128,.2),s('e15')-.25,-19);F(G.whoosh(1.1,rng(129),.3),s('e15'),-21);F(G.whoa(rng(130),320),s('e15')+.5,-25)
F(lp(st(rumble(1.4,131,.1)),500),s('e16'),-22);boom(s('e16')+.95,-22)
F(Z(4.6,200,900,1.,132),s('e17')-.6,-36);F(ding(76),s('e17')+1.4,-31)
F(Z(e('f1')-s('f1')+.5,150,700,1.,133),s('f1')-.2,-34);F(G.bubbles(4,rng(134),5,90,260,(.04,.08)),s('f1'),-32)
for i in range(9):F(bp(rng(135+i).standard_normal(ns(.12)),200,1500,1)*np.hanning(ns(.12)),s('f2')+1.55+i*.16,-25)
goo(s('f2')+2.65,-21,145);F(plop(140),s('f2')+3.2,-24)
F(G.crickets(2.6,rng(146)),s('f3')+.3,-36);F(plop(120),s('f3')+.1,-26)
F(rumble(3.,147,.2)*np.interp(tt(3.),[0,1.6,3],[1,.8,0]),s('f4'),-20);F(G.bubbles(2.4,rng(148),7,80,240,(.04,.09)),s('f4')+2.8,-28);F(ding(79),s('f4')+3.1,-28)
goo(s('f5')+.4,-23,149);goo(s('f5')+1.5,-24,150);goo(s('f5')+2.5,-23,151)
for i in range(8):goo(s('f6')+.2+i*.68,-26,152+i)
F(G.oof(rng(161)),s('f6')+3.6,-28)
steps(s('f7'),e('f7')+.1,4,-29,.9);F(Z(5.3,200,1500,.8,162),s('f7'),-35)
for i in range(4):goo(s('f8')+.4+i*.75,-24,163+i)
F(G.oof(rng(168)),s('f8')+1.3,-29);steps(s('f9'),e('f9'),3,-30,.8)
F(Z(e('f11')-s('f10')+.3,120,600,1.1,169),s('f10')-.1,-35);F(G.rattle(1.,rng(170),6.),s('f10')+.2,-36)
for i in range(3):wh(s('f11')+i*.52-.05,-29,.25,171+i)
F(modal(4.,[(196,1,1.6),(392,.6,1.2),(588,.4,.8),(931,.2,.5)],rng(174)),s('f12')+.1,-27);F(modal(4.,[(196,1,1.6),(392,.6,1.2),(588,.4,.8),(931,.2,.5)],rng(175)),s('f12')+2.1,-28)
F(G.babble(1.8,rng(176),140,1.),s('g1')-.2,-33,-.4);F(G.babble(1.8,rng(177),210,1.1),s('g1')-.1,-34,.4)
for d0 in(1.75,3.,4.2):F(bp(rng(int(d0*9)).standard_normal(ns(.28)),1200,5200,1)*np.interp(tt(.28),[0,.05,.12,.16,.28],[0,1,.1,1,0]),s('g2')+d0,-23);F(pop(240),s('g2')+d0+.1,-28)
F(hp(rng(178).standard_normal(ns(3.2)),2500)*(.6+.4*smooth_noise(ns(3.2),rng(179),30.)),s('g3')-.05,-31);F(G.whoa(rng(180),150),s('g3')+2.,-29)
for i in range(4):F(G.babble(3.1,rng(181+i),(130,220,160,200)[i],1.+.1*(i%2)),s('g4'),-34,(i-1.5)*.4)
for d0 in(.35,.75,1.15):F(G.wood_crack(rng(int(d0*100))),s('g5')+d0,-20);F(modal(.3,[(210,1,.06),(480,.5,.03)],rng(6)),s('g5')+d0,-20)
steps(s('g6'),e('g6'),3,-31,.7)
for d0 in(0,.95,1.95):wh(s('g7')+d0-.08,-25,.3,int(d0*10)+190);F(pop(460),s('g7')+d0+.02,-28)
clang(s('g8')+3.6,-25,.9);F(G.creak(.7,rng(192),30,60),s('g8')+2.9,-29)
for i in range(16):F(bp(rng(193+i).standard_normal(ns(.12)),700,4200,1)*np.hanning(ns(.12)),s('g9')+.05+i*.11,-31,(i%3-1)*.3)
F(pop(200),s('g10')+1.2,-21);wh(s('g10')+1.1,-24,.4,210);groan(2.2,211,-24,s('g11')+.2)
for i in range(30):F(G.clink(rng(220+i),2700+(i*331)%1500,.2),s('g12')+.2+i*.1,-31,(i%5-2)*.3)
for i in range(34):F(G.clink(rng(260+i),2900+(i*331)%1700,.2),s('g13')+.1+i*.07,-30,(i%5-2)*.35)
F(ding(88),s('g13')+2.,-24);F(ding(93),s('g13')+2.1,-25)
F(np.stack([bp(colored(ns(3.8),rng(300+c),.2),600,6000,1)*np.interp(tt(3.8),[0,.3,3.5,3.8],[0,1,1,0]) for c in range(2)]),s('h1')-.1,-29)
for i in range(3):F(bp(rng(302+i).standard_normal(ns(.4)),1500,7000,1)*np.hanning(ns(.4)),s('h1')+3.9+i*.62,-26)
for i in range(6):goo(s('h2')+.1+i*.42,-25,305+i)
goo(s('h3')+.4,-24,312);wh(s('h3')+1.35,-29);F(G.clink(rng(313),1600,.2),s('h3')+1.5,-26);goo(s('h3')+1.7,-23,314);wh(s('h3')+2.85,-29);goo(s('h3')+3.2,-23,315)
F(G.boot(rng(316),.6),s('h4')+.5,-32);goo(s('h4')+1.7,-21,317);goo(s('h4')+2.5,-23,318)
F(Z(2.6,200,1800,.8,319),s('h5')-.2,-31);F(brass(m2f(36),.9,.5,r,'horn'),s('h5')+.5,-30,.4)
F(Z(2.2,150,900,1.,321),s('h6')-.2,-34);birds(s('h6'),e('h6'),-36,11)
F(np.concatenate([bp(rng(322+i).standard_normal(ns(.16)),1800,6000,1)*np.hanning(ns(.16)) for i in range(13)]),s('h7')+1.5,-30);F(ding(84),s('h7')+3.8,-28)
for i in range(9):F(bp(rng(340+i).standard_normal(ns(.09)),1500,5000,1)*np.hanning(ns(.09)),s('h8')+.02+i*.14,-31,.2)
F(ding(88),s('h8')+1.3,-26);F(pop(520),s('h9')+.45,-27);F(ding(76),s('h10')+1.5,-29)
for i in range(5):F(modal(.25,[(150,1,.05),(330,.6,.03)],rng(350+i)),s('h11')+(i+.5)*.75,-20)
steps(s('h12'),s('h12')+2.,1,-31,.6);F(vibes(m2f(84),.6,r),s('h12')+3.0,-26);F(vibes(m2f(79),.6,r),s('h12')+3.25,-27);F(Z(1.6,200,1200,1.,356),s('h12')+3.0,-31)
F(G.bubbles(2.8,rng(357),14,150,480,(.02,.05)),s('h13'),-31)
birds(s('h14')-.2,N/SR-1.,-31,13);F(G.breeze(N/SR-s('h14')-.8,rng(358)),s('h14')-.2,-36)
for i in range(3):
    c0=s('h14')+(.65+i)/.7
    if c0<e('h14'):F(modal(.35,[(420,1,.05),(910,.7,.04),(1650,.4,.02)],rng(360+i)),c0,-23)
F(pop(480),s('h15')+.85,-27);wh(s('h15')+2.4,-27);F(ding(84),s('h15')+2.9,-28)
F(plop(200),e('h17')+1.0,-26)
# --- music. A: tense ostinato 0..notwater ; B: sly pizzicato polka ; C: sad pad
def pz(m,t,v=.7,p=0.): place(mu,pan(pluck(m2f(m),v,r,.9),p),t)
def bs(m,t,d=.25,v=.6): place(mu,pan(brass(m2f(m),d,v,r,'tuba'),-.15)*.5,t)
def sly(a,b,key=0,full=True,seed=1):
    q=60/112;t=a;i=0;q8=q/2
    prog=[(45,(57,60,64)),(45,(57,60,64)),(50,(57,62,65)),(45,(57,60,64)),(40,(56,59,64)),(40,(56,62,64)),(45,(57,60,64)),(40,(56,59,64))]
    mel=[76,None,75,76,None,72,69,None, 72,None,71,72,None,69,64,None, 77,None,76,77,None,74,69,None, 76,None,72,69,None,None,None,None, 71,None,70,71,None,68,64,None, 74,None,71,68,None,None,64,None, 72,None,71,72,None,76,81,None, 80,None,76,None,68,None,64,None]
    while t<b-.1:
        bar=(i//8)%8;root,ch=prog[bar];k=i%8
        if k in(0,4):bs(root-(0 if k==0 else 5)+key,t);pz(root+(0 if k==0 else -5)+key,t,.7,-.2)
        if k in(2,6):
            for j,c in enumerate(ch):pz(c+key,t+j*.006,.42,.25)
            place(mu,pan(brush(.35,r),.3)*.5,t)
        m=mel[i%64]
        if m and full:
            pz(m+key,t,.62,.05)
            if (i//64)%2:place(mu,pan(vibes(m2f(m+key),.4,r),-.25)*.35,t)
        t+=q8;i+=1

def tense(a,b,v=1.,q=132,root=38):
    bt=60/q/2;t=a;i=0
    while t<b:
        ch=[root,root,root+3,root-1][i//8%4];place(mu,pan(brass(m2f(ch+[0,12,7,12,0,12,8,12][i%8]),bt*.7,.75,r,'tuba')*.45*v,(-.3,.3)[i%2]),t)
        if i%4==0:place(mu,st(timpani(m2f(ch),.8,r))*.5*v,t)
        if i%2:place(mu,pan(snare(.35,r),.2)*.35*v,t)
        if i%16==0:place(mu,pad([m2f(ch+24+q0) for q0 in (0,3,7)],bt*15,.35,r)*.6*v,t)
        t+=bt;i+=1
def pads(a,b,seq,bar=4.,v=1.,bell=None):
    t=a;i=0
    while t<b-.3:
        d=min(bar,b-t);place(mu,pad([m2f(x) for x in seq[i%len(seq)]],d+.7,.6,r,att=.8,rel=1.2)*1.25*v,t)
        if bell:
            for j,m in enumerate(bell[i%len(bell)]):
                if t+.5+j*bar/4<b:place(mu,st(musicbox(m2f(m),.42,r))*.42*v,t+.5+j*bar/4)
        t+=bar;i+=1
def hope(a,b,v=1.,key=0):
    q=60/96;t=a;i=0;P=[(48,(60,64,67)),(45,(60,64,69)),(41,(60,65,69)),(43,(59,62,67))];M=[76,79,84,79, 76,81,84,81, 77,81,84,81, 79,83,86,83]
    while t<b-.1:
        bar=i//8%4;k=i%8;R,C=P[bar]
        if k==0:bs(R+key,t,.5,.5);place(mu,pad([m2f(x+key) for x in C],q*4,.4,r)*.75*v,t)
        if k%2==0:pz(C[(k//2)%3]+key,t,.5*v,.2)
        pz(M[bar*4+k//2]+key if k%2==0 else C[k%3]+12+key,t+0,(.42 if k%2==0 else .25)*v,-.2)
        t+=q/2;i+=1
def court(a,b):
    q=60/84;t=a;i=0;P=[38,38,43,45,38,34,43,45]
    while t<b-.1:
        R=P[i//4%8];k=i%4
        if k==0:bs(R,t,.35,.6);place(mu,st(timpani(m2f(R),.35,r))*.3,t)
        if k==2:bs(R+7,t,.25,.45)
        if k in(1,3):
            for c0 in (R+24,R+27+(1 if R in(43,45) else 0),R+31):pz(c0,t,.35,.2)
        if i%4==0:place(mu,pad([m2f(R+12),m2f(R+19)],q*3.6,.35,r)*.6,t)
        t+=q;i+=1
sly(.3,s('c2')-.1,full=False)
pads(s('c2'),e('c3')+.3,[(38,45,50),(37,44,49)],3.,.9)
sly(s('c4')-.1,s('c10')-.2,full=False,seed=2)
sly(s('c10')-.1,s('c13')-.2,seed=3)
pads(s('c13')-.2,s('d1')-.4,[(38,45,53),(41,48,53),(37,44,52),(38,45,50)],3.6,.95)
place(mu,st(timpani(m2f(38),.9,r))*.5,s('c16')+1.1)
hope(s('d1')-.1,s('d3')-.1,1.)
sly(s('d3'),s('d10')-.2)
hope(s('d10')-.1,s('d13')-.25,.9)
pads(s('d13')-.2,s('e1')-.2,[(45,52,57),(44,51,56),(41,48,53)],3.,1.)
for i in range(int((s('e2')-s('d15'))/.5)):F(modal(.05,[(2600+300*(i%2),1,.008),(4100,.5,.005)],rng(500+i)),s('d15')+i*.5,-37)
tense(s('e2')+.4,s('e5')+.7,.75)
tense(s('e5')+.8,s('e6')-.35,1.1,144)
place(mu,st(cymbal(.8,r))*.4,s('e5')+.75)
sly(s('e6')+.05,s('e8')-.35,seed=4)
tense(s('e8')-.1,s('e14')-.5,.95,138)
pads(s('e14')-.2,s('e15')-.2,[(48,55,60,64),(45,52,60,64)],2.6,.9,[(76,79),(72,)])
tense(s('e15')-.1,e('e16')+.1,.8,138)
pads(s('e17')-.6,s('f1')-.4,[(45,52,60,64),(41,48,57,60),(48,55,60,64)],2.,1.,[(76,),(72,),(79,)])
pads(s('f1')-.2,s('f2')-.2,[(38,45,53),(37,44,49)],2.3,1.)
sly(s('f2')-.1,s('f4')-.2,seed=5)
pads(s('f4')-.1,s('f7')-.2,[(38,45,53),(41,48,53),(34,46,53),(45,49,52)],3.7,1.)
tense(s('f7')-.1,s('f9')-.1,.6,120,41)
pads(s('f9')-.1,s('g1')-.6,[(41,48,57,60),(38,45,53,57),(34,46,53,58),(36,48,55,60)],3.4,1.05,[(72,77),(69,),(65,70),(67,)])
court(s('g1')-.1,s('g10')-.1)
pads(s('g10')-.1,s('g12')-.1,[(38,45,53),(41,48,53)],2.5,1.)
court(s('g12')-.05,e('g13')+.2)
sly(s('h1')-.1,s('h6')-.5,seed=6)
hope(s('h6')-.1,s('h10')-.2,1.);sly(s('h10')-.1,s('h11')-.15,full=False);hope(s('h11')-.1,s('h14')-.4,1.)
pads(s('h14')-.2,N/SR-1.6,[(48,55,60,64),(45,52,60,64),(41,48,57,60),(43,50,59,62)],4.,1.1,[(76,79,84),(81,76),(77,81,84),(79,74)])
place(mu,pad([m2f(x) for x in(48,55,60,64,72)],2.6,.6,r)*1.3,N/SR-3.2);place(mu,st(musicbox(m2f(84),.6,r))*.6,e('h17')+.5);place(mu,st(musicbox(m2f(88),.5,r))*.5,e('h17')+1.05)
mu=mu+.18*convolve_st(mu,make_ir(1.1,5));fx=fx+.1*convolve_st(fx,make_ir(.9,6))
v=norm_to(voice,-16,'integrated');env=np.convolve(np.abs(v[0])>.02,np.ones(ns(.25))/ns(.25),'same');env=np.clip(lp(np.clip(env*1.6,0,1),4),0,1)
mu=norm_to(mu,-26,'integrated')*(1.55-.75*env);y=v+mu+fx*(1-.15*env)
y=norm_to(y,-14.5,'integrated');pk=10**(-1.5/20);a=np.abs(y).max(0);g=np.minimum(1,pk/np.maximum(a,1e-6))
from scipy.ndimage import minimum_filter1d,uniform_filter1d
g=uniform_filter1d(minimum_filter1d(g,481),481);y=y*g;y[:,-ns(.35):]*=np.linspace(1,0,ns(.35))
y[:,:ns(.05)]*=np.linspace(0,1,ns(.05));y[:,-ns(1.4):]*=np.linspace(1,0,ns(1.4));write_wav('mix2.wav',y);print('LUFS',integrated(y),'TP',true_peak(y),'voice/music/fx',integrated(v),integrated(mu),integrated(fx),y.shape[1]/SR)
