import test from 'node:test'
import assert from 'node:assert/strict'
import {spatial} from '../shared/voice.js'
test('volume decreases with distance, pan follows camera rotation',()=>{
  const me={x:0,z:0,y:0,yaw:0}
  const [near,mid,far]=[1,10,23].map(x=>spatial(me,{x,y:0,z:0}))
  assert.equal(near.gain,1)
  assert.ok(near.gain>mid.gain && mid.gain>far.gain&&far.gain>0)
  assert.ok(near.pan>0)
  assert.ok(spatial({...me,yaw:Math.PI},{x:1,y:0,z:0}).pan<0)
})
