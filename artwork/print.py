"""Procedural studio macro of the final extrusion pass on a spiral vessel.
Run in Blender with -b -P print.py -- first last width samples directory.
"""
import bpy as b, math, os, sys
from math import sin, cos, tau, pi
from mathutils import Vector
first,last,width,samples,dest=sys.argv[sys.argv.index('--')+1:]
os.makedirs(dest,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=int(samples)
s.cycles.use_denoising=False
s.cycles.max_bounces=1
s.cycles.diffuse_bounces=1
s.cycles.glossy_bounces=2
s.cycles.sample_clamp_indirect=2.0
s.render.use_persistent_data=True
s.render.resolution_x=int(width)
s.render.resolution_y=int(width)*2//3
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGB'
s.render.image_settings.compression=10
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('skylight')
s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.78,.89,1,1)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.22
def rgb(hex):
 return tuple(((int(hex[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1,)
def mat(hex,rough=.36,metal=0,glow=0):
 m=b.data.materials.new(hex)
 m.use_nodes=True
 sh=m.node_tree.nodes['Principled BSDF']
 sh.inputs['Base Color'].default_value=rgb(hex)
 sh.inputs['Metallic'].default_value=metal
 sh.inputs['Roughness'].default_value=rough
 if glow:
  sh.inputs['Emission Color'].default_value=rgb(hex)
  sh.inputs['Emission Strength'].default_value=glow
 return m
def texture(m,freq,bump,dist,lines=False):
 n=m.node_tree.nodes;l=m.node_tree.links.new
 t=n.new('ShaderNodeTexCoord')
 tex=n.new('ShaderNodeTexWave' if lines else 'ShaderNodeTexNoise')
 if lines:tex.bands_direction='Z'
 tex.inputs['Scale'].default_value=freq
 mp=n.new('ShaderNodeBump')
 mp.inputs['Strength'].default_value=bump
 mp.inputs['Distance'].default_value=dist
 l(t.outputs['Object'],tex.inputs['Vector']);l(tex.outputs['Fac'],mp.inputs['Height'])
 l(mp.outputs[0],n['Principled BSDF'].inputs['Normal'])
 return tex
def group(name,parent=None):
 a=b.data.objects.new(name,None);s.collection.objects.link(a);a.parent=parent
 return a
def basic(pos,m,parent,r=0):
 a=b.context.object
 a.location=pos;a.parent=parent;a.data.materials.append(m)
 if r:
  bev=a.modifiers.new('Edge highlights','BEVEL');bev.width=r;bev.segments=4;bev.harden_normals=True
  a.modifiers.new('Normals','WEIGHTED_NORMAL')
 return a
def box(pos,dims,m,parent=None,r=0):
 b.ops.mesh.primitive_cube_add()
 a=b.context.object;a.dimensions=dims
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 return basic(pos,m,parent,r)
def cyl(pos,radius,d,m,parent=None,axis='z',seg=64,bev=0):
 b.ops.mesh.primitive_cylinder_add(vertices=seg,radius=radius,depth=d)
 a=basic(pos,m,parent,bev)
 if axis=='x':a.rotation_euler.y=pi/2
 if axis=='y':a.rotation_euler.x=pi/2
 for p in a.data.polygons:
  if len(p.vertices)==4:p.use_smooth=True
 return a
def label(name,pos,scale,m,parent):
 data=b.data.curves.new('Brand','FONT');data.body=name
 data.font=b.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
 data.align_x='CENTER';data.align_y='CENTER';data.size=scale
 data.space_character=1.12
 a=b.data.objects.new('Mark',data);s.collection.objects.link(a)
 a.rotation_euler.x=pi/2;a.location=pos;a.parent=parent;data.materials.append(m)
def light(pos,size,power,tint,focus=(0,0,1.3),h=0):
 b.ops.object.light_add(type='AREA',location=pos)
 a=b.context.object;a.data.shape='RECTANGLE' if h else 'DISK';a.data.energy=power;a.data.size=size
 if h:a.data.size_y=h
 a.data.color=tint;a.rotation_euler=(Vector(focus)-a.location).to_track_quat('-Z','Y').to_euler()
 return a
anod=mat('212938',.32,.62);dark=mat('101522',.48,.23);steel=mat('b3bcc5',.25,.87)
black=mat('05090f',.67);white=mat('ecf4ff',.41,.08);accent=mat('00c9ff',.24,.14,2.3)
brass=mat('f6a133',.27,.79); rubber=mat('141625',.59,.05); blue=mat('164dc7',.35,.22)
deck=mat('162337',.63,.32);texture(deck,133,.33,.015)
lines=mat('495c6a',.48,.4)
wall=mat('051228',.8)
# Cool studio backdrop with out-of-focus light strips, frame and rear lead screw.
box((0,7,4),(50,.2,17),wall)
box((0,1,-1),(39,25,.2),wall)
for x in [-5,3.65,4.18,6,8.1]:
 box((x,6.53,4),(.19,.12,15),mat('488aca',.4,0,1.38))
for x in [-3.95,3.95]:
 box((x,2.7,2.4),(.55,.46,8),anod,None,.04)
 for offset in [-.17,0,.17]:
  box((x+offset,2.45,2.4),(.06,.03,8),dark)
 cyl((x-.4,2.51,2.4),.066,8,steel)
 for i in range(64):cyl((x-.4,2.51,i*.061),.077,.022,anod,None,seg=20)
# Heated bed, layered edge, alignment grid and adjustment wheels.
box((0,0,-.25),(6.6,5.05,.27),anod,None,.065)
box((0,0,-.084),(6.61,5.06,.052),steel,None,.014)
box((0,0,-.031),(6.64,5.12,.059),deck,None,.021)
for j in range(-12,13):
 x=j*.25
 if abs(j)<=9:box((0,x,0),(6.11,.009 if j%4 else .015,.003),lines)
 box((x,0,0),(.009 if j%4 else .015,4.6,.003),lines)
 if j%2==0:
  box((x,-2.377,0),(.014,.095,.001),white)
for x in (-2.65,2.65):
 cyl((x,-1.97,-.565),.33,.25,dark,None,bev=.04)
 for j in range(34):
  t=j*tau/34
  cyl((x+.319*cos(t),-1.97+.319*sin(t),-.56),.021,.17,anod,None,seg=8)
# Twin linear guide, carriage and heater stack.
rail=group('Y')
head=group('X',rail)
box((0,.69,1.14),(10,.35,.78),anod,rail,.037)
for z in (.842,1.365):
 cyl((0,.433,z),.073,10,steel,rail,'x')
 box((0,.502,z+.095),(10,.07,.055),black,rail)
box((0,.478,1.08),(10,.085,.155),rubber,rail)
for j in range(-69,70):box((j*.047,.43,1.08),(.026,.017,.148),anod,rail)
cyl((0,0,.206),.126,.105,brass,head,seg=6,bev=.007)
b.ops.mesh.primitive_cone_add(vertices=60,radius1=.017,radius2=.096,depth=.16)
basic((0,0,.081),brass,head)
box((0,0,.341),(.49,.49,.211),dark,head,.04)
for i in range(5):cyl((0,0,.48+i*.049),.219,.031,steel,head,bev=.004)
box((0,0,1.405),(1.293,1.061,1.54),dark,head,.113)
box((0,-.163,1.486),(1.443,.934,1.554),anod,head,.097)
box((0,-.634,1.399),(1.254,.013,1.141),dark,head,.005)
for i in range(-7,8):
 box((i*.071,-.645,1.64),(.039,.016,.45),black,head,.007)
box((0,-.659,1.323),(1.057,.019,.025),accent,head,.009)
label('IMBUE',(0,-.657,1.083),.294,white,head)
for x in (-.553,.553):
 for z in (.927,1.883):
  cyl((x,-.655,z),.039,.026,steel,head,'y',bev=.004)
  cyl((x,-.67,z),.021,.006,black,head,'y',6)
for k in [-1,1]:
 box((k*.472,-.05,.56),(.26,.701,.371),anod,head,.038)
 box((k*.406,-.048,.366),(.287,.556,.133),dark,head,.027)
for i in range(7):box((.721,-.39+i*.083,1.528),(.015,.053,.798),black,head,.006)
# Continuous spiral ribs, hollow interior, rounded lip and layer grain.
pla=mat('00afa6',.344,.168)
texture(pla,21,.39,.0034,True)
N=pla.node_tree.nodes;L=pla.node_tree.links.new
ramp=N.new('ShaderNodeValToRGB');sep=N.new('ShaderNodeSeparateXYZ');uv=N.new('ShaderNodeTexCoord')
L(uv.outputs['Generated'],sep.inputs[0]);L(sep.outputs['Z'],ramp.inputs[0])
L(ramp.outputs[0],N['Principled BSDF'].inputs['Base Color'])
for elem,h in zip(ramp.color_ramp.elements,['0b58a8','08c6b9']):elem.color=rgb(h)
ramp.color_ramp.elements.new(.48).color=rgb('0096b5')
H=2.74
def radius(u,t):
 r=1.024+.331*sin(1.84*pi*u+.36)+.06*u
 return r+.091*(.5+.5*cos(40*(t-u*1.58)))**.56
n=560
rows=[(j/92,0) for j in range(93)]+[(1,.025),(1,.044)]+[(j/63,.060) for j in reversed(range(1,64))]
pts=[];fs=[]
for i,(u,off) in enumerate(rows):
 for j in range(n):
  a=j*tau/n;r=radius(u,a)-off
  pts.append((cos(a)*r,sin(a)*r,u*H))
  if i:
   ia=i*n+j;ib=i*n+(j+1)%n;fs.append((ia-n,ib-n,ib,ia))
me=b.data.meshes.new('Ribbon');me.from_pydata(pts,[],fs)
v=b.data.objects.new('Vessel',me);s.collection.objects.link(v);me.materials.append(pla)
for face in me.polygons:face.use_smooth=True
light((-4,-4,6),4,504,(1,.92,.83))
light((3.7,2.6,5),2.4,1000,(.67,.83,1),h=4.6)
light((2,-4,2.1),1.4,72,(.75,.94,1),h=5.2)
light((-3,2.5,3.9),1.2,580,(.71,.92,1),h=4.8)
b.ops.object.camera_add()
cam=b.context.object;s.camera=cam;cam.data.lens=59
cam.data.dof.use_dof=True;cam.data.dof.aperture_fstop=.27
def frame(f):
 phase=tau*f/72
 t=-pi*.44+phase
 r=radius(1,t)-.027
 rail.location=(0,r*sin(t),H+.002)
 head.location.x=r*cos(t)
 phi=.295+.078*sin(phase)
 target=Vector((-.33,0,1.79))
 cam.location=Vector((12.36*sin(phi),-12.36*cos(phi),4.67+.11*cos(phase)))
 cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.dof.focus_distance=(target-cam.location).length-.82
 s.render.filepath=os.path.abspath(os.path.join(dest,'%04d.png'%f))
 b.ops.render.render(write_still=True)
for f in range(int(first),int(last)+1):frame(f)
