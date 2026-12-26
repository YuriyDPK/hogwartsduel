import test from 'node:test'
import assert from 'node:assert/strict'
import {newMatch,input,cast,step,player,move,concealed,smokeRadius} from '../shared/duel.js'
import {spells,identify} from '../shared/spells.js'

function setup(){
  const m=newMatch(),c=[input(),input({yaw:Math.PI})],events=[]
  m.wait=0
  return {m,c,events,advance(n=1){for(let j=0;j<n*60;j++)step(m,c,1/60,e=>events.push(e))},spell(i,id){return cast(m,i,id,e=>events.push(e))}}
}
test('every displayed incantation, including its pronunciation, maps to the correct spell',()=>{
  for(const s of spells)for(const word of [s.name,s.say,...s.aliases])assert.equal(identify(word)?.id,s.id,word)
  assert.equal(identify('привет, как дела?'),null)
  assert.equal(identify('Про тэго!')?.id,2)
  assert.equal(identify('Экспели армус')?.id,0)
})
test('server reflects projectiles and blocks recasts',()=>{
  const {m,advance,spell,events}=setup()
  spell(1,2);spell(0,0)
  assert.ok(spell(0,0))
  advance(1.6)
  assert.deepEqual(events.map(x=>x.kind),['cast','cast','reflect','hit'])
  assert.equal(m.players[1].hp,100)
  assert.equal(m.players[0].hp,86)
  assert.ok(m.players[0].disarm)
  assert.ok(spell(0,3))
})
test('counterspells, healing and status effects',()=>{
  const {m,advance,spell}=setup()
  const b=m.players[1]
  assert.ok(spell(1,5))
  spell(0,8);advance(.8);assert.ok(b.bound)
  spell(1,11);assert.equal(b.bound,0)
  advance(1);spell(1,5);assert.equal(b.hp,100)
  advance(1);spell(1,2);spell(0,10);advance(.9)
  assert.equal(b.shield,0);assert.equal(b.hp,100)
})
test('crouch, jump, aim offset and dodge can evade a bolt',()=>{
  for(const action of ['low','jump','aim','dodge']){
    const {m,advance,spell,c}=setup()
    if(action==='aim')m.players[0].pitch=.3
    spell(0,1);advance(.015)
    c[1][action]=1
    advance(.7)
    assert.equal(m.players[1].hp,100,action)
  }
})
test('controlled motion is bounded, speed cannot be supplied by client',()=>{
  const p=player(0), c=input({x:Infinity,z:300,run:true,pitch:NaN})
  assert.equal(c.x,0)
  move(p,c,1/60)
  assert.equal(p.speed,6.6)
  for(let i=0;i<1100;i++)move(p,c,1/60)
  // The enlarged viaduct leads into the entrance court after 80 m.
  assert.ok(p.z< -113&&p.z> -116)
})
test('match countdown, end and invalid casts',()=>{
  const {m,advance,spell}=setup()
  m.wait=.5
  spell(0,1);advance(1);assert.equal(m.shots.length,0)
  for(const id of [-1,spells.length,{},'constructor',null])spell(0,id)
  assert.equal(m.shots.length,0)
  for(const id of [9,3,6,1,10]){spell(0,id);advance(1.2)}
  assert.equal(m.winner,0)
  const time=m.total
  advance(2);assert.equal(m.total,time)
  const draw=setup();draw.m.total=.04;draw.advance(1)
  assert.equal(draw.m.winner,-1)
})
test('four players spawn apart, target anyone and spectate after elimination',()=>{
  const game=newMatch(4)
  const controls=game.players.map(p=>input({yaw:p.yaw}))
  const tick=()=>{for(let i=0;i<60;i++)step(game,controls,1/60,()=>{})}
  assert.equal(new Set(game.players.map(p=>p.x+','+p.z)).size,4)
  game.wait=0
  game.players[3].hp=10
  cast(game,2,9,()=>{})
  tick()
  assert.equal(game.players[3].hp,0)
  assert.equal(game.winner,null)
  assert.ok(cast(game,3,1,()=>{}))
  game.players[0].hp=0
  game.players[1].hp=0
  tick()
  assert.equal(game.winner,2)
})
test('three player timer can end in a tie for first place',()=>{
  const game=newMatch(3)
  game.wait=0;game.total=.01
  game.players[0].hp=80
  step(game,[input(),input(),input()],.02,()=>{})
  assert.equal(game.winner,-1)
})
test('walk, jog, sprint, backpedal, sideways and stationary jump',()=>{
  const p=player(0)
  for(const [keys,speed] of [[{walk:true},2.15],[{},4.15],[{run:true},6.6],[{run:true,z:-1},2.15]]){
    move(p,input({z:1,...keys}),1/60)
    assert.equal(p.speed,speed)
  }
  assert.ok(p.back)
  move(p,input({x:-1}),1/60)
  assert.equal(p.side,-1)
  const {x,z}=p
  move(p,input({jump:true}),1/60)
  assert.ok(p.y>0)
  for(let i=0;i<60;i++)move(p,input(),1/60)
  assert.deepEqual([p.x,p.y,p.z],[x,0,z])
})
test('accelerated bolts hit reliably between server frames',()=>{
  for(const [id,speed] of [[6,52],[9,29],[4,38],[1,38]]){
    const {m,spell,c}=setup()
    spell(0,id)
    assert.equal(-m.shots[0].vz,speed)
    for(let i=0;i<6;i++)step(m,c,.1,()=>{})
    assert.equal(m.players[1].hp,100-spells[id].damage)
  }
})
test('new incantations, light toggles, longer phrases and exact short commands',()=>{
  assert.equal(spells.length,27)
  for(const [text,id] of [['Вингардиум Левиоза',19],['Акваменти',15],['Леви корпус',13],['экспельярмус',0],['остолбеней',1],['люмус',16],['Нокс',17]])assert.equal(identify(text)?.id,id)
  for(const sentence of ['как у тебя дела','пока','ок','вот','я иду к мосту','бокс'])assert.equal(identify(sentence),null)
  assert.equal(identify('агвамэнты',1.25)?.id,15)
  const {m,advance,spell}=setup()
  assert.ok(spell(0,17))
  spell(0,16);assert.ok(m.players[0].light)
  advance(1);spell(0,17)
  assert.equal(m.players[0].light,false)
  assert.equal(m.shots.length,0)
})
test('pull, launch, water, frost, blast and stone have different combat effects',()=>{
  for(const id of [12,13,14,15,18,19]){
    const {m,spell,advance}=setup(),b=m.players[1]
    spell(0,id);advance(.55)
    assert.equal(b.hp,100-spells[id].damage)
    if(id===12)assert.ok(b.z>-6)
    if(id===13)assert.ok(b.y>0&&b.bound)
    if(id===15)assert.ok(b.slow&&b.z<-7)
    if(id===18)assert.ok(b.bound>0)
  }
  const m=newMatch(3);m.wait=0
  Object.assign(m.players[1],{x:0,z:-5})
  Object.assign(m.players[2],{x:1.9,z:-5})
  cast(m,0,14,()=>{})
  const controls=m.players.map(()=>input())
  for(let i=0;i<60;i++)step(m,controls,1/60,()=>{})
  assert.equal(m.players[2].hp,88)
})
test('lake shores and castle walls block players and masonry stops projectiles',()=>{
  const {m,c,advance,spell,events}=setup()
  Object.assign(m.players[0],{x:10,z:-13})
  c[0]=input({z:1,run:true})
  advance(1);assert.ok(m.players[0].z>=-18.5)
  Object.assign(m.players[0],{x:13,z:-117})
  Object.assign(m.players[1],{x:13,z:-142})
  spell(0,6);advance(1)
  assert.equal(m.players[1].hp,100)
  assert.equal(events.at(-1).kind,'impact')
  assert.ok(Math.hypot(m.players[0].x-14.24,m.players[0].z+130.8)>=8.24+.39)
})
test('invisibility and light coexist through other spells until their normal expiry',()=>{
  const {m,advance,spell}=setup(),[a,b]=m.players
  spell(0,16);advance(1);spell(0,20)
  assert.ok(concealed(m,b,a));assert.ok(a.light)
  assert.ok(!concealed(m,a,b))
  advance(1);assert.ok(spell(0,5));assert.ok(concealed(m,b,a))
  advance(3.9);assert.ok(concealed(m,b,a))
  advance(.2);assert.ok(!concealed(m,b,a));assert.ok(spell(0,20))
  advance(12);spell(0,20);advance(.9)
  spell(0,0);assert.ok(concealed(m,b,a));assert.ok(a.light)
})
test('haste raises movement by 15 percent without bypassing control effects',()=>{
  const {m,c,advance,spell}=setup(),a=m.players[0]
  spell(0,21);c[0].z=1;advance(.1)
  assert.equal(a.speed,4.15*1.15)
  c[0].run=true;advance(.1);assert.equal(a.speed,6.6*1.15)
  a.bound=1;advance(.1);assert.equal(a.speed,0)
  c[0].z=0;advance(5.8)
  c[0].z=1;advance(.1);assert.equal(a.speed,6.6);assert.ok(spell(0,21))
})
test('smoke covers only sight lines crossing the cloud and dissipates after six seconds',()=>{
  const {m,advance,spell}=setup(),[a,b]=m.players
  spell(0,22);advance(.5)
  assert.equal(smokeRadius(m.smoke[0]),4.6)
  assert.ok(concealed(m,a,b)&&concealed(m,b,a))
  assert.ok(!concealed(m,{x:10,z:7},{x:10,z:-7}))
  spell(1,0);advance(1);assert.equal(a.hp,86)
  advance(4.6);assert.equal(m.smoke.length,0);assert.ok(!concealed(m,a,b))
  assert.ok(spell(0,22))
})

test('Rennervate works while stunned and disarmed without removing other effects',()=>{
  const {m,spell}=setup(),p=m.players[0]
  assert.ok(spell(0,23))
  Object.assign(p,{stun:.8,disarm:1,global:.3,bound:1})
  assert.equal(spell(0,23),undefined)
  assert.deepEqual([p.stun,p.disarm,p.bound,p.cd[23]],[0,0,1,10])
  p.disarm=1
  assert.ok(spell(0,23))
  assert.equal(p.disarm,1)
})

test('ward halves damage, including the low-health bonus, without reflecting a shot',()=>{
  for(const [hp,ward,damage] of [[51,false,18],[50,false,28],[50,true,14],[100,true,9]]){
    const {m,spell,advance,events}=setup(),p=m.players[1]
    p.hp=hp
    if(ward)spell(1,24)
    spell(0,26);advance(.6)
    assert.equal(p.hp,hp-damage)
    assert.equal(events.at(-1).damage,damage)
    assert.equal(m.shots.length,0)
    advance(5)
    assert.equal(p.ward,0)
  }
})

test('Incarcerous temporarily blocks dodge and sprint but keeps walking and jogging',()=>{
  const {m,spell,advance}=setup(),p=m.players[1]
  spell(0,25);advance(.6)
  assert.equal(p.hp,88)
  move(p,input({x:1,run:true,dodge:true}),1/60)
  assert.equal(p.dodge,0)
  assert.equal(p.speed,4.15)
  move(p,input({x:1,walk:true}),1/60)
  assert.equal(p.speed,2.15)
  advance(5)
  move(p,input({x:1,run:true}),1/60)
  assert.equal(p.speed,6.6)
  move(p,input({x:1,dodge:true}),1/60)
  assert.ok(p.dodge>0)
})
