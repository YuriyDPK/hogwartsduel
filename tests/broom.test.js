import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../shared/spells.js'
import {broom} from '../src/broom.js'

test('every playable hero can load a broom for battles and flying',()=>{
  for(const hero of Object.keys(heroes)){
    const model=broom(hero)
    assert.ok(model.children.length>0,hero)
  }
})
