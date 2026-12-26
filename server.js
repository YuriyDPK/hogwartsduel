import {quidditch,sportBot,sportStep} from './shared/quidditch.js'
import http from 'node:http'
import {networkInterfaces} from 'node:os'
import express from 'express'
import { Server } from 'socket.io'
import { randomInt } from 'node:crypto'
import {frameSize} from './shared/voice.js'
import { concealed, input, newMatch, cast, step, decide, capacity } from './shared/duel.js'
import { heroes,spells } from './shared/spells.js'

const app=express()
app.disable('x-powered-by')
const server=http.createServer(app)
const io=new Server(server,{maxHttpBufferSize:4096,serveClient:false,perMessageDeflate:false,
  allowRequest:(req,done)=>{
    const origin=req.headers.origin
    done(null,!origin||origin==='https://'+req.headers.host||origin==='http://'+req.headers.host)
  }})
app.get('/healthz',(_req,res)=>res.json({ok:true,capacity}))
const dev=process.argv.includes('--dev')
if(dev){
  const {createServer}=await import('vite')
  const vite=await createServer({server:{middlewareMode:true,hmr:{server}},appType:'spa'})
  app.use(vite.middlewares)
}else app.use(express.static('dist'))

const rooms=new Map()
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function roomCode(){
  let key
  do key=Array.from({length:5},()=>alphabet[randomInt(alphabet.length)]).join('')
  while(rooms.has(key))
  return key
}
function lobby(r){
  io.to(r.code).emit('lobby',{code:r.code,mode:r.mode,sport:r.sport,capacity,rematch:!!r.match,players:r.members.map(p=>({id:p.id,hero:p.hero,ready:p.ready,offline:!!p.offline}))})
}
function leave(socket){
  const r=socket.data.room
  if(!r)return
  socket.leave(r.code);socket.data.room=null
  const i=r.members.findIndex(p=>p.id===socket.id)
  if(r.mode==='bot'||!r.members.some((p,k)=>k!==i&&!p.offline)){
    rooms.delete(r.code)
    return
  }
  io.to(r.code).emit('notice','Игрок '+(i+1)+' вышел из комнаты')
  if(r.match?.winner===null && r.members.filter(p=>!p.offline).length>2){
    // Retain match indices for projectiles, voice and score even after a departure.
    r.members[i].offline=true
    if(r.sport)r.match.players[i].teamBot=true
    else r.match.players[i].hp=0
    r.match.shots=r.match.shots.filter(s=>s.owner!==i)
    if(!r.sport)decide(r.match)
    io.to(r.code).emit('gone',i)
    io.to(r.code).emit('snapshot',r.match)
    return
  }
  r.members=r.members.filter((p,k)=>k!==i&&!p.offline)
  r.match=null
  for(const p of r.members)p.ready=false
  lobby(r)
}
function begin(r){
  r.members=r.members.filter(p=>!p.offline)
  if(r.match)lobby(r)
  const size=r.members.length
  r.match=r.sport?quidditch(size===3?4:size):newMatch(size)
  if(r.sport&&(size===3||r.mode==='bot'))r.match.players.at(-1).teamBot=true
  r.members.forEach((p,i)=>{
    p.input=input({yaw:r.match.players[i].yaw})
    p.ready=false
  })
  r.nextBot=2.1
  io.to(r.code).emit('start',r.match)
}
function notify(r,event){io.to(r.code).emit('effect',event)}
io.on('connection',socket=>{
  if(!socket.handshake.headers['x-forwarded-for']&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(socket.handshake.address)){
    const addresses=Object.values(networkInterfaces()).flat().filter(a=>a.family==='IPv4'&&!a.internal)
    const lan=addresses.find(a=>a.address.startsWith('192.168.'))||addresses.find(a=>/^10\.|^172\.(1[6-9]|2[0-9]|3[01])\./.test(a.address))
    if(lan)socket.emit('localAddress',lan.address)
  }
  // Limit packet bursts independently from the game clock.
  let tokens=140,last=Date.now()
  socket.use((packet,next)=>{
    const now=Date.now()
    tokens=Math.min(140,tokens+(now-last)*.09);last=now
    if(tokens>=1){tokens--;next()}
  })
  const error=text=>socket.emit('notice',text)
  socket.on('enter',data=>{
    if(socket.data.room)return
    if(!data || !['bot','host','join','quick'].includes(data.mode)||!Object.hasOwn(heroes,data.hero)||typeof data.hero!=='string')return error('Проверьте выбранного персонажа')
    const {mode,hero}=data
    let r
    if(mode==='join'){
      r=rooms.get(String(data.code).trim().toUpperCase())
      if(!r||r.mode==='bot')return error('Комната не найдена. Проверьте код.')
      if(r.match?.winner===null)return error('Бой уже начался. Дождитесь окончания матча.')
      if(r.members.filter(p=>!p.offline).length>=capacity)return error('В комнате уже четыре игрока')
      if(r.match){
        r.members=r.members.filter(p=>!p.offline)
        r.match=null
        r.members.forEach(p=>p.ready=false)
      }
    }
    if(mode==='quick')r=[...rooms.values()].find(x=>x.mode==='quick'&&x.sport===(data.sport===true)&&!x.match&&x.members.length<capacity)
    if(!r){
      r={mode,sport:data.sport===true,code:roomCode(),members:[],match:null}
      rooms.set(r.code,r)
    }
    socket.data.room=r;socket.join(r.code)
    r.members.push({id:socket.id,hero,ready:mode==='bot'})
    if(mode==='bot')r.members.push({id:'bot',hero:hero==='harry'?'draco':'harry',ready:true})
    lobby(r)
    if(mode==='bot')begin(r)
  })
  socket.on('chooseHero',hero=>{
    const r=socket.data.room
    if(!r || r.mode==='bot' || (r.match && r.match.winner===null) || typeof hero!=='string' || !Object.hasOwn(heroes,hero))return
    const player=r.members.find(p=>p.id===socket.id && !p.offline)
    if(!player)return
    player.hero=hero
    lobby(r)
  })
  socket.on('ready',()=>{
    const r=socket.data.room
    if(!r || r.match&&r.match.winner===null)return
    const p=r.members.find(m=>m.id===socket.id)
    p.ready=!p.ready
    if(r.mode==='bot')r.members[1].ready=true
    lobby(r)
    if(r.members.filter(p=>!p.offline).length>=2&&r.members.every(p=>p.ready||p.offline))begin(r)
  })
  let frameBudget=8, lastFrame=Date.now()
  socket.on('voice',data=>{
    const room=socket.data.room
    if(!room || room.mode==='bot' || (room.match && room.match.winner!==null) ||
       !Buffer.isBuffer(data) || data.length!==frameSize*2)return
    const now=Date.now()
    frameBudget=Math.min(8,frameBudget+(now-lastFrame)*.028)
    lastFrame=now
    if(frameBudget<1)return
    frameBudget--
    const slot=room.members.findIndex(p=>p.id===socket.id)
    if(slot<0)return
    for(const peer of room.members){
      if(peer.id===socket.id||peer.offline)continue
      const dest=io.sockets.sockets.get(peer.id)
      if(dest && dest.conn.writeBuffer.length<8)dest.emit('voice',slot,data)
    }
  })
  socket.on('leave',()=>leave(socket))
  socket.on('disconnect',()=>leave(socket))
  const playing=fn=>data=>{
    const r=socket.data.room
    if(!r?.match||r.match.winner!==null)return
    const i=r.members.findIndex(p=>p.id===socket.id)
    if(r.match.players[i]?.hp)fn(r,i,data)
  }
  socket.on('control',playing((r,i,data)=>{
    const p=r.members[i],c=input(data)
    if(r.sport){
      c.throwBall=!!(p.input.throwBall||data?.throwBall)
      c.pass=!!(p.input.pass||data?.pass)
    }
    c.mount||=p.input.mount;c.dodge||=p.input.dodge;c.jump||=p.input.jump;p.input=c
  }))
  socket.on('incantation',playing((r,i,name)=>{
    if(r.sport)return
    const id=spells.findIndex(s=>s.name===name)
    if(id===-1)return
    const p=r.match.players[i]
    p.yaw=r.members[i].input.yaw;p.pitch=r.members[i].input.pitch
    const denied=cast(r.match,i,id,event=>notify(r,event))
    if(denied)error(denied)
  }))
})

function bot(r,dt){
  const m=r.match,[other,p]=m.players
  if(m.wait>0)return
  if(concealed(m,p,other)){
    r.members[1].input=input({yaw:p.yaw,x:Math.sin(m.total*2)*.7,z:.25})
    r.nextBot=Math.max(.42,r.nextBot)
    return
  }
  const dx=other.x-p.x,dz=other.z-p.z,dist=Math.hypot(dx,dz)
  const elapsed=120-m.total
  r.nextBot-=dt
  const attack=r.nextBot<0
  const yaw=Math.atan2(dx,-dz)+.052*Math.sin(elapsed*3.1)
  const c=input({yaw,pitch:Math.atan2(other.y-p.y,dist)-.018,mount:other.flying!==p.flying&&!p.landing,rise:other.flying&&p.y<other.y-1.7,low:other.flying&&p.y>other.y+1.7,x:Math.sin(elapsed*.95)>.6?1:Math.sin(elapsed*.95)<-.6?-1:0,z:dist>13?1:dist<6?-1:0})
  if(attack){
    const choices=[0,1,3,4,6,7,9]
    const id=Math.random()<.14?2:choices[randomInt(choices.length)]
    p.yaw=yaw;p.pitch=c.pitch
    if(!p.cd[id])cast(m,1,id,event=>notify(r,event))
    r.nextBot=1.5+Math.random()*1.7
  }
  r.members[1].input=c
}
let tick=0
setInterval(()=>{
  tick++
  for(const r of rooms.values()){
    const m=r.match
    if(!m||m.winner!==null)continue
    for(let i=0;i<2;i++){
      if(m.sport){
        sportStep(m,m.players.map((p,j)=>p.teamBot?sportBot(m,j):r.members[j].input),1/60)
        continue
      }
      if(r.mode==='bot')bot(r,1/60)
      step(m,r.members.map(p=>p.input),1/60,e=>notify(r,e))
    }
    if(tick%2===0||m.winner!==null)io.to(r.code).emit('snapshot',m)
  }
},1000/30)
server.listen(Number(process.env.PORT)||5173,process.env.HOST||'0.0.0.0',()=>console.log('Дуэльный клуб · http://localhost:'+server.address().port))
