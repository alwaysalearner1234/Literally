"""Rebuild the runtime parts from Pip's original procedural Blender source."""
import sys, os
sys.path.insert(0,os.path.dirname(__file__))
import visitor as v
from apartment import *
from collections import defaultdict

# Capture the parts before the portrait camera transform. The joints are in
# Blender's X right, -Y forward, Z up frame, at the centre of each part.
centres={'Hips':(0,0,.39),'Head':(0,0,1.265),'Collar':(0,0,.86),'Knot':(.231,-.306,.837)}
for sign,label in [(-1,'Right'),(1,'Left')]:
    centres[label+'Foot']=(sign*.2,0,.106)
    centres[label+'Hand']=(sign*.408,-.136,.442)
    centres[label+'Eye']=(sign*.242,-.371,1.31)
    centres[label+'Feel']=(sign*.18,0,1.62)
parts=defaultdict(list)
def tag(o,part):
    parts[part].append(o)
    return o
def sphere(x,y,z,w,d,h,c,rot=None):
    side='Left' if x>0 else 'Right'
    if z<.18:part=side+'Foot'
    elif z<.3:return
    elif abs(x)>.30 and z<.55:part=side+'Hand'
    elif z<.75:part='Hips'
    elif z<1:part='Knot' if w>.045 and y<-.28 else 'Collar'
    elif z>1.8:part=side+'Feel'
    elif y<-.32 and z>1.25:part=side+'Eye'
    else:part='Head'
    res= (40,24) if w>.35 else (20,14) if w>.07 else (12,8) if w>.02 else (6,4)
    bm=bmesh.new()
    bmesh.ops.create_uvsphere(bm,u_segments=res[0],v_segments=res[1],radius=1)
    mesh=b.data.meshes.new('Surface')
    bm.to_mesh(mesh);bm.free()
    mesh.transform(Matrix.Diagonal((w,d,h,1)))
    mesh.materials.append(mat(c))
    obj=b.data.objects.new(part+' detail',mesh);sc.collection.objects.link(obj)
    obj.location=(x,y,z)
    if rot:obj.rotation_euler=rot
    return tag(obj,part)
def stroke(pts,c,w):
    x,y,z=pts[0]
    if z<.8:return
    part=('Left' if x>0 else 'Right')+'Feel' if z>1.5 else 'Head' if z>1 else 'Knot'
    o=line(pts,c,w);o.data.bevel_resolution=1;o.data.resolution_u=6
    return tag(o,part)
v.S=sphere
v.line=stroke
v.tor=lambda *a:tag(tor(*a),'Collar')
v.pip()
b.context.view_layer.update()
for o in sc.objects:
    if o.type=='EMPTY':o.rotation_euler=(0,0,0)
b.context.view_layer.update()
deps=b.context.evaluated_depsgraph_get()
palette={'87AE86':'83AD7A','4C745A':'527548','CBD4A7':'C9DA9D','F08337':'E8762C','835029':'935120','080E10':'161920','F9BB52':'FFCA62'}
materials={}
def surface(name):
    raw=name.split('.')[0]
    if raw not in materials:
        colorcode=palette.get(raw,raw)
        m=b.data.materials.new('Pip_'+raw);m.use_nodes=True
        p=m.node_tree.nodes.get('Principled BSDF')
        p.inputs['Base Color'].default_value=color(colorcode)
        p.inputs['Roughness'].default_value=.19 if raw=='080E10' else .68
        if raw in ['FAFFF9','F9BB52']:
            p.inputs['Emission Color'].default_value=color(colorcode)
            p.inputs['Emission Strength'].default_value=.7
        materials[raw]=m
    return materials[raw]
verts=0;faces=0
result=[]
for part,items in parts.items():
    pos=[];polys=[];indices=[];mats=[]
    for obj in items:
        e=obj.evaluated_get(deps)
        tmp=e.to_mesh()
        M=obj.matrix_world
        origin=Vector(centres[part])
        start=len(pos)
        pos.extend([tuple(M@a.co-origin) for a in tmp.vertices])
        m=surface(tmp.materials[0].name)
        if m not in mats:mats.append(m)
        idx=mats.index(m)
        for face in tmp.polygons:
            polys.append(tuple(v+start for v in face.vertices))
            indices.append(idx)
            faces+=len(face.vertices)-2
        e.to_mesh_clear()
    mesh=b.data.meshes.new(part)
    mesh.from_pydata(pos,[],polys)
    for m in mats:mesh.materials.append(m)
    for p,i in zip(mesh.polygons,indices):p.material_index=i;p.use_smooth=True
    mesh.update()
    verts+=len(pos)
    ob=b.data.objects.new('Rig'+part,mesh)
    ob.location=centres[part]
    result.append(ob)
for ob in list(sc.objects):b.data.objects.remove(ob,do_unlink=True)
for ob in result:sc.collection.objects.link(ob)
b.context.view_layer.update()
print('Runtime Pip',list(parts),list(materials),verts,faces,flush=True)
b.ops.wm.save_as_mainfile(filepath=str(root/'art/Pip-walker.blend'),compress=True)
b.ops.export_scene.gltf(filepath=str(root/'src/pip.glb'),export_format='GLB',export_animations=False,export_yup=True,export_texcoords=False)
