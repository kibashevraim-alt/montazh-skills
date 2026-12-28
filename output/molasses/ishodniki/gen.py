import json,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
D='kk/'  # kokoro-v1.0.onnx и voices-v1.0.bin: github.com/thewh1teagle/kokoro-onnx, релиз model-files-v1.0
k=Kokoro(D+'kokoro-v1.0.onnx',D+'voices-v1.0.bin')
# (id, text, pause after)
L=[("wave","On January fifteenth, nineteen nineteen, a wave twenty-five feet tall came roaring down a street in Boston.",.12),
("speed","It moved at thirty-five miles an hour.",.12),
("crush","It crushed buildings.",.15),
("tram","It even tipped a streetcar off its rails.",.45),
("notwater","But this wave wasn't water.",.35),
("mol","It was molasses.",.55),
("syrup","More than two million gallons of thick, brown, sticky syrup.",.15),
("ginger","The stuff you put in gingerbread.",.55),
("died","Twenty-one people died that day.",.5),
("strange","And the strangest part? The whole neighborhood had seen the warning signs for years.",.5),
("back","To understand why, we have to go back to nineteen fifteen, and to one very big tank.",.3),
("harbor","It stood right next to the harbor, in the crowded North End.",.12),
("size","Fifty feet tall, and ninety feet wide.",.4),
("bake","And nobody was planning to bake with it.",.2),
("alc","Molasses can be turned into alcohol, and that alcohol was needed to make explosives.",.15),
("war","The world was at war, and business was booming.",.45),
("jell","The man in charge of building the tank was Arthur Jell.",.15),
("money","He was great with money. He was the company treasurer.",.25),
("noteng","What he was not, was an engineer.",.45),
("skip","So he skipped one tiny step.",.2),
("test","He never properly filled the tank with water, to check if it leaked.",.6),
("leaked","It leaked.",.7),
("bucket","It leaked so much that neighbors came by with buckets, and took free molasses home.",.4),
("do","So the company had to do something. And they did.",.4),
("paint","They painted the tank brown, so nobody would notice.",1.8)]
SR=24000;out=[np.zeros(int(.25*SR))];t=.25;T=[]
for i,s,g in L:
    x,_=k.create(s,voice='am_michael',speed=1.06,lang='en-us');x=np.asarray(x,float)
    e=np.where(np.abs(x)>.01)[0];x=x[max(0,e[0]-600):e[-1]+1800]
    T.append(dict(id=i,s=round(t,3),e=round(t+len(x)/SR,3),text=s));out+=[x,np.zeros(int(g*SR))];t+=len(x)/SR+int(g*SR)/SR
y=np.concatenate(out);y=y/np.abs(y).max()*.9;sf.write('audio/voice24.wav',y,SR)
json.dump(dict(total=round(t,3),lines=T),open('times.json','w'),indent=0)
for x in T:print(x['id'],x['s'],x['e'])
print(t)
