"""Generate layered rock and compact woodland meshes for the wider loch."""
import sys
from pathlib import Path
from math import pi, sin, cos
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mesh_tools import bpy, random, here, out, u, pick, V, rgb, add, finish, pole, lump, colors

random.seed(680)

def slab(x,z,w,d,h,lean,moss):
    # Broken corners and a common bedding angle across each stack.
    outline = [(-.98,-.58),(-.51,-1),(.74,-.9),(1,-.2),
               (.87,.66),(.31,1),(-.65,.93),(-1,.27)]
    ring = [(a*u(.84,1),b*u(.84,1)) for a,b in outline]
    verts,faces = [],[]
    stone = pick(['928b82','978e85','77767a','898585','aaa190'])
    for level,(y,r) in enumerate([(-1,1.02),(.06,1),(.68,.94),(1,.74)]):
        for i,(a,b) in enumerate(ring):
            verts.append((x+a*w*r+y*lean, (-.55 if not level else h*(y+a*.11+b*.07+u(-.064,.064))),z+b*d*r))
            if level:
                p = level*8+i
                q = level*8+(i+1)%8
                faces.append((p-8,q-8,q,p))
    faces.extend([tuple(range(8)),tuple(range(24,32))])
    add(verts,faces,stone)
    for i in range(32):
        band = i//8
        tint = '798245' if moss and band==3 and i%8<6 else stone
        colors[i-32] = rgb(tint,[.49,.88,1.05,1.22][band]*u(.9,1.08))

for name,h,w in [('Granite',10,5),('Ledge',4,6),('Spire',14,3.6)]:
    slab(0,0,w,4,h,.9,True)
    slab(-w*.76,.8,w*.55,3,h*.62,.5,False)
    slab(w*.86,.6,w*.62,3.5,h*.73,.75,True)
    if name != 'Ledge':
        for j in range(3):
            slab((j-1)*w*.71,3,w*.49,2.3,h*u(.18,.46),.26,j!=1)
    finish(name)

# Flat, asymmetric boughs make a readable pine silhouette at boat distance.
for name in ['ScotsPine','SilverBirch']:
    pine = name=='ScotsPine'
    bark = '674839' if pine else 'd4cabb'
    pole((0,-1.2,0),(.22,6.1,0),.32,.14,bark,6)
    pole((.22,6,0),(.9,10,0),.17,.05,bark,5)
    for i in range(9):
        a = i*2.4
        length = (2.4-i*.18)*u(.78,1.1)
        origin = V((.22,3.2+i*.68,0))
        tip = origin+V((cos(a)*length+.55,1.35,sin(a)*length))
        pole(origin,tip,.106,.043,bark,4)
        leaves = pick(['264f41','3b6549','466f4d']) if pine else pick(['96ae4d','a7b759','728d45'])
        lump(*tip,1.76 if pine else 1.29,.91 if pine else 1.86,1.55,leaves)
    finish(name)
for obj,loc in zip(bpy.context.scene.objects,[(0,0),(17,0),(-16,0),(-4,-10),(5,-10)]):
    obj.location = (*loc,0)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.shading.color_type='VERTEX'
        space.overlay.show_overlays=False
        space.region_3d.view_distance=40
        space.region_3d.view_rotation=V((.18,1,-.4)).to_track_quat('-Z','Y')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(here/'headlands.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'headlands.glb'),export_format='GLB',export_cameras=False)
