"""Build the editable fish library and its one-mesh-per-species GLB."""
from pathlib import Path
from math import sin, cos, pi
import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)

# Stations in thousandths of a body length, measured backwards from the lip.
X = [0, 8, 28, 65, 105, 155, 210, 265, 335, 410, 490, 560, 630, 700, 755, 795, 820]
# Crown, underside, half beam, then belly / lateral line / back colours.
profiles = {
    'BrownTrout': (
        [0,12,28,50,69,86,102,112,119,116,103,85,65,46,41,48,53],
        [0,14,30,46,63,80,95,105,110,107,96,79,57,39,36,43,48],
        [0,14,24,36,45,54,63,68,71,69,62,52,39,25,16,9,2],
        ('fff0c8','cda054','514636')),
    'EuropeanPerch': (
        [0,13,26,48,70,100,133,158,173,167,146,116,86,60,47,54,58],
        [0,15,26,44,66,86,102,115,124,121,108,90,65,46,39,45,54],
        [0,13,22,36,48,60,71,76,80,77,70,57,43,29,18,10,2],
        ('fff2c4','c2b55b','394938')),
    'ArcticChar': (
        [0,11,25,46,66,83,99,111,116,113,99,82,62,45,39,46,54],
        [0,13,28,46,62,79,94,105,111,107,94,78,57,40,33,40,50],
        [0,13,23,34,43,52,61,67,70,67,60,50,37,24,15,9,2],
        ('ffb469','959063','2d4749')),
}


def rgb(code):
    return np.array(list(bytes.fromhex(code)), float)


def paint(name, top, bottom, palette):
    # Lower half is a planar projection on both flanks. The upper strip
    # maps along fin rays, with a separate patch for the amber eyes.
    y, x = np.mgrid[:512,:1024] + .5
    y -= 216
    h = y / np.maximum(1, np.where(y > 0, np.interp(x,X,top), np.interp(x,X,bottom)))
    pixels = np.zeros((512,1024,3)) + rgb(palette[1])

    def mix(code, amount):
        pixels[:] += (rgb(code) - pixels) * np.clip(amount,0,1)[...,None]

    mix(palette[0], -h)
    mix(palette[2], h * 1.1)
    if name == 'ArcticChar':
        mix('f1783d', np.exp(-((h+.67)/.4)**2) * .88 * np.clip((x-135)/145,0,1))
    if name == 'EuropeanPerch':
        for i, centre in enumerate([258,386,520,636,731]):
            width = (38-i*4) * np.sqrt(np.maximum(0, h+.65))
            offset = x-centre+y*.16+4*np.sin(y/28+i)
            mix('303f36', .84*np.clip((width-abs(offset))/10,0,1)*np.clip((h+.68)*2,0,1))
    else:
        rng = np.random.default_rng(57)
        spots = []
        for _ in range(650):
            a = rng.uniform(153,786)
            b = rng.uniform(-55,112)
            height = b / np.interp(a,X,top)
            if not -.48 < height < .94 or (a < 224 and (b < -6 or name == "ArcticChar")):
                continue
            r = rng.uniform(4,9) * (1-.29*abs(height))
            if any((a-u)**2+(b-v)**2 < (r+s+(11 if name == "BrownTrout" else 18))**2 for u,v,s in spots):
                continue
            spots.append((a,b,r))
            patch = pixels[int(b)+202:int(b)+231,int(a)-14:int(a)+15]
            j,k = np.mgrid[:29,:29]
            d = np.hypot((j-14)*.94,k-14)
            if name == 'BrownTrout':
                colour = 'b13621' if height < .21 and rng.random() < .64 else '34291e'
                halo = 'ffdf96'
            else:
                colour, halo = 'f0cd8b','b99463'
                r *= .83
            for code, radius in [(halo,r*1.35),(colour,r)]:
                patch += (rgb(code)-patch)*np.clip(radius-d+.6,0,1)[...,None]
    # Scalloped scales, lateral line, operculum, cheek, nostril and jaw.
    scales = np.cos(y*.75)+np.cos(x*.64+np.pi*np.floor(y/8.38))
    pixels += (scales*3*np.clip((x-210)/60,0,1))[...,None]
    mix('fff1bf', .26*np.exp(-((y-7-9*np.sin(x/140))/1.7)**2)*(x>217))
    gill = x-211+.006*(y+1)**2
    for offset, strength in [(0,.8),(32,.33)]:
        mix('ffeaba', .52*np.exp(-((gill+offset-5)/4)**2))
        mix('38291f', strength*np.exp(-((gill+offset)/3)**2))
    jaw = y+4+.18*x+.0025*np.maximum(x-74,0)**2
    mix('ffe5b9', .8*np.exp(-((jaw+6)/4)**2)*(x<111))
    mix('382119', .95*np.exp(-(jaw/3)**2)*np.clip((116-x)/11,0,1))
    mix('362614', np.exp(-((x-48)/5)**2-((y-12)/3)**2))

    tail = fin_colours[name][int(name == 'EuropeanPerch')][0]
    mix(tail, np.clip((x-744+.32*abs(y))/79,0,1)**1.5)
    # Two fin swatches per species, dorsal and ventral.
    pixels = np.pad(pixels,((0,512),(0,0),(0,0)),mode="constant")
    for i, pair in enumerate(fin_colours[name]):
        v,u = np.mgrid[:384,:416]
        ray = np.cos(u/414*2*pi*10)
        strip = pixels[544:928,i*416:(i+1)*416]
        strip[:] = rgb(pair[0]) + (rgb(pair[1])-rgb(pair[0]))*(v/384)[...,None]
        strip *= (.98+.09*ray-.18*(ray>.89))[...,None]
        if name == 'BrownTrout' and i == 0:
            strip[np.hypot((u+33*(v//82))%83-41,v%82-41)<12] *= .38
        if name == 'ArcticChar' and i == 1:
            strip[u<52] *= .45
            strip[u<31] = rgb('fff6df')
    j,k = np.mgrid[-90:90,-90:90]
    eye = pixels[624:804,840:1020]
    d = np.hypot(j,k)
    eye[:] = rgb('372b1c')
    eye[d<69] = rgb('f7b844')
    eye[d<49] = rgb('10181b')
    eye[np.hypot(j-22,k+19)<10] = rgb('fffbe8')
    image = bpy.data.images.new(name+' skin',1024,1024,alpha=False)
    data = np.ones((1024,1024,4),np.float32)
    data[:,:,:3] = np.clip(pixels/255,0,1)
    image.pixels.foreach_set(data.ravel())
    image.pack()
    mat = bpy.data.materials.new(name)
    if not mat.node_tree:
        mat.use_nodes = True
    nodes = mat.node_tree.nodes
    tex = nodes.new('ShaderNodeTexImage')
    tex.location = (-420,290)
    tex.image = image
    shader = nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .69
    mat.node_tree.links.new(tex.outputs[0],shader.inputs['Base Color'])
    return mat


fin_colours = {
    'BrownTrout': [('96703a','dfae56'),('b87733','ebbb62')],
    'EuropeanPerch': [('595942','c6af64'),('bc5228','ff943e')],
    'ArcticChar': [('364e50','c18b51'),('aa4624','ff9351')],
}


def build(name, index):
    top, bottom, beam, palette = profiles[name]
    verts, uv, faces = [], [], []

    def point(x,y,z,u,v):
        verts.append((-x/1000,-z/1000,y/1000))
        uv.append((u/1024,v/1024))
        return len(verts)-1

    def join(a,b):
        for i in range(len(a)-1):
            face = tuple(dict.fromkeys([a[i],a[i+1],b[i+1],b[i]]))
            if len(face)>2:
                faces.append(face)

    last = None
    for x,t,b,w in zip(X,top,bottom,beam):
        ring = []
        for i in range(20 if t else 1):
            a = pi*i/10
            y = (t-b+(t+b)*cos(a))/2
            # Sweep the caudal joint back along the middle rays.
            station = x + (x-755)*.34*sin(a)**2 if x>755 else x
            ring.append(point(station,y,w*sin(a),station,y+216))
        ring = ring+[ring[0]] if t else ring*21
        if last:
            join(ring,last)
        last = ring

    # Close the narrow trailing edge where the tail web intersects the body.
    for i in range(10):
        faces.append(tuple(dict.fromkeys([last[20-i], last[19-i], last[i+1], last[i]])))

    perch = name == 'EuropeanPerch'
    for side in [-1,1]:
        for radius,depth in [(23,37),(19,46),(12,51),(0,54)]:
            ring = []
            for i in range(16 if radius else 1):
                a = i*pi/8
                dx,dy = radius*cos(a),radius*sin(a)
                ring.append(point(105+dx,23+dy,side*(depth+.22*dx-.17*dy),930+dx*3.6,714+dy*3.6))
            ring = ring+[ring[0]] if radius else ring*17
            if radius<23:
                if side > 0:
                    join(ring,last)
                else:
                    join(last,ring)
            last = ring

    # Fan each web from the root to a sequence of lobe or spine tips.
    def fan(start,end,tips,warm=False,side=0,spines=False):
        for j,v in enumerate([0,.48,1]):
            row = []
            for i,(x,y) in enumerate(tips):
                u = i/(len(tips)-1)
                a,b = np.add(np.multiply(start,1-u),np.multiply(end,u))
                if spines and i%2:
                    y -= 18
                z = side*(start_z+v*(76-26*u)+sin(pi*v)*13)
                row.append(point(a+(x-a)*v,b+(y-b)*v,z,416*warm+6+403*u,551+368*v))
            if j:
                join(prev,row)
            prev = row

    start_z = 0
    fork = [963,917,929][index]
    fan((763,39),(763,-34),[(928,110),(986,139),(1000,130),(989,86),(fork+11,34),
        (fork,3),(fork+11,-29),(989,-79),(999,-120),(983,-128),(927,-103)],perch)
    if perch:
        fan((232,120),(555,106),[(254+13*i,175+112*sin(pi*(i+1)/23)**.62-2*i) for i in range(23)],spines=True)
        fan((549,102),(709,48),[(596,171),(639,191),(659,188),(688,159),(724,95),(721,69)])
    else:
        fan((315,101),(518,80),[(377,181),(412,211),(433,216),(451,204),(474,174),(499,132),(528,99)])
        fan((647,49),(738,35),[(680,79),(704,85),(720,79),(732,56),(745,48)])
    fan((551,-73),(701,-39),[(604,-135),(645,-164),(669,-166),(679,-145),(687,-108),(708,-60)],True)
    for side in [-1,1]:
        start_z = 15
        x = 281 if perch else 427
        fan((x,-81),(x+76,-69),[(x+71,-174),(x+111,-195),(x+127,-186),(x+126,-162),(x+94,-111)],True,side)
        start_z = 43
        fan((213,-35),(248,-57),[(351,-52),(378,-68),(366,-91),(334,-108),(288,-97)],True,side)

    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    layer = mesh.uv_layers.new()
    for loop in mesh.loops:
        layer.data[loop.index].uv = uv[loop.vertex_index]
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.materials.append(paint(name,top,bottom,palette))
    obj = bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    obj.location.z = (1-index)*.55


for index,name in enumerate(profiles):
    build(name,index)
# Open the source in side view, displaying the packed skins.
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        view = area.spaces.active
        view.shading.color_type = 'TEXTURE'
        view.overlay.show_overlays = False
        view.region_3d.view_rotation = (.70710678,.70710678,0,0)
        view.region_3d.view_perspective = 'ORTHO'
        view.region_3d.view_location = (-.5,0,0)
        view.region_3d.view_distance = 1.9

bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'fish.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(HERE.parent.parent/'assets/models/fish.glb'),export_format='GLB')
