import {returningPlayer} from './choose.mjs'
import {io} from 'socket.io-client'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {spells} from '../shared/spells.js'
import assert from 'node:assert/strict'
const url=process.env.GAME_URL||'http://localhost:5173/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--mute-audio']})
const host=io(url,{reconnection:false})
try{
  await once(host,'connect',{signal:AbortSignal.timeout(15000)})
  host.emit('enter',{mode:'host',hero:'harry'})
  const [{code}]=await once(host,'lobby')
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  // These modes are available to returning players who completed training.
  await page.addInitScript(ids=>{localStorage.duelLearnedSpellsV1=JSON.stringify(ids)},spells.map(s=>s.id))
  await returningPlayer(page,url+'?room='+code,'draco')
  await page.click('[data-act=lobby]')
  await page.waitForSelector('.waiting .members .draco')
  assert.equal(await page.locator('.code strong').textContent(),code)
  const ready=await page.locator('[data-act=ready]').boundingBox()
  assert.ok(ready.y>0&&ready.y+ready.height<844)
  await page.waitForTimeout(720)
  await page.screenshot({path:'/private/tmp/duel-guest.jpg'})
  // Opening the house picker does not change the player's hero until a portrait is chosen.
  await page.click('[data-act=choose-room-hero]')
  await page.click('[data-act=house-ravenclaw]')
  assert.equal(await page.locator('.room-portraits button').count(),2)
  await page.click('[data-act=houses]')
  await page.click('[data-act=house-hufflepuff]')
  assert.equal(await page.locator('.room-portraits button').count(),3)
  const update=once(host,'lobby',{signal:AbortSignal.timeout(10000)})
  await page.click('[data-act=moody]')
  const [room]=await update
  assert.equal(room.players[1].hero,'moody')
  assert.equal(room.code,code)
  await page.waitForSelector('.waiting .members .moody')
  assert.deepEqual(errors,[])
  console.log('Direct invitation joined the right room from mobile after hero choice')
}finally{
  host.close();await browser.close()
}
