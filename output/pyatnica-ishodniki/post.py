# кинообработка 3D-кадра: затенение по глубине, боке, лучи, свечение, цвет
import cv2,numpy as np,json,sys,os
cv2.setNumThreads(1);H,W=1280,720
FO=dict(pass_=5.6,car=7,trio=4.2,front=3.6,hall=4,duaB=5,duaF=3.0,house=10,desk=1.75);AP=dict(pass_=.3,car=.32,trio=.3,front=.8,hall=.35,duaB=.5,duaF=.8,house=.35,desk=1.0);RY=dict(duaB=.22,duaF=.0,house=0,desk=0,hall=0)
def disc(r):
    r=int(r);y,x=np.ogrid[-r:r+1,-r:r+1];k=((x*x+y*y)<=r*r+.5).astype(np.float32);return k/k.sum()
K=[disc(r) for r in(2,4,7,11)];YY,XX=np.mgrid[0:H,0:W].astype(np.float32);VG=1-.24*np.clip((((XX/W-.5)/.75)**2+((YY/H-.47)/.72)**2),0,1.4)[...,None]
def post(p,out=None):
    im=cv2.imread(p+'.jpg').astype(np.float32)/255;j=json.load(open(p+'.json'));n=j['n'];key=n if n!='pass' else 'pass_'
    b=np.fromfile(p+'.d',np.uint8).reshape(H//2,W//2,2)[::-1].astype(np.float32);z=.25*2**((b[...,0]+b[...,1]/255)/255*12);z=np.where(b[...,0]>=254,900,z).astype(np.float32)
    lz=np.log2(z);ao=0
    for s,g in((6,1.),(18,.7)):
        d=np.clip(cv2.GaussianBlur(np.minimum(lz,cv2.dilate(lz,None)),(0,0),s)-lz,-.35,.0);ao=ao+g*np.clip(-d-.012,0,.22)
    e=lz-cv2.erode(lz,np.ones((45,45),np.uint8));ao=ao*cv2.GaussianBlur((e<.55).astype(np.float32),(0,0),3)*(lz<7)
    ao=1-np.clip(ao*1.5,0,.42);ao=cv2.resize(cv2.GaussianBlur(ao,(0,0),1),(W,H))[...,None];z=cv2.resize(z,(W,H),interpolation=cv2.INTER_NEAREST)
    L=im**2.2;L*=ao
    f=FO[key];c=np.abs(1/f-1/z)*f*AP[key]*11;c=np.where(np.abs(z-f)<.35*f*.25,0,c);c=cv2.GaussianBlur(c.astype(np.float32),(0,0),2)
    B=[L]+[cv2.filter2D(np.minimum(L*(1+1.6*np.clip(L.max(2,keepdims=True)-.75,0,1)),3),-1,k,borderType=cv2.BORDER_REFLECT) for k in K];lv=[0,2,4,7,11];o=B[0]
    for i in range(1,5):t=np.clip((c-lv[i-1])/(lv[i]-lv[i-1]),0,1)[...,None];o=o*(1-t)+B[i]*t
    r=RY.get(key,.22);sx,sy,v=j['sun']
    if r and v and -.6<sx<1.6 and -.6<sy<1.4:
        h=cv2.resize((o*(z>250)[...,None]*np.clip(o.max(2,keepdims=True)-.35,0,1)).astype(np.float32),(180,320));a=h
        for q in range(5):
            s=1-.5**(q+1)*.55;M=np.float32([[1/s,0,sx*180*(1-1/s)],[0,1/s,sy*320*(1-1/s)]]);a=(a+cv2.warpAffine(a,M,(180,320)))/2
        o=o+cv2.resize(cv2.GaussianBlur(a,(0,0),2),(W,H))*r*1.6
    g=cv2.resize(np.clip(o-.72,0,2),(W//4,H//4),interpolation=cv2.INTER_AREA);bl=sum(cv2.GaussianBlur(g,(0,0),s)*k for s,k in((3,.5),(9,.45),(24,.5)));o=o+cv2.resize(bl,(W,H))
    o=np.clip(o*VG,0,None);o=np.where(o>.8,.8+.2*(1-np.exp(-(o-.8)/.2)),o)**(1/2.2)
    l=o@np.float32([.114,.587,.299]);l=l[...,None];o=l+(o-l)*1.10;o=o*np.float32([.975,1,1.02])+np.float32([.018,.008,.0])*(1-l)**2;o=o+.05*(o-.5)*(1-np.abs(2*l-1))*2
    o=cv2.resize(np.clip(o,0,1),(1080,1920),interpolation=cv2.INTER_LANCZOS4);o=o+.35*(o-cv2.GaussianBlur(o,(0,0),1.6));o=(np.clip(o,0,1)*255).astype(np.uint8)
    if out:cv2.imwrite(out,o,[cv2.IMWRITE_JPEG_QUALITY,96])
    return o
if __name__=='__main__':
    from multiprocessing import Pool;import glob
    d=sys.argv[1];ps=[x[:-5] for x in sorted(glob.glob(d+'/*.json'))];os.makedirs(d+'p',exist_ok=True)
    with Pool(4) as p:p.starmap(post,[(x,d+'p/'+os.path.basename(x)+'.jpg') for x in ps])
