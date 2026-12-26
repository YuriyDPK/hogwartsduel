"""Fetch the named CC0 environment sources only, into the supplied staging directory."""
import sys,json,subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
out=Path(sys.argv[1])
def fetch(url,file):
    if file.exists() and file.stat().st_size>0:return
    assert url.startswith(('https://api.polyhaven.com/','https://dl.polyhaven.org/'))
    file.parent.mkdir(exist_ok=True,parents=True)
    tmp=file.with_suffix(file.suffix+'.part')
    subprocess.run(['curl','-fsSL','--max-time','130','--retry','2','-A','HogwartsDuelAssetPrep/1.0',url,'-o',str(tmp)],check=True)
    tmp.rename(file)
def asset(name):
    meta=out/(name+'.json')
    fetch('https://api.polyhaven.com/files/'+name,meta)
    info=json.loads(meta.read_text())
    path=out/name
    if name=='fir_tree_01':
        gl=info['gltf']['1k']['gltf']
        fetch(gl['url'],out/'fir.gltf')
        fetch(gl['include']['fir_tree_01.bin']['url'],out/'fir_tree_01.bin')
    if name=='fern_02':fetch(info['Alpha']['1k']['jpg']['url'],path/'alpha.jpg')
    if name=='fir_tree_01' or 'gltf' not in info:
        kinds=['bark_diff','twig_alpha','twig_diff'] if name=='fir_tree_01' else ['Diffuse','nor_gl']
        for k in kinds:
            j=next((v for key,v in info.items() if key.lower()==k.lower()),None)
            if not j:print(name,info.keys(),flush=True);continue
            fetch(j['1k']['jpg']['url'],path/(k+'.jpg'))
    else:
        gl=info['gltf']['1k']['gltf']
        fetch(gl['url'],path/(name+'.gltf'))
        for fn,ref in gl['include'].items():
            f=path/fn
            assert f.resolve().is_relative_to(path.resolve())
            if ref['size']>70000000:raise RuntimeError('Model over budget')
            fetch(ref['url'],f)
    print(name,'staged',flush=True)
def process(n):
    try:asset(n)
    except Exception as e: print(n,e,flush=True)
with ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(process,sys.argv[2:]))
