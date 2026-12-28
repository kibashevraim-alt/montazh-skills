import numpy as np,subprocess
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;D=52.2;N=int(SR*D);rng=np.random.default_rng(3);tt=np.arange(N)/SR
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,a,o=2):return sosfilt(butter(o,a,'low',fs=SR,output='sos'),x)
def hp(x,a,o=2):return sosfilt(butter(o,a,'high',fs=SR,output='sos'),x)
def nz(n):return rng.standard_normal(n)
raw=subprocess.run(['ffmpeg','-v','error','-i','voice.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
v=np.zeros(N);r=np.frombuffer(raw,np.float32);v[:min(N,len(r))]=r[:N];v=hp(v,75);v/=np.abs(v).max()
fx=np.zeros((N,2));mu=np.zeros((N,2))
def put(b,x,t,g=1,p=0):
    i=int(t*SR);i=max(i,0)
    if i>=N:return
    x=x[:N-i];b[i:i+len(x),0]+=x*g*np.sqrt((1-p)/2)*1.41;b[i:i+len(x),1]+=x*g*np.sqrt((1+p)/2)*1.41
def env(t0,t1,f=.15):return np.clip((tt-t0)/f,0,1)*np.clip((t1-tt)/f,0,1)
# мотор: гармоники с дрожанием
f=62+5*np.sin(tt*.9)+3*np.sin(tt*2.3);ph=2*np.pi*np.cumsum(f)/SR
eng=sum(np.sin(ph*k+k)*a for k,a in((.5,.6),(1,1),(1.5,.45),(2,.55),(3,.3),(4,.2),(6,.1)))*(1+.25*np.sin(ph*.5));eng=lp(np.tanh(eng*.8),900)
gr=bp(nz(N),500,4200)*(.6+.4*np.abs(lp(nz(N),14)*18).clip(0,1.5))
wind=bp(nz(N),180,900)*(.7+.3*np.sin(tt*.7))
ta=2.45;tb=22.9
for x,g in((eng*(env(0,ta)+env(tb,D)),.055),(gr*(env(0,ta)+env(18.6,D)*.8),.03),(wind*(env(0,ta)+env(31.05,D,.6)),.16)):fx+=np.stack([x,np.roll(x,300)],1)*g
# игрушечный моторчик
toy=lp(np.sign(np.sin(2*np.pi*np.cumsum(118+9*np.sin(tt*14))/SR)),1500)*(.6+.4*np.sin(tt*2*np.pi*9));fx+=(toy*env(ta,15))[:,None]*.022
def whoosh(d=.45,a=500,b=5000):
    n=int(d*SR);u=np.linspace(0,1,n);x=nz(n);return (bp(x,a,b)*(1-u)+lp(x,900)*u)*np.sin(np.pi*u**.6)**2
def hit(d=.9,f0=95):
    n=int(d*SR);t=np.arange(n)/SR;return np.sin(2*np.pi*(38*t+(f0-38)*.07*(1-np.exp(-t/.07))))*np.exp(-t*5)+lp(nz(n),1800)*np.exp(-t*30)*.25
def ding(f):
    n=int(1.2*SR);t=np.arange(n)/SR;return sum(np.sin(2*np.pi*f*k*t)*a*np.exp(-t*(4+2*k)) for k,a in((1,1),(2.01,.4),(3.02,.2)))
cuts=[2.45,7.25,10.65,15.02,18.6,22.9,24.75,26.5,28.02,29.15,31.05,33.85,35.75,37.3,41.05,44.8,46.95]
for c in cuts:put(fx,whoosh(),c-.22,.3,rng.uniform(-.4,.4));put(fx,hit(),c,.34 if c>22 else .22)
for i,c in enumerate([10.65,15.02,18.6,22.9,26.5,28.02,29.15,31.05,33.85,35.75,37.3]):put(fx,ding(440*2**([0,2,4,5,7,9,11,12,14,16,17][i]/12)),c+.05,.05)
for w in(6.6,):put(fx,whoosh(.3,1500,8000),w,.35)
for k in range(26):put(fx,hit(.18,300)*.6+0,18.75+k*.085,.05,rng.uniform(-.8,.8))
put(fx,ding(1320),47.5,.07);put(fx,hit(),47.5,.25)
# лавина
def rumble(t0,t1,g):
    global fx
    e=env(t0,t1,.5);x=lp(nz(N),130)*3.2+bp(nz(N),130,700)*.5+bp(nz(N),1500,5000)*.10;e=e*(.75+.25*np.clip(lp(nz(N),5)*60,-1,1));fx+=np.stack([x*e,np.roll(x,700)*e],1)*g
rumble(0,2.45,.30);rumble(37.3,47,.34);rumble(46.8,D,.2)
for k in range(16):
    t=37.6+k*.22+rng.uniform(0,.1);n=int(.25*SR);put(fx,bp(nz(n),700,5000)*np.exp(-np.arange(n)/SR*22),t,.16,rng.uniform(-.6,.8))
put(fx,hit(2,120),37.35,.6);put(fx,hit(2,120),41.05,.55)
# музыка: пульс + аккорды Dm Bb F C
ch=[[50,57,62,65],[46,53,58,62],[41,53,57,60],[48,55,60,64]];hz=lambda m:440*2**((m-69)/12);bt=60/104;bar=bt*4
for b in range(int(D/bar)+1):
    t0=b*bar;c=ch[b%4];n=int((bar+.6)*SR);t=np.arange(n)/SR;e=np.clip(t/.4,0,1)*np.clip((bar+.6-t)/.6,0,1)
    for j,m in enumerate(c):
        x=sum(np.sin(2*np.pi*hz(m)*k*(1+d)*t+k)/k for k in range(1,7) for d in(-.003,.003));put(mu,lp(x,750)*e,t0,.018,[-.5,.4,-.2,.6][j])
    for q in range(8):
        n2=int(.24*SR);t2=np.arange(n2)/SR;m=c[0]-12 if c[0]>44 else c[0];put(mu,lp(np.tanh(3*np.sin(2*np.pi*hz(m)*t2)),420)*np.exp(-t2*9),t0+q*bt/2,.13 if t0>10 else .07)
        if t0>15:n3=int(.05*SR);put(mu,hp(nz(n3),7000)*np.exp(-np.arange(n3)/SR*90),t0+q*bt/2+bt/4,.03,.3)
        if t0>22:put(mu,ding(hz(c[(q*3)%4]+12))*.6,t0+q*bt/2,.022,rng.uniform(-.6,.6))
    if t0>10:
        for q in(0,2):put(mu,hit(.4,130),t0+q*bt,.22)
np.stack([v]).astype(np.float32).tofile('v.st');fx.astype(np.float32).tofile('fx.st');mu.astype(np.float32).tofile('mu.st')
mu*=(np.clip((D-tt)/1.6,0,1)*np.clip(tt/.3,0,1))[:,None]
lv=np.sqrt(lp(v*v,6).clip(0));dk=1-.55*np.clip(lv/.09,0,1)
fade=np.clip((D-tt)/.5,0,1)[:,None]
mix=v[:,None]*.80+(fx*(.45+.55*dk[:,None])+mu*dk[:,None])*fade
mix=np.tanh(mix*1.05);np.asarray(mix,np.float32).tofile('mix.f32')
rm=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9);print('voice',rm(v*.8),'fx',rm(fx),'mu',rm(mu),'peak',np.abs(mix).max())
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','mix.f32','-af','loudnorm=I=-14:TP=-1.5:LRA=9','-ar','48000','mix.wav'])
