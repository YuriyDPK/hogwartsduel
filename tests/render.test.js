import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {heroes,modelId} from '../shared/spells.js'
import {rig,longSleeves} from '../src/rig.js'
import {gripRadius} from '../src/grip.js'
import {decodeDetail} from '../src/detail.js'
import {RenderScale} from '../src/quality.js'
import {visibility} from '../src/visibility.js'
import {localLights} from '../src/lighting.js'
import {blocked,solid} from '../shared/world.js'

test('all prepared heroes share skin attributes across both detail levels',()=>{
  for(const name of Object.keys(heroes)){
    const bytes=gunzipSync(readFileSync('public/detail/'+modelId(name)+'.bin'))
    const {geo,far}=decodeDetail(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
    const {position,normal,skinIndex,skinWeight,uv}=geo.attributes
    for(const attr of [normal,skinIndex,skinWeight,uv])assert.equal(attr.count,position.count)
    assert.equal(far.attributes.position,position)
    assert.equal(far.attributes.skinWeight,skinWeight)
    assert.ok(geo.index.count>3*far.index.count)
    assert.ok(far.index.count>0&&far.index.count<=30000)
    for(const g of [geo,far]){
      assert.equal(g.index.count%3,0)
      assert.ok(g.index.array.every(v=>v<position.count))
    }
    assert.ok(skinIndex.array.every(v=>v<(longSleeves(name)?20:16)))
    const a=skinWeight.array
    for(let i=0;i<a.length;i+=4)assert.equal(a[i]+a[i+1]+a[i+2]+a[i+3],65535)
  }
})
test('adaptive resolution ignores a hitch, reacts to sustained slow frames and recovers gradually',()=>{
  const q=new RenderScale()
  const run=(n,dt)=>{for(let i=0;i<n;i++)q.sample(dt)}
  for(const mode of ['high','medium','low']){
    const ratio=q.reset(mode,1500,1000,2)
    run(60,.04)
    assert.equal(q.scale,ratio)
  }
  const top=q.reset('auto',1500,1000,2)
  assert.ok(top*top*1500000<=2200001)
  q.sample(.09)
  run(120,1/60)
  assert.equal(q.scale,top)
  for(let i=0;i<120&&q.scale===top;i++)q.sample(1/28)
  const reduced=q.scale
  assert.ok(reduced<top)
  run(120,1/60)
  assert.equal(q.scale,reduced)
  run(800,1/60)
  assert.equal(q.scale,top)
  run(800,.05)
  assert.equal(q.scale,q.bottom)
})
test('only visible instances are submitted, without constant buffer uploads or holes in distant rocks',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,500)
  const grid=visibility(),geo=new T.BoxGeometry(),mat=new T.MeshBasicMaterial()
  const transforms=[-50,-10,10].map(z=>new T.Matrix4().makeTranslation(0,0,z))
  grid.register(scene,geo,mat,transforms,'stone',25)
  grid.register(scene,geo,mat,transforms,'stoneFar',Infinity,25)
  const [near,far]=scene.children
  grid.update(camera)
  assert.equal(near.count,1)
  assert.equal(far.count,1)
  const version=near.instanceMatrix.version
  camera.position.x=.12
  camera.updateMatrixWorld()
  grid.update(camera)
  assert.equal(near.instanceMatrix.version,version)
  camera.rotation.y=Math.PI
  camera.updateMatrixWorld()
  grid.update(camera)
  assert.equal(near.count,1)
  assert.equal(far.count,0)
  assert.equal(near.instanceMatrix.array[14],10)
  grid.update(camera,true)
  assert.equal(near.count,3)
  assert.equal(far.count,0)
})
test('Lumos takes priority over nearby lamps without changing shader light count',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100)
  const lamps=[-2,-4,-6,-20].map(z=>{
    const light=new T.PointLight(0xffcc00,5,4)
    light.position.z=z
    scene.add(light)
    return light
  })
  lamps[3].userData.wand=true
  const update=localLights(scene,2)
  update(camera)
  assert.deepEqual(scene.children.map(o=>o.position.z),[-20,-2])
  lamps[3].intensity=0
  update(camera)
  assert.deepEqual(scene.children.map(o=>o.position.z),[-2,-4])
})
test('grid collision agrees with a full scene query across cell boundaries and roof heights',()=>{
  let seed=13
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  // A radius of exactly 1 uses the accelerated path. The next representable
  // larger value falls back to a complete scan of the same footprints.
  assert.ok(solid.length>100)
  for(let i=0;i<6000;i++){
    const x=-50+180*rnd(),y=35*rnd(),z=-170+220*rnd()
    assert.equal(blocked(x,y,z,1),blocked(x,y,z,1+Number.EPSILON))
  }
})

test('new heroes keep face vertices bound to the head during turns',()=>{
  for(const name of ['cedric','ginny','fred','george','riddle','slughorn','tonks','minerva','hermione','draco','snape','harry','ron','bellatrix','lucius','arthur','lupin','umbridge','luna','trelawney','molly','moody','dumbledore','sirius','hagrid']){
    const bytes=gunzipSync(readFileSync('public/detail/'+modelId(name)+'.bin'))
    const {geo}=decodeDetail(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
    const {position,skinIndex,skinWeight}=geo.attributes
    const face=rig(name).neck+.07
    let count=0
    for(let i=0;i<position.count;i++){
      if(position.getY(i)<face||Math.abs(position.getX(i))>.20)continue
      let head=0
      for(let j=0;j<4;j++)if(skinIndex.array[i*4+j]===2)head+=skinWeight.array[i*4+j]
      assert.ok(head>=65534,name+' vertex '+i)
      count++
    }
    assert.ok(count>100,name)
  }
})


test('distal hands and cuffs stay on the correct arm when raised',()=>{
  for(const name of Object.keys(heroes)){
    const bytes=gunzipSync(readFileSync('public/detail/'+modelId(name)+'.bin'))
    const {geo}=decodeDetail(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
    const {position,skinIndex,skinWeight}=geo.attributes
    const {hand}=rig(name)
    let checked=0
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i)
      if(Math.abs(x)<hand[0]-.074||y>hand[1]+.12)continue
      let attached=0
      for(let j=0;j<4;j++){
        const bone=skinIndex.array[i*4+j]
        if(x<0?(bone===4||bone===5):bone===8)attached+=skinWeight.array[i*4+j]
      }
      assert.ok(attached>=65534,name+' vertex '+i)
      checked++
    }
    assert.ok(checked>10,name)
  }
})

test('both detail levels leave a cylindrical opening inside the clenched hand',()=>{
  const origin=new T.Vector3(),tri=new T.Triangle(),nearest=new T.Vector3()
  for(const name of Object.keys(heroes)){
    const bytes=gunzipSync(readFileSync('public/detail/'+modelId(name)+'.bin'))
    const {geo,far}=decodeDetail(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
    const {position,skinIndex,skinWeight}=geo.attributes
    const {offset,rotation,wrist}=rig(name).grip
    const inv=rotation.clone().invert(),radius=gripRadius(name)
    const points=[]
    for(let i=0;i<position.count;i++){
      if(skinIndex.getX(i)!==5)continue
      const p=new T.Vector3().fromBufferAttribute(position,i).sub(wrist).sub(offset).applyQuaternion(inv)
      if(Math.hypot(p.x,p.z)<1.25*radius)assert.equal(skinWeight.getX(i),1,name+' contact must follow wrist')
      points[i]=p
    }
    for(const g of [geo,far]){
      const quadrants=new Set()
      const idx=g.index.array
      let min=Infinity
      for(let i=0;i<idx.length;i+=3){
        const a=points[idx[i]],b=points[idx[i+1]],c=points[idx[i+2]]
        if(!a||!b||!c||a.equals(b)||a.equals(c)||b.equals(c))continue
        // Project whole faces onto the plane perpendicular to the shaft.
        tri.set(a,b,c)
        tri.a.y=tri.b.y=tri.c.y=0
        const d=tri.closestPointToPoint(origin,nearest).length()
        min=Math.min(min,d)
        if(d<radius*1.35)quadrants.add(Math.floor(Math.atan2(nearest.z,nearest.x)*2/Math.PI))
      }
      assert.ok(min>=radius&&min<radius+.001,name+' handle clearance '+(min-radius))
      assert.ok(quadrants.size>=4,name+' must wrap around the handle')
    }
  }
})

test('long robe hems never follow arms and both loose sleeves hang from the correct arm',()=>{
  for(const name of ['voldemort','dumbledore']){
    const bytes=gunzipSync(readFileSync('public/detail/'+modelId(name)+'.bin'))
    const {geo}=decodeDetail(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
    const {position,skinWeight,skinIndex}=geo.attributes
    const hangs=new Set()
    for(let i=0;i<position.count;i++){
      const y=position.getY(i),x=position.getX(i)
      if(name==='dumbledore'&&y<.07){
        assert.equal(skinIndex.getX(i),x<0?14:15)
        assert.ok(skinWeight.getX(i)>.96)
      }
      for(let j=4*i;j<4*i+4;j++){
        if(!skinWeight.array[j])continue
        const bone=skinIndex.array[j]
        if(y<.52){
          if(name==='voldemort')assert.equal(bone,13)
          else assert.ok(bone>=9&&bone<=15)
        }
        if(bone>=16){
          assert.equal(bone<18,x<0)
          hangs.add(bone)
        }
      }
    }
    assert.equal(hangs.size,4)
  }
})

test('sewn sleeves never pull the lower robe or boots up with the wand',()=>{
  for(const name of ['minerva','hermione','snape']){
    const bytes=gunzipSync(readFileSync('public/detail/'+modelId(name)+'.bin'))
    const {geo}=decodeDetail(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
    const {position,skinIndex,skinWeight}=geo.attributes
    for(let i=0;i<position.count;i++){
      if(position.getY(i)>=.55)continue
      for(let j=4*i;j<4*i+4;j++){
        const bone=skinIndex.array[j]
        if(bone>=3&&bone<=8)assert.equal(skinWeight.array[j],0,name+' vertex '+i)
      }
    }
  }
})
