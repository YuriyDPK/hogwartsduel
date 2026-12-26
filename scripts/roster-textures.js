import sharp from 'sharp'
import {readdirSync} from 'node:fs'
import {join} from 'node:path'
const dir=process.argv[2]
for(const source of readdirSync(dir).filter(f=>f.endsWith('.fbx')&&f!=='draco.fbx')){
  const name=source.slice(0,-4)
  for(const [suffix, size, quality] of [['',2048,93],['_normal',1024,88],['_roughness',768,80]]){
    await sharp(join(dir,name+suffix+'.png')).resize(size).webp({quality}).toFile('public/models/'+name+suffix+'.webp')
  }
}
