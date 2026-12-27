import json,base64,urllib.request,sys
T="Если сделать это прямо под гаражом, получится тайная баня. Только земля осыпается, поэтому дед ставит крепкие стены. Внутри холодно, и появляются печка, труба и полок. И вот уже горячий пар! Бабушка уверена, что дед чинит машину. Только труба вышла прямо в её грядки."
v=sys.argv[1]
r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{v}/with-timestamps",data=json.dumps({"text":T,"model_id":"eleven_multilingual_v2","voice_settings":{"stability":.45,"similarity_boost":.8,"style":.25,"speed":1.08}}).encode(),headers={"Content-Type":"application/json","xi-api-key":"x"*32})
d=json.load(urllib.request.urlopen(r,timeout=90))
open("voice/voice.mp3","wb").write(base64.b64decode(d["audio_base64"]))
a=d["alignment"];ws=[];w="";s=0
for c,b,e in zip(a["characters"],a["character_start_times_seconds"],a["character_end_times_seconds"]):
    if c==" ":
        if w: ws.append([w,s,le]); w=""
    else:
        if not w: s=b
        w+=c; le=e
ws.append([w,s,le]); json.dump(ws,open("voice/words.json","w"),ensure_ascii=False)
print(*[f"{x[0]}:{x[1]:.2f}-{x[2]:.2f}" for x in ws])
