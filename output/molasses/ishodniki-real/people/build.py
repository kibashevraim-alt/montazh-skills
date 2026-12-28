import bpy,sys,os,glob,json,math,bmesh,numpy as np,re
from mathutils import Vector,kdtree
from PIL import Image
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
R=os.path.dirname(os.path.abspath(__file__));X=R+'/x/'
def find(n,sub='*'):
    g=glob.glob(f'{X}*/{sub}/{n}/*.mhclo');assert g,n;return g[0]
SUIT='toigo_male_suit_3';DB='toigo_male_double-breasted_suit';BOW='toigo_suit_with_jacket_and_bowtie';TIE='toigo_male_suit_tie_and_jacket'
def P(g,a,w,m=.5,h=.5,skin='middleage_caucasian_male',cl={},hair=None,hc=None,hat=None,hatc=None,mo=None,pr=.5,brow='eyebrow001',eye='brown',af=0.,sk=(1,1,1)):return dict(g=g,a=a,w=w,m=m,h=h,skin=skin,cl=cl,hair=hair,hc=hc,hat=hat,hatc=hatc,mo=mo,pr=pr,brow=brow,eye=eye,af=af,sk=sk)
C=dict(
jell=P(1,.74,.86,.45,.52,cl={BOW:(.085,.09,.17),'shoes04':None},hair='short02',hc=(.20,.12,.08),hat='top',hatc=(.03,.03,.035),mo=((.13,.07,.04),1.35),eye='blue'),
man=P(1,.55,.5,.55,.5,'young_caucasian_male',cl={SUIT:(.30,.17,.09),'shoes01':None},hair='short04',hc=(.22,.13,.07),hat='jujube_newsboy_cap',hatc=(.24,.19,.12),eye='green'),
man2=P(1,.62,.55,.5,.6,cl={DB:(.12,.19,.16),'shoes04':None},hair='short02',hc=(.30,.15,.08),hat='fedora01',hatc=(.2,.17,.14),mo=((.28,.13,.06),1.)),
lady=P(0,.52,.5,.5,.5,'young_caucasian_female',cl={'toigo_fisherman_sweater':(.50,.13,.17),'toigo_long_full_skirt':(.34,.22,.10),'toigo_ankle_boots_female':(.1,.05,.03)},hair='rehmanpolanski_hair_bun_brown',hc=(.34,.18,.09),hat='aethelraed_unraed_cloche_hat',hatc=(.20,.045,.06),eye='bluegreen',brow='eyebrow010'),
lady2=P(0,.64,.62,.5,.45,'middleage_caucasian_female',cl={'toigo_female_suit':(.13,.24,.38),'toigo_long_full_skirt':(.20,.10,.16),'toigo_ankle_boots_female':(.05,.03,.03)},hair='rehmanpolanski_hair_bun_brown',hc=(.13,.08,.05),hat='aethelraed_unraed_cloche_hat',hatc=(.05,.07,.16),brow='eyebrow010'),
kid=P(1,.19,.5,.5,.5,'young_caucasian_male2',cl={'toigo_fisherman_sweater':(.72,.33,.07),'male_worksuit01':(.17,.21,.30),'shoes01':None},hair='short04',hc=(.3,.17,.08),hat='jujube_newsboy_cap',hatc=(.50,.09,.07)),
kid2=P(0,.17,.5,.5,.45,'young_caucasian_female2',cl={'toigo_fisherman_sweater':(.20,.40,.24),'toigo_long_full_skirt':(.30,.16,.12),'toigo_ankle_boots_female':(.12,.06,.03)},hair='toigo_blunt_bob_with_bangs',hc=(.62,.38,.15),eye='blue',brow='eyebrow010'),
cop=P(1,.6,.68,.65,.55,'middleage_african_male',cl={DB:(.035,.06,.17),'shoes04':None},hair='short01',hc=(.04,.03,.03),hat='helmet',hatc=(.03,.045,.12),mo=((.05,.035,.03),1.2),af=1.),
painter=P(1,.45,.48,.55,.55,'young_african_male',cl={'elvs_crude_t-shirt_male':(.75,.72,.66),'male_worksuit01':(.80,.77,.70),'shoes01':None},hair='short01',hc=(.04,.03,.03),hat='jujube_newsboy_cap',hatc=(.8,.77,.7),af=1.),
)
EX=dict(shock=dict(jawOpen=.75,eyeWideLeft=1,eyeWideRight=1,browInnerUp=1,browOuterUpLeft=.8,browOuterUpRight=.8,mouthStretchLeft=.4,mouthStretchRight=.4),
grin=dict(mouthSmileLeft=.95,mouthSmileRight=.95,jawOpen=.16,cheekSquintLeft=.6,cheekSquintRight=.6,mouthUpperUpLeft=.4,mouthUpperUpRight=.4,browOuterUpLeft=.3,browOuterUpRight=.3),
smile=dict(mouthSmileLeft=.75,mouthSmileRight=.75,cheekSquintLeft=.35,cheekSquintRight=.35,browInnerUp=.2),
worry=dict(browInnerUp=1,mouthFrownLeft=.8,mouthFrownRight=.8,eyeWideLeft=.4,eyeWideRight=.4,mouthPressLeft=.4,mouthPressRight=.4),
stern=dict(browDownLeft=1,browDownRight=1,mouthFrownLeft=.5,mouthFrownRight=.5,eyeSquintLeft=.5,eyeSquintRight=.5),
blink=dict(eyeBlinkLeft=1,eyeBlinkRight=1),pucker=dict(mouthPucker=1,mouthFunnel=.3,browOuterUpLeft=.6,browOuterUpRight=.6),lick=dict(tongueOut=1,jawOpen=.3,mouthSmileLeft=.4,mouthSmileRight=.4))
def coords(o,k=None):
    a=np.zeros(len(o.data.vertices)*3,np.float32);(o.data.vertices if k is None else k.data).foreach_get('co',a);return a.reshape(-1,3)
def rtex(src,col,name,thr=.55,sz=1024,rgba=False):
    im=Image.open(src).convert('RGBA');im.thumbnail((sz,sz));a=np.asarray(im).astype(np.float32)/255;rgb=a[...,:3]
    if col is not None:
        l=rgb@np.array([.3,.59,.11],np.float32);med=np.median(l[a[...,3]>.5]);n=np.clip(l/max(med,.03),.25,2.2);q=np.array(col,np.float32);q=q*.62+(q@np.array([.3,.59,.11],np.float32))*.38;c=(q*.6)**(1/2.2);t=np.clip(n[...,None],0,2.2)**.75*c
        k=np.ones_like(l) if thr>1 or med>.5 else np.clip((thr+.08-l)/.08,0,1);rgb=t*k[...,None]+rgb*(1-k[...,None])
    a=np.concatenate([np.clip(rgb,0,1),a[...,3:]],-1);p=f'{R}/tx/{name}.'+('png' if rgba else 'jpg');im=Image.fromarray((a*255).astype(np.uint8));(im if rgba else im.convert('RGB')).save(p,quality=90);return p
def mhm(path):
    d={}
    for l in open(path,errors='ignore'):
        m=re.match(r'\s*(\w+Texture|\w+mapTexture)\s+(\S.*)',l)
        if m:d[m[1].lower()]=os.path.join(os.path.dirname(path),m[2].strip())
    return d
def mat(name,tex=None,nor=None,rough=.8,alpha=False,col=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;N=m.node_tree;b=N.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=rough
    if col:b.inputs['Base Color'].default_value=(*col,1)
    if tex:
        i=N.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(tex);N.links.new(i.outputs[0],b.inputs['Base Color'])
        if alpha:N.links.new(i.outputs[1],b.inputs['Alpha']);
    if nor:
        i=N.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(nor);i.image.colorspace_settings.name='Non-Color';n=N.nodes.new('ShaderNodeNormalMap');N.links.new(i.outputs[0],n.inputs[1]);N.links.new(n.outputs[0],b.inputs['Normal'])
    return m
def build(id):
    c=C[id];r={'asian':0.,'caucasian':1.-c['af'],'african':c['af']}
    b=H.create_human(macro_detail_dict=dict(gender=float(c['g']),age=c['a'],muscle=c['m'],weight=c['w'],proportions=c['pr'],height=c['h'],cupsize=.45,firmness=.5,race=r))
    T.bake_targets(b);rig=H.add_builtin_rig(b,'mixamo');parts=[]
    def add(n,ty,sub='*'):
        o=H.add_mhclo_asset(find(n,sub),b,asset_type=ty,subdiv_levels=0,material_type='NONE');parts.append((n,ty,o));return o
    eye=add('high-poly','Eyes','eyes');add(c['brow'],'Eyebrows','eyebrows');add('eyelashes02','Eyelashes','eyelashes');add('teeth_base','Teeth','teeth');add('tongue01','Tongue','tongue')
    for k in c['cl']:add(k,'Clothes')
    hair=add(c['hair'],'Hair','hair') if c['hair'] else None;hat=add(c['hat'],'Clothes') if c['hat'] and c['hat'] not in('top','helmet') else None
    base=coords(b);D={}
    if not b.data.shape_keys:b.shape_key_add(name='Basis',from_mix=False)
    for e,u in EX.items():
        d=np.zeros_like(base)
        for f,w in u.items():
            k=T.load_target(b,f'{X}faceunits01.zip/targets/faceunits/{f}.target',weight=0.,name='tmp');k=b.data.shape_keys.key_blocks['tmp'];d+=w*(coords(b,k)-base);b.shape_key_remove(k)
        D[e]=d
    # propagate face shapes to parts attached to the face
    vis=[v.index for v in b.data.vertices if any(b.vertex_groups[g.group].name=='body' for g in v.groups)];kd=kdtree.KDTree(len(vis))
    for i in vis:kd.insert(base[i],i)
    kd.balance()
    for e,d in D.items():
        k=b.shape_key_add(name=e,from_mix=False);k.data.foreach_set('co',(base+d).ravel())
    for n,ty,o in parts:
        if ty in('Eyebrows','Eyelashes','Teeth','Tongue'):
            q=coords(o);nn=[kd.find_n(p,4) for p in q];o.shape_key_add(name='Basis',from_mix=False)
            for e,d in D.items():
                v=np.array([sum(d[i]*(1/(s+1e-4)) for _,i,s in m)/sum(1/(s+1e-4) for _,_,s in m) for m in nn],np.float32)
                if ty in('Teeth','Tongue'):v[:]=0 if ty=='Teeth' else v.mean(0)
                if ty=='Teeth' and np.abs(d).max()>0:
                    low=q[:,2]<np.median(q[:,2]);jaw=EX[e].get('jawOpen',0);v[low]=(0,.004*jaw*10,-.028*jaw*(q[:,2].max()*0+1))
                k=o.shape_key_add(name=e,from_mix=False);k.data.foreach_set('co',(q+v).ravel())
    # head metrics
    hz=base[vis][:,2].max();hd=np.array([i for i in vis if base[i][2]>hz-.24*(hz/1.75)]);hb=base[hd];mid=hb[np.abs(hb[:,0])<.004];nose=mid[mid[:,1].argmin()]
    s=hz/1.75
    def lathe(name,prof,m,seg=40,sy=1.18,cy=0):
        v=[];f=[]
        for rr,z in prof:v+=[(rr*math.cos(a),rr*sy*math.sin(a)+cy,z) for a in np.linspace(0,2*math.pi,seg,endpoint=False)]
        for j in range(len(prof)-1):
            for i in range(seg):f.append((j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i))
        me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.materials.append(m);me.shade_smooth();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return bind(o)
    def bind(o):
        g=o.vertex_groups.new(name='mixamorig:Head');g.add(range(len(o.data.vertices)),1,'REPLACE');a=o.modifiers.new('a','ARMATURE');a.object=rig;o.parent=rig;return o
    top=hb[hb[:,2]>hz-.075*s];rx=np.abs(top[:,0]).max();cy=(top[:,1].max()+top[:,1].min())/2;ry=(top[:,1].max()-top[:,1].min())/2;extra=[];hatz=None
    if c['hat'] in('top','helmet'):
        hatz=hz-.062*s;ri=hb[np.abs(hb[:,2]-hatz)<.02*s];rx=np.abs(ri[:,0]).max();cy=(ri[:,1].max()+ri[:,1].min())/2;ry=(ri[:,1].max()-ri[:,1].min())/2;r0=rx+.008*s;sy=(ry+.008*s)/r0;hm=mat('hat',col=c['hatc'],rough=.55);Z=lambda q:hatz+q*s
        if c['hat']=='top':
            extra.append(lathe('hat',[(.001,Z(.205)),(r0*.98,Z(.205)),(r0*1.0,Z(.2)),(r0*.96,Z(.12)),(r0,Z(.02)),(r0*1.02,Z(.006)),(r0*1.36,Z(.002)),(r0*1.5,Z(.018)),(r0*1.52,Z(.014)),(r0*1.36,Z(-.006)),(r0*.97,Z(-.004))],hm,sy=sy,cy=cy));extra.append(lathe('band',[(r0*1.03,Z(.008)),(r0*1.015,Z(.05)),(r0*.9,Z(.051))],mat('band',col=(.012,.011,.012),rough=.35),sy=sy,cy=cy))
        else:
            extra.append(lathe('hat',[(.001,Z(.17)),(.012*s,Z(.165)),(.02*s,Z(.148)),(r0*.45,Z(.138)),(r0*.8,Z(.105)),(r0*.97,Z(.055)),(r0,Z(.01)),(r0*1.12,Z(-.002)),(r0*1.3,Z(-.014)),(r0*1.28,Z(-.02)),(r0*.97,Z(-.008))],hm,sy=sy,cy=cy));bpy.ops.mesh.primitive_cylinder_add(radius=.02*s,depth=.008*s,vertices=8,location=(0,cy-r0*sy*.98,Z(.05)),rotation=(math.radians(80),0,0));o=bpy.context.object;bpy.ops.object.transform_apply();o.data.materials.append(mat('badge',col=(.8,.6,.25),rough=.3));extra.append(bind(o))
    elif hat:
        hatz=coords(hat)[:,2].min()+.012
        if 'cloche' in c['hat']:
            q=coords(hat);zz=[hz+t*s for t in(-.068,-.054,-.04)];pr=[];y0=(q[:,1].max()+q[:,1].min())/2
            ring=q[(q[:,2]>zz[0]-.012)&(q[:,2]<zz[2]+.012)];rr=np.abs(ring[:,0]).max()+.004;yy=(ring[:,1].max()-ring[:,1].min())/2+.004;y0=(ring[:,1].max()+ring[:,1].min())/2
            extra.append(lathe('band',[(rr*1.0,zz[0]),(rr*1.01,zz[1]),(rr*.99,zz[2])],mat('band',col=(.10,.07,.05),rough=.35),sy=yy/rr,cy=y0))
    if hair:
        hc=coords(hair);bm=bmesh.new();bm.from_mesh(hair.data)
        if hatz is not None:
            bmesh.ops.delete(bm,geom=[f for f in bm.faces if min(v.co.z for v in f.verts)>hatz+.004],context='FACES')
            for v in bm.verts:
                if v.co.z>hatz-.01:
                    dx,dy=v.co.x/(rx+.004),(v.co.y-cy)/(ry+.004);q=math.hypot(dx,dy)
                    if q>1:v.co.x/=q;v.co.y=cy+(v.co.y-cy)/q
        bm.to_mesh(hair.data);bm.free()
    if c['mo']:
        col,sz=c['mo'];lip=mid[(mid[:,2]<nose[2]-.012*s)&(mid[:,2]>nose[2]-.03*s)];y0=np.sort(lip[:,1])[0];z0=nose[2]-.0205*s;v=[];f=[];n=14;sg=22
        for j in range(sg+1):
            u=j/sg*2-1;a=abs(u);x=u*.036*s*sz;w=(.0072*(1-a**2.2)+.0012)*s*(1+.2*(sz-1));z=z0-.006*s*math.sin(a*2.2)+(.016*s*max(0,a-.6)**1.3*2.2)*(sz>1.1);
            near=hb[(np.abs(hb[:,0]-x)<.006)&(np.abs(hb[:,2]-z)<.008)];y=(near[:,1].min() if len(near) else y0)-.0018*s
            for i in range(n):q=i/n*2*math.pi;v.append((x,y-.6*w*math.cos(q),z+w*math.sin(q)))
        for j in range(sg):
            for i in range(n):f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
        me=bpy.data.meshes.new('mo');me.from_pydata(v,[],f);me.materials.append(mat('mo',col=col,rough=.75));me.shade_smooth();o=bpy.data.objects.new('mo',me);bpy.context.scene.collection.objects.link(o);extra.append(bind(o))
    # materials
    sk=glob.glob(f"{X}*/skins/{c['skin']}/*.mhmat")[0];st=mhm(sk);b.data.materials.clear();b.data.materials.append(mat('skin',rtex(st['diffusetexture'],None,id+'_skin',sz=2048),None,.52))
    for n,ty,o in parts:
        src=glob.glob(os.path.dirname(find(n))+'/*.mhmat') if ty!='Eyes' else [f"{X}f6606b/eyes/materials/{c['eye']}.mhmat"];t=mhm(src[0]) if src else {};dt=t.get('diffusetexture');nt=t.get('normalmaptexture');col=c['cl'].get(n) if n in c['cl'] else c['hc'] if ty in('Hair','Eyebrows') else c['hatc'] if n==c['hat'] else None
        if dt and not os.path.exists(dt):dt=None
        al=ty in('Hair','Eyebrows','Eyelashes','Eyes');o.data.materials.clear()
        full=n in('toigo_fisherman_sweater','toigo_long_full_skirt','aethelraed_unraed_cloche_hat','jujube_newsboy_cap','fedora01') or ty in('Hair','Eyebrows') or 'boots' in n or 'worksuit' in n
        if n in('toigo_long_full_skirt','aethelraed_unraed_cloche_hat'):dt=None # loud modern prints -> plain wool
        if nt and not os.path.exists(nt):nt=None
        tp=None if ty=='Teeth' else rtex(dt,col,f'{id}_{n}',2 if full else .55,rgba=al) if dt else None
        np_=rtex(nt,None,f'{n}_n') if nt else None
        m=mat(('eye' if ty=='Eyes' else 'cloth' if ty=='Clothes' and 'shoe' not in n and 'boots' not in n else ty.lower())+'_'+n,tp,np_,.12 if ty=='Eyes' else .45 if 'shoe' in n or 'boots' in n else .3 if ty=='Teeth' else .6 if ty=='Hair' else .88,al,None if tp and ty!='Teeth' else (tuple((x*.62+(.3*col[0]+.59*col[1]+.11*col[2])*.38)*.6 for x in col) if col else (.74,.70,.62) if ty=='Teeth' else (.6,.5,.4)));o.data.materials.append(m)
    for n,ty,o in parts:
        if ty=='Clothes' and (('sweater' in n or 't-shirt' in n) and 'male_worksuit01' in c['cl']):
            o.data.update()
            N=[v.normal.copy() for v in o.data.vertices]
            for v,nn in zip(o.data.vertices,N):
                if abs(v.co.x)<.17*s and v.co.z<hz*.79:v.co-=nn*.022*s
                elif 'sweater' in n:v.co+=nn*.012*s
        if n=='toigo_female_suit':
            bm=bmesh.new();bm.from_mesh(o.data);seen=set();kill=[]
            for v0 in bm.verts:
                if v0 in seen:continue
                st=[v0];cp=[];seen.add(v0)
                while st:
                    v=st.pop();cp.append(v)
                    for e in v.link_edges:
                        w=e.other_vert(v)
                        if w not in seen:seen.add(w);st.append(w)
                if max(v.co.z for v in cp)<.7*hz and min(v.co.z for v in cp)<.45*hz:kill+=cp
            bmesh.ops.delete(bm,geom=kill,context='VERTS');bm.to_mesh(o.data);bm.free()
            for v in o.data.vertices:
                w=min(1,max(0,(hz*.63-v.co.z)/(.09*hz)))
                if w>0 and abs(v.co.x)<.2*s:
                    q=Vector((v.co.x,v.co.y+.02,0));v.co+=q.normalized()*.05*s*w
    if 'toigo_long_full_skirt' in c['cl'] and 'toigo_fisherman_sweater' in c['cl']:
        zt=[coords(o)[:,2].max() for n,ty,o in parts if n=='toigo_long_full_skirt'][0]
        for n,ty,o in parts:
            if n=='toigo_fisherman_sweater':
                bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,zt-.012),plane_no=(0,0,1));bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<zt-.013 and abs(v.co.x)<.2*s],context='VERTS');bm.to_mesh(o.data);bm.free()
            if n=='toigo_long_full_skirt':
                for v in o.data.vertices:
                    w=max(0,1-(zt-v.co.z)/.05)
                    if w>0:q=Vector((v.co.x,v.co.y,0));v.co+=q.normalized()*.012*w
    if 'male_worksuit01' in c['cl']:
        for n,ty,o in parts:
            if 'sweater' in n or 't-shirt' in n:
                bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if abs(v.co.x)<.16*s and v.co.z<hz*.62],context='VERTS');bm.to_mesh(o.data);bm.free()
    # permanently remove masked (covered) body vertices
    for o in [b]+[p[2] for p in parts]:
        kill=set()
        for md in list(o.modifiers):
            if md.type=='MASK':
                g=o.vertex_groups.get(md.vertex_group)
                if g:
                    ins={v.index for v in o.data.vertices if any(q.group==g.index and q.weight>.01 for q in v.groups)};kill|=ins if md.invert_vertex_group else {v.index for v in o.data.vertices}-ins
                o.modifiers.remove(md)
            elif md.type=='SUBSURF':o.modifiers.remove(md)
        if o is b and c['hat'] in('top','helmet'):kill|={v.index for v in o.data.vertices if v.co.z>hatz+.028*s}
        if kill:
            bm=bmesh.new();bm.from_mesh(o.data);bm.verts.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.verts[i] for i in kill],context='VERTS');bm.to_mesh(o.data);bm.free()
        o.data.shade_smooth()
        if o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks:k.value=0
        names={x.name for x in rig.data.bones}
        for g in list(o.vertex_groups):
            if g.name not in names:o.vertex_groups.remove(g)
    objs=[rig,b]+[p[2] for p in parts]+extra;[print(id,o.name,len(o.data.vertices),bool(o.vertex_groups),[m.type for m in o.modifiers]) for o in objs[1:]]
    print(id,'height',hz,'nose',nose);bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{R}/out/{id}.glb',export_format='GLB',use_selection=True,export_morph=True,export_morph_normal=False,export_animations=False,export_image_format='AUTO',export_apply=False)
for i in sys.argv[1:]:build(i)
