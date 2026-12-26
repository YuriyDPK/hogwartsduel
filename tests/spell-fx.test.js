import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {spells} from '../shared/spells.js'
import {spellEffects} from '../src/spell-fx.js'
import {Sound} from '../src/sound.js'

test('each spell emits a distinct shape and the shared batch clears after the effect',()=>{
  const scene=new T.Scene(),shapes=new Set()
  const dots=[]
  const fx=spellEffects(scene,{add:(p,size)=>dots.push(...p.toArray(),size)})
  const mesh=scene.getObjectByName('spell ribbons')
  const actor={marker:{position:new T.Vector3(),visible:true}}
  const shot=new T.Group()
  for(const {id} of spells){
    const f={direct:true,age:.14,duration:.37,origin:new T.Vector3()}
    fx.launch(f,{id,i:0,kind:'cast'},{yaw:.7})
    fx.burst(f,actor)
    fx.flush()
    const {attributes,instanceCount}=mesh.geometry
    const points=attributes.fromWidth.array.slice(0,instanceCount*4)
    assert.ok(points.length+dots.length>0&&points.every(Number.isFinite)&&dots.every(Number.isFinite))
    shapes.add(JSON.stringify([...points,...dots]))
    dots.length=0
    fx.travel(id,shot,.5)
    fx.flush()
    fx.flush()
    assert.equal(mesh.visible,false)
  }
  assert.equal(shapes.size,spells.length)
})

test('every successful cast selects its own non-overlapping audio cue',()=>{
  const sound=Object.create(Sound.prototype)
  const cues=[]
  sound.me=0
  sound.players=[{x:0,y:0,z:0,yaw:0}]
  sound.clips={spells:true}
  sound.play=(name,gain,pan,loop,cue)=>{
    assert.equal(name,'spells')
    assert.ok(gain>0&&pan>0&&!loop)
    cues.push(cue)
  }
  for(const {id} of spells)sound.event({id,kind:'cast',x:3,y:1,z:0})
  assert.equal(new Set(cues.map(c=>c.key)).size,spells.length)
  let end=0
  for(const cue of cues){
    assert.ok(cue.start>=end&&cue.duration>.15)
    end=cue.start+cue.duration+.04
  }
})
