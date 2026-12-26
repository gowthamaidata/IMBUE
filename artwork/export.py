import bpy,math,sys,random,os
from math import sin,cos,pi,tau
from mathutils import Vector
random.seed(7)
b=bpy;ops=b.ops;o=b.context
ops.wm.read_factory_settings(use_empty=True)
scene=o.scene
scene.render.engine="CYCLES"
scene.cycles.samples=8
scene.cycles.max_bounces=4
scene.cycles.use_denoising=False
scene.world=b.data.worlds.new('Daylight')
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.78,.86,1,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.56
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
def color(h):
 return [((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4]]+[1]
def mat(c,printlines=True,metal=False):
 m=b.data.materials.new(c)
 m.use_nodes=True
 N=m.node_tree.nodes; L=m.node_tree.links.new
 shader=N.get('Principled BSDF')
 shader.inputs['Base Color'].default_value=color(c)
 shader.inputs['Roughness'].default_value=.39 if printlines else .32
 if metal:
  shader.inputs['Metallic'].default_value=1; shader.inputs['Roughness'].default_value=.19
 if printlines:
  coord=N.new('ShaderNodeTexCoord'); wave=N.new('ShaderNodeTexWave'); wave.bands_direction='Z';wave.inputs['Scale'].default_value=27
  bump=N.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.32;bump.inputs['Distance'].default_value=.0025
  L(coord.outputs['Object'],wave.inputs['Vector']);L(wave.outputs['Fac'],bump.inputs['Height']);L(bump.outputs[0],shader.inputs['Normal'])
 return m
navy=mat('101327',False); coral=mat('ff6745');pink=mat('ff9394'); teal=mat('009eac');purple=mat('a789fa');lemon=mat('ffb70f');white=mat('fff2dd'); green=mat('59a442',False);darkgreen=mat('257837',False);mint=mat('83bc43',False);silver=mat('e4e6f2',False,True)
def setmat(m):
 a=o.object;a.data.materials.append(m)
 return a
def bevel(a,w,n=3):
 md=a.modifiers.new('Round','BEVEL');md.width=w;md.segments=n
def smooth(a):
 for f in a.data.polygons:f.use_smooth=True
def group(name,loc,angle=0):
 a=b.data.objects.new(name,None);scene.collection.objects.link(a);a.location=loc;a.rotation_euler[2]=angle;return a
def mesh(verts,faces,m,parent=None):
 d=b.data.meshes.new('shape');d.from_pydata(verts,[],faces);a=b.data.objects.new('shape',d);scene.collection.objects.link(a);d.materials.append(m);a.parent=parent;return a
def ball(center,size,m,parent=None,angle=(0,0,0),low=0):
 if low:ops.mesh.primitive_ico_sphere_add(subdivisions=low)
 else:ops.mesh.primitive_uv_sphere_add(segments=22,ring_count=14)
 a=setmat(m);a.parent=parent;a.location=center;a.scale=size;a.rotation_euler=angle
 if not low:smooth(a)
 return a
def tube(pts,r,m,parent=None):
 data=b.data.curves.new('line','CURVE');data.dimensions='3D';data.bevel_depth=r;data.bevel_resolution=5;data.resolution_u=16;data.use_fill_caps=True
 spl=data.splines.new('BEZIER');spl.bezier_points.add(len(pts)-1)
 for p,v in zip(spl.bezier_points,pts):
  p.co=v[:3];p.handle_left_type=p.handle_right_type='AUTO'
  if len(v)>3:p.radius=v[3]
 a=b.data.objects.new('tube',data);scene.collection.objects.link(a);data.materials.append(m);a.parent=parent;return a
def lathe(rings,n,m,p):
 pts=[];faces=[]
 for i,(z,rad,*extra) in enumerate(rings):
  for j in range(n):
   t=tau*j/n
   r=rad if not extra else rad+extra[0](t)
   pts.append((r*cos(t),r*sin(t),z))
   if i:
    a=i*n+j;b=i*n+(j+1)%n;faces.append((a-n,b-n,b,a))
 faces.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
 a=mesh(pts,faces,m,p);smooth(a);return a
def vase(p,m):
 rings=[]
 for i in range(65):
  f=i/64;z=3.72*f;r=.83+.279*sin(1.89*pi*f+.25)+.05*f
  rings.append((z,r,lambda t,f=f:.092*((1+cos(38*(t-1.55*f)))*.5)**.46))
 rings+=[(3.72,r-.06),(3.68,r-.08),(3.0,.526),(.22,.65)]
 a=lathe(rings,380,m,p)
def plant(p,m):
 rings=[(0,.59)]
 for i in range(3):
  for j in range(25):
   t=-pi*.41+pi*.82*j/24
   rings.append((.265+i*.49+.262*sin(t),.698+.218*cos(t)+i*.033))
 rings.extend([(1.51,.8),(1.5,.71),(1.47,.69),(.25,.58)])
 lathe(rings,68,m,p)
 ball((0,0,1.38),(.7,.7,.1),mat('443025',False),p)
 for i in range(32):
  t=i*2.4;u=i/32;w=.255-.068*u;h=1.28-.65*abs(.53-u)*2;h+=u*.48;h*=random.uniform(.88,1.15);width=1.02-.86*u
  pts=[];faces=[]
  for j in range(21):
   a=j/20
   for k in range(16):
    v=k*pi/8;l=sin(a*pi)**.66
    x=.11+a**1.16*width+.16*(1-u);y=w*cos(v)*l;z=1.39+h*(a+.159*sin(pi*a)*(1-u))+.14*l*(sin(v)+.4*abs(cos(v)))
    pts.append((x*cos(t)-y*sin(t),x*sin(t)+y*cos(t),z))
    if j:
     A=j*16+k;B=j*16+(k+1)%16;faces.append((A-16,B-16,B,A))
  smooth(mesh(pts,faces,random.choice([green,darkgreen] if i<11 else [green,mint,green]),p))
def elephant(p,m):
 ball((0,.18,.8),(.71,.87,.67),m,p,low=2)
 for s in [-1,1]:
  for y in [-.28,.64]:
   ops.mesh.primitive_cone_add(vertices=9,radius1=.237,radius2=.245,depth=.75)
   a=setmat(m);a.parent=p;a.location=(.37*s,y,.375);bevel(a,.027,2)
 ball((0,-.5,1.18),(.689,.628,.661),m,p,low=2)
 for s in [-1,1]:
  ball((.626*s,-.457,1.247),(.44,.21,.56),m,p,(.05,.34*s,.43*s),low=2)
  ball((.36*s,-.989,1.225),(.056,.048,.066),navy,p)
 tube([(0,-.85,1.15,1.3),(0,-1.087,.85,.9),(0,-1.34,.77,.728),(0,-1.64,.982,.52),(0,-1.72,1.23,.49),(0,-1.75,1.33,.60)],.258,m,p)
 for s in [-1,1]:tube([(.223*s,-.92,.94,1),(.234*s,-1.122,.885,.72),(.24*s,-1.251,.936,.03)],.075,white,p)
 tube([(0,.89,1.02),(0,1.1,.77),(0,1.12,.46)],.038,m,p)
def torus(c,r,w,m,p,angle=(0,0,0)):
 ops.mesh.primitive_torus_add(major_radius=r,minor_radius=w,major_segments=44,minor_segments=10)
 a=setmat(m);a.location=c;a.parent=p;a.rotation_euler=angle;smooth(a)
def key(p,m):
 coords=[]
 for i in range(10):
  t=tau*i/10;r=.92 if i%2==0 else .5;coords.append((r*sin(t),r*cos(t)))
 pts=[]
 for i,xy in enumerate(coords):
  a=Vector(xy);d1=a.lerp(Vector(coords[i-1]),.285 if not i%2 else .14);d2=a.lerp(Vector(coords[(i+1)%10]),.285 if not i%2 else .14)
  for k in range(11):
   t=k/10;pt=d1*(1-t)**2+2*(1-t)*t*a+d2*t*t;pts.append((pt.x,pt.y))
 n=len(pts)
 a=mesh([(x,y,z) for z in [-.115,.115] for x,y in pts],[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,n+(i+1)%n,(i+1)%n) for i in range(n)],m,p);bevel(a,.05,5)
 for s in [-1,1]:ball((s*.218,.033,.111),(.042,.065,.016),navy,p)
 tube([(-.109,-.074,.116),(0,-.133,.116),(.109,-.074,.116)],.018,navy,p)
 torus((0,.805,0),.139,.039,silver,p,(pi/2,0,0))
 for j in range(3):torus((0,1+j*.16,0),.098,.032,silver,p,(pi/2*j,0,0))
 for j in range(2):torus((0,1.775,j*.067-.03),.416,.039,silver,p)
def bottle(p,m):
 rings=[(0,.36),(.07,.424),(1.98,.424),(2,.39),(2.025,.424),(2.74,.424),(2.8,.39),(2.82,.32)]
 a=lathe(rings,68,m,p);bevel(a,.018)
 for j in range(5):torus((0,0,2.13+.11*j),.424,.018,m,p)
def tray(p,m):
 for j in range(3):ball((.58*cos(j*tau/3),.58*sin(j*tau/3),.225),(.225,.225,.225),m,p)
 lathe([(.402,.93),(.424,1.05),(.49,1.087),(.61,1.087),(.64,1.04),(.59,.969),(.54,.92)],96,m,p)
def light(loc,size,power,c):
 ops.object.light_add(type='AREA',location=loc);a=o.object;a.data.energy=power;a.data.shape='DISK';a.data.size=size;a.data.color=c;a.rotation_euler=(Vector((0,0,1))-a.location).to_track_quat('-Z','Y').to_euler()
light((-4,-4,7),4.2,850,(1,.94,.89));light((4,-2,5),5,240,(.84,.93,1));light((1,4,6),3,640,(.86,.92,1))
ops.object.camera_add();cam=o.object;scene.camera=cam;cam.data.type='ORTHO'
def camera(width,height,angle):
 cam.data.ortho_scale=width;cam.location=(0,-17*cos(angle),17*sin(angle)+height);cam.rotation_euler=(pi/2-angle,0,0)
def render(name,width,height,samples):
 scene.render.resolution_x=width;scene.render.resolution_y=height;scene.cycles.samples=samples;scene.render.filepath=os.path.abspath(name+'.png')
 ops.render.render(write_still=True)
v=group('fluted',(-.96,.625,0));vase(v,teal)
pl=group('plant',(1.23,.64,0));plant(pl,purple)
e=group('jumbo',(.519,-1.10,0),-.635);e.scale=(1.09,1.09,1.09);elephant(e,coral)
k=group('charm',(-1.723,-1.59,.124),.404);key(k,lemon)
ops.object.select_all(action='DESELECT')
for a in scene.objects:
 if a.type in ['CURVE','MESH']:a.select_set(True);o.view_layer.objects.active=a
ops.object.convert(target='MESH')
# Group by material for runtime batching, retaining each object's pivot.
for parent in [v,e,k,pl]:
 for m in list(b.data.materials):
  groupmeshes=[a for a in parent.children if a.active_material==m]
  if not groupmeshes:continue
  ops.object.select_all(action='DESELECT')
  for a in groupmeshes:a.select_set(True)
  o.view_layer.objects.active=groupmeshes[0]
  if len(groupmeshes)>1:ops.object.join()
  o.object.name=parent.name+'_'+m.name
  ops.object.transform_apply(location=False,rotation=True,scale=True)
for m in b.data.materials:
 if m.use_nodes and m.node_tree.nodes.get('Principled BSDF'):
  sh=m.node_tree.nodes.get('Principled BSDF')
  for link in list(sh.inputs['Normal'].links):m.node_tree.links.remove(link)
ops.object.select_all(action='DESELECT')
for obj in scene.objects:
 if obj.type=='MESH':
  obj.select_set(True);o.view_layer.objects.active=obj
  layer=obj.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
  obj.data.color_attributes.active_color=layer
scene.cycles.samples=24
scene.render.bake.target='VERTEX_COLORS'
ops.object.bake(type='AO',target='VERTEX_COLORS')
for a in o.selected_objects:
 if a.type=='MESH':
  vals=a.data.color_attributes.active_color.data
  print(a.name,len(vals),sum(c.color[0] for c in vals)/len(vals))
  for col in vals:
   val=.26+.74*col.color[0]
   col.color=[val,val,val,1]
ops.export_scene.gltf(filepath=os.path.abspath('studio.glb'),export_format='GLB',export_cameras=False,export_lights=False,export_texcoords=False,export_vertex_color='ACTIVE')
