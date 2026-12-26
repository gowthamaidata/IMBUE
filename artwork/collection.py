"""Run blender -b -P artwork/collection.py at the repo root. Illustrative designs only."""
import bpy as b
import os
from math import sin,cos,tau,pi
from mathutils import Vector
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'public/models'

def material(name,c,m=0):
    mat=b.data.materials.new(name)
    mat.use_nodes=True
    shader=mat.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value=(*c,1)
    shader.inputs['Metallic'].default_value=m
    shader.inputs['Roughness'].default_value=.32
    return mat

def finish(mat=None,bev=0):
    o=b.context.object
    o.data.materials.append(mat or pla)
    if bev:
        mod=o.modifiers.new('Soft edge','BEVEL')
        mod.width=bev
        mod.segments=4
        mod.harden_normals=True
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    else:
        b.ops.object.shade_smooth()
    return o

def ball(p,s,mat=None):
    b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=18,location=p)
    o=finish(mat)
    o.scale=s

def disk(p,r,h,mat=None,bev=.035):
    b.ops.mesh.primitive_cylinder_add(vertices=32 if r<.1 else 80,radius=r,depth=h,location=p)
    finish(mat,bev)

def tube(points,r,mat=None,loop=False):
    curve=b.data.curves.new('Profile','CURVE')
    curve.dimensions='3D'
    curve.bevel_depth=r
    curve.bevel_resolution=3
    curve.use_fill_caps=True
    path=curve.splines.new('POLY')
    path.points.add(len(points)-1)
    for pt,v in zip(path.points,points): pt.co=(*v,1)
    path.use_cyclic_u=loop
    obj=b.data.objects.new('Sweep',curve)
    b.context.collection.objects.link(obj)
    b.context.view_layer.objects.active=obj
    b.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    b.ops.object.convert(target='MESH')
    finish(mat)

def wall(points,z,h,thickness):
    verts=[(x,y,a) for a in (z,z+h) for x,y in points]
    n=len(points)
    data=b.data.meshes.new('Shell')
    data.from_pydata(verts,[],[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])
    o=b.data.objects.new('Shell',data)
    b.context.collection.objects.link(o)
    b.context.view_layer.objects.active=o
    mod=o.modifiers.new('Wall','SOLIDIFY')
    mod.thickness=thickness
    mod.offset=0
    finish(pla,.022)

angles=[tau*i/96 for i in range(96)]
def tray():
    disk((0,0,.42),1,.12)
    wall([(cos(t)*.965,sin(t)*.965) for t in angles],.41,.23,.07)
    for i in range(3):
        t=tau*i/3
        disk((.73*cos(t),.73*sin(t),.19),.115,.39,gold)
    for i in range(48):
        t=tau*i/48
        disk((.99*cos(t),.99*sin(t),.517),.029,.18,bev=.012)

def heart():
    pts=[(sin(t)**3,(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/16) for t in angles]
    # A scaled inner contour avoids self-intersection at the two cusps.
    for outer,inner,height in [(1,.84,.34),(.77,.71,.22)]:
        n=len(pts)
        verts=[(x*r,y*r,z) for r,z in [(outer,0),(inner,0),(inner,height),(outer,height)] for x,y in pts]
        faces=[]
        for band in range(4):
            for i in range(n):
                a=band*n
                c=((band+1)%4)*n
                j=(i+1)%n
                faces.append((a+i,a+j,c+j,c+i))
        data=b.data.meshes.new('Heart')
        data.from_pydata(verts,[],faces)
        obj=b.data.objects.new('Frame',data)
        b.context.collection.objects.link(obj)
        b.context.view_layer.objects.active=obj
        finish(pla,.012)
    tube([(x*.74,y*.74,.22) for x,y in pts],.024,gold,True)

def case():
    disk((0,0,0),.38,1.64,bev=.08)
    disk((0,0,.84),.37,.09,gold,.015)
    disk((0,0,1.24),.39,.72,bev=.08)
    for i in range(36):
        t=tau*i/36
        tube([(.378*cos(t+z*.25),.378*sin(t+z*.25),z) for z in [j/20 for j in range(-14,15)]],.018)

def cat():
    ball((0,0,.25),(.87,.25,.65))
    for side in [-1,1]:
        b.ops.mesh.primitive_cone_add(vertices=40,radius1=.31,radius2=.03,depth=.6,location=(side*.53,0,.795),rotation=(0,side*.33,0))
        finish(pla,.04)
        tube([(side*.33+.108*cos(t),-.236,.34+.068*sin(t)) for t in angles[48:]],.022,black)
    ball((0,-.25,.19),(.065,.035,.042),gold)
    tube([(0,-.32+.28*cos(t),-.51+.28*sin(t)) for t in angles[48:]+[tau]],.092)
    tube([(0,-.04,-.2),(0,-.04,-.515)],.092)
    ball((0,-.6,-.51),(.11,)*3,gold)

def canoe():
    pts=[(.39*sin(t)*abs(sin(t)),1.12*cos(t)) for t in angles]
    wall(pts,0,.26,.072)
    for j in range(-10,11):
        y=j*.1
        ball((0,y,.025),(.39*(1-(y/1.12)**2),.11,.054))
    for y in [-.41,.41]:
        b.ops.mesh.primitive_cube_add(size=1,location=(0,y,.205))
        b.context.object.dimensions=(.66,.105,.075)
        b.ops.object.transform_apply(location=False,rotation=False,scale=True)
        finish(gold,.016)
    for y,r in [(1.17,.115),(1.55,.317)]:
        tube([(r*cos(t),y+r*sin(t),.134) for t in angles],.032,gold,True)

def elephants():
    for x,y,k,d in [(-.62,.15,.89,1),(.72,-.24,.58,-1)]:
        def pt(a,b,c):return (x+a*k*d,y+b*k,c*k)
        def orb(a,b,c,w,l,h,m=None):ball(pt(a,b,c),(w*k,l*k,h*k),m)
        orb(0,0,.66,.59,.4,.49)
        orb(.41,0,.88,.4,.39,.39)
        for a in (-.31,.28):
            for f in (-1,1):
                disk(pt(a,f*.19,.24),.163*k,.48*k)
        for f in (-1,1):
            orb(.24,f*.339,.87,.26,.12,.33)
            orb(.64,f*.3,.964,.043,.043,.043,black)
        tube([pt(.81-.18*cos(t),0,.83-.22*sin(t)+.22*(t/pi)**4) for t in angles[:49]],.098*k)
        orb(.99,0,1.05,.11,.11,.085)
        orb(-.56,0,.56,.053,.05,.23)

for name,fn,color,dist,cam in [
 ('tripod-tray',tray,(.055,.35,.32),2.8,(4,-7,5)),
 ('the-heartkeeper',heart,(.72,.11,.13),2.85,(2,-4,8)),
 ('twistgo-toothbrush-holder',case,(.12,.25,.56),3.0,(3,-8,3)),
 ('meow-hook',cat,(.84,.36,.085),2.65,(5,-8,2)),
 ('canoe-keychain',canoe,(.025,.34,.53),3.32,(4,-3,8)),
 ('charming-elephant-pair',elephants,(.39,.27,.52),3.0,(1,-8,3))]:
    if os.getenv("ONLY") and name not in os.environ["ONLY"]: continue
    b.ops.wm.read_factory_settings(use_empty=True)
    pla=material('Filament',color,.13)
    gold=material('Champagne',(.78,.435,.15),.73)
    black=material('Onyx',(.014,.018,.022))
    fn()
    b.context.view_layer.update()
    coords=[o.matrix_world@Vector(v) for o in b.context.scene.objects for v in o.bound_box]
    center=Vector([(min(v[i] for v in coords)+max(v[i] for v in coords))/2 for i in range(3)])
    b.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_apply=True)
    s=b.context.scene
    s.world=b.data.worlds.new('Softbox')
    s.world.use_nodes=True
    s.world.node_tree.nodes['Background'].inputs[0].default_value=(.32,.36,.42,1)
    s.render.engine='CYCLES'
    s.cycles.samples=12
    s.cycles.use_denoising=False
    s.render.film_transparent=True
    s.render.resolution_x=s.render.resolution_y=720
    s.render.image_settings.file_format='WEBP'
    s.render.image_settings.color_mode='RGBA'
    s.render.image_settings.quality=96
    s.view_settings.look='AgX - Medium High Contrast'
    for pos,power,w in [((-3,-4,5),490,3),((3,-1,1),125,2),((-1,2,3),310,1.5)]:
        b.ops.object.light_add(type='AREA',location=pos)
        l=b.context.object
        l.data.energy=power
        l.data.size=w
        l.rotation_euler=(center-l.location).to_track_quat('-Z','Y').to_euler()
    b.ops.object.camera_add(location=center+Vector(cam))
    camera=b.context.object
    s.camera=camera
    camera.rotation_euler=(-Vector(cam)).to_track_quat('-Z','Y').to_euler()
    if fn==case:camera.rotation_euler.rotate_axis('Z',.43)
    camera.data.type='ORTHO'
    camera.data.ortho_scale=dist
    s.render.filepath=str(out/(name+'.webp'))
    b.ops.render.render(write_still=True)
