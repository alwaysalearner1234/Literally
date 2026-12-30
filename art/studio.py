import bpy as b, sys, os, math, random
from math import pi,sin,cos,radians as rad
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent.parent
out=root/'public/art'
out.mkdir(exist_ok=True,parents=True)
random.seed(23)
# Work exclusively in a factory-startup background session.
assert b.app.background and not b.data.filepath
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.cycles.max_bounces=5
scene.cycles.use_denoising=True
scene.render.film_transparent=True
scene.render.use_stamp_filename=False
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=0.28
scene.world=b.data.worlds.new('Soft daylight')
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.60,.71,.93,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.66
try:
    prefs=b.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type='OPTIX'
    prefs.refresh_devices()
    for dev in prefs.devices: dev.use=dev.type=='OPTIX'
    if any(d.use for d in prefs.devices): scene.cycles.device='GPU'
except Exception: pass
def color(h):
    return tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
mats={}
def mat(h,r=.43,metal=0,emit=0):
    if not isinstance(h,str):return h
    k=(h,r,metal,emit)
    if k in mats:return mats[k]
    m=b.data.materials.new(h);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=color(h)
    p.inputs['Roughness'].default_value=r
    p.inputs['Metallic'].default_value=metal
    if emit:
        p.inputs['Emission Color'].default_value=color(h)
        p.inputs['Emission Strength'].default_value=emit
    mats[k]=m
    return m
def wood(light,dark):
    m=mat(light,.495)
    t=m.node_tree;n=t.nodes;l=t.links
    v=n.new('ShaderNodeTexCoord')
    scale=n.new('ShaderNodeVectorMath');scale.operation='MULTIPLY'
    scale.inputs[1].default_value=(.38,5,6)
    l.new(v.outputs['Object'],scale.inputs[0])
    noise=n.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=2.15
    noise.inputs['Detail'].default_value=3.5
    noise.inputs['Distortion'].default_value=.34
    l.new(scale.outputs[0],noise.inputs[0])
    ramp=n.new('ShaderNodeValToRGB')
    for i,col in enumerate([dark,light]):
        ramp.color_ramp.elements[i].color=color(col)
        ramp.color_ramp.elements[i].position=[.23,.78][i]
    l.new(noise.outputs['Fac'],ramp.inputs[0])
    l.new(ramp.outputs[0],n.get('Principled BSDF').inputs[0])
    return m
def obj(o,h,name='',rot=None):
    if name:o.name=name
    o.data.materials.append(mat(h))
    if rot:o.rotation_euler=rot
    return o
def bevel(o,w):
    if w:
        md=o.modifiers.new('Soft toy edges','BEVEL');md.width=w;md.segments=5;md.harden_normals=True
        o.modifiers.new('Weighted highlights','WEIGHTED_NORMAL')
    return o
def box(x,y,z,w,d,h,c,r=.06,rot=None):
    b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    o=b.context.object
    o.data.transform(__import__('mathutils').Matrix.Diagonal((w,d,h,1)))
    return bevel(obj(o,c,rot=rot),r)
def ball(x,y,z,w,d,h,c,rot=None):
    b.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=(x,y,z))
    o=b.context.object;o.scale=(w,d,h)
    for f in o.data.polygons:f.use_smooth=True
    return obj(o,c,rot=rot)
def cyl(x,y,z,r,h,c,be=.04,rot=None,r2=None):
    b.ops.mesh.primitive_cone_add(vertices=72,radius1=r,radius2=r if r2==None else r2,depth=h,location=(x,y,z))
    o=b.context.object
    for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
    return bevel(obj(o,c,rot=rot),be)
def tor(x,y,z,r,w,c,rot=None):
    b.ops.mesh.primitive_torus_add(major_segments=72,minor_segments=16,major_radius=r,minor_radius=w,location=(x,y,z))
    o=b.context.object
    for f in o.data.polygons:f.use_smooth=True
    return obj(o,c,rot=rot)
def line(pts,c,w):
    a=b.data.curves.new('Rounded stroke','CURVE');a.dimensions='3D';a.bevel_depth=w;a.bevel_resolution=5;a.resolution_u=12
    s=a.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
    for p,v in zip(s.bezier_points,pts):
        p.co=v;p.handle_left_type=p.handle_right_type='AUTO'
    o=b.data.objects.new('Stroke',a);b.context.collection.objects.link(o)
    return obj(o,c)
def star(x,y,z,r,c):
    pts=[(x+sin(i*pi/5)*r*(.55 if i%2 else 1),z+cos(i*pi/5)*r*(.55 if i%2 else 1)) for i in range(10)]
    return shape(pts,y,r*.4,c,r*.11)
def shape(pts,y,depth,c,be=.03):
    n=len(pts);m=b.data.meshes.new('Profile')
    m.from_pydata([(x,y+dy,z)for dy in (-depth/2,depth/2) for x,z in pts],[],[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)])
    m.update()
    o=b.data.objects.new('Profile',m);b.context.collection.objects.link(o)
    return bevel(obj(o,c),be)
def light(p,target,power,size,col=(1,.88,.72),kind='AREA'):
    b.ops.object.light_add(type=kind,location=p)
    o=b.context.object;o.data.energy=power;o.data.color=col
    if kind=='AREA':o.data.shape='DISK';o.data.size=size
    else:o.data.angle=rad(size)
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def camera(width,elev,focus,zrot=0):
    b.ops.object.camera_add()
    o=b.context.object
    scene.camera=o
    o.data.type='ORTHO';o.data.ortho_scale=width
    o.rotation_euler=(rad(90-elev),0,rad(zrot))
    o.location=Vector(focus)+o.rotation_euler.to_matrix()@Vector((0,0,42))
def save(name,w,h=None,samples=16):
    scene.render.resolution_x=w;scene.render.resolution_y=h or w
    scene.render.resolution_percentage=100
    scene.cycles.samples=samples
    scene.render.filepath=str(out/(name+'.png'))
    print('Rendering',name,flush=True)
    b.ops.render.render(write_still=True)
def clear():
    for o in list(scene.objects): b.data.objects.remove(o,do_unlink=True)
def product(width,z,elev=18,az=-12):
    camera(width,elev,(0,0,z),az)
    light((-4,-5,7),(0,0,1),625,5)
    light((4,-3,3),(0,0,1),220,4,(.76,.84,1))
    light((2,3,5),(0,0,1),840,3,(1,.91,.67))
front=(pi/2,0,0)
cream='FFF3DA';ink='241B33';lemon='FFBA19';mint='58D2B7';pink='FF6759';purple='8153EE';blue='487ACE'
maple=wood('FFC079','C5793D')
