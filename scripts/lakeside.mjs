import {returningPlayer} from './choose.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const url=process.env.GAME_URL||'http://127.0.0.1:5173/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader',
  '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--mute-audio']})
try{
  const p=await browser.newPage({viewport:{width:1360,height:840},deviceScaleFactor:1.5})
  const errors=[],assets=new Set()
  p.on('response',r=>{if(r.ok())assets.add(new URL(r.url()).pathname)})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error'&&e.text().includes('WebGLProgram'))errors.push(e.text())})
  await p.addInitScript(()=>{window.SpeechRecognition=class{
    start(){const results=[];window.hear=transcript=>{results.push([{transcript}]);this.onresult({resultIndex:results.length-1,results})}}
    abort(){}
  }})
  await returningPlayer(p,url)
  const act=a=>p.locator('[data-act="'+a+'"]').first().click()
  await act('settings')
  assert.equal(await p.locator('#resolution').inputValue(),'auto')
  const width=()=>p.locator('canvas#view').evaluate(c=>c.width)
  const initial=await width()
  await p.selectOption('#resolution','low')
  assert.ok(await width()<initial)
  await p.selectOption('#resolution','auto')
  assert.equal(await width(),initial)
  await act('close')
  await act('lobby')
  await act('explore')
  await p.waitForSelector('#cross')
  await p.waitForLoadState('networkidle')
  await p.waitForTimeout(1600)
  for(const name of ['lake-hall.webp','lake-west.webp','lake-east.webp','ripples.png'])
    assert.ok(assets.has('/scenery/'+name),name)
  assert.ok(assets.has('/detail/harry.bin')&&!assets.has('/models/harry.glb'))
  await p.keyboard.down('Shift')
  await p.keyboard.down('a')
  await p.waitForTimeout(2490)
  await p.keyboard.up('a')
  await p.keyboard.down('w')
  await p.waitForTimeout(4150)
  await p.keyboard.up('w')
  await p.keyboard.up('Shift')
  await p.mouse.move(600,415)
  await p.mouse.down({button:'right'})
  await p.mouse.move(578,502,{steps:6})
  await p.mouse.up({button:'right'})
  await p.waitForTimeout(1100)
  const shot=id=>p.screenshot({path:join(tmpdir(),id+'.jpg'),quality:93})
  await shot('duel-lakeside')
  await p.mouse.down({button:'right'})
  await p.mouse.move(578,548,{steps:6})
  await p.waitForTimeout(550)
  await p.evaluate(()=>window.hear('Ступефай'))
  await p.waitForSelector('.recovery:not([hidden])')
  await p.waitForTimeout(830)
  await shot('duel-splash')
  await p.mouse.up({button:'right'})
  assert.deepEqual(errors,[])
  console.log('Auto/low/auto, cached skin, lake textures, voice cast, WebGL OK',initial,await width())
}finally{await browser.close()}
