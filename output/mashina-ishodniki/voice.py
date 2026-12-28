import json,subprocess,base64
S=["Прошу Клода сделать вот такую анимацию.","А получаю вот это.","Раньше в ответ летело: сделай реалистичнее!","Теперь прошу добавить одиннадцать конкретных вещей.",
"Детальную геометрию — и машина уже не похожа на игрушку.","Дисплейсмент — у гор появляется настоящий рельеф.","Джи-пи-ю инстансинг — вырастает лес на девять тысяч деревьев.","Реалистичные материалы: лак, хром и резина.","Свет золотого часа.","Живые тени.","Объёмная пыль из-под колёс.","Снег на горах, на ёлках и на самой машине.","Метель из тысяч снежинок.","Мягкое свечение фар.","И последнее: лавина, которая сходит прямо за машиной.",
"Вот что получилось.","Машина та же, дорога та же.","Просто другие слова в запросе.","Напиши «МАШИНА» в комментариях — пришлю все одиннадцать промптов."]
txt=" ".join(S)
json.dump({"text":txt,"model_id":"eleven_multilingual_v2","voice_settings":{"stability":.45,"similarity_boost":.8,"style":.25,"speed":1.08}},open("req.json","w"))
r=subprocess.run(["curl","-sS","-m","100","-H","content-type: application/json","-d","@req.json","https://api.elevenlabs.io/v1/text-to-speech/nPczCjzI2devNBz1zQrb/with-timestamps?output_format=mp3_44100_128"],capture_output=True,text=True).stdout
d=json.loads(r)
if 'audio_base64' not in d: print(d);raise SystemExit
open("voice.mp3","wb").write(base64.b64decode(d["audio_base64"]))
a=d["alignment"];st=a["character_start_times_seconds"];en=a["character_end_times_seconds"]
p=0;out=[]
for s in S:
    ws=[];q=p
    for w in s.split(" "): ws.append([w,round(st[q],2),round(en[q+len(w)-1],2)]);q+=len(w)+1
    out.append({"t0":ws[0][1],"t1":ws[-1][2],"text":s,"w":ws});p+=len(s)+1
json.dump(out,open("lines.json","w"),ensure_ascii=False)
for o in out: print(o["t0"],o["t1"],o["text"])
