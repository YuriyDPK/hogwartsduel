// Fixed-camera WebGL benchmark. Run with npm run dev on the loopback interface.
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
const tag=process.argv[2]||'sample',quality=process.argv[3]||'medium'
const dpr=Number(process.env.DPR)||1
const dir=tmpdir()+'/duel-'+tag
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio','--disable-renderer-backgrounding']})
const errors=[]
async function openGame(url){
  const p=await browser.newPage({viewport:{width:1024,height:640}})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',e=>{if(e.type()==='error'){
    console.error(e.text().slice(-1100))
    if(e.text().includes('WebGLProgram'))errors.push(e.text())
  }})
  await p.route('**/src/main.js*',r=>r.fulfill({contentType:'text/javascript',body:`
    import {Battle} from '/src/battle.js'
    import {newMatch} from '/shared/duel.js'
    const {WebGLRenderer}=await import('/node_modules/.vite/deps/three.js')
    document.body.style.margin=0
    document.querySelector('#interface').innerHTML='<div id="stick"><b></b></div><div id="location"><span></span></div>'
    const renderer=new WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,alpha:true,powerPreference:'high-performance'})
    renderer.setPixelRatio(${dpr});renderer.setSize(innerWidth,innerHeight)
    const match=newMatch(4);match.wait=0
    const players=['harry','draco','dumbledore','hermione'].map(hero=>({hero}))
    const duel=new Battle(renderer,{emit(){}},{mode:'host',players},0,match,{resolution:'${quality}',sensitivity:1})
    window.measure={duel,renderer,match}
  `}))
  await p.goto(url)
  await p.waitForFunction(()=>window.measure?.duel.players.every(p=>p.w),null,{timeout:16000})
  await p.waitForLoadState('networkidle')
  const info=await p.evaluate(()=>{
    const {renderer}=measure
    const gl=renderer.getContext()
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL2'
  })
  console.log(info,url)
  return {p,info,results:{}}
}
try{
  const current=await openGame(process.env.GAME_URL||'http://127.0.0.1:5180/')
  const baseline=process.env.REFERENCE_URL?await openGame(process.env.REFERENCE_URL):null
  const games=baseline?[baseline,current]:[current]
  const count=Number(process.env.SAMPLES)||24
  const med=a=>{
    const sorted=[...a].sort((x,y)=>x-y),mid=Math.floor(a.length/2)
    return a.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2
  }
  for(const [name,x,y,z,yaw,pitch] of [
    ['court',0,0,7,0,0],['shore',-16,0,-12,-.07,-.12],['flight',-4,17,-4,.32,-.47],
    ['hall',0,0,-75,0,.02],['south',0,0,-7,Math.PI,0],['plan',0,0,7,0,0],['spells',0,0,7,0,0]
  ]){
    for(const {p} of games)await p.evaluate(({name,x,y,z,yaw,pitch})=>{
      const {renderer,duel,match}=measure,gl=renderer.getContext()
      Object.assign(match.players[0],{x,y,z,yaw,pitch,flying:y>0})
      duel.players[0].marker.position.set(x,y,z)
      duel.pitch=pitch;duel.yaw=duel.bodyYaw=yaw;duel.ride=Number(y>0);duel.overview=name==='plan'
      if(name==='spells'){
        match.shots=match.players.map((p,i)=>{
          const id=[3,6,9,7][i]
          Object.assign(p,{gesture:.55,spell:id})
          duel.effect({kind:'impact',id,x:p.x*.58,y:1,z:p.z*.58,i})
          return {index:i,id,owner:i,x:.6*p.x,z:.6*p.z,y:1.3,vx:-p.x,vy:0,vz:-p.z}
        })
        duel.snapshot(match)
      }
      renderer.info.autoReset=false
      const groups={}
      const render=(i,dt)=>{renderer.info.reset();duel.render(4+i/60,name==='spells'?.003:dt,false)}
      render(0,1)
      const pixel=new Uint8Array(4)
      const flush=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      flush()
      for(let i=0;i<6;i++)render(i,.01666)
      flush()
      // Alternate short batches so changes in system load affect both builds.
      window.runBatch=(offset,n)=>{
        const stats=[]
        for(let i=offset;i<offset+n;i++){
          const t=performance.now()
          render(i,.01666)
          flush()
          stats.push({ms:performance.now()-t,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles})
        }
        return stats
      }
      duel.scene.traverseVisible(o=>{
        if(!o.geometry||!o.isMesh)return
        const n=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.count||1)
        const label=o.isSkinnedMesh?'wizard':o.name?.replace(/[0-9]/g,'')||(o.isInstancedMesh?o.geometry.type:'prop')
        const g=groups[label]??=[0,0]
        g[0]+=n;g[1]++
      })
      window.groups=groups
    },{name,x,y,z,yaw,pitch})
    for(const game of games)game.samples=[]
    for(let i=0;i<count;i+=4){
      for(const game of i%8?[...games].reverse():games){
        const samples=await game.p.evaluate(([i,n])=>runBatch(i,n),[i,Math.min(4,count-i)])
        game.samples.push(...samples)
      }
    }
    for(const {p,samples,results,info} of games){
      const timings=samples.map(s=>s.ms)
      const sample={ms:+med(timings).toFixed(2),draws:med(samples.map(s=>s.draws)),triangles:med(samples.map(s=>s.triangles)),
        timings,groups:await p.evaluate(()=>window.groups)}
      results[name]=sample
      const prefix=p===current.p?dir:dir+'-before'
      console.log(p===current.p?'current':'previous',name,sample.ms+' ms',sample.draws,'draws',sample.triangles,'triangles')
      await p.screenshot({path:prefix+'-'+name+'.jpg',quality:92})
      writeFileSync(prefix+'.json',JSON.stringify({info,quality,dpr,results},null,2))
    }
  }
  if(errors.length)throw Error(errors[0])
}finally{await browser.close()}
