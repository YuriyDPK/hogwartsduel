import {returningPlayer} from './choose.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const url=process.env.GAME_URL||'http://127.0.0.1:5173/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader',
  '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--mute-audio']})
try{
  const mobile=process.argv.includes('--touch')
  const p=await browser.newPage(mobile?{viewport:{width:390,height:844},hasTouch:true}:{viewport:{width:1240,height:760}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.on('console',e=>{if(e.type()==='error'&&e.text().includes('WebGLProgram')){errors.push(e.text());console.error(e.text().slice(-800))}})
  p.setDefaultTimeout(15500)
  await returningPlayer(p,url)
  const act=a=>p.locator('[data-act="'+a+'"]').first().click()
  async function actView(){
    await p.locator('#closePlanBtn').click();await shot('school-castle')
  }
  const shot=async n=>{await p.waitForTimeout(720);await p.screenshot({path:join(tmpdir(),(mobile?'mobile-':'')+n+'.jpg'),quality:92})}
  await act('lobby')
  await shot('school-lobby')
  await act('explore')
  await p.waitForSelector('#cross')
  await p.waitForLoadState('networkidle')
  await p.locator('#planBtn').click();await shot('school-plan');await actView();await p.locator('#verticalBtn').click();await shot('school-north');await act('pin-stairs')
  await p.waitForFunction(()=>document.querySelector('#location span').textContent==='Парадная лестница')
  for(const spot of process.argv.includes('--atlas')?['yard','village','wood','clock','quad','middle','owl','glass','boat','pier','hut','entry','history','hospital','trophy','reading','math','transfig','common','field']:mobile?['stairs','field']:['hall','stairs','potions','library','stars','charms','field']){
    await act('travel')
    if(spot==='stairs')await shot('school-map')
    await act('go-'+spot)
    await p.waitForLoadState('networkidle')
    await shot('school-'+spot)
    console.log(spot,await p.locator('#location').innerText())
    if(spot==='hall'){
      await p.keyboard.down('Shift');await p.keyboard.down('w')
      await p.waitForFunction(()=>document.querySelector('#location span').textContent==='Вестибюль',{},{timeout:25000})
      await p.keyboard.up('w');await p.keyboard.up('Shift')
      await shot('school-foyer')
      await p.keyboard.down('s')
      await p.waitForFunction(()=>document.querySelector('#location span').textContent==='Большой зал')
      await p.keyboard.up('s')
    }
    if(spot==='stairs'){
      await p.waitForTimeout(1650);await shot('school-turn')
    }
    if(spot==='charms')await p.waitForSelector('[data-act=studyHere]')
  }
  await act('matchHere')
  await shot('school-cup')
  await act('sportbot')
  await p.waitForSelector('.sport-score')
  await p.waitForSelector('#banner:not(.countdown)',{state:'attached'})
  await shot('school-play')
  await act('track')
  await p.keyboard.down('Shift');await p.keyboard.down('w')
  await p.waitForTimeout(1350);await p.keyboard.up('w');await p.keyboard.up('Shift')
  await shot('school-flying')
  await act('pause');await act('exit');await act('leave')
  await p.waitForSelector('#join')
  assert.deepEqual(errors,[])
  console.log('Walk, travel, pitch, bot and exit OK')
}finally{await browser.close()}
