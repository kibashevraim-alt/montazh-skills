import numpy as np,json,subprocess
from scipy.signal import butter,sosfilt
from scipy.io import wavfile
SR=48000; W=json.load(open('voice/words.json')); O=.15; D=W[-1][2]+O+1.9; N=int(D*SR); rng=np.random.default_rng(2)
def wt(p,n=0,e=0): return O+[w for w in W if w[0].lower().startswith(p)][n][2 if e else 1]
fx=np.zeros(N); mu=np.zeros(N)
def put(b,t,x,g=1): 
    i=int(t*SR); 
    if i<0 or i>=N: return
    x=x[:N-i]; b[i:i+len(x)]+=x*g
tt=lambda d:np.arange(int(d*SR))/SR
def filt(x,lo,hi): return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)
def noise(d,lo,hi): return filt(rng.normal(size=int(d*SR)),lo,hi)
def dig(): t=tt(.28); return noise(.28,300,3500)*np.exp(-t*16)*1.2+np.sin(2*np.pi*(90*t-60*t*t))*np.exp(-t*22)*.8
def wood(f): t=tt(.2); return (np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*2.7*t))*np.exp(-t*38)+noise(.2,900,5000)*np.exp(-t*90)
def whoosh(d=.35): t=tt(d); return noise(d,400,4000)*np.sin(np.pi*t/d)**2
def thud(): t=tt(.5); return np.sin(2*np.pi*(75*t-35*t*t))*np.exp(-t*9)+noise(.5,80,500)*np.exp(-t*14)
def ding(f=1320): t=tt(.9); return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.01*t))*np.exp(-t*6)
def metal(): t=tt(.6); return sum(np.sin(2*np.pi*f*t)*np.exp(-t*d) for f,d in((410,9),(987,12),(1730,16),(2590,20)))*.4
tb=wt('тайная');tc=wt('только');td=wt('поэтому');te=wt('стены',0,1);ts=wt('печка');tp=wt('труба');tl=wt('полок');tpar=wt('пар');ba=wt('бабушка');tl2=wt('только',1);tg=wt('грядки')
for t in np.arange(.15,tb-.1,.31): put(fx,t,dig(),.34)
put(fx,tb-.1,whoosh(.4),.4); put(fx,tb,ding(1046),.12); put(fx,tb+.12,ding(1568),.12)
r=tt(td-tc+.3); put(fx,tc,(noise(len(r)/SR+.0001,60,700)[:len(r)])*np.sin(np.pi*r/r[-1])**.6,.7)
for i in range(28): put(fx,tc+rng.uniform(.1,1.5),dig(),rng.uniform(.05,.16))
for i in range(16): 
    t=td+.15+(te-td-.35)*i/16; put(fx,t+.26,wood(rng.uniform(280,460)),.3); 
    if i%3==0: put(fx,t,whoosh(.25),.18)
for t,k in((ts,thud()),(tp,metal()),(tl,wood(230))): put(fx,t-.1,whoosh(),.3); put(fx,t+.2,k,.42); put(fx,t+.5,ding(1568),.08)
put(fx,tl+.55,wood(500),.2); put(fx,tl+.75,ding(2093),.08)
h=tt(1.9); put(fx,tpar-.7,noise(1.9,2500,11000)[:len(h)]*np.minimum(1,h*8)*np.exp(-h*1.7),.42)
c=tt(D-tpar); put(fx,tpar,noise(D-tpar,300,3000)[:len(c)]*(rng.random(len(c))>.9995)*0+0*c,1)
for i in range(60): t=rng.uniform(ts+.6,D); put(fx,t,noise(.02,1200,6000)*np.exp(-tt(.02)*200),rng.uniform(.1,.35))
def bird(): t=tt(.13); return np.sin(2*np.pi*(3200*t+2500*t*t*np.sin(40*t)))*np.sin(np.pi*t/.13)
for a in(.4,.6,ba-.1,ba+.12,ba+1.3,ba+1.5): put(fx,a,bird(),.07)
put(fx,tl2-.05,whoosh(.45),.4)
t=tt(.5); put(fx,tg+.15,np.sin(2*np.pi*(220*t-90*t*t))*np.exp(-t*4),.3); 
for i,f in enumerate((392,370,349,262)): put(fx,D-1.6+i*.2,np.sign(np.sin(2*np.pi*f*tt(.19)))*np.exp(-tt(.19)*9)*.4,.16)
# music: plucky polka-ish
def pl(f,d=.45): t=tt(d); return sum(np.sin(2*np.pi*f*k*t)/k**1.6*np.exp(-t*(6+3*k)) for k in range(1,6))
b=60/126; prog=[(220,[440,523.25,659.25]),(146.83,[440,587.33,698.46]),(164.81,[415.3,493.88,659.25]),(220,[440,523.25,659.25])]
mel=[659.25,0,523.25,587.33,659.25,587.33,523.25,440, 698.46,0,587.33,698.46,880,698.46,587.33,440, 659.25,0,493.88,587.33,659.25,587.33,493.88,415.3, 440,523.25,659.25,523.25,440,0,440,0]
i=0;t=0
while t<D-1.7:
    root,ch=prog[(i//8)%4]
    if i%4==0: put(mu,t,pl(root/2*(1 if i%8==0 else 1.5),.5),.5)
    if i%4==2: [put(mu,t,pl(f/1,.2),.13) for f in ch]; put(mu,t,noise(.06,3000,9000)*np.exp(-tt(.06)*70),.12)
    if mel[i%32]: put(mu,t,pl(mel[i%32]),.24)
    t+=b/2;i+=1
raw=subprocess.run(['ffmpeg','-v','error','-i','voice/voice.mp3','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True).stdout; v=np.zeros(N); x=np.frombuffer(raw,np.float32); put(v,O,x/np.abs(x).max()*.8)
env=sosfilt(butter(1,5,fs=SR,output='sos'),np.abs(v)); duck=1-.45*np.clip(env/.08,0,1)
m=v+fx*.42*(1-.25*np.clip(env/.08,0,1))+mu*.24*duck; m=np.tanh(m*1.1)*.9
wavfile.write('mix.wav',SR,(m*32000).astype(np.int16)); print(D,[round(20*np.log10(np.sqrt((a**2).mean())+1e-9),1) for a in(v,fx*.42,mu*.24*duck)])
