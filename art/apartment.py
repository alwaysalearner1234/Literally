import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from studio import *
import mathutils, bmesh
from math import tau,sqrt
from random import uniform as r, choice as pick
from mathutils import Matrix
out=root/'public/home'
out.mkdir(parents=True,exist_ok=True)
sc=scene
sc.cycles.max_bounces=6
sc.cycles.transparent_max_bounces=7
sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.24
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=.17
sc.render.image_settings.file_format='WEBP'
sc.render.image_settings.quality=93
def render(name,w,h,samples=20):
    sc.render.resolution_x=w;sc.render.resolution_y=h
    sc.render.resolution_percentage=100;sc.cycles.samples=samples
    sc.render.filepath=str(out/(name+'.webp'))
    print('Rendering',name,len(sc.objects),flush=True)
    b.ops.render.render(write_still=True)
cache={}
def primitive(k,x,y,z,w,d,h,c,rot=None,be=0):
    key=(k,w,d,h,mat(c).name,be)
    if key not in cache:
        mesh=b.data.meshes.new(k)
        bm=bmesh.new()
        if k=='cube':bmesh.ops.create_cube(bm,size=1)
        elif k=='sphere':bmesh.ops.create_uvsphere(bm,u_segments=40,v_segments=24,radius=1)
        elif k=='cylinder':bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=52,radius1=1,radius2=1,depth=1)
        bm.to_mesh(mesh);bm.free()
        mesh.transform(Matrix.Diagonal((w,d,h,1)))
        if k!='cube':
            for p in mesh.polygons:p.use_smooth=len(p.vertices)<5
        mesh.materials.append(mat(c));cache[key]=mesh
    o=b.data.objects.new(k,cache[key]);sc.collection.objects.link(o);o.location=(x,y,z)
    if rot:o.rotation_euler=rot
    if be:
        md=o.modifiers.new('Roundover','BEVEL');md.width=be;md.segments=3;md.harden_normals=True
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def B(x,y,z,w,d,h,c,e=.009,rot=None):return primitive('cube',x,y,z,w,d,h,c,rot,min(e,h*.49,d*.49,w*.49))
def S(x,y,z,w,d,h,c,rot=None):return primitive('sphere',x,y,z,w,d,h,c,rot)
def C(x,y,z,w,h,c,e=.009,rot=None):return primitive('cylinder',x,y,z,w,w,h,c,rot,min(e,h*.47))
def textured(h,d,freq,rough=.64,depth=.005,stretch=1):
    m=mat(h,rough);t=m.node_tree;nodes=t.nodes
    p=nodes.get('Principled BSDF')
    v=nodes.new('ShaderNodeTexCoord')
    q=nodes.new('ShaderNodeVectorMath');q.operation='MULTIPLY';q.inputs[1].default_value=(1,stretch,1)
    t.links.new(v.outputs['Object'],q.inputs[0])
    no=nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=freq;no.inputs['Detail'].default_value=4
    t.links.new(q.outputs[0],no.inputs[0])
    ramp=nodes.new('ShaderNodeValToRGB')
    for i,col in enumerate([d,h]):
        ramp.color_ramp.elements[i].color=color(col);ramp.color_ramp.elements[i].position=.23+.54*i
    t.links.new(no.outputs['Fac'],ramp.inputs[0]);t.links.new(ramp.outputs[0],p.inputs[0])
    bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.27;bump.inputs['Distance'].default_value=depth
    t.links.new(no.outputs['Fac'],bump.inputs['Height']);t.links.new(bump.outputs[0],p.inputs['Normal'])
    return m
oak=textured('C89158','754020',2.93,.44,.003,14)
walnut=textured('895333','3B2018',3.5,.47,.003,14)
warm=textured('FFE1B6','D6A474',3,.5,.003,9)
wall=textured('E5DDCA','B4A28B',13,.83,.004)
brass=mat('DA9758',.28,.77)
carbon=mat('302C28',.35,.55)
pottery=mat('E6D6B9',.24)
fern=textured('41634D','253F34',57,.84,.005)
rust=textured('BF5632','81291B',80,.87,.005)
sand=textured('F6E9CD','C3AD8D',74,.87,.004)
lampglass=mat('FFD5A6',.28,0,1.48)
lightbulb=mat('FFCE85',.36,0,5)
black='222621'
leaf=['446C37','628636','285133','94A951','335D2B']
sunflower='DB9B40'
def point(x,y,z,power,radius=.21):
    a=b.data.lights.new('Warm bulb','POINT');a.energy=power;a.color=(1,.55,.21);a.shadow_soft_size=radius
    o=b.data.objects.new('Warm bulb',a);sc.collection.objects.link(o);o.location=(x,y,z)
def plant(x,y,z,s=.6,c=pottery):
    C(x,y,z+.184*s,.208*s,.368*s,c,.032*s);C(x,y,z+.34*s,.222*s,.05*s,c)
    C(x,y,z+.371*s,.188*s,.016*s,walnut)
    for j in range(17):
        t=2.4*j;a=r(.27,1.27)
        p=Vector((x,y,z+.365*s))
        v=Vector((sin(a)*cos(t),sin(a)*sin(t),cos(a)))*s*r(.47,.94)
        line([p,p+v*.43+Vector((0,0,.04*s)),p+v*.64],'415C23',s*.006)
        S(*(p+v*.81),.11*s,.026*s,.231*s,pick(leaf),(0,a+.21,t))
def mug(x,y,z,s,c=pottery):
    C(x,y,z+.153*s,.153*s,.306*s,c,.026*s)
    tor(x,y,z+.301*s,.144*s,.011*s,c)
    C(x,y,z+.305*s,.133*s,.006*s,'361A0C')
    line([(x+.118*s,y,z+.255*s),(x+.29*s,y,z+.237*s),(x+.256*s,y,z+.117*s),(x+.126*s,y,z+.072*s)],c,.021*s)
def book(x,y,z,w,d,h,c,a=0):
    B(x,y,z+h/2,w,d,h,sand,.007,(0,0,a))
    for i in (0,1):B(x,y,z+h*i,w+.014,d+.014,.009,c,.003,(0,0,a))
    B(x-w/2*cos(a),y-w/2*sin(a),z+h/2,.019,d+.01,h,c,.008,(0,0,a))
def pillow(x,y,z,w,h,c,a):
    B(x,y,z,w,.274,h,c,.134,(-.24,a,0))
    for j in [-1,1]:
        line([(x+j*w*.43,y-.012,z-h*.41),(x+j*w*.499,y-.01,z),(x+j*w*.43,y+.06,z+h*.41)],c,.009)
def frame(x,z,w,h,c,y=3.2):
    B(x,y,z,w,.09,h,walnut)
    B(x,y-.051,z,w-.054,.022,h-.054,cream)
    B(x,y-.064,z,w*.81,.012,h*.82,c)
    C(x+.114*w,y-.08,z+h*.087,w*.177,.012,'E7A550',.002,front)
    for i in range(3):
        S(x+(.12-i*.12)*w,y-.096-i*.012,z-(.13+.076*i)*h,.285*w,.011,.114*h,['A76040','93533C','243E36'][i],(0,.3*(-1)**i,0))
def fixture(x,y,z):
    line([(x,y,4),(x,y,z)],carbon,.012)
    C(x,y,z+.13,.065,.179,brass)
    cyl(x,y,z,.352,.218,'355448',.026,r2=.127)
    C(x,y,z-.107,.32,.021,lampglass)
    point(x,y,z-.24,18)
def window(x,w):
    # Banks of mullioned windows, staggered foliage and sun beyond.
    B(x,3.39,.397,w,.31,.835,wall)
    B(x,3.21,.816,w+.22,.41,.093,warm)
    for f in [-.5,-.167,.167,.5]:
        B(x+f*w,3.365,2.204,.076,.2,2.818,walnut)
    for k in [.9,2.31,3.54]:B(x,3.33,k,w,.18,.068,walnut)
    for j in range(8):
        xx=x+r(-w*.77,w*.77);z=r(-1.98,-1.08)
        for k in range(20):
            S(xx+r(-.64,.64),r(5.34,6.6),z+r(-.36,.21),r(.17,.44),.24,r(.15,.36),mat(pick(['496250','83926C','A7AE85','5F7B69']),emit=.58))
    for j in range(16):
        xx=x+r(-w*.94,w*.94)
        B(xx,9.1,r(-3,-1.94),r(.51,1.76),.6,r(2,3),mat(pick(['C5B7A1','BFC9C6','98B2AC']),emit=.64))
def shell():
    B(0,0,-.23,25,14,.28,walnut)
    oak2=textured('D39A61','8C502B',3.2,.47,.001,14)
    for j in range(23):
        x=-10+r(-2,.1)
        while x<9.32:
            l=r(2.14,3.99)
            B(x+l/2,3.54-j*.346,-.054,l-.004,.344,.108,pick([oak,oak,oak,oak2]),.002);x+=l
    for a,h in [(-10,-7.2),(-4.38,-1.75),(1.89,6.25),(8.75,10.3)]:
        B((a+h)/2,3.42,1.82,h-a,.32,3.78,wall)
        B((a+h)/2,3.225,.077,h-a,.086,.154,warm)
    for x,w in [(-5.79,2.82),(.07,3.64),(7.5,2.5)]:window(x,w)
    B(0,3.42,3.879,21,.32,.72,wall)
    B(0,3.16,3.59,21,.27,.224,walnut)
    for x in [-9.14,-3.53,2.79,9.15]:
        B(x,3.086,1.8,.165,.383,3.6,walnut)
        B(x,1.56,3.565,.165,3.4,.205,walnut)
    B(0,11,2,40,.14,14,mat('D5EEFF',emit=2.65))
    light((-10,9,7),(0,-3,0),6.35,4,(1,.772,.52),'SUN')
    light((-1,-4,6),(0,2,1),430,8,(.9,.89,1))
    for x in [-5.79,.07,7.5]:
        light((x,3.09,2.56),(x+.5,0,.27),172,2.25,(1,.89,.71))
def kitchen():
    C(-7.92,2.391,.098,.26,.193,brass)
    # sage range with under-mounted sink and oak-fronted cabinetry
    B(-6.3,2.68,.5,5.6,1.09,1,'446353')
    for j in range(7):
        x=-8.7+.804*j
        B(x,2.132,.537,.79,.077,.91,'4B6553')
        B(x,2.092,.537,.673,.012,.77,'405942')
        B(x,2.043,.84,.24,.051,.025,brass)
    B(-6.3,2.648,1.023,5.65,1.22,.094,pottery)
    B(-5.98,2.67,1.077,1.01,.708,.014,carbon)
    B(-5.98,2.67,1.084,.874,.592,.016,'2D4243')
    line([(-6,3,1.079),(-6,3,1.536),(-6,2.73,1.604),(-6,2.65,1.46)],brass,.027)
    for j in range(2):
        x=-8.62+j*.826
        B(x,2.946,2.646,.816,.66,1.53,'426053')
        B(x,2.6,2.65,.74,.049,1.45,'547460')
        B(x+.222,2.542,2.109,.033,.052,.189,brass)
    B(-8.2,2.008,.549,1.07,.14,.91,carbon)
    B(-8.2,1.93,.48,.917,.025,.56,black)
    B(-8.2,1.878,.794,.844,.068,.044,brass)
    for j in range(5):C(-8.59+j*.194,1.92,.912,.049,.04,brass,.004,front)
    C(-8.184,2.478,1.214,.321,.34,rust,.057)
    C(-8.184,2.478,1.404,.34,.068,carbon)
    C(-8.184,2.478,1.468,.077,.066,brass)
    for x in (-7.298,-7.018,-6.779):
        C(x,2.916,1.239,.107,.339,pottery)
        C(x,2.916,1.441,.11,.065,oak)
    plant(-4.77,2.755,1.07,.88,'BD613D')
    for z in [1.97,2.685]:
        B(-3.52,2.98,z,1.77,.478,.065,oak)
        for j in range(5):
            x=-4.15+.307*j;h=r(.217,.412)
            C(x,2.946,z+.034+h/2,.112,h,pick([pottery,fern,walnut]))
            C(x,2.946,z+.049+h,.116,.048,brass)
    for x in [-6.98,-4.75]:fixture(x,1.16,2.72)
    B(-5.84,.975,.489,3.929,1.14,.956,walnut)
    for i in range(49):B(-7.74+i*.079,.403,.494,.058,.049,.929,oak)
    B(-5.84,.952,1.011,4.204,1.36,.125,warm,.037)
    B(-5.885,.863,1.089,.962,.56,.031,walnut)
    mug(-4.041,1.187,1.08,.72,fern)
    plant(-8.61,.9,0,1.986,'AD644B')
    C(-3.119,2.238,.403,.444,.823,'AB7850')
    plant(-3.119,2.238,.775,1.87,'AD644B')

def living():
    # Hand-loomed rug, velvet seats and oak legs
    B(-.29,.1,.014,5.28,3.03,.027,sand)
    for k in range(4):
        for i in [-1,1]:
            B(-.29+i*(2.5-.038*k),.1,.03,.009,2.78,.004,rust)
            B(-.29,.1+i*(1.32-.05*k),.03,5,.012,.004,rust)
    for j in range(22):
        x=-2.53+.213*j
        for z in [-1,1]:B(x,z*.982+.1,.032,.105,.105,.004,rust,0,(0,0,.785))
    for i in [-1,1]:B(-.391+1.38*i,1.1,.175,.098,.09,.34,walnut)
    B(-.391,1.616,.38,3.44,1.41,.453,fern,.117)
    for i in [-1,1]:
        x=-.391+i*.798
        B(x,1.58,.654,1.576,1.19,.274,fern,.105)
        B(x,2.168,1.083,1.594,.339,.97,fern,.136,(-.207,0,0))
        B(-.391+i*1.704,1.566,.763,.288,1.382,.887,fern,.126)
        pillow(-.391+i*1.231,1.611,1.096,.617,.64,sand,-.238*i)
    pillow(.383,1.486,1.063,.53,.546,rust,.085)
    pillow(-1.217,1.426,1.008,.51,.43,oak,-.11)
    # Reading light
    C(1.739,1.56,.077,.323,.097,carbon)
    C(1.739,1.56,1.28,.025,2.51,brass)
    cyl(1.739,1.56,2.368,.385,.513,lampglass,.009,r2=.244)
    point(1.739,1.56,2.074,32)
    for x in [-.81,.77]:
        for y in [-.324,.321]:B(-.32+x,.313+y,.272,.078,.082,.514,walnut)
    B(-.32,.313,.539,2.15,.924,.117,walnut,.054)
    book(-.99,.334,.61,.433,.524,.07,fern,.25)
    book(-1.041,.353,.686,.369,.5,.058,rust,.06)
    plant(.444,.517,.603,.419,pottery)
    # Full height shelf
    for x in [-2.968,-1.925]:B(x,2.883,1.56,.072,.572,3.12,walnut)
    for j in range(6):
        z=.12+j*.588
        B(-2.45,2.89,z,1.125,.552,.06,oak)
        if j==2 or j==5:plant(-2.501,2.875,z+.04,.521,cream);continue
        for k in range(10):
            h=r(.269,.471);x=-2.871+k*.095
            B(x,2.851,z+.03+h/2,.09,.35,h,pick([rust,oak,sand,walnut,fern,'5C6969']))
            B(x,2.67,z+.123,.069,.012,.008,brass)
    for side in [-1,1]:
        for j in range(9):
            x=.068+side*(1.486+.077*j)
            line([(x,3.04,3.57),(x+.036*side,3,1.997),(x+.112*side,2.944,.2)],sand,.067)
def study():
    frame(3.793,2.458,1.338,1.64,'6A7D78')
    frame(5.303,2.831,1.066,.842,'F0CFA7')
    frame(5.21,1.922,.671,.804,'B4AC90')
    for x in [3.155,5.536]:
        for y in [1.491,2.195]:B(x,y,.525,.087,.106,1.054,walnut)
    B(4.31,1.76,1.037,2.75,1.124,.102,oak)
    B(5.064,1.787,.857,1.035,.945,.263,walnut)
    C(5.064,1.263,.855,.037,.061,brass,.005,front)
    C(3.266,2.021,1.118,.166,.06,brass)
    line([(3.266,2.021,1.14),(3.102,2.021,1.736),(3.546,2.021,2.06)],carbon,.024)
    cyl(3.578,2.021,1.908,.216,.313,fern,.034,r2=.102)
    point(3.578,2.021,1.701,14,.15)
    C(5.27,2.062,1.237,.11,.317,rust)
    for j in range(6):B(5.27+r(-.086,.08),2.062,1.396,.019,.02,.489,rust,.002,(0,r(-.293,.293),0))
    B(4.233,2,1.396,.957,.065,.59,carbon,.03,(-.135,0,0))
    B(4.233,1.963,1.396,.864,.014,.519,'384345',.005,(-.135,0,0))
    B(4.233,1.707,1.1,.943,.584,.038,carbon)
    for k in range(7):B(4.233,1.662+.033*k,1.12,.706,.024,.006,black)
    C(4.378,.61,.602,.37,.113,rust,.046)
    for j in range(4):B(4.378+.241*cos(j*1.57),.61+.241*sin(j*1.57),.305,.068,.068,.606,walnut)
    B(7.468,1.292,.306,2.76,2.98,.47,oak,.057)
    B(7.468,2.821,.861,2.862,.22,1.44,walnut,.05)
    B(7.468,1.292,.662,2.7,2.85,.382,sand,.156)
    B(7.468,.498,.839,2.74,1.77,.261,rust,.115)
    B(7.468,1.241,.978,2.727,.391,.179,rust,.081)
    for i in [-1,1]:B(7.468+i*.606,2.041,1.061,1.109,.723,.342,sand,.168,(.228,.069*i,0))
    for j in range(13):B(6.65+j*.04,.523,.969,.037,1.843,.139,sand,.018)
    # Keep the pillows clear of the foliage at the edge of the apartment.
    plant(9.42,2.694,0,1.62,cream)
def home():
    shell();kitchen();living();study()
    camera(18,24,(0,0,1.8))
    sc.render.film_transparent=False
    b.ops.wm.save_as_mainfile(filepath=str(root/'art/Apartment.blend'),compress=True)
    render('apartment',5184,1728,17)
if __name__=='__main__':home()
