"""Extract the Meshy meshes and texture layers by role, without executing archive contents."""
from pathlib import Path
import zipfile,sys
source,target=map(Path,sys.argv[1:3])
target.mkdir(exist_ok=True,parents=True)
for hero,pattern in {
 'draco':'A_slender_aristocratic*All_animation', 'dumbledore':'A_very_tall_elderly*Running',
 'hagrid':'An_enormous_half*fbx','minerva':'A_tall_dignified*fbx','hermione':'An_intelligent*fbx',
 'voldemort':'A_tall_skeletal*fbx','snape':'A_tall_slender*quad (1)','sirius':'A_tall_lean_British*fbx'
}.items():
    path,=source.glob('Meshy_AI_'+pattern+'.zip')
    with zipfile.ZipFile(path) as archive:
        for entry in archive.infolist():
            suffix=Path(entry.filename).suffix
            if suffix not in ('.fbx','.png'):continue
            kind=next((k for k in ['_normal','_roughness','_metallic'] if entry.filename.endswith(k+'.png')),'')
            if kind=='_metallic':continue
            (target/(hero+kind+suffix)).write_bytes(archive.read(entry))
    print(hero,path.name)
