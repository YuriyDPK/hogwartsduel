import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Bone,Vector3,Group,Quaternion} from 'three'
import {heroes} from '../shared/spells.js'
import {rig} from '../src/rig.js'
import {loadMotion,animate} from '../src/motion.js'
const file=JSON.parse(readFileSync('public/models/moves.json'))
const fetchBefore=globalThis.fetch
globalThis.fetch=async()=>({json:()=>file})
const clips=await loadMotion()
globalThis.fetch=fetchBefore
test('all supplied motion clips and all rig configurations are usable',()=>{
  assert.equal(Object.keys(heroes).length,26)
  for(const key of ['Walking','Running','run_fast_3_inplace','Extra','Unarmed_Vault','ElderRun'])assert.ok(clips[key].length>=20)
  for(const name of Object.keys(heroes)){
    const bones=Array.from({length:16},()=>new Bone())
    const rest=bones.map((_,i)=>new Vector3(0,1.8-i*.05,0))
    const pose=animate(name,bones,rest,new Group(),new Group(),clips,rig(name))
    let time=0
    const play=(state,count=35)=>{
      let yaw
      for(let j=0;j<count;j++){
        yaw=pose(time+=1/60,1/60,state)
        assert.ok(bones.every(b=>b.quaternion.toArray().every(Number.isFinite)))
      }
      return yaw
    }
    play(null)
    play({yaw:0})
    const start=bones[2].rotation.y
    assert.equal(play({yaw:.3,pitch:.25}),0)
    assert.ok(bones[2].rotation.y<start-.15)
    assert.ok(bones[2].rotation.x<-.14)
    const turning=play({yaw:1.55},3)
    assert.ok(turning>0&&turning<1.55)
    assert.ok(play({yaw:1.55})>1.49)
    const poses=[]
    for(const state of [{speed:2.15},{speed:4.15},{speed:6.6},{speed:2.15,back:true},{y:1},{low:true},{speed:4.15,y:1,vy:1}]){
      play(state)
      poses.push(bones[9].quaternion.toArray().map(n=>n.toFixed(3)).join('/'))
    }
    assert.equal(new Set(poses).size,poses.length,name)
  }
})
test('spells animate the wand along their own distinct gesture paths',async()=>{
  const {gestures,stroke}=await import('../shared/gestures.js')
  const {spells}=await import('../shared/spells.js')
  assert.equal(gestures.length,spells.length)
  const paths=new Set()
  for(const s of spells){
    const bones=Array.from({length:16},()=>new Bone())
    const rest=bones.map((_,i)=>new Vector3(0,1.8-i*.05,0))
    const wand=new Group(),tip=new Group()
    const shape=rig('harry')
    const {wrist,offset,rotation}=shape.grip
    for(const [i,p] of [[3,shape.shoulder],[4,shape.elbow]])rest[i].set(-p[0],p[1],p[2])
    rest[5]=wrist
    bones[0].add(bones[1])
    bones[1].add(bones[3])
    bones[3].add(bones[4])
    bones[4].add(bones[5])
    bones[5].add(wand)
    wand.position.copy(offset)
    wand.quaternion.copy(rotation)
    const pose=animate('harry',bones,rest,wand,tip,clips,shape)
    const samples=[]
    for(let i=0;i<32;i++){
      const n=i/31
      assert.ok(stroke(s.id,n).every(Number.isFinite))
      pose(n*.59,.59/32,{gesture:.59*(1-n),spell:s.id})
      assert.ok(wand.position.equals(offset)&&wand.quaternion.equals(rotation))
      const q=wand.getWorldQuaternion(new Quaternion())
      samples.push(new Vector3(0,1,0).applyQuaternion(q).toArray().map(x=>x.toFixed(3)))
    }
    paths.add(JSON.stringify(samples))
  }
  assert.equal(paths.size,new Set(gestures.map(g=>g.id)).size)
})
test('normal and magically boosted jogging stay on the short stride until sprint',()=>{
  for(const name of Object.keys(heroes)){
    const read=new Set()
    const tracks=Object.fromEntries(Object.entries(clips).map(([id,frames])=>[id,new Proxy(frames,{
      get(target,k){if(k==='length')read.add(id);return target[k]}
    })]))
    const bones=Array.from({length:16},()=>new Bone())
    const rest=bones.map((_,i)=>new Vector3(0,1.8-i*.05,0))
    const pose=animate(name,bones,rest,new Group(),new Group(),tracks,rig(name))
    for(const haste of [0,5]){
      read.clear()
      pose(1,1/60,{speed:haste?4.15*1.15:4.15,haste})
      assert.ok(read.has('run_fast_3_inplace'))
      assert.ok(!read.has('Running')&&!read.has('ElderRun'))
    }
    pose(2,1/60,{speed:6.6})
    assert.ok(read.has(name==='dumbledore'?'ElderRun':'Running'))
  }
})
