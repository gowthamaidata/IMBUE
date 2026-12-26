"""blender -b -P artwork/keychains.py from repo root, followed by node artwork/posters.mjs"""
import bpy as b, os
from mathutils import Vector, Matrix
from math import cos, sin, pi, tau
base=os.path.dirname(os.path.abspath(__file__))
def material(name,c,m=0,rough=.27):
    mat=b.data.materials.new(name); mat.use_nodes=True
    sh=mat.node_tree.nodes['Principled BSDF']
    sh.inputs['Base Color'].default_value=(*c,1)
    sh.inputs['Metallic'].default_value=m
    sh.inputs['Roughness'].default_value=rough
    return mat
def finish(obj,mat,bev=0):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    if bev:
        mod=obj.modifiers.new('Round edges','BEVEL')
        mod.width=bev;mod.segments=4;mod.harden_normals=True
        obj.modifiers.new('Normals','WEIGHTED_NORMAL')
    return obj
def disk(r,h,pos,mat,bev=.012):
    b.ops.mesh.primitive_cylinder_add(vertices=72,radius=r,depth=h,location=pos)
    return finish(b.context.object,mat,bev)
def ring(pos,r,t,mat,rot=0):
    b.ops.mesh.primitive_torus_add(major_segments=72,minor_segments=14,major_radius=r,minor_radius=t,location=pos,rotation=(0,rot,0))
    b.ops.object.shade_smooth()
    return finish(b.context.object,mat)
def vane(a):
    # Crown and twist each blade, with a rounded leading lip
    verts=[];faces=[];length=32; width=12
    for i in range(length+1):
        u=i/length
        for j in range(width+1):
            v=j/width
            angle=a+.92*u+(v-.5)*(1.3-.23*u)
            r=.12+u*(.95-.16*(2*v-1)**4)
            z=.045+.21*u*(v-.48)+.14*sin(v*pi)*sin(u*pi*.88)
            verts.append((r*cos(angle),r*sin(angle),z))
            k=i*(width+1)+j
            if i*j:faces.append((k-width-2,k-1,k,k-width-1))
    data=b.data.meshes.new('Folded vane')
    data.from_pydata(verts,[],faces);data.update()
    obj=b.data.objects.new('Blade',data);b.context.collection.objects.link(obj)
    mod=obj.modifiers.new('Panel thickness','SOLIDIFY');mod.thickness=.062
    for p in data.polygons:p.use_smooth=True
    finish(obj,pla,.018)
def light(pos,power,sx,sy):
    b.ops.object.light_add(type='AREA',location=pos)
    l=b.context.object
    l.data.energy=power;l.data.shape='RECTANGLE';l.data.size=sx;l.data.size_y=sy
    l.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
for pin,name in [(True,'pinwheel-keychain'),(False,'star-keychain')]:
    b.ops.wm.read_factory_settings(use_empty=True)
    scene=b.context.scene
    pla=material('Filament',(.008,.32,.43) if pin else (1,.355,.032),.19,.3)
    metal=material('Stainless steel',(.74,.8,.92),.94,.16)
    brass=material('Champagne',(.88,.51,.17),.81,.21)
    if pin:
        b.ops.wm.stl_import(filepath=base+'/sources/hub_key4.stl')
        obj=finish(b.context.object,brass);obj.scale=(.016,)*3;obj.location.z=.078
        disk(.237,.148,(0,0,.025),pla)
        disk(.145,.066,(0,0,.161),metal,.023)
        disk(.085,.041,(0,0,.188),brass)
        for i in range(4):vane(tau*i/4+.65)
        # Backplate and tab for the jump ring
        disk(.38,.078,(0,0,-.109),pla,.026)
        b.ops.mesh.primitive_cube_add(size=1,location=(0,.61,-.11))
        tab=b.context.object;tab.dimensions=(.153,.71,.08)
        b.ops.object.transform_apply(location=False,rotation=False,scale=True);finish(tab,pla,.022)
        ring((0,1,-.106),.104,.045,pla)
    else:
        b.ops.import_scene.gltf(filepath=base+'/sources/kenney-star.glb')
        obj=next(x for x in b.context.selected_objects if x.type=='MESH')
        coords=[obj.matrix_world@v.co for v in obj.data.vertices]
        mid=[.5*(min(p[i] for p in coords)+max(p[i] for p in coords)) for i in range(3)]
        obj.parent=None;obj.matrix_world.identity()
        for v,p in zip(obj.data.vertices,coords):
            x,y,z=p-Vector(mid);v.co=(5.4*x,5.4*z,-y*1.42)
        finish(obj,pla)
        ring((0,.972,0),.095,.04,pla)
    ring((0,1.16,-.038),.156,.032,metal,pi/2)
    ring((0,1.382,0),.115,.028,metal)
    ring((0,1.496,.006),.102,.024,metal,pi/2)
    for z in [-.034,.034]:ring((0,2,z),.47,.042,metal)
    # Lay out with the intended GLB viewer (Y up, Z towards camera)
    b.ops.object.select_all(action='SELECT')
    b.context.scene.cursor.location=(0,0,0)
    b.context.scene.tool_settings.transform_pivot_point='CURSOR'
    for piece in b.context.selected_objects:piece.matrix_world=Matrix.Rotation(pi/2,4,'X') @ piece.matrix_world
    b.ops.export_scene.gltf(filepath=base+'/../public/models/'+name+'.glb',export_format='GLB',export_apply=True,export_yup=True,use_selection=True)
    scene.world=b.data.worlds.new('Softbox');scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.45,.5,.63,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.6
    scene.render.engine='CYCLES';scene.cycles.samples=26;scene.cycles.use_denoising=False
    scene.render.film_transparent=True;scene.render.resolution_x=scene.render.resolution_y=720
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
    scene.view_settings.look='AgX - Medium High Contrast'
    light((-3,-4,5),550,2,4);light((3,-1,1),175,1,3);light((-1,2,3),320,3,.55)
    b.ops.object.camera_add(location=(3,-10,3))
    cam=b.context.object;scene.camera=cam
    cam.rotation_euler=(Vector((0,0,.67))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.rotation_euler.rotate_axis('Z',.52 if pin else -.46)
    cam.data.type='ORTHO';cam.data.ortho_scale=4.25
    scene.render.filepath='/tmp/'+name+'.png';b.ops.render.render(write_still=True)
