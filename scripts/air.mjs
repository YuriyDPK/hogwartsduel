import {returningPlayer} from './choose.mjs'
import {chromium} from 'playwright'
import {io} from 'socket.io-client'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const url=process.env.GAME_URL||'http://127.0.0.1:5173/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--mute-audio']})
const peer=io(url,{reconnection:false,autoConnect:false})
const errors=[]
async function check(fn,label){
  for(let i=0;i<180;i++){if(fn())return;await wait(100)}
  throw Error('Timed out waiting for '+label)
}
try{
  const p=await browser.newPage({viewport:{width:1204,height:782}})
  const act=a=>p.locator('[data-act="'+a+'"]').first().click()
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await p.addInitScript(()=>{localStorage.resolution='medium';window.SpeechRecognition=class{
    start(){const results=[];window.hear=transcript=>{results.push([{transcript}]);this.onresult({resultIndex:results.length-1,results})}}
    abort(){}
  }})
  await returningPlayer(p,url)
  await act('lobby');await act('host')
  const code=await p.locator('.code strong').textContent()
  let match,frames=0
  peer.on('snapshot',m=>{match=m})
  peer.on('voice',()=>frames++)
  peer.connect();await once(peer,'connect',{signal:AbortSignal.timeout(15000)})
  peer.emit('enter',{mode:'join',hero:'draco',code})
  await p.locator('.members .draco').waitFor()
  peer.emit('ready');await act('ready')
  await p.waitForSelector('#cross')
  await check(()=>match?.wait===0,'countdown')
  await p.waitForSelector('#banner:not(.countdown)',{state:'attached'})
  await p.waitForFunction(()=>typeof window.hear==='function')
  await p.keyboard.press('f')
  await check(()=>match.players[0].flying&&match.players[0].y>2.65,'player 1 takeoff')
  peer.emit('control',{mount:true,yaw:Math.PI})
  await check(()=>match.players[1].flying&&match.players[1].y>2.65,'player 2 takeoff')
  await p.waitForTimeout(720)
  await p.screenshot({path:'/private/tmp/air-duel.jpg',quality:92})
  const before=frames
  await p.evaluate(()=>window.hear('Ступефай'))
  await check(()=>match.players[1].hp===84,'aerial spell hit')
  assert.ok(frames>before)
  assert.ok(match.players.every(p=>p.flying))
  await p.keyboard.down('Space')
  await check(()=>match.players[0].y>11,'vertical control')
  await p.keyboard.up('Space')
  await p.locator('#broomBtn').click()
  await check(()=>!match.players[0].flying&&match.players[0].y===0,'player 1 landing')
  assert.ok(match.players[1].flying)
  assert.deepEqual(errors,[])
  console.log('Network flight, 16 damage, live mic during flight and independent landing confirmed')
}finally{peer.close();await browser.close()}
