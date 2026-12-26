import {spells} from '../shared/spells.js'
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
    localStorage.duelLearnedSpellsV1=JSON.stringify(Array.from({length:23},(_,i)=>i))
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
await a.keyboard.press('Digit1')
await a.waitForTimeout(900)
assert.equal(await b.locator('#num1').innerText(),'100')
assert.equal(await a.locator('[data-act^="cast"]').count(),0)
await a.evaluate(()=>window.hear('Экспеллиармус!'))
await Promise.all([hp(a,86),hp(b,86)])
console.log('Simulated speech triggered a network hit')
await a.waitForTimeout(820);await a.evaluate(()=>window.hear('Конфринго'));await hp(b,56)
await a.waitForTimeout(820);await a.evaluate(()=>window.hear('Инсендио'));await hp(b,32)
await a.waitForTimeout(820);await a.evaluate(()=>window.hear('Редукто'));await hp(b,13)
await a.waitForTimeout(820);await a.evaluate(()=>window.hear('Ступефай'))
await Promise.all([a.locator('#result h1').waitFor(),b.locator('#result h1').waitFor()])
assert.equal(await a.locator('#result h1').textContent(),'Победа')
assert.equal(await b.locator('#result h1').textContent(),'Поражение')
console.log('Winner and loser confirmed')
await Promise.all([act(a,'ready'),act(b,'ready')])
await hp(a,100)
await act(a,'book')
assert.equal(await a.locator('.spell').count(),spells.length)
await a.waitForFunction(()=>typeof window.hear==='function')
await a.evaluate(()=>window.hear('Протего'))
await a.locator('.spell.heard').waitFor()
await act(a,'close')
await b.close()
await a.locator('.waiting').waitFor()
await act(a,'leave')
await a.locator('#join').waitFor()
console.log('Rematch, spellbook, disconnect and lobby confirmed')
assert.deepEqual(errors,[])
}finally{await browser.close()}
