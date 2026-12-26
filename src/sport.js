import * as T from 'three'
import {glow} from './wizard.js'
import {teams,pitch,goalZ} from '../shared/pitch.js'

const palette=[0xff4b51,0x55beff]
const v=(...args)=>new T.Vector3(...args)
export function makeSport(scene,players,me){
  const sphere=(color,size,metalness=.1)=>{
    const m=new T.Mesh(new T.SphereGeometry(size,24,16),new T.MeshStandardMaterial({color,roughness:.36,metalness}))
    scene.add(m)
    return m
  }
  const ball=sphere(0xcf2e19,.45)
  for(const a of [0,Math.PI/2]){
    const seam=new T.Mesh(new T.TorusGeometry(.451,.024,5,28),new T.MeshStandardMaterial({color:0xf7a746,metalness:.45}))
    seam.rotation.y=a;ball.add(seam)
  }
  ball.add(glow(0xff8029,2.58,.84),glow(0xff5616,1.54,.48))
  const bludgers=[0,1].map(()=>{
    const m=sphere(0x201c2b,.485,.71)
    const ring=new T.Mesh(new T.TorusGeometry(.478,.029,5,24),new T.MeshBasicMaterial({color:0xcd5aff}))
    m.add(ring,glow(0x9141fd,1.88,.5))
    return m
  })
  const snitch=sphere(0xffc235,.225,.6)
  snitch.add(glow(0xffb923,2.26),glow(0xfff5ac,.82))
  const wings=[-1,1].map(s=>{
    const mesh=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:0xffebb2,opacity:.83,transparent:true}))
    mesh.scale.set(.6,.063,.17)
    snitch.add(mesh)
    return mesh
  })
  for(const [i,p] of players.entries()){
    const id=i%2
    const stripe=new T.Mesh(new T.TorusGeometry(.65,.041,6,36),new T.MeshBasicMaterial({color:palette[id]}))
    stripe.rotation.x=Math.PI/2;stripe.position.y=-.09
    p.marker.add(stripe)
    if(p.tag)p.tag.classList.add('side'+id)
  }
  const tracker=document.querySelector('#tracker')
  const golden=document.querySelector('#golden')
  const own=me%2
  const forward=v(),perp=v(),delta=v()
  function marker(el,camera,point,title){
    if(!el)return
    delta.subVectors(point,camera.position)
    const d=Math.round(delta.length())
    camera.getWorldDirection(forward)
    perp.crossVectors(forward,camera.up).normalize()
    const behind=delta.dot(forward)<.2,side=delta.dot(perp)
    delta.copy(point).project(camera)
    el.style.left=(behind?(side>0?93:7):T.MathUtils.clamp(50+delta.x*50,8,92))+'%'
    el.style.top=(behind?51:T.MathUtils.clamp(50-delta.y*50-6,21,76))+'%'
    const text=(behind&&side<0?'◀  ':'')+title+' · '+d+' м'+(behind&&side>=0?'  ▶':'')
    if(el.textContent!==text)el.textContent=text
  }
  const goal=v(pitch.x,12,goalZ(own))
  const place=(mesh,p,a)=>mesh.position.lerp(v(p.x,p.y,p.z),a)
  let lastOwner=-1
  return (t,dt,m,camera)=>{
    const q=m.sport,lerp=1-Math.exp(-dt*30)
    const a=lastOwner!==q.owner||!ball.position.z||m.wait>0?1:lerp
    place(ball,q.ball,a)
    const carrier=players[q.owner]?.w
    if(carrier){
      carrier.palm.getWorldPosition(ball.position)
      ball.position.y+=.164
      ball.position.x+=.083*Math.sin(m.players[q.owner].yaw)
      ball.position.z-=.083*Math.cos(m.players[q.owner].yaw)
    }
    // Keep the seams readable at the far end of the field.
    ball.scale.setScalar(.45+.46*T.MathUtils.smoothstep(camera.position.distanceTo(ball.position),9,42))
    lastOwner=q.owner
    ball.rotation.x=t*3.1;ball.rotation.y=t*1.6
    bludgers.forEach((b,i)=>{place(b,q.bludgers[i],a);b.rotation.x=t*4})
    snitch.visible=!!q.snitch
    if(golden)golden.hidden=!q.snitch
    if(q.snitch){
      place(snitch,q.snitch,snitch.position.z?lerp:1)
      wings.forEach((w,i)=>{
        const angle=Math.sin(t*35)*.86
        w.rotation.z=i?angle:-angle
        w.position.set((i?1:-1)*.7*Math.cos(angle),.7*Math.sin(angle),0)
      })
      marker(golden,camera,snitch.position,'Снитч')
    }
    marker(tracker,camera,q.owner===me?goal:ball.position,q.owner===me?'Кольца':q.owner<0?'Квоффл':teams[m.players[q.owner].team])
  }
}
