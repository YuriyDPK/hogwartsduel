import {chromium} from 'playwright'
import {heroes,houses,spells} from '../shared/spells.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
const url=process.env.GAME_URL||'http://localhost:5173/'
try{
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  page.setDefaultTimeout(18000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',resp=>{if(resp.status()>=400)errors.push(resp.url())})
  const act=a=>page.locator('[data-act="'+a+'"]').first().click()
  const shot=async n=>{await page.waitForTimeout(500);await page.screenshot({path:'/private/tmp/'+n+'.jpg',quality:90})}
  const stage=i=>page.waitForSelector('#lesson[data-step="'+i+'"]')
  await page.addInitScript(()=>{
    // An obsolete guide flag must not skip the tour, even after graduation.
    localStorage.voiceGuideDone='1'
    localStorage.resolution='low'
    const createTrack=AudioContext.prototype.createMediaElementSource
    AudioContext.prototype.createMediaElementSource=function(song){
      const node=createTrack.call(this,song)
      const connect=node.connect
      node.connect=function(output){
        window.track={song,volume:output.gain}
        return connect.call(this,output)
      }
      return node
    }
    window.played=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer&&!this.loop)window.played.push(this.buffer.duration)
      return start.apply(this,args)
    }
    window.AudioWorkletNode=class extends AudioWorkletNode{
      constructor(ctx,name,options){
        super(ctx,name,options)
        window.sample=freq=>{
          for(let frame=0;frame<19;frame++){
            const buffer=new Int16Array(options.processorOptions.size)
            if(frame<12)for(let i=0;i<buffer.length;i++)buffer[i]=4000*Math.sin(i*freq)
            this.port.onmessage({data:buffer.buffer})
          }
        }
      }
    }
    window.SpeechRecognition=class{
      start(){
        const results=[]
        window.hear=transcript=>{results.push([{transcript}]);this.onresult({resultIndex:results.length-1,results})}
      }
      abort(){window.hear=null}
    }
  })
  await page.goto(url)
  await page.waitForSelector('body.loaded')
  assert.equal(await page.locator('.house-choice').count(),4)
  assert.equal(await page.locator('.portrait,.select .primary').count(),0)
  await shot('welcome')
  assert.equal(await page.locator('.house-choice img').count(),0)
  const seen=new Set()
  for(const [houseId,house] of Object.entries(houses)){
    await act('house-'+houseId)
    const ids=await page.locator('.portraits button').evaluateAll(all=>all.map(b=>b.dataset.act))
    assert.deepEqual(ids,Object.keys(heroes).filter(id=>heroes[id].houseId===houseId))
    assert.equal(await page.locator('.select .house').innerText(),house.name)
    for(const id of ids){
      await act(id)
      assert.equal(await page.locator('h1').innerText(),heroes[id].name)
      await page.waitForFunction(id=>document.querySelector('#view').dataset.hero===id,id)
      if(['minerva','sirius'].includes(id))await shot(id)
      seen.add(id)
    }
    await act('houses')
  }
  assert.equal(seen.size,Object.keys(heroes).length)
  await act('house-gryffindor')
  await page.waitForFunction(()=>window.track?.song.currentTime>0&&window.track.song.loop&&Math.abs(window.track.volume.value-.04)<.001)
  await act('settings')
  const music=page.locator('dialog [data-level="music"]')
  assert.equal(await music.inputValue(),'0.04')
  await music.fill('0')
  await page.waitForFunction(()=>window.track.song.paused)
  await music.fill('0.03')
  await page.waitForFunction(()=>!window.track.song.paused&&Math.abs(window.track.volume.value-.03)<.001)
  await act('close')
  await act('hermione')
  const tip=step=>page.waitForSelector('#tutorial-tip[data-stage="'+step+'"]')
  const guide=async (step,full=false)=>{
    await act('lesson')
    await page.waitForSelector('.learning.intro #subtitles')
    assert.equal(await page.locator('#tutorial-tip,#tutorial-shade').count(),0)
    assert.match(await page.locator('#subtitles').innerText(),/начнём наше обучение/)
    if(full){
      await shot('snape-intro')
      await page.waitForSelector('#subtitles:has-text("Возьмите ваши палочки")')
      const durations=await page.evaluate(()=>window.played)
      assert.ok(Math.abs(durations[0]-4.65)<.1&&Math.abs(durations[1]-4.88)<.1,JSON.stringify(durations))
    }else await act('tutorial-start')
    await tip('cursor')
    await page.waitForFunction(()=>!window.track||window.track.song.paused)
    await stage(step)
    await page.keyboard.press('b')
    assert.equal(await page.locator('dialog[open]').count(),0)
    await page.keyboard.press('Escape')
    await tip('settings')
    await page.locator('.toolbar [data-act="pause"]').click()
    await tip('mic')
    const mic=page.locator('dialog .settings-microphone [data-act="mic"]')
    if(await mic.getAttribute('aria-pressed')!=='true')await mic.click()
    await page.waitForFunction(()=>typeof window.hear==='function')
    if(full)await shot('lesson-mic')
    await act('tutorial-next')
    await tip('book')
  }
  const ids=[0,2,5,10,19]
  const practice=async (id,saved=false)=>{
    await tip('book')
    await page.locator('.toolbar [data-act="book"]').click()
    await tip('record')
    assert.deepEqual(await page.locator('dialog .spell').evaluateAll(nodes=>nodes.map(el=>Number(el.dataset.spell))),ids)
    const button=page.locator('dialog .tutorial-highlight[data-id="'+id+'"]')
    await button.waitFor()
    if(saved){
      await button.click()
      await tip('listening')
      await button.click()
      await tip('record')
      await act('tutorial-saved')
    }
    else{
      if(id===0)await shot('lesson-record')
      await button.click()
      await tip('listening')
      await page.evaluate(f=>window.sample(f),.1+id*.08)
    }
    await tip('done')
    await act('tutorial-return')
    await tip('practice')
    if(id===0)await shot('lesson-practice')
    await act('tutorial-stop')
    await page.waitForSelector('#tutorial-tip',{state:'detached'})
    await page.waitForSelector('#subtitles:visible')
    if(id===0||id===19){
      await shot('lesson-caption-'+id)
      await page.locator('#lesson [data-act="focus"]').click()
      if(!saved){
        const seconds=id===0?10.42:7.73
        assert.ok(await page.evaluate(t=>window.played.some(d=>Math.abs(d-t)<.1),seconds))
        await page.locator('#subtitles').filter({hasText:id===0?'Посмотрим':'Ударение'}).waitFor()
        await page.waitForSelector('#subtitles',{state:'hidden'})
      }
    }
  }
  const repeat=async id=>{
    for(let i=1;i<=3;i++){
      await page.waitForTimeout(1000)
      await page.evaluate(w=>window.hear(w),spells[id].name)
      if(i<3)await page.waitForFunction(n=>document.querySelector('.assignment')?.innerText.includes(n+' / 3'),i)
    }
  }
  await guide(1,true)
  await practice(0)
  assert.match(await page.locator('#lesson').textContent(),/Профессор Снейп/)
  assert.equal(await page.locator('[data-act^="cast"]').count(),0)
  await repeat(0)
  await stage(2)
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.duelLearnedSpellsV1)),[0])
  await page.reload();await act('house-gryffindor')
  assert.equal(await page.locator('.select [data-act=lobby]').count(),0)
  assert.equal(await page.evaluate(()=>localStorage.music),'0.03')
  await guide(2)
  for(const id of ids.slice(1)){
    await practice(id)
    await repeat(id)
  }
  await page.waitForSelector('[data-act="graduate"]')
  await shot('lesson-complete')
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.duelLearnedSpellsV1)),ids)
  await act('graduate')
  await act('lobby')
  await page.waitForFunction(()=>window.track?.song.currentTime>0&&!window.track.song.paused)
  await act('book')
  assert.equal(await page.locator('dialog .spell').count(),spells.length)
  assert.equal(await page.locator('dialog h3:has-text("не изучено")').count(),0)
  await page.locator('dialog [data-act="learn"][data-id="0"]').click()
  await page.waitForFunction(()=>window.track.song.paused)
  await act('close')
  await page.waitForFunction(()=>!window.track.song.paused)
  await guide(1)
  await practice(0,true)
  await act('skip')
  await page.waitForSelector('.select [data-act=lobby]')
  assert.deepEqual(errors,[])
  console.log('Menu music, Snape voice, guided five-spell course, resume, graduation, full book and replay OK')
}catch(err){
  const [page]=browser.contexts()[0]?.pages()||[]
  if(page){
    console.log(await page.locator('#tutorial-tip,#lesson,#toast').allTextContents())
    await page.screenshot({path:'/private/tmp/lesson-error.jpg'})
  }
  throw err
}finally{await browser.close()}
