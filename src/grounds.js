import {shore,campus,ravine} from '../shared/campus.js'
import * as T from 'three'
import distant from './distant-stones.json'
import manifest from './landscape.json'
const loader=new T.TextureLoader(),cache={}
let pack
function shapes(){
  return pack??=fetch('/scenery/landscape.bin').then(res=>{
    if(!res.ok)throw Error('Missing landscape geometry')
    return res.arrayBuffer()
  }).then(data=>{
    const geometries={}
    for(const [name,[start,count,length]] of Object.entries(manifest)){
      const buffer=new T.InterleavedBuffer(new Float32Array(data,start,count*8),8)
      const geometry=new T.BufferGeometry()
      for(const [key,n,off] of [['position',3,0],['normal',3,3],['uv',2,6]]){
        geometry.setAttribute(key,new T.InterleavedBufferAttribute(buffer,n,off))
      }
      geometry.setIndex(new T.BufferAttribute(new Uint32Array(data,start+count*32,length),1))
      geometries[name]=geometry
    }
    return geometries
  })
}
export function material(name,color=0xffffff,repeatX=1,repeatY=1){
  function tex(suffix){
    const id=[name,suffix,repeatX,repeatY].join('_')
    if(cache[id])return cache[id]
    const t=loader.load('/scenery/'+name+suffix+'.webp')
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeatX,repeatY)
    t.anisotropy=4
    if(!suffix)t.colorSpace=T.SRGBColorSpace
    return cache[id]=t
  }
  const m=new T.MeshStandardMaterial({map:tex(''),color,roughness:.87})
  if(!['plant','earth','bark'].includes(name)){
    m.normalMap=tex('-n');m.normalScale.set(.82,.82)
  }
  return m
}
export function landscape(scene,positions,register,farCount){
  const group=new T.Group()
  scene.add(group)
  let seed=1817
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  // A tree has a solid trunk with textured roots and four independent radial crown sections.
  const bark=material('bark',0x9d8c7d,1,2),rock=material('stone',0xc1bdba)
  const fern=material('plant',0x9fb279),statue=material('sentinel',0xc6b7a3),door=material('door')
  fern.side=T.DoubleSide;fern.alphaTest=.42
  const dummy=new T.Object3D(),batches=new Map()
  function place(id,mat,x,y,z,sx,sy,sz,a=0,tilt=0){
    dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(tilt,a,0,'YXZ');dummy.updateMatrix()
    if(!batches.has(id))batches.set(id,[mat,[]])
    batches.get(id)[1].push(dummy.matrix.clone())
  }
  const fixed={}
  for(let i=0;i<3;i++){
    const tex=cache['fir'+i]??=loader.load('/scenery/fir'+i+'.webp')
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=2
    const leaves=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide,alphaTest:.20,color:0x9db4a0,emissive:0x030907})
    const parts=[],uv=[],norm=[],ids=[]
    const height=[19,14.2,14.7][i],width=[7.55,6.65,7.36][i]
    for(let n=0;n<4;n++){
      const a=n*Math.PI/4,b=4*n
      for(const [x,y] of [[-.5,0],[.5,0],[.5,1],[-.5,1]]){
        parts.push(x*width*Math.cos(a),y*height,x*width*Math.sin(a))
        uv.push((x+.5+n)/4,y);norm.push(-Math.sin(a),.22,Math.cos(a))
      }
      ids.push(b,b+1,b+2,b,b+2,b+3)
    }
    const crown=new T.BufferGeometry()
    for(const [key,data,size] of [['position',parts,3],['normal',norm,3],['uv',uv,2]])crown.setAttribute(key,new T.Float32BufferAttribute(data,size))
    crown.setIndex(ids)
    fixed['crown'+i]=crown
    fixed['far'+i]=new T.CylinderGeometry(.052,.37,height*.89,5).translate(0,height*.44,0)
    for(const [k,[x,z,h]] of positions.entries()){
      if(k%3!==i)continue
      const a=rnd()*Math.PI*2,size=h/height,spread=size*(1.15+rnd()*.52)
      const far=k<farCount
      const y=(far?-.28:-.06)+ravine(x,z)
      place('crown'+i,leaves,x,y,z,spread,size,spread,a)
      place((far?'far':'fir')+i,bark,x,y,z,size,size,size,a)
      if(!far){
        place('branch'+i,bark,x,y,z,spread,size,spread,a)
        place('dry'+i,bark,x,y,z,size,size,size,a)
        for(let l=0;l<4;l++){
          const r=.5+rnd()*1.04,t=rnd()*6.28,s=.61+rnd()*.69
          place('plant'+(l%4),fern,x+Math.sin(t)*r,y,z+Math.cos(t)*r,s,s,s,t)
        }
      }
    }
  }
  for(const s of [-1,1]){
    // Fewer shoreline stones, with an unobstructed path at either end of the bridge.
    for(let i=0;i<24;i++){
      const x=s*(6.76+rnd()*(s===1?12.4:39)),z=shore(x)[i%2]+(i%2?-.59:.59)
      const r=.34+rnd()**2*1.23
      place('stone'+(i%6),rock,x,-.15,z,r,r*(.65+rnd()*.49),r,rnd()*6.28)
      if(i%2===0)place('plant'+(i/2)%4,fern,x,.01,z-1.12,1.14,1.12,1.14,rnd()*6.28)
    }
    for(let i=0;i<17;i++){
      const r=2+rnd()*5
      place('stone'+i%6,rock,s===1?223+rnd()*5:-92-rnd()*6,-.58,-282+rnd()*180,r,r*1.65,r,rnd()*6.28)
    }
    for(const z of [-105.58,-117.91])for(let i=0;i<19;i++){
      const a=i/18*Math.PI*2,r=i===18?0:.75+.15*rnd(),scale=1.09+.77*rnd()
      place('plant'+(i%4),fern,s*6.28+2.01*r*Math.sin(a),.412,z+3.46*r*Math.cos(a),scale,scale,scale,rnd()*6.28)
    }
  }
  // Crags break the vertical retaining face below the viaduct.
  for(let i=0;i<42;i++){
    const x=-63+i*2.02
    if(Math.abs(x)<6)continue
    place('stone'+i%6,rock,x,-6.58,shore(x)[0]+.23,1.96,5.1+rnd()*1.14,1.57,rnd()*6.28)
  }
  for(let i=0;i<15;i++)place('stone'+i%6,rock,21.88,-6.48,-76+i*2.9,1.58,5.85,2.1,rnd()*6.28)
  for(const {x,z,kind} of campus){
    if(kind==='sentinel')place('sentinel0',statue,x,2.87,z+.35,1.36,1.36,1.36,-Math.sign(x)*.44)
  }
  for(const [i,x,y] of [[0,0,0],[1,.896,1.164],[2,-.987,1.165]]){
    place('door'+i,door,144+x*1.26,y*1.26,-56.13,1.26,1.26,1.26,0)
  }
  const insert=geo=>{
    if(!group.parent)return
    for(const [key,[mat,transforms]] of batches){
      if(!geo[key])continue
      const shape=geo[key]
      const max=distant[key]?33:key.startsWith('plant')?27:/^(branch|dry)/.test(key)?44:Infinity
      register(group,shape,mat,transforms,key,max)
      if(distant[key]){
        const far=new T.BufferGeometry()
        for(const [name,attribute] of Object.entries(shape.attributes))far.setAttribute(name,attribute)
        far.setIndex(distant[key])
        register(group,far,mat,transforms,key+'Far',Infinity,max)
      }
    }
  }
  insert(fixed)
  shapes().then(insert).catch(console.error)
  return ()=>group.removeFromParent()
}
