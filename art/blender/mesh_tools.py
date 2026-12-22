"""Shared Blender geometry helpers. Coordinates use Three.js metres, Y up."""
import bpy, bmesh, random
from pathlib import Path
from math import pi, sin, cos, atan, hypot
from mathutils import Vector

here = Path(__file__).resolve().parent
out = here.parents[1] / 'assets/environment'
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(413)
u, pick = random.uniform, random.choice
V = Vector
verts, faces, colors = [], [], []
mat = bpy.data.materials.new('Matte')
mat.use_backface_culling = True
nodes = mat.node_tree.nodes
shade = nodes.get('Principled BSDF')
shade.inputs['Roughness'].default_value = .94
paint = nodes.new('ShaderNodeVertexColor')
paint.layer_name = 'Tint'
mat.node_tree.links.new(paint.outputs['Color'], shade.inputs['Base Color'])

def rgb(c, factor=1):
    if isinstance(c, str):
        c = [(int(c[i:i+2],16)/255)**2.2 for i in (0,2,4)]
    return tuple(min(1,x*factor) for x in c)

def add(v, f, c):
    base = len(verts)
    verts.extend((x,-z,y) for x,y,z in v)
    faces.extend(tuple(base+i for i in face) for face in f)
    colors.extend([rgb(c)]*len(v))

def finish(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    tint = mesh.color_attributes.new(name='Tint', type='BYTE_COLOR', domain='POINT')
    for p,c in zip(tint.data,colors):
        p.color = (*c,1)
    mesh.materials.append(mat)
    if name in ('Grass','Rush'):
        mesh.materials[0] = mat.copy()
        mesh.materials[0].use_backface_culling = False
    obj = bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    verts.clear()
    faces.clear()
    colors.clear()
    return obj

def box(x,y,z,w,h,d,c,b=.015,pitch=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        v.co.x *= w
        v.co.y *= h
        v.co.z *= d
    if b:
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(b,min(w,h,d)*.34),segments=1,affect='EDGES')
    bm.verts.index_update()
    add([(x+a,y+t*cos(pitch)-k*sin(pitch),z+k*cos(pitch)+t*sin(pitch)) for a,t,k in (v.co for v in bm.verts)],
        [[v.index for v in f.verts] for f in bm.faces],c)
    bm.free()

def pole(a,b,r,s,c,n=7):
    axis = (V(b)-V(a)).normalized()
    e = axis.orthogonal().normalized()
    f = axis.cross(e)
    ring = [e*cos(i*2*pi/n)+f*sin(i*2*pi/n) for i in range(n)]
    add([V(p)+t*q for p,t in [(a,r),(b,s)] for q in ring],
        [list(range(n)),list(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],c)

def lump(x,y,z,w,h,d,c,detail=1,moss=False):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=detail,radius=1)
    bm.verts.index_update()
    points = [v.co*u(.83,1.16) for v in bm.verts]
    add([(x+a*w,y+t*h,z+k*d) for a,t,k in points],
        [[v.index for v in f.verts] for f in bm.faces],c)
    for i,(a,t,k) in enumerate(points):
        colors[i-len(points)] = rgb('889049' if moss and t>.55+a*.35 else c,.76+.33*t)
    bm.free()
