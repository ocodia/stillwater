"""Bothy and jetty in local metres. Keep the two pivots used by landing.js."""
from math import pi, sin, cos, atan
from random import Random
from mesh_tools import V, rgb, add, finish, box, pole, lump, verts, colors

# UV0 follows the dominant face and grain. UV1 identifies the finish and
# carries a per-piece offset. Keep these codes in sync with landing-material.js.
STONE, WOOD, END, PAINT, SLATE, IRON, ROPE, TRIM, MORTAR, GLASS, PLAIN, LAMP = range(12)
level = 0
rng = Random(1741)
u, pick = rng.uniform, rng.choice
tags = []

def tag(kind, axis=1, centre=(0,0,0)):
    tags.extend([(kind,axis,centre,rng.random())]*(len(verts)-len(tags)))

def block(kind, x,y,z,w,h,d,c, bevel=.008, axis=1, pitch=0):
    if level and kind == SLATE and h < .05:
        # Only the upper face of each slate is visible at boat distance.
        if level == 2:
            rng.random()  # consume the piece seed at every level
            return
        corners=[(x+i*w/2,y+.023*cos(pitch)-k*d/2*sin(pitch),
                  z+.023*sin(pitch)+k*d/2*cos(pitch)) for i,k in [(-1,-1),(-1,1),(1,1),(1,-1)]]
        add(corners,[(0,1,2,3)],c)
    else:
        box(x,y,z,w,h,d,c,0 if level else bevel,pitch)
    tag(kind,axis,(x,y,z))

def rod(kind,a,b,r,s,c,n=8):
    pole(a,b,r,s,c,min(n,6 if level==1 else 4) if level else n)
    axis=max(range(3),key=lambda i: abs(b[i]-a[i]))
    tag(kind,axis,a)

def export_mesh(name):
    mesh=finish(name).data
    mesh.update()
    mesh.uv_layers.new(name='Surface')
    mesh.uv_layers.new(name='Finish')
    uv,mask=mesh.uv_layers
    for face in mesh.polygons:
        normal=face.normal
        axes=(abs(normal.x),abs(normal.z),abs(normal.y))
        side=axes.index(max(axes))
        for i in face.loop_indices:
            idx=mesh.loops[i].vertex_index
            kind,axis,origin,seed=tags[idx]
            x,z,y=mesh.vertices[idx].co
            p=(x-origin[0],y-origin[1],-z-origin[2])
            a,b=[j for j in range(3) if j!=side]
            if kind in (WOOD,PAINT,ROPE):
                if side==axis and kind==WOOD:
                    kind=END
                elif b==axis:
                    a,b=b,a
            uv.data[i].uv=(p[a],1-p[b])
            mask.data[i].uv=(kind,1-seed)
    tags.clear()

stone=['867f73','9a9282','afa08a','958c80','a79b86','857e77','aaa18e','928572']

def rock(front,sign,mid,y,w,h,depth=.28,colour=None):
    # Cropped corners, tapered beds and an inset face catch oblique light.
    a,b=w/2,h/2
    c=min(a*.47,b*.49)
    cuts=[u(.16,1)*c for _ in range(8)]
    outline=[(-a+cuts[0],-b),(a-cuts[1],-b),(a,-b+cuts[2]),(a,b-cuts[3]),
             (a-cuts[4],b),(-a+cuts[5],b),(-a,b-cuts[6]),(-a,-b+cuts[7])]
    face=(3.53 if front else 2.53)+u(-.019,.024)
    v,faces=[],[]
    for k in range(3):
        for x,t in outline:
            inset=u(.011,.032) if k==2 else 0
            length=mid+x*(1-inset/a)
            height=y+t*(1-inset/b)+u(-.009,.009)
            d=sign*(face+(-depth if k==0 else u(-.047,-.025) if k==1 else u(-.008,.008)))
            v.append((d,height,length) if front else (length,height,d))
    for k in (0,8):
        for i in range(8):
            j=(i+1)%8
            faces.append((k+i,k+j,k+8+j,k+8+i))
    faces.extend([tuple(range(8)),tuple(range(16,24))])
    tint=colour or pick(stone)
    if level:
        # The mortar core closes the back. Retain each face and the
        # silhouette of its chipped corners, dropping the hidden depth.
        for _ in range(24):
            rng.random()
        if level==1:
            add(v[8:], [tuple(i-8 for i in f) for f in faces[8:16]] + [tuple(range(8,16))],tint)
            for i in range(8):
                colors[-16+i]=rgb(tint,.76)
            tag(STONE)
        else:
            rng.random()
        return
    add(v,faces,tint)
    for i in range(24):
        colors[-24+i]=rgb(colors[-24+i],(.59,.83,1)[i//8]*u(.93,1.06))
    tag(STONE)

def wall(front,sign,start,end,low,high):
    # Each wall section has its own backing so openings have real depth.
    mid=(start+end)*.5
    if front:
        block(MORTAR,sign*3.26,(low+high)/2,mid,.39,high-low,end-start,'968b79' if level==2 else '6c6559',0)
    else:
        block(MORTAR,mid,(low+high)/2,sign*2.26,end-start,high-low,.39,'968b79' if level==2 else '6c6559',0)
    y=low
    while y<high-.001:
        h=u(.245,.405)
        if high-y-h<.21: h=high-y
        x=start
        while x<end-.001:
            width=u(.38,.95)
            if end-x-width<.28: width=end-x
            halves=2 if h>.33 and width<.8 and rng.random()<.28 else 1
            for n in range(halves):
                rock(front,sign,x+width/2,y+h*(n+.5)/halves,width-.016,h/halves-.017)
            x+=width
        y+=h

def bothy(detail=0):
    global level
    level=detail
    rng.seed(1741)
    # Front wall piers, head and apron. Leave both openings empty.
    for a,b in [(-2.04,-1.32),(.02,.48),(1.70,2.04)]:
        wall(True,-1,a,b,-.26,2.48)
    wall(True,-1,.48,1.70,-.26,.89)
    wall(True,-1,-2.04,2.04,2.48,3.26)
    wall(True,1,-2.04,2.04,-.26,3.26)
    for sign in [-1,1]:
        wall(False,sign,-3.08,3.08,-.26,3.26)
        # Reserve the full corner for quoins, with a recessed mortar core.
        for end in [-1,1]:
            block(MORTAR,sign*3.25,1.5,end*2.24,.39,3.5,.43,'655d55',0)
            for i in range(9):
                rock(True,sign,end*2.286,i*.39-.06,.475,.367,.435,
                     pick(['b2a590','a69983','a2947e']))
        # Vertical gable boards stop at the rake of the roof.
        for j in range(-13,14):
            z=j*.19
            h=1.85-.65*abs(z)
            block(WOOD,sign*3.46,3.19+h/2,z,.105,h,.186,pick(['78614b','907457','85694f']),.006)
        block(WOOD,sign*3.51,3.22,0,.13,.15,5.18,'66503a',.012,2)
        slope=atan(.65)
        block(SLATE,0,4.04,sign*1.51,7.86,.115,3.63,'303a40',0,1,sign*slope)
        for row in range(12):
            a=2.88-row*.25
            x=-3.94
            while x<3.939:
                w=.205 if row%2 and x==-3.94 else .41
                if 3.94-x-w<.15: w=3.94-x
                block(SLATE,x+w/2,5.12-.65*a+u(-.006,.006),sign*(a+u(-.012,.012)),
                      w-.007,.046,.39,pick(['45545f','56656d','434e58','505e69','4b5b62']),0,1,sign*(slope-.069))
                x+=w
        for end in [-1,1]:
            block(WOOD,end*3.94,4.02,sign*1.49,.115,.195,3.66,'685440',.012,2,sign*slope)
        block(WOOD,0,3.055,sign*2.974,7.96,.19,.14,'574a3a',.01,0)
        for i in range(13):
            block(WOOD,-3.66+i*.61,3.16,sign*2.71,.104,.135,.55,'514032',.009,2,sign*slope)
    for i in range(13):
        block(SLATE,-3.69+i*.615,5.135,0,.612,.18,.32,'637073',.035,0)
    for k in range(7):
        block(STONE,2,4.36+k*.26,.96,.78,.25,.73,pick(stone),.021)
    block(IRON,2,4.51,.96,1.02,.10,1.14,'484b48',.005,1,atan(.65))
    for x in [1.62,2.38]:
        block(STONE,x,6.08,.96,.16,.17,.91,'776f67',.016)
    for z in [.60,1.32]:
        block(STONE,2,6.08,z,.61,.17,.19,'776f67',.016)
    block(PLAIN,2,6.01,.96,.59,.03,.55,'24211f')
    # Deep stone reveals and timber frame. Original face and lamp centres.
    for z,w in [(-.65,1.34),(1.09,1.22)]:
        block(STONE,-3.345,2.38,z,.52,.20,w+.29,'b6aa93',.023)
        for edge in [-1,1]:
            block(TRIM,-3.31,1.15 if z<0 else 1.66,z+edge*(w/2-.046),
                  .26,2.29 if z<0 else 1.25,.10,'503d2e' if z<0 else 'd6ccb1')
    block(STONE,-3.39,.967,1.09,.59,.16,1.4,'b1a48d',.022)
    block(STONE,-3.41,-.021,-.65,.61,.115,1.39,'958776',.016)
    block(TRIM,-3.21,1.15,-.65,.09,2.24,1.19,'403429')
    for i in range(7):
        block(PAINT,-3.299,1.148,-.65+(i-3)*.165,.092,2.217,.163,
              rgb('30605b',u(.83,1.13)),.006)
    for y in [.35,1.83]:
        block(IRON,-3.365,y,-.976,.04,.076,.55,'373a36')
    if not level:
        # Cast latch plate, pivot, thumb lever and bowed grip.
        block(IRON,-3.365,1.04,-.23,.036,.266,.104,'453a2e')
        rod(IRON,(-3.39,1.087,-.23),(-3.47,1.087,-.23),.028,.025,'ac7943')
        rod(IRON,(-3.465,1.087,-.23),(-3.465,1.04,-.394),.026,.019,'c99b59')
        rod(IRON,(-3.39,.947,-.23),(-3.472,.947,-.23),.019,.019,'876038')
        rod(IRON,(-3.472,.947,-.23),(-3.47,1.087,-.23),.021,.021,'bc8d50')
        for y in [.35,1.83]:
            rod(IRON,(-3.413,y-.105,-1.25),(-3.413,y+.105,-1.25),.034,.034,'453729',10)
            for z in [-1.17,-1.026,-.764]:
                rod(IRON,(-3.383,y,z),(-3.401,y,z),.018,.013,'947047')
    # A dark inner reveal behind the glass keeps the room closed.
    block(PLAIN,-3.116,1.66,1.09,.07,1.27,1.18,'171b1a',0)
    block(GLASS,-3.218,1.66,1.09,.08,1.26,1.16,'334749')
    for j in [-1,0,1]:
        block(TRIM,-3.296,1.66,1.09+j*.54,.087,1.25,.051,'e2d9bc')
        block(TRIM,-3.296,1.66+j*.594,1.09,.087,.061,1.14,'e2d9bc',.006,2)
    # Wall bracket and tapered hood around the illuminated panels.
    block(LAMP,-3.737,1.85,-1.7,.208,.32,.208,'d6a361')
    for y in [1.674,2.026]:
        block(IRON,-3.737,y,-1.7,.288,.045,.288,'3b3830')
    if level!=2:
        block(IRON,-3.574,2.107,-1.7,.118,.285,.085,'433e35')
        block(IRON,-3.769,2.22,-1.7,.381,.047,.062,'39332e')
        rod(IRON,(-3.586,2.039,-1.7),(-3.81,2.22,-1.7),.019,.019,'6b5841')
        rod(IRON,(-3.737,2.11,-1.7),(-3.737,2.22,-1.7),.024,.024,'957752')
        rod(IRON,(-3.737,2.044,-1.7),(-3.737,2.132,-1.7),.191,.049,'5d503e',8)
        for i in [-1,1]:
            for j in [-1,1]:
                block(IRON,-3.737+i*.108,1.85,-1.7+j*.108,.022,.32,.022,'322d29',.003)
        if not level:
            for i in [-1,1]:
                rod(IRON,(-3.854,1.696,-1.7-i*.105),(-3.854,2.01,-1.7+i*.105),.007,.007,'5e4836',5)
            block(IRON,-3.737,1.85,-1.7,.241,.015,.241,'4a3e32',.002)
    export_mesh('Bothy'+['','Mid','Far'][level])

def cord(points,radius,colour):
    # Shared rings leave no end caps or cracks between bends.
    tube,faces=[],[]
    for i,p in enumerate(points):
        tangent=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
        a=tangent.cross(V((0,1,0))).normalized()
        b=tangent.cross(a)
        for k in range(6):
            phi=k*pi/3
            tube.append(p+radius*(a*cos(phi)+b*sin(phi)))
            if i:
                j=(i-1)*6+k
                m=(i-1)*6+(k+1)%6
                faces.append((j,m,m+6,j+6))
    faces.extend([tuple(range(6)),tuple(range(len(tube)-6,len(tube)))])
    add(tube,faces,colour)
    tag(ROPE,0,points[0])

def hitch(x,z,sign):
    # Two crossing turns plus a tucked tail on the outside of the rail.
    points=[]
    for i in range(29):
        t=i/28
        a=t*4*pi
        r=.166+.019*sin(a*2)
        points.append(V((x+r*cos(a),.415+.15*t+.041*sin(a)+.045*sin(a*.5),z+sign*r*sin(a))))
    cord(points,.022,'ac8d60')
    cord([V(p) for p in [(x+.12,.565,z+sign*.104),(x+.07,.495,z+sign*.176),
          (x,.461,z+sign*.185),(x-.084,.423,z+sign*.163),
          (x-.116,.361,z+sign*.127),(x-.16,.298,z+sign*.131)]],.026,'b99c71')

def plank(x,width):
    # A shallow chamfer and slight end variation leave the walking plane flat.
    a=width*.5
    ends=[1.347-u(0,.017) for _ in range(4)]
    profile=[(-a,-ends[0]),(a,-ends[1]),(a,ends[2]),(-a,ends[3])]
    if rng.random()<.26:
        k=1 if rng.random()<.5 else 3
        s=1 if k==1 else -1
        edge=-s*1.334
        centre=u(-.42,.42)*a
        profile[k:k]=[(centre-s*.008,edge),(centre+.018,edge+s*u(.06,.21)),(centre+s*.008,edge)]
    if level:
        tint=rgb(pick(['a27e59','ad8760','9e7c5b','a18163','99795a']),u(.9,1.09))
        if level==1:
            block(WOOD,x,0,0,width,.2,2.68,tint,0,2)
        else:
            rng.random()
        for _ in range(6):
            rng.random()
        return
    points,faces=[],[]
    n=len(profile)
    for row,(y,inset) in enumerate([(-.10,0),(.087,0),(.10,.009)]):
        for dx,z in profile:
            points.append((x+dx*(1-inset/a),y,z*(1-inset/1.34)))
        if row:
            for i in range(n):
                j=(i+1)%n
                base=(row-1)*n
                faces.append((base+i,base+j,base+j+n,base+i+n))
    faces.extend([tuple(range(n)),tuple(range(n*2,n*3))])
    add(points,faces,rgb(pick(['a27e59','ad8760','9e7c5b','a18163','99795a']),u(.9,1.09)))
    tag(WOOD,2,(x,0,0))
    for sign in [-1,1]:
        z=sign*(1.065+u(-.021,.021))
        for side in [-1,1]:
            px=x+side*a*.61
            rod(IRON,(px,.098,z),(px,.104,z),.016,.013,'685946',7)

def jetty(detail=0):
    global level
    level=detail
    rng.seed(921)
    for z in [-1.08,0,1.08]:
        block(WOOD,9,-.235,z,18.55,.27,.18,'725638',.012,0)
    for j in range(31):
        split=u(-.032,.032)
        for side in [-1,1]:
            width=.287-side*split
            plank(j*.6+side*(width*.5+.006)+split,width)
    if level==2:
        block(WOOD,9,0,0,18.58,.2,2.68,'a27f5b',0,2)
    for j in range(5):
        x=.3+4.1*j
        block(WOOD,x,-.46,0,.23,.205,2.66,'684c36',.012,2)
        for sign in [-1,1]:
            z=sign*1.25
            top=Random(908+2*j+sign).uniform(.71,.81)
            rod(WOOD,(x,-4,z),(x,top-.019,z),.171,.139,'78573d',18)
            rod(WOOD,(x,top-.019,z),(x,top,z),.139,.121,'b89164',18)
            rod(WOOD,(x,-4,z),(x,-.62,z),.18,.152,'43463d',16)
            # Return the brace to the outer beam, inside the hull clearance.
            for side in [-1,1]:
                if j==0 and side<0 or j==4 and side>0: continue
                rod(WOOD,(x,-1.26,sign*1.13),(x+side*.96,-.295,sign*1.08),
                    .103,.103,'654931',4)
            for y in ([] if level else [-.47,-.22]):
                rod(IRON,(x,y,z+sign*.11),(x,y,z+sign*.155),.058,.058,'483f37')
                rod(IRON,(x,y,z+sign*.15),(x,y,z+sign*.175),.036,.036,'756553',6)
            if level:
                rod(ROPE,(x,.41,z),(x,.596,z),.157,.157,'b9a178',8)
            for k in ([] if level else range(4)):
                y=.41+.047*k
                rod(ROPE,(x,y,z),(x,y+.043,z),.157,.157,'b9a178',16)
            if j>=2:
                def rope(t):
                    return (x-4.1*t,.54-.34*sin(t*pi),z)
                count=[12,6,3][level]
                for k in range(count):
                    rod(ROPE,rope(k/count),rope((k+1)/count),.031,.031,'ba965f')
    if not level:
        for sign in [-1,1]:
            for j in [1,2,3,4]:
                hitch(.3+4.1*j,sign*1.25,sign)
    export_mesh('Jetty'+['','Mid','Far'][level])
