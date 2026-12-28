import json,os,sys
os.chdir(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,'.')
import numpy as np
from dsp import *
from instruments import *
import sfx_gen as G
J=json.load(open('../times.json'));L={l['id']:l for l in J['lines']};N=ns(J['total']);r=rng(4)
voice=read_wav('voice.wav');voice=voice[0] if isinstance(voice,tuple) else voice;voice=st(np.asarray(voice))[:,:N];voice=np.pad(voice,((0,0),(0,N-voice.shape[1])))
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
# --- the flood
F(rumble(s('notwater'),1,.15),0,-20);F(G.splash_big(rng(2)),0,-20);F(G.whoosh(1.2,rng(3),.6),3.3,-25)
F(G.whoosh(.9,rng(4),.35),s('speed')-.35,-22);F(pop(420),8.5,-24)
F(G.wood_crack(rng(5)),s('crush')+.12,-15);F(G.timber_tear(rng(6),1.0),s('crush')+.2,-19)
F(G.clink(rng(7)),s('tram')+.15,-26);h=s('tram')+.67;F(modal(1.6,[(95,1,.5),(212,.7,.35),(431,.5,.25),(905,.3,.12),(1720,.2,.07)],rng(8)),h,-16);F(G.creak(1.3,rng(9),60,120),h+.1,-23)
F(G.whoosh(.7,rng(10),.5),s('notwater')-.5,-24);F(vibes(m2f(79),.6,r),s('notwater')-.05,-25)
F(plop(),s('mol')-.15,-22);F(ding(84),s('mol')+.75,-25);F(ding(88),s('mol')+.87,-25)
F(G.bubbles(3.1,rng(11),16,160,520,(.02,.05)),s('syrup'),-31)
for i in range(16):F(pop(700+i*25),s('syrup')+i*.115,-34)
F(ding(91),s('syrup')+1.95,-25);F(pop(300),s('ginger')+.8,-23)
# quiet street
F(np.stack([bp(colored(ns(2.6),rng(12+c),.8),150,700,1)*np.interp(tt(2.6),[0,.5,2,2.6],[0,1,1,0]) for c in range(2)]),s('died')-.1,-36)
for i in range(4):F(plop(200+30*i),s('strange')+.4+i*1.15,-29,(-.5,.5,-.2,.3)[i])
for i in range(4):F(G.whoosh(.4,rng(20+i),.16,500,3000),s('back')+.62+i*.45,-23,.3)
F(G.whoosh(1.1,rng(25),.7,120,700),34.0,-22);F(timpani(m2f(38),.9,r),34.4,-20)
t0=s('harbor');F(np.stack([bp(colored(ns(3.7),rng(26+c),.8),200,1800,1)*(.6+.4*np.sin(tt(3.7)*1.6))*np.interp(tt(3.7),[0,.4,3.2,3.7],[0,1,1,0]) for c in range(2)]),t0,-33);F(brass(m2f(38),1.1,.6,r,'horn',fall=-1)+brass(m2f(45),1.1,.5,r,'horn'),t0+.6,-27,.5)
F(pop(500),s('size')+.1,-24);F(pop(640),s('size')+1.2,-24);F(G.whoosh(.4,rng(30),.2),s('size'),-28);F(G.whoosh(.4,rng(31),.2),s('size')+1.05,-28)
F(pop(260),s('bake')+1.1,-26)
for d,f in [(.15,440),(1.25,520),(1.6,560),(3.4,520),(4.0,300)]:F(pop(f),s('alc')+d-.08,-24)
F(G.wood_crack(rng(32)),s('alc')+4.2,-25)
for i in range(14):F(G.boot(rng(40+i),.8),s('war')+.1+i*.13,-27,(i%5-2)*.2)
for i in range(16):F(G.clink(rng(60+i),2600+i*90,.2),s('war')+.2+i*.16,-31,(i%7-3)*.2)
for i in range(7):F(G.hammer_hit(rng(80+i),.6),s('jell')+.1+i*.5,-32,(-.6,.6)[i%2])
F(ding(86),s('jell')+2.35,-25)
for i in range(18):F(G.clink(rng(90+i),2800+(i*331)%1500,.2),s('money')+.05+i*.17,-32,(i%5-2)*.3)
F(G.whoosh(.35,rng(110),.15),s('noteng')+.7,-24);F(brass(m2f(50),.28,.6,r,'soft',fall=-1),e('noteng')-.15,-26);F(brass(m2f(45),.5,.6,r,'soft',fall=-3),e('noteng')+.12,-26)
F(bp(rng(111).standard_normal(ns(.5)),1500,6000,1)*np.interp(tt(.5),[0,.08,.42,.5],[0,1,.8,0]),s('skip')+.35,-27)
F(G.water_bed(1.0,rng(112)),s('test')+0.02,-29);F(pop(300),s('test')+.95,-26)
F(G.creak(.8,rng(113),40,70),s('leaked')-.4,-26);F(plop(190),s('leaked')+1.08,-19)
for i in range(16):F(plop(190+(i*67)%150),s('bucket')+.15+i*.3,-29,(i%5-2)*.3)
b=s('do')+1.75;F(pop(480),s('do')+.1,-27);F(ding(84),b,-23);F(ding(91),b+.09,-23)
for i in range(6):F(bp(rng(120+i).standard_normal(ns(.4)),600,3200,1)*np.hanning(ns(.4)),s('paint')+.05+i*.4,-29,-.6+i*.24)
F(G.whoosh(.35,rng(130),.15),s('paint')+2.5,-27);F(ding(88),s('paint')+2.7,-26);F(G.creak(.8,rng(131),40,60),s('paint')+3.35,-25);F(plop(170),s('paint')+4.2,-20)
# --- music. A: tense ostinato 0..notwater ; B: sly pizzicato polka ; C: sad pad
def pz(m,t,v=.7,p=0.): place(mu,pan(pluck(m2f(m),v,r,.9),p),t)
def bs(m,t,d=.25,v=.6): place(mu,pan(brass(m2f(m),d,v,r,'tuba'),-.15)*.5,t)
bt=60/132/2;t=0.;i=0;end=s('notwater')-.35
while t<end:
    ch=[38,38,41,37][int(t//(bt*8))%4];place(mu,pan(brass(m2f(ch+[0,12,7,12,0,12,8,12][i%8]),bt*.7,.75,r,'tuba')*.45,(-.3,.3)[i%2]),t)
    if i%4==0:place(mu,st(timpani(m2f(ch),.8,r))*.5,t)
    if i%2:place(mu,pan(snare(.35,r),.2)*.35,t)
    if i%16==0:place(mu,pad([m2f(ch+24+q) for q in (0,3,7)],bt*15,.35,r)*.6,t)
    t+=bt;i+=1
place(mu,st(cymbal(.6,r))*.3,end)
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
sly(s('syrup')-.1,s('died')-.45)
place(mu,pad([m2f(x) for x in(45,52,60,64)],e('died')-s('died')+.5,.6,r)*1.3,s('died')-.15);place(mu,st(musicbox(m2f(76),.5,r))*.5,s('died')+.7);place(mu,st(musicbox(m2f(72),.5,r))*.5,s('died')+1.35)
sly(s('strange'),s('back')+2.4,full=False);sly(s('back')+3.5,s('leaked')-.75);sly(s('bucket')-.1,s('do')+1.65);sly(b+.15,s('paint')+3.3)
for j,m in enumerate((45,52,57,60,64)):pz(m,s('paint')+4.45+j*.01,.8)
mu=mu+.18*convolve_st(mu,make_ir(1.1,5));fx=fx+.1*convolve_st(fx,make_ir(.9,6))
v=norm_to(voice,-16,'integrated');env=np.convolve(np.abs(v[0])>.02,np.ones(ns(.25))/ns(.25),'same');env=np.clip(lp(np.clip(env*1.6,0,1),4),0,1)
mu=norm_to(mu,-26,'integrated')*(1.55-.75*env);y=v+mu+fx*(1-.15*env)
y=norm_to(y,-14.5,'integrated');pk=10**(-1.5/20);a=np.abs(y).max(0);g=np.minimum(1,pk/np.maximum(a,1e-6))
from scipy.ndimage import minimum_filter1d,uniform_filter1d
g=uniform_filter1d(minimum_filter1d(g,481),481);y=y*g;y[:,-ns(.35):]*=np.linspace(1,0,ns(.35))
write_wav('mix.wav',y);print('LUFS',integrated(y),'TP',true_peak(y),'voice/music/fx',integrated(v),integrated(mu),integrated(fx),y.shape[1]/SR)
