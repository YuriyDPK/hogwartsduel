import {returningPlayer} from './choose.mjs'
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--mute-audio','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
const page=await browser.newPage({viewport:{width:1440,height:900}})
page.on('pageerror',err=>console.error(err));page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,250))})
await returningPlayer(page,process.env.GAME_URL||'http://localhost:5173/')
const snap=async(name)=>{await page.waitForTimeout(930);await page.screenshot({path:'/private/tmp/'+name+'.jpg',quality:92})}
await snap('first')
await page.click('.change-house')
await page.click('[data-act=house-slytherin]')
await page.waitForSelector('#view[data-hero="draco"]')
await snap('second')
await page.click('[data-act=lobby]')
await snap('lobby')
await page.click('[data-act=book]')
await snap('book')
await page.click('[data-act=close]')
if(process.argv.includes('battle')){
 await page.click('[data-act=bot]');await page.waitForTimeout(3000)
 await snap('battle')
 await page.keyboard.press('KeyB'); await snap('battleBook')
}
else {
await page.click('[data-act=select]')
await page.setViewportSize({width:390,height:844});await snap('phone')
}
}finally{await browser.close()}
