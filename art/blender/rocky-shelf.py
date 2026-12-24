"""Submerged granite and windfall. Local +X runs from the stump to the tips."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mesh_tools import bpy, add, finish, rgb, colors, out, here, V, u, pi, cos, sin


def block(name, corners, inset, skew):
    # Nearly planar fracture faces, with a broken bevel on the upper rim.
    points, faces, tint = [], [], []
    n = len(corners)
    for j, (level, scale) in enumerate([(-.95,.78),(-.18,1),(.58,.92),(.84,inset),(.91,inset*.76)]):
        for i, (x,z) in enumerate(corners):
            y = level + u(-.085,.085) + x*skew + z*.065
            points.append((x*scale+.12*level+u(-.055,.055),y,z*scale+u(-.055,.055)))
            tint.append(rgb(['323331','55554c','77776c','979782','969680'][j],u(.78,1.15)))
            if j:
                a, b = j*n+i, j*n+(i+1)%n
                faces.extend([(a-n,b-n,a),(a,b-n,b)])
    faces += [list(range(n)),list(range(4*n,5*n))]
    add(points,faces,'ffffff')
    colors[-len(points):] = tint
    return finish(name)


def limb(path):
    # Continuous tapered heartwood with longitudinal ridges and pale torn ends.
    points, faces, tint = [], [], []
    n = 9
    bark = [u(.58,1.26) for _ in range(n)]
    centres = [V(p[:3]) for p in path]
    for i, (x,y,z,r) in enumerate(path):
        tangent = (centres[min(i+1,len(path)-1)]-centres[max(i-1,0)]).normalized()
        side = tangent.cross(V((0,0,1))).normalized()
        up = tangent.cross(side)
        for j in range(n):
            angle = (j+.18*i)*2*pi/n
            offset = (side*cos(angle)+up*sin(angle))*r*u(.87,1.12)
            points.append(centres[i]+offset)
            tint.append(rgb('a59063' if i == len(path)-1 else '78583b',bark[j]*(1+.29*offset.y/r)))
            if i:
                a, b = i*n+j, i*n+(j+1)%n
                faces.append((a-n,b-n,b,a))
    faces += [list(range(n)),list(range(len(points)-n,len(points)))]
    add(points,faces,'ffffff')
    colors[-len(points):] = tint


objects = [
    block('SplitGranite',[(-1,-.4),(-.8,-.92),(.44,-.85),(.94,-.5),(.89,.57),(.36,.97),(-.7,.88),(-.98,.46)],.79,-.12),
    block('CleavedSlab',[(-.94,-.74),(.51,-.88),(1,-.48),(.85,.84),(-.36,.93),(-1,.4)],.84,.14),
    block('TumbledBlock',[(-1,-.2),(-.54,-.92),(.51,-.85),(.99,.12),(.61,.9),(-.75,.75)],.58,-.19)
]
limb([(-.5,-.42,0,.47),(0,0,0,.36),(1.45,.78,.1,.28),(2.9,1.42,.05,.23),
      (4.3,1.63,.29,.195),(5.25,1.71,.35,.18),(6.6,1.25,.23,.145),(7.46,.92,.31,.094),
      (8.03,.91,.49,.063),(8.72,.58,.42,.017)])
limb([(6.66,1.25,.24,.136),(6.98,.68,.11,.102),(7.24,.29,.16,.072),(7.74,.15,.05,.044),(8.13,-.07,.1,.013)])
limb([(7.25,.3,.16,.059),(7.47,.04,.23,.039),(7.5,-.28,.17,.019)])
limb([(7.92,.91,.46,.061),(8.24,1.15,.62,.043),(8.63,1.22,.71,.015)])
limb([(6.3,1.32,.28,.082),(6.84,1.63,.11,.05),(7.22,1.59,.04,.018)])
limb([(3.45,1.48,.15,.14),(3.82,2.06,.05,.08),(4.16,2.22,-.05,.048)])
limb([(1.68,.86,.09,.175),(2.35,1.32,-.26,.085),(2.58,1.68,-.38,.038)])
limb([(.23,.13,0,.18),(.69,.38,-.63,.107),(1.55,.43,-1.19,.035)])
objects.append(finish('Windfall'))
limb([(0,-.16,0,.25),(.9,.16,.12,.19),(2.18,.42,.21,.11),(3,.32,.4,.058),(3.68,.04,.51,.013)])
limb([(1.66,.32,.18,.1),(2.21,.88,.17,.071),(2.76,1.04,.09,.03)])
limb([(.59,.08,.1,.1),(.95,.48,-.32,.038)])
objects.append(finish('Snag'))
for i,obj in enumerate(objects):
    obj.location = (i*3 if i<3 else 0, 0 if i<3 else (i-2)*3, 0)
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        view = area.spaces.active
        view.shading.color_type = 'VERTEX'
        view.region_3d.view_distance = 11
        view.region_3d.view_location = (4,3,0)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(here/'rocky-shelf.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'rocky-shelf.glb'),export_format='GLB')
