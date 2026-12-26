import {chromium} from 'playwright'
import {heroes} from '../shared/spells.js'
import sharp from 'sharp'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
  const page=await browser.newPage()
  page.on('pageerror',console.error)
  await page.goto((process.env.GAME_URL||'http://127.0.0.1:5180/')+'scripts/portraits.html')
  await page.waitForFunction(()=>window.draw)
  const portraits={},sheet=[]
  const size=212
  const selected=process.argv.slice(2)
  const names=Object.keys(heroes).filter(id=>!selected.length||selected.includes(id))
  for(const [i,name] of names.entries()){
    const data=await page.evaluate(name=>window.draw(name),name)
    const images=data.map(d=>Buffer.from(d,'base64'))
    portraits[name]=images[0]
    for(const [j,im] of images.entries())sheet.push({input:await sharp(im).resize(size).png().toBuffer(),top:i*size,left:j*size})
  }
  await sharp({create:{width:size*5,height:size*names.length,channels:3,background:'#35465a'}}).composite(sheet).jpeg({quality:90}).toFile('/private/tmp/heroes.jpg')
  for(const [id,p] of Object.entries(portraits))writeFileSync('public/art/'+id+'.webp',p)
}finally{await browser.close()}
