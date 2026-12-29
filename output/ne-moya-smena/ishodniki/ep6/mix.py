import numpy as np,subprocess
from data import AT,TH,rd
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;D=48.6;N=int(SR*D);rng=np.random.default_rng(3)
v=np.zeros(N);m=np.zeros(N);x=np.zeros(N)
def add(b,s,t,g=1):
 i=int(t*SR);s=s[:max(0,N-i)];b[i:i+len(s)]+=s*g
T=lambda d:np.arange(int(d*SR))/SR
def bp(s,lo,hi):return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),s)
ir=rng.standard_normal(int(.9*SR))*np.exp(-T(.9)*6);ir/=np.sqrt((ir**2).sum())
for n,t in AT.items():
 a=rd(f'v/{n}.wav')
 if n in TH:
  w=fftconvolve(np.r_[a,np.zeros(SR)],ir);w=bp(w,300,5000);a=np.r_[a,np.zeros(len(w)-len(a))]*.92+w*.22
 add(v,a,t)
def note(f,d=2.6):
 t=T(d);return sum(np.sin(2*np.pi*f*h*t)*a*np.exp(-t*(1.6+h*.9)) for h,a in[(1,1),(2,.35),(3,.12),(4,.05)])*np.minimum(1,t/.006)
def pad(fs,d):
 t=T(d);e=np.minimum(1,t/1.2)*np.minimum(1,(d-t)/1.2);return sum(np.sin(2*np.pi*f*t+.6*np.sin(2*np.pi*.23*t+i)) for i,f in enumerate(fs))*e/len(fs)
mid=lambda k:440*2**((k-69)/12)
CH=[(57,60,64),(53,57,60),(48,55,64),(55,59,62)]
t=0;i=0
while t<42:
 c=CH[i%4];d=4.0
 dark=not 24<t<36;soft=False
 add(m,pad([mid(k-12) for k in c],d+1.2),t,.17 if not dark else .22)
 if not dark and not soft:
  for j,k in enumerate([0,1,2,1]): add(m,note(mid(c[k]+(12 if j==2 else 0))),t+j,.10)
 t+=d;i+=1
add(m,pad([55,58.3,82.4],10),0,.16);add(m,pad([55,58.3,77.8],9),35,.25)
for j,k in enumerate([64,69,72]):add(m,note(mid(k)),25.6+j*.2,.12)
for j,k in enumerate([69,72,76,81]):add(m,note(mid(k)),44.8+j*.16,.16)
boom=lambda:np.sin(2*np.pi*(38*T(1.4)+22*(1-np.exp(-T(1.4)*9))/1))*np.exp(-T(1.4)*3.2)
def whoosh(d=.45):
 t=T(d);return bp(rng.standard_normal(len(t)),400,3500)*np.sin(np.pi*t/d)**2
def beep(f,d):
 t=T(d);return np.sin(2*np.pi*f*t)*np.minimum(1,np.minimum(t,d-t)/.008)
def thud():return bp(rng.standard_normal(int(.18*SR)),80,1400)*np.exp(-T(.18)*28)+np.sin(2*np.pi*70*T(.18))*np.exp(-T(.18)*20)*.8
def creak(d):
 t=T(d);f=240+90*np.sin(2*np.pi*.9*t);return bp(np.sign(np.sin(2*np.pi*np.cumsum(f/9)/SR))*rng.uniform(.4,1,len(t)),500,2200)*np.sin(np.pi*t/d)
for s in[2.6,7.2,10.6,14.5,18.9,25.2,38.2]:add(x,whoosh(),s-.22,.12)
for s,g in[(0,.6),(19.2,.4),(21.4,.6),(35.2,.55),(41.2,.85),(42.6,.4)]:add(x,boom(),s,g)
tick=lambda:bp(rng.standard_normal(int(.03*SR)),2000,6000)*np.exp(-T(.03)*160)
for s in np.arange(.2,7.1,.8):add(x,thud(),s,.16);add(x,thud(),s+.22,.1)
for s in np.arange(21.4,25.1,.8):add(x,thud(),s,.25);add(x,thud(),s+.22,.15)
wind=bp(rng.standard_normal(N),250,900);tt=np.arange(N)/SR;wind*=.6+.4*np.sin(2*np.pi*.17*tt)
out=((tt>7.2)&(tt<10.6)).astype(float);x+=wind*np.convolve(out,np.ones(9600)/9600,'same')*.045
def ding(f):
 t=T(.5);return(np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*2.76*t)+.3*np.sin(2*np.pi*f*5.4*t))*np.exp(-t*13)
for i in range(6):add(x,ding(2300+i*170),14.6+i*.13+.24,.11);add(x,tick(),14.84+i*.13,.4)
for i,f in enumerate((1318,1046)):
 for t0 in(10.7,25.25):add(x,ding(f),t0+i*.16,.09)
def step():
 t=T(.16);return bp(rng.standard_normal(len(t)),900,5200)*np.exp(-t*22)*np.minimum(1,t/.02)
for s in np.arange(7.35,10.6,.262):add(x,step(),s,.38)
e=np.convolve(np.abs(v),np.ones(4800)/4800,'same');g=1-.55*np.clip(np.convolve(e,np.ones(9600)/9600,'same')/.05,0,1)
f=np.ones(N);f[-SR:]=np.linspace(1,0,SR)
o=(v+m*g*.9+x)*f;o=np.tanh(o*.95);print('v',np.sqrt((v**2).mean()),'m',np.sqrt((m**2).mean()),'x',np.sqrt((x**2).mean()))
import wave;w=wave.open('mix_raw.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(o,-1,1)*32700).astype(np.int16).tobytes());w.close()
subprocess.run('ffmpeg -v error -y -i mix_raw.wav -af loudnorm=I=-14:TP=-1.5:LRA=9 -ar 48000 -ac 2 mix.wav',shell=True,check=True)
