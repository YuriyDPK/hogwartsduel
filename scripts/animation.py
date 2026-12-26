"""blender -b --python scripts/animation.py -- /path/to/roster"""
import bpy,sys,json
from pathlib import Path
src=Path(sys.argv[sys.argv.index('--')+1])
out=Path('public/models')
clips={}
joints=['Hips','Spine','Spine2','Neck','Head','HeadTop_End','headfront']
for side in ('Right','Left'):
    joints+=[side+joint for joint in ('Arm','ForeArm','Hand','HandMiddle1','UpLeg','Leg','Foot','ToeBase')]
def vector(p):
    return [round(v,5) for v in (p.x,p.z,-p.y)]
for path in sorted(src.glob('*.fbx')):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(path))
    scene=bpy.context.scene
    hero=path.stem
    obj,=[o for o in scene.objects if o.type=='MESH']
    arm=next((o for o in scene.objects if o.type=='ARMATURE'),None)
    if arm:
        for action in bpy.data.actions:
            arm.animation_data.action=action
            arm.animation_data.action_slot=action.slots[0]
            key=action.name.split('|')[-1]
            if key.startswith('_'):key='Extra'
            if hero=='dumbledore':key='ElderRun'
            frames=[]
            for frame in range(int(action.frame_range.x),int(action.frame_range.y)+1):
                scene.frame_set(frame)
                frames.append([vector(arm.matrix_world @ arm.pose.bones[('mixamorig:' if j!='headfront' else '')+j].head) for j in joints])
            clips[key]=frames
        arm.data.pose_position='REST'
        bpy.context.view_layer.update()
        obj.modifiers.clear()
        mat=obj.matrix_world.copy()
        obj.parent=None
        obj.matrix_world=mat
        bpy.data.objects.remove(arm,do_unlink=True)
    if hero=='draco':continue
    obj.location.z-=min((obj.matrix_world@v.co).z for v in obj.data.vertices)
    bpy.ops.export_scene.gltf(filepath=str((out/(hero+'.glb')).resolve()),export_materials='NONE',export_format='GLB', export_animations=False,export_skins=False)
print('Clips',[(key,len(data)) for key,data in clips.items()])
(out/'moves.json').write_text(json.dumps({'fps':30,'joints':joints,'clips':clips},separators=(',',':')))
