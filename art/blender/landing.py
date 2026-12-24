"""Run in Blender background mode. Coordinates below use Three.js metres, Y up."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mesh_tools import (bpy, random, pi, sin, cos, atan, hypot, here, out,
                        u, pick, V, rgb, add, finish, box, pole, lump)

from landing_structures import bothy, jetty
from landing_maps import build_maps

for detail in range(3):
    bothy(detail)
    jetty(detail)
build_maps()

# Resume the original kit's random stream independently of structure edits.
random.seed(413)
for _ in range(1744):
    random.random()

stone = ['a69982','b2a48e','998e7f','bcb19c','918a7a','a99e8d']
for birch in [False,True]:
    bark = 'd4cbb3' if birch else '78533b'
    leaves = ['859947','a8b754','b8bd62','748e45'] if birch else ['315b47','3d7054','456d48','577b4f']
    radius = .14 if birch else .24
    def stem(t):
        return V((.36*sin(t*4),9*t,.27*t*t))
    for k in range(10):
        pole(stem(k/10) if k else V((0,-.48,0)),stem((k+1)/10),radius*(1-k*.09),radius*(.91-k*.09),bark)
        if birch:
            for j in range(3):
                t = (k+u(.1,.8))/10
                r = radius*(1-t*.9)
                lump(*(stem(t)+V((-r,0,u(-.04,.04)))),.025,.033,r*.69,'494237')
    for k in range(14):
        t = .24+.042*k
        a = k*2.4
        reach = (1-t)**.6*u(2.1,3.2)
        delta = V((reach*cos(a),u(1,2) if birch else u(.4,1.1),reach*sin(a)))
        start = stem(t)
        elbow = start+delta*.58-V((0,.25,0))
        end = start+delta
        pole(start,elbow,.085,.059,bark)
        pole(elbow,end,.061,.025,bark)
        for j in range(3):
            p = end+V((u(-.7,.7),u(-.24,.35),u(-.7,.7)))
            lump(*p,u(.58,1.12),u(.8,1.4) if birch else u(.38,.75),u(.6,1.1),pick(leaves),1)
    finish('Birch' if birch else 'Pine')
for i in range(3):
    lump(0,.10,0,1,.41+i*.19,.77,pick(stone),2,True)
    finish('Boulder'+str(i))
for i in range(12):
    a = i*2.4
    end = (.41*cos(a),u(.24,.6),.41*sin(a))
    pole((0,-.25,0),end,.039,.02,'626d33',4)
    lump(*end,.085,.185,.09,pick(['ab6593','88507b','c188ab','647432']))
finish('Heather')
for reed in [False,True]:
    for i in range(15):
        a = i*2.4
        x,z = u(-.27,.27),u(-.27,.27)
        h = u(.68,1.36) if reed else u(.16,.52)
        c = pick(['77823a','979447','afaa51','697638'])
        mid = (x+.12*cos(a),h*.67,z+.12*sin(a))
        # Folded, two-sided blades keep the massed bank inexpensive.
        side = V((-.035*sin(a),0,.035*cos(a)))
        root = V((x,-.36,z))
        m = V(mid)
        tip = (x+.34*cos(a),h,z+.34*sin(a))
        add([root-side,root+side,m-side,m+side,tip],
            [(0,1,3,2),(2,3,4)],c)
        if reed and i%6==0:
            pole((x,-.24,z),(x,h+.34,z),.019,.01,c,4)
            pole((x,h+.15,z),(x,h+.4,z),.043,.033,'75472d',6)
    finish('Rush' if reed else 'Grass')

# Arrange the source library for inspection. Runtime placement uses named meshes.
layout = {
    'BothyMid': (0,12), 'JettyMid': (-18.5,17.8),
    'BothyFar': (0,24), 'JettyFar': (-18.5,29.8),
    'Bothy': (0,0), 'Jetty': (-18.5,5.8), 'Birch': (7,6), 'Pine': (7,-4),
    'Boulder0': (-5,-5), 'Boulder1': (-8,-5), 'Boulder2': (-11,-5),
    'Rush': (-5,-2), 'Grass': (-7,-2), 'Heather': (-9,-2),
}
for obj in bpy.context.scene.objects:
    obj.location = (*layout[obj.name],0)
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        space = area.spaces.active
        space.shading.color_type = 'VERTEX'
        space.overlay.show_overlays = False
        view = space.region_3d
        view.view_location = (-4,1,2)
        view.view_distance = 25
        view.view_rotation = V((1,-.56,-.48)).to_track_quat('-Z','Y')
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(here/'landing.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'landing.glb'),export_format='GLB',export_cameras=False)
