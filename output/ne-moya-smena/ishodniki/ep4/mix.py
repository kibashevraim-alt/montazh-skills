import numpy as np,subprocess
from data import AT,TH,rd
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;D=54.4;N=int(SR*D);rng=np.random.default_rng(3)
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
 if n=='11':
  p=bp(a,380,3200)*1.5;k=int(1.7*SR);f=np.clip((np.arange(len(a))-k)/2400,0,1);a=p*(1-f)+a*f
 add(v,a,t)
def note(f,d=2.6):
 t=T(d);return sum(np.sin(2*np.pi*f*h*t)*a*np.exp(-t*(1.6+h*.9)) for h,a in[(1,1),(2,.35),(3,.12),(4,.05)])*np.minimum(1,t/.006)
def pad(fs,d):
 t=T(d);e=np.minimum(1,t/1.2)*np.minimum(1,(d-t)/1.2);return sum(np.sin(2*np.pi*f*t+.6*np.sin(2*np.pi*.23*t+i)) for i,f in enumerate(fs))*e/len(fs)
mid=lambda k:440*2**((k-69)/12)
CH=[(57,60,64),(53,57,60),(48,55,64),(55,59,62)]
t=0;i=0
while t<48:
 c=CH[i%4];d=4.0
 dark=t>=16;soft=False
 add(m,pad([mid(k-12) for k in c],d+1.2),t,.17 if not dark else .22)
 if not dark and not soft:
  for j,k in enumerate([0,1,2,1]): add(m,note(mid(c[k]+(12 if j==2 else 0))),t+j,.10)
 t+=d;i+=1
add(m,pad([55,58.3,82.4],16),17,.2);add(m,pad([55,58.3,77.8],8),41.5,.32)
for j,k in enumerate([69,72,76,81]):add(m,note(mid(k)),50.6+j*.16,.16)
boom=lambda:np.sin(2*np.pi*(38*T(1.4)+22*(1-np.exp(-T(1.4)*9))/1))*np.exp(-T(1.4)*3.2)
def whoosh(d=.45):
 t=T(d);return bp(rng.standard_normal(len(t)),400,3500)*np.sin(np.pi*t/d)**2
def beep(f,d):
 t=T(d);return np.sin(2*np.pi*f*t)*np.minimum(1,np.minimum(t,d-t)/.008)
def thud():return bp(rng.standard_normal(int(.18*SR)),80,1400)*np.exp(-T(.18)*28)+np.sin(2*np.pi*70*T(.18))*np.exp(-T(.18)*20)*.8
def creak(d):
 t=T(d);f=240+90*np.sin(2*np.pi*.9*t);return bp(np.sign(np.sin(2*np.pi*np.cumsum(f/9)/SR))*rng.uniform(.4,1,len(t)),500,2200)*np.sin(np.pi*t/d)
for s in[2.7,11.3,27.3,36.0]:add(x,whoosh(),s-.22,.12)
for s,g in[(0,.45),(10.3,.4),(17.4,.5),(24.1,.5),(36.15,.7),(42.1,.5),(46.5,.85),(48.4,.4)]:add(x,boom(),s,g)
tick=lambda:bp(rng.standard_normal(int(.03*SR)),2000,6000)*np.exp(-T(.03)*160)
for s in np.arange(.4,11.2,1.0):add(x,tick(),s,.10)
wind=bp(rng.standard_normal(N),250,900);tt=np.arange(N)/SR;wind*=.6+.4*np.sin(2*np.pi*.17*tt)
out=(((tt>11.3)&(tt<17.4))|((tt>24)&(tt<27.3))|((tt>32)&(tt<34.7))|((tt>42.1)&(tt<48.4))).astype(float);x+=wind*np.convolve(out,np.ones(9600)/9600,'same')*.045
for s in(34.75,35.35,36.0):
 for q,f in enumerate((1047,1319,1568,1319)):add(x,beep(f,.11),s+q*.13,.10 if s<36 else .05)
def step():
 t=T(.16);return bp(rng.standard_normal(len(t)),900,5200)*np.exp(-t*22)*np.minimum(1,t/.02)
for s in np.arange(11.4,13.4,.449):add(x,step(),s,.35)
for s in np.arange(17.5,19.1,.52):add(x,thud(),s,.3)
add(x,thud(),19.15,.9);add(x,creak(.7),13.5,.08)
for s in(42.2,42.75):add(x,thud(),s,.6)
for s in np.arange(44.8,48.3,.85):add(x,thud(),s,.2);add(x,thud(),s+.22,.13)
e=np.convolve(np.abs(v),np.ones(4800)/4800,'same');g=1-.55*np.clip(np.convolve(e,np.ones(9600)/9600,'same')/.05,0,1)
f=np.ones(N);f[-SR:]=np.linspace(1,0,SR)
o=(v+m*g*.9+x)*f;o=np.tanh(o*.95);print('v',np.sqrt((v**2).mean()),'m',np.sqrt((m**2).mean()),'x',np.sqrt((x**2).mean()))
import wave;w=wave.open('mix_raw.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(o,-1,1)*32700).astype(np.int16).tobytes());w.close()
subprocess.run('ffmpeg -v error -y -i mix_raw.wav -af loudnorm=I=-14:TP=-1.5:LRA=9 -ar 48000 -ac 2 mix.wav',shell=True,check=True)
