import * as T from 'three'
import {school,schoolX,schoolY,angleAt,atriumZ,level,run} from '../shared/school.js'
import {portraits} from './portraits.js'

function staircase(scene,upper){
  const pieces=[],dummy=new T.Object3D()
  function part(x,y,z,w,h,d,c,tilt=0){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.x=tilt;dummy.updateMatrix()
    pieces.push([dummy.matrix.clone(),new T.Color(c)])
  }
  const start=upper?1.6:0,length=run-start
  const n=24,rise=(upper?-1:1)*level,step=length/n
  const base=upper?2*level:0
  for(let i=0;i<n;i++){
    const z=-start-(i+.5)*step,y=base+rise*(i+.5)/n
    part(0,y-.125,z,2.96,.29,step+.011,0x806049)
    part(0,y+.021,z,1.97,.046,step+.012,upper?0x234364:0x922438)
    for(const s of [-1,1]){
      part(s*.94,y+.048,z,.044,.024,step+.01,0xe8b868)
      part(s*1.376,y+.48,z,.055,.99,.063,0x362b26)
      if(i%3===0)part(s*1.376,y+.56,z,.133,.16,.133,0xd29942)
    }
  }
  for(const s of [-1,1]){
    for(const [y,h,tone] of [[-.19,.43,0x382a26],[1,.105,0xeab862],[.27,.065,0xaa7831]]){
      part(s*1.373,base+rise*.5+y,-start-length/2,.145,h,Math.hypot(length,rise),tone,Math.atan2(rise,length))
    }
  }
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.65}),pieces.length)
  pieces.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  mesh.position.set(schoolX,schoolY,atriumZ)
  scene.add(mesh)
  return time=>{mesh.rotation.y=-angleAt(time,upper)}
}
function signboard(g,n,words){
  g.fillStyle='#13242b';g.fillRect(0,0,n,n)
  g.strokeStyle='#cb9d55';g.lineWidth=7;g.strokeRect(8,19,n-16,n-38)
  g.fillStyle='#f9dda0';g.textAlign='center'
  g.scale(1,4);g.font='bold 47px Georgia'
  g.fillText(words,n/2,80,n-50)
}
function board(g,n){
  g.fillStyle='#112828';g.fillRect(0,0,n,n)
  g.strokeStyle='#dee5c1';g.fillStyle='#e3edcc';g.textAlign='center'
  g.scale(1,1.8);g.font='italic 73px Georgia';g.fillText('Заклинания',n/2,100)
  g.lineWidth=2;g.strokeRect(42,122,n-84,3)
  g.font='italic 51px Georgia'
  for(const [i,word] of ['Люмос','Ступефай','Протего'].entries()){
    const x=(i+.5)*n/3
    g.fillText(word,x,422)
    g.lineWidth=5;g.beginPath()
    if(i===0){
      g.arc(x,266,47,0,7);g.moveTo(x,314);g.lineTo(x-32,368)
      for(let j=0;j<12;j++){const a=j*Math.PI/6;g.moveTo(x+66*Math.cos(a),266+66*Math.sin(a));g.lineTo(x+85*Math.cos(a),266+85*Math.sin(a))}
    }else if(i===1){
      g.moveTo(x-76,204);g.lineTo(x+47,241);g.lineTo(x-22,315);g.lineTo(x+67,359)
    }else{
      g.moveTo(x,183);g.lineTo(x+78,216);g.quadraticCurveTo(x+76,333,x,368)
      g.quadraticCurveTo(x-76,333,x-78,216);g.closePath()
    }
    g.stroke()
  }
  g.font='italic 31px Georgia';g.fillText('I      ·      Практика волшебства      ·      I',n/2,510)
}

export function academy(k){
  const {scene,textures,painted,standard,basic,add,arch,plane,cube,box,round,roof,floor,wood,trim,bronze,metal,
    amber,ivory,masonry,paving,slate,runner,windowAt,ridge,roseAt,pinnacle,local,torch}=k
  const black=standard(0x291e22),ink=standard(0x181519)
  const books=[0x90323c,0x205651,0x273c62,0x885421,0x592640].map(c=>standard(c))
  const elixirs=[0x65efbd,0x53bdf9,0xc17cf1,0xe79852].map(c=>basic(c))
  const globe=new T.SphereGeometry(1,14,9)
  const ring=new T.TorusGeometry(1,.025,5,36)
  const sphere=(mat,x,y,z,r)=>add(globe,mat,x,y,z,r,r,r)
  let seed=217
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function label(text,x,y,z,w,a=0){
    const map=textures[text]??=painted(512,(g,n)=>signboard(g,n,text))
    box(wood,x,y,z,w+.14,.97,.135,a)
    add(plane,basic(0xffffff,{map}),x+Math.sin(a)*.078,y,z+Math.cos(a)*.078,w,.86,1,a)
  }
  function candle(x,y,z){
    round(ivory,x,y+.205,z,.051,.41)
    roof(amber,x,y+.5,z,.067,.2)
    round(bronze,x,y+.036,z,.105,.07)
  }
  for(const b of school){
    const {x,z,w,d,h,kind,base}=b
    if(kind==='hallBack'){box(masonry,x,h/2,z,w,h,d);continue}
    if(['masonry','ceiling','balcony'].includes(kind)){
      box(kind==='balcony'?wood:kind==='ceiling'?black:masonry,x,(h+base)/2,z,w,h-base,d)
      if(kind==='balcony'){
        box(bronze,x,base+.061,z,w+.041,.132,d+.041)
        floor(paving,x,z,w,d,h+.009)
      }
    }
    if(['desk','lab','lectern'].includes(kind)){
      box(wood,x,h-.077,z,w,.16,d)
      box(bronze,x,h-.175,z,w+.014,.049,d+.014)
      for(const u of [-1,1])for(const v of [-1,1])box(black,x+u*(w*.5-.21),h*.43,z+v*(d*.5-.16),.14,h*.86,.14)
      for(let j=-1;j<=1;j++){
        const px=x+w*.32*j
        if(kind==='lab'){
          add(globe,ink,px,1.38,z,.53,.467,.53)
          round(metal,px,1.66,z,.52,.11)
          round(elixirs[(j+(z< -115?1:2))%4],px,1.72,z,.46,.017)
          for(let l=0;l<6;l++)sphere(elixirs[0],px+rnd()*.41,1.83+rnd()*.62,z+rnd()*.19,.027+rnd()*.029)
          round(elixirs[j+1],px+.92,1.24,z,.135,.53)
          round(bronze,px+.92,1.58,z,.07,.17)
        }else{
          box(books[(j+3)%5],px,h+.061,z,.55,.13,.37,rnd()*.42)
          box(ivory,px+.06,h+.151,z,.38,.034,.26,.1)
          if(!j)candle(px+.51,h,z-.17)
          if(kind==='desk'){
            box(wood,px,.43,z+.85,.65,.13,.6)
            box(wood,px,.75,z+1.1,.65,.73,.11)
            for(const s of [-1,1])box(black,px+s*.23,.21,z+.85,.12,.43,.42)
          }
        }
      }
    }
    if(kind==='shelves'){
      box(black,x,2.4,z,w,4.8,.48)
      for(let i=0;i<=7;i++){
        box(wood,x,.13+i*.66,z,w,.11,.99)
        box(wood,x-7+i*2,2.435,z,.13,4.9,.98)
      }
      for(let j=0;j<7;j++)for(let i=0;i<62;i++){
        if(rnd()<.08)continue
        const px=x-6.82+i*.223,y=j*.66+.18,h=.29+rnd()*.26
        const pz=z+Math.sign(-115-z)*.302
        box(books[Math.floor(rnd()*5)],px,y+h/2,pz,.197,h,.311)
        if(i%3===0)box(bronze,px,y+.11,pz,.2,.043,.341)
      }
    }
  }
  floor(paving,0,-125.3,19.92,42,.014)
  floor(runner,0,-135.26,4.6,20.05,.033)
  floor(runner,0,-110,4.6,11.02,.04)
  floor(runner,0,-134.9,3.36,20.33,9.626)
  for(const s of [-1,1]){
    floor(paving,s*17.83,-115,16,19.86,.015)
    floor(runner,s*17.84,-115,15.77,3.7,.032)
    ridge(s*18,8.4,-115,16.3,5.1,20.3)
    for(const z of [-108.1,-121.9,-143.6]){
      round(trim,s*9.38,7.9,z,.32,15.81)
      for(const y of [.48,4.01,10.26,14.18])round(bronze,s*9.38,y,z,.42,.19)
    }
    for(const z of [-130,-135,-140]){
      windowAt(s*9.57,4.73,z,3.48,7.24,-s*Math.PI*.5,0)
      windowAt(s*10.4,5.14,z,3.48,7.24,s*Math.PI*.5,0)
      windowAt(s*9.57,12.58,z,3.54,5.17,-s*Math.PI*.5,2)
      torch(s*9.3,2.46,z+2,.88)
    }
    for(const z of [-110,-115,-120]){
      windowAt(s*25.55,4.2,z,3.19,6.6,-s*Math.PI/2,2)
      windowAt(s*26.46,4.2,z,3.19,6.6,s*Math.PI/2,0)
      windowAt(s*9.58,11.36,z,3.96,6.41,-s*Math.PI/2,0)
    }
    for(const z of [-105.2,-124.8,-145.9]){
      round(masonry,s*10.16,8.41,z,1.24,16.86)
      roof(slate,s*10.16,20.4,z,1.49,7.28)
      pinnacle(s*10.16,23.98,z,.31,1.66)
    }
    for(const z of [-104.98,-124.43]){
      torch(s*3.06,2.69,z+.36,.87)
    }
    for(const x of [13,17,21,24])for(const z of [-104.52,-125.44])windowAt(s*x,4.53,z,2.8,5.7,z> -115?0:Math.PI)
    local(s*9.45,-115,s*Math.PI/2,()=>arch(0,0,4.59,2.86,.34,1.09))
    label(s===1?'Библиотека':'Защита от тёмных искусств',s*9.32,3.78,-115,3.75,-s*Math.PI/2)
    // Paired balustrades, leaving landings at each compass point.
    for(const side of [-1,1])for(const d of [0,1]){
      const mid=s*4.68,off=side*7.58
      box(bronze,d?off:mid,5.87,-115+(d?mid:off),d?.107:5.63,.105,d?5.63:.107)
      for(let j=0;j<12;j++){
        const u=mid+(j-5.5)*.49
        box(wood,d?off:u,5.31,-115+(d?u:off),.093,1.05,.093)
      }
    }
    box(bronze,s*1.69,10.62,-120.73,.091,.097,8.06)
    for(let i=0;i<15;i++)box(wood,s*1.69,10.1,-116.76-.573*i,.074,1,.074)
    for(const x of [4,7]){
      windowAt(s*x,12.9,-145.39,2.32,4.29,0,2)
      windowAt(s*x,8.19,-146.47,2.61,11.88,Math.PI)
    }
  }
  local(0,-125.49,Math.PI/2,()=>ridge(0,16.17,0,42.28,7.65,20.71))
  for(const z of [-104.04,-124.48])arch(0,z,5.05,2.89,.44,1.2)
  label('Парадная лестница',0,4.7,-103.56,4.65)
  label('Кабинет чар',0,4.11,-124.39,3.98)
  label('Планетарий',0,14.24,-124.39,4.1)
  roseAt(0,7.35,-103.68,1.89)
  for(const z of [-128.6,-134.5,-140.43]){
    arch(0,z,18.55,5.61,.39,3.58)
    for(const side of [-1,1]){
      round(wood,side*9.19,2.84,z,.228,5.68)
      round(bronze,side*9.19,5.68,z,.357,.21)
    }
  }
  const scope=new T.CylinderGeometry(1,1,1,12)
  for(const s of [-1,1]){
    for(const z of [-132,-138,-142]){
      const x=s*5.5
      for(const q of [-1,0,1]){
        const u=x+q*.5,v=z+.51*(q===0?1:-1)
        add(cube,wood,(u+x)*.5,10.43,(v+z)*.5,.092,1.76,.102,0,(q===0?1:-1)*.31,-q*.31)
      }
      round(bronze,x,11.27,z,.27,.15)
      const theta=.25+Math.cos(z)*.64
      for(const [d,r,len,mat] of [[0,.151,1.84,metal],[.68,.189,.69,bronze],[-.89,.093,.37,bronze],[1.06,.169,.04,elixirs[1]]]){
        add(scope,mat,x+s*Math.cos(theta)*d*.866,11.29+d*.5,z+Math.sin(theta)*d*.866,r,len,r,-s*theta,0,-s*Math.PI/3)
      }
    }
  }
  const chalkboard=textures.board??=painted(1024,board)
  box(wood,0,4.15,-145.36,8.5,4.98,.22)
  add(plane,basic(0xffffff,{map:chalkboard}),0,4.15,-145.21,8.04,4.6,1)
  for(const x of [-6.83,6.83])windowAt(x,4.82,-145.34,3.44,7.02)
  for(const z of [-132,-138,-143,-108,-121]){
    const h=z< -126?7.46:12.68
    add(ring,bronze,0,h,z,1.42,1.42,1.42,0,Math.PI/2)
    round(metal,0,h+1.1,z,.042,2.2)
    for(let i=0;i<10;i++)candle(1.42*Math.sin(i*.628),h,z+1.42*Math.cos(i*.628))
  }
  for(let i=0;i<64;i++){
    const x=rnd()*16-8,y=5.1+rnd()*1.66,z=-128-rnd()*16
    candle(x,y,z)
  }
  // Armillary sphere in the upper classroom.
  round(wood,0,10.24,-139,1.04,1.38)
  round(bronze,0,10.94,-139,1.3,.16)
  sphere(amber,0,12.74,-139,.56)
  for(let i=0;i<7;i++){
    add(ring,bronze,0,12.74,-139,1.9,1.9,1.9,i*.533,i*.43)
    sphere(elixirs[i%4],Math.sin(i)*1.8,12.74+Math.cos(i)*1.8,-139,.145)
  }
  for(let i=0;i<220;i++)sphere(amber,18*rnd()-9,15.65,-126-19*rnd(),.018+.046*rnd())
  for(const [x,y,z,intensity,r] of [[0,5,-132,136,15],[0,4,-141,133,14],[0,6,-115,180,17],
    [0,11,-119,130,16],[-18,4,-115,140,15],[18,4,-115,139,15],[0,13,-136,139,15]]){
    const lamp=new T.PointLight(y>10?0x91caff:x<0?0x6eedc8:0xffae5e,intensity,r,1.74)
    lamp.position.set(x+schoolX,y+schoolY,z);scene.add(lamp)
  }
  floor(paving,0,-103.7,5.4,2.14,.017)
  const gallery=portraits(k)
  const flights=[staircase(scene,false),staircase(scene,true)]
  const update=(t,camera,renderer,time)=>{
    for(const turn of flights)turn(time)
    gallery(t,camera.position,renderer)
  }
  update.dispose=gallery.dispose
  return update
}
