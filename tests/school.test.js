import {test} from 'node:test'
import assert from 'node:assert/strict'
import {player,input,move} from '../shared/duel.js'
import {schoolName,rooms,level,schoolX,schoolY,inside,storeys,stairAt,angleAt} from '../shared/school.js'
import {campus,plan,survey,ravine,terrainHeight} from '../shared/campus.js'
import {blocked,placeName,confine} from '../shared/world.js'
const advance=(p,keys,n,t)=>{for(let i=0;i<n;i++)move(p,input(keys),1/60,t+i/60)}
test('destinations have clear spawns and the back of the Great Hall opens into the stair hall',()=>{
  for(const spot of rooms){
    assert.ok(!blocked(spot.x,(spot.y||0)+1,spot.z,.39),spot.name)
    const p={...spot,y:spot.y||0}
    confine(p)
    assert.ok(Math.hypot(p.x-spot.x,p.z-spot.z)<.01,spot.name)
    assert.ok(placeName(spot.x,spot.z,spot.y)?.length)
  }
  for(const x of [-1,0,1]){
    const p=Object.assign(player(0),{x,z:-151})
    advance(p,{z:1,run:true},124,0)
    assert.ok(inside(p.x))
    assert.equal(p.y,level)
    assert.equal(placeName(p.x,p.z,p.y),'Вестибюль')
    advance(p,{z:1,run:true,yaw:Math.PI},36,3)
    assert.equal(placeName(p.x,p.z,p.y),'Большой зал')
    assert.equal(p.y,0)
  }
  assert.ok(blocked(0,6,-164.3))
  assert.ok(!blocked(schoolX,schoolY+2,-125.05))
  for(const x of [-10,10])assert.ok(!blocked(schoolX+x,schoolY+2,-115))
})
test('walk up both moving flights and across the bridge to the planetarium without a broom',()=>{
  const p=Object.assign(player(0),{x:schoolX,z:-108,y:schoolY,ground:schoolY})
  advance(p,{z:1,run:true},138,0)
  assert.equal(p.y,schoolY+level)
  assert.equal(schoolName(p.x,p.y,p.z),'Галерея портретов')
  // Walk around the east side of the gallery to the south landing.
  advance(p,{x:1,run:true},78,2.3)
  advance(p,{z:1,yaw:Math.PI,run:true},150,3.6)
  advance(p,{x:-1,run:true},78,6.1)
  assert.equal(p.y,schoolY+level)
  advance(p,{z:1,run:true},216,10)
  assert.equal(p.y,schoolY+level*2)
  assert.equal(schoolName(p.x,p.y,p.z),'Планетарий')
  assert.equal(p.flying,false)
})
test('rotating steps carry a standing player between landings',()=>{
  const p=Object.assign(player(0),{x:schoolX,z:-119,y:schoolY+stairAt(0,-119,angleAt(3,false),false)})
  const y=p.y
  advance(p,{},180,3)
  assert.ok(Math.abs(p.x-schoolX-4)<.02&&Math.abs(p.z+115)<.02)
  assert.ok(Math.abs(p.y-y)<.02)
})

test('nine flights connect the dungeons, entrance, seven upper floors and observatory in both directions',()=>{
  for(let i=0;i<storeys.length-1;i++)for(const back of [0,1]){
    const north=!!(i%2)===!!back,y=(i+back)*level
    const p=Object.assign(player(0),{x:schoolX+(i%2?5:-5),z:north?-85:-100,y,ground:y})
    advance(p,{z:1,run:true,yaw:north?0:Math.PI},140,0)
    assert.ok(Math.abs(p.y-(i+1-back)*level)<.01,'passage '+i+' '+back)
    assert.ok(north?p.z< -100:p.z> -85)
  }
})
test('film plan has the two greenhouse rows, off-axis hall, covered western crossing and open clock gate',()=>{
  assert.equal(campus.filter(o=>o.kind==='glasshouse').length,10)
  const {x,z}=plan(837,727)
  assert.ok(Math.abs(x)<.01&&Math.abs(z+127)<.01)
  for(const v of [620,622,624])for(let u=98;u<=770;u+=2){
    const p=plan(u,v)
    assert.ok(!blocked(p.x,1,p.z,.39),u+' / '+v)
    const [a,b]=survey(p.x,p.z)
    assert.ok(Math.abs(u-a)+Math.abs(v-b)<.00001)
  }
  const m=plan(269,622)
  assert.ok(ravine(m.x,m.z)<-8)
  assert.equal(terrainHeight(m.x,m.z),0)
})
test('walk down to the pier, follow the planks and return to land',()=>{
  const p=Object.assign(player(0),{x:-72,z:-106})
  advance(p,{z:-1},685,0)
  assert.equal(placeName(p.x,p.z,p.y),'Причал')
  assert.equal(p.y,-9.3)
  advance(p,{x:1,run:true},180,12)
  assert.ok(p.x> -53&&p.y===-9.3)
  advance(p,{x:-1,run:true},180,15)
  advance(p,{z:1,run:true},215,18)
  assert.equal(p.y,0)
  assert.ok(p.z< -104)
})
