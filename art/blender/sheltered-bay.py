"""Submerged pondweeds, broad rosettes and waterworn shale."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mesh_tools import bpy, V, add, colors, finish, lump, pole, rgb, u, cos, sin, out, here

up = V((0, 1, 0))

def direction(a):
    return V((cos(a), 0, sin(a)))

def blade(base, a, reach, rise, width, colour, arch):
    # Fold the two sides away from the midrib and twist towards the tip.
    along, side = direction(a), direction(a+1.571)
    points, faces = [], []
    for i, w in enumerate((.06, .83, 1, .87, .02)):
        t = i/4
        mid = base + along*(reach*t) + up*(rise*t + arch*sin(t*3.14159))
        for j in (-1, 0, 1):
            points.append(mid + width*w*(side*j + up*(.20*abs(j)+j*(t-.4))))
        if i:
            k = i*3
            faces.extend([(k-3,k-2,k+1,k),(k-2,k-1,k+2,k+1)])
    add(points,faces,colour)
    for i in range(15):
        colors[i-15] = rgb(colour, (.65+.11*(i//3))*(1.14 if i%3==1 else 1))

def shoot(start, height, a, levels, branching):
    prev = start
    for i in range(1,levels+1):
        t = i/levels
        p = start + height*(up*t + direction(a)*((.31 if branching else .78)*t*t) + direction(a+1.6)*(.067*sin(6*t)))
        r = .007 if branching else .005
        pole(prev,p,r*(1.25-.6*t),r*(1.18-.6*t),'828440',4)
        prev = p
        angle = a + i*2.41
        if branching and i in (3,6,9):
            shoot(p,height*u(.19,.35),angle,6,False)
        for j in range(2):
            length = u(.065,.129)*(1 if branching else .72)*(1.2-.49*t)
            blade(p,angle+j*3.14,length,length*u(.26,.85),length*(.32 if i_model == 0 else .16),
                  'bdba48' if t>.73 else '8c9f38',.012)

for i_model in range(2):
    shoot(V((0,-.045,0)),1.045,i_model*3.2,13+i_model*3,True)
    finish('Pondweed'+str(i_model))
for i in range(10):
    a = i*2.4
    height = u(.12,.35)+i*.044
    p = direction(a)*(.41-.035*i)+up*height
    pole((0,-.08,0),p,.016,.009,'737633',5)
    blade(p,a,u(.33,.55),u(-.08,.16),u(.13,.216),'9fae44' if i%2 else '849635',.11)
finish('Rosette')
for i in range(12):
    blade(up*(-.08),i*2.4,u(.09,.53),u(.4,1),u(.02,.047),'9d9c42',.14)
finish('Ribbon')
lump(0,0,0,1,1,1,'99896c')
finish('Shale')
for i,obj in enumerate(bpy.context.scene.objects):
    obj.location.x = 2*i
    obj.data.materials[0].use_backface_culling = False
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        area.spaces.active.shading.color_type = 'VERTEX'
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(here/'sheltered-bay.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'sheltered-bay.glb'),export_format='GLB')
