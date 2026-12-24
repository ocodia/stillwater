"""Rebuild the Reedbank shelf library. Each object has a local bed-level origin."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mesh_tools import bpy, here, out, u, pick, pi, sin, cos, V, rgb, add, finish, colors, pole, lump


def stone(name, sides, shoulder):
    # Irregular radial sections with a sloping, slightly lichen-stained crown.
    rim = [(i * 2*pi/sides + u(-.13,.13), u(.83,1)) for i in range(sides)]
    points, faces, shades = [], [], []
    for j, (y, scale) in enumerate([(-.74,.66),(-.13,1),(.52,.90),(.85,shoulder)]):
        for i, (angle, radius) in enumerate(rim):
            x = cos(angle)*radius*scale
            z = sin(angle)*radius*scale
            points.append((x+.12*y, y+u(-.11,.11)+x*.13, z-.08*y))
            shades.append(rgb(['595444','776c5e','a59c89','b8b298'][j], u(.76,1.11)))
            a, b = j*sides+i, j*sides+(i+1)%sides
            if j:
                faces.extend([(a-sides,b-sides,a),(b-sides,b,a)])
    faces.append(list(range(sides)))
    faces.append(list(range(3*sides,4*sides)))
    add(points,faces,'ffffff')
    colors[-len(points):] = shades
    return finish(name)


def tuft(name, count, bent):
    for i in range(count):
        angle = i*2.4
        outwards = V((cos(angle),0,sin(angle)))
        across = V((-sin(angle),0,cos(angle)))
        height = u(.56,1.08)
        lean = u(.18,.62)
        base = outwards*u(.01,.18)
        points, faces, shades = [], [], []
        for j in range(7):
            t = j/6
            mid = base + V((.14*t*t,height*t-bent*t**3-.045,0)) + outwards*lean*t**1.65
            width = .036*(1-t**4) + .001
            points.extend([mid-across*width, mid+outwards*.36*width, mid+across*width])
            tone = rgb('acb53d' if i%3 else '778d2b', .18+t*.88)
            shades.extend([tone, rgb(tone,1.16), rgb(tone,.65)])
            if j:
                for a in [3*j,3*j+1]:
                    faces.append((a-3,a-2,a+1,a))
        add(points,faces,'ffffff')
        colors[-len(points):] = shades
    return finish(name)


objects = [stone('Granite',8,.58),stone('Cobble',7,.38),stone('Slab',6,.72),
           tuft('Sedge',11,.11),tuft('Grass',7,.28)]
for i in range(12):
    a = i*2*pi/12
    axis = V((cos(a),0,sin(a)))
    side = V((-sin(a),0,cos(a)))
    r = .085 if i%2 else .058
    tip = axis*r + V((0,.056 if i%2 else .083,0))
    add([(0,0,0),axis*.04+side*.022+V((0,.016,0)),tip,axis*.04-side*.022+V((0,.016,0))],
        [(0,1,2),(0,2,3)],'fff7dc')
pole((0,0,0),(0,.05,0),.024,.018,'efb337')
objects.append(finish('Bloom'))
lump(0,0,0,1,1,1,'aba28a')
objects.append(finish('Pebble'))
# Exposed, tapering runners between the reed crowns and the substrate.
for i in range(6):
    direction = V((cos(i*2.4),0,sin(i*2.4)))
    prev = V((0,.36,0))
    for j in range(1,6):
        t = j/5
        tip = direction*(t*t*.46) + V((u(-.035,.035),.36*(1-t)**2-.06*t,u(-.025,.025)))
        pole(prev,tip,.018-.012*t,.016-.012*t,'97713b',4)
        prev = tip
objects.append(finish('Roots'))
for i,obj in enumerate(objects):
    obj.location = ((i%3)*2.5,(i//3)*2.5,0)
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        area.spaces.active.shading.color_type = 'VERTEX'
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(here/'reedbank.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'reedbank.glb'),export_format='GLB')
