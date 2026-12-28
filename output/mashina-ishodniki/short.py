import numpy as np,subprocess
from scipy.signal import butter,sosfilt
SR=48000;SEG=[(0,4.0),(7.25,15.02),(22.9,33.85),(35.75,42.5),(46.95,52.2)]
v=np.fromfile('v.st',np.float32);fx=np.fromfile('fx.st',np.float32).reshape(-1,2);mu=np.fromfile('mu.st',np.float32).reshape(-1,2)
F=[];V=[];X=[];r=np.linspace(0,1,480)
for a,b in SEG:
    fa,fb=round(a*30),round(b*30);F+=range(fa,fb);i,j=fa*1600,fb*1600;vv=v[i:j].copy();xx=fx[i:j].copy()
    for q in(vv,xx):
        w=r if q.ndim==1 else r[:,None];q[:480]*=w;q[-480:]*=w[::-1]
    V.append(vv);X.append(xx)
v=np.concatenate(V);x=np.concatenate(X);n=len(v);bar=60/104*4;o=int(bar*4*SR);m=mu[o:o+n].copy();t=np.arange(n)/SR;D=n/SR
m*=(np.clip((D-t)/1.6,0,1)*np.clip(t/.3,0,1))[:,None];lv=np.sqrt(sosfilt(butter(2,6,'low',fs=SR,output='sos'),v*v).clip(0));dk=(1-.55*np.clip(lv/.09,0,1))[:,None]
mix=np.tanh(1.05*(v[:,None]*.8+(x*(.45+.55*dk)+m*dk)*np.clip((D-t)/.5,0,1)[:,None]));mix.astype(np.float32).tofile('sh.f32')
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','sh.f32','-af','loudnorm=I=-14:TP=-1.5:LRA=9','-ar','48000','short.wav'])
open('short.txt','w').write('\n'.join(map(str,F)));print(len(F),D)
