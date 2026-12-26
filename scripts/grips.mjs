import {chooseHero} from './choose.mjs'
import {chromium} from 'playwright'
import {heroes} from '../shared/spells.js'
import sharp from 'sharp'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
const p=await b.newPage({viewport:{width:1366,height:768}})
p.on('pageerror',console.error)
await p.goto(process.env.GAME_URL||'http://127.0.0.1:5180/')
await p.addStyleTag({content:'.select h1{visibility:hidden}'})
const parts=[]
for(const [i,id] of Object.keys(heroes).entries()){
  await chooseHero(p,id)
  await p.waitForTimeout(540)
  const src=await p.screenshot({clip:{x:433,y:48,width:447,height:649}})
  parts.push({input:await sharp(src).resize(298).png().toBuffer(),top:Math.floor(i/3)*433,left:(i%3)*298})
}
await sharp({create:{width:894,height:433*Math.ceil(Object.keys(heroes).length/3),channels:3,background:'#223344'}}).composite(parts).jpeg({quality:95}).toFile('/private/tmp/grips.jpg')
}finally{await b.close()}
