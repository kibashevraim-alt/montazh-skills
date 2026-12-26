import json,subprocess,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel('small',device='cpu',compute_type='int8',local_files_only=True);W={}
for l in open('lines.txt'):
 n,w,t=l.strip().split('|')
 trim='silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.10,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,'
 subprocess.run(['ffmpeg','-v','error','-y','-i',f'v/{n}.mp3','-af',trim+('rubberband=pitch=1.22:formant=shifted,' if w=='timur' else 'rubberband=pitch=0.92,' if w=='nura' else '')+'loudnorm=I=-16:TP=-1.5','-ar','48000','-ac','1',f'v/{n}.wav'],check=True)
 a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'v/{n}.wav','-ar','16000','-f','s16le','-'],capture_output=True).stdout,np.int16).astype(np.float32)/32768
 s=[(x.word.strip(),round(float(x.start),2)) for q in m.transcribe(a,language='ru',beam_size=2,word_timestamps=True)[0] for x in q.words]
 W[n]=dict(dur=round(len(a)/16000,2),words=s);print(n,w,W[n]['dur'],' '.join(f'{x}@{y}' for x,y in s))
json.dump(W,open('words.json','w'),ensure_ascii=False)
