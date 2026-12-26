import {returningPlayer} from './choose.mjs'
import {chromium} from 'playwright'
import {spells} from '../shared/spells.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--mute-audio','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
const url=process.env.GAME_URL||'http://localhost:5173/'
try{
  const a=await browser.newPage({viewport:{width:1180,height:740}})
  let latest
  const states=[],errors=[]
  a.on('pageerror',e=>errors.push(e.message))
  a.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    if(typeof payload==='string'&&payload.startsWith('42["snapshot"')){
      latest=JSON.parse(payload.slice(2))[1].players[0];states.push(latest)
    }
  }))
  const act=async k=>await a.locator('[data-act="'+k+'"]').first().click()
  const check=async fn=>{
    for(let i=0;i<80;i++){
      if(states.some(fn))return
      await a.waitForTimeout(100)
    }
    throw Error('Missing motion '+fn+' '+JSON.stringify(latest))
  }
  const shot=async n=>a.screenshot({path:'/private/tmp/'+n+'.jpg',quality:90})
  // These modes are available to returning players who completed training.
  await a.addInitScript(ids=>{localStorage.duelLearnedSpellsV1=JSON.stringify(ids)},spells.map(s=>s.id))
  await returningPlayer(a,url)
  await act('lobby');await act('bot')
  await a.waitForSelector('#banner:not(.countdown)',{state:'attached'})
  await a.keyboard.press('Tab')
  await a.keyboard.down('d')
  await check(p=>p.speed===2.15)
  await a.keyboard.press('Tab')
  await check(p=>p.speed===4.15)
  await a.keyboard.up('d')
  await a.keyboard.down('c');await check(p=>p.low)
  await a.waitForTimeout(430);await shot('crouch');await a.keyboard.up('c')
  await a.keyboard.press('Space');await check(p=>p.y>1.3)
  await a.keyboard.down('Shift');await a.keyboard.down('w');await check(p=>p.speed>6&&p.z<6)
  await shot('run')
  await a.keyboard.up('w');await a.keyboard.up('Shift')
  states.length=0;await check(p=>p.y===0&&!p.stun&&!p.bound)
  await a.keyboard.press('q');await check(p=>p.dodge>0)
  await a.mouse.move(600,280);await a.mouse.down({button:'right'})
  await a.mouse.move(653,292,{steps:5});await check(p=>p.aim&&p.yaw>0)
  await shot('aim');await a.mouse.up({button:'right'})
  await act('pause');await act('exit');await act('leave')
  await a.waitForSelector('.lobby')
  assert.deepEqual(errors,[])
  console.log('Bot training, crouch, jump, sprint, dodge, camera, aim and leaving match OK')
}finally{await browser.close()}
