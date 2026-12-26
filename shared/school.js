import {plan,terrainHeight} from './campus.js'
import {pitch} from './pitch.js'
export const atriumZ=-115,level=4.8,run=7.6
// The book stair hall is a connected full-scale interior, kept outside the
// miniature's footprint so its rooms do not protrude through the film roofs.
export const schoolX=-370,schoolY=level*4
export const inside=x=>x< -220
export const storeys=['Зельеварение','Вестибюль','История магии','Больничное крыло','Зал наград','Читальный зал','Нумерология','Трансфигурация','Гостиная Гриффиндора','Астрономия']
export const floorNames=['Подземелья','Вестибюль','Этаж I','Этаж II','Этаж III','Этаж IV','Этаж V','Этаж VI','Этаж VII','Башня']
export const rooms=[
  {id:'yard',name:'Дуэльный двор',x:0,z:7,yaw:0},
  {id:'hall',name:'Большой зал',x:0,z:-134,yaw:0},
  {id:'quad',name:'Внутренний двор',...plan(690,621),yaw:-.98},
  {id:'clock',name:'Часовая башня',...plan(472,622),yaw:-2.554},
  {id:'wood',name:'Деревянный мост',...plan(115,622),yaw:-2.554},
  {id:'owl',name:'Совятня',...plan(308,375),yaw:1.689},
  {id:'middle',name:'Двор Трансфигурации',...plan(785,336),yaw:-.983},
  {id:'glass',name:'Теплицы',...plan(889,153),yaw:-.983},
  {id:'boat',name:'Лодочная станция',x:-44,z:-110,yaw:-Math.PI/2},
  {id:'pier',name:'Причал',x:-72,z:-81.8,y:-9.3,yaw:1.04},
  {id:'hut',name:'Хижина Хагрида',x:144,z:-49,yaw:0},
  {id:'field',name:'Стадион для квиддича',x:pitch.x-24,z:pitch.z,yaw:Math.PI/2},
  {id:'village',name:'Хогсмид',x:-24,z:41,yaw:-1.91},
  ...storeys.map((name,i)=>({id:['potions','entry','history','hospital','trophy','reading','math','transfig','common','stars'][i],
    name,x:schoolX+(i===1?0:16.55),z:i===1?-84:-85,yaw:0,y:i*level})),
  {id:'stairs',name:'Парадная лестница',x:schoolX,z:-108,yaw:0,y:schoolY},
  {id:'charms',name:'Кабинет чар',x:schoolX,z:-131,yaw:0,y:schoolY},
  {id:'defence',name:'Защита от тёмных искусств',x:schoolX-13,z:-115,yaw:-Math.PI/2,y:schoolY},
  {id:'library',name:'Библиотека',x:schoolX+13,z:-115,yaw:Math.PI/2,y:schoolY},
  {id:'sky',name:'Планетарий',x:schoolX,z:-130,yaw:0,y:schoolY+level*2}
]
export const annex=[]
function wall(x,z,w,d,base,h,kind='masonry'){
  annex.push({x,z,w,d,h,base,kind})
}
wall(-8.1,-92.1,.42,24.4,0,48.5)
wall(26,-92.1,.52,24.4,0,48.5)
wall(9,-80,34.4,.51,0,48.5)
wall(16.27,-104.24,20.23,.52,0,48.5)
wall(-5.41,-104.24,5.51,.52,0,48.5)
wall(1.9,-104.24,8.7,.52,0,schoolY)
wall(1.9,-104.24,8.7,.52,schoolY+4.1,48.5)
wall(8,-94.5,.44,19.5,0,48.5)
wall(9,-92.1,34,24,48,48.6,'ceiling')
for(let i=0;i<10;i++){
  const y=i*level
  for(const z of [-101.5,-83.5])wall(0,z,16.2,5.17,y-.23,y,'landing')
  wall(0,-92.5,4.2,13,y-.23,y,'landing')
  wall(17,-92,18,24,y-.23,y,'landing')
  // Low rails separate the walkways and the two alternating flights.
  for(const x of [-2.26,2.26])wall(x,-92.5,.15,12.68,y,y+.99,'rail')
  for(const z of [-91,-99]){
    if(i===1||i===9)continue
    for(const x of [13,20])wall(x,z,3.8,1.3,y,y+.88,'furnishing')
  }
}
export function stepZ(i,f){return i%2?-99+f*13:-86-f*13}
export function floorIndex(y){return Math.max(0,Math.min(9,Math.floor((y+.34)/level)))}
export function crossDoor(p){
  if(p.flying||p.y>(p.ground||0)+.4)return
  let dir=0
  if(Math.abs(p.x)<2.06&&p.z< -163.23&&p.z> -164.3&&p.y<.5)dir=1
  if(Math.abs(p.x-schoolX)<2.06&&p.z> -80.98&&Math.abs(p.y-level)<.5)dir=-1
  if(!dir)return
  p.x+=dir*schoolX
  p.z=dir>0?-82.48:-162
  p.ground=p.y=dir>0?level:0
  p.vy=p.dx=p.dz=p.dodge=0
}
// Solid room volumes, door lintels, furniture and galleries. Render and collide from the same plan.
export const school=[]
function block(kind,x,z,w,d,h,base=0){
  school.push({kind,x,z,w,d,h,base})
}
for(const side of [-1,1]){
  block('hallBack',side*5.25,-104.3,5.5,1,16)
  block('masonry',side*9.1,-104.6,2.2,1,16)
  block('masonry',side*10,-135.8,.72,21.6,16)
  for(const z of [-108.55,-121.45])block('masonry',side*10,z,.72,8.48,16)
  block('masonry',side*10,-115,.72,4.6,16,3.98)
  block('masonry',side*26,-115,.8,20.8,8.4)
  for(const z of [-105,-125])block('masonry',side*18,z,16.3,.8,8.4)
  block('ceiling',side*18,-115,16,20,8.45,8)
  block('masonry',side*6.28,-125.05,7.44,.8,16)
  block('balcony',side*8.74,-115,2.48,19.94,level,level-.32)
  block('balcony',0,atriumZ+side*8.74,15.04,2.48,level,level-.32)
  for(const z of [-133,-137,-141]){
    block('desk',side*4.86,z,4.55,1.14,.91)
  }
  for(const z of [-110.1,-119.9]){
    block('lab',-18.2,z,9.7,1.9,.98)
    block('desk',18.4,z,8.8,1.35,.91)
  }
  for(const x of [-18,18]){
    block('shelves',x,atriumZ+side*9.19,14.4,.74,4.86)
  }
}
block('masonry',0,-104.3,5,1,16,4.13)
block('masonry',0,-125.05,5.12,.8,9.6,4.13)
block('masonry',0,-125.05,5.12,.8,16,13.7)
block('masonry',0,-146,20.4,1,16)
block('ceiling',0,-125.6,20.5,42,16.17,15.8)
block('balcony',0,-135.55,19.8,20.9,level*2,level*2-.38)
block('balcony',0,-119.1,3.6,11.3,level*2,level*2-.3)
block('orrery',0,-139,2.1,2.1,11,9.6)
block('lectern',0,-143,4.35,1.36,1.1)

export function schoolName(x,y,z){
  if(!inside(x))return ''
  x-=schoolX
  if(z> -104.27){
    const i=floorIndex(y)
    if(x>8)return i===0?'Кабинет зельеварения':i===9?'Кабинет астрономии':storeys[i]
    return i===1?'Вестибюль':floorNames[i]+' · Мраморная лестница'
  }
  y-=schoolY
  if(Math.abs(x)<10&&z<=-125)return y>=9?'Планетарий':'Кабинет чар'
  if(z< -125||Math.abs(x)>26||Math.abs(x)>10&&y>8.3)return ''
  if(x< -10)return 'Защита от тёмных искусств'
  if(x>10)return 'Библиотека'
  return y>=9?'Верхний переход':y>4.5?'Галерея портретов':'Парадная лестница'
}
export function angleAt(t,upper){
  // The lower flight alternates north/east, the upper one south/west.
  const phase=(t+(upper?6:0))%18
  const k=Math.max(0,Math.min(1,((phase<9?phase:18-phase)-3)/3))
  return k*k*(3-2*k)*Math.PI/2+(upper?Math.PI:0)
}
export function stairAt(x,z,angle,upper){
  const u=x*Math.sin(angle)-(z-atriumZ)*Math.cos(angle)
  const v=x*Math.cos(angle)+(z-atriumZ)*Math.sin(angle)
  if(u<0||u>run+.18||Math.abs(v)>1.43)return -1
  const f=upper?Math.max(0,Math.min(1,(u-1.6)/(run-1.6))):Math.min(1,u/run)
  return level*(upper?2-f:f)
}
export function groundAt(x,z,y,t=0){
  if(!inside(x))return terrainHeight(x,z)
  x-=schoolX
  if(z> -104.28){
    if(z< -86&&z> -99&&Math.abs(x)>2.24&&Math.abs(x)<8){
      const offset=x>0?1:0
      const f=offset?(z+99)/13:(-86-z)/13
      const n=Math.floor((y/level-f-offset+.15)/2)*2+offset
      return n<0?0:n>=9?9*level:(n+f)*level
    }
    return floorIndex(y)*level
  }
  return schoolY+galleryFloor(x,z,y-schoolY,t)
}
function galleryFloor(x,z,y,t){
  if(Math.abs(x)>10||z< -146)return 0
  let floor=0
  if(z<=-125){
    if(y>=9.36)floor=level*2
  }else{
    if(Math.max(Math.abs(x),Math.abs(z-atriumZ))>=7.48&&y>=level-.32)floor=level
    if(Math.abs(x)<=1.82&&z<=-113.45&&y>=9.28)floor=level*2
    for(const upper of [false,true]){
      const h=stairAt(x,z,angleAt(t,upper),upper)
      if(h>=0&&h<=y+.38)floor=Math.max(floor,h)
    }
  }
  return floor
}
// Rotate grounded riders by exactly the signed angular displacement of their step.
export function rideStair(p,t,dt){
  if(p.flying||p.z< -123||p.z> -107||Math.abs(p.x-schoolX)>8||p.vy)return
  for(const upper of [false,true]){
    const a=angleAt(t,upper),da=angleAt(t+dt,upper)-a
    if(!da)continue
    const h=stairAt(p.x-schoolX,p.z,a,upper)
    if(h<0||Math.abs(h+schoolY-p.y)>.07)continue
    const x=p.x-schoolX,z=p.z-atriumZ
    p.x=schoolX+x*Math.cos(da)-z*Math.sin(da)
    p.z=atriumZ+x*Math.sin(da)+z*Math.cos(da)
    return
  }
}
