import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {blocked} from '../shared/world.js'

test('indexed scenery has complete vertices and valid triangle indices',()=>{
  const geometry=readFileSync('public/scenery/landscape.bin')
  const manifest=JSON.parse(readFileSync('src/landscape.json','utf8'))
  let cursor=0
  for(const [name,[start,vertices,indices]] of Object.entries(manifest)){
    assert.equal(cursor,start,name)
    assert.equal(indices%3,0)
    const components=new Float32Array(geometry.buffer,geometry.byteOffset+start,vertices*8)
    assert.ok(components.every(Number.isFinite),name)
    const triangles=new Uint32Array(geometry.buffer,geometry.byteOffset+start+32*vertices,indices)
    assert.ok(triangles.every(i=>i<vertices),name)
    cursor+=vertices*32+indices*4
  }
  assert.equal(geometry.length,cursor)
})
test('new scenery leaves the central bridge and nave walkable',()=>{
  for(const x of [-2,0,2])for(let z=9;z>=-162;z-=.25)assert.ok(!blocked(x,1,z,.39))
  for(const [x,z] of [[4.32,-134.8],[-3.37,-95.53],[-11.1,-14.5]])assert.ok(blocked(x,.7,z))
})
