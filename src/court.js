import * as T from 'three'
import {castle} from './castle.js'
import {glow} from './wizard.js'
const tau=2*Math.PI
const load=new T.TextureLoader()
const texture=(name)=>{
  const t=load.load('/art/'+name+'.webp')
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  t.wrapS=t.wrapT=T.RepeatWrapping
  return t
}
const ground=texture('stone')
ground.repeat.set(7.5,7.5)
const sky=texture('sky-night-v2')
sky.wrapS=T.RepeatWrapping
sky.repeat.set(1,1);sky.offset.set(0,0)

function sigil(){
  const c=document.createElement('canvas')
  c.width=c.height=2048
  const g=c.getContext('2d')
  g.translate(1024,1024)
  g.strokeStyle='#ffdd91'
  g.fillStyle='#ffdd91'
  g.shadowColor='#eda64d';g.shadowBlur=10
  function ring(r,w=2){g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,tau);g.stroke()}
  function star(r,b,n){
    g.beginPath()
    for(let i=0;i<2*n;i++){
      const d=i%2?r:b
      g.lineTo(Math.cos(Math.PI*i/n)*d,Math.sin(Math.PI*i/n)*d)
    }
    g.closePath();g.stroke()
  }
  for(const [r,w] of [[1004,4],[991,2],[944,3],[933,1],[677,1],[668,4],[658,1],[607,2],[219,3],[202,2],[155,3],[25,3]])ring(r,w)
  star(937,681,16);star(605,273,8);star(471,219,8)
  for(let i=0;i<96;i++){
    g.rotate(tau/96)
    g.lineWidth=i%8?1.5:3
    g.beginPath();g.moveTo(-8,953);g.lineTo(0,975);g.lineTo(8,953);g.stroke()
    g.fillRect(-1,620,2,i%4?18:32)
    if(i%4===0){
      g.save();g.translate(0,801);star(89,17,4);ring(32);g.restore()
    }
  }
  const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8
  return m
}
// Preserve the panorama's cylindrical horizon and round it into a closed sky at the zenith.
function nightSky(){
  const shell=new T.SphereGeometry(201,80,40,Math.PI/2)
  const {position,uv}=shell.attributes
  const colors=[]
  for(let i=0;i<position.count;i++){
    const y=position.getY(i)/201
    const slope=y/Math.sqrt(Math.max(.00001,1-y*y))
    const v=slope<.41?.403+slope*.912:.77692+.219*(1-Math.exp(-4.16*(slope-.41)))
    uv.setY(i,Math.max(.005,v))
    const fade=1-.98*T.MathUtils.smoothstep(y,.42,.71)
    colors.push(fade,fade,fade)
  }
  shell.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const dome=new T.Mesh(shell,new T.MeshBasicMaterial({map:sky,side:T.BackSide,vertexColors:true,fog:false}))
  const stars=[],tints=[]
  let seed=381
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<1450;i++){
    const y=.38+.62*random(),radius=Math.sqrt(1-y*y),a=tau*random()
    stars.push(197*radius*Math.sin(a),197*y,197*radius*Math.cos(a))
    const tint=(.06+random()**3*.71)*T.MathUtils.smoothstep(y,.38,.55)
    tints.push(.75*tint,.85*tint,tint)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(stars,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  dome.add(new T.Points(geo,new T.PointsMaterial({vertexColors:true,size:1.26,sizeAttenuation:false,fog:false})))
  return dome
}
let magicMap
export function court(scene){
  scene.background=new T.Color(0x1b3555)
  scene.fog=new T.FogExp2(0x1b3555,.0103)
  const dome=nightSky()
  scene.add(dome)
  function stone(map,color,roughness){
    return new T.MeshStandardMaterial({map,color,roughness,bumpMap:map,bumpScale:.44,roughnessMap:map})
  }
  const floor=new T.Mesh(new T.CircleGeometry(15,100),stone(ground,0x737e90,.95))
  floor.rotation.x=-Math.PI*.5;scene.add(floor)
  magicMap??=sigil()
  const runes=new T.Mesh(new T.PlaneGeometry(24.4,24.4),new T.MeshBasicMaterial({map:magicMap,transparent:true,opacity:.67,depthWrite:false,blending:T.AdditiveBlending}))
  runes.rotation.x=-Math.PI/2;runes.position.y=.008;scene.add(runes)
  const moonlight=new T.DirectionalLight(0x89bdff,2.4)
  moonlight.position.set(4,5,-7)
  const bounce=new T.DirectionalLight(0xb7d2ff,1.75)
  bounce.position.set(-6,3,5)
  scene.add(new T.HemisphereLight(0xb6ceff,0xd5a884,.94),moonlight,bounce)
  const update=castle(scene,ground,glow)
  const flames=[[-7.9,-14.6],[7.9,-14.6],[-7.9,13.8],[7.9,13.8]].map(([x,z])=>{
    const l=new T.PointLight(0xff9439,31,7,1.6)
    l.position.set(x,2.53,z);scene.add(l)
    return l
  })
  const sparks=new Float32Array(500*3),geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(sparks,3))
  const embers=new T.Points(geo,new T.PointsMaterial({color:0xffb354,transparent:true,size:.042,blending:T.AdditiveBlending,depthWrite:false}))
  embers.frustumCulled=false;scene.add(embers)
  const frame=(t,camera,overview,baking=false,renderer,clock=t)=>{
    scene.fog.density=overview?.00112:.00445-.00223*T.MathUtils.smoothstep(camera.position.y,4,50)
    dome.scale.setScalar(3)
    bounce.intensity=overview?3.14:1.75
    moonlight.intensity=overview?3.22:2.4
    for(let j=0;j<500;j++){
      const origin=flames[j%flames.length].position
      const f=(t*.39+j*.374)%1
      sparks[j*3]=origin.x+Math.sin(j)*f*.63
      sparks[j*3+1]=origin.y+2.07*f
      sparks[j*3+2]=origin.z+Math.cos(j)*f*.64
    }
    geo.attributes.position.needsUpdate=true
    flames.forEach((g,i)=>{g.intensity=31+4*Math.sin(16*t+i)+3*Math.sin(30*t+i)})
    update(t,baking,camera,renderer,clock)
    dome.position.copy(camera.position)
    dome.rotation.y=Math.sin(.005*t)*.008
  }
  frame.dispose=update.dispose
  frame.impact=update.impact
  return frame
}
