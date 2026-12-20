"""Dominion map exporter for Blender 4.3+ and Node.js 18+.

From the repository root, with a new output path:
blender -b -t 2 --factory-startup --python-exit-code 1 -P blender/atlas.py -- --demo ~/demo.blend
blender -b -t 2 --factory-startup --python-exit-code 1 -P blender/atlas.py -- ~/dominion-example-2030.txt ~/atlas.blend

Use a file exported by the game. Keep saves and generated scenes outside
the repository. The scene contains country and region names and borders.
Open in Material Preview. Select a region for ownership and terrain.
The demo uses synthetic borders. Heights are illustrative.
"""
import argparse
import base64
import gzip
import json
from pathlib import Path
import subprocess
import sys

import bpy

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--demo', action='store_true')
parser.add_argument('save', nargs='?', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
if args.demo == bool(args.save):
    parser.error('Use either --demo or a save file')
if args.output.suffix != '.blend' or args.output.exists():
    parser.error('Choose an unused .blend path')

if args.demo:
    state = {'seed': 'demo'}
else:
    raw = args.save.read_text(encoding='utf-8-sig').strip()
    if raw.startswith('z'):
        raw = gzip.decompress(base64.b64decode(raw[1:]))
    else:
        raw = raw.removeprefix('r')
    state = json.loads(raw)

# Regenerate geography with the same code as the simulation.
script = """
require('./new/core.js');
require('./new/data.js');
require('./new/geo.js');
const {seed, shape} = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const cells = D.genGeo(seed, shape).land.map(({poly, x, y, terr}) =>
    ({poly, x, y, terr}));
process.stdout.write(JSON.stringify({cells, colors:D.NCOL}));
"""
world = json.loads(subprocess.check_output(
    ['node', '-e', script], cwd=Path(__file__).resolve().parents[1],
    input=json.dumps({'seed': state['seed'], 'shape': state.get('shape')}).encode()))
cells = world['cells']
if args.demo:
    nations = [dict(name=f'Nation {i+1}', col=c[0])
               for i, c in enumerate(world['colors'][:6])]
    regions = [dict(id=i, owner=int(c['x'] >= 500) + 2 * min(2, int(c['y']/467)))
               for i, c in enumerate(cells)]
else:
    nations, regions = state['N'], state['R']
if sorted(r['id'] for r in regions) != list(range(len(cells))):
    raise ValueError('Save and generated map disagree. Check the game version.')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, hex_color):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = [pow(channel / 255, 2.2)
                         for channel in bytes.fromhex(hex_color.lstrip('#'))] + [1]
    return mat


paints = [material(n['name'], n['col']) for n in nations]
neutral = material('Neutral', '86969d')
bpy.ops.mesh.primitive_cube_add(location=(0, 0, -0.15), scale=(5.2, 7.2, 0.15))
sea = bpy.context.object
sea.name = 'Ocean'
sea.data.materials.append(material('Deep water', '14344a'))

for region in regions:
    i, owner = region['id'], region['owner']
    cell = cells[i]
    height = {'mount': .32, 'hill': .21, 'forest': .16}.get(cell['terr'], .11)
    # Slight inset reveals the ocean along province boundaries.
    points = [((x*.99 + cell['x']*.01 - 500)/100,
               (700 - y*.99 - cell['y']*.01)/100) for x, y in cell['poly']]
    if sum(x*v-y*u for (x,y),(u,v) in zip(points, points[1:]+points[:1])) < 0:
        points.reverse()
    count = len(points)
    faces = [list(reversed(range(count))), list(range(count, count*2))]
    for a in range(count):
        b = (a+1) % count
        faces.append((a, b, b+count, a+count))
    mesh = bpy.data.meshes.new(f'Province {i}')
    mesh.from_pydata([(x,y,z) for z in (0, height) for x,y in points], [], faces)
    mesh.update()
    obj = bpy.data.objects.new(region.get('name') or mesh.name, mesh)
    scene.collection.objects.link(obj)
    paint = paints[owner] if owner >= 0 else neutral
    mesh.materials.append(paint)
    obj['nation'] = paint.name
    obj['terrain'] = cell['terr']
    obj['region_id'] = i

bpy.ops.object.camera_add(location=(0, 0, 20))
scene.camera = bpy.context.object
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 15
scene.render.resolution_x, scene.render.resolution_y = 1200, 1600
bpy.ops.object.light_add(type='SUN', rotation=(.45, -.35, 0))
bpy.context.object.data.energy = 3
scene.display.shading.color_type = 'MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()))
