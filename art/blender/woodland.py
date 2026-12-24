"""Generate three detail levels of six trees and the bank vegetation. Run with Blender -b -P."""
import sys
from pathlib import Path
from math import sin, cos, pi
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mesh_tools import bpy, random, out, u, pick, V, rgb, add, finish, pole, colors, verts

up = V((0,1,0))
def radial(a):
    return V((cos(a),0,sin(a)))

def spray(origin, angle, size, pine, tint):
    # A folded, broken-edged spray with satellite shoots at its margins.
    along = radial(angle)
    across = radial(angle+pi/2)
    axis = (along + up*(u(.05,.52) if pine else u(-2.6,-.54))).normalized()
    normal = across.cross(axis)
    width = size*(.64 if pine else .74)
    mid = origin + axis*size*.45
    points = [mid + normal*size*.38]
    for i in range(16):
        a = (i+u(-.22,.22))*pi/8
        reach = u(.48,.83) if i%2 else u(.94,1.28)
        points.append(mid + axis*(cos(a)*size*reach) + across*(sin(a)*width*reach)
                      + normal*(size*u(-.32,.23)))
    add(points,[(0,i+1,(i+1)%16+1) for i in range(16)],tint)
    for i,p in enumerate(points):
        colors[i-len(points)] = rgb(tint, .84+.34*(p-origin).dot(axis)/size+u(-.1,.18))
    for i in range(1,17,2):
        base = points[i].lerp(mid,.25)
        tip = points[i]+axis*size*u(.16,.54)+normal*size*u(-.36,.32)
        side = across.lerp(normal,u(.12,.9))*size*u(.13,.32)
        bend = base.lerp(tip,.44)
        add([base,bend+side,tip,bend-side],[(0,1,2),(0,2,3)],rgb(tint,u(.85,1.44)))

def tree(pine, form):
    random.seed(420+form+10*pine)
    height = ([11,9.6,9.1] if pine else [9.4,10.5,9.8])[form]
    lean = [.18,.65,1.86][form]
    width = ([2.5,3.3,2.85] if pine else [1.6,2.32,2.1])[form]
    radius = (.255 if pine else .17)*[.9,1.12,1][form]
    def trunk(t):
        return up*(height*t)+V((lean*t**1.4+.17*sin(9*t),0,.24*sin(7*t)))
    def bark(t):
        return rgb(('70503c' if t<.46 else '996744') if pine else
                   ('897769' if t<.12 else 'd7ccaf'),u(.76,1.12))
    # Shared rings keep the bent trunk continuous even at a grazing angle.
    rings=[]
    for i in range(-1,11):
        t=.05+i*.095
        centre=trunk(t) if i>=0 else -up*.86
        r=radius*(1.07-t if i>=0 else 1.6)
        rings.extend(centre+radial(j*pi/5)*r for j in range(10))
    add(rings,[(k+j,k+(j+1)%10,k+10+(j+1)%10,k+10+j)
               for k in range(0,110,10) for j in range(10)],bark(0))
    for i in range(12):
        c=bark(i*.095)
        for j in range(10):
            colors[i*10+j]=rgb(c,u(.87,1.08))
    for i in range(10):
        t=.05+i*.095
        if not pine:
            for _ in range(2):
                p = trunk(t)+radial(u(0,6.28))*radius*(1.05-t)
                pole(p,p+up*u(.035,.12),.046,.021,'665947',4)
    for i in range(6):
        v=radial(i*1.047)*u(.42,.83)
        pole(trunk(.03),v-up*.32,radius*.62,.036,bark(0),5)
    for i in range(6):
        t=u(.16,.4)
        pole(trunk(t),trunk(t)+radial(i*2.4)*u(.3,.94)+up*u(-.3,.37),.064,.018,bark(t),4)
    limbs=[]
    shoots=[]
    for i in range(15):
        f=i/15
        t=(.38+.59*f if pine else .23+.69*f)+u(-.025,.025)
        a=i*2.4+u(-.34,.34)
        d=radial(a)
        span=width*(1-.76*f**2)*u(.67,1.11)
        rise=(u(.4,1.25) if pine else (1-t)*height*u(.48,.94))
        base=trunk(t)
        elbow=base+d*(span*.52)+up*(rise*(.18 if pine else .62))
        end=base+d*span+up*rise+radial(a+1.57)*u(-.42,.42)
        thick=(.09 if pine else .079)*(1-.54*f)
        limbs.append((base,elbow,end,a))
        pole(base,elbow,thick,thick*.72,bark(t),5)
        pole(elbow,end,thick*.74,.021,bark(t),4)
        # Paired side branches grow out of the crooked leader.
        for j in range(5):
            stem=elbow.lerp(end,j*.23)
            angle=a+(-1 if j%2 else 1)*u(.65,1.46)
            tip=stem+radial(angle)*u(.39,.96)+up*u(.12,.71)
            pole(stem,tip,.034,.012,bark(t),3)
            shoots.append((tip,angle,t))
        shoots.append((end,a,t))
    wood=len(verts)
    fans=[]
    for tip,a,t in shoots:
        hue=pick(['356448','416c4e','4c7650','345b49'] if pine else
                 ['769349','8da556','668542','97a95d'])
        tint=rgb(hue,u(.7,1.16)*(.7+.47*t))
        start=len(verts)
        spray(tip,a,u(.59,.99) if pine else u(.57,1.08),pine,tint)
        # Store the same spray centres and edge points for smaller versions.
        fans.append(([V((x,y,-z)) for x,z,y in verts[start:start+17]],tint))
    export_tree(pine,form,wood,'')
    for distant in [False,True]:
        n=2 if distant else 5
        for i in range(n):
            a,b=i/n,(i+1)/n
            if distant:
                p,q=trunk(a),trunk(b)
                for v in [radial(0),radial(pi/2)]:
                    add([p-v*radius*(1-a),p+v*radius*(1-a),q],[(0,1,2)],bark(a))
            else:
                pole(trunk(a),trunk(b),radius*(1.12-a),radius*(1.12-b),bark(a),4)
        if not distant:
            for base,elbow,end,a in limbs:
                v=radial(a+pi/2)*.08
                for d in [v,up*.08]:
                    add([base-d,base+d,elbow+d*.65,elbow-d*.65,end],
                        [(0,1,2,3),(2,3,4)],bark(.52))
        wood=len(verts)
        if distant:
            # Fold each bough around the same end point and trunk junction.
            for i,(base,elbow,end,a) in enumerate(limbs):
                side=radial(a+pi/2)*(1.41 if pine else 1.25)
                h=up*(.85 if pine else 1.56)
                tip=end+radial(a)*1.24
                add([base,end-side,end+h,end+side,tip,end-h*.77],
                    [(0,1,2),(0,2,3),(1,4,2),(2,4,3),(1,5,3)],
                    rgb(fans[i*6][1],.85))
        else:
            for pts,tint in fans:
                add([pts[i] for i in [0,1,2,3,5,7,8,9,11,13,15]],
                    [(0,i+1,(i+1)%10+1) for i in range(10)],tint)
                for j in range(1,12):
                    colors[-j]=rgb(tint,.72+.21*(1+sin(j*3.7)))
        export_tree(pine,form,wood,'Far' if distant else 'Mid')

def export_tree(pine,form,wood,suffix):
    obj=finish(('ScotsPine' if pine else 'SilverBirch')+str(form)+suffix)
    mesh=obj.data
    mesh.materials[0].use_backface_culling=False
    mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
    # UV.x distinguishes foliage from bark. UV.y controls species flexibility.
    uv=mesh.uv_layers.new()
    for loop in mesh.loops:
        uv.data[loop.index].uv=(float(loop.vertex_index>=wood),1 if pine else 0)
    obj.location=(form*10,0 if pine else 12,{'':0,'Mid':14,'Far':28}[suffix])

for pine in [True,False]:
    for form in range(3):
        tree(pine,form)
# Small opaque, double-sided plant clusters. All pivots sit at ground level.
def tuft(name):
    obj=finish(name)
    obj.location=(len(bpy.context.scene.objects)*2,0,0)
    obj.data.materials[0].use_backface_culling=False

def leaf(base,tip,side,col):
    mid=base.lerp(tip,.57)+up*.035
    add([base,mid-side,tip,mid+side],[(0,1,2),(0,2,3)],col)
    colors[-4]=rgb(col,.56)
    colors[-2]=rgb(col,1.3)

random.seed(218)
for name in ['Tussock','Sedge','Bracken','Ling','Sapling','Litter']:
    for j in range({'Tussock':23,'Sedge':18,'Bracken':5,'Ling':10,'Sapling':7,'Litter':14}[name]):
        a=j*2.4+u(-.3,.3)
        v,d=radial(a),radial(a+pi/2)
        o=v*u(.02,.21)-up*.045
        if name in ('Tussock','Sedge'):
            wet=name=='Sedge'
            h=u(.48,.99) if wet else u(.19,.55)
            m=o+up*h*.69+v*.07
            t=o+up*h+v*u(.13,.38)
            w=d*(.021 if wet else .028)
            col=pick(['71813c','9b9e53','8c9849'] if wet else ['a89b57','97a453','828644'])
            add([o-w,o+w,m+w*.65,m-w*.65,t],[(0,1,2,3),(3,2,4)],col)
            colors[-1]=rgb(col,1.4)
            if j%6==0:
                leaf(t-up*.035,t+up*.125,d*.023,'967344' if wet else 'c8ae67')
        elif name=='Bracken':
            end=o+up*u(.38,.61)+v*.54
            leaf(o,end,d*.024,'859046')
            for k in range(6):
                root=o.lerp(end,.22+k*.13)
                for sign in [-1,1]:
                    leaf(root,root+d*sign*(.22-.033*k)+v*.09+up*.04,v*.052,
                         pick(['567336','748d40','839740']))
        elif name=='Ling':
            tip=o+v*.24+up*u(.31,.59)
            leaf(o,tip,d*.064,'605d3c')
            for k in range(3):
                p=o.lerp(tip,.35+k*.21)
                q=p+d*(.13 if k%2 else -.13)+up*.15
                leaf(p,q,v*.065,'656438')
                leaf(q-up*.068,q+up*.071,d*.039,pick(['995d76','a67796','835877']))
        elif name=='Sapling':
            if j==0:
                pole(-up*.1,up*1.55,.045,.014,'89705b',4)
            p=up*(.27+j*.17)
            q=p+v*(.59-.05*j)+up*.26
            leaf(p,q,d*.035,'80684c')
            for k in range(5):
                t=p.lerp(q,.36+k*.15)
                leaf(t,t+radial(a+k*2.4)*.29+up*.19,d*.125,pick(['667d3e','809344','76894d']))
        else:
            root=radial(a)*u(.08,.49)+up*.017
            leaf(root,root+d*.22,v*.059,pick(['84663e','796039','594632']))
            if j==0:
                pole(root,root+v*.54+up*.05,.036,.021,'60442f',4)
    tuft(name)

bpy.ops.export_scene.gltf(filepath=str(out/'woodland.glb'),export_format='GLB',export_cameras=False)
