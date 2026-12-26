# обрезка тишины + выравнивание громкости + время слов. Аргумент: номера реплик через запятую
import json,subprocess,sys,wave,numpy as np
from faster_whisper import WhisperModel
PICK=sys.argv[1].split(',');m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True);W={}
def rd(f,sr,af='anull'): return np.frombuffer(subprocess.run(['ffmpeg','-nostdin','-v','error','-i',f,'-af',af,'-ar',str(sr),'-ac','1','-f','s16le','-'],capture_output=True,timeout=20,check=True).stdout,np.int16).astype(np.float32)/32768
for l in open('lines.txt'):
 n,w,t=l.strip().split('|')
 if n not in PICK: continue
 a=rd(f'v/{n}.mp3',48000,{'timur':'rubberband=pitch=1.22:formant=shifted','nura':'rubberband=pitch=0.92'}.get(w,'anull'))
 k=480;e=np.array([np.sqrt((a[i:i+k]**2).mean()) for i in range(0,len(a)-k,k)]);on=np.where(e>.0056)[0];a=a[max(0,(on[0]-8)*k):(on[-1]+9)*k]
 e=np.array([np.sqrt((a[i:i+4800]**2).mean()) for i in range(0,len(a)-4800,4800)]);v=e[e>e.max()*.25];g=.158/np.sqrt((v**2).mean());a=a*g;p=np.abs(a).max()
 a=np.where(np.abs(a)>.6,np.sign(a)*(.6+.24*np.tanh((np.abs(a)-.6)/.24)),a)
 q=wave.open(f'v/{n}.wav','wb');q.setnchannels(1);q.setsampwidth(2);q.setframerate(48000);q.writeframes((a*32767).astype(np.int16).tobytes());q.close()
 b=rd(f'v/{n}.wav',16000)
 s=[(x.word.strip(),round(float(x.start),2)) for z in m.transcribe(b,language='ru',beam_size=2,word_timestamps=True)[0] for x in z.words]
 print(n,w,round(len(b)/16000,2),f'пик {p:.2f}',' '.join(f'{x}@{y}' for x,y in s),flush=True)
