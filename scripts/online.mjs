import {returningPlayer} from './choose.mjs'
import {chromium} from 'playwright'
import {io} from 'socket.io-client'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {execFileSync} from 'node:child_process'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const url=process.env.GAME_URL||'http://localhost:5173/'
const folder=mkdtempSync(join(tmpdir(),'duel-test-'))
const clip=join(folder,'clip.wav')
// Feed an existing in-game effect through a temporary, entirely synthetic input device.
execFileSync('ffmpeg',['-v','error','-i','public/audio/bolt.mp3','-ac','1','-ar','48000',clip])
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--mute-audio',
  '--use-file-for-fake-audio-capture='+clip,'--enable-unsafe-swiftshader',
  '--disable-background-timer-throttling','--disable-renderer-backgrounding'
]})
const peers=[]
const waitFor=async(fn,label)=>{
  for(let i=0;i<140;i++){if(await fn())return;await wait(100)}
  throw Error('Timeout '+label)
}
const errors=[]
const joinRoom=async(code,hero='draco')=>{
  const client=io(url,{forceNew:true,transports:['websocket'],reconnection:false})
  peers.push(client)
  await once(client,'connect',{signal:AbortSignal.timeout(10000)})
  client.emit('enter',{mode:'join',hero,code})
  return client
}
try{
const page=await browser.newPage({viewport:{width:1280,height:800}})
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
await page.addInitScript(()=>{
  window.SpeechRecognition=window.webkitSpeechRecognition=undefined
  window.played=0
  window.clips=0
  window.gains=[]
  const start=AudioBufferSourceNode.prototype.start
  const downstream=new WeakMap()
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(destination,...args){
    downstream.set(this,destination)
    return connect.call(this,destination,...args)
  }
  AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer?.sampleRate===16000&&this.buffer.length===640){
      window.played++
      window.gains.push(downstream.get(this).gain.value)
    }else window.clips++
    return start.apply(this,args)
  }
})
page.setDefaultTimeout(25000)
const act=k=>page.locator('[data-act="'+k+'"]').first().click()
await returningPlayer(page,url,'snape')
await act('lobby');await act('host')
const room=await page.locator('.code strong').textContent()
const a=await joinRoom(room,'minerva')
await once(a,'lobby')
const b=await joinRoom(room,'hagrid')
await once(b,'lobby')
const c=await joinRoom(room,'voldemort')
await once(c,'lobby')
const outside=await joinRoom(room)
assert.match((await once(outside,'notice'))[0],/четыре/)
outside.emit('enter',{mode:'host',hero:'draco'})
await once(outside,'lobby')
let escaped=0,frames=0,state,hits=0
outside.on('voice',()=>escaped++)
a.on('voice',(id,data)=>{
  assert.equal(id,0)
  assert.equal(data.byteLength,1280)
  if(frames++<600)a.emit('voice',data)
})
a.on('snapshot',m=>{state=m})
a.on('effect',e=>{if(e.i===0&&e.kind==='cast')hits++})
await page.waitForSelector('.members>div:nth-child(4) .portrait')
await page.waitForTimeout(800)
await page.screenshot({path:join(folder,'room.jpg')})
for(const member of [a,b,c])member.emit('ready')
await act('ready')
await page.waitForSelector('.vitals.many')
await page.waitForFunction(()=>window.played>3)
await waitFor(()=>state?.wait===0,'countdown')
assert.equal(state.players.length,4)
await page.waitForTimeout(3300);await page.screenshot({path:join(folder,'fight.jpg')})
console.log('Full room, rejection, four active players, live audio relay and browser playback confirmed',folder)
const far=await page.evaluate(()=>window.gains.at(-1))
a.emit('control',{yaw:Math.PI,z:1,run:true})
await waitFor(()=>state.players[1].z>=4,'proximity')
a.emit('control',{yaw:Math.PI})
await page.waitForFunction(()=>window.gains.at(-1)>.8)
const close=await page.evaluate(()=>window.gains.at(-1))
assert.ok(far<.5&&close>.8)
console.log('Received',frames,'audio frames. Distant and near gains',far,close)
await act('book')
await page.waitForFunction(()=>document.querySelector('.mic-meter').value>0)
const learn=page.locator('.learn').first()
await learn.click()
await page.waitForFunction(()=>document.querySelector('.learn').textContent.includes('Запомнено'))
await page.waitForSelector('.spell.heard')
await act('close')
await waitFor(()=>hits>0,'voice spell')
console.log('Local template matching triggered cast with speech API unavailable. Sound clips played',await page.evaluate(()=>window.clips))
await act('mic')
await page.waitForTimeout(900)
const before=frames
await page.waitForTimeout(2000)
assert.equal(frames,before)
assert.equal(escaped,0)
c.close()
await waitFor(()=>state.players[3].hp===0,'departure')
assert.equal(state.winner,null)
assert.deepEqual(errors,[])
console.log('Microphone mute, voice isolation and 4→3 match continuity OK')
}finally{
 for(const peer of peers)peer.close()
 await browser.close()
}
