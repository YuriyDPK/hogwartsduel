import * as T from 'three'
import {schoolX,level,annex,storeys,stepZ,floorNames} from '../shared/school.js'

// The ten landings share a marble stairwell. Signs and furniture use the same
// heights and doorway clearances as the authoritative collision plan.
export function buildStoreys(k){
  const {scene,textures,painted,standard,basic,add,arch,cube,plane,box,round,roof,floor,
    wood,trim,bronze,metal,amber,ivory,masonry,paving,slate,runner,windowAt,local,torch}=k
  const cool=basic(0x67dbf6),jade=basic(0x88faaf)
  const linen=standard(0xfff2d5),ink=standard(0x1d343a),velvet=standard(0x832738)
  const books=[0x722d34,0x296365,0xdb9f45,0x394575,0x523d2d].map(standardColor=>standard(standardColor))
  const sphere=new T.SphereGeometry(1,14,10),ring=new T.TorusGeometry(1,.044,6,36)
  function sign(text,x,y,z,width,a=0){
    const map=textures['sign'+text]??=painted(512,(g,n)=>{
      g.fillStyle='#13222b';g.fillRect(0,0,n,n);g.strokeStyle='#cd9b52';g.lineWidth=7;g.strokeRect(7,25,n-14,n-50)
      g.scale(1,5.6);g.font='bold 40px Georgia';g.textAlign='center';g.fillStyle='#f9dc9d';g.fillText(text,256,59,469)
    })
    add(plane,basic(0xffffff,{map}),x,y,z,width,.78,1,a)
  }
  for(const {x,z,w,d,base,h,kind} of annex){
    if(kind==='furnishing')continue
    if(kind==='rail'){
      box(bronze,x,h,z,.122,.105,d)
      for(let j=0;j<=16;j++)box(wood,x,h-.51,z+(j-8)*.785,.086,1,.086)
      continue
    }
    box(kind==='rail'?bronze:kind==='landing'?trim:masonry,x,(h+base)/2,z,w,h-base,d)
    if(kind==='landing')floor(paving,x,z,w,d,h+.01)
  }
  for(let i=0;i<9;i++){
    const x=i%2?5:-5
    for(let j=0;j<28;j++){
      const y=level*(i+(j+.5)/28),z=stepZ(i,(j+.5)/28)
      box(trim,x,y-.146,z,5.32,.292,.471)
      box(wood,x,y+.002,z,3.8,.028,.47)
      box(runner,x,y+.004,z,3.32,.034,.47)
      if(j%2===0)for(const s of [-1,1])box(bronze,x+2.55*s,y+.49,z,.073,1,.073)
    }
    for(const s of [-1,1])add(cube,bronze,x+2.55*s,(i+.5)*level+1,-92.5,.115,.118,Math.hypot(13,level),0,i%2?-.354:.354)
  }
  function light(x,y,z,c){
    const l=new T.PointLight(c,98,15,1.66)
    l.position.set(x+schoolX,y,z);scene.add(l)
  }
  for(const [i,name] of storeys.entries()){
    const y=i*level
    floor(runner,0,-92.28,3.18,23.76,y+.038)
    floor(runner,17,-84,16.35,2.77,y+.026)
    floor(runner,16.58,-93.4,2.95,16.24,y+.029)
    for(const s of [-1,1]){
      const x=s*5
      box(trim,x,y+.09,-80.41,5.8,.19,.64)
      windowAt(x,y+2.02,-80.31,2.26,3.56,Math.PI,i%2?0:2)
      torch(s*2.83,y+2.35,-80.77,.6)
    }
    if(i===1){
      for(const s of [-1,1])box(wood,s*1.04,y+1.81,-80.39,2.05,3.62,.19)
      sign('В Большой зал',0,y+3.99,-80.56,4.14,Math.PI)
    }else sign(floorNames[i],0,y+2.6,-80.39,3.94,Math.PI)
    if(i===4)sign('Кабинет чар и библиотека',0,y+4.18,-103.71,5.36)
    else sign(floorNames[i],0,y+2.41,-103.89,4.64)
    sign(name,7.63,y+3.64,-82.49,4.11,-Math.PI/2)
    local(7.82,-82.49,Math.PI/2,()=>arch(0,0,4.29,2.87,.39,1.38),y)
    light(0,y+3.2,-85,0xf6b766);light(0,y+3.34,-99,0xe29d6b)
    light(16.7,y+3.24,-92,i===0?0x7affc9:i===3||i===9?0x96d4ff:0xffbd78)
    for(let j=0;j<5;j++)windowAt(25.67,y+2.23,-84-j*4.12,2.34,3.35,-Math.PI/2,i===9?2:0)
    for(const x of [10.4,14.4,19.1,23.2]){
      windowAt(x,y+2.12,-80.31,2.36,3.38,Math.PI,i%3===0?2:0)
      torch(x,y+2.45,-103.56,.63)
    }
    for(const x of [9.07,24.93])for(const z of [-86,-94,-102]){
      round(trim,x,y+2.33,z,.267,4.66);round(bronze,x,y+.28,z,.39,.56)
      round(bronze,x,y+4.28,z,.45,.32)
    }
    for(const z of [-87,-95,-101])add(ring,bronze,16.5,y+4.04,z,1.16,1.16,1.16,0,Math.PI/2)
    sign(name,16.5,y+3.13,-103.88,6.43)
    if(i===9){
      for(let j=0;j<7;j++){
        const a=j*.84
        add(ring,bronze,17,y+2,-96,1.8,1.8,1.8,a,a*.7)
        add(sphere,amber,17+1.8*Math.sin(a),y+2+1.8*Math.cos(a),-96,.13,.13,.13)
      }
      add(sphere,amber,17,y+2,-96,.57,.57,.57)
      for(let j=0;j<111;j++)add(sphere,ivory,9+j*13%16,y+4.44,-81-(j*7.33%22),.036,.036,.036)
      for(const z of [-85,-89,-93,-97,-101])local(22,z,0,()=>{
        for(const s of [-1,1])add(cube,wood,0,.79,s*.3,.093,1.75,.093,s*.42)
        add(cube,wood,-.3,.79,0,.12,1.75,.12,0,0,-.42)
        const tube=new T.CylinderGeometry(1,1,1,14)
        add(tube,bronze,0,1.64,0,.175,2.6,.175,0,0,-1.11)
        add(tube,cool,1.17,2.22,0,.17,.052,.17,0,0,-1.11)
      },y)
      continue
    }
    if(i===1){
      for(const s of [-1,1]){
        box(wood,17+s*3.86,y+1.75,-95,2.56,3.5,.64)
        box(velvet,17+s*3.86,y+2.31,-94.62,2.1,2.2,.09)
        add(cube,bronze,17+s*3.86,y+2.31,-94.54,.93,.93,.091,0,0,Math.PI/4)
      }
      continue
    }
    if([2,5,7].includes(i))for(const x of [11,16,21]){
      box(wood,x,y+1.73,-102.6,4.84,3.46,.86)
      for(let j=0;j<5;j++){
        box(wood,x,y+.65*j,-102,4.84,.086,.51)
        for(let l=0;l<15;l++)box(books[(j*3+l*l+l)%5],x+(l-7)*.302,y+.65*j+.29,-102.03,.256,.43+(l%3)*.051,.34)
      }
    }
    for(const x of [13,20])for(const z of [-91,-99]){
      const bed=i===3,chair=i===8
      box(bed?linen:chair?velvet:wood,x,y+.78,z,3.79,.27,1.33)
      for(const s of [-1,1])for(const t of [-1,1])box(wood,x+s*1.71,y+.39,z+t*.54,.117,.78,.117)
      if(bed){
        box(ink,x-.42,y+.943,z,2.54,.113,1.3)
        box(linen,x+1.32,y+1,z,.78,.25,1.12)
        for(const t of [-1,1])round(bronze,x+1.79,y+.76,z+t*.61,.072,1.51)
      }else if(chair){
        box(velvet,x,y+1.24,z-.55,3.83,1.02,.37)
        for(const t of [-1,1])box(velvet,x+t*1.73,y+1.06,z,.38,.48,1.36)
      }else for(const s of [-1,0,1]){
        const u=x+s*1.28
        if(i===0){
          add(sphere,metal,u,y+1.29,z,.47,.42,.47)
          round(bronze,u,y+1.56,z,.48,.12)
          round(s===0?jade:cool,u,y+1.63,z,.39,.024)
          for(let l=0;l<5;l++)add(sphere,jade,u+.19*Math.sin(l*2.36),y+1.84+l*.152,z,.034,.034,.034)
        }else if(i===4){
          round(metal,u,y+1.06,z,.36,.33);round(bronze,u,y+1.41,z,.094,.61)
          add(sphere,bronze,u,y+1.83,z,.39,.47,.39)
          for(const d of [-1,1])add(ring,bronze,u+d*.34,y+1.81,z,.21,.23,.21)
          round(amber,u,y+2.09,z,.36,.068)
        }else{
          box(books[(s+i)%5],u,y+1,z,.75,.19,.56)
          box(ivory,u,y+1.133,z,.62,.06,.52,.16)
          if(s===0)round(amber,u+.46,y+1.29,z,.048,.73)
        }
      }
    }
  }
}
