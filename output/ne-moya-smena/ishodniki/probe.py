import subprocess,numpy as np,os,sys
from concurrent.futures import ThreadPoolExecutor as T
os.chdir('probe');N=['karina1','karina2','karina3','raya1','raya2','timur1','timur2']
def one(n):
 src=n+('.wav' if n[0]=='t' else '.mp3')
 subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-af','loudnorm=I=-16:TP=-1.5,adelay=350:all=1,apad=pad_dur=0.6','-ar','48000','-ac','1',n+'_n.wav'],check=True)
 a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',n+'_n.wav','-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
 f=len(a)//2000;e=np.array([np.sqrt((a[i*2000:(i+1)*2000]**2).mean()) for i in range(f)]);e=np.convolve(e/max(np.percentile(e,95),1e-6),[.25,.5,.25],'same')
 seq=[5 if i%60 in(40,41,42) and e[i]<.12 else int(min(4,round(e[i]*4))) if e[i]>.1 else 0 for i in range(f)]
 im=[subprocess.run(['ffmpeg','-v','error','-i',f'{n}_{k}.png','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout for k in range(6)]
 p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','720x1280','-r','24','-i','-','-i',n+'_n.wav','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest',n+'.mp4'],stdin=subprocess.PIPE)
 for s in seq:p.stdin.write(im[s])
 p.stdin.close();assert p.wait()==0
with T(3) as t:list(t.map(one,N))
open('c.txt','w').write(''.join(f"file '{n}.mp4'\n" for n in N))
subprocess.run('ffmpeg -v error -y -f concat -safe 0 -i c.txt -c:v copy -c:a aac -b:a 160k -movflags +faststart ../golosa.mp4',shell=True,check=True)
