import {returningPlayer} from './choose.mjs'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {io} from 'socket.io-client'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const url=process.env.GAME_URL||'http://127.0.0.1:5173/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader',
  '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--mute-audio']})
const peers=[]
async function check(fn,label){
  for(let n=0;n<180;n++){if(await fn())return;await wait(80)}
  throw Error('Timed out waiting for '+label)
}
async function peer(hero,code){
  const c=io(url,{forceNew:true,reconnection:false,autoConnect:false,transports:['websocket']})
  peers.push(c)
  c.on('snapshot',m=>{c.state=m})
  c.on('start',m=>{c.state=m})
  c.on('lobby',r=>{c.room=r})
  c.connect()
  await once(c,'connect',{signal:AbortSignal.timeout(12000)})
  c.emit('enter',{mode:code?'join':'host',code,sport:!code,hero})
  await check(()=>c.room,'sport lobby')
  assert.ok(c.room.sport)
  return c
}
try{
  const p=await browser.newPage({viewport:{width:1290,height:790}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',e=>{if(e.type()==='error'&&e.text().includes('WebGLProgram'))errors.push(e.text())})
  const act=a=>p.locator('[data-act="'+a+'"]').first().click()
  await returningPlayer(p,url)
  await act('lobby');await act('quidditch');await act('sporthost')
  const code=await p.locator('.code strong').textContent()
  const b=await peer('draco',code)
  await p.locator('.members .draco').waitFor()
  let audio=0
  b.on('voice',()=>audio++)
  b.emit('ready');await act('ready')
  await p.waitForSelector('.sport-score')
  await check(()=>b.state?.wait===0,'kickoff')
  assert.equal(b.state.sport.owner,-1)
  b.emit('incantation','Ступефай')
  const full=process.argv.includes('--final')
  for(let score=10;score<=(full?60:10);score+=10){
    await check(()=>b.state.wait===0,'next kickoff')
    b.emit('control',{yaw:Math.PI,x:1,z:0})
    await p.keyboard.down('Shift');await p.keyboard.down('w')
    await check(()=>b.state.sport.owner===0,'possession')
    await p.keyboard.up('w');await p.keyboard.up('Shift')
    b.emit('control',{yaw:Math.PI})
    await p.waitForFunction(()=>document.querySelector('[data-act=throw] span').textContent==='Бросок')
    await p.keyboard.press('f')
    await p.waitForTimeout(300)
    if(score===10){
      const frame=await p.screenshot({path:join(tmpdir(),'cup-carrier.jpg'),quality:92})
      const center=await sharp(frame).extract({left:350,top:250,width:520,height:280}).toBuffer()
      assert.ok((await sharp(center).stats()).channels.some(c=>c.stdev>15),'Scene visible during possession')
    }
    await p.keyboard.press('x')
    await check(()=>b.state.sport.score[0]===score,'goal observed by the peer')
    await p.waitForFunction(s=>Number(document.querySelector('#score0').textContent)===s,score)
    if(score===10)await p.screenshot({path:join(tmpdir(),'cup-goal.jpg'),quality:92})
  }
  if(full){
    await p.waitForSelector('#result h1')
    assert.equal(await p.locator('#result h1').innerText(),'Победа')
    assert.equal(b.state.winner,0)
    await p.screenshot({path:join(tmpdir(),'cup-win.jpg'),quality:92})
    await act('ready');b.emit('ready')
    await check(()=>b.state.winner===null&&b.state.sport.score[0]===0,'rematch')
    await p.waitForFunction(()=>document.querySelector('#score0').textContent==='0')
    console.log('60:0, victory and rematch with reset scores confirmed')
  }
  assert.equal(b.state.shots.length,0)
  assert.ok(audio>0)
  console.log('Both players saw the goal. Voice packets',audio)
  b.disconnect()
  await p.waitForSelector('.waiting')
  await act('leave')
  assert.deepEqual(errors,[])
  await p.close()
  for(const n of [3,4]){
    const a=await peer('harry')
    const group=[a]
    for(const name of ['draco','minerva','hagrid'].slice(0,n-1))group.push(await peer(name,a.room.code))
    for(const member of group)member.emit('ready')
    await check(()=>group.every(m=>m.state?.sport),'team start')
    assert.deepEqual(a.state.players.map(p=>p.team),[0,1,0,1])
    assert.equal(a.state.players.filter(p=>p.teamBot).length,4-n)
    group[1].disconnect()
    await check(()=>a.state.players[1].teamBot,'bot takeover')
    for(const member of group)member.disconnect()
    console.log(n,'humans, equal teams, bot takeover OK')
  }
}finally{for(const p of peers)p.disconnect();await browser.close()}
