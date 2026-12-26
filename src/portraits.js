import {schoolX,schoolY} from '../shared/school.js'
import * as T from 'three'
import {makeWizard,lights} from './wizard.js'

// Paint both canvases in one small offscreen pass. The models turn and nod in 3D.
export function portraits(k){
  const {scene,add,box,plane,bronze,wood,round,amber}=k
  const portraitScene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,.65,-.65,.05,12)
  camera.position.set(0,1.42,3.8)
  const target=new T.WebGLRenderTarget(640,416)
  const figures=[]
  let started=false,dead=false,last=-1
  lights(portraitScene)
  const ground=new T.Mesh(new T.PlaneGeometry(3,2),new T.ShaderMaterial({
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 st;
    void main(){
      vec2 p=vec2(fract(st.x*3.+.5)-.5,st.y-.5);
      float r=length(p*vec2(1.,1.44));
      vec3 c=mix(vec3(.25,.079,.03),vec3(.017,.162,.13),step(.5,st.x));
      c*=.14+max(0.,1.-r*2.);
      if(abs(r-.398)<.004)c+=vec3(.35,.19,.04);
      gl_FragColor=vec4(c,1.);
    }`
  }))
  ground.position.set(0,1.42,-.8);portraitScene.add(ground)
  const oils=[0,1].map(id=>new T.ShaderMaterial({
    uniforms:{canvasMap:{value:target.texture},offset:{value:id*.5}},
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D canvasMap;uniform float offset;varying vec2 st;
    void main(){
      vec3 c=texture2D(canvasMap,vec2(st.x*.5+offset,st.y)).rgb;
      float grain=fract(sin(dot(floor(st*vec2(305.,410.)),vec2(17.23,31.9)))*2263.);
      c=mix(c,vec3(dot(c,vec3(.24,.62,.14))),.12)*vec3(1.3,1.,.69);
      c=(c+.012)*(.92+.17*grain)*clamp(1.18-length(st-.5),.44,1.);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }))
  function frame(id,x,y,z,w,a=0){
    const h=w*1.3
    function trim(m,u,v,b,d,depth=.17){
      box(m,x+u*Math.cos(a),y+v,z-u*Math.sin(a),b,d,depth,a)
    }
    trim(wood,0,0,w+.54,h+.54,.11)
    add(plane,oils[id],x+.105*Math.sin(a),y,z+.105*Math.cos(a),w,h,1,a)
    for(const s of [-1,1]){
      for(const [d,b] of [[.055,.084],[.211,.1]]){
        trim(bronze,s*(w/2+d),0,b,h+2*d,.29)
        trim(bronze,0,s*(h/2+d),w+2*d,b,.29)
      }
      for(const side of [-1,1]){
        const u=(w/2+.18)*side
        round(amber,x+u*Math.cos(a),y+s*(h/2+.18),z-u*Math.sin(a),.177,.22)
      }
    }
  }
  for(const s of [-1,1]){
    frame(Number(s>0),s*5.96,2.26,-124.47,2.28)
    frame(Number(s<0),s*5.94,7.19,-124.47,2.54)
    frame(Number(s<0),s*6,7.24,-105.13,2.4,Math.PI)
    for(const dz of [-5.7,5.7])frame(Number(dz*s>0),s*9.39,7.48,-115+dz,2.66,-s*Math.PI/2)
  }
  function disposeFigure(w){
    w.root.traverse(o=>{
      if(o.isSkinnedMesh){o.skeleton.dispose();return}
      if(o.isMesh)o.geometry.dispose()
      o.material?.dispose()
    })
  }
  function update(t,eye,renderer){
    if(!renderer||Math.abs(eye.x-schoolX)>26||eye.z> -82||eye.z< -151||eye.y>schoolY+16||t-last<.094)return
    if(!started){
      started=true
      for(const [i,name] of ['dumbledore','minerva'].entries())makeWizard(name).then(w=>{
        if(dead){disposeFigure(w);return}
        w.root.position.x=i-.5
        w.root.position.y=i?-.065:.03
        figures[i]=w;portraitScene.add(w.root)
      }).catch(console.warn)
    }
    figures.forEach((w,i)=>{
      w.pose(t,.1)
      w.root.rotation.y=.27+.43*Math.sin(t*.79+i*2.7)
      const head=w.mesh.skeleton.bones[2]
      head.rotation.y+=.39*Math.sin(1.35*t+i)
      head.rotation.x+=.12*Math.cos(1.97*t+i)
      w.mesh.skeleton.bones[1].rotation.z+=.1*Math.sin(t*1.3+i)
    })
    const prev=renderer.getRenderTarget()
    renderer.setRenderTarget(target);renderer.render(portraitScene,camera);renderer.setRenderTarget(prev)
    last=t
  }
  update.dispose=()=>{
    dead=true;target.dispose();ground.geometry.dispose();ground.material.dispose()
    figures.forEach(disposeFigure)
  }
  return update
}
