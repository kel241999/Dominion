"""Build original editable models and bake indexed triangles and local motion."""
import bpy
import json
from pathlib import Path

root = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
palette = {'team':'3996ac','shadow':'18516a','iron':'283546','steel':'91a8b3',
           'ice':'e5f4ff','glass':'65e0eb','gold':'ffb541','rock':'65778a'}
materials = {}
for key, color in palette.items():
    mat = bpy.data.materials.new(key)
    mat.diffuse_color = [pow(v/255, 2.2) for v in bytes.fromhex(color)] + [1]
    materials[key] = mat


def asset(name, x, y):
    global group
    group = bpy.data.objects.new(name, None)
    scene.collection.objects.link(group)
    group.location = (x, y, 0)


def loft(name, color, rings):
    n = len(rings[0])
    faces = [list(reversed(range(n)))]
    for row in range(len(rings)-1):
        for i in range(n):
            a, b = row*n+i, row*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    faces.append(list(range(n*(len(rings)-1), n*len(rings))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(sum(rings, []), [], faces)
    mesh.materials.append(materials[color])
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.parent = group
    return obj


def block(name, color, x, y, z, w, d, h, taper=1, offset=0):
    return loft(name, color, [[(x+dx+i*w*k, y+j*d*k, height)
                 for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                 for height,k,dx in [(z,1,0),(z+h,taper,offset)]])


def motion(obj, channel, values):
    obj['channel'] = channel
    for frame, value in enumerate(values):
        obj.location.x = value
        obj.keyframe_insert(data_path='location', index=0, frame=frame)


asset('arm', 0, 0)
for s in (-1,1):
    block('Track','iron',0,8*s,0,14,2.6,5,.9)
    block('Skirt','team',0,8*s,4,14.4,2.9,2,.93)
    block('Lamp','gold',13,7*s,6,1,1,.6)
block('Glacis','shadow',0,0,2,15,7,6,.78,-2)
block('Deck','team',-1,0,7,11,6,1)
asset('turret', 0, 0)
block('Mantlet','team',0,0,8,8,6,5,.68,-2)
block('Hatch','iron',-3,1,13,2,2,.7)
block('Optic','glass',1,-2,13,1.7,1,1)
motion(block('Cannon','steel',15,0,10,9,1,1.6),'kick',[0,-1,-2,-3])
motion(block('Brake','iron',23,0,9.7,2,1.4,2.2),'kick',[0,-1,-2,-3])

asset('inf', 0, 30)
for s in (-1,1):
    motion(block('Boot','iron',0,s*1.5,0,1.45,1.2,5),'step',[0,s*1.6,0,-s*1.6,0])
block('Vest','team',0,0,4,2.8,3.7,6,.85)
block('Pack','shadow',-3,0,5,1,2.4,4)
block('Helmet','team',0,0,10,2.8,2.9,3.8,.69)
block('Visor','glass',2.5,0,10,.55,2.1,1.5)
motion(block('Rifle','iron',5,2,7,6,.8,1.6),'kick',[0,-.5,-1,-1.5])

asset('jet', 55, 0)
block('Engine','iron',-13,0,1,5,3,3)
for s in (-1,1):
    wing = [(12,2*s),(-14,19*s),(-10,2*s)][::s]
    loft('Delta','team',[[(x,y,z) for x,y in wing] for z in (2,3)])
    block('Fin','shadow',-12,s*3,3,4,.7,6,.4,-4)
loft('Nose','steel',[[(24,0,2),(-15,4,2),(-15,-4,2)],
                     [(12,0,5),(-14,2,5),(-14,-2,5)]])
block('Cockpit','glass',6,0,5,5,1.7,2,.6,-2)

asset('ship', 0, -35)
loft('Hull','iron',[[(x,y*k,z) for x,y in [(24,0),(10,6),(-20,5),(-20,-5),(10,-6)]]
                    for k,z in [(.68,0),(1,5)]])
block('Deck','steel',-3,0,5,16,4.9,.5)
block('Bridge','team',-5,0,5,6,4,7,.62)
block('Windows','glass',-5,0,11,4.4,3.1,1)
block('Mast','steel',-6,0,12,.65,.65,6)
block('Radar','ice',-6,0,18,.6,3,.6)
block('Gun','team',9,0,5,3,3,3,.7)
block('Tube','steel',14,0,7,4,.5,.7)

asset('tower', 28, 30)
block('Podium','shadow',0,0,0,1,1,.22)
block('Spire','team',0,0,.22,.84,.85,.78,.78)
block('Crown','ice',0,0,1,.68,.68,.05)
block('Beacon','gold',0,0,1.05,.16,.16,.15)
asset('peak', 55, -36)
ridge = [(1,0),(.4,.7),(-.65,.82),(-1,-.45),(.2,-1)]
loft('Crag','rock',[[(x*k+dx,y*k,z) for x,y in ridge]
                    for k,dx,z in [(1,0,-1),(.4,.12,.55)]])
loft('Snow','ice',[[(x*k+dx,y*k,z) for x,y in ridge]
                   for k,dx,z in [(.4,.12,.55),(.06,.23,1)]])

scene.frame_start, scene.frame_end = 0, 4
scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'field.blend'))
kit = {}
for parent in scene.objects:
    if parent.type != 'EMPTY':
        continue
    parts = kit[parent.name] = []
    for obj in parent.children:
        mesh = obj.data
        mesh.calc_loop_triangles()
        verts = [[round(v,3) for v in p.co] for p in mesh.vertices]
        triangles = [list(t.vertices) for t in mesh.loop_triangles]
        paint = mesh.materials[0].name
        part = [palette.get(paint) if paint not in ('team','shadow') else paint, verts, triangles]
        if 'channel' in obj:
            curve = obj.animation_data.action.fcurves[0]
            part.extend([obj['channel'], [round(curve.evaluate(f),2) for f in range(5)]])
        parts.append(part)
(root/'kit.json').write_text(json.dumps(kit, separators=(',',':')))
