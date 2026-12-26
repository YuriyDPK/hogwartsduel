// Bake reflection probes from the actual Three.js scene. Start npm run dev first.
// The game samples these static views, without a second scene render at runtime.
import {chromium} from 'playwright'
import sharp from 'sharp'
const out='public/scenery/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
  const p=await browser.newPage({viewport:{width:1024,height:640}})
  p.on('pageerror',err=>console.error(err.message))
  p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(-800))})
  await p.route('**/src/main.js*',r=>r.fulfill({contentType:'text/javascript',body:`
    import {court} from '/src/court.js'
    const T=await import('/node_modules/.vite/deps/three.js')
    const scene=new T.Scene(),tick=court(scene)
    const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
    renderer.setSize(2048,512)
    const target=new T.WebGLCubeRenderTarget(768)
    const cam=new T.CubeCamera(.055,660,target)
    const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{env:{value:target.texture}},
      vertexShader:'varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'varying vec2 st; uniform samplerCube env; void main(){float a=6.2831853*(st.x-.5);float b=st.y*1.57079633; vec3 ray=vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b));gl_FragColor=textureCube(env,ray);\\n#include <colorspace_fragment>\\n}'
    }))
    quad.frustumCulled=false
    const map=new T.Scene()
    map.add(quad)
    window.bake=x=>{
      cam.position.set(x,-9.61,-55)
      tick(4,cam,false,true)
      cam.update(renderer,scene)
      renderer.render(map,new T.Camera())
      return renderer.domElement.toDataURL()
    }
  `}))
  await p.goto(process.env.GAME_URL||'http://127.0.0.1:5180/')
  await p.waitForFunction(()=>window.bake)
  await p.waitForLoadState('networkidle')
  for(const [id,x] of [['west',-43],['hall',-16],['east',11]]){
    const url=await p.evaluate(x=>window.bake(x),x)
    const file=await sharp(Buffer.from(url.split(',')[1],'base64')).removeAlpha().webp({quality:90}).toFile(out+'lake-'+id+'.webp')
    console.log(id,file.size)
  }
}finally{await browser.close()}

// A periodic wave spectrum. Store the two analytic slopes and the height, not a looping movie.
const n=256,field=new Float32Array(n*n*3)
let seed=321
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(let i=0;i<164;i++){
  const scale=3+random()**2*43,dir=(random()-.5)*2.65
  const dx=Math.round(scale*Math.sin(dir)),dz=Math.round(scale*Math.cos(dir))
  const phase=random()*Math.PI*2,f=.76/Math.sqrt(scale)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=phase+Math.PI*2*(dx*x+dz*y)/n,o=(y*n+x)*3
    field[o]+=f*Math.cos(a)*dx/scale
    field[o+1]+=f*Math.cos(a)*dz/scale
    field[o+2]+=f*Math.sin(a)*5/scale
  }
}
const data=Buffer.from(new Uint8ClampedArray(field.map(v=>127.5+v*22)))
await sharp(data,{raw:{width:n,height:n,channels:3}}).png().toFile(out+'ripples.png')
