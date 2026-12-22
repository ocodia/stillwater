"""Generate the Style A angler and clinker-built rowing dinghy. Y up, metres."""
import sys
from pathlib import Path
from math import pi, sin, cos
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mesh_tools import bpy, here, rgb, add, finish, pole, box, V

target = here.parents[1]/'assets/models'
target.mkdir(parents=True,exist_ok=True)
gold, light, ochre = 'eaa424','f4b639','bd7618'
brass, cord, knit = '957348','ffe5af','b9a68b'
skin, hair, dark = 'eab18a','583628','312522'
pants, boot, sole = '2f5050','745943','453a32'
cap, band = '52654e','64775a'

def loft(rows,c,n=18,x=0):
    # Each cross-section specifies height, half-width, half-depth and forward offset.
    vertices,faces = [],[]
    for j,(y,w,d,z) in enumerate(rows):
        for i in range(n):
            a=2*pi*i/n
            vertices.append((x+w*sin(a),y,z+d*cos(a)))
            if j:
                p=j*n+i
                q=j*n+(i+1)%n
                faces.append((p-n,q-n,q,p))
    faces.extend([tuple(range(n)),tuple(range(len(vertices)-n,len(vertices)))])
    add(vertices,faces,c)

def oval(x,y,z,w,h,d,c,n=12):
    loft([(y+h*sin(a),w*cos(a),d*cos(a),z)
          for a in [pi*(k/8-.5) for k in range(1,8)]],c,n,x)

def trim(points,r,c,n=7):
    for a,b in zip(points,points[1:]):
        pole(a,b,r,r,c,n)

def part(name,loc,smooth=True):
    obj=finish(name)
    obj.location=(loc[0],-loc[2],loc[1])
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth=len(poly.vertices)<=4
    return obj

# Torso and flared skirt. The front fastening and rear hood are visible on orbit.
loft([(.875,.232,.165,0),(.89,.244,.174,0),(1.05,.233,.164,0),
      (1.34,.208,.151,0),(1.47,.241,.155,0),(1.52,.229,.141,0),
      (1.57,.154,.122,0),(1.585,.098,.098,0)],gold,28)
loft([(.875,.234,.169,0),(.883,.244,.175,0),(.895,.245,.176,0)],ochre,28)
trim([(0,.89,.174),(0,1.33,.152),(0,1.47,.156),(0,1.54,.135)],.009,ochre)
for i in range(5):
    oval(.014,.978+.116*i,.177-.005*i,.014,.014,.012,brass,10)
for side in [-1,1]:
    x=.146*side
    box(x,1.05,.13,.123,.148,.033,'d89321',.015)
    box(x,1.112,.145,.132,.048,.024,light,.011)
    oval(x,1.102,.161,.009,.009,.007,brass,8)
# Folded hood with a soft point, raised collar and a centre seam.
loft([(1.292,.032,.026,-.161),(1.332,.112,.052,-.162),
      (1.421,.198,.074,-.147),(1.526,.247,.104,-.125),
      (1.593,.223,.095,-.113),(1.635,.182,.071,-.093),
      (1.638,.161,.052,-.089)],'e0991e',24)
trim([(0,1.306,-.19),(0,1.345,-.221),(0,1.44,-.228),
      (0,1.525,-.23),(0,1.593,-.211),(0,1.63,-.171)],.0045,'cd8621')
loft([(1.505,.165,.14,0),(1.6,.187,.161,-.014),(1.624,.182,.15,-.016)],light,24)
loft([(1.589,.112,.11,.024),(1.65,.104,.093,.024),(1.67,.095,.091,.024)],knit)
for side in [-1,1]:
    x=side*.083
    trim([(x,1.602,.126),(x*.94,1.545,.155),(x*.89,1.431,.159)],.006,cord)
    oval(x*.89,1.43,.159,.013,.018,.014,cord,8)
part('Oilskin',(0,0,0))

loft([(1.624,.073,.072,.024),(1.669,.073,.074,.025),
      (1.687,.104,.115,.032),(1.756,.139,.137,.023),
      (1.87,.15,.149,.009),(1.967,.123,.124,0),(1.995,.062,.06,0)],skin,24)
oval(0,1.846,-.05,.157,.161,.136,hair,18)
for s in [-1,1]:
    oval(s*.147,1.78,.004,.039,.047,.029,skin)
    oval(s*.155,1.781,.025,.018,.024,.011,'ce8769',8)
    oval(s*.135,1.843,.056,.026,.064,.04,hair)
    oval(s*.061,1.805,.158,.0105,.017,.008,dark,10)
    trim([(s*.037,1.844,.157),(s*.06,1.853,.15),(s*.084,1.85,.138)],.006,hair)
    for j in range(3):
        oval(s*(.027+j*.04),1.747+.008*(j%2),-.148+.022*j,.041,.05,.031,hair,9)
oval(0,1.773,.167,.024,.027,.036,'e1a07a')
trim([(-.031,1.725,.154),(-.012,1.719,.158),(.011,1.719,.158),(.031,1.728,.154)],.0035,'a15e48')
for i in range(5):
    oval(-.105+.048*i,1.888+.021*sin(i),.123-.017*abs(i-2),.053,.036,.032,hair)
loft([(1.884,.169,.174,-.011),(1.963,.172,.174,-.024),
      (2.023,.136,.14,-.035),(2.067,.079,.087,-.04),(2.077,.032,.037,-.043)],cap,24)
loft([(1.876,.165,.172,-.007),(1.887,.185,.19,-.007),
      (1.947,.183,.191,-.014),(1.959,.17,.176,-.019)],band,26)
for i in range(32):
    a=2*pi*i/32
    pole((.184*sin(a),1.89,.19*cos(a)-.007),(.183*sin(a),1.943,.19*cos(a)-.014),
         .002,.002,'5b6d51',4)
part('AnglerHead',(0,0,0))

# Shared left/right meshes use local shoulder, elbow, hip and knee origins.
loft([(-.325,.066,.065,0),(-.29,.078,.08,0),(-.096,.089,.094,0),
      (.007,.086,.087,0),(.046,.062,.063,0),(.069,.019,.019,0)],gold)
part('Sleeve',(.243,1.504,0))
loft([(-.233,.071,.074,.018),(-.149,.076,.08,.008),
      (-.035,.079,.078,0),(.028,.068,.067,0),(.053,.034,.035,0)],gold)
loft([(-.241,.069,.074,.019),(-.233,.083,.087,.019),
      (-.168,.085,.087,.012),(-.16,.079,.079,.012)],light)
oval(.082,-.201,.019,.011,.014,.014,brass)
oval(0,-.289,.029,.05,.092,.059,skin)
oval(-.038,-.282,.064,.028,.048,.029,skin)
part('Cuff',(.243,1.21,0))
loft([(-.491,.059,.06,0),(-.456,.076,.075,0),(-.367,.074,.081,0),
      (-.1,.089,.095,0),(0,.091,.091,0),(.068,.064,.062,0)],pants)
part('Thigh',(.104,.99,0))
loft([(-.27,.072,.073,0),(-.11,.077,.078,0),(-.018,.08,.082,0),
      (.053,.065,.064,0)],pants)
loft([(-.506,.078,.131,.052),(-.471,.086,.144,.056),(-.437,.085,.134,.052),
      (-.404,.079,.098,.019),(-.369,.072,.079,-.002),(-.19,.087,.092,0),
      (-.158,.091,.094,0)],boot)
loft([(-.19,.09,.095,0),(-.157,.096,.1,0),(-.147,.087,.093,0)],'8a6a4c')
loft([(-.53,.082,.142,.057),(-.518,.092,.152,.058),(-.492,.091,.15,.058)],sole)
part('Wellies',(.104,.53,0))

# Bow is -X. The rows below are measured along the keel.
oak, edge, umber, iron = 'b48151','d7ab75','765036','515653'
stations=[(-2.04,.025),(-1.92,.212),(-1.73,.395),(-1.47,.557),(-1.18,.673),
          (-.84,.752),(-.46,.793),(0,.805),(.43,.798),(.78,.761),
          (1.12,.69),(1.45,.59),(1.74,.502),(1.96,.43)]
def sheer(x):
    return .353+.095*(x/2)**2-.024*x

def sweep(rings,c):
    size=len(rings[0])
    faces=[tuple(range(size))]
    for j in range(1,len(rings)):
        for i in range(size):
            a=j*size+i
            b=j*size+(i+1)%size
            faces.append((a-size,b-size,b,a))
    faces.append(tuple(range((len(rings)-1)*size,len(rings)*size)))
    add([p for ring in rings for p in ring],faces,c)

def hullpoint(x,r,t,off,side):
    return (x*(.87+.13*t),-.235+(sheer(x)+.235)*t,side*(r*(.61+.39*t**.62)+off))
for side in [-1,1]:
    for j,c in enumerate(['785137','92613d','a67349','bb8556','c79360']):
        start,end=j/5,(j+1)/5
        section=[(start,-.046),(start,.013),(start+.018,.029),(end,.003),(end,-.046)]
        sweep([[hullpoint(x,r,t,offset,side) for t,offset in section] for x,r in stations],c)
    # Rounded rubbing strip and inner gunwale.
    sweep([[(x,sheer(x)+y,side*(r+d)) for d,y in [
        (-.092,-.044),(.035,-.044),(.047,-.03),(.047,.009),(.03,.026),(-.075,.026),(-.092,.011)]]
        for x,r in stations],edge)
    sweep([[hullpoint(x,r,t,d,side) for t,d in [(.86,.012),(.86,.026),(.90,.021),(.90,.007)]]
           for x,r in stations],umber)
    for x,r in stations[2:-1:2]:
        a,b=[hullpoint(x,r,t,-.058,side) for t in [.45,.99]]
        pole(a,b,.043,.039,oak,7)
        oval(x,sheer(x)+.025,side*(r-.04),.012,.004,.012,iron,8)
# Floorboards follow the taper of the hull. The subfloor occludes waves.
sweep([[(x*.955,y,side*r*.824) for side,y in [(-1,.058),(1,.058),(1,.105),(-1,.105)]]
       for x,r in stations],'65422b')
for i in range(-5,6):
    z=i*.118
    rows=[[(x*.95,y,z+d) for d,y in [(-.056,.094),(.056,.094),(.056,.118),(-.056,.118)]]
          for x,r in stations if r*.83>abs(z)+.024]
    if len(rows)>1:
        sweep(rows,rgb(oak,1+.07*sin(i*3.8)))
for x,r in [stations[-1],stations[0]]:
    sweep([[hullpoint(x,r,t,d,side) for d,side in [(0,-1),(0,1),(-.014,1),(-.014,-1)]]
           for t in [.03,.25,.6,1]],umber)
# Transom, stem, stern cleat and bow ring.
sweep([[(x-.075,y,-w),(x,y,-w),(x,y,w),(x-.075,y,w)]
       for x,y,w in [(1.71,-.23,.27),(1.85,.11,.37),(1.96,.41,.437)]],oak)
box(1.923,.404,0,.114,.062,.901,edge)
pole((-1.76,-.216,0),(-2.039,.52,0),.046,.057,oak,10)
box(1.793,.295,0,.27,.091,.76,oak)
box(1.791,.369,0,.06,.079,.054,iron)
box(1.791,.404,0,.07,.03,.196,iron)
for i in range(14):
    def hoop(j):
        a=2*pi*j/14
        return (-2.043+.049*cos(a),.367+.057*sin(a),0)
    pole(hoop(i),hoop(i+1),.011,.011,iron,6)
for x in [-.85,.75]:
    box(x,.225,0,.294,.08,1.32,umber)
    box(x,.267,0,.34,.066,1.39,edge,.015)
    for s in [-1,1]:
        for dx in [-.105,.105]:
            oval(x+dx,.301,s*.597,.012,.004,.012,iron,8)
for s in [-1,1]:
    box(.96,.383,s*.72,.13,.052,.11,iron)
    for dx in [-.047,.047]:
        pole((.96+dx,.38,s*.72),(.96+dx,.477,s*.72),.012,.014,iron)
part('ClinkerHull',(0,0,0),False)

# Each oar has its origin at the rowlock. Positive Z points outboard.
pole((0,0,-.592),(0,0,.965),.027,.039,'c9985c',12)
pole((0,0,-.603),(0,0,-.358),.032,.032,'dab27b',12)
pole((0,0,-.11),(0,0,.128),.038,.039,umber,12)
for z in [-.115,.119]:
    pole((0,0,z),(0,0,z+.012),.04,.04,iron,10)
sweep([[(w*cos(a*pi/6),d*sin(a*pi/6),z) for a in range(12)]
       for z,w,d in [(.69,.034,.035),(.86,.056,.04),(1.035,.116,.035),
                     (1.3,.128,.024),(1.338,.097,.018)]],'d5a263')
part('AshOar',(.96,.437,.72))

# Complete the editable display pair using linked copies at the opposite pivots.
scene=bpy.context.scene
for obj in list(scene.objects):
    if obj.name in ('Cuff','Sleeve','Thigh','Wellies','AshOar'):
        other=obj.copy()
        other.name=obj.name+'Opposite'
        scene.collection.objects.link(other)
        axis=1 if obj.name=='AshOar' else 0
        other.location[axis]*=-1
        other.scale[axis]=-1
    if obj.name in ('AnglerHead','Oilskin','Cuff','Sleeve','Thigh','Wellies'):
        obj.location.y+=2.55
        if obj.name not in ('AnglerHead','Oilskin'):
            other.location.y+=2.55
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.shading.color_type='VERTEX'
        space.overlay.show_overlays=False
        space.region_3d.view_distance=5.6
        space.region_3d.view_location=(0,1.2,.75)
        space.region_3d.view_rotation=V((.49,1,-.4)).to_track_quat('-Z','Y')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(here/'angler.blend'),compress=True)
for obj in scene.objects:
    obj.select_set(not obj.name.endswith('Opposite'))
bpy.ops.export_scene.gltf(filepath=str(target/'angler.glb'),export_format='GLB',use_selection=True,export_cameras=False)
