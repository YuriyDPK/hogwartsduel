import {stroke} from '../shared/gestures.js'
import * as T from 'three'

const {lerp:mix,clamp,smoothstep}=T.MathUtils
const v=(...args)=>new T.Vector3(...args)
const quat=()=>new T.Quaternion()
const Y=v(0,1,0)
const tau=2*Math.PI
const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle))
let clips
export function loadMotion(){
  return clips??=fetch('/models/moves.json').then(r=>r.json()).then(data=>{
    const tracks={}
    for(const [name,frames] of Object.entries(data.clips)){
      tracks[name]=frames.map(frame=>{
        const pts=frame.map(p=>v(...p))
        // Remove world displacement. Movement and jump height come from game physics.
        const origin=pts[0].clone()
        const shoulder=pts[15].clone().sub(pts[7])
        const rotation=name==='Extra'?Math.atan2(shoulder.z,shoulder.x):0
        for(const p of pts)p.sub(origin).applyAxisAngle(Y,rotation)
        pts[0].y=origin.y
        return pts
      })
    }
    return tracks
  })
}
function sample(frames,at){
  const u=clamp(at,0,1)*(frames.length-1)
  const i=Math.floor(u)
  return frames[i].map((p,j)=>p.clone().lerp(frames[Math.ceil(u)][j],u-i))
}
function blend(a,b,t){
  if(t>0)a.forEach((v,i)=>v.lerp(b[i],t))
  return a
}
const cycle=value=>value-Math.floor(value)

export function animate(name,bones,rest,stick,tip,tracks,rig){
  // The wand stays fixed in the closed hand. Solve for the wrist in model space.
  const restGrip=stick.quaternion.clone().invert()
  const dir=rest.map((r,i)=>{
    const end=i===10?14:i===12?15:i+1
    return rest[end]?.clone().sub(r).normalize()
  })
  // The shorter stride in the supplied 'run_fast' take is the upright jog.
  const jog=tracks.run_fast_3_inplace
  const sprintClip=name==='dumbledore'?tracks.ElderRun:tracks.Running
  // Keep the boots under closed or ankle-length hems, including during a sprint.
  const stride=({minerva:.22,snape:.53,fred:.58,george:.58,cedric:.64,draco:.68,hermione:.55,ginny:.55,bellatrix:.44,umbridge:.56,dumbledore:.28,molly:.48,trelawney:.56,hagrid:.6,ron:.74,moody:.78})[name]??1
  const sideSign=[-1,1]
  let riding=0,phase=0, crouch=0,move=0,run=0,sprint=0,dash=0,cast=0,aim=0,jump=0,back=0,strafe=0,turn=0
  let bodyYaw=null, lookYaw=0,lookPitch=0,landing=0,air=false,vault=false,step=0
  let rotating=false,carry=0
  function pose(t,dt,state){
    const menu=!state, sin=Math.sin
    const ease=1-Math.exp(-dt*13)
    riding=mix(riding,state?.flying?1:0,ease)
    carry=mix(carry,state?.carrying?1:0,ease)
    const speed=(state?.speed||0)*(1-riding)
    const airborne=state?.y>(state?.ground||0)+.06&&!state.flying
    if(airborne&&!air)vault=speed>1&&!state.back
    if(air&&!airborne)landing=1
    air=airborne
    landing*=Math.exp(-dt*10)
    const yaw=state?.yaw||0
    if(menu||bodyYaw===null)bodyYaw=yaw
    const delta=wrap(yaw-bodyYaw)
    if(Math.abs(delta)>.56||speed>.1||state?.aim||state?.gesture)rotating=true
    const amount=rotating?clamp(delta*(1-Math.exp(-dt*(state?.aim?24:11))),-dt*8.6,dt*8.6):0
    bodyYaw+=amount
    if(Math.abs(wrap(yaw-bodyYaw))<.035)rotating=false
    const lag=clamp(wrap(yaw-bodyYaw),-1.08,1.08)
    turn=mix(turn,clamp(amount/Math.max(.001,dt*3),-1,1),ease)
    step+=dt*13*(.22+Math.abs(turn))
    lookYaw=mix(lookYaw,menu?-.37:clamp(-.78*(lag+(state.lookYaw||0)),-.9,.9),ease)
    lookPitch=mix(lookPitch,menu?0:-(state.pitch||0),ease)
    // Align left foot contacts of each source before blending gaits.
    back=mix(back,state?.back?1:0,ease)
    strafe=mix(strafe,state?.side||0,ease)
    move=mix(move,Math.min(1,speed/1.45),ease)
    const gaitSpeed=state?.haste?speed/1.15:speed
    run=mix(run,smoothstep(gaitSpeed,2.4,4.1)*(1-back),ease)
    sprint=mix(sprint,smoothstep(gaitSpeed,4.4,6.45)*(1-back),ease)
    phase+=dt*(1-2*back)*mix(1.11,1.4,run)*mix(1,1.34,sprint)*(state?.haste?1.15:1)*clamp(speed/2,.58,1)
    crouch=mix(crouch,state?.low?1:0,ease)
    jump=mix(jump,airborne?1:0,1-Math.exp(-dt*21))
    dash=mix(dash,state?.dodge>0?1:0,ease)
    cast=mix(cast,state?.gesture>0?1:0,1-Math.exp(-20*dt))
    aim=mix(aim,state?.aim?1:0,ease)
    const point=Math.max(aim,cast)
    const progress=clamp(1-(state?.gesture||0)/.59,0,1)
    const [sx,sy]=state?.gesture?stroke(state.spell,progress*1.16):[0,0]
    const sweepX=-sx*cast,sweepY=sy*cast
    const thrust=Math.sin(progress*Math.PI)*cast
    const breath=sin(t*1.72)
    const phaseAt=cycle(phase)
    const samples=sample(tracks.Walking,phaseAt)
    if(run>.001)blend(samples,sample(jog,cycle(phase-.177)),run)
    if(sprint>.001)blend(samples,sample(sprintClip,cycle(phase-.045)),sprint)
    if(crouch>.001)blend(samples,sample(tracks.Extra,cycle(phase*.47)),crouch*.76)
    const leap=clamp((7.8-(state?.vy||0))/15.6,0,1)
    if(vault&&jump>.001)blend(samples,sample(tracks.Unarmed_Vault,leap),jump)
    const moving=vault?Math.max(move,jump):move*(1-jump)
    const walk=sin(phase*tau)*moving
    const hipHeight=rig.hips
    const duck=crouch*.475+dash*.24+landing*.14
    const pivot=turn*(1-move)
    const twist=Math.atan2(samples[7].z-samples[15].z,samples[15].x-samples[7].x)
    const pitch=riding*(.31+.14*clamp((state?.speed||0)/19,0,1))+clamp(samples[3].z*1.5,-.15,.42)*moving+duck*.51+sprint*.09
    const baseline=name==='dumbledore'?mix(.93,.88,sprint):.93
    const bob=clamp(samples[0].y-baseline,-.115,.025)*stride
    bones[0].position.y=hipHeight-duck+bob*moving*(1-jump)*(1-crouch)+.003*breath-.029*Math.abs(pivot)
    bones[0].rotation.set(0,.04*walk+.035*pivot,-.04*walk+.11*turn*move+.28*strafe*dash)
    bones[1].rotation.set(.012*breath+pitch+dash*.24,menu?.035*sin(.71*t):.76*twist*moving*(1-point)-.22*lag+.18*sweepX+.11*thrust,-.085*sweepY)
    bones[2].rotation.set(.01+sin(t*.93)*.023-pitch*.86+lookPitch,menu?-.37+.045*sin(t*.73):lookYaw-.73*twist*moving*(1-point),.018*sin(.59*t))
    const torso=bones[0].quaternion.clone().multiply(bones[1].quaternion)
    const dirAt=(from,to)=>samples[to].clone().sub(samples[from]).normalize()
    for(const [k,s] of sideSign.entries()){
      const thigh=9+k*2, j=7+k*8
      const leg=dirAt(j+4,j+5),knee=dirAt(j+5,j+6),foot=dirAt(j+6,j+7)
      const flank=clamp(strafe,-1,1)
      // Backpedalling uses a reversed, shortened step with the chest held towards the aim.
      const sweep=-Math.asin(flank)*(.92-back*1.9)
      leg.applyAxisAngle(Y,sweep);knee.applyAxisAngle(Y,sweep)
      const kick=moving*(1-.27*back)*(1-crouch*.8)*stride
      const inPlace=jump*(vault?0:1)
      const lift=Math.max(0,sin(step)*s)*Math.abs(pivot)
      const thighX=-1.14*riding-.99*duck*2.15-inPlace*(.78+.18*s)-lift*.28
      bones[thigh].rotation.set(thighX,0,s*(.038+riding*.24+duck*.36+dash*.16))
      const q=quat().setFromUnitVectors(dir[thigh],leg)
      bones[thigh].quaternion.slerp(q,kick)
      const q2=quat().setFromUnitVectors(dir[thigh+1],knee).premultiply(q.clone().invert())
      bones[thigh+1].rotation.set(riding*1.92+duck*4.12+inPlace*1.28+lift*.51,0,0)
      bones[thigh+1].quaternion.slerp(q2,kick)
      const footX=clamp(Math.atan2(-foot.y,foot.z)-.735,-.54,1.15)*kick
      const footRotation=quat().setFromEuler(new T.Euler(footX+inPlace*.5,flank*-.26+pivot*.24,0))
      bones[14+k].quaternion.copy(footRotation).premultiply(bones[thigh].quaternion.clone().multiply(bones[thigh+1].quaternion).invert())
      const raised=menu||k===1?0:point
      const upper=menu&&k===0?v(-.108,-.28,.09):v(s*.104,-.31,k===1?-.034:.086)
      const lower=menu&&k===0?v(-.041,.149+.009*breath,.28):k===1?v(.037,-.28,.074):v(-.046,.009,.28)
      const easeArm=clamp(moving+.62*crouch,0,1)
      upper.normalize().lerp(dirAt(j,j+1),easeArm)
      lower.normalize().lerp(dirAt(j+1,j+2),easeArm)
      if(!menu){
        upper.x+=s*((name==='hagrid'?.2:.07)+inPlace*.42)
        upper.z+=.14*inPlace
        lower.y+=.49*inPlace
        const reach=v(-.08+.39*sweepX,.04+.37*sweepY,.91).normalize().applyAxisAngle(v(1,0,0),lookPitch).applyAxisAngle(Y,-lag)
        upper.lerp(reach,raised*(.86+.11*thrust));lower.lerp(reach,raised)
        if(!k){
          // Raise the elbow a little so aiming does not fold the wrist back.
          const bend=v(0,.52*raised,0).applyAxisAngle(v(1,0,0),lookPitch).applyAxisAngle(Y,-lag)
          upper.addScaledVector(bend,.63)
          lower.sub(bend)
        }
        if(k===1){upper.x+=.26*thrust;upper.z-=.16*thrust}
        else {lower.x+=.27*sweepX;lower.y+=.36*sweepY}
      }
      if(k===1){
        upper.lerp(v(-.14,-.94,.37),riding)
        lower.lerp(v(-.45,-.45,.76),riding)
      }else if(state?.team!=null){
        upper.lerp(v(-.84,-.43,-.36),carry)
        lower.lerp(v(-.24,.43,.86),carry)
        const release=Math.sin(Math.PI*clamp(state.check/.36,0,1))
        const reach=v(-.09,.12,1).applyAxisAngle(v(1,0,0),lookPitch)
        upper.lerp(reach,release)
        lower.lerp(reach,release)
      }
      const idx=3+k*3
      const u=quat().setFromUnitVectors(dir[idx],upper.normalize())
      const l=quat().setFromUnitVectors(dir[idx+1],lower.normalize())
      const armEase=dt>0?1-Math.exp(-dt*16):1
      if(!k){
        const direction=menu?v(-.33+.028*sin(t),.95,.19):v(-.08+.89*sweepX,.61-.54*point+.9*sweepY,.91)
        const wrist=quat().setFromUnitVectors(Y,direction.normalize())
        if(!menu)wrist.premultiply(quat().setFromEuler(new T.Euler(lookPitch*point,-lag*point,0,'YXZ')))
        wrist.multiply(restGrip)
        // Share axial rotation with the forearm, leaving the sleeve at the
        // elbow and keeping wrist flexion bounded during running and vaults.
        const relaxed=state?.team!=null||state?.disarm?1:moving*(1-point)
        const straight=dir[4].clone().applyQuaternion(wrist)
        const aligned=quat().setFromUnitVectors(straight,lower).multiply(wrist)
        l.slerp(aligned,.77*(1-relaxed))
        const local=l.clone().invert().multiply(wrist).slerp(quat(),relaxed)
        bones[5].quaternion.slerp(local,armEase)
      }
      const armTarget=u.clone().premultiply(torso.clone().invert())
      const elbowTarget=l.clone().premultiply(u.clone().invert())
      bones[idx].quaternion.slerp(armTarget,armEase)
      bones[idx+1].quaternion.slerp(elbowTarget,armEase)
      // The loose cuff follows the elbow and wrist but hangs vertically
      // instead of rotating up with the wand when the wrist turns.
      const hang=16+2*k
      if(bones[hang]){
        const down=bones[hang].quaternion.copy(torso).multiply(bones[idx].quaternion).multiply(bones[idx+1].quaternion).invert()
        bones[hang+1].quaternion.copy(down)
      }
    }
    const trail=name==='voldemort'?.52:stride
    bones[13].rotation.x=.64*riding+((.12+.09*sprint)*move+.16*jump+.08*walk-duck*.21)*trail
    bones[13].rotation.y=.135*walk+turn*.12
    bones[13].rotation.z=-.08*strafe*move
    bones[13].scale.y=1-duck*(rig.hem<.3?1.18:1.55)
    tip.scale.setScalar((menu?1:.45)+.06*sin(t*11)+cast*1.6+(state?.light?2.45:0))
    for(const obj of stick.children)if(obj!==stick.userData.palm)obj.visible=state?.team==null&&!state?.disarm&&!state?.invisible
    if(menu)bodyYaw=null
    return bodyYaw
  }
  return pose
}
