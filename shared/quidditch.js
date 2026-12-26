import {newMatch,input,move,clamp} from './duel.js'
import {pitch,goalZ,teams,hoops,fieldDistance} from './pitch.js'

const distance=(p,b)=>Math.hypot(p.x-b.x,p.y+1-b.y,p.z-b.z)
const sign=team=>team?1:-1
export const targetScore=60
export function quidditch(n){
  const m=newMatch(n)
  m.total=180
  m.sport={score:[0,0],elapsed:0,owner:-1,ball:{},lock:0,last:-1,stick:0,bludgers:[{},{}],
    snitch:null,news:'Квоффл в центре поля',show:3,serial:0}
  m.players.forEach((p,i)=>{
    p.team=i%2
    p.flying=true
    p.check=0
    p.teamBot=false
  })
  restart(m)
  hazards(m,0)
  return m
}
function restart(m){
  const q=m.sport
  q.ball={x:pitch.x,y:9,z:pitch.z,vx:0,vy:0,vz:0}
  q.owner=q.last=-1;q.stick=q.lock=0
  m.players.forEach((p,i)=>{
    const lane=i>=2?-1:1
    Object.assign(p,{x:pitch.x+(m.players.length>2?lane*4:0),z:pitch.z-14*sign(p.team),
      y:8,yaw:p.team?Math.PI:0,pitch:0,vy:0,fx:0,fz:0,dx:0,dz:0,speed:0,side:0,
      stun:0,hit:0,evadeCd:0,check:0,dodge:0,aim:false})
  })
}
function announce(q,text){
  q.news=text;q.show=2.3;q.serial++
}
function finish(m){
  const [a,b]=m.sport.score
  m.winner=a===b?-1:Number(b>a)
}
function award(m,team,points){
  const q=m.sport
  q.score[team]+=points
  announce(q,(points===10?'Гол! ':'Снитч пойман! ')+teams[team]+' +'+points)
  if(q.score[team]>=targetScore){finish(m);return}
  if(points===10){restart(m);m.wait=2}
}
function hold(m,i){
  const q=m.sport,p=m.players[i]
  if(q.owner!==i){
    q.stick=.7
    if(!q.serial)q.show=0
  }
  q.owner=i
  Object.assign(q.ball,{x:p.x+.57*Math.cos(p.yaw),y:p.y+1.16,z:p.z+.57*Math.sin(p.yaw),vx:0,vy:0,vz:0})
}
function release(q,i,vx,vy,vz){
  q.owner=-1;q.lock=.48;q.last=i
  Object.assign(q.ball,{vx,vy,vz})
}
function shoot(m,i,pass){
  const {sport:q,players}=m,p=players[i],b=q.ball
  const speed=pass?33:43
  let vx=Math.sin(p.yaw)*Math.cos(p.pitch),vz=-Math.cos(p.yaw)*Math.cos(p.pitch),vy=Math.sin(p.pitch)
  const targets=pass?players.filter(a=>a!==p&&a.team===p.team&&a.hp).map(a=>({
    x:a.x+a.fx*.22,y:a.y+1+a.vy*.2,z:a.z+a.fz*.22
  })):hoops.map(([x,y])=>({x:pitch.x+x,y,z:goalZ(p.team)}))
  let best=pass?-2:.947
  for(const a of targets){
    const dx=a.x-b.x,dy=a.y-b.y,dz=a.z-b.z,len=Math.hypot(dx,dy,dz)
    if(len<.1)continue
    const alignment=(dx*Math.sin(p.yaw)*Math.cos(p.pitch)+dy*Math.sin(p.pitch)-dz*Math.cos(p.yaw)*Math.cos(p.pitch))/len
    if(alignment<=best)continue
    best=alignment
    vx=dx/len;vy=dy/len;vz=dz/len
  }
  release(q,i,speed*vx,speed*vy,speed*vz)
  p.check=.36
}
function flyBall(m,dt){
  const {ball:b}=m.sport
  const z0=b.z
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt
  for(const team of [0,1]){
    const z=goalZ(team)
    if((z0-z)*sign(team)<0&&(b.z-z)*sign(team)>=0){
      const f=(b.z-z)/(b.z-z0)
      for(const [x,y] of hoops)if(Math.hypot(b.x-b.vx*dt*f-pitch.x-x,b.y-b.vy*dt*f-y)<2.06){
        award(m,team,10)
        return true
      }
    }
  }
  if(b.y<2||b.y>23){b.y=clamp(b.y,2,23);b.vy*=-.69}
  const d=fieldDistance(b.x,b.z)
  if(d>.88){
    b.x=pitch.x+(b.x-pitch.x)*.875/d;b.z=pitch.z+(b.z-pitch.z)*.875/d
    const nx=(b.x-pitch.x)/pitch.rx**2,nz=(b.z-pitch.z)/pitch.rz**2
    const dot=Math.max(0,b.vx*nx+b.vz*nz)/(nx*nx+nz*nz)
    b.vx=(b.vx-2*nx*dot)*.7;b.vz=(b.vz-2*nz*dot)*.7
  }
  const drag=Math.exp(-.32*dt)
  b.vx*=drag;b.vy*=drag;b.vz*=drag
  return false
}
function hazards(m,dt){
  const q=m.sport,t=q.elapsed
  for(const [i,b] of q.bludgers.entries()){
    const a=t*.64+i*Math.PI
    b.x=pitch.x+18*Math.sin(a);b.z=pitch.z+27*Math.sin(a*2+i*1.72)
    b.y=9+4*Math.cos(a*1.7)
    for(const [j,p] of m.players.entries()){
      if(!p.hp||p.dodge||p.hit||distance(p,b)>1.55||!dt)continue
      p.stun=.48;p.hit=1.6;p.dx=10*Math.cos(a);p.dz=9*Math.cos(a*2)
      if(q.owner===j){release(q,j,p.dx,4,p.dz);announce(q,'Бладжер выбил квоффл')}
    }
  }
  if(t<45||q.caught)return
  if(!q.snitch)announce(q,'Вылетел золотой снитч  ·  +30')
  q.snitch={x:pitch.x+18*Math.cos(t*.52),z:pitch.z+26*Math.sin(t*.36),y:13+5*Math.sin(t*.86)}
  for(const p of m.players)if(p.hp&&!p.stun&&distance(p,q.snitch)<2.1){
    q.caught=true;q.snitch=null;award(m,p.team,30);break
  }
}
export function sportStep(m,controls,dt){
  if(m.winner!==null)return
  const q=m.sport
  if(m.wait>0){m.wait=Math.max(0,m.wait-dt);return}
  m.total=Math.max(0,m.total-dt)
  if(!m.total){finish(m);return}
  q.elapsed+=dt
  for(const key of ['show','stick','lock'])q[key]=Math.max(0,q[key]-dt)
  if(q.owner!==-1&&!m.players[q.owner]?.hp)q.owner=-1
  for(const [i,p] of m.players.entries()){
    if(!p.hp)continue
    const c=controls[i]
    p.check=Math.max(0,p.check-dt)
    c.mount=false
    const tackle=c.dodge&&!p.evadeCd
    move(p,c,dt)
    const d=fieldDistance(p.x,p.z)
    if(d>.845){
      p.x=pitch.x+(p.x-pitch.x)*.845/d;p.z=pitch.z+(p.z-pitch.z)*.845/d
    }
    p.y=clamp(p.y,1,pitch.height)
    if(q.owner===i){
      hold(m,i)
      if(!p.stun&&!p.check&&(c.throwBall||c.pass&&m.players.length>2))shoot(m,i,!!c.pass)
    }else if(!p.stun&&tackle&&p.dodge>.29&&q.owner!==-1&&!q.stick){
      const carrier=m.players[q.owner]
      if(carrier.team!==p.team&&distance(p,q.ball)<4.4){
        carrier.stun=.32;hold(m,i);announce(q,'Перехват!  '+teams[p.team])
      }
    }
    c.throwBall=c.pass=false
  }
  if(q.owner===-1){
    if(flyBall(m,dt))return
    let nearest=-1,dist=2.36
    for(const [i,p] of m.players.entries()){
      if(!p.hp||p.stun||(q.lock&&i===q.last))continue
      const d=distance(p,q.ball)
      if(d<dist){nearest=i;dist=d}
    }
    if(nearest!==-1)hold(m,nearest)
  }
  hazards(m,dt)
}
export function sportBot(m,i){
  const q=m.sport,p=m.players[i],b=q.ball,t=q.elapsed
  const attack=q.owner===i
  const guard=m.players[q.owner]?.team===p.team&&!attack
  const aim=attack?{x:pitch.x,y:12,z:goalZ(p.team)}:guard?
    {x:pitch.x+(i>=2?-10:10),y:10,z:pitch.z+sign(p.team)*21}:b
  const dx=aim.x-p.x,dz=aim.z-p.z,dy=aim.y-1-p.y,d=Math.hypot(dx,dz)
  const yaw=Math.atan2(dx,-dz)
  // Give a human opponent a moment to react to the kick-off.
  const pace=p.teamBot&&m.players.length===2
  if(pace&&q.owner===-1&&b.vx===0&&Math.abs(p.z-pitch.z)>13.9){
    p.think=(p.think??.63)-1/60
    if(p.think>0)return input({yaw})
  }else if(pace)p.think=.63
  return {...input({yaw,pitch:Math.atan2(dy,d),z:d>1?1:0,rise:dy>.7,low:dy<-.7,run:!pace&&d>20&&Math.sin(t*.7)>0,
    dodge:!guard&&!attack&&q.owner!==-1&&d<3.6&&!q.stick}),throwBall:attack&&d<18}
}
