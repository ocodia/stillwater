"""Run in Blender background mode. Coordinates below use Three.js metres, Y up."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mesh_tools import (bpy, random, pi, sin, cos, atan, hypot, here, out,
                        u, pick, V, rgb, add, finish, box, pole, lump)

# Stone gable facing the water. Leave openings around the timberwork.
stone = ['a69982','b2a48e','998e7f','bcb19c','918a7a','a99e8d']
box(0,1.55,0,6.91,3.5,4.91,'625c52')
for sign in [-1,1]:
    for row in range(10):
        y = row*.36-.1
        for front,length in [(True,5),(False,6.85)]:
            start = -length/2
            while start < length/2-.001:
                stop = min(length/2,start+u(.5,1.12))
                if length/2-stop < .32: stop = length/2
                mid,size = (start+stop)/2, stop-start-.009
                if front: box(sign*3.43,y,mid,u(.18,.24),.36,size,pick(stone),.035)
                else: box(mid,y,sign*2.42,size,.36,u(.18,.24),pick(stone),.035)
                start = stop
    for i in range(7):
        span = 2.53-i*.37
        box(sign*3.42,3.29+i*.24,0,.16,.25,2*span,'887158')
        for j in range(-int(span/.23),int(span/.23)+1):
            box(sign*3.51,3.29+i*.24,j*.23,.05,.24,.22,'957c5c',0)
    slope = atan(.65)
    for i in range(9):
        a = 2.82-i*.33
        box(0,5.05-a*.65,sign*a,7.88,.13,.47,'364047',0,sign*slope)
        for j in range(14):
            box((j-6.5)*.56,5.14-a*.65,sign*a,.555,.083,.45,
                pick(['48575f','56646a','4b5963','566168']),0,sign*slope)
    for x in [-3.9,3.9]:
        pole((x,5.19,0),(x,3.2,sign*3.02),.12,.12,'454b46',8)
    box(0,3.12,sign*2.95,7.9,.18,.14,'574a3a')
box(0,5.18,0,7.98,.19,.27,'637073',.06)
for k in range(7):
    box(2,4.36+k*.26,.96,.78,.26,.73,pick(stone),.025)
box(2,6.08,.96,.91,.16,.87,'655e55')
# Door, window, lintels, straps and latch.
box(-3.55,1.15,-.65,.15,2.35,1.35,'443c30')
for i in range(7):
    box(-3.63,1.1,-1.13+i*.16,.08,2.19,.155,rgb('285856',u(.8,1.18)),.009)
for y in [.35,1.83]:
    box(-3.68,y,-1,.04,.076,.52,'292d2b')
lump(-3.72,1.04,-.25,.07,.07,.07,'be9149',2)
for z,y,w in [(-.65,2.36,1.55),(1.09,2.36,1.42),(1.09,1.01,1.4)]:
    box(-3.57,y,z,.33,.18,w,'c5b8a1',.026)
box(-3.56,1.69,1.09,.15,1.2,1.13,'273f43')
for j in [-1,0,1]:
    box(-3.66,1.69,1.09+j*.54,.07,1.2,.055,'e2d9bc')
    box(-3.66,1.69+j*.57,1.09,.07,.055,1.14,'e2d9bc')
box(-3.67,1.85,-1.7,.23,.38,.24,'edaf53')
for y in [1.65,2.05]: box(-3.67,y,-1.7,.3,.07,.31,'403c34')
finish('Bothy')

# Pier, first board centred at the original deck origin.
for z in [-1.08,0,1.08]:
    box(9,-.22,z,18.55,.27,.18,'69503a')
for j in range(31):
    x = j*.6
    c = rgb('ad8257',u(.79,1.23))
    box(x,0,0,.585,.2,2.7,c,.024)
    for z in [-1.06,1.06]:
        pole((x,.099,z),(x,.105,z),.032,.031,'564a3e')
    for k in range(4):
        box(x+u(-.23,.23),.1,u(-.65,.65),u(.005,.017),.002,u(.28,1.35),rgb(c,u(.56,.82)),0)
for sign in [-1,1]:
    for j in range(5):
        x,z = .3+4.1*j,sign*1.25
        pole((x,-4,z),(x,.76,z),.172,.138,'78573d',12)
        pole((x,.76,z),(x,.78,z),.137,.129,'c69e69',12)
        pole((x,-4,z),(x,-.62,z),.18,.152,'43463d',12)
        for k in range(4):
            y = .41+.047*k
            pole((x,y,z),(x,y+.045,z),.163,.163,'c5aa79',12)
        if j>=2:
            for k in range(8):
                def rope(t):
                    return (x-4.1*t,.54-.34*sin(t*pi),z)
                pole(rope(k/8),rope((k+1)/8),.031,.031,'ba965f')
finish('Jetty')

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
