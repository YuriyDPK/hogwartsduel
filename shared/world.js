import {school,schoolName,groundAt,inside,schoolX,schoolY,annex} from './school.js'
import {stands,fieldDistance} from './pitch.js'
import {campus,transform,shore,survey,onLake,onPier,terrainHeight} from './campus.js'
export const bounds={west:-86,east:216,north:-285,south:80}
export const ceiling=78
export const obstacles=[]
const roundKinds=new Set(['grand','turret','astronomy','needle','pavilion','pillar','beacon','tree','willow','owlery'])
function add({x,z,w,d,h,kind,a=0,roof=0,base=0}){
  const c=Math.cos(a),s=Math.sin(a)
  const round=roundKinds.has(kind)
  const halfX=Math.abs(c)*w/2+Math.abs(s)*d/2,halfZ=Math.abs(c)*d/2+Math.abs(s)*w/2
  obstacles.push({x,z,w,d,h,kind,a,c,s,base,roof,round,halfX,halfZ})
}
function box(x,z,w,d,h,kind,roof=0){add({x,z,w,d,h,kind,roof})}
for(const block of campus){
  const opening=block.kind==='portalWing'||block.kind==='clock'
  add(opening?{...block,base:6.12}:block)
  if(opening)for(const s of [-1,1]){
    const width=block.w/2-2.95
    const {x,z}=transform(block.x,block.z,block.a,s*(block.w-width)/2,0)
    add({...block,x,z,w:width,h:6.14,base:0,roof:0,kind:'jamb'})
  }
  if(block.kind==='gallery'||block.kind==='cloister'){
    const n=Math.max(2,Math.round(block.w/3.54))
    for(let i=0;i<=n;i++)for(const s of [-1,1]){
      const {x,z}=transform(block.x,block.z,block.a,(i/n-.5)*block.w,s*block.d*.5)
      box(x,z,.44,.44,block.h,'post')
    }
  }
}
for(const s of [-1,1])for(const z of [-14.6,13.8])box(s*7.9,z,1.2,1.2,2.4,'beacon')
for(const part of school)add({...part,x:part.x+schoolX,h:part.h+schoolY,base:part.base+schoolY})
for(const part of annex)add({...part,x:part.x+schoolX})
for(const segment of stands)if(!segment.gate)add({...segment,kind:'stand',d:segment.h===16?4.7:3.4,roof:segment.h===16?4:0})
box(-45.2,-46,81.6,136,.01,'lake')
box(13.2,-46,17.6,136,.01,'lake')
export const trunks=[[-11.1,-14.5,6.8],[17.7,-12.4,8.6],[-29,3,12.5],[-21,28,11.4],[17,20,14.5],[39,28,10.6],
 [-25,-118,14],[-36,-139,15],[-32,-145,12],[-52,-121,11],[-31,-109,6],[-67,-131,15],
 [120,-40,14],[127,-46,11],[132,-48,8],[154,-71,14],[148,-79,19],[161,-82,11],[166,-67,14],[177,-62,21],
 [132,-101,14],[151,-107,14],[155,-119,12],[113,-97,9],[112,-113,14],[128,-124,21],[128,-133,19],
 [142,-147,15],[167,-159,15],[172,-170,18],[132,-193,13],[148,-200,18],[129,-221,16],[123,-250,17],
 [102,-248,12],[96,-264,20],[94,-259,13],[106,-269,14],[92,-244,21],[108,-251,13],[139,-252,22],
 [56,-189,12],[21,-180,17],[49,-209,22],[11,-210,17],[32,-221,16],[42,-235,24],
 [124,28,14],[127,17,11],[111,20,13],[112,27,6],[82,42,11],[65,29,12]]
for(const [x,z,height] of trunks)box(x,z,.85,.85,height,'tree')
export const solid=obstacles.filter(b=>b.kind!=='lake')

// Limit the frequent camera sweeps, name-tag rays and projectile checks to nearby walls.
// The margin covers every radius up to 1 m. Wider queries still use the full list.
const cells=new Map(),cellSize=10
const cell=x=>Math.floor(x/cellSize)
const key=(x,z)=>z*1024+x
for(const b of obstacles){
  const w=(b.round?b.w/2:b.halfX)+1,d=(b.round?b.w/2:b.halfZ)+1
  for(let i=cell(b.x-w);i<=cell(b.x+w);i++)for(let j=cell(b.z-d);j<=cell(b.z+d);j++){
    const id=key(i,j)
    if(!cells.has(id))cells.set(id,[])
    cells.get(id).push(b)
  }
}

// The same oriented footprints and roof profiles are used for riders, camera rays and spells.
function top(b,u,v){
  if(!b.roof)return b.h
  const factor=b.round?Math.hypot(u,v)*2/b.w:b.kind==='spire'?Math.max(Math.abs(u)*2/b.w,Math.abs(v)*2/b.d):Math.abs(b.kind==='naveRoof'?u/b.w:v/b.d)*2
  return b.h+b.roof*Math.max(.19,1-factor)
}
function hit(b,x,z,r){
  const dx=x-b.x,dz=z-b.z
  if(Math.abs(dx)>=b.halfX+r||Math.abs(dz)>=b.halfZ+r)return false
  if(b.kind==='lake'){
    const [north,south]=shore(x)
    return z>north-r&&z<south+r
  }
  if(b.round)return dx*dx+dz*dz<(b.w*.5+r)**2
  return Math.abs(dx*b.c+dz*b.s)<b.w*.5+r&&Math.abs(dz*b.c-dx*b.s)<b.d*.5+r
}
function surface(b,x,z){
  const dx=x-b.x,dz=z-b.z,u=dx*b.c+dz*b.s,v=dz*b.c-dx*b.s
  if(b.kind==='portal')return {base:4.15+2.42*Math.sqrt(Math.max(0,1-Math.abs(u)/3.7)),top:b.h}
  return {base:b.base,top:top(b,u,v)}
}
export function blocked(x,y,z,r=.04){
  const nearby=r<=1?cells.get(key(cell(x),cell(z))):solid
  if(y<0&&y<terrainHeight(x,z)-.06&&!onLake(x,z))return true
  if(!nearby)return false
  for(const b of nearby){
    if(b.kind==='lake'||y>=b.h+b.roof+r||y+r<=b.base||!hit(b,x,z,r))continue
    const t=surface(b,x,z)
    if(y+r>t.base&&y-r<t.top)return true
  }
  return false
}
export function flySpace(x,z,y,t=0){
  let floor=terrainHeight(x,z)+.52,limit=ceiling,land=true
  for(const b of cells.get(key(cell(x),cell(z)))||[]){
    if(!hit(b,x,z,.49))continue
    if(b.kind==='lake'){if(!onPier(x,z)){land=false;floor=Math.max(floor,1)}continue}
    const t=surface(b,x,z)
    if(t.base&&y<t.base){limit=Math.min(limit,t.base-2.15);continue}
    if(b.kind==='balcony'){floor=Math.max(floor,t.top+.52);continue}
    floor=Math.max(floor,t.top+.65)
    land=false
  }
  const ground=groundAt(x,z,y,t)
  floor=Math.max(floor,ground+.52)
  return {floor,limit,land}
}
export function confine(p){
  const r=p.flying?.49:.39
  p.x=inside(p.x)?Math.min(schoolX+25.7,Math.max(schoolX-25.7,p.x)):Math.min(bounds.east,Math.max(bounds.west,p.x))
  p.z=Math.min(bounds.south,Math.max(bounds.north,p.z))
  for(let pass=0;pass<3;pass++){
    let adjusted=false
    for(const b of cells.get(key(cell(p.x),cell(p.z)))||[]){
      if(!hit(b,p.x,p.z,r))continue
      if(b.kind==='lake'){
        if(!p.flying&&p.y<-.028&&p.x< -47&&p.z>=-102.4){
          if(p.x> -70.31&&p.z> -83.55&&p.y< -8.3){
            p.x=Math.min(p.x,-50.75);p.z=Math.max(-82.79,Math.min(-80.41,p.z))
          }else{
            p.x=Math.min(-70.32,Math.max(-73.68,p.x));p.z=Math.min(-80.41,p.z)
          }
        }
        if(p.flying||onPier(p.x,p.z))continue
      }
      const t=surface(b,p.x,p.z)
      if(inside(p.x)&&p.y>=b.h||b.kind==='balcony'&&p.y>=b.h-.56||b.kind==='masonry'&&p.y>=b.h||b.kind==='landing'&&p.y>=b.h-.4)continue
      if(t.base&&p.y+2.1<=t.base)continue
      if(p.flying&&(p.y>=t.top+.54||b.roof&&p.y>b.h+.48&&p.y>=t.top-1.6))continue
      const x=p.x-b.x,z=p.z-b.z
      if(b.kind==='lake'){
        const [north,south]=shore(p.x)
        const drift=b.w/2+r-Math.abs(x)
        const edge=p.z<(north+south)/2?north-r:south+r
        if(drift<Math.abs(p.z-edge))p.x+=Math.sign(x||1)*(drift+.0001)
        else p.z=edge
      }else if(b.round){
        const dist=Math.hypot(x,z)||1
        p.x=b.x+((x||z?x:1)/dist)*(b.w*.5+r+.0001)
        p.z=b.z+z/dist*(b.w*.5+r+.0001)
      }else{
        const u=x*b.c+z*b.s,v=z*b.c-x*b.s
        const dx=b.w*.5+r-Math.abs(u),dz=b.d*.5+r-Math.abs(v)
        const du=dx<dz?Math.sign(u||1)*(dx+.0001):0,dv=dx<dz?0:Math.sign(v||1)*(dz+.0001)
        p.x+=du*b.c-dv*b.s;p.z+=du*b.s+dv*b.c
      }
      adjusted=true
    }
    p.x=inside(p.x)?Math.min(schoolX+25.7,Math.max(schoolX-25.7,p.x)):Math.min(bounds.east,Math.max(bounds.west,p.x))
    p.z=Math.min(bounds.south,Math.max(bounds.north,p.z))
    if(!adjusted)break
  }
}
export function sight(a,b){
  const distance=Math.hypot(a.x-b.x,(a.y??0)-(b.y??0),a.z-b.z)
  const n=Math.ceil(distance/.31)
  for(let i=1;i<n;i++){
    const t=i/n
    if(blocked(a.x+(b.x-a.x)*t,(a.y??0)+(1.25+(b.y??0)-(a.y??0))*t,a.z+(b.z-a.z)*t))return false
  }
  return true
}
export function placeName(x,z,y=0){
  if(fieldDistance(x,z)<1.17)return 'Стадион для квиддича'
  const room=schoolName(x,y,z)
  if(room)return room
  if(z<-126.4&&z>-165&&Math.abs(x)<8.1)return 'Большой зал'
  if(z<-100&&z>=-126.4&&Math.abs(x)<15)return 'Двор виадука'
  if(z<-95&&z>=-100&&Math.abs(x)<6)return 'Северные ворота'
  if(Math.abs(x)<4.7&&z< -15&&z>=-95)return 'Мост через Чёрное озеро'
  if(onPier(x,z))return 'Причал'
  if(onLake(x,z))return 'Чёрное озеро'
  if(x<-35&&z< -94&&z> -125)return 'Лодочная станция'
  if(Math.hypot(x-144,z+60)<12)return 'Хижина Хагрида'
  if(Math.hypot(x-119,z+57)<8)return 'Гремучая ива'
  const [u,v]=survey(x,z)
  if(u>80&&u<431&&Math.abs(v-622)<23)return y< -1?'Ущелье':'Деревянный мост'
  if(u>=431&&u<590&&Math.abs(v-622)<64)return 'Двор Часовой башни'
  if(Math.hypot(u-280,v-318)<73)return 'Совятня'
  if(u>=590&&u<=795&&v>545&&v<706)return 'Внутренний двор'
  if(u>=678&&u<=1013&&v>140&&(v<250||v<414&&u>940))return 'Теплицы'
  if(Math.hypot(u-783,v-406)<40)return 'Астрономическая башня'
  if(u>699&&u<853&&v>277&&v<406)return 'Двор Трансфигурации'
  if(u>651&&u<986&&v>252&&v<545)return 'Северный корпус'
  if(x>121&&z< -69||z< -234)return 'Запретный лес'
  if(z< -95&&x> -30)return 'Замок Хогвартс'
  if(z< -12&&z>=-17&&x<19)return 'Чёрное озеро'
  if(x< -10&&z>20)return z>67?'Станция Хогсмид':'Хогсмид'
  if(Math.hypot(x,z)>15)return 'Школьный парк'
  return 'Дуэльный двор'
}
