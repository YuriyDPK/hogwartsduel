import {returningPlayer} from './choose.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--mute-audio']})
try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await returningPlayer(p,process.env.GAME_URL||'http://127.0.0.1:5173/')
  await p.locator('[data-act=lobby]').first().tap()
  await p.locator('[data-act=explore]').tap()
  await p.locator('#planBtn').tap()
  await p.waitForSelector('.overview')
  await p.locator('#planBtn').tap()
  await p.locator('#broomBtn').tap()
  await p.waitForSelector('#flightInfo:not([hidden])')
  const rise=p.locator('[data-move="0"]')
  const r=await rise.boundingBox()
  await p.mouse.move(r.x+r.width/2,r.y+r.height/2)
  await p.mouse.down()
  await p.waitForFunction(()=>parseInt(document.querySelector('#flightInfo').textContent)>9)
  await p.mouse.up()
  await p.screenshot({path:'/private/tmp/touch-flight.jpg',quality:90})
  await p.locator('#broomBtn').tap()
  await p.waitForSelector('#flightInfo[hidden]',{state:'attached',timeout:15000})
  assert.deepEqual(errors,[])
  console.log('Mobile overview, broom, ascent and landing OK')
}finally{await browser.close()}
