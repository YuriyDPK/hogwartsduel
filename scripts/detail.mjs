// Bake the bind pose and two index sets once instead of smoothing weights in every lobby.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptSimplifier} from 'meshoptimizer'
import {heroes,modelId} from '../shared/spells.js'
import {bindWeights} from '../src/rig.js'
import {detailVersion} from '../src/detail.js'

await MeshoptSimplifier.ready
MeshoptSimplifier.useExperimentalFeatures=true
const loader=new GLTFLoader()
mkdirSync('public/detail',{recursive:true})
const selected=process.argv.slice(2)
for(const hero of new Set(Object.keys(heroes).filter(id=>!selected.length||selected.includes(id)).map(modelId))){
  const file=readFileSync('public/models/'+hero+'.glb')
  const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
  scene.updateMatrixWorld(true)
  let geo
  scene.traverse(o=>{if(o.isMesh)geo=o.geometry.applyMatrix4(o.matrixWorld)})
  bindWeights(geo,hero)
  const {position,normal,uv,skinIndex,skinWeight}=geo.attributes
  if(position.count>=65535||position.array.length!==3*position.count)throw Error(hero)
  // Edge collapses can bridge the opening between the palm and fingertips.
  // Keep the grasp intact without raising the total distant triangle budget.
  const lock=Uint8Array.from({length:position.count},(_,i)=>Number(skinIndex.getX(i)===5))
  const [low,error]=MeshoptSimplifier.simplifyWithAttributes(
    new Uint32Array(geo.index.array),position.array,3,position.array,3,[],lock,30000,.009)
  const weights=new Uint16Array(skinWeight.array.length)
  for(let i=0;i<weights.length;i+=4){
    let rest=65535
    for(let j=1;j<=3;j++)rest-=weights[i+j]=Math.round(65535*skinWeight.array[i+j])
    weights[i]=rest
  }
  const header=new Uint32Array([detailVersion,position.count,geo.index.count,low.length])
  const arrays=[header,new Float32Array(position.array),new Float32Array(uv.array),
    new Uint8Array(skinIndex.array),weights,Int16Array.from(normal.array,n=>Math.round(32767*n)),
    new Uint16Array(geo.index.array),new Uint16Array(low)]
  const packed=gzipSync(Buffer.concat(arrays.map(a=>Buffer.from(a.buffer))),{level:6})
  writeFileSync('public/detail/'+hero+'.bin',packed)
  console.log(hero,packed.length,low.length/3,error.toFixed(5))
}
const layout=JSON.parse(readFileSync('src/landscape.json'))
const terrain=readFileSync('public/scenery/landscape.bin')
const distant={}
for(const [id,[offset,n,count]] of Object.entries(layout)){
  if(!id.startsWith('stone'))continue
  const p=new Float32Array(terrain.buffer,terrain.byteOffset+offset,n*8)
  const indices=new Uint32Array(terrain.buffer,terrain.byteOffset+offset+n*32,count)
  distant[id]=[...MeshoptSimplifier.simplify(indices,p,8,330,.09)[0]]
}
writeFileSync('src/distant-stones.json',JSON.stringify(distant)+'\n')
