import json
W=json.load(open('voice/words.json'));O=.15
# groups of 1-2 words, second word dim until spoken (like reference)
G=[];i=0;clean=lambda w:w.strip('.,!?:').upper()
while i<len(W):
    g=[W[i]]
    while i+1<len(W) and len(g)<3 and W[i][0][-1] not in '.,!?:' and sum(len(x[0]) for x in g)+len(W[i+1][0])<=16: i+=1; g.append(W[i])
    G.append(g); i+=1
f=lambda t:f"{int(t//3600)}:{int(t//60)%60:02d}:{t%60:05.2f}"
out="""[Script Info]
PlayResX: 1080
PlayResY: 1920
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: S,Montserrat,76,&H00FFFFFF,&H00151515,&H80000000,0,1,5,2,2,60,60,345,1
[Events]
Format: Layer,Start,End,Style,Text
"""
for k,g in enumerate(G):
    end=G[k+1][0][1] if k+1<len(G) and G[k+1][0][1]-g[-1][2]<.35 else g[-1][2]+.25
    for j,w in enumerate(g):
        a=w[1];b=g[j+1][1] if j+1<len(g) else end
        out+=f"Dialogue: 0,{f(a+O)},{f(b+O)},S,"+" ".join((r"{\alpha&H00&}" if q<=j else r"{\alpha&H90&}")+clean(x[0]) for q,x in enumerate(g))+"\n"
open('subs.ass','w').write(out); print(*[" ".join(clean(x[0]) for x in g) for g in G],sep=' | ')
