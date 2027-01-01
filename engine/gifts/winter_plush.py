"""SLON's winter plush. Model, surfacing, rig, and seamless animation.
Run with bpy 4.5 LTS and NumPy. Frame numbers are 0-based.
"""
from pathlib import Path
import argparse, os, random, math
from math import sin, cos, pi, tau, radians, atan2, sqrt
from time import perf_counter

import bpy
import numpy as np
from mathutils import Vector, Quaternion, Matrix

parser=argparse.ArgumentParser()
parser.add_argument('--out',type=Path,required=True)
parser.add_argument('--frames',default='0')
parser.add_argument('--size',type=int,default=448)
parser.add_argument('--samples',type=int,default=10)
args=parser.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
V=Vector
ZERO=V((0,0,0))
WHITE=(1,1,1,1)
def color(hex):
    rgb=[int(hex[i:i+2],16)/255 for i in [0,2,4]]
    return tuple(((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in rgb)+(1.,)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=args.samples
sc.render.use_persistent_data=True
sc.cycles.use_denoising=True
sc.cycles.use_adaptive_sampling=False
sc.cycles.max_bounces=4
sc.cycles.diffuse_bounces=2
sc.cycles.glossy_bounces=2
sc.cycles.transparent_max_bounces=4
sc.cycles.sample_clamp_indirect=3.0
sc.render.threads_mode='FIXED'
sc.render.threads=int(os.getenv('NTHREADS','6'))
if os.getenv('METAL')=='1':
    prefs=bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type='METAL'
    prefs.refresh_devices()
    for dev in prefs.devices: dev.use=dev.type=='METAL'
    sc.cycles.device='GPU'
sc.render.resolution_x=args.size
sc.render.resolution_y=args.size
sc.render.resolution_percentage=100
sc.render.film_transparent=True
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.color_depth='8'
sc.render.image_settings.compression=38
sc.render.filter_size=1.35
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-.39
sc.world=bpy.data.worlds.new('Studio sky')
sc.world.use_nodes=True
env=sc.world.node_tree.nodes.get('Background')
env.inputs['Color'].default_value=(.82,.88,1,1)
env.inputs['Strength'].default_value=.285

def node(obj,parent,loc):
    sc.collection.objects.link(obj)
    if parent:obj.parent=parent
    obj.location=loc
    return obj

def group(name,parent=None,loc=ZERO):
    return node(bpy.data.objects.new(name,None),parent,loc)

def lookat(obj,target):
    obj.rotation_euler=(V(target)-obj.location).to_track_quat('-Z','Y').to_euler()

def light(name,position,power,size,rgb,target=(0,0,2.1)):
    data=bpy.data.lights.new(name,'AREA')
    data.shape='DISK'
    data.size=size
    data.energy=power
    data.color=rgb
    o=node(bpy.data.objects.new(name,data),None,position)
    lookat(o,target)
    o.visible_glossy=name=='Softbox'

bpy.ops.object.camera_add(location=(0,-16,3.60))
sc.camera=bpy.context.object
lookat(sc.camera,(0,0,2.287))
sc.camera.data.type='ORTHO'
sc.camera.data.ortho_scale=5.18
light('Softbox',(-4.2,-4.8,7.1),526,3.8,(1,.85,.77))
light('Cool fill',(3.7,-3.8,4.1),174,3.9,(.77,.86,1))
light('Ice rim',(3,2,5.6),690,3.1,(.58,.78,1))
light('Golden bounce',(-3,1,3.4),365,2.6,(1,.67,.40))
light('Front card',(-.4,-5,1.2),58,3.4,(1,.87,.82))

def material(name,tint,rough=.72,plush=0.,metal=0.,gloss=0.,glow=0.):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    g=m.node_tree
    bs=g.nodes.get('Principled BSDF')
    p=bs.inputs
    p['Base Color'].default_value=color(tint)
    p['Roughness'].default_value=rough
    p['Metallic'].default_value=metal
    p['Specular IOR Level'].default_value=.26 if plush else .48
    p['Coat Weight'].default_value=gloss
    p['Coat Roughness'].default_value=.13
    if glow:
        p['Emission Color'].default_value=color(tint)
        p['Emission Strength'].default_value=glow
    if plush:
        p['Sheen Weight'].default_value=plush
        p['Sheen Roughness'].default_value=.52
        p['Sheen Tint'].default_value=tuple(.78*x+.22 for x in color(tint))
        tc=g.nodes.new('ShaderNodeTexCoord')
        noise=g.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=108
        noise.inputs['Detail'].default_value=1.5
        noise.inputs['Roughness'].default_value=.65
        g.links.new(tc.outputs['Generated'],noise.inputs['Vector'])
        bump=g.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.32
        bump.inputs['Distance'].default_value=.009
        g.links.new(noise.outputs['Fac'],bump.inputs['Height'])
        g.links.new(bump.outputs[0],p['Normal'])
        ramp=g.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position=.22
        ramp.color_ramp.elements[1].position=.78
        for e,f in zip(ramp.color_ramp.elements,(.77,1.21)):
            e.color=tuple(v*f for v in color(tint)[:3])+(1,)
        g.links.new(noise.outputs['Fac'],ramp.inputs['Fac'])
        g.links.new(ramp.outputs[0],p['Base Color'])
    return m

wool=material('Cornflower velour','808ed5',.86,.33)
dark=material('Indigo suede','606fb8',.8,.29)
lightblue=material('Periwinkle','a6b6f4',.9,.26)
belly=material('Bluebell fleece','b4c5f6',.81,.32)
pink=material('Rose ears','fa97aa',.86,.33)
blush=material('Peach blush','ff8999',.82,.26)
paws=material('Paw prints','45518e',.86,.18)
thread=material('Blue thread','505b95',.76,.11)
sock=material('Scarlet wool','cc1231',.84,.32)
socklight=material('Poppy wool','ef2437',.81,.34)
wine=material('Wine thread','8b1029',.8,.16)
cream=material('Snow fleece','fff1d7',.85,.46)
cotton=material('Pearl thread','ffdfa7',.64,.18)
green=material('Holly','087351',.65,.24)
leaf=material('Mint holly','1e9e6d',.65,.24)
berry=material('Candy berry','eb0b25',.27,0,0,.2)
gold=material('Honey gold','ffad21',.29,0,.46,.15,.07)
amber=material('Amber','ae4f0e',.38,0,.25)
black=material('Glass beads','110a20',.178,0,.08,.17)
lid=material('Eyelids','30203c',.75)
mouth=material('Smile','481637',.8)
tongue=material('Tongue','ff627c',.75)
shine=material('Catchlight','fff9ec',.29,0,0,0,1.3)

def mesh(name,verts,faces,mat,parent,loc=ZERO):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    if mat:data.materials.append(mat)
    data.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
    return node(bpy.data.objects.new(name,data),parent,loc)

def ell(name,parent,ctr,r,mat,seg=40,n=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=n)
    o=bpy.context.object
    o.name=name
    o.parent=parent
    o.location=ctr
    o.scale=r
    o.data.materials.append(mat)
    o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),dtype=bool))
    return o

def pipe(name,parent,pts,width,mat,closed=False):
    data=bpy.data.curves.new(name,'CURVE')
    data.dimensions='3D'
    data.bevel_depth=width
    data.bevel_resolution=3
    data.use_fill_caps=True
    o=node(bpy.data.objects.new(name,data),parent,ZERO)
    data.materials.append(mat)
    paths=pts if isinstance(pts[0][0],(Vector,list,tuple)) else [pts]
    for path in paths:
        sp=data.splines.new('POLY')
        sp.points.add(len(path)-1)
        for p,q in zip(sp.points,path):p.co=(*q,1.)
        sp.use_cyclic_u=closed
    return o

def dashed(name,parent,fn,count,mat=thread,w=.011):
    return pipe(name,parent,[[fn((i+t)/count) for t in (0,.26,.54)] for i in range(count)],w,mat)

def quads(rows,cols,flip=False):
    out=[]
    for i in range(rows-1):
        for j in range(cols):
            k=i*cols+j
            n=i*cols+(j+1)%cols
            face=(k,n,n+cols,k+cols)
            out.append(face[::-1] if flip else face)
    return out

def catmull(seq,count,loop=False):
    a=np.array(seq,float)
    n=len(a)
    out=[]
    for i in range(n if loop else n-1):
        p,q,r,s=[a[j%n if loop else min(max(j,0),n-1)] for j in (i-1,i,i+1,i+2)]
        for t in np.arange(count)/count:
            out.append(.5*(2*q+(-p+r)*t+(2*p-5*q+4*r-s)*t*t+(-p+3*q-3*r+s)*t*t*t))
    if not loop:out.append(a[-1])
    return np.array(out)

def lathe(name,parent,rings,mat,steps=64):
    pts=[]
    for cx,cy,z,rx,ry,angle in rings:
        ca,sa=cos(angle),sin(angle)
        for a in np.arange(steps)*tau/steps:
            pts.append((cx+rx*cos(a)*ca,cy+ry*sin(a),z-rx*cos(a)*sa))
    return mesh(name,pts,quads(len(rings),steps),mat,parent)

def ring(name,parent,ctr,rx,ry,th,tz,mat,warp=0,ruff=0,detail=96):
    x,y,z=ctr
    verts=[]
    for a in np.arange(detail+1)*tau/detail:
        factor=1+ruff*(.46*cos(23*a)+.34*sin(29*a)+.2*sin(34*a))
        for b in np.arange(20)*tau/20:
            verts.append((x+(rx+th*cos(b)*factor)*cos(a),y+(ry+th*cos(b)*factor)*sin(a),
                          z+tz*sin(b)*factor+warp*sin(a)))
    return mesh(name,verts,quads(detail+1,20,True),mat,parent)

def star(name,parent,centre,radius,mat,points=5,rounding=.018):
    pts=[]
    for y in (-.032,.032):
        for i in range(2*points):
            r=radius*(.54 if i%2 else 1)
            a=i*pi/points
            pts.append((r*sin(a),y,r*cos(a)))
    n=2*points
    faces=quads(2,n)+[tuple(reversed(range(n))),tuple(range(n,2*n))]
    o=mesh(name,pts,faces,mat,parent,centre)
    for face in o.data.polygons:face.use_smooth=False
    bev=o.modifiers.new('Rolled edge','BEVEL')
    bev.width=rounding
    bev.segments=4
    bev.limit_method='NONE'
    return o
# All joints are local to the base of their respective parts.
root=group('Plush')
body=group('Body',root)
head=group('Head',body,(0,-.10,2.38))
ell('Body shell',body,(0,.02,1.03),(.97,.78,1.03),dark,64,40)
ell('Belly',body,(0,-.50,.97),(.60,.33,.72),belly,52,36)
dashed('Belly seam',body,lambda t:(0,-.5-.333*cos(t*2.35-1.21),.97+.72*sin(t*2.35-1.21)),12,w=.010)
ell('Round head',head,ZERO,(1.18,.97,1.06),wool,80,56)
def front(x,z):
    return -.97*sqrt(max(.001,1-(x/1.18)**2-(z/1.06)**2))
def temple(t,sign):
    z=.76-t*.66
    x=sign*(.55-.05*t)
    return (x,front(x,z),z)
dashed('Forehead stitches',head,lambda t:(0,front(0,.84-t*.81)-.002,.84-t*.81),8,w=.012)
arms,feet,ears,eyes,lids=[],[],[],[],[]
for side in [-1,1]:
    def X(x,y,z):
        return (side*x,y,z)
    ear=group('Ear root',head,X(.81,.125,.25));ears.append(ear)
    earshape=catmull([(-.18,.16),(.05,.46),(.37,.56),(.73,.48),(1.05,.23),(1.27,-.17),
        (1.32,-.57),(1.22,-.81),(1.06,-.88),(.98,-.84),(.94,-.96),(.79,-1.10),
        (.57,-1.12),(.35,-.99),(.20,-.68),(.07,-.44),(-.13,-.25)],6,True)
    towards=np.array((.55,-.25))
    verts=[]
    profile=[(.001,-.268),(.22,-.265),(.45,-.26),(.60,-.245),(.668,-.223),(.69,-.207),
        (.70,-.210),(.73,-.234),(.80,-.248),(.89,-.218),(.95,-.165),(.99,-.10),(1.,-.029),
        (.988,.038),(.951,.098),(.88,.16),(.75,.20),(.55,.213),(.32,.23),(.001,.236)]
    for s,y in profile:
        for x,z in towards+(earshape-towards)*s:
            verts.append(X(x,y-.11*x*x+.115*z+.03*cos(5*x+z),z))
    count=len(earshape)
    earMesh=mesh('Double lobed ear',verts,quads(len(profile),count,side<0),wool,ear)
    earMesh.data.materials.append(pink)
    earMesh.data.materials.append(dark)
    for face in earMesh.data.polygons:
        face.material_index=1 if face.index<5*count else (2 if 5*count<=face.index<6*count else 0)
    sub=earMesh.modifiers.new('Plush seams','SUBSURF')
    sub.levels=sub.render_levels=1
    dashed('Temple stitch',head,lambda t:temple(t,side),7,w=.009)
    # Obsidian buttons with two catchlights and a small embroidered lash.
    eye=group('Lashes',head,X(.514,front(.514,.09)-.032,.09));eyes.append(eye)
    eye.rotation_euler[2]=side*.185
    ell('Button',eye,ZERO,(.150,.106,.183),black,48,30)
    ell('Window reflection',eye,(-.038,-.100,.069),(.039,.014,.035),shine,20,12)
    ell('Pin reflection',eye,(.049,-.100,-.018),(.019,.011,.019),shine,16,10)
    crescent=group('Happy eyes',head,eye.location);lids.append(crescent)
    crescent.rotation_euler[2]=side*.36
    pipe('Closed eye',crescent,[(.134*t,-.029,.064-.094*t*t) for t in np.linspace(-1,1,18)],.024,lid)
    for off in (-1,1):ell('Closed corner',crescent,(off*.134,-.029,-.03),(.024,)*3,lid,12,8)
    cheek=group('Rosy cheek',head,X(.751,front(.751,-.199),-.199))
    cheek.rotation_euler=(.315,0,side*.634)
    ell('Blush patch',cheek,(0,-.002,0),(.177,.037,.103),blush,36,22)
    for i in [-1,0,1]:
        ell('Freckle',cheek,(i*.064,-.041,-.003 if i else .027),(.018,.007,.016),pink,12,8)
    arm=group('Flipper shoulder',body,X(.696,-.283,1.426));arms.append(arm)
    ell('Arm',arm,(0,0,-.44),(.269,.276,.675),wool,48,32)
    ell('Knuckle',arm,(0,-.028,-.898),(.271,.302,.288),wool)
    dashed('Arm seam',arm,lambda t:X(.173,-.207,-.272-.353*t),5,w=.009)
    for i in [-1,0,1]:
        t=ell('Fingertip',arm,(i*.117,-.206+.033*abs(i),-1.10+.023*abs(i)),(.06,.046,.069),lightblue,20,12)
        t.rotation_euler[0]=.86
    leg=group('Leg joint',root,X(.59,-.085,.675));feet.append(leg)
    thigh=ell('Haunch',leg,X(.31,-.23,-.09),(.61,.43,.43),dark)
    thigh.rotation_euler=(0,.06*side,-.58*side)
    toe=group('Sole joint',leg,X(.56,-.58,-.135))
    toe.rotation_euler=(.12,.25*side,.2*side)
    ell('Foot',toe,ZERO,(.49,.451,.535),wool,48,32)
    ell('Light sole',toe,(0,-.303,-.005),(.414,.206,.466),lightblue)
    pad=ell('Pad',toe,(0,-.497,-.134),(.207,.052,.164),paws)
    pad.rotation_euler.x=.2
    for i in [-1,0,1]:
        digit=ell('Toe print',toe,(.211*i,-.454-.013*(1-abs(i)),.228-.107*abs(i)),(.086,.048,.118),paws,24,16)
        digit.rotation_euler=(-.32,-.28*i,.28*i)

# Both lips follow the curved cheek surface as the trunk uncovers the smile.
N=40
def lips(name,mat):
    faces=[(2*i+1,2*i+3,2*i+2,2*i) for i in range(N)]
    return mesh(name,[(0,0,0)]*(2*N+2),faces,mat,head)
grin=lips('Smile',mouth)
pink_tip=lips('Little tongue',tongue)
corners=[ell('Dimple',head,ZERO,(.023,)*3,mouth,18,12) for _ in [-1,1]]
def position_smile(k):
    for stripe,obj in enumerate((grin,pink_tip)):
        pts=[]
        obj.hide_render=bool(stripe and k<.01)
        for t in np.linspace(-1,1,N+1):
            t=float(t)
            width=.501-.123*k
            x=t*width*(.58 if stripe else 1)-.087*k
            u=t*(.58 if stripe else 1)
            bottom=-.508-.184*k+(.201+.037*k)*u**2
            top=bottom+(.095+.099*k)*(1-u*u)
            if stripe:top=bottom+.083*k*(1.-t*t)
            for z in [top,bottom]:pts.append((x,front(x,z)-.025-stripe*.011,z))
        obj.data.vertices.foreach_set('co',np.array(pts,np.float32).reshape(-1))
        obj.data.update()
        if not stripe:corners[0].location=pts[0];corners[1].location=pts[-1]

# Knit scarf and a star clasp.
ring('Scarf lower roll',body,(0,0,1.366),.838,.703,.136,.14,sock,.085)
ring('Piping',body,(0,0,1.416),.863,.731,.131,.038,cream,.08)
ring('Scarf upper roll',body,(0,0,1.495),.844,.723,.158,.138,socklight,.07)
tail=group('Ribbon',body,(.602,-.692,1.315))
tail.rotation_euler[1]=-.326
ell('Scarf end',tail,(0,0,-.35),(.166,.093,.525),socklight)
for z in (-.58,-.665):
    ell('Stripe',tail,(0,-.008,z),(.15,.082,.043),cream,30,18)
for dx in range(-2,3):
    ell('Fringe',tail,(dx*.048,0,-.827+.021*abs(dx)),(.025,.051,.092),cream,16,10)
ell('Knot',body,(.688,-.732,1.317),(.235,.158,.206),sock)
star('Star clasp',body,(.688,-.925,1.322),.199,gold,rounding=.027)
star('Star embossing',body,(.688,-.947,1.322),.143,material('Warm gilding','ffd951',.28,0,.32,.24,.31),rounding=.016)

# Bent Santa cap with a separate weighted tip and a hand-rolled brim.
hat=group('Santa hat',head,(0,.02,.57))
sleeve=lathe('Cap',hat,catmull([
    (0,0,-.08,.956,.784,0),(.004,.01,.097,.955,.805,.015),(.055,.014,.338,.886,.735,.095),
    (.136,.022,.549,.769,.654,.208),(.272,.034,.722,.63,.54,.394),
    (.446,.04,.83,.492,.416,.76),(.677,.027,.875,.377,.32,1.3),(.898,-.013,.813,.296,.26,1.90),
    (1.078,-.07,.675,.221,.208,2.38),(1.182,-.132,.491,.143,.147,2.73),
    (1.221,-.165,.344,.074,.09,2.99),(1.207,-.17,.23,.012,.019,3.35)
],5),socklight)
ring('Snow cuff',hat,(0,-.03,.026),.98,.819,.159,.196,cream,.008,.064,160)
# Rib knit follows the round edge. Snowflakes are sewn onto the cap
# using the cap's actual depth, even where it folds over itself.
loops=[]
for a in np.arange(72)*tau/72:
    loops.append([((.98+.166*cos(v))*cos(a+.018*sin(v)), -.03+(.819+.165*cos(v))*sin(a+.018*sin(v)),
                   .026+.196*sin(v)+.008*sin(a)) for v in np.linspace(-1.11,1.23,10)])
pipe('Rib knit',hat,loops,.017,cream)
def flake_lines(size):
    for k in range(6):
        a=k*pi/3
        v=V((sin(a),0,cos(a)))
        w=V((cos(a),0,-sin(a)))
        yield (ZERO,v*size)
        for side in (-1,1):
            yield (v*(size*.55),(v*.792+side*w*.216)*size)
def embroider(cx,cz,size,tilt):
    q=Quaternion((0,1,0),tilt)
    def project(p):
        x,z=cx+p.x,cz+p.z
        ok,hit,normal,idx=sleeve.ray_cast(V((x,-2,z)),V((0,1,0)))
        assert ok
        return (x,hit.y-.008,z)
    paths=[[project(q@a.lerp(b,float(t))) for t in (0,.25,.5,.75,1)] for a,b in flake_lines(size)]
    pipe('Embroidered snowflake',hat,paths,.015,cream)
bpy.context.view_layer.update()
embroider(.211,.538,.219,.12)
def holly_stitch():
    for x,z in [(-.21,.39),(-.14,.695),(.68,.46),(.553,.684),(.396,.915),(-.466,.527)]:
        hit,pt,_,_=sleeve.ray_cast(V((x,-2,z)),V((0,1,0)))
        if hit:ell('Tiny knot',hat,pt,(.023,)*3,cotton,14,10)
holly_stitch()
def leaf_shape(name,side,roll,mat):
    shaft=group(name,hat,(-.695,-.763,.093))
    shaft.rotation_euler=(.1,roll,side*.26)
    outline=[(0,0),(-.116,.074),(-.079,.145),(-.131,.222),(-.085,.249),(0,.372),(.082,.249),(.135,.207),(.080,.148),(.107,.058)]
    p=[(x,-.052,z) for x,z in outline]+[(0,-.101,.15)]
    n=len(p)-1
    o=mesh('Leaf',p,[(n,(i+1)%n,i) for i in range(n)],mat,shaft)
    solid=o.modifiers.new('Felt','SOLIDIFY')
    solid.thickness=.032
    bev=o.modifiers.new('Leaf piping','BEVEL')
    bev.width=.016
    bev.segments=3
    pipe('Vein',shaft,[(0,-.099,.042),(0,-.112,.17),(0,-.086,.283)],.008,leaf)
leaf_shape('Holly sprig',-1,-1.33,green)
leaf_shape('Holly sprig',1,.29,green)
leaf_shape('Holly sprig',-1,-.46,leaf)
for x,z,d in [(-.755,.09,.078),(-.621,.11,.08),(-.67,.008,.085)]:
    ell('Berry',hat,(x,-.862,z),(d,d,d),berry,24,16)
pom=group('Bobble',hat,(1.239,-.251,.427))
ell('Pom pom',pom,(0,0,-.265),(.276,.268,.27),cream,48,30)
rng=random.Random(736)
for i in range(88):
    h=rng.uniform(-1,1);a=rng.random()*tau
    f=sqrt(1-h*h)
    r=rng.uniform(.045,.075)
    ell('Puff',pom,(.228*f*cos(a),.228*f*sin(a),-.265+.228*h),(r,)*3,cream,12,8)
# Parallel transport frames keep the rolled trunk and stitch line stable as
# it changes direction. All silhouette changes come from 3D geometry.
SPOKES=44
def trunk_path(lift,sway):
    down=np.array([(0,-.713,-.259,.355),(0,-.969,-.286,.391),
        (.011,-1.112,-.410,.343),(.022,-1.174,-.602,.293),
        (.063,-1.197,-.786,.246),(.115,-1.214,-.907,.205),
        (.145,-1.261,-.967,.186),(.185,-1.348,-.947,.171),(.206,-1.413,-.899,.165)])
    up=np.array([(0,-.726,-.145,.304),(.027,-.96,-.164,.314),
        (.197,-1.136,-.218,.256),(.463,-1.21,-.26,.181),
        (.698,-1.27,-.239,.153),(.914,-1.29,-.11,.144),
        (1.032,-1.31,.107,.136),(1.101,-1.355,.288,.144),(1.112,-1.426,.4,.163)])
    wave=np.linspace(0,1,len(down))**1.8
    down[:,0]+=wave*sway
    up[:,0]+=wave*sway*.44
    up[:,2]-=wave*sway*.44
    path=down+(up-down)*lift
    path[:,1]-=wave*(.31*sin(lift*pi))
    path[:,0]+=wave*(.22*sin(lift*pi))
    return catmull(path,6)

def sweep(path):
    axis=V((1.,0.,0.))
    frames=[]
    for i,point in enumerate(path):
        centre=V(point[:3])
        tangent=V(path[min(i+1,len(path)-1),:3]-path[max(i-1,0),:3]).normalized()
        axis=(axis-axis.dot(tangent)*tangent).normalized()
        frames.append((centre,axis,tangent.cross(axis),tangent,float(point[3])))
    return frames

def trunk_geo(frames):
    pts=[]
    for cen,x,y,t,r in frames:
        for i in range(SPOKES):
            a=tau*i/SPOKES
            pts.append(cen+r*(x*cos(a)+y*sin(a)))
    for dz,k in ((.035,.94),(.053,.8),(.061,.55),(.066,.25),(.067,.001)):
        for i in range(SPOKES):
            a=tau*i/SPOKES
            pts.append(cen+t*dz+k*r*(x*cos(a)+y*sin(a)))
    return pts

frames=sweep(trunk_path(0,0))
nose=mesh('Trunk',trunk_geo(frames),quads(len(frames)+5,SPOKES),wool,head)
nose.data.materials.append(lightblue)
for f in nose.data.polygons:
    if f.index//SPOKES>=len(frames)-1:f.material_index=1
snout=group('Nose tip',head)
for side in [-1,1]:
    ell('Nostril',snout,(side*.065,0,.063),(.038,.054,.010),paws,24,16)
stitches=pipe('Trunk thread',head,[[(0,0,0)]*4 for i in range(9)],.012,thread)
folds=pipe('Wrinkles',head,[[(0,0,0)]*15 for i in range(3)],.009,dark)
def position_trunk(lift,sway):
    frames=sweep(trunk_path(lift,sway))
    v=trunk_geo(frames)
    nose.data.vertices.foreach_set('co',np.array(v,np.float32).reshape(-1))
    nose.data.update()
    cen,x,y,t,r=frames[-1]
    snout.location=cen
    snout.rotation_mode='QUATERNION'

    snout.rotation_quaternion=Matrix((x,y,t)).transposed().to_quaternion()
    for i,line in enumerate(stitches.data.splines):
        for j,pt in enumerate(line.points):
            c,ax,ay,_,r=frames[min(48,3+i*5+j)]
            pt.co=(*(c+ay*r),1)
    for i,line in enumerate(folds.data.splines):
        c,ax,ay,_,r=frames[14+i*8]
        for j,pt in enumerate(line.points):
            t=.69*(j/7-1)
            pt.co=(*(c+r*(cos(t)*ay+sin(t)*ax)),1)
# A contact shadow without an opaque ground, also visible on a light theme.
def contact(name,x,y,width,depth,opacity):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    g=mat.node_tree
    g.nodes.clear()
    link=g.links.new
    def new(s):return g.nodes.new('ShaderNode'+s)
    tc=new('TexCoord')
    dist=new('VectorMath');dist.operation='DISTANCE'
    dist.inputs[1].default_value=(.5,.5,0.)
    link(tc.outputs['UV'],dist.inputs[0])
    falloff=new('ValToRGB')
    ramp=falloff.color_ramp
    ramp.elements[0].color=(.011,.016,.047,1)
    ramp.elements[1].color=(1,1,1,1)
    ramp.elements[1].position=.5
    ramp.interpolation='EASE'
    link(dist.outputs['Value'],falloff.inputs[0])
    shade=new('MixRGB');shade.inputs[1].default_value=WHITE
    link(falloff.outputs['Color'],shade.inputs[2])
    transparent=new('BsdfTransparent')
    link(shade.outputs[0],transparent.inputs[0])
    link(transparent.outputs[0],new('OutputMaterial').inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=2,location=(x,y,.0))
    plane=bpy.context.object
    plane.name=name
    plane.scale=(width,depth,1)
    plane.data.materials.append(mat)
    plane.visible_shadow=False
    plane.visible_diffuse=False
    plane.visible_glossy=False
    return (shade.inputs[0],opacity)
shadows=[contact('Soft shadow',0,-.518,2.17,1.82,.262)]
for offset in [-1,1]:
    shadows.append(contact('Foot shadow',offset*1.12,-.675,.698,1.075,.292))

# A small puff of snow follows a ballistic arc from the lifted trunk.
sun=material('Starlight','ffbc2b',.26,.0,.22,.21,.56)
ice=material('Glacier','b3e8ff',.31,.0,0,.12,.43)
def sparkle(name,mat):
    pts=[]
    for i in range(8):
        r=1 if i%2==0 else .30
        pts.append((.78*r*sin(i*pi/4),0,r*cos(i*pi/4)))
    pts.extend([(0,-.32,0),(0,.31,0)])
    return mesh(name,pts,[(8,(i+1)%8,i) for i in range(8)]+[(9,i,(i+1)%8) for i in range(8)],mat,None)

burst=[]
for i in range(13):
    radius=rng.uniform(.025,.037)
    if i in (0,6):
        o=star('Wish',None,ZERO,.129,sun,rounding=.012)
    elif i in (1,9):
        o=pipe('Snowflake',None,list(flake_lines(.137)),.014,ice)
    elif i in (5,8,11):
        o=sparkle('Frost',shine if i!=5 else sun)
    else:o=ell('Snow',None,ZERO,(radius,)*3,ice if i%3 else cream,16,10)
    xf=[.75,.41,.75,.19,.48,1.09,.24,.92,.69,1.06,.84,.35,.52][i]
    speed=[3.04,2.4,1.99,2.98,2.18,2.42,2.71,2.89,2.23,2.1,2.69,2.42,3.11][i]
    burst.append((o,1.236+i*.057,xf,speed,o.scale.copy(),i))
winks=[(sparkle('Golden light',sun),x,z,h,b) for x,z,h,b in [
        (-1.84,3.39,.141,.56),(-1.59,3.62,.069,.72),(-1.32,3.94,.104,3.74),
        (-1.64,3.68,.076,3.95),(1.85,3.20,.125,4.32),(-1.97,.70,.079,2.24)]]
def position_sparkles(t):
    for o,x,z,h,b in winks:
        o.location=(x,-.4,z+.08*sin((t-b)*4))
        o.rotation_euler[1]=.26*sin((t-b)*4)
        pulse=arch(t,b-.47,b+.47)
        o.hide_render=pulse<.02
        o.scale=(pulse*h,)*3
    for o,start,x,v,sz,k in burst:
        dt=t-start
        o.hide_render=dt<=0 or dt>=1.048
        if o.hide_render:continue
        origin_z=2.68+.289*arch(start,.87,1.63)-.052*arch(start,1.48,1.99)
        o.location=(1.049+.054*sin(start*5.61)+(x+.264)*dt,-1.78+dt*.11,origin_z+v*dt-2.005*dt*dt)
        o.rotation_euler=(.18*sin(k+dt*2),k+dt*(2.45 if k%2 else -1.68),.34*cos(k+dt*4))
        fade=smooth(dt/.146)*smooth((1.048-dt)/.38)
        o.scale=sz*fade*(.088 if k in (5,8,11) else 1)

LENGTH=168
def smooth(t):
    x=max(0,min(1,t))
    return x*x*(3-2*x)
def pulse(t,a,b,c,d):
    return smooth((t-a)/(b-a))*smooth((d-t)/(d-c))
def arch(t,start,end):
    return sin(pi*max(0,min(1,(t-start)/(end-start))))**2
def pose(phase):
    u=tau*phase
    t=phase*5.6
    breathe=cos(u*2)
    wave=pulse(t,.47,1.31,2.235,2.94)
    curl=pulse(t,.70,1.41,2.22,3.21)
    spring=arch(t,.86,1.69)
    bend=arch(t,.37,1.08)+.61*arch(t,1.43,1.96)
    reach=pulse(t,2.84,3.43,4.46,4.98)
    hat_hop=arch(t,1.05,1.92)
    jump=.168*spring
    root.location.z=.017+jump
    for strength,val in shadows:strength.default_value=val*(1-.66*spring)
    body.scale=(1+.024*bend,1+.019*bend,1-.054*bend+.008*breathe+.026*spring)
    head.location.z=2.38+.015*breathe-.033*bend
    head.rotation_euler=(.035*bend+.068*curl,-.054*cos(u)-.1*wave+.082*reach,.046*sin(u)-.06*wave+.064*reach)
    blink=1-max(arch(t,.524,.724),pulse(t,1.56,1.672,1.833,1.96),arch(t,3.024,3.214),arch(t,4.66,4.883))
    for k,side in enumerate([-1,1]):
        eyes[k].scale.z=max(.001,blink)
        for obj in eyes[k].children:obj.hide_render=blink<.32
        for obj in lids[k].children:obj.hide_render=blink>=.32
        lids[k].scale.z=.6+(1-blink)*.4
        flap=cos(u*3+.32*side)
        ears[k].rotation_euler=(.042*flap,side*(-.02-.09*wave+.034*flap),side*(.045*sin(u*3)+.19*wave))
        hi=wave if side<0 else reach
        flick=sin(2*pi*(t-1.10)*2.22) if side<0 else sin(2*pi*(t-3.4)*2.55)
        arms[k].rotation_euler=(-.564-.24*hi,-side*(.804+.024*sin(u*3)+hi*(1.268+.287*flick)),side*.035*flap)
        feet[k].location.z=.675+.135*(.5+.5*side*sin(u*5))*(wave+reach)
        feet[k].rotation_euler=(.028*flap-.197*spring+side*.219*sin(u*5)*(wave+reach),-.032*side-.106*sin(u*5)*(wave+reach),side*.057*sin(u*2))
    tail.rotation_euler=(.069*spring,-.32+.045*sin(u*3)-.22*arch(t,1.17,1.82),-.03)
    hat.location.z=.61+.271*hat_hop-.031*arch(t,1.77,2.03)
    hat.rotation_euler=(-.075-.024*sin(u*2),-.128+.198*hat_hop+.031*wave,-.07)
    pom.rotation_euler=(.073*sin(u*3),-.19*sin(4*u)*hat_hop-.101*sin(u*3+.25),.02)
    position_trunk(curl,.137*sin(u*3)+.061*sin(u*5))
    position_smile(curl)
    position_sparkles(t)

def selection(seq):
    for tok in seq.split(','):
        if ':' in tok:yield from range(*map(int,tok.split(':')))
        else:yield int(tok)

for i in selection(args.frames):
    start=perf_counter()
    pose((i%LENGTH)/LENGTH)
    sc.render.filepath=str(args.out/f'{i:04d}.png')
    bpy.ops.render.render(write_still=True)
    print(f'Frame {i} took {perf_counter()-start:.3f}s',flush=True)
