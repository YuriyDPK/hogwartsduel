import test from 'node:test'
import assert from 'node:assert/strict'
import {Lesson} from '../src/lesson.js'
import {spells} from '../shared/spells.js'
import {trainingComplete} from '../src/spell-progress.js'

const ids=[0,2,5,10,19]
function setup(t,known=[]){
  const storage=new Map([['duelLearnedSpellsV1',JSON.stringify(known)]])
  globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
  t.after(()=>{delete globalThis.localStorage})
  return ()=>JSON.parse(storage.get('duelLearnedSpellsV1'))
}
function runLesson(lesson,sequence){
  const transitions=[]
  lesson.onStep=()=>transitions.push(lesson.current)
  for(const id of sequence){
    assert.equal(lesson.current,id)
    assert.equal(lesson.finished,false)
    const [player,snape]=lesson.match.players
    for(let n=0;n<3;n++){
      if(id===5)assert.equal(player.hp,34+22*n)
      if(id===10)assert.ok(snape.shield>0)
      assert.equal(lesson.count,n)
      lesson.emit('cast',id)
      lesson.update(1.25)
      if(id===5)assert.equal(player.hp,56+22*n)
    }
    assert.ok(lesson.learned.has(id),spells[id].name)
  }
  assert.ok(lesson.finished)
  assert.deepEqual(transitions,sequence.slice(1))
}

test('the five basic spells require three successes each, including three broken shields',t=>{
  const stored=setup(t)
  const events=[]
  const lesson=new Lesson('harry',e=>events.push(e),()=>{})
  assert.equal(lesson.room.players[1].hero,'snape')
  assert.equal(trainingComplete(),false)
  lesson.emit('cast',1)
  assert.equal(lesson.count,0)
  lesson.emit('control',{yaw:Math.PI/2})
  lesson.emit('cast',0)
  lesson.update(4.1)
  assert.equal(lesson.count,0)
  lesson.emit('control',{yaw:0})
  runLesson(lesson,ids)
  assert.equal(events.filter(e=>e.kind==='break').length,3)
  assert.deepEqual(stored(),ids)
  assert.equal(trainingComplete(),true)
  const explore=new Lesson('harry',()=>{},()=>{},true)
  explore.emit('cast',16)
  assert.ok(explore.match.players[0].light)
})

test('old partial progress resumes, while graduates can replay all five without losing access',t=>{
  const stored=setup(t,[16,17,0,1])
  runLesson(new Lesson('harry',()=>{},()=>{}),ids.slice(1))
  assert.ok(trainingComplete())
  const before=stored()
  runLesson(new Lesson('harry',()=>{},()=>{}),ids)
  assert.deepEqual(stored(),before)
  assert.ok(trainingComplete(new Set(spells.map(s=>s.id))))
})
