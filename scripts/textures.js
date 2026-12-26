import sharp from 'sharp'
import {globSync} from 'node:fs'
for(const [name, pattern] of [['harry','Teenage*'],['draco','A_slender*']]){
  for(const [suffix, size, quality] of [['',3072,93],['_normal',1536,89],['_roughness',1024,84]]){
    const [file]=globSync(process.argv[2]+'/Meshy_AI_'+pattern+'20261224*fbx/*quad'+suffix+'.png')
    await sharp(file).resize(size).webp({quality}).toFile('public/models/'+name+suffix+'.webp')
  }
}
