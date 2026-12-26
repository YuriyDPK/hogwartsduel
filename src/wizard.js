import {modelId} from '../shared/spells.js'
import * as T from 'three'
import {gripRadius} from './grip.js'
import {makeWand} from './wands.js'
import {bindWeights,rig,longSleeves} from './rig.js'
import {animate,loadMotion} from './motion.js'
import {decodeDetail,detailVersion} from './detail.js'

const v = (x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const content = new Map()
const skinTexture = new T.TextureLoader()
async function geometry(name){
  if(typeof DecompressionStream==='function'){
    try{
      const response=await fetch('/detail/'+name+'.bin?v='+detailVersion+'-roster2')
      if(response.ok){
        const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
        return decodeDetail(await new Response(stream).arrayBuffer())
      }
    }catch(err){console.warn('Character fallback',err)}
  }
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  const glb=await new GLTFLoader().loadAsync('/models/'+name+'.glb?v=roster2')
  glb.scene.updateMatrixWorld(true)
  let geo
  glb.scene.traverse(o=>{if(o.isMesh)geo=o.geometry.applyMatrix4(o.matrixWorld)})
  bindWeights(geo,name)
  return {geo,far:geo}
}

export function loadWizard(id){
  const name=modelId(id)
  if(content.has(name)) return content.get(name)
  const base='/models/'+name
  const p=Promise.all([geometry(name), ...['','_normal','_roughness'].map(s=>skinTexture.loadAsync(base+s+'.webp?v=roster2'))])
    .then(([model,map,normalMap,roughnessMap])=>{
      for(const img of [map,normalMap,roughnessMap]){img.flipY=false; img.anisotropy=4}
      map.colorSpace=T.SRGBColorSpace
      return {...model,material:new T.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:.93,normalScale:new T.Vector2(.53,.53)})}
    })
  content.set(name,p)
  return p
}

let halo
export function glow(color, size, alpha=1){
  if(!halo){
    const c=document.createElement('canvas');c.width=c.height=128
    const g=c.getContext('2d'), r=g.createRadialGradient(64,64,0,64,64,64)
    for(const [x,a] of [[0,1],[.08,.96],[.21,.46],[.42,.16],[.73,.038],[1,0]]) r.addColorStop(x,'rgba(255,255,255,'+a+')')
    g.fillStyle=r;g.fillRect(0,0,128,128);halo=new T.CanvasTexture(c)
  }
  const s=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity:alpha,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  s.scale.setScalar(size)
  return s
}

export async function makeWizard(name){
  const [{geo,far,material},tracks]=await Promise.all([loadWizard(name),loadMotion()])
  const root=new T.Group(), mesh=new T.SkinnedMesh(geo,material)
  mesh.boundingSphere=new T.Sphere(v(0,.95,0),1.72); mesh.castShadow=true; mesh.receiveShadow=true
  root.add(mesh)
  const shape=rig(name)
  const bones=[], rest=[]
  function bone(parent,xyz){
    const b=new T.Bone()
    b.position.copy(xyz)
    if(parent!==null){b.position.sub(rest[parent]); bones[parent].add(b)}
    else mesh.add(b)
    rest.push(xyz);bones.push(b)
  }
  const {hips,leg,z,neck,hand,shoulder,elbow,grip}=shape
  bone(null,v(0,hips,z));bone(0,v(0,hips+.11,z));bone(1,v(0,neck,z))
  for(const s of [-1,1]){
    let a=bones.length
    const joint=([x,y,z])=>v(x*s,y,z)
    bone(1,joint(shoulder))
    bone(a,joint(elbow))
    bone(a+1,s<0?grip.wrist:joint(hand))
  }
  for(const s of [-1,1]){
    bone(0,v(s*leg*.86,hips-.015,z));bone(bones.length-1,v(s*leg,hips*.52,z+.01))
  }
  bone(0,v(0,hips-.025,z-.11))
  bone(10,v(-leg,.106,z-.025))
  bone(12,v(leg,.106,z-.025))
  if(longSleeves(name))for(const forearm of [4,7]){
    bone(forearm,rest[forearm])
    bone(forearm,rest[forearm+1])
  }
  mesh.bind(new T.Skeleton(bones))
  const {stick,tip,palm}=makeWand(name,glow)
  // Keep the model's own hand and sleeve; the wand follows its wrist bone.
  palm.visible=false
  const band=new T.MeshStandardMaterial({color:0x49332b,roughness:.72})
  bones[5].add(stick)
  stick.position.copy(grip.offset)
  stick.quaternion.copy(grip.rotation)
  const pose=animate(name,bones,rest,stick,tip,tracks,shape)
  pose(0,0,null)
  const detail=[]
  mesh.traverse(o=>{if(o.isMesh&&o!==mesh)detail.push(o)})
  const shaft=new T.Mesh(new T.CylinderGeometry(.006,gripRadius(name),tip.position.y+.085,6),band)
  shaft.position.y=(tip.position.y-.085)/2
  const ornament=new T.Group(),simple=new T.Group()
  ornament.add(...stick.children.filter(o=>o.isMesh))
  simple.add(shaft)
  stick.add(ornament,simple)
  shaft.visible=false
  let reduced=false
  function setDetail(distance,threshold){
    const next=distance>(reduced?threshold*.85:threshold)
    if(next===reduced)return
    reduced=next
    mesh.geometry=next?far:geo
    for(const obj of detail)obj.visible=!next
    shaft.visible=next
  }
  return {root,pose,tip,name,mesh,palm,setDetail}
}

export function lights(scene){
  scene.add(new T.HemisphereLight(0xdbe7ff,0xb29fa0,1.1))
  for(const [x,y,z,c,i] of [[-2.7,3,3.8,0xffdebf,1.97],[3,2,-2.4,0x8bc4ff,4.2],[-3,1,-1.7,0xff9a42,3.3],[2,1,1,0x93bdff,.69]]){
    const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)
  }
}
