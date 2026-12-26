import {onLake,lakeY,terrainHeight} from './campus.js'
import {rideStair,groundAt,inside,crossDoor} from './school.js'
import { spells } from './spells.js'
import {blocked,confine,bounds,sight,flySpace} from './world.js'
export const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
export const timerKeys=['dodge','evadeCd','shield','slow','bound','stun','disarm','global','gesture','hit','invisible','haste','ward','snare','noLanding']
export const capacity=4
export function player(index,count=2){
  const angle=count===3?index*2*Math.PI/3:[0,Math.PI,Math.PI/2,-Math.PI/2][index]
  return {
    flying:false,landing:false,launch:0,fx:0,fz:0,x:7*Math.sin(angle),z:7*Math.cos(angle),y:0,vy:0,dx:0,dz:0,yaw:-angle,pitch:0,
    hp:100,light:false,spell:-1,cd:spells.map(()=>0),speed:0,side:0,back:false,low:false,aim:false,
    ...Object.fromEntries(timerKeys.map(k=>[k,0]))
  }
}
export function input(data={}){
  const num=(n,a=1)=>Number.isFinite(n)?clamp(n,-a,a):0
  return {x:num(data?.x),z:num(data?.z),yaw:num(data?.yaw,1e4),pitch:num(data?.pitch,1.33),mount:!!data?.mount,rise:!!data?.rise,
    jump:!!data?.jump,dodge:!!data?.dodge,low:!!data?.low,run:!!data?.run,walk:!!data?.walk,aim:!!data?.aim}
}

function cruise(p,c,x,z,dt,trapped,time){
  if(c.mount&&!trapped)p.landing=!p.landing
  if(c.rise&&!trapped){p.landing=false;p.noLanding=0}
  if(c.dodge&&!trapped&&!p.evadeCd&&!p.snare){
    p.dodge=.32;p.evadeCd=1.7;p.dx=(x||z?x:Math.cos(p.yaw))*11;p.dz=(x||z?z:Math.sin(p.yaw))*11
  }
  const pace=trapped||p.dodge?0:(c.aim?5:c.run&&!p.snare?21:13)*(p.slow?.38:1)*(p.haste?1.15:1)
  const smooth=1-Math.exp(-dt*7.8)
  p.fx+=(x*pace-p.fx)*smooth;p.fz+=(z*pace-p.fz)*smooth
  const lift=trapped?0:p.landing?-13:c.rise?12:c.low?-10:p.launch>0?5.8:0
  p.vy+=(lift-p.vy)*smooth
  p.launch=Math.max(0,p.launch-dt)
  if(c.low||p.landing)p.launch=0
  const ox=p.x,oz=p.z
  p.x+=(p.fx+p.dx)*dt;p.z+=(p.fz+p.dz)*dt
  confine(p)
  if(Math.hypot(p.x-ox,p.z-oz)>1.4){p.x=ox;p.z=oz;p.fx=p.fz=0}
  const {floor,limit,land}=flySpace(p.x,p.z,p.y,time)
  p.y=clamp(p.y+p.vy*dt,floor,limit)
  if(p.y<=floor||p.y>=limit)p.vy=0
  p.low=false;p.speed=Math.hypot(p.fx,p.fz)
  p.side=clamp((p.fx*Math.cos(p.yaw)+p.fz*Math.sin(p.yaw))/13,-1,1)
  p.back=c.z<0
  if(p.landing&&p.y<=floor+.01){
    p.landing=false
    if(land){p.flying=false;p.y=groundAt(p.x,p.z,p.y,time);p.vy=p.fx=p.fz=p.speed=0;p.ground=p.y}
    else p.noLanding=2
  }
  c.mount=c.jump=c.dodge=false
}

export function move(p,c,dt,time=0){
  rideStair(p,time,dt)
  const ground=groundAt(p.x,p.z,p.y,time+dt)
  const grounded=p.y<=ground+.04&&p.vy<=0
  for(const k of timerKeys)p[k]=Math.max(0,p[k]-dt)
  for(let i=0;i<p.cd.length;i++)p.cd[i]=Math.max(0,p.cd[i]-dt)
  p.yaw=c.yaw;p.pitch=c.pitch
  p.low=c.low && grounded && !p.dodge;p.aim=c.aim
  const trapped=p.stun>0||p.bound>0
  const cos=Math.cos(p.yaw),sin=Math.sin(p.yaw)
  const len=Math.hypot(c.x,c.z)||1
  const x=(c.x*cos+c.z*sin)/len, z=(c.x*sin-c.z*cos)/len
  if(c.mount&&!inside(p.x)&&!p.flying&&!trapped&&!p.dodge){
    p.flying=true;p.launch=.46;p.landing=false;p.vy=3.4;p.noLanding=0
    c.mount=false
  }
  if(p.flying)cruise(p,c,x,z,dt,trapped,time+dt)
  else{
    c.mount=false
    if(!trapped && !p.dodge && grounded){
      if(c.dodge && !p.evadeCd && !p.snare){
        p.dodge=.32;p.evadeCd=1.7;p.dx=(x||z?x:cos)*11;p.dz=(x||z?z:sin)*11
      }else if(c.jump&&!p.low)p.vy=7.8
    }
    c.jump=c.dodge=false
    const speed=(trapped||p.dodge?0:p.low?1.88:p.aim?2.45:c.z<0?2.15:c.run&&!p.snare?6.6:c.walk?2.15:4.15)*(p.slow?.38:1)*(p.haste?1.15:1)
    p.x+=(speed*x+p.dx)*dt;p.z+=(speed*z+p.dz)*dt
    p.speed=Math.hypot(x,z)*speed;p.back=c.z<0;p.side=c.x/len
    confine(p)
    crossDoor(p)
    p.ground=groundAt(p.x,p.z,p.y,time+dt)
    p.vy-=19*dt
    p.y=Math.max(p.ground,p.y+p.vy*dt)
    if(grounded&&p.vy<0&&ground-p.ground<.38)p.y=p.ground
    if(p.y<=p.ground)p.vy=0
  }
  if(!p.dodge){p.dx*=Math.exp(-14*dt);p.dz*=Math.exp(-14*dt)}
}
export function newMatch(count=2){
  return {players:Array.from({length:count},(_,i)=>player(i,count)),shots:[],smoke:[],total:120,wait:3,winner:null,seq:0}
}
export function canCast(p,id){
  if(!p.hp)return 'Вы выбыли'
  if(id===23&&!p.stun&&!p.disarm)return 'Вы не оглушены и палочка в руке'
  if(p.stun&&id!==23)return 'Вы оглушены'
  if(p.disarm&&id!==23)return 'Вы обезоружены'
  if((p.global&&id!==23)||p.cd[id])return 'Заклинание восстанавливается'
  if(id===16&&p.light)return 'Палочка уже светится'
  if(id===17&&!p.light)return 'Свет уже погашен'
  if(id===5 && p.hp>=100)return 'Здоровье полное'
  if(id===11&&!p.bound&&!p.slow)return 'Нет оков или замедления'
}
export function cast(m,i,id,notify){
  if(m.wait>0||m.winner!==null||!Number.isInteger(id)||!spells[id])return
  const p=m.players[i], denied=canCast(p,id)
  if(denied)return denied
  const spell=spells[id]
  p.cd[id]=spell.cd;p.global=.68;p.gesture=.59;p.spell=id
  if(id===20){p.invisible=5}
  else if(id===21)p.haste=6
  else if(id===22){
    let x=p.x,z=p.z
    for(let n=0;n<16;n++){
      const tx=x+Math.sin(p.yaw)*.15,tz=z-Math.cos(p.yaw)*.15
      if(blocked(tx,p.y+1,tz,.2))break
      x=tx;z=tz
    }
    m.smoke.push({index:++m.seq,x,y:p.y,z,life:6})
  }
  else if(id===23)p.stun=p.disarm=0
  else if(id===24)p.ward=5
  else if(id===2)p.shield=4
  else if(id===16||id===17)p.light=id===16
  else if(id===5)p.hp=Math.min(100,p.hp+22)
  else if(id===11)p.slow=p.bound=0
  else{
    const speed=id===6?52:id===9?29:38
    const angle=Math.cos(p.pitch)
    const vx=Math.sin(p.yaw)*angle, vz=-Math.cos(p.yaw)*angle, vy=Math.sin(p.pitch)
    m.shots.push({index:++m.seq,owner:i,id,x:p.x+vx*.45,z:p.z+vz*.45,y:p.y+(p.low?.78:1.32)+vy*.45,vx:vx*speed,vy:vy*speed,vz:vz*speed,life:4})
  }
  notify({kind:'cast',i,id,x:p.x,y:p.y+1.35,z:p.z})
}

function applyDamage(p,amount){
  const damage=p.ward?Math.ceil(amount/2):amount
  p.hp=Math.max(0,p.hp-damage)
  p.hit=.3
  return damage
}
function blast(m,s,notify,direct=-1){
  for(const [i,p] of m.players.entries()){
    if(i===s.owner||i===direct||!p.hp||p.shield||p.dodge||Math.hypot(p.x-s.x,p.z-s.z,p.y+.9-s.y)>3||!sight(s,p))continue
    const damage=applyDamage(p,12)
    notify({kind:'hit',i,id:s.id,x:p.x,y:p.y+1,z:p.z,damage})
  }
}
function collide(m,s,notify){
  const i=m.players.findIndex((p,index)=>index!==s.owner && p.hp>0 && !p.dodge &&
    Math.hypot(s.x-p.x,s.z-p.z)<=(p.shield?1.8:1.5) &&
    s.y>=p.y-.045 && s.y<=p.y+(p.low?1.30:2.17))
  if(i<0)return false
  const p=m.players[i]
  let kind='hit', damage=spells[s.id].damage
  if(p.shield){
    kind=s.id===10?'break':'reflect';damage=0
    if(s.id===10)p.shield=0
    else {s.owner=i;s.vx*=-1;s.vz*=-1;s.vy*=-1}
  }else{
    if(s.id===26&&p.hp<=50)damage+=10
    damage=applyDamage(p,damage)
    if(s.id===25)p.snare=5
    if(s.id===0)p.disarm=2
    if(s.id===1)p.stun=.9
    if(s.id===4){const force=45.15/Math.hypot(s.vx,s.vy,s.vz);p.dx=s.vx*force;p.dz=s.vz*force}
    if(s.id===7)p.slow=4
    if(s.id===8)p.bound=2.5
    if(s.id===12||s.id===15){
      const impulse=(s.id===12?-48:25)/Math.hypot(s.vx,s.vy,s.vz)
      p.dx=s.vx*impulse;p.dz=s.vz*impulse
      if(s.id===15)p.slow=1
    }
    if(s.id===13){p.vy=8.7;p.bound=1}
    if(s.id===18)p.bound=2
    if(s.id===14)blast(m,s,notify,i)
  }
  notify({kind,i,id:s.id,x:s.x,y:s.y,z:s.z,damage})
  return kind!=='reflect'
}

export function step(m,inputs,dt,notify){
  if(m.winner!==null)return
  if(m.wait>0){m.wait=Math.max(0,m.wait-dt);return}
  m.total=Math.max(0,m.total-dt)
  m.smoke=m.smoke.filter(s=>(s.life-=dt)>0)
  m.clock??=0
  m.players.forEach((p,i)=>{if(p.hp)move(p,inputs[i],dt,m.clock)})
  m.clock+=dt
  for(let i=0;i<m.players.length;i++)for(let j=i+1;j<m.players.length;j++){
    const a=m.players[i],b=m.players[j]
    if(a.hp&&b.hp)separate(a,b)
  }
  m.shots=m.shots.filter(s=>{
    // Bound the distance between hit checks even for the fastest spells.
    const n=Math.max(1,Math.ceil(Math.hypot(s.vx,s.vy,s.vz)*dt/.20))
    for(let i=0;i<n;i++){
      s.x+=s.vx*dt/n;s.y+=s.vy*dt/n;s.z+=s.vz*dt/n;s.life-=dt/n
      if(s.life<=0||s.x<bounds.west-2&&!inside(s.x)||s.x>bounds.east+2||s.z<bounds.north-2||s.z>bounds.south+2)return false
      if(s.y<=(onLake(s.x,s.z)&&!inside(s.x)?lakeY:terrainHeight(s.x,s.z))||blocked(s.x,s.y,s.z)){
        if(s.id===14)blast(m,s,notify)
        notify({kind:'impact',i:s.owner,id:s.id,x:s.x,y:s.y,z:s.z})
        return false
      }
      if(collide(m,s,notify))return false
    }
    return true
  })
  if(m.players.length>1)decide(m)
}
export function decide(m){
  if(m.players.filter(p=>p.hp>0).length>1 && m.total>0)return
  const best=Math.max(...m.players.map(p=>p.hp))
  const top=m.players.findIndex(p=>p.hp===best)
  m.winner=best&&top===m.players.findLastIndex(p=>p.hp===best)?top:-1
}
function separate(a,b){
  if(Math.abs(a.y-b.y)>1.9)return
  const dist=Math.hypot(a.x-b.x,a.z-b.z)
  if(dist<1.15){
    const fx=dist?(a.x-b.x)/dist:1, fz=dist?(a.z-b.z)/dist:0
    for(const p of [a,b]){
      const push=(p===a?1:-1)*(1.15-dist)*.5
      p.x+=fx*push;p.z+=fz*push;confine(p)
    }
  }
}

// A cloud obscures sight between combatants, not projectiles or proximity audio.
export function smokeRadius(s){return 4.6*Math.min(1,(6-s.life)*2.8,s.life*1.6)}
export function covered(clouds,a,b){
  const x=b.x-a.x,z=b.z-a.z,y=((b.y||0)-(a.y||0))*1.4,dist2=x*x+z*z+y*y
  if(dist2<1.6)return false
  return clouds.some(s=>{
    const sy=((s.y||0)-(a.y||0))*1.4
    const f=clamp(((s.x-a.x)*x+sy*y+(s.z-a.z)*z)/dist2,0,1)
    return Math.hypot(s.x-a.x-f*x,sy-f*y,s.z-a.z-f*z)<smokeRadius(s)*.90
  })
}
export function concealed(m,viewer,target){
  return target.invisible>0||covered(m.smoke,viewer,target)
}
