import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {houses,heroes,modelId} from '../shared/spells.js'
import {wandName} from '../src/wands.js'

test('each of the four houses has a crest and a playable roster',()=>{
  const counts={gryffindor:13,slytherin:8,ravenclaw:2,hufflepuff:3}
  assert.deepEqual(Object.keys(houses).sort(),Object.keys(counts).sort())
  for(const [id,count] of Object.entries(counts)){
    assert.equal(Object.values(heroes).filter(hero=>hero.houseId===id).length,count)
    assert.ok(statSync('public/art/'+id+'.webp').size>0)
  }
  assert.equal(heroes.moody.houseId,'hufflepuff')
  assert.equal(heroes.luna.houseId,'ravenclaw')
  assert.equal(heroes.trelawney.houseId,'ravenclaw')
  assert.equal(heroes.molly.houseId,'gryffindor')
})

test('all selectable heroes have a portrait, wand and fallback mesh with textures',()=>{
  for(const [id,hero] of Object.entries(heroes)){
    assert.equal(hero.house,houses[hero.houseId].name)
    assert.equal(hero.color,houses[hero.houseId].color)
    assert.ok(wandName(id).length>0)
    assert.ok(statSync('public/art/'+id+'.webp').size>0)
    for(const suffix of ['.glb','.webp','_normal.webp','_roughness.webp']){
      assert.ok(statSync('public/models/'+modelId(id)+suffix).size>0)
    }
  }
})
