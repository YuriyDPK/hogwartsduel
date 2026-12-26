import * as T from 'three'
import {makeWizard, lights, glow} from './wizard.js'

export class Gallery{
  constructor(renderer){
    this.renderer=renderer
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(27,1,.05,30)
    this.current=null
    this.models={}
    this.angle=.393
    lights(this.scene)
    this.fire=new T.PointLight(0xff912e,.12,1.3,1.6)
    this.scene.add(this.fire)
    this.sparks=Array.from({length:43},(_,i)=>{
      const s=glow(i%4?0xffab45:0xfff2c5,.013+.022*Math.random())
      this.scene.add(s)
      return s
    })
    this.drag=null
    this.gaze=new T.Vector2()
    this.look=new T.Vector2()
    window.addEventListener('pointermove',e=>{
      if(!this.active||e.pointerType!=='mouse'||this.drag!==null)return
      this.gaze.set(T.MathUtils.clamp((e.clientX/innerWidth-.64)*.85,-.44,.36),
        T.MathUtils.clamp((e.clientY/innerHeight-.33)*.58,-.16,.22))
    })
    const canvas=renderer.domElement
    canvas.onpointerdown=e=>{
      if(!this.active)return
      this.drag=e.clientX
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove=e=>{
      if(this.drag===null)return
      this.angle+=(e.clientX-this.drag)*.012
      this.drag=e.clientX
    }
    canvas.onlostpointercapture=()=>{this.drag=null}
    canvas.ondblclick=()=>{this.angle=.393}
    this.resize()
  }
  async choose(name){
    this.active=true
    if(this.current===name){
      document.body.classList.toggle('loaded',this.model?.name===name)
      return
    }
    this.current=name
    document.body.classList.remove('loaded')
    delete this.renderer.domElement.dataset.hero
    this.renderer.clear()
    this.models[name]??=makeWizard(name)
    const model=await this.models[name]
    if(this.current!==name)return
    this.model?.root.removeFromParent()
    this.model=model
    this.angle=.393
    this.enter=performance.now()
    this.scene.add(model.root)
    this.renderer.domElement.dataset.hero=name
    document.body.classList.add('loaded')
  }
  resize(){
    const w=innerWidth,h=innerHeight, portrait=w/h<.91, aspect=w/h
    const size=portrait?Math.max(1.69,1.17/aspect):Math.max(1.235,1.95/aspect)
    const y=portrait?.13:.158
    const center=portrait?.65:aspect>2?.607:.643
    this.camera.aspect=aspect
    this.camera.position.set(0,1.9-size*(.5-y),size/(2*Math.tan(27*Math.PI/360)))
    this.camera.setViewOffset(w,h,(.5-center)*w,0,w,h)
    this.camera.updateProjectionMatrix()
  }
  render(t,dt){
    const w=this.model
    if(!w||w.name!==this.current)return
    w.root.rotation.y=this.angle-.115*Math.exp(-(performance.now()-this.enter)/230)
    w.pose(t,dt)
    this.look.lerp(this.gaze,1-Math.exp(-dt*6))
    const head=w.mesh.skeleton.bones[2]
    head.rotation.y+=this.look.x*Math.cos(this.angle-.393)
    head.rotation.x+=this.look.y
    w.tip.getWorldPosition(this.fire.position)
    this.sparks.forEach((s,i)=>{
      const a=(t*(.53+(i%5)*.084)+i*.6124)%1
      const d=(i%7+1)*.025*a
      s.position.copy(this.fire.position).add(new T.Vector3(d*Math.sin(i+3*a),a*(.07+i%4*.055)-.04*Math.sin(i),d*Math.cos(i+3*a)))
      s.material.opacity=(1-a)*(.6+Math.sin(i+t*13)*.38)
    })
    this.renderer.render(this.scene,this.camera)
  }
}
