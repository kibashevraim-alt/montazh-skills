import json,subprocess,numpy as np
AT={'01':.5,'02':2.7,'03':5.1,'04':11.1,'05':13.5,'06':16.7,'07':19.3,'08':21.7,'09':25.7,'10':28.1,'11':31.0,'12':35.5,'13':38.5}
TH={'08','12'}
C={'01':[(0,'39 И 5…',[0,2])],'02':[(0,'МАМ…',[]),(1.12,'НЕ УХОДИ',[1])],'03':[(0,'Я БЫСТРО',[]),(1.02,'ЗА ЛЕКАРСТВОМ',[1])],
'04':[(0,'С ВАС',[]),(.48,'800 РУБЛЕЙ',[0,1])],'05':[(0,'У МЕНЯ…',[]),(.48,'ТОЛЬКО',[]),(1.32,'120',[0])],'06':[(0,'ПОЖАЛУЙСТА',[]),(.96,'СЫН ГОРИТ!',[1])],
'07':[(0,'ПРАВИЛА',[0]),(.48,'ДЛЯ ВСЕХ ОДНИ',[2])],'08':[(0,'ЭТО ЖЕ…',[]),(.86,'МОИ СЛОВА',[0,1])],'09':[(0,'Я ЗАПЛАЧУ',[1])],'10':[(0,'СПАСИБО…',[]),(1.3,'А ВЫ КТО?',[2])],
'11':[(0,'РАЯ, ТЫ ЧЕГО?',[]),(1.16,'ЭТО Я, МАРАТ',[2]),(2.44,'НАС С ТОБОЙ',[]),(2.9,'КАРИНА УВОЛИЛА',[1])],'12':[(0,'Я ЕГО',[]),(.88,'УВОЛИЛА…',[0])],'13':[(0,'СЛУШАЙ…',[]),(.98,'ХОЧЕШЬ ОТОМСТИТЬ',[1]),(1.92,'КАРИНЕ?',[0])]}
def rd(f,sr=48000): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ar',str(sr),'-ac','1','-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
if __name__=='__main__':
 L=[];SU=[]
 for l in open('lines.txt'):
  n,w,_=l.split('|',2);a=rd(f'v/{n}.wav');k=1600;e=np.array([np.sqrt((a[i:i+k]**2).mean()) for i in range(0,len(a),k)])
  e=np.convolve(e/np.percentile(e,95),[.25,.5,.25],'same');e=np.where(e<.12,0,np.clip(e,0,1))
  d=len(a)/48000;L.append(dict(who=w,at=AT[n],dur=round(d,2),th=n in TH,env=[round(float(x),2) for x in e]))
  for i,(s,t,kk) in enumerate(C[n]): SU.append(dict(a=round(AT[n]+s,2),b=round(AT[n]+(C[n][i+1][0] if i+1<len(C[n]) else d+.15),2),w=t.split(),k=kk))
 for p,q in zip(L,L[1:]): assert p['at']+p['dur']<q['at'],q
 open('data.js','w').write('const LINES='+json.dumps(L)+',SUB='+json.dumps(SU,ensure_ascii=False))
