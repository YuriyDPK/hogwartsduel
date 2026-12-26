import {returningPlayer} from './choose.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--mute-audio','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
const errors=[]
const url=process.env.GAME_URL||'http://localhost:5173/'
const page=async(id)=>{
  const p=await browser.newPage({viewport:{width:980,height:640}})
  p.setDefaultTimeout(25000)
  p.on('pageerror',e=>{errors.push(e);console.error(e)})
  await p.addInitScript(()=>{
    window.SpeechRecognition=class{
      start(){
        const results=[]
        window.hear=text=>{
          const resultIndex=results.length
          results.push(Object.assign([{transcript:text}],{isFinal:true}))
          this.onresult({resultIndex,results})
        }
      }
      abort(){window.hear=null}
    }
    localStorage.resolution='low'
  })
  await returningPlayer(p,url,id)
  return p
}
const act=(p,a)=>p.locator('[data-act="'+a+'"]').first().click()
const hp=(p,n)=>p.waitForFunction(n=>Number(document.querySelector('#num1')?.textContent)===n,n)
try{
const [a,b]=await Promise.all([page('harry'),page('draco')])
await Promise.all([act(a,'lobby'),act(b,'lobby')])
await act(a,'host')
const room=await a.locator('.code strong').textContent()
assert.match(room,/^[A-Z\d]{5}$/)
await b.locator('#join input').fill(room)
await b.locator('#join button').click()
await a.locator('.members .draco').waitFor()
console.log('Two players joined one room')
await Promise.all([act(a,'ready'),act(b,'ready')])
await a.waitForSelector('#cross')
await b.waitForSelector('#cross')
await a.waitForSelector('#banner:not(.countdown)',{state:'attached'})
await a.waitForFunction(()=>typeof window.hear==='function')
const cast=async phrase=>a.evaluate(value=>window.hear(value),phrase)
const tag=visible=>b.waitForFunction(show=>document.querySelector('#tag0')?.hidden===!show,visible)
const boon=word=>a.waitForFunction(w=>document.querySelector('#boons')?.textContent.includes(w),word)
const photo=(p,key)=>p.screenshot({path:'/private/tmp/'+key+'.jpg',quality:92})
await tag(true)
await cast('Люмос')
await a.waitForSelector('.recovery:not([hidden])')
await a.waitForTimeout(1000)
await cast('Невидимость')
await Promise.all([boon('Невидимость'),tag(false)])
await a.waitForTimeout(800)
await photo(a,'invisible')
console.log('Invisibility timer visible, opponent tag hidden')
await cast('Ускорение')
await Promise.all([boon('+15%'),tag(true)])
assert.ok(!/Невидимость/.test(await a.locator('#boons').textContent()))
await a.waitForTimeout(1000)
await cast('Дымовая завеса')
await Promise.all([tag(false),a.waitForFunction(()=>Number(document.querySelector('.mist-veil').style.opacity)>.55)])
await b.waitForTimeout(900)
await photo(b,'smoke')
await tag(true)
await a.waitForFunction(()=>Number(document.querySelector('.mist-veil').style.opacity)===0)
assert.equal(await a.locator('#boons').textContent(),'')
assert.equal(await a.locator('.mist-veil').count(),1)
assert.deepEqual(errors,[])
console.log('Haste, visibility, shared smoke and expiry confirmed')
}finally{await browser.close()}
