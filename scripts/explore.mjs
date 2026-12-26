import {spells} from '../shared/spells.js'
import {returningPlayer} from './choose.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
try{
  const p=await b.newPage({viewport:{width:1180,height:730}})
  const errors=[],fetched=new Set()
  p.on('response',r=>{if(r.url().includes('/scenery/')&&r.ok())fetched.add(new URL(r.url()).pathname)})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(-340));if(e.text().includes('THREE.WebGLProgram'))errors.push(e.text())}})
  const act=a=>p.locator('[data-act="'+a+'"]').first().click()
  const shot=async n=>p.screenshot({path:'/private/tmp/'+n+'.jpg',quality:92})
  await p.addInitScript(()=>{localStorage.resolution='medium';window.SpeechRecognition=class{
    start(){const results=[];window.hear=transcript=>{results.push([{transcript}]);this.onresult({resultIndex:results.length-1,results})}}
    abort(){}
  }})
  await returningPlayer(p,process.env.GAME_URL||'http://127.0.0.1:5180/')
  await act('dumbledore');await p.waitForTimeout(800);await shot('wizard')
  await act('lobby');await act('explore')
  await p.waitForSelector('#cross')
  await p.waitForTimeout(4000)
  await p.waitForLoadState('networkidle')
  await shot('grounds')
  for(const name of ['fir0.webp','fir1.webp','fir2.webp','landscape.bin','sentinel.webp','door.webp','wall.webp','slate.webp','lake-east.webp','lake-west.webp','lake-hall.webp','ripples.png'])assert.ok(fetched.has('/scenery/'+name),name)
  console.log('Courtyard loaded',fetched.size,'scenery assets')
  await p.mouse.move(770,390)
  await p.mouse.down({button:'right'})
  await p.mouse.move(752,354,{steps:5})
  await p.mouse.up({button:'right'})
  await p.waitForTimeout(750)
  await shot('spires')
  await p.mouse.down({button:'right'})
  await p.mouse.move(770,433,{steps:5})
  await p.mouse.up({button:'right'})
  await p.waitForTimeout(650)
  await p.keyboard.down('Shift');await p.keyboard.down('w')
  for(const [where,n] of [['Мост','bridge'],['Северные','gate'],['Большой зал','hall']]){
    await p.waitForFunction(txt=>document.querySelector('#location span')?.innerText.includes(txt),where,{timeout:35000})
    await p.waitForTimeout(800)
    if(n==='hall')await p.keyboard.up('w')
    await shot(n)
    console.log(where)
  }
  await p.keyboard.up('Shift')
  await p.evaluate(()=>window.hear('Люмос'))
  await p.waitForSelector('.recovery:not([hidden])')
  await shot('lumos')
  await act('book')
  assert.equal(await p.locator('.diagram').count(),spells.length)
  await shot('charms')
  await act('close')
  await act('pause');await act('skip')
  await p.waitForSelector('#join')
  assert.deepEqual(errors,[])
}finally{await b.close()}
