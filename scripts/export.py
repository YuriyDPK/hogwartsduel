"""Run blender -b --python scripts/export.py -- /path/to/parent-directory"""
import bpy
import glob, sys, os
base = sys.argv[sys.argv.index('--') + 1]
for role, pattern in [('harry','Teenage*'), ('draco','A_slender*')]:
    src, = glob.glob(os.path.join(base,'Meshy_AI_' + pattern + '20261224*fbx', '*.fbx'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=src)
    obj, = bpy.context.scene.objects
    obj.location.z -= min(v.co.y for v in obj.data.vertices)
    print(role, obj.dimensions[:])
    bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/models/'+role+'.glb'),export_materials='NONE',export_format='GLB', export_animations=False)
