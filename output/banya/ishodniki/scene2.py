import bpy,math,random,sys,json,numpy as np
from mathutils import Vector,Matrix,Euler
random.seed(4); R=random.uniform
FPS=24
W=json.load(open('voice/words.json')); OFF=0.15
def wt(pref,n=0,end=False):
    c=[w for w in W if w[0].lower().startswith(pref)]
    return OFF+c[n][2 if end else 1]
DUR=W[-1][2]+OFF+1.9
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
fr=lambda t:t*FPS+1
# ---------- materials
M={}
def mat(name,c,c2=None,rough=.65,scale=6,bump=0,metal=0,emit=0,stretch=(1,1,1),holo=True):
    if name in M: return M[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; N.clear()
    out=N.new('ShaderNodeOutputMaterial'); b=N.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=emit
    if c2 or bump:
        g=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch
        L.new(g.outputs['Position'],mp.inputs['Vector'])
        n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=6; n.inputs['Roughness'].default_value=.65
        L.new(mp.outputs[0],n.inputs['Vector'])
        if c2:
            r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[1].position=.66
            r.color_ramp.elements[0].color=(*c,1); r.color_ramp.elements[1].color=(*c2,1)
            tx={'soil':('brown_mud_dry',.42,(1,1,1)),'wood':('oak_veneer_01',.45,(1,1,1)),'woodh':('oak_veneer_01',.45,(1,1,1)),'darkw':('oak_veneer_01',.45,(1,1,1)),'yel':('oak_veneer_01',.7,(1,1,1))}.get(name)
            src=n.outputs[0]
            if tx:
                im=N.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(__import__('os').path.abspath('tex/'+tx[0]+'.jpg'),check_existing=True); im.projection='BOX'; im.projection_blend=.25
                m2=N.new('ShaderNodeMapping'); m2.inputs['Scale'].default_value=(tx[1],)*3; L.new(g.outputs['Position'],m2.inputs['Vector']); 
                if name in('woodh','yel'): m2.inputs['Rotation'].default_value=(0,1.5708,0)
                L.new(m2.outputs[0],im.inputs[0]); arr=np.empty(len(im.image.pixels),np.float32); im.image.pixels.foreach_get(arr); lum=arr.reshape(-1,4)[:,:3].mean(1); lo,hi=np.percentile(lum,[4,96])
                mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=float(lo); mr.inputs['From Max'].default_value=float(hi); mr.inputs['To Min'].default_value=.1; mr.inputs['To Max'].default_value=.9; L.new(im.outputs[0],mr.inputs[0])
                mm=N.new('ShaderNodeMath'); mm.operation='MULTIPLY_ADD'; mm.inputs[1].default_value=.75; L.new(mr.outputs[0],mm.inputs[0]); m3=N.new('ShaderNodeMath'); m3.operation='MULTIPLY'; m3.inputs[1].default_value=.25; L.new(n.outputs[0],m3.inputs[0]); L.new(m3.outputs[0],mm.inputs[2]); src=mm.outputs[0]
            L.new(src,r.inputs[0]); hs=N.new('ShaderNodeHueSaturation'); L.new(r.outputs[0],hs.inputs['Color'])
            if name in('wood','woodh','darkw','yel','roof','leaf','stone'):
                v=N.new('ShaderNodeMapRange'); v.inputs['To Min'].default_value=.6; v.inputs['To Max'].default_value=1.25; L.new(g.outputs['Random Per Island'],v.inputs[0]); L.new(v.outputs[0],hs.inputs['Value'])
            L.new(hs.outputs[0],b.inputs['Base Color'])
        if bump:
            bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; bu.inputs['Distance'].default_value=.08
            L.new(src if c2 else n.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
    last=b.outputs[0]
    if holo:
        oi=N.new('ShaderNodeObjectInfo'); sep=N.new('ShaderNodeSeparateColor'); L.new(oi.outputs['Color'],sep.inputs[0])
        lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.35
        ma=N.new('ShaderNodeMath'); ma.operation='MULTIPLY_ADD'; ma.inputs[1].default_value=2.2; ma.inputs[2].default_value=.55; L.new(lw.outputs['Facing'],ma.inputs[0])
        e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=(.12,1,.22,1); L.new(ma.outputs[0],e.inputs[1])
        tr=N.new('ShaderNodeBsdfTransparent'); mx0=N.new('ShaderNodeMixShader'); mx0.inputs[0].default_value=.6
        L.new(tr.outputs[0],mx0.inputs[1]); L.new(e.outputs[0],mx0.inputs[2])
        mx=N.new('ShaderNodeMixShader'); L.new(sep.outputs[0],mx.inputs[0]); L.new(mx0.outputs[0],mx.inputs[1]); L.new(last,mx.inputs[2]); last=mx.outputs[0]
    L.new(last,out.inputs[0]); M[name]=m; return m
SOIL=mat('soil',(.05,.017,.007),(.33,.125,.05),.95,3.2,1.0)
STONE=mat('stone',(.16,.10,.07),(.36,.27,.2),.9,9,.4)
GRASS=mat('grass',(.09,.26,.03),(.2,.42,.05),.8,2.5)
G2=mat('g2',(.16,.42,.05),None,.7); G3=mat('g3',(.32,.55,.08),None,.7); LF=mat('leaf',(.10,.30,.05),(.28,.5,.08),.6,1.5)
WOOD=mat('wood',(.2,.085,.03),(.68,.4,.18),.6,5,.25,stretch=(5,5,.7))
WOODH=mat('woodh',(.24,.11,.04),(.72,.44,.2),.6,5,.25,stretch=(.7,5,5))
DARKW=mat('darkw',(.12,.05,.025),(.22,.1,.045),.7,5,.3,stretch=(5,5,.7))
YEL=mat('yel',(.55,.28,.06),(.92,.6,.17),.6,4,.1,stretch=(1,1,3)); WHITE=mat('white',(.86,.84,.78),None,.5)
BLUE=mat('blue',(.04,.16,.42),(.06,.22,.52),.5,5,.1); ROOF=mat('roof',(.12,.17,.25),(.2,.27,.37),.6,3,.1)
IRON=mat('iron',(.035,.035,.04),(.07,.065,.065),.45,7,.15,metal=.6); STEEL=mat('steel',(.55,.57,.6),None,.28,metal=.9)
FIRE=mat('fire',(1,.28,.03),None,.5,emit=7); LAMP=mat('lamp',(1,.72,.35),None,.5,emit=9)
SKIN=mat('skin',(.86,.5,.34),None,.55); SKIN2=mat('skin2',(.85,.36,.25),None,.5); BLK=mat('blk',(.012,.01,.01),None,.25)
HAIR=mat('hair',(.85,.85,.83),None,.8); NAVY=mat('navy',(.03,.06,.2),None,.8); JEAN=mat('jean',(.07,.14,.3),(.1,.2,.4),.85,20,.2)
CAPM=mat('capm',(.2,.13,.08),(.29,.2,.12),.9,25,.3); RED=mat('red',(.72,.05,.04),None,.6); VIO=mat('vio',(.3,.1,.42),None,.75)
PINK=mat('pink',(.9,.28,.42),None,.6); CAB=mat('cab',(.3,.55,.16),(.55,.75,.3),.55,6,.3); GLASS=mat('glass',(.35,.6,.75),None,.12)
WATER=mat('water',(.25,.65,1),None,.1,emit=.6); HILL=mat('hill',(.2,.4,.13),(.3,.5,.18),.9,.8); BIR=mat('bir',(.8,.78,.72),(.1,.09,.08),.7,4,stretch=(1,1,6)); FELT=mat('felt',(.7,.66,.55),None,.95)
# puff
def puffmat():
    m=bpy.data.materials.new('puff'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; N.clear()
    o=N.new('ShaderNodeOutputMaterial'); t=N.new('ShaderNodeBsdfTransparent'); e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=(1,.96,.9,1); e.inputs[1].default_value=.85
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; oi=N.new('ShaderNodeObjectInfo'); s=N.new('ShaderNodeSeparateColor'); L.new(oi.outputs['Color'],s.inputs[0])
    a=N.new('ShaderNodeMath'); a.operation='SUBTRACT'; a.inputs[0].default_value=1; L.new(lw.outputs['Facing'],a.inputs[1])
    p=N.new('ShaderNodeMath'); p.operation='POWER'; p.inputs[1].default_value=3.0; L.new(a.outputs[0],p.inputs[0])
    q=N.new('ShaderNodeMath'); q.operation='MULTIPLY'; g=N.new('ShaderNodeNewGeometry'); nz_=N.new('ShaderNodeTexNoise'); nz_.inputs['Scale'].default_value=3.2; nz_.inputs['Detail'].default_value=4; L.new(g.outputs['Position'],nz_.inputs['Vector'])
    mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.38; mr.inputs['From Max'].default_value=.66; L.new(nz_.outputs[0],mr.inputs[0]); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L.new(p.outputs[0],mu.inputs[0]); L.new(mr.outputs[0],mu.inputs[1]); L.new(mu.outputs[0],q.inputs[0]); L.new(s.outputs[0],q.inputs[1])
    x=N.new('ShaderNodeMixShader'); L.new(q.outputs[0],x.inputs[0]); L.new(t.outputs[0],x.inputs[1]); L.new(e.outputs[0],x.inputs[2]); L.new(x.outputs[0],o.inputs[0]); return m
PUFF=puffmat()
# ---------- mesh builder
def sph(n=20,m=12):
    v=[(0,0,1)]+[(math.sin(math.pi*i/m)*math.cos(2*math.pi*j/n),math.sin(math.pi*i/m)*math.sin(2*math.pi*j/n),math.cos(math.pi*i/m)) for i in range(1,m) for j in range(n)]+[(0,0,-1)]
    f=[(0,1+j,1+(j+1)%n) for j in range(n)]
    for i in range(m-2):
        for j in range(n): a=1+i*n+j; b=1+i*n+(j+1)%n; f.append((a,a+n,b+n,b))
    k=len(v)-1; a=1+(m-2)*n; f+=[(k,a+(j+1)%n,a+j) for j in range(n)]
    return v,f
S1=sph(); S0=sph(7,5)
class Part:
    def __init__(s): s.v=[];s.f=[];s.m=[];s.sm=[];s.ms=[]
    def add(s,v,f,mt,X,smooth):
        if mt not in s.ms: s.ms.append(mt)
        k=len(s.v); s.v+=[tuple(X@Vector(p)) for p in v]; s.f+=[tuple(k+i for i in q) for q in f]; s.m+=[s.ms.index(mt)]*len(f); s.sm+=[smooth]*len(f); return s
    def X(s,loc,rot,sc): return Matrix.LocRotScale(Vector(loc),Euler(rot),Vector(sc))
    def box(s,size,loc=(0,0,0),mt=WOOD,rot=(0,0,0)):
        v=[(x,y,z) for x in(-.5,.5) for y in(-.5,.5) for z in(-.5,.5)]
        return s.add(v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],mt,s.X(loc,rot,size),False)
    def ball(s,r,loc=(0,0,0),mt=SKIN,rot=(0,0,0),lo=False):
        r=(r,r,r) if not hasattr(r,'__len__') else r; a=S0 if lo else S1
        return s.add(a[0],a[1],mt,s.X(loc,rot,r),not lo)
    def cyl(s,r,h,loc=(0,0,0),mt=WOOD,rot=(0,0,0),r2=None,n=20):
        r2=r if r2 is None else r2
        v=[(r*math.cos(2*math.pi*j/n),r*math.sin(2*math.pi*j/n),-h/2) for j in range(n)]+[(r2*math.cos(2*math.pi*j/n),r2*math.sin(2*math.pi*j/n),h/2) for j in range(n)]
        s.add(v,[(j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n)],mt,s.X(loc,rot,(1,1,1)),True)
        return s.add(v,[tuple(range(n))[::-1],tuple(range(n,2*n))],mt,s.X(loc,rot,(1,1,1)),False)
    def tor(s,r,t,loc=(0,0,0),mt=BLK,rot=(0,0,0),n=20,k=8):
        v=[((r+t*math.cos(2*math.pi*b/k))*math.cos(2*math.pi*a/n),(r+t*math.cos(2*math.pi*b/k))*math.sin(2*math.pi*a/n),t*math.sin(2*math.pi*b/k)) for a in range(n) for b in range(k)]
        return s.add(v,[(a*k+b,((a+1)%n)*k+b,((a+1)%n)*k+(b+1)%k,a*k+(b+1)%k) for a in range(n) for b in range(k)],mt,s.X(loc,rot,(1,1,1)),True)
    def ob(s,name='o',loc=(0,0,0),bev=0,parent=None):
        me=bpy.data.meshes.new(name); me.from_pydata(s.v,[],s.f)
        for m in s.ms: me.materials.append(m)
        me.polygons.foreach_set('material_index',s.m); me.polygons.foreach_set('use_smooth',s.sm); me.update()
        o=bpy.data.objects.new(name,me); o.location=loc; col.objects.link(o)
        if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2; b.limit_method='ANGLE'; b.angle_limit=1.0
        if parent: o.parent=parent
        return o
def key(o,p,v,t): setattr(o,p,v); o.keyframe_insert(p,frame=fr(t))
def curves(o):
    a=o.animation_data.action if o.animation_data else None
    if not a: return []
    r=[]
    for l in a.layers:
        for st in l.strips:
            for b in st.channelbags: r+=list(b.fcurves)
    return r
def interp(o,path,kind):
    for c in curves(o):
        if c.data_path==path:
            for k in c.keyframe_points: k.interpolation=kind
def vis(o,spans):
    key(o,'hide_render',True,-1)
    for a,b in spans:
        key(o,'hide_render',False,a)
        if b: key(o,'hide_render',True,b)
def lerp(a,b,u): u=max(0,min(1,u)); u=u*u*(3-2*u); return a+(b-a)*u
WHT=(1,1,1,1); HOLO=(0,1,1,1)
def appear(o,t,frm=(0,0,.8),ghost=None,hold=.35):
    """ghost=(a,b): green preview, then flies in green at t and turns solid"""
    L=Vector(o.location); sp=[]
    if ghost: sp.append(ghost); key(o,'location',L,ghost[0]); key(o,'location',L,ghost[1])
    sp.append((t,None)); vis(o,sp)
    key(o,'location',L+Vector(frm),t); key(o,'location',L,t+.28)
    key(o,'color',HOLO,-1); key(o,'color',HOLO,t+.28+hold*.4); key(o,'color',WHT,t+.3+hold)
    for c in curves(o):
        if c.data_path=='location':
            for k in c.keyframe_points: k.interpolation='CUBIC' if False else 'BEZIER'
# ---------- timings
t_bath=wt('тайная'); t_bathe=wt('баня',0,True); t_crumb=wt('только'); t_ded=wt('поэтому'); t_wall=wt('ставит'); t_walle=wt('стены',0,True)
t_cold=wt('внутри'); t_stove=wt('печка'); t_pipe=wt('труба'); t_pol=wt('полок'); t_hot=wt('и',2) if False else wt('вот')
t_par=wt('пар'); t_ba=wt('бабушка'); t_car=wt('машину'); t_last=wt('только',1); t_gr=wt('грядки')
GH=(t_bath-.05,t_bathe+.25)
X0,X1,Y1,Z0,Z1=-2.4,1.9,3.0,-3.3,-.6
# ---------- ground
p=Part(); 
p.box((40,20,8),(0,10,Z0-4),SOIL).box((20,20,-Z0),(X0-10,10,Z0/2),SOIL).box((20,20,-Z0),(X1+10,10,Z0/2),SOIL)
p.box((X1-X0,17,-Z0),((X0+X1)/2,Y1+8.5,Z0/2),SOIL).box((X1-X0,20,-Z1),((X0+X1)/2,10,Z1/2),SOIL); p.ob('ground')
p=Part().box((40,20,.07),(0,9.96,.03),GRASS); p.ob('lawn')
p=Part()
for i in range(420):
    x,z=R(-6,7),R(-8,-.2)
    if X0-.1<x<X1+.1 and Z0-.1<z<Z1+.1: continue
    s=R(.02,.1)*(1.6 if random.random()<.12 else 1); p.ball((s*R(.8,1.5),s*.6,s),(x,R(-.02,.03),z),STONE if random.random()<.5 else SOIL,(R(0,3),R(0,3),R(0,3)),True)
for i in range(260):
    x=R(-6,7); z=-.05
    for k in range(random.randint(3,7)): 
        nx,nz=x+R(-.07,.07),z-R(.05,.1); a=math.atan2(nx-x,nz-z); p.cyl(R(.003,.007),math.hypot(nx-x,nz-z)*1.15,((x+nx)/2,-.01,(z+nz)/2),WOODH,(0,a,0),n=5); x,z=nx,nz

for i in range(2600):
    x,z=R(-5,6),R(-6,-.12)
    if X0-.06<x<X1+.06 and Z0-.04<z<Z1+.04: continue
    s=R(.01,.04); p.ball((s*R(.8,1.6),s,s),(x,-.005,z),[SOIL,SOIL,STONE][i%3],(R(0,3),R(0,3),0),True)
for i in range(200):
    x=X0+R(0,X1-X0); s=R(.04,.11); z=random.choice([Z0-.02,Z1+.03]); p.ball((s*1.3,s,s*.7),(x,R(0,.06),z),SOIL,(R(0,3),R(0,3),0),True)
p.ob('stones')
def blades(n,f,h,mts,name,w=.022):
    v=[];q=[];mi=[]
    for i in range(n):
        x,y,z=f(); a=R(0,6.28); hh=h*R(.5,1.3); dx,dy=math.cos(a)*w,math.sin(a)*w; lx,ly=R(-.4,.4)*hh,R(-.4,.4)*hh; k=len(v)
        v+=[(x-dx,y-dy,z),(x+dx,y+dy,z),(x+lx,y+ly,z+hh)]; q.append((k,k+1,k+2)); mi.append(random.randrange(len(mts)))
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],q); [me.materials.append(m) for m in mts]; me.polygons.foreach_set('material_index',mi); o=bpy.data.objects.new(name,me); col.objects.link(o); return o
blades(9000,lambda:(R(-5,7),R(-.03,.9)**1.0 if False else R(-.04,.95),.05),.2,[GRASS,G2,G3],'grass')
blades(9000,lambda:(R(-7,9),R(.9,9),.05),.17,[GRASS,G2,G3],'grass2',.03)
# ---------- garage
gx0,gx1,gy0,gy1=-2.75,.75,1.0,4.4; gw=gx1-gx0; gc=(gx0+gx1)/2
p=Part()
n=16
for i in range(n):
    z=.12+i*.15; p.box((gw,.09,.14),(gc,gy1,z),YEL).box((.09,gy1-gy0,.14),(gx0,(gy0+gy1)/2,z),YEL).box((.09,gy1-gy0,.14),(gx1,(gy0+gy1)/2,z),YEL)
    for a,b in((gx0,-2.45),(-.55,-.35),(.45,gx1)) if .95<z<1.9 else ((gx0,-2.45),(-.55,gx1)): (z<2.15 and p.box((b-a,.09,.14),((a+b)/2,gy0,z),YEL))
p.box((gw,.09,.5),(gc,gy0,2.42),YEL)
p.box((gw,gy1-gy0,.1),(gc,(gy0+gy1)/2,.05),STONE)
for x in(gx0,gx1): p.box((.14,.14,2.6),(x,gy0-.02,1.3),WHITE)
# gable
for i in range(9): p.box((gw*(1-i/9.0),.09,.14),(gc,gy0,2.7+i*.13),YEL)
p.box((1.3,.07,.34),(.1,gy0-.015,2.06),YEL)
p.add([(gx0-.05,gy0+.03,2.6),(gx1+.05,gy0+.03,2.6),(gc,gy0+.03,3.93)],[(0,1,2)],YEL,Matrix(),False)
p.box((.8,.03,.95),(.05,gy0+.02,1.42),GLASS)
for x in(-.4,.05,.5): p.box((.07,.12,1.05),(x,gy0-.03,1.42),WHITE)
for z in(.93,1.45,1.93): p.box((.98,.13,.07),(.05,gy0-.04,z),WHITE)
p.box((1.15,.25,.07),(.05,gy0-.1,.86),WHITE); p.box((1.0,.2,.17),(.05,gy0-.14,.72),DARKW)
for i in range(12): p.ball(.075,(-.4+i*.082,gy0-.17+R(-.03,.03),.86+R(0,.1)),[RED,PINK,G2,G3][i%4])
p.ob('garage',bev=.012)
p=Part(); rl=math.hypot(gw/2+.3,1.32); ra=math.atan2(1.32,gw/2+.3)
for s in(-1,1):
    X=gc+s*(gw/2+.3)/2
    p.box((rl,4.1,.08),(X,2.6,3.28),ROOF,(0,s*ra,0))
    for k in range(9): 
        f=(k+.5)/9; p.box((.05,4.12,.14),(gc+s*(gw/2+.3)*f,2.6,3.94-1.32*f+.03),ROOF,(0,s*ra,0))
    p.box((rl,.09,.2),(X,.53,3.24),WHITE,(0,s*ra,0))
p.ob('roof',bev=.01)
# garage opening: doors open + car
p=Part()
for s,x in((-1,-2.45),(1,-.55)):
    p.box((.06,.9,2.05),(x+s*.02,gy0-.42,1.12),BLUE,(0,0,s*.25))
    for z in(.35,1.1,1.9): p.box((.09,.86,.09),(x+s*.02,gy0-.42,z),WHITE,(0,0,s*.25))
p.ob('doors',bev=.01)
p=Part(); cx=-1.5; cy=2.6
p.box((1.35,2.4,.42),(cx,cy,.62),RED).box((1.15,1.3,.42),(cx,cy+.35,1.0),RED).box((1.0,.04,.3),(cx,cy-.31,1.02),GLASS,(-.15,0,0))
p.box((1.42,.1,.12),(cx,cy-1.24,.45),STEEL).box((.7,.05,.16),(cx,cy-1.21,.68),BLK)
for s in(-1,1): p.cyl(.13,.08,(cx+s*.49,cy-1.21,.68),LAMP,(1.57,0,0)).tor(.13,.025,(cx+s*.49,cy-1.25,.68),STEEL,(1.57,0,0)).cyl(.24,.2,(cx+s*.56,cy-.75,.33),BLK,(0,1.57,0))
p.ob('car',bev=.05)
# ---------- garden
p=Part().box((3.3,2.1,.2),(2.75,1.55,.1),SOIL); 
for x0,x1,y0 in((1.05,4.45,.48),(1.05,4.45,2.62)): p.box((x1-x0,.07,.26),((x0+x1)/2,y0,.13),WOODH)
p.box((.07,2.2,.26),(1.07,1.55,.13),WOODH).box((.07,2.2,.26),(4.43,1.55,.13),WOODH); p.ob('bed',bev=.012)
def cabbage(p,x,y,s):
    p.ball(s*.6,(x,y,.2+s*.55),CAB)
    for i in range(9):
        a=i*2.4; t=.55+.05*(i%4); p.ball((s*.62,s*.1,s*.6),(x+math.cos(a)*s*.62,y+math.sin(a)*s*.62,.2+s*.5),[CAB,G3,CAB][i%3],(-t if 0 else .0,0,0) if 0 else Euler((-t,0,a-1.57)))
p=Part()
for y in(.85,2.2):
    for x in(1.42,2.0,2.62,3.2,3.8) : 
        if y>1.5 and 2.2<x<3.4: continue
        cabbage(p,x,y,.27+R(-.02,.03))
p.ob('cabbages')
p=Part()
for x in(1.35,4.1,4.3): 
    p.cyl(.03,1.3,(x,2.5,.8),WOOD)
    for k in range(16): p.ball((.13,.03,.08),(x+R(-.2,.2),2.45+R(-.15,.1),.4+k*.065),[G2,LF][k%2],(R(-1,1),R(-1,1),R(0,3)))
    for k in range(6): p.ball(.075,(x+R(-.17,.17),2.3+R(-.05,.05),.5+k*.15),RED)
p.ob('tomato')
p=Part()
def flower(x,y,h,m,r):
    p.cyl(.012,h,(x,y,h/2),G2,n=6)
    for k in range(5): p.ball((.09,.02,.035),(x+R(-.09,.09),y+R(-.05,.05),h*R(.15,.75)),[G2,LF][k%2],(R(-.6,.6),R(-.8,.8),R(0,3)),True)
    for k in range(9): a=k*.698; p.ball((r*.55,r*.16,r*.3),(x+math.cos(a)*r*.7,y-.02,h+math.sin(a)*r*.7),m,(0,-a,0),True)
    p.ball((r*.36,r*.25,r*.36),(x,y-.045,h),LAMPY)
LAMPY=mat('ylw',(.75,.4,.03),None,.8); LIL=mat('lil',(.42,.2,.75),None,.6)
for i in range(46): flower(-.5+i*.0285*1.0+R(-.03,.03),R(.55,.9),R(.22,.62),[PINK,WHITE,RED,LIL][random.randrange(4)],R(.055,.085))
for i in range(50): flower(-4.6+i*.036,R(.4,.95),R(.25,.7),[PINK,WHITE,RED,LIL][random.randrange(4)],R(.055,.085))
for i in range(26): flower(1.1+i*.2,5.9+R(-.15,.1),R(.9,1.7),[WHITE,PINK,LIL][i%3],.14)
for i in range(36): p.ball((.075,.06,.055),(-4.8+i*.155+R(-.02,.02),.36,.1),STONE,(R(0,3),R(0,3),0),True) if not -2.5<-4.8+i*.155<-.55 else 0
for s in(-1,1):
    for k in range(7): p.cyl(.03,.9-.0*k,(.05+s*(.36-k*.035),gy0-.012,1.44),WHITE,(0,s*.03*k,0),n=8)
for k in range(15): p.cyl(.04,.03,(-.44+k*.07,gy0-.09,2.0),WHITE,(1.57,0,0),n=10).cyl(.035,.03,(-.44+k*.07,gy0-.2,.8),WHITE,(1.57,0,0),n=10)
for k in range(16):
    for s in(-1,1): p.cyl(.035,.03,(.05+s*.52,gy0-.08,.93+k*.07),WHITE,(1.57,0,0),n=10)
p.add([(-.5,gy0-.09,2.02),(.6,gy0-.09,2.02),(.05,gy0-.09,2.24)],[(0,1,2)],WHITE,Matrix(),False).tor(.055,.012,(.05,gy0-.1,2.1),BLUE,(1.57,0,0))
p.ob('flowers')
# fence, trees, hills
p=Part()
for i in range(70):
    x=-9+i*.27; h=1.1+.06*math.sin(i*1.7); p.box((.19,.05,h),(x,6.3,h/2),WOOD).box((.13,.05,.13),(x,6.3,h),WOOD,(0,.785,0))
p.box((20,.05,.1),(0,6.36,.35),WOODH).box((20,.05,.1),(0,6.36,.85),WOODH); p.ob('fence')
DGR=mat('dgr',(.02,.07,.015),None,.9)
def tree(x,y,h,r,birch=False,n=9000):
    p=Part().cyl(.15 if not birch else .1,h,(x,y,h/2),BIR if birch else DARKW,r2=.07)
    cs=[(x+R(-r,r)*.75,y+R(-r,r)*.6,h+R(-r*.7,r*.9),r*R(.4,.65)) for _ in range(11)]
    for c in cs: p.ball(c[3]*.62,c[:3],DGR)
    p.ob('tree')
    v=[];q=[];mi=[]
    for i in range(n):
        c=random.choice(cs); d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized(); o=Vector(c[:3])+d*c[3]*R(.6,1.2)
        u=d.orthogonal().normalized(); u=Matrix.Rotation(R(0,6.28),3,d)@u; w=(d.cross(u)+d*R(-.6,.6)).normalized(); s=R(.05,.1); k=len(v)
        v+=[tuple(o-u*s),tuple(o+w*s*.6),tuple(o+u*s),tuple(o-w*s*.6)]; q.append((k,k+1,k+2,k+3)); mi.append(random.choice([0,0,1,2]))
    me=bpy.data.meshes.new('lv'); me.from_pydata(v,[],q); [me.materials.append(m) for m in(LF,G2,G3)]; me.polygons.foreach_set('material_index',mi); col.objects.link(bpy.data.objects.new('lv',me))
tree(2.9,7.4,2.9,1.35); tree(-4.6,6.9,3.2,1.5); tree(5.6,7.0,3.4,1.4,True); tree(.9,9.5,4.2,1.7); tree(-2.4,9.8,4.4,1.6,True); tree(4.6,11,3.8,1.9); tree(-7,9,3.5,1.9)
p=Part().ball((16,6,4),(-6,30,0),HILL).ball((18,6,5.5),(9,34,0),HILL); p.ob('hills')
# ---------- soil plug (digging)
nx,nz=8,5; cwx=(X1-X0)/nx; cwz=(Z1-Z0)/nz; dig=[]
px=-.7
for i in range(nx):
    for k in range(nz):
        x=X0+(i+.5)*cwx; z=Z0+(k+.5)*cwz
        if abs(x-px)<cwx*1.02 and k<4: continue
        dig.append((abs(x-px)*.8+k*.18+R(0,.35),x,z))
dig.sort(); t_d0,t_d1=.12,t_bath-.15; debris=[]
for n_,(d,x,z) in enumerate(dig):
    t=t_d0+(t_d1-t_d0)*n_/len(dig)
    p=Part().box((cwx,Y1,cwz),(0,0,0),SOIL)
    for q in range(16):
        a=R(0,6.28); rr=R(.12,.24); ex=max(-1,min(1,1.4*math.cos(a)))*cwx/2; ez=max(-1,min(1,1.4*math.sin(a)))*cwz/2
        if not(X0+rr<x+ex<X1-rr and Z0+rr<z+ez<Z1-rr): continue
        p.ball((rr,rr,rr*.8),(ex,-Y1/2+rr+R(.02,.9),ez),SOIL,(R(0,3),R(0,3),0))
    for q in range(3): p.ball((R(.03,.08),.04,R(.03,.06)),(R(-.2,.2),-Y1/2,R(-.2,.2)),STONE,(0,R(0,3),0),True)
    o=p.ob('plug',(x,Y1/2,z))
    key(o,'scale',(1,1,1),t); key(o,'scale',(.25,.3,.25),t+.14); vis(o,[(-1,t+.14)])
    for j in range(4): debris.append((t+.04,x+R(-.2,.2),R(-.05,.6),z+R(-.2,.2),R(-1.2,1.2),R(-1.2,0),R(.2,1.8),R(.03,.1)))
# crumble
for j in range(110):
    t=t_crumb+.05+R(0,t_wall-t_crumb-.1); debris.append((t,R(X0+.1,X1-.1),R(.1,2),Z1-.03,R(-.3,.3),R(-.3,.1),0,R(.03,.13)))
for t,x,y,z,vx,vy,vz,s in debris:
    o=Part().ball((s,s*.8,s*.9),(0,0,0),SOIL if random.random()<.75 else STONE,lo=True).ob('deb'); rr=R(-9,9); vis(o,[(t,t+1.5)])
    for f in range(0,30,2):
        a=f/FPS; zz=z+vz*a-4.9*a*a; g=Z0+s*.5
        if zz<g: 
            key(o,'location',(x+vx*a,y+vy*a,g),t+a); key(o,'scale',(1,1,1),t+a); key(o,'scale',(.01,.01,.01),t+a+.45); break
        key(o,'location',(x+vx*a,y+vy*a,zz),t+a); key(o,'rotation_euler',(rr*a,rr*a*.7,0),t+a)
    interp(o,'location','LINEAR')
# ---------- walls
parts=[]
nb=12; bw=(X1-X0)/nb
for i in range(nb): parts.append((Part().box((bw*.97,.1,Z1-Z0),(0,0,0),WOOD).ob('bk',(X0+(i+.5)*bw,Y1-.08,(Z0+Z1)/2),.012),(0,0,1.2)))
for s,x in((-1,X0+.06),(1,X1-.06)):
    p=Part()
    for i in range(7): p.box((.1,Y1/7*.97,Z1-Z0),(0,(i+.5)*Y1/7-Y1/2,0),WOOD)
    parts.append((p.ob('sd',(x,Y1/2,(Z0+Z1)/2),.012),(s*-1.0,0,0)))
p=Part()
for i in range(8): p.box((X1-X0,Y1/8*.97,.09),(0,(i+.5)*Y1/8-Y1/2,0),WOODH)
parts.append((p.ob('fl',((X0+X1)/2,Y1/2,Z0+.05),.012),(0,-1.6,0)))
p=Part()
for i in range(6): p.box((.13,Y1,.17),(X0+.25+i*(X1-X0-.5)/5,Y1/2-.02,Z1-.17),DARKW)
p.box((X1-X0,Y1,.08),((X0+X1)/2,Y1/2,Z1-.04),WOODH); parts.append((p.ob('cl',(0,0,0),.012),(0,-1.8,0)))
for i,(o,f) in enumerate(parts): appear(o,t_ded+.15+(t_walle-t_ded-.35)*i/len(parts),f,GH)
# ---------- stove, pipe, benches, props
F=Z0+.1; sx=1.28; sy=1.55
p=Part().box((.85,.95,.85),(0,0,.55),IRON).box((.95,1.05,.08),(0,0,1.0),IRON).box((.4,.05,.36),(0,-.49,.5),FIRE)
for z in(.32,.68): p.box((.5,.07,.05),(0,-.5,z),IRON)
for x in(-.22,0,.22): p.box((.045,.07,.4),(x,-.5,.5),IRON)
for a in(-.35,.35):
    for b in(-.38,.38): p.cyl(.04,.16,(a,b,.07),IRON)
for i in range(26): p.ball((R(.08,.13),R(.08,.13),R(.07,.1)),(R(-.33,.33),R(-.38,.1),1.09+R(0,.12)),STONE,(R(0,3),R(0,3),0),True)
appear(p.ob('stove',(sx,sy,F),.015),t_stove-.05,(0,-1.5,0),GH)
PT=1.05; ph=PT-(F+1.0)
p=Part().cyl(.12,ph,(0,0,0),STEEL)
for k in range(4): p.tor(.125,.018,(0,0,-ph/2+.25+k*.72),STEEL)
p.cyl(.26,.14,(0,0,ph/2+.2),STEEL,r2=.03).cyl(.02,.2,(.1,0,ph/2+.08),STEEL).cyl(.02,.2,(-.1,0,ph/2+.08),STEEL)
pipe=p.ob('pipe',(1.42,sy+.25,F+1.0+ph/2)); appear(pipe,t_pipe-.05,(0,0,-1.0),GH)
p=Part()
for zz,y0,d in((.55,1.35,.55),(1.15,2.2,1.1)):
    for i in range(4): p.box((1.9,d/4*.93,.07),(0,y0-d/2+(i+.5)*d/4,zz),WOODH)
    for x in(-.85,.85): p.box((.1,d*.9,zz),(x,y0,zz/2),DARKW)
appear(p.ob('polok',(-1.3,0,F),.012),t_pol-.05,(-.0,-1.5,0),GH)
p=Part().cyl(.17,.3,(0,0,.15),WOOD,r2=.21)
for z in(.07,.23): p.tor(.18+z*.12,.013,(0,0,z),IRON)
for i in range(26): p.ball((.09,.02,.05),(R(-.1,.1),R(-.08,.08),.42+R(-.08,.22)),[G2,LF,G3][i%3],(R(-1,1),R(-1,1),R(0,3)))
appear(p.ob('tub',(.25,.85,F)),t_pol+.3,(0,0,.7))
p=Part().box((.26,.12,.34),(0,0,0),LAMP)
for x in(-.14,.14): p.box((.03,.15,.4),(x,-.01,0),DARKW)
for z in(-.19,0,.19): p.box((.3,.15,.03),(0,-.01,z),DARKW)
appear(p.ob('lampa',(-.05,Y1-.2,-1.35)),t_pol+.45,(0,-.5,0))
def light(kind,loc,e,c,size,keys=None):
    l=bpy.data.lights.new('l',kind); l.color=c; l.energy=e; o=bpy.data.objects.new('l',l); o.location=loc; col.objects.link(o)
    if kind=='POINT': l.shadow_soft_size=size
    if keys:
        for t,v in keys: l.energy=v; l.keyframe_insert('energy',frame=fr(t))
    return o
light('POINT',(-.2,1.6,-1.3),0,(1,.6,.28),.25,[(t_pol+.5,0),(t_pol+.9,75),(DUR,75)])
light('POINT',(.9,.75,F+.55),0,(1,.32,.06),.15,[(t_stove+.4,0),(t_stove+.8,45),(DUR,45)])
light('POINT',(-1.6,-2.6,-1.0),0,(1,.74,.5),.5,[(0,190),(t_ded,190),(t_pol,120),(t_pol+.8,60)])
sun=light('SUN',(0,0,0),5.2,(1,.8,.55),0); sun.data.angle=.03; sun.rotation_euler=Euler((math.radians(50),0,math.radians(-34)))
# steam
def puffs(t0,t1,n,f,s0,s1,rise,al,life):
    for i in range(n):
        t=t0+(t1-t0)*i/n; o=Part().ball(1,(0,0,0),PUFF).ob('puff'); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); x,y,z=f(); s=R(.8,1.2); dx=R(-.15,.35)
        vis(o,[(t,t+life)]); key(o,'location',(x,y,z),t); key(o,'location',(x+dx,y,z+rise),t+life); interp(o,'location','LINEAR')
        key(o,'scale',(s0*s,)*3,t); key(o,'scale',(s1*s,)*3,t+life); key(o,'color',(0,1,1,1),t); key(o,'color',(al,1,1,1),t+life*.25); key(o,'color',(0,1,1,1),t+life)
        o.visible_shadow=False
puffs(t_par-.75,DUR-.3,46,lambda:(R(X0+.4,X1-.4),R(.6,2.4),R(F+.7,F+1.9)),.3,.8,.5,.5,1.9)
puffs(t_par-.6,t_par+.8,10,lambda:(sx+R(-.2,.2),1.4,F+1.2),.12,.42,1.0,.7,.9)
puffs(t_ba-.2,DUR,34,lambda:(1.42+R(-.03,.03),sy+.25,PT+.2),.1,.42,1.25,1.0,1.5)
# ---------- characters
def empty(loc): o=bpy.data.objects.new('e',None); o.location=loc; col.objects.link(o); return o
def face(p,brow,look=(0,0)):
    for s in(-1,1): 
        p.ball((.04,.03,.062),(s*.135+look[0]*.5,-.335,.045+look[1]*.5),BLK).ball(.012,(s*.135+look[0]*.5+.014,-.366,.07+look[1]*.5),WHITE)
        p.ball((.085,.03,.028),(s*.145,-.35,.18),brow,(0,s*-.18,0)); p.ball((.05,.07,.08),(s*.375,0,-.01),SKIN)
def grandpa(loc,mode='work'):
    e=empty(loc); H=1.02
    b=Part()
    if mode=='bath':
        b.ball((.3,.25,.36),(0,0,.62),SKIN).cyl(.31,.32,(0,0,.4),WHITE,r2=.3).box((.63,.06,.03),(0,-.27,.3),RED)
    else:
        for i in range(7): z=.5+i*.065; r=.30-.0045*i*i; b.cyl(r,.066,(0,0,z),[NAVY,WHITE][i%2],r2=r-.012)
        b.cyl(.31,.24,(0,0,.42),JEAN,r2=.31).box((.36,.05,.26),(0,-.29,.62),JEAN)
        for s in(-1,1): b.box((.07,.04,.3),(s*.14,-.25,.82),JEAN,(.35,0,0)).ball(.025,(s*.14,-.32,.72),LAMP if 0 else STEEL)
    bo=b.ob('b',(0,0,0),0,e)
    legs=[]
    for s in(-1,1):
        if mode=='bath': l=Part().cyl(.095,.34,(0,-.17,0),SKIN,(1.57,0,0)).cyl(.08,.34,(0,-.34,-.17),SKIN).ball((.1,.16,.075),(0,-.4,-.36),SKIN)
        else: l=Part().cyl(.115,.3,(0,0,-.15),JEAN).cyl(.13,.16,(0,0,-.24),BLK).ball((.14,.2,.1),(0,-.06,-.32),BLK)
        legs.append(l.ob('l',(s*.15,0,.4),0,e))
    h=Part().ball((.38,.36,.36),(0,0,0),SKIN); face(h,HAIR); h.ball((.095,.1,.085),(0,-.4,-.05),SKIN2)
    for s in(-1,1): h.ball((.15,.06,.065),(s*.105,-.365,-.15),HAIR,(0,s*.35,0)); h.ball((.08,.2,.14),(s*.33,.08,-.02),HAIR)
    h.ball((.06,.03,.03),(0,-.345,-.225),SKIN2)
    if mode=='bath': h.cyl(.4,.1,(0,0,.17),FELT,r2=.37).ball((.35,.35,.33),(0,0,.22),FELT).ball(.05,(0,0,.56),RED)
    else: h.ball((.41,.41,.17),(0,.04,.29),CAPM,(-.12,0,0)).cyl(.385,.08,(0,.02,.24),CAPM,(-.12,0,0)).ball((.25,.17,.03),(0,-.4,.27),CAPM,(-.05,0,0))
    ho=h.ob('h',(0,0,H+.13),0,e); ho.scale=(.84,)*3; arms=[]
    for s in(-1,1):
        a=Part().cyl(.075,.34,(0,0,-.17),SKIN if mode=='bath' else WHITE,r2=.085).ball(.085,(0,0,0),SKIN if mode=='bath' else NAVY).ball(.095,(0,-.01,-.38),SKIN)
        if mode!='bath':
            for z in(-.07,-.17,-.27): a.cyl(.086,.045,(0,0,z),NAVY)
        ao=a.ob('a',(s*.31,-.02,.88),0,e); ao.rotation_euler=(0,-s*.35 if 0 else s*-.3,0); arms.append(ao)
    return dict(e=e,b=bo,h=ho,a=arms,l=legs,all=[bo,ho]+arms+legs)
gp=grandpa((px,.55,Z0),'work')
sh=Part().cyl(.028,1.15,(0,-.1,-.42),WOOD,(1.2,0,0)).box((.27,.05,.33),(0,-.72,-.62),STEEL,(1.0,0,0)).ob('shovel',(0,0,0),.01,gp['a'][1])
for o in gp['all']+[sh]: vis(o,[(-1,t_par-.55)])
def wob(o,t0,t1,fn,step=2):
    f=int(t0*FPS)
    while f<=t1*FPS:
        r=fn(f/FPS)
        for k,v in r.items(): key(o,k,v,f/FPS)
        f+=step
def gp_root(t):
    x=px;zr=.0;z=Z0
    if t<t_crumb: zr=.35*math.sin(t*5)*.4+.25; x=px+.5*math.sin(t*2.2)
    elif t<t_ded: zr=.12*math.sin(t*26); x=px+.0
    elif t<t_cold: x=px+.0+.1*math.sin(t*3); zr=.5*math.sin(t*4)
    elif t<t_stove: zr=.05*math.sin(t*34); 
    else: u=min(1,(t-t_stove)/.5); x=px+.35*u; zr=.55*u
    if t>=t_ded: z=Z0+.1
    return dict(location=(x,.62,z+abs(math.sin(t*9))*.05*(t<t_crumb)),rotation_euler=(0,0,zr))
wob(gp['e'],0,t_par,gp_root)
def arm(s):
    def f(t):
        if t<t_crumb: a=-.9-.7*math.sin(t*10+(.3 if s<0 else 0)); b=-s*.1
        elif t<t_ded: a=-2.75+.12*math.sin(t*25); b=s*.35
        elif t<t_cold: a=-1.4-.7*math.sin(t*9+s); b=-s*.15
        elif t<t_stove: a=-1.15; b=s*.75
        else: a=-1.6+.25*math.sin(t*7) if s>0 else -.2; b=-s*.3
        return dict(rotation_euler=(a,b,0))
    return f
wob(gp['a'][0],0,t_par,arm(-1)); wob(gp['a'][1],0,t_par,arm(1))
vis(sh,[(-1,t_crumb)])
for i,l in enumerate(gp['l']): wob(l,0,t_par,lambda t,i=i:dict(rotation_euler=((.45*math.sin(t*9+i*3.14)) if t<t_crumb else 0,0,0)))
wob(gp['h'],0,t_par,lambda t:dict(rotation_euler=(-.35 if t_crumb<t<t_ded else .05*math.sin(t*5),.07*math.sin(t*3),0)))
gb=grandpa((-1.15,1.2,F+.18),'bath')
for o in gb['all']: vis(o,[(t_par-.55,None)])
gb['e'].rotation_euler=(0,0,.12)
wob(gb['h'],t_par-.6,DUR,lambda t:dict(rotation_euler=(-.1+.05*math.sin(t*2.4),.1*math.sin(t*2.4),.1*math.sin(t*1.2))))
wob(gb['a'][1],t_par-.6,DUR,lambda t:dict(rotation_euler=(lerp(-.25,-.5,(t-t_ba)/.4),lerp(-2.35+.3*math.sin(t*9),-.1,(t-t_ba)/.4),0)))
gb['a'][0].rotation_euler=(-.5,-.1,0)
# grandma
ge=empty((2.72,1.95,.2)); g=Part().cyl(.42,.75,(0,0,.4),VIO,r2=.25).ball((.27,.24,.22),(0,0,.8),VIO).ball((.29,.07,.3),(0,-.29,.48),WHITE,(-.22,0,0)); 
for i in range(18): a=i*2.4; z=.1+i*.036; r=.42-.17*z/.75; g.ball(.03,(math.cos(a)*r,math.sin(a)*r,z),PINK)
g.ob('gb',(0,0,0),0,ge)
h=Part().ball((.35,.34,.34),(0,0,0),SKIN); face(h,HAIR,(-.02,-.03)); h.ball((.07,.08,.065),(0,-.37,-.06),SKIN2).ball((.075,.02,.018),(0,-.335,-.18),RED)
for s in(-1,1): h.tor(.11,.014,(s*.14,-.4,.045),STEEL,(1.57,0,0)).ball((.06,.03,.045),(s*.22,-.3,-.09),PINK)
h.ball((.41,.36,.41),(0,.09,.06),RED).ball((.12,.08,.08),(0,-.24,-.32),RED).ball((.1,.04,.05),(-.12,-.28,-.38),RED,(0,.5,0)).ball((.1,.04,.05),(.12,-.28,-.38),RED,(0,-.5,0)).ball((.24,.06,.07),(0,-.26,.27),HAIR)
for i in range(26): 
    d=Vector((random.gauss(0,1),R(-.2,1),random.gauss(0,1))).normalized(); h.ball(.03,(d.x*.41,.09+d.y*.36,.06+d.z*.41),WHITE)
gh=h.ob('gh',(0,0,1.18),0,ge); gh.scale=(.84,)*3
arms=[]
for s in(-1,1): 
    o=Part().cyl(.085,.34,(0,0,-.17),VIO,r2=.075).ball(.09,(0,0,0),VIO).ball(.085,(0,0,-.38),SKIN).ob('ga',(s*.27,-.03,.9),0,ge); arms.append(o)
can=Part().cyl(.16,.28,(0,0,0),BLUE,r2=.15).tor(.13,.018,(0,.04,.17),BLUE,(1.57,0,1.57)).cyl(.03,.42,(-.28,0,.06),BLUE,(0,-.95,0)).cyl(.045,.07,(-.46,0,.19),BLUE,(0,-.95,0),r2=.085).ob('can',(-.42,-.42,.62),.0,ge)
def suspicious(t): return t>t_last-.1
wob(ge,0,DUR,lambda t:dict(rotation_euler=(0,0,lerp(-.25,-.75,(t-t_last)/.5)),location=(2.72,1.95,.2+.015*math.sin(t*4))))
wob(gh,0,DUR,lambda t:dict(rotation_euler=(lerp(.12+.04*math.sin(t*2),.02,(t-t_last)/.4),lerp(.05*math.sin(t*3),.16 if t<t_gr else -.16,(t-t_last)/.4),0)))
arms[0].rotation_euler=(-1.0,.2,0); wob(arms[1],0,DUR,lambda t:dict(rotation_euler=(lerp(-1.0,-.35,(t-t_last)/.4),lerp(.35,-.75,(t-t_last)/.4),0)))
wob(can,0,DUR,lambda t:dict(rotation_euler=(0,lerp(-.45+.06*math.sin(t*4),.15,(t-t_last)/.3),0)))
bpy.context.view_layer.update()
for i in range(150):
    t=i*(t_last)/150+R(-.03,.03)
    if t_crumb+.3<t<t_ba-.9 or t<0: continue
    o=Part().ball((.015,.015,.04),(0,0,0),WATER,lo=True).ob('drop'); x0,y0,z0=1.86+R(-.05,.05),1.62+R(-.05,.05),.88; vis(o,[(t,t+.36)]); vx=R(-.7,-.25)
    for a in(0,.12,.24,.35): key(o,'location',(x0+vx*a,y0-.2*a,z0-4.9*a*a),t+a)
# ---------- camera
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); col.objects.link(cam); sc.camera=cam
cam.data.sensor_fit='VERTICAL'; cam.data.angle=math.radians(34)
cam.data.dof.use_dof=True; cam.data.dof.aperture_fstop=.9
# t, pos, look
K=[(0,(-2.4,-12.2,3.2),(-.2,1,.25)),(t_bath-.1,(-1.0,-10.6,.6),(-.3,1,-.75)),(t_crumb,(-.6,-9.6,-.4),(-.3,1,-1.35)),
(t_crumb+.7,(-1.3,-7.4,-1.4),(-.55,1,-1.75)),(t_ded,(-1.2,-7.4,-1.5),(-.5,1,-1.75)),(t_wall+.3,(1.2,-9.0,-.9),(-.25,1,-1.55)),(t_walle,(1.0,-9.0,-1.0),(-.25,1,-1.55)),
(t_stove-.3,(-1.6,-8.3,-1.1),(.15,1,-1.7)),(t_pipe,(-1.4,-8.4,-.9),(.45,1,-1.5)),(t_pol,(.4,-8.7,-1.0),(-.35,1,-1.65)),(t_par-.6,(.3,-8.0,-1.3),(-.5,1,-1.75)),(t_par+.3,(.2,-6.9,-1.5),(-.7,1,-1.85)),
(t_ba+.25,(1.6,-10.6,1.9),(1.3,1,.75)),(t_car+.1,(.2,-12.4,2.1),(.75,1,.75)),(t_last+.35,(2.9,-8.0,1.7),(2.12,1,.75)),(t_gr,(2.9,-7.7,1.5),(2.15,1,.8)),(t_gr+.95,(.9,-13.2,.9),(.75,1,-.65)),(DUR,(.7,-13.7,.8),(.7,1,-.7))]
for f in range(1,int(DUR*FPS)+3):
    t=(f-1)/FPS; i=max(j for j in range(len(K)) if K[j][0]<=t); a=K[i]; b=K[min(i+1,len(K)-1)]; u=0 if a is b else (t-a[0])/(b[0]-a[0]); u=u*u*(3-2*u)
    P=Vector(a[1]).lerp(Vector(b[1]),u)+Vector((.06*math.sin(t*1.1),0,.04*math.sin(t*1.7))); L=Vector(a[2]).lerp(Vector(b[2]),u)
    if t_crumb<t<t_ded: L+=Vector((R(-.02,.02),0,R(-.02,.02)))
    cam.location=P; cam.rotation_euler=(L-P).to_track_quat('-Z','Y').to_euler(); cam.data.dof.focus_distance=(L-P).length
    cam.keyframe_insert('location',frame=f); cam.keyframe_insert('rotation_euler',frame=f); cam.data.dof.keyframe_insert('focus_distance',frame=f)
# world
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; N=w.node_tree.nodes; L=w.node_tree.links; bg=[n for n in N if n.type=='BACKGROUND'][0]
tc=N.new('ShaderNodeTexCoord'); sx_=N.new('ShaderNodeSeparateXYZ'); r=N.new('ShaderNodeValToRGB'); L.new(tc.outputs['Generated'],sx_.inputs[0]); L.new(sx_.outputs[2],r.inputs[0])
r.color_ramp.elements[0].color=(.85,.87,.8,1); r.color_ramp.elements[1].color=(.1,.4,.95,1); r.color_ramp.elements[1].position=.5; L.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.6
# render
sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=int(sys.argv[2]); c.use_adaptive_sampling=True; c.adaptive_threshold=.05; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
c.use_light_tree=False; c.denoising_prefilter='FAST'; c.max_bounces=4; c.diffuse_bounces=2; c.glossy_bounces=2; c.transparent_max_bounces=10; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=3
sc.render.use_persistent_data=True; sc.render.fps=FPS; sc.render.resolution_x=int(sys.argv[1]); sc.render.resolution_y=int(sys.argv[1])*16//9
sc.view_settings.view_transform='AgX'
try: sc.view_settings.look='AgX - Medium High Contrast'
except Exception as e: print(e)
sc.view_settings.exposure=.6
import os,time
out=sys.argv[3]; sc.render.image_settings.file_format='JPEG'; sc.render.image_settings.quality=96
NF=int(DUR*FPS); print('DUR',DUR,'NF',NF,'objs',len(bpy.data.objects),flush=True)
if sys.argv[4]=='t': fs=[int(float(x)*FPS)+1 for x in sys.argv[5:]]
else: fs=range(1,NF+1)
for f in fs:
    fn=f'{out}/{f:04d}.jpg'
    if sys.argv[4]!='t' and os.path.exists(fn): continue
    t0=time.time(); sc.frame_set(f); sc.render.filepath=fn+'.tmp.jpg'; bpy.ops.render.render(write_still=True); os.replace(fn+'.tmp.jpg',fn); print('F',f,round(time.time()-t0,1),flush=True)
