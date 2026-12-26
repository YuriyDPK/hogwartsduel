import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {rig} from './rig.js'

const v=(...p)=>new T.Vector3(...p)
const themes={
  harry:[0x863c1d,0xe5a945,0x29302e],draco:[0x152322,0xb6cccc,0x174d45],
  dumbledore:[0xb27338,0xe8c580,0x473467],minerva:[0x412319,0xc79950,0x104333],
  snape:[0x211515,0x8c9da6,0x242439],voldemort:[0xbbb097,0x908164,0x163833],
  hermione:[0x895335,0xd78e55,0x681b28],hagrid:[0x694125,0x92703f,0x382216],sirius:[0x39211d,0xbfb5ac,0x393e48],
  lupin:[0x644334,0xb6a48b,0x45424a],lucius:[0x252327,0xc0c8c0,0x244b41],
  arthur:[0x885735,0xc4a06d,0x583f30],ron:[0x865337,0xcba778,0x722d25],
  umbridge:[0xa56c75,0xe5bd9e,0x9c516a],bellatrix:[0x2d1f24,0x958477,0x352535],
  luna:[0xbca487,0xe2d7bf,0x41528a],trelawney:[0x593b3f,0xcca875,0x265762],
  fred:[0x873f22,0xe59c48,0xb63d19],george:[0x603322,0xf5c771,0x357191],
  tonks:[0x472941,0xd18edb,0x832e6b],cedric:[0x643d19,0xf2bc59,0x443620],
  slughorn:[0x573f24,0xab9a60,0x336d53],ginny:[0x893719,0xf6af4a,0x871921],
  riddle:[0x292522,0xb3c3c0,0x174332],
  molly:[0x925432,0xe7b374,0x942f22],moody:[0x413326,0xa0885f,0x8c6729]
}
// The bristles have identical shape and colour on every broom. Reuse a single mesh.
let bristles
export function broom(name){
  const {hips,z}=rig(name),[timber,metal,cord]=themes[name]
  const root=new T.Group()
  root.name='broom'
  root.position.set(0,hips-.13,z)
  const parts=new Map(),tmp=new T.Object3D()
  function part(geometry,color){
    if(!parts.has(color))parts.set(color,[])
    parts.get(color).push(geometry)
  }
  function rod(a,b,r,s,color,n=10){
    const dir=b.clone().sub(a)
    tmp.position.copy(a).lerp(b,.5)
    tmp.quaternion.setFromUnitVectors(v(0,1,0),dir.clone().normalize())
    tmp.updateMatrix()
    part(new T.CylinderGeometry(s,r,dir.length(),n).applyMatrix4(tmp.matrix),color)
  }
  const bend=name==='draco'?.21:name==='hagrid'?.11:.165
  const path=new T.CatmullRomCurve3([v(0,-.055,-1.23),v(0,-.01,-.45),v(0,0,.03),v(0,bend,.54),v(0,bend+.086,1.04),v(0,bend+.157,1.58)])
  part(new T.TubeGeometry(path,34,.04,10,false),timber)
  for(const t of [.19,.33,.51,.575,.731,.76,.93,.97]){
    rod(path.getPointAt(t-.008),path.getPointAt(t+.008),.047,.047,metal)
  }
  rod(path.getPointAt(.594),path.getPointAt(.726),.044,.045,cord)
  rod(path.getPoint(1),path.getPoint(1).add(v(0,.01,.141)),.045,.007,metal)
  for(const sign of [-1,1]){
    const rail=new T.CatmullRomCurve3([v(0,0,.24),v(sign*.17,-.16,.19),v(sign*.205,-.51,.03),v(sign*.2,-.55,-.075),v(sign*.07,-.2,-.26),v(0,0,-.32)])
    part(new T.TubeGeometry(rail,18,.014,7,false),metal)
    rod(v(sign*.135,-.54,-.055),v(sign*.31,-.54,-.055),.021,.021,metal)
  }
  rod(v(0,-.076,-.67),v(0,-.111,-1.15),.087,.168,0x462619,14)
  rod(v(0,-.111,-1.15),v(0,-.142,-1.56),.168,.097,0x462619,14)
  if(!bristles){
    let seed=341
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const hues=[0x362119,0x683b1b,0x915028,0xbd8750,0x51341d]
    for(let j=0;j<175;j++){
      const a=2.4*j,r=.091+.124*rand(),x=Math.sin(a)*r,y=Math.cos(a)*r
      const end=-1.52-rand()*.52
      const points=[v(x*.23,y*.23,-.48),v(x*.52,y*.52-.06,-.73),v(x*1.03,y-.11,-1.14),
        v(x*.85,y*.84-.15,-1.45),v(x*(.53+rand()*.47),y*.58-.09+rand()*.096,end)]
      const tone=hues[j%5]
      for(let i=0;i<4;i++)rod(points[i],points[i+1],[.012,.024,.021,.015][i],[.024,.021,.015,.001][i],tone,4)
    }
    const rods=[]
    for(const hue of hues){
      const color=new T.Color(hue)
      for(const geo of parts.get(hue)){
        const rgb=new Float32Array(geo.attributes.position.count*3)
        for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i)
        geo.setAttribute('color',new T.BufferAttribute(rgb,3))
        rods.push(geo)
      }
      parts.delete(hue)
    }
    bristles=mergeGeometries(rods)
  }
  root.add(new T.Mesh(bristles,new T.MeshStandardMaterial({vertexColors:true,roughness:.73})))
  for(const [z,r] of [[-.54,.089],[-.65,.115],[-.76,.15],[-.82,.156],[-1.147,.221]]){
    rod(v(0,z*.16+.055,z),v(0,z*.16+.05,z-.052),r,r+.012,metal,18)
  }
  for(const [color,geo] of parts){
    const m=new T.MeshStandardMaterial({color,roughness:color===metal?.29:.73,metalness:color===metal?.44:0})
    root.add(new T.Mesh(mergeGeometries(geo),m))
    for(const g of geo)g.dispose()
  }
  root.visible=false
  return root
}
