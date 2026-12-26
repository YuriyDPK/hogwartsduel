import {test} from 'node:test'
import assert from 'node:assert/strict'
import {quidditch,sportStep,sportBot,targetScore} from '../shared/quidditch.js'
import {fieldDistance,pitch,goalZ,hoops} from '../shared/pitch.js'
import {input} from '../shared/duel.js'
const game=(n=2)=>{const m=quidditch(n);m.wait=0;return m}
const advance=(m,frames,c=[])=>{
  const controls=m.players.map((p,i)=>c[i]||input({yaw:p.yaw}))
  for(let i=0;i<frames;i++)sportStep(m,controls,1/60)
}
test('crossing each ring in the right direction scores exactly once and resets the pitch',()=>{
  for(const team of [0,1])for(const [x,y] of hoops){
    const m=game(),q=m.sport,dir=team?1:-1
    Object.assign(q.ball,{x:pitch.x+x,y,z:goalZ(team)-.2*dir,vz:32*dir})
    advance(m,5)
    assert.equal(q.score[team],10)
    assert.equal(q.owner,-1)
    assert.ok(m.wait>1.8)
    assert.equal(q.ball.z,pitch.z)
    assert.ok(m.players.every(p=>p.flying))
  }
})
test('missed hoops, reverse throws and empty air give no points',()=>{
  for(const [x,y,dir] of [[0,5,-1],[0,12,1],[4,12,-1]]){
    const m=game()
    Object.assign(m.sport.ball,{x:pitch.x+x,y,z:goalZ(0)-.2*dir,vz:32*dir})
    advance(m,10)
    assert.deepEqual(m.sport.score,[0,0])
  }
})
test('pickup, pass, tackle and an aimed goal work with real inputs',()=>{
  const m=game(4),q=m.sport
  Object.assign(m.players[0],{x:pitch.x,z:pitch.z})
  advance(m,1)
  assert.equal(q.owner,0)
  advance(m,30,[{...input(),pass:true}])
  assert.equal(q.owner,2)
  const p=m.players[1]
  advance(m,40)
  Object.assign(p,{x:q.ball.x,z:q.ball.z,y:q.ball.y-1})
  advance(m,1,[null,input({dodge:true})])
  assert.equal(q.owner,1)
  const duel=game()
  duel.players[1].x+=8
  advance(duel,62,[input({run:true,z:1})])
  assert.equal(duel.sport.owner,0)
  advance(duel,90,[{...input({pitch:.1}),throwBall:true}])
  assert.equal(duel.sport.score[0],10)
})
test('snitch arrives once, awards 30 points and can finish a match',()=>{
  const m=game(),q=m.sport
  q.elapsed=44.99
  advance(m,1)
  const b=q.snitch
  assert.ok(b)
  q.score[0]=targetScore-30
  Object.assign(m.players[0],{x:b.x,z:b.z,y:b.y-1})
  advance(m,10)
  assert.equal(q.snitch,null)
  assert.equal(q.score[0],targetScore)
  assert.equal(m.winner,0)
})
test('timer, forced flight, boundary and bot pursuit',()=>{
  const m=game()
  m.players[1].teamBot=true
  for(let i=0;i<600;i++){
    sportStep(m,[input({mount:true,rise:true,x:1,run:true}),sportBot(m,1)],1/60)
    for(const p of m.players){
      assert.ok(p.flying&&p.y<=pitch.height)
      assert.ok(fieldDistance(p.x,p.z)<.85)
    }
  }
  assert.ok(m.sport.score[1]>0)
  m.wait=0;m.total=.01
  advance(m,1)
  assert.equal(m.winner,1)
  const draw=game()
  draw.total=.01
  advance(draw,1)
  assert.equal(draw.winner,-1)
})
