import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newMatch,move,cast,step,input,concealed,player} from '../shared/duel.js'
import {ceiling,blocked,flySpace} from '../shared/world.js'
import {campus,plan} from '../shared/campus.js'
const ride=(p,seconds,keys={})=>{
  const c=input(keys)
  for(let i=0;i<Math.round(60*seconds);i++)move(p,c,1/60)
}
test('mount is consumed once, height and horizontal speed are server limited, landing is smooth',()=>{
  const p=player(0)
  ride(p,1,{mount:true});assert.ok(p.flying&&p.y>2&&p.y<4)
  ride(p,10,{rise:true,y:500})
  assert.equal(p.y,ceiling)
  ride(p,1,{z:1,run:true,speed:80})
  assert.ok(p.speed<=21&&p.speed>20)
  ride(p,.5,{mount:true})
  assert.ok(p.landing&&p.y>60&&p.y<ceiling)
  ride(p,7)
  assert.equal(p.y,0);assert.ok(!p.flying)
})
test('rider crosses the lake and cannot dismount on water or castle roofs',()=>{
  const p=player(0)
  p.x=-9;p.z=-11
  ride(p,1,{mount:true,rise:true})
  ride(p,1,{z:1})
  ride(p,2,{mount:true})
  assert.ok(p.flying&&!p.landing&&p.noLanding)
  assert.ok(p.z< -20&&p.z> -34)
  const keep=campus.find(o=>o.kind==='grand')
  Object.assign(p,{x:keep.x,z:keep.z,y:ceiling})
  ride(p,2.1,{mount:true})
  assert.ok(p.flying&&p.noLanding)
  assert.ok(p.y>=keep.h+keep.roof)
  assert.ok(blocked(p.x,keep.h+10,p.z))
  assert.ok(!blocked(p.x,p.y,p.z))
})
test('rider inside hall cannot fly through the roof, gates and quadrangle stay clear',()=>{
  const p=player(0)
  p.z=-148
  ride(p,6,{mount:true,rise:true})
  assert.ok(p.y>9&&p.y<12)
  assert.ok(blocked(0,14.01,p.z))
  assert.ok(!blocked(0,5,-127))
  assert.ok(blocked(0,9,-127))
  const court=plan(785,341)
  assert.ok(flySpace(court.x,court.z,12).land)
  const {x,z}=plan(960,284)
  assert.ok(blocked(x,1,z)&&!blocked(x,8,z))
})
test('air duel uses vertical separation, smoke height and 3D spell direction',()=>{
  const m=newMatch(),[a,b]=m.players
  m.wait=0
  Object.assign(a,{flying:true,y:11})
  Object.assign(b,{x:a.x,z:a.z})
  const c=[input(),input()]
  step(m,c,1/60,()=>{})
  assert.equal(a.x,b.x)
  assert.equal(a.z,b.z)
  m.smoke=[{x:0,z:a.z,y:a.y,life:5,index:1}]
  assert.ok(concealed(m,a,b))
  m.smoke[0].y=5
  assert.ok(!concealed(m,a,{...b,z:1,y:11}))
  m.smoke=[]
  b.z=-7
  a.pitch=-Math.atan2(11,14)
  cast(m,0,1,()=>{})
  for(let i=0;i<42;i++)step(m,c,1/60,()=>{})
  assert.equal(b.hp,84)
})
test('stun prevents mounting and arrests ascent on the broom',()=>{
  const p=player(0)
  p.stun=.9
  ride(p,1,{mount:true});assert.ok(!p.flying)
  ride(p,.5,{mount:true,rise:true})
  p.stun=1.5
  const y=p.y
  ride(p,1,{rise:true})
  assert.ok(p.y<y+2)
})
