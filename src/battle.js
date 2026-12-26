import {bearing,plan} from '../shared/campus.js'
import {inside} from '../shared/school.js'
import {makeSport} from './sport.js'
import {pitch as field,goalZ} from '../shared/pitch.js'
import {sparks} from './sparks.js'
import {spellEffects} from './spell-fx.js'
import {localLights} from './lighting.js'
import {broom} from './broom.js'
import * as T from 'three'
import {court} from './court.js'
import {makeWizard,glow} from './wizard.js'
import {spells} from '../shared/spells.js'
import {blocked,sight,placeName} from '../shared/world.js'
import {Mist} from './mist.js'
import {clamp,concealed} from '../shared/duel.js'

const vec=(...a)=>new T.Vector3(...a)
const mix=T.MathUtils.lerp
const colors=spells.map(spell=>new T.Color(spell.color))
const tail=Array.from({length:16},(_,i)=>vec(Math.sin(i)*.047,Math.cos(i)*.045,-i*.136))
function shadow(){
  const s=glow(0x040608,2.1,.98)
  s.material.blending=T.NormalBlending
  const mesh=new T.Mesh(new T.PlaneGeometry(2.4,1.9),new T.MeshBasicMaterial({map:s.material.map,color:0x000108,opacity:.93,transparent:true,depthWrite:false}))
  mesh.rotation.x=-Math.PI*.5;s.material.dispose()
  return mesh
}
function barrier(){
  const shell=new T.Mesh(new T.SphereGeometry(1.65,48,30),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec3 n; varying vec3 v; void main(){float rim=pow(1.-abs(dot(normalize(v),normalize(n))),2.2); gl_FragColor=vec4(.26,.7,1.,rim*.74+.038);}`
  }))
  return shell
}
function bolt(s){
  const g=new T.Group(),color=spells[s.id].color
  if(s.id===19)g.add(new T.Mesh(new T.DodecahedronGeometry(.2),new T.MeshStandardMaterial({color:0x65564b,flatShading:true})))
  if(s.id===18)for(let k=0;k<4;k++){
    const ice=new T.Mesh(new T.OctahedronGeometry(.09),new T.MeshBasicMaterial({color}))
    ice.position.set(Math.sin(1.57*k)*.11,Math.cos(1.57*k)*.11,-k*.08)
    ice.scale.z=3;g.add(ice)
  }
  return g
}
function release(object){
  object.traverse(o=>{
    if(o.isSkinnedMesh){o.skeleton.dispose();return}
    if(o.isInstancedMesh)o.dispose()
    if(!o.isSprite)o.geometry?.dispose()
    o.material?.dispose()
  })
  object.removeFromParent()
}
export class Battle{
  constructor(renderer,socket,room,me,match,options){
    this.renderer=renderer;this.socket=socket;this.me=me;this.match=match;this.options=options
    this.canvas=renderer.domElement
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.055,660)
    this.explore=room.mode==='explore'
    this.pins=Array.from(document.querySelectorAll('[data-pin]'),el=>({
      el,point:vec(...el.dataset.pin.split(',').map(Number))
    }))
    this.canRide=room.mode!=='lesson'&&!match.sport
    this.ride=0;this.overview=false;this.vertical=false;this.closePlan=false;this.azimuth=0;this.elevation=.49
    this.scene.add(this.camera)
    this.yaw=match.players[me].yaw
    this.bodyYaw=this.yaw
    this.pitch=room.mode==='explore'?.105:0
    this.distance=4.46
    this.animation=court(this.scene)
    this.mist=new Mist(this.scene)
    this.sparks=sparks(this.scene)
    this.spellFx=spellEffects(this.scene,this.sparks)
    this.point=vec()
    this.cool=0;this.effects=[];this.shots=new Map();this.shake=0
    this.players=room.players.map(({hero},i)=>{
      const marker=new T.Group(),p=match.players[i]
      marker.position.set(p.x,p.y,p.z)
      this.scene.add(marker)
      const circle=shadow(),shield=barrier()
      shield.position.y=1
      marker.add(circle,shield)
      const trail=Array.from({length:14},()=>({position:vec(),visible:false}))
      const light=new T.PointLight(0xffe6c1,0,11,1.8)
      light.userData.wand=true
      this.scene.add(light)
      const obj={marker,circle,shield,light,trail,tag:document.getElementById('tag'+i)}
      makeWizard(hero).then(w=>{
        if(this.dead){release(w.root);return}
        if(i===this.me){
          obj.solid=w.mesh.material
          obj.spectral=new T.MeshBasicMaterial({color:0x9caaff,transparent:true,opacity:.135,depthWrite:false,side:T.FrontSide})
        }
        obj.w=w;marker.add(w.root)
        obj.broom=broom(hero);w.root.add(obj.broom)
      })
      return obj
    })
    if(match.sport)this.sport=makeSport(this.scene,this.players,me)
    this.updateLights=localLights(this.scene)
    this.controller=new AbortController()
    this.clear()
    this.bind()
    this.snapshot(match)
  }
  resize(){this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix()}
  clear(){
    this.keys=new Set();this.rc=false;this.drag=null
    this.jump=false;this.evade=false;this.mount=false;this.jx=this.jz=0
    this.send()
  }
  showPlan(){
    if(!this.explore)return
    this.overview=!this.overview
    if(this.overview&&document.pointerLockElement)document.exitPointerLock()
    document.querySelector('#interface').classList.toggle('overview',this.overview)
    const label=document.querySelector('#planBtn span')
    if(label)label.textContent=this.overview?'К герою':'Обзор замка'
    if(this.overview&&this.closePlan)document.querySelector('#closePlanBtn')?.click()
    this.clear()
  }
  aimSport(snitch=false){
    const q=this.match.sport
    if(!q||this.match.winner!==null)return
    const p=this.match.players[this.me]
    const b=snitch&&q.snitch?q.snitch:q.owner===this.me?{x:field.x,y:12,z:goalZ(p.team)}:q.ball
    this.yaw=this.bodyYaw=Math.atan2(b.x-p.x,p.z-b.z)
    this.pitch=Math.atan2(b.y-p.y-1.24,Math.hypot(b.x-p.x,b.z-p.z))
    this.send()
  }
  playBall(pass=false){
    if(!this.sport||this.match.wait)return
    if(this.match.sport.owner!==this.me){this.evade=true;this.send();return}
    if(pass)this.pass=true
    else this.throwBall=true
    this.send(true)
  }
  bind(){
    const on=(target,event,fn)=>target.addEventListener(event,fn,{signal:this.controller.signal})
    const can=()=>!document.querySelector('dialog[open]')&&this.match.winner===null
    on(window,'blur',()=>this.clear())
    on(window,'keydown',e=>{
      if(!can()||e.repeat)return
      if(e.code==='KeyV'){this.showPlan();return}
      if(this.overview)return
      if(this.sport){
        if(e.code==='KeyF'||e.code==='KeyR'){this.aimSport(e.code==='KeyR');return}
        if(e.code==='KeyE'||e.code==='KeyX'){this.playBall(e.code==='KeyE');return}
      }
      if(e.code==='KeyF'&&this.canRide)this.mount=true
      if(e.code==='Space'){this.jump=true;e.preventDefault()}
      if(e.code==='KeyQ')this.evade=true
      this.keys.add(e.code);this.send()
    })
    on(window,'keyup',e=>{this.keys.delete(e.code)})
    const canvas=this.canvas
    on(canvas,'contextmenu',e=>e.preventDefault())
    on(canvas,'pointerdown',e=>{
      if(!can())return
      if(this.overview){
        if(!this.vertical){this.drag=e.pointerId;canvas.setPointerCapture?.(e.pointerId)}
        return
      }
      if(e.button===2)this.rc=true
      if(this.sport&&e.button===0&&e.pointerType==='mouse'&&this.match.sport.owner===this.me)this.playBall()
      if(e.pointerType==='mouse'&&e.button===0&&!document.pointerLockElement){
        const p=canvas.requestPointerLock?.()
        p?.catch(()=>{})
      }
      if(!document.pointerLockElement&&(e.pointerType!=='mouse'||e.button!==0)){
        this.drag=e.pointerId
        canvas.setPointerCapture?.(e.pointerId)
      }
    })
    on(document,'pointerup',e=>{if(e.button===2)this.rc=false;if(e.pointerId===this.drag)this.drag=null})
    const look=(dx,dy)=>{
      if(this.overview){
        this.azimuth+=dx*.003
        this.elevation=clamp(this.elevation+dy*.002,.24,1.34)
        return
      }
      const gain=.00225*this.options.sensitivity*(this.rc?.6:1)
      this.yaw+=dx*gain
      this.pitch=clamp(this.pitch-dy*gain,-1.32,1.28)
    }
    on(document,'mousemove',e=>{if(document.pointerLockElement===canvas&&can())look(e.movementX,e.movementY)})
    on(canvas,'pointermove',e=>{if(e.pointerId===this.drag&&!document.pointerLockElement&&can())look(e.movementX*1.8,e.movementY*1.8)})
    const mountButton=document.querySelector('#broomBtn')
    if(mountButton)on(mountButton,'click',()=>{if(can()&&!this.overview){this.mount=true;this.send()}})
    const vertical=document.querySelector('#verticalBtn'),close=document.querySelector('#closePlanBtn')
    const view=(top,detail)=>{
      this.vertical=top;this.closePlan=detail;this.azimuth=0;this.elevation=.49
      close.textContent=detail?'Вся карта':'Над замком'
      vertical.textContent=top?'Вся карта':'Вид сверху'
      const key=document.querySelector('#mapTitle')
      key.innerHTML=detail?'Хогвартс<small>Потяните, чтобы повернуть</small>':top?'Генплан<small>Север наверху</small>':'Хогвартс<small>Выберите место на карте</small>'
    }
    if(vertical)on(vertical,'click',()=>view(!this.vertical,false))
    if(close)on(close,'click',()=>view(false,!this.closePlan))
    const planButton=document.querySelector('#planBtn')
    if(planButton)on(planButton,'click',()=>{if(can())this.showPlan()})
    const stick=document.querySelector('#stick')
    const steer=e=>{
      const r=stick.getBoundingClientRect()
      const x=e.clientX-r.left-r.width/2,z=r.top+r.height/2-e.clientY
      this.jx=clamp(x/34,-1,1);this.jz=clamp(z/34,-1,1)
      stick.firstChild.style.transform='translate('+this.jx*32+'px,'+(-this.jz)*32+'px)'
    }
    on(stick,'pointerdown',e=>{stick.setPointerCapture(e.pointerId);steer(e)})
    on(stick,'pointermove',e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)})
    on(stick,'lostpointercapture',()=>{this.jx=this.jz=0;stick.firstChild.style.transform=''})
    for(const button of document.querySelectorAll('[data-move]')){
      const i=+button.dataset.move
      on(button,'pointerdown',e=>{
        button.setPointerCapture(e.pointerId)
        if(i===0){this.jump=true;this.keys.add('Space')}
        if(i===1)this.evade=true
        if(i===2)this.keys.add('KeyC')
        if(i===3)this.rc=true
        this.send()
      })
      on(button,'lostpointercapture',()=>{if(i===0)this.keys.delete('Space');if(i===2)this.keys.delete('KeyC');if(i===3)this.rc=false})
    }
  }
  send(faceCamera=false){
    if(!this.keys||this.match.winner!==null||!this.match.players[this.me].hp)return
    const down=k=>Number(this.keys.has(k))
    const x=down('KeyD')-down('KeyA')+this.jx,z=down('KeyW')-down('KeyS')+this.jz
    const stick=Math.hypot(this.jx,this.jz)
    if(x||z||this.rc||faceCamera)this.bodyYaw=this.yaw
    this.socket.emit('control',{x,z,pass:this.pass,throwBall:this.throwBall,walk:this.walk||down('KeyX')||stick>0&&stick<.52,yaw:this.bodyYaw,pitch:this.pitch,mount:this.mount,rise:down('Space'),jump:this.jump,dodge:this.evade,low:down('KeyC')||down('ControlLeft'),run:down('ShiftLeft')||down('ShiftRight')||stick>.9,aim:this.rc})
    this.throwBall=this.pass=this.jump=this.evade=this.mount=false;this.cool=.031
  }
  snapshot(data){
    if(data.sport&&data.wait>0&&!this.match.wait){
      this.yaw=this.bodyYaw=data.players[this.me].yaw;this.pitch=0
      data.players.forEach((p,i)=>this.players[i].marker.position.set(p.x,p.y,p.z))
      this.clear()
    }
    this.match=data;this.received=performance.now()
    const ids=new Set()
    for(const s of data.shots){
      ids.add(s.index)
      let obj=this.shots.get(s.index)
      if(!obj){
        const g=bolt(s);this.scene.add(g)
        obj={g}
        this.shots.set(s.index,obj)
      }
      obj.s=s
    }
    for(const [id,obj] of this.shots)if(!ids.has(id)){release(obj.g);this.shots.delete(id)}
  }
  effect(ev){
    if(ev.kind==='impact'&&ev.y<.24)this.animation.impact(ev.x,ev.z)
    const direct=ev.kind==='cast',origin=vec(ev.x,ev.y,ev.z)
    const p=this.players[ev.i]
    if(direct&&ev.i!==this.me&&(ev.id===20||!p.marker.visible))return
    if(direct&&p.w)p.w.tip.getWorldPosition(origin)
    const debris=Array.from({length:direct?8:20},()=>({
      position:origin.clone(),
      velocity:vec(Math.random()-.5,Math.random()-.37,Math.random()-.5).normalize().multiplyScalar(Math.random()*6+1)
    }))
    const f={origin,color:colors[ev.id],direct,debris,age:0,duration:direct?.37:.64}
    this.spellFx.launch(f,ev,this.match.players[ev.i])
    this.effects.push(f)
    if(ev.kind==='hit'&&ev.i===this.me)this.shake=.068
  }
  render(t,dt,active){
    if(active&&(this.cool-=dt)<=0)this.send()
    const seconds=Math.min(.058,(performance.now()-this.received)/1000)
    const a=1-Math.exp(-dt*20)
    const p=this.match.players[this.me]
    this.mist.update(this.match.smoke,p)
    for(const [i,state] of this.match.players.entries()){
      const {marker,circle,w,shield}=this.players[i]
      const self=i===this.me
      marker.visible=state.hp>0&&(self||!concealed(this.match,p,state))
      marker.position.lerp(vec(state.x,state.y,state.z),inside(marker.position.x)!==inside(state.x)?1:a)
      circle.position.y=(state.ground||0)-marker.position.y+.048
      circle.material.opacity=state.invisible?0:Math.max(0,.93-(marker.position.y-(state.ground||0))*.45)
      shield.visible=!!state.shield
      if(w){
        const avatar=this.players[i]
        if(self&&!!state.invisible!==!!avatar.faded){
          avatar.faded=!!state.invisible
          w.mesh.material=avatar.faded?avatar.spectral:avatar.solid
          if(avatar.faded){
            avatar.hidden=[]
            w.mesh.traverse(o=>{if(o!==w.mesh&&o.visible&&(o.isMesh||o.isSprite)){avatar.hidden.push(o);o.visible=false}})
          }else for(const o of avatar.hidden)o.visible=true
        }
        const live=i===this.me?{...state,yaw:this.bodyYaw,pitch:this.pitch,lookYaw:Math.atan2(Math.sin(this.yaw-this.bodyYaw),Math.cos(this.yaw-this.bodyYaw))}:{...state}
        live.carrying=this.match.sport?.owner===i
        w.root.rotation.y=Math.PI-w.pose(t,dt,live)
        avatar.broom.visible=state.flying&&!state.invisible
        const bank=state.flying?-.33*state.side:0
        w.root.rotation.order='YXZ'
        w.root.rotation.z=mix(w.root.rotation.z,bank,a*.55)
        w.root.rotation.x=mix(w.root.rotation.x,state.flying?-.016*state.vy:0,a*.6)
        w.root.position.y=state.flying?.041*Math.sin(3*t+i):0
        w.tip.getWorldPosition(this.players[i].light.position)
        const {light,trail}=this.players[i]
        light.intensity=marker.visible&&state.light&&!state.disarm&&state.hp?57:0
        for(let j=trail.length-1;j>=0;j--){
          const bead=trail[j]
          if(!state.gesture||!marker.visible||state.disarm||state.invisible){bead.visible=false;continue}
          if(j===0)bead.position.copy(light.position)
          else if(trail[j-1].visible)bead.position.copy(trail[j-1].position)
          else continue
          bead.visible=true
          this.sparks.add(bead.position,.235-j*.011,colors[state.spell],(1-j/trail.length)*Math.min(1,state.gesture*8))
        }
      }
    }
    for(const {g,s} of this.shots.values()){
      const color=colors[s.id]
      g.position.set(s.x+s.vx*seconds,s.y+s.vy*seconds,s.z+s.vz*seconds)
      g.lookAt(this.point.set(s.vx,s.vy,s.vz).add(g.position))
      this.spellFx.travel(s.id,g,t)
      this.sparks.add(g.position,.39)
      this.sparks.add(g.position,1.05,color,.78)
      this.sparks.add(g.position,1.92,color,.43)
      for(let i=0;i<tail.length;i++){
        this.point.copy(tail[i]).applyQuaternion(g.quaternion).add(g.position)
        this.sparks.add(this.point,.44-i*.018,color,1-i/19)
      }
    }
    if(this.effects.length)this.effects=this.effects.filter(f=>{
      f.age+=dt
      const fade=1-f.age/f.duration
      if(fade<=0)return false
      this.spellFx.burst(f,this.players[f.player])
      this.sparks.add(f.origin,f.direct?1.55:3.4,f.color,fade*fade)
      this.sparks.add(f.origin,f.direct?.37:.94,undefined,fade*fade)
      for(const s of f.debris){
        s.position.addScaledVector(s.velocity,dt)
        s.velocity.y-=6*dt
        this.sparks.add(s.position,.27,f.color,fade)
      }
      return true
    })
    const focus=this.players[this.me].marker.position.clone()
    const cos=Math.cos(this.yaw),sin=Math.sin(this.yaw),pitch=this.pitch
    const forward=vec(sin,0,-cos),right=vec(cos,0,sin)
    const camera=this.camera
    this.ride=mix(this.ride,p.flying?1:0,a*.42)
    const wide=p.y>(p.ground||0)+.08||p.dodge||p.speed>0
    const desired=this.rc?2.02:wide?5.18+this.ride*1.14:4.46
    this.distance=mix(this.distance,desired,1-Math.exp(-dt*(this.rc?17:6)))
    const dh=this.distance
    const shoulder=(this.rc?.79:.97+this.ride*.9)*Math.min(1,camera.aspect*1.14)
    focus.y+=p.low?.78:1.32
    const aim=forward.clone().multiplyScalar(Math.cos(pitch))
    aim.y=Math.sin(pitch)
    // Converge the camera and the wand on the same depth plane at short range.
    let best=.58,range=p.flying?16:12
    for(const {marker} of this.players){
      if(!marker.visible||marker===this.players[this.me].marker)continue
      const delta=marker.position.clone().add(vec(0,1.32,0)).sub(focus)
      const depth=delta.dot(aim)
      const alignment=depth/Math.max(.001,delta.length())
      if(alignment<=best)continue
      best=alignment
      range=mix(p.flying?16:12,clamp(depth,1,80),T.MathUtils.smoothstep(alignment,.58,.95))
    }
    if(this.sport){
      const q=this.match.sport
      const x=q.owner===this.me?field.x:q.ball.x,z=q.owner===this.me?goalZ(p.team):q.ball.z
      range=Math.max(2,Math.hypot(x-p.x,z-p.z))
    }
    const target=focus.clone().addScaledVector(aim,range)
    camera.position.copy(focus).addScaledVector(aim,-dh).addScaledVector(right,shoulder)
    camera.position.y+=this.rc?.33:.79+this.ride*.42
    camera.position.y=Math.max(Math.min(.4,(p.ground||0)+.4),camera.position.y)
    // Sweep from the shoulder to the camera so solid masonry never hides the player.
    const offset=camera.position.clone().sub(focus)
    const steps=Math.ceil(offset.length()/.12)
    for(let i=1;i<=steps;i++){
      const c=focus.clone().addScaledVector(offset,i/steps)
      if(!blocked(c.x,c.y,c.z,.16))continue
      camera.position.copy(focus).addScaledVector(offset,Math.max(0,i-2)/steps)
      break
    }
    const here=placeName(p.x,p.z,p.y)
    const tagPlace=document.querySelector('#location span')
    if(tagPlace&&tagPlace.textContent!==here)tagPlace.textContent=here
    const pointer=document.querySelector('#location svg')
    if(pointer)pointer.style.transform='rotate('+((inside(p.x)?0:bearing)-this.yaw)+'rad)'
    this.shake*=Math.exp(-dt*9)
    camera.position.y+=Math.sin(t*90)*this.shake
    camera.fov=mix(camera.fov,this.rc?40:60+this.ride*5,a)
    if(this.overview){
      const detail=this.closePlan,top=this.vertical
      const center=top?plan(765,261):detail?plan(769,599):plan(715,429)
      const angle=top?Math.PI/2:detail?this.elevation:.928
      const axis=top?bearing:(detail?bearing-.48:.285)+this.azimuth
      const span=top?Math.max(372,443/camera.aspect):detail?Math.max(133,207/camera.aspect):Math.max(349,438/camera.aspect)
      const dist=detail?238:405
      camera.position.set(center.x-Math.sin(axis)*dist*Math.cos(angle),(detail?16:0)+dist*Math.sin(angle),center.z+Math.cos(axis)*dist*Math.cos(angle))
      camera.rotation.order='YXZ'
      camera.rotation.set(-angle,-axis,0)
      camera.fov=2*Math.atan(span/(2*dist))*180/Math.PI
    }else camera.lookAt(target)
    camera.near=this.overview?6:p.flying?.158:.055
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if(this.overview)for(const {el,point} of this.pins){
      const pos=point.clone().project(camera)
      el.hidden=this.closePlan||Math.abs(pos.x)>.86||Math.abs(pos.y)>.91||this.vertical&&el.dataset.act==='pin-boat'
      el.style.left=(pos.x+1)*50+'%'
      el.style.top=(1-pos.y)*50+'%'
    }
    const threshold=this.options.resolution==='high'?11:this.options.resolution==='low'?6.5:8.5
    for(const {marker,tag,w} of this.players){
      if(w&&w!==this.players[this.me].w)w.setDetail(camera.position.distanceTo(marker.position),threshold)
      if(!tag)continue
      const pos=marker.position.clone().add(vec(0,2.2,0)).project(camera)
      const hidden=!marker.visible||Math.abs(pos.z)>1||Math.abs(pos.x)>1||Math.abs(pos.y)>.96||!sight(focus,marker.position)
      if(hidden!==tag.hidden)tag.hidden=hidden
      if(!tag.hidden){
        tag.style.left=((pos.x+1)*50)+'%'
        tag.style.top=((1-pos.y)*50)+'%'
      }
    }
    this.animation(t,camera,this.overview,false,this.renderer,this.match.clock??t)
    this.sport?.(t,dt,this.match,camera)
    this.updateLights(camera)
    this.spellFx.flush()
    this.sparks.flush()
    this.renderer.render(this.scene,camera)
  }
  dispose(){
    this.dead=true;this.controller.abort()
    if(document.pointerLockElement===this.canvas)document.exitPointerLock()
    this.mist.veil.remove()
    document.querySelector('#interface').classList.remove('overview')
    for(const player of this.players)player.spectral?.dispose()
    release(this.scene)
    this.animation.dispose?.()
  }
}
