import test from 'node:test'
import assert from 'node:assert/strict'
import {Templates} from '../src/pronunciation.js'
import {spells} from '../shared/spells.js'

test('learned voice features persist across reloads and corrupt entries are ignored',()=>{
  const storage=new Map()
  globalThis.localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)}
  try{
    const voice=new Templates(()=>{},()=>{},()=>{})
    voice.learn(spells[1])
    const frame=Int16Array.from({length:640},(_,i)=>Math.round(9000*Math.sin(i*.17)))
    for(let i=0;i<8;i++)voice.process(frame,.2)
    for(let i=0;i<6;i++)voice.process(new Int16Array(640),0)
    const restored=new Templates(()=>{},()=>{},()=>{})
    assert.deepEqual(restored.saved.get(spells[1]),voice.saved.get(spells[1]))
    assert.ok(restored.saved.has(spells[1]))
    storage.set('duelPronunciationV1',JSON.stringify({'1':[[null]],'2':'invalid'}))
    assert.equal(new Templates(()=>{},()=>{},()=>{}).saved.size,0)
  }finally{delete globalThis.localStorage}
})
