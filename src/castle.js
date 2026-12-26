import {stadium} from './stadium.js'
import {academy} from './academy.js'
import {visibility,joinHalos} from './visibility.js'
import {lake} from './lake.js'
import {landscape,material} from './grounds.js'
import * as T from 'three'
import {bearing,shore,plan} from '../shared/campus.js'
import {buildGrounds,terrain} from './highlands.js'
import {schoolX,schoolY} from '../shared/school.js'
import {buildStoreys} from './storeys.js'
import {obstacles} from '../shared/world.js'
const tau=Math.PI*2
let seed=97
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function painted(size,fn){
  const c=document.createElement('canvas');c.width=c.height=size
  const g=c.getContext('2d')
  fn(g,size)
  const map=new T.CanvasTexture(c)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
// Fit the stone courses and rows of slates in world units on every instance.
function tiled(name,color,scale){
  const m=material(name,color)
  m.customProgramCacheKey=()=>name+scale
  m.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec2 span=abs(normal.x)>.95 ? dims.zy : abs(normal.y)>.95 ? dims.xz : dims.xy;
      if(length(position.xz)>.95 && abs(normal.y)<.95)span=vec2(dims.x*6.283,dims.y);
      vMapUv=vNormalMapUv=uv*span/${scale.toFixed(2)};
    `)
  }
  return m
}
function rosette(g,n){
  g.scale(n/512,n/512);g.translate(256,256)
  const ring=(r,c,w)=>{g.beginPath();g.arc(0,0,r,0,tau);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
  const glow=g.createRadialGradient(0,0,10,0,0,240)
  glow.addColorStop(0,'#fffed4');glow.addColorStop(.4,'#e58437');glow.addColorStop(.65,'#963d2a');glow.addColorStop(.86,'#fac061');glow.addColorStop(1,'#563527')
  g.beginPath();g.arc(0,0,247,0,tau);g.fillStyle=glow;g.fill()
  for(let i=0;i<16;i++){
    g.rotate(tau/16)
    g.lineWidth=8;g.strokeStyle='#161c25'
    g.beginPath();g.moveTo(0,-39);g.bezierCurveTo(-3,-93,-60,-157,0,-192);g.bezierCurveTo(60,-157,3,-93,0,-39)
    g.closePath();g.fillStyle=i%2?'#ffcd72':'#88bad2';g.fill();g.stroke()
    g.lineWidth=3
    for(let j=0;j<4;j++)g.strokeRect(-12,-115-j*13,24,1)
    g.beginPath();g.arc(0,-211,17,0,tau);g.fillStyle='#ffdc8c';g.fill();g.lineWidth=6;g.stroke()
    g.rotate(tau/32);g.strokeRect(-1,-231,2,193);g.rotate(-tau/32)
  }
  for(const r of [36,53,186,233,247]){ring(r,'#29212a',11);ring(r,'#b19161',2)}
}
function pane(g,n){
  const path=(x,w,y,base)=>{
    g.beginPath();g.moveTo(x-w,base);g.lineTo(x-w,y+94)
    g.quadraticCurveTo(x-w,y+52,x,y);g.quadraticCurveTo(x+w,y+52,x+w,y+94)
    g.lineTo(x+w,base);g.closePath()
  }
  path(128,115,3,253)
  g.fillStyle='#12192b';g.fill();g.lineWidth=7;g.strokeStyle='#a49277';g.stroke()
  const color=g.createLinearGradient(0,0,0,n)
  color.addColorStop(0,'#efa856');color.addColorStop(.7,'#fff6bb');color.addColorStop(1,'#da6718')
  for(const x of [70,128,186]){
    path(x,24,x===128?22:65,241)
    g.fillStyle=color;g.fill()
    g.save();g.clip();g.lineWidth=2;g.strokeStyle='#522d237d'
    for(let i=-6;i<6;i++)for(const d of [-1,1]){
      g.beginPath();g.moveTo(x-25,i*32+105);g.lineTo(x+25,i*32+105+d*51);g.stroke()
    }
    g.restore()
  }
  g.fillStyle='#352a24';g.fillRect(24,166,208,6)
}
function glass(g,n){
  g.scale(n/512,n/512)
  const arch=(x,r,y,base)=>{
    g.beginPath();g.moveTo(x-r,base);g.lineTo(x-r,y+r*.54)
    g.quadraticCurveTo(x-r,y+.15*r,x,y);g.quadraticCurveTo(x+r,y+.15*r,x+r,y+.54*r)
    g.lineTo(x+r,base);g.closePath()
  }
  arch(256,234,3,507)
  g.fillStyle='#24212a';g.fill();g.lineWidth=9;g.strokeStyle='#957755';g.stroke()
  const rnd=(()=>{let k=864;return ()=>((k=Math.imul(1664525,k)+1013904223>>>0)/4294967296)})()
  const colors=['#ffd27a','#df7f3b','#fac756','#fff7a4','#ffffd9','#f6bc5d','#ec9949','#a75532','#88b2d8']
  for(let col=0;col<4;col++){
    const x=106+col*100
    arch(x,44,col===0||col===3?120:151,489)
    g.fillStyle='#eeaa62';g.fill();g.strokeStyle='#9e835e';g.lineWidth=6;g.stroke()
    g.save();g.clip()
    for(let i=0;i<34;i++)for(let j=-1;j<3;j++){
      const xx=x+j*39+(i%2?-19.5:0),yy=i*12+111
      g.beginPath();g.moveTo(xx,yy-12);g.lineTo(xx+19.5,yy);g.lineTo(xx,yy+12);g.lineTo(xx-19.5,yy);g.closePath()
      g.fillStyle=colors[Math.floor(rnd()*colors.length)];g.fill();g.lineWidth=1.5;g.strokeStyle='#542624a1';g.stroke()
    }
    const ray=g.createLinearGradient(0,122,0,500)
    ray.addColorStop(0,'#993e33a0');ray.addColorStop(.64,'#fff5b590');ray.addColorStop(1,'#6e2929ac')
    g.fillStyle=ray;g.fillRect(x-48,115,96,395);g.restore()
  }
  for(const [x,y,r] of [[256,87,56],[164,103,30],[348,103,30],[256,148,15]]){
    g.save();g.translate(x,y);g.scale(r/250,r/400);g.translate(-256,-256);rosette(g,512);g.restore()
  }
  for(const y of [195,301,407]){
    g.fillStyle='#312429';g.fillRect(22,y,468,6)
    g.fillStyle='#dea854';g.fillRect(22,y,468,1)
  }
}
function tapestry(g,n){
  g.fillStyle='#9b1d1b';g.fillRect(0,0,n,n)
  g.translate(n/2,n/2)
  for(const [r,w] of [[183,2],[189,5],[197,1],[127,1],[112,2],[61,2]]){
    g.strokeStyle='#ec955969';g.lineWidth=w
    g.beginPath();g.arc(0,0,r,0,tau);g.stroke()
  }
  for(let i=0;i<16;i++){
    g.rotate(tau/16)
    g.beginPath();g.moveTo(0,180);g.lineTo(-64,52);g.lineTo(0,19);g.lineTo(64,52);g.closePath();g.stroke()
    g.beginPath();g.moveTo(0,96);g.lineTo(-9,55);g.lineTo(0,0);g.lineTo(9,55);g.closePath();g.stroke()
  }
  for(let i=-256;i<256;i+=4){g.fillStyle='#4b1b1b33';g.fillRect(-256,i,512,1)}
}
function clock(g,n){
  g.translate(n/2,n/2)
  g.fillStyle='#1f2234'
  g.beginPath();g.arc(0,0,122,0,tau);g.fill()
  for(const r of [120,111,85,80,14]){
    g.strokeStyle='#ffcb74';g.lineWidth=r===111?5:2
    g.beginPath();g.arc(0,0,r,0,tau);g.stroke()
  }
  g.fillStyle='#ffe5a0'
  for(let i=0;i<60;i++){
    g.rotate(tau/60)
    if(i%5===0)g.fillRect(-3,-107,6,19)
    else g.fillRect(-1,-106,2,7)
    if(i%5===0){
      g.strokeStyle='#d58131'
      g.beginPath();g.moveTo(0,-79);g.lineTo(-14,-49);g.lineTo(0,-18);g.lineTo(14,-49);g.closePath();g.stroke()
    }
  }
  g.rotate(-1.11);g.fillRect(-3,-60,6,80);g.rotate(1.7);g.fillRect(-2,-95,4,113)
}
const textures={}
export function castle(scene,stone,glow){
  seed=3187
  const standard=(color,map=null)=>new T.MeshStandardMaterial({color,map,roughness:.91})
  const basic=(color,opts={})=>new T.MeshBasicMaterial({color,...opts})
  const masonry=tiled('wall',0xb3ada2,5.4),trim=tiled('cut',0xc2b7a3,3.8),slate=tiled('slate',0x65758e,4.1)
  const darkStone=tiled('cut',0x575766,4.6)
  const rose=basic(0xffe6c6,{map:textures.rose??=painted(512,rosette),alphaTest:.5})
  const grain=textures.grain??=painted(512,(g,n)=>{
    g.fillStyle='#552e1c';g.fillRect(0,0,n,n)
    for(let i=0;i<630;i++){
      const y=i*n/630,d=1+3*Math.sin(i/15)
      g.strokeStyle=i%3?'#1f0c064a':'#cf874c60'
      g.beginPath();g.moveTo(0,y);g.bezierCurveTo(100,y-d,320,y+3*d,n,y);g.stroke()
    }
    for(let i=0;i<n;i+=128){
      g.fillStyle='#160c086b';g.fillRect(0,i,n,3)
      g.fillStyle='#dd9e6061';g.fillRect(0,i+4,n,2)
    }
  })
  const bronze=standard(0xa77b45),metal=standard(0x352729),wood=standard(0xffffff,grain)
  wood.bumpMap=grain;wood.bumpScale=.066
  bronze.roughness=.37;bronze.metalness=.45
  const red=standard(0x88251d),green=standard(0x105341),deep=standard(0x151a25)
  const path=textures.path??=stone.clone();path.repeat.set(3,8)
  const paving=standard(0x9295a0,path),meadow=material('earth',0x9dae88,95,95)
  paving.bumpMap=path;paving.bumpScale=.38;paving.roughnessMap=path
  paving.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 worldPos=(instanceMatrix*vec4(position,1.)).xyz;
      vMapUv=vBumpMapUv=vRoughnessMapUv=worldPos.xz*.24;
    `)
  }
  const fabric=textures.fabric??=painted(512,tapestry)
  fabric.repeat.set(1,4)
  const runner=standard(0xd0c3bd,fabric)
  const tracery=textures.glass??=painted(512,glass)
  const lancets=[0xffebc3,0x966049,0x91ceff,0xffb647].map(color=>basic(color,{map:tracery,alphaTest:.42}))
  const amber=basic(0xffc073),ivory=basic(0xffe9ad)
  const windowMap=textures.window??=painted(256,pane)
  const panes=[0xffd49d,0x684d41,0x9bacc9,0xffb95b].map(color=>basic(color,{map:windowMap,alphaTest:.3,side:T.DoubleSide}))
  const dial=basic(0xffda95,{map:textures.dial??=painted(256,clock),alphaTest:.33})
  const shade=basic(0x050a13,{map:glow(0xffffff,1).material.map,transparent:true,opacity:.91,depthWrite:false})
  const grassShades=[0x132b2c,0x223933,0x19312a,0x263d35].map(c=>standard(c))
  const batch=new Map(),obj=new T.Object3D()
  const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,14),cone=new T.ConeGeometry(1,1,14),plane=new T.PlaneGeometry()
  const peak=new T.ConeGeometry(1,1,4).rotateY(Math.PI/4).scale(Math.SQRT2,1,Math.SQRT2)
  let frame
  const trees=[]
  const halo=basic(0xff902e,{map:shade.map,transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending})
  const ringMesh=new T.TorusGeometry(1,.044,6,36)
  function lightAt(x,y,z,w,h,angle=0){add(plane,halo,x,y,z,w,h,1,angle)}

  function add(shape,mat,x,y,z,w,h,d,ry=0,rx=0,rz=0){
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix()
    if(frame)obj.matrix.premultiply(frame)
    if(!batch.has(mat))batch.set(mat,new Map())
    const b=batch.get(mat)
    if(!b.has(shape))b.set(shape,[])
    b.get(shape).push(obj.matrix.clone())
  }
  const box=(m,x,y,z,w,h,d,ry=0)=>add(cube,m,x,y,z,w,h,d,ry)
  const round=(m,x,y,z,r,h)=>add(cylinder,m,x,y,z,r,h,r)
  const roof=(m,x,y,z,r,h)=>add(cone,m,x,y,z,r,h,r)
  const floor=(m,x,z,w,d,y=0)=>add(plane,m,x,y,z,w,d,1,0,-Math.PI/2)
  const arch=(x,z,width,height,depth,rise=width*.52)=>{
    if(width<11)for(const side of [-1,1]){
      const px=x+side*width*.5
      box(trim,px,height/2,z,.36,height,depth)
      for(const y of [.22,height-.25,height])box(bronze,px,y,z,.54,.16,depth+.13)
    }
    for(const s of [-1,1])for(let i=0;i<9;i++){
      const a=i/9,b=(i+1)/9
      const u=t=>s*width/2*(1-t*t), v=t=>height+rise*t
      const dx=u(b)-u(a),dy=v(b)-v(a)
      add(cube,trim,x+(u(a)+u(b))/2,(v(a)+v(b))/2,z,Math.hypot(dx,dy)+.015,.33,depth,0,0,Math.atan2(dy,dx))
    }
  }
  function windowAt(x,y,z,w,h,angle=0,col=0){
    const sn=Math.sin(angle),cs=Math.cos(angle)
    add(plane,(h>4?lancets:panes)[col],x+sn*.055,y,z+cs*.055,w,h,1,angle)
    if(col===0||col===3)lightAt(x+sn*.21,y,z+cs*.21,w*2.7,h*1.52,angle)
    box(trim,x+sn*.11,y-h*.51,z+cs*.11,w+.15,.14,.29,angle)
  }
  function pinnacle(x,y,z,r,h){
    const base=y+h*.38
    box(trim,x,y+h*.19,z,r*1.35,h*.38,r*1.35)
    box(darkStone,x,base-.12,z,r*1.75,.15,r*1.75)
    add(peak,slate,x,base+h*.31,z,r,h*.62,r)
    round(bronze,x,y+h+.13,z,.039,.41)
  }
  function ridge(x,y,z,w,h,d){
    const a=Math.atan2(h,d/2),len=Math.hypot(d/2,h)
    for(const s of [-1,1]){
      add(cube,slate,x,y+h/2,z+s*d/4,w+.7,.35,len+.51,0,s*a)
      for(let j=-w/2;j<=w/2+.1;j+=w/7)add(cube,metal,x+j,y+h/2+.15,z+s*d/4,.08,.08,len+.31,0,s*a)
    }
    box(bronze,x,y+h+.12,z,w+.86,.16,.21)
    for(const s of [-1,1])for(let i=0;i<14;i++){
      const t=(i+.5)/14
      box(masonry,x+s*w/2,y+h*t,z,.28,h/14+.012,d*(1-t))
    }
  }
  function roseAt(x,y,z,r){
    add(plane,rose,x,y,z,r*2,r*2,1)
    for(const dr of [.99,1.08])add(ringMesh,trim,x,y,z,r*dr,r*dr,r*1.33)
    lightAt(x,y,z+.13,r*3.25,r*3.25)
  }
  function torch(x,y,z,size=1){
    round(bronze,x,y-.35*size,z,.08*size,.63*size)
    round(metal,x,y-.07*size,z,.23*size,.13*size)
    roof(amber,x,y+.31*size,z,.167*size,.68*size)
    for(const [color,r] of [[0xff6611,3],[0xffb526,1.4],[0xffef94,.65]]){
      const flame=glow(color,r*size);flame.position.set(x,y+.24*size,z);flame.scale.y*=1.32;if(frame)flame.position.applyMatrix4(frame);scene.add(flame)
    }
  }
  function buttress(x,z,h){
    for(const [f,d,w] of [[.5,.48,.65],[.28,.97,.85],[.10,1.23,.99]]){
      box(trim,x,h*f,z,w,h*f*2,d)
      box(darkStone,x,h*f*2-.18,z,w+.12,.14,d+.09)
      add(cube,trim,x,h*f*2+.06,z,w+.12,.21,d+.1,0,.37)
    }
    pinnacle(x,h+.1,z,.41,2.1+random()*1.34)
  }
  // Nested plans use the same local coordinates as the server's oriented collision boxes.
  function local(x,z,a,fn,y=0){
    const previous=frame
    frame=new T.Matrix4().makeRotationY(-a).setPosition(x,y,z)
    if(previous)frame.premultiply(previous)
    fn()
    frame=previous
  }
  const glassRoof=standard(0x76a5a3)
  glassRoof.roughness=.28;glassRoof.metalness=.35
  const hedge=material('earth',0x719563,2,2)
  const octagon=new T.CylinderGeometry(1,1,1,8)
  const broad=new T.CylinderGeometry(1,1,1,40)
  const steep=new T.ConeGeometry(1,1,32)
  function turret(r,h,cap,kind){
    const grand=kind==='grand',astro=kind==='astronomy',small=r<1.6
    const base=grand?broad:kind==='pavilion'?octagon:cylinder
    const band=(m,y,rr,dy)=>add(base,m,0,y,0,rr,dy,rr)
    band(masonry,h/2,r,h)
    for(const [dy,w,t] of [[.25,1.08,.56],[h*.362,1.03,.22],[h-.86,1.03,.23],[h-.48,1.06,.22],[h-.05,1.09,.36]])band(trim,dy,r*w,t)
    if(grand||astro){
      band(masonry,h*.69,r*1.024,h*.59)
      for(let j=0;j<52;j++){
        const a=tau*j/52
        box(trim,Math.sin(a)*r*1.045,h-1.11,Math.cos(a)*r*1.045,.24,1.35,.43,a)
      }
    }
    const count=grand?28:astro?18:small?4:r<2.7?7:10
    const stories=grand?6:small?1:Math.max(1,Math.floor(h/5.6))
    for(let i=0;i<stories;i++)for(let j=0;j<count;j++){
      if(grand&&i<2&&j%3)continue
      const a=j*tau/count,y=h*(i+.58)/stories
      const dist=r*((grand||astro)&&y>h*.393?1.026:1)
      windowAt(Math.sin(a)*dist,y,Math.cos(a)*dist,small?.38:grand?.67:.83,small?1.5:grand?1.44:2.55,a,random()<.58?1:0)
    }
    const lip=r*(small?1.36:1.159)
    add(grand?steep:cone,slate,0,h+cap/2,0,lip,cap,lip)
    band(darkStone,h+.08,lip,.27)
    if(grand||astro){
      const rows=grand?7:4
      for(let n=0;n<rows;n++){
        const f=.07+n*.116,rad=lip*(1-f),rep=grand?24:12
        for(let i=0;i<rep;i++){
          const a=tau*i/rep,x=rad*Math.sin(a),z=rad*Math.cos(a),ww=.7-f*.35
          box(darkStone,x,h+cap*f,z,ww,1.12,.58,a)
          add(peak,slate,x,h+cap*f+1.06,z,ww*.75,1.23,.52,a)
          add(plane,panes[random()<.23?0:1],x+.31*Math.sin(a),h+cap*f,z+.31*Math.cos(a),ww*.78,.87,1,a)
        }
      }
      for(let i=0;i<24;i++){
        const a=tau*i/24
        add(cube,darkStone,Math.sin(a)*lip*.5,h+cap*.5,Math.cos(a)*lip*.5,.087,Math.hypot(lip,cap),.062,a,-Math.atan2(lip,cap))
      }
    }
    round(bronze,0,h+cap+.59,0,.052,1.54)
    roof(bronze,0,h+cap+1.48,0,.15,.65)
  }
  function belfry(w,d,h,cap){
    box(masonry,0,h/2,0,w,h,d)
    for(const y of [1,h*.52,h-3.98,h-1.16,h])box(trim,0,y,0,w+.57,.33,d+.57)
    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5])local(0,0,a,()=>{
      const u=a%Math.PI?w:d,len=a%Math.PI?d:w
      for(const y of [h*.23,h*.4,h*.62,h-2.4])for(let i=-1;i<=1;i++)windowAt(i*len*.249,y,u*.5,1.09,2.4,0,random()<.25?1:0)
      for(const s of [-1,1]){
        box(trim,s*len*.442,h*.48,u*.5,.44,h,.36)
        for(let j=-2;j<=2;j++)box(trim,j*len*.21,h+.37,u*.5,.68,.69,.36)
      }
    })
    add(peak,slate,0,h+cap*.51,0,w*.565,cap,d*.565)
    for(const side of [-1,1]){
      for(let t=0;t<7;t++)box(trim,0,h-2.2-1.42*t,side*(d/2+.12),w+.18,.115,.26)
      for(let j=-2;j<=2;j++)box(trim,j*w*.205,h-6,side*(d/2+.17),.13,11.38,.26)
      pinnacle(0,h,side*d*.49,.59,6.36)
    }
    for(const i of [-1,1])for(const j of [-1,1]){
      const x=i*w*.437,z=j*d*.43
      box(trim,x,10,z,.45,20,.42)
      for(let t=0;t<3;t++)round(bronze,x,h-5+t*.38,z,.74,.12)
      round(masonry,x,h+1.12,z,.73,6.23)
      round(trim,x,h+4.23,z,.89,.24)
      roof(slate,x,h+7.61,z,.9,6.97)
      round(bronze,x,h+11.52,z,.048,1.15)
    }
  }
  function school(w,d,h,cap,kind){
    const abbey=kind==='abbey',clockHouse=kind==='clock',passage=kind==='portalWing'||clockHouse
    const cols=Math.max(2,Math.floor(w/(abbey?4:3.34))),gap=w/cols
    if(passage){
      box(masonry,0,(h+6.12)*.5,0,w,h-6.12,d)
      for(const s of [-1,1]){
        box(masonry,s*(w/4+1.475),3.06,0,w/2-2.95,6.12,d)
        arch(0,s*(d/2+.11),5.93,3.47,.66,2.65)
      }
    }else box(masonry,0,h/2,0,w,h,d)
    for(const y of (passage?[6.22,h-.42,h]:[.5,1.26,h-.42,h]))box(trim,0,y,0,w+.58,y===.5?.96:.28,d+.58)
    ridge(0,h+.04,0,w,cap,d+.64)
    for(const ang of [0,Math.PI])local(0,0,ang,()=>{
      for(let i=0;i<cols;i++){
        const px=(i+.5-cols/2)*gap
        if(passage&&!clockHouse&&Math.abs(px)<3.35)windowAt(px,8.87,d/2,1.39,3.02)
        else if(abbey)windowAt(px,h*.53,d/2,3.06,h*.73,0,i%3?0:2)
        else if(clockHouse&&Math.abs(px)<3){
          if(i===Math.floor(cols/2))add(plane,dial,0,h*.61,d/2+.24,5.75,5.75,1)
        }else for(let j=0;j<3;j++)windowAt(px,1.55+(j+.53)*(h-2)/3,d/2,1.51,(h-2)*.246,0,random()<.44?1:0)
        if(i%2===0||clockHouse){
          const z=d*.354,hh=h+cap*.36
          box(masonry,px,hh,z,1.43,2.05,1.89)
          add(peak,slate,px,hh+1.96,z,1,2.31,1.46)
          windowAt(px,hh,z+.95,.83,1.53,0,i%3?1:0)
        }
      }
      for(let j=0;j<=cols;j++){
        const x=(j-cols*.5)*gap
        if(passage&&Math.abs(x)<3.36)continue
        box(trim,x,h/2,d/2,.34,h,.59)
        box(trim,x,h*.21,d/2,.61,h*.42,.85)
        if(abbey||j===0||j===cols)pinnacle(x,h,d/2,.48,3.81)
      }
    })
    for(const side of [-1,1])local(side*(w*.5+.2),0,-side*Math.PI/2,()=>{
      roseAt(0,h+.48,.05,Math.min(d*.21,2.19))
      for(let i=-1;i<=1;i++)windowAt(i*d*.246,h*.46,.02,d*.194,h*.67,0,i?0:2)
    })
  }
  function arcade(w,d,h,cap,kind){
    const glazed=kind==='glasshouse',bridge=kind==='viaduct'
    const count=bridge?6:Math.max(2,Math.round(w/(glazed?1.85:3.54)))
    const gap=bridge?8.6:w/count
    if(glazed){
      box(masonry,0,.29,0,w,.58,d)
      box(glassRoof,0,h*.54,0,w-.12,h*.93,d-.1)
      for(const s of [-1,1])add(cube,glassRoof,0,h+cap/2,s*d/4,w+.18,.137,Math.hypot(cap,d/2),0,s*Math.atan2(cap,d/2))
      box(bronze,0,h+cap,0,w+.18,.14,.18)
    }else if(bridge){
      box(masonry,0,h-.68,0,w,1.36,d)
      for(const s of [-1,1])box(trim,0,h+.44,s*d/2,w,.92,.4)
    }else{
      ridge(0,h,0,w,cap,d+.17)
      box(darkStone,0,h-.38,0,w,.72,d)
      box(trim,0,h-.08,0,w+.29,.2,d+.29)
    }
    for(let j=0;j<=count;j++){
      const x=(j-.5*count)*gap
      for(const side of [-1,1]){
        const z=side*d*.5
        if(glazed){
          if(j<count)windowAt(x+gap/2,.94,z,gap*.83,1.04,side>0?0:Math.PI,j%2?1:3)
          box(trim,x,h/2,z,.135,h,.139)
          add(cube,metal,x,h+cap/2,z/2,.105,.17,Math.hypot(cap,d/2),0,side*Math.atan2(cap,d/2))
        }else if(bridge){
          box(trim,x,3.24,z,.79,6.48,.67)
          if(j<count)arch(x+gap/2,z,gap,2.8,.47,3.19)
        }else{
          box(trim,x,h*.5,z,.34,h,.42)
          box(trim,x,.42,z,.54,.85,.53)
          if(j<count)arch(x+gap/2,z,gap,1.91,.37,h-2.38)
        }
      }
      if(bridge)box(masonry,x,3.2,0,1.58,6.4,d)
    }
  }
  function garden(w,d){
    box(trim,0,.14,0,w,.28,d)
    box(hedge,0,.34,0,w-.21,.17,d-.21)
    for(const s of [-1,1]){
      box(trim,s*(w*.5-.28),.4,0,.39,.39,d-.11)
      box(trim,0,.4,s*(d*.5-.28),w-.12,.39,.39)
    }
    for(const a of [-1,1])for(const b of [-1,1]){
      box(trim,a*(w*.5-.28),.554,b*(d*.5-.28),.69,.34,.69)
      add(peak,bronze,a*(w*.5-.28),.808,b*(d*.5-.28),.31,.215,.31)
    }
  }
  function tree(x,z,h){
    trees.push([x,z,h])
    floor(shade,x,z,h*1.17,h*1.17,-.045)
  }
  terrain(scene,meadow)
  floor(paving,0,-16,10,9,-.016)
  floor(paving,0,-111.5,30.5,32.36,-.011)
  floor(paving,0,20,6,35,-.026)
  for(const s of [-1,1]){
    for(const z of [-109.14,-117.37,-125.1])torch(s*11.97,1.67,z,.71)
    for(let n=0;n<26;n++)box(bronze,s*2.39,.026,-18-n*3.1,.048,.023,3.12)
  }
  for(let j=0;j<90;j++){
    const side=j%4,off=4+random()*15,t=random()
    const z=side===2?-285-off:side===3?80+off:-285+370*t
    if(side===0&&z>-106&&z<25)continue
    tree(side===0?-86-off:side===1?216+off:-98+321*t,z,7+random()*18)
  }
  // The forest thickens beyond the playable boundary, keeping paths clear.
  for(let j=0;j<175;j++){
    const x=j<82?219+random()*16:-75+random()*302
    const z=j<82?-280+random()*221:-288-random()*15
    tree(x,z,10+random()*21)
  }
  const farCount=trees.length
  const stalk=new T.ConeGeometry(.029,.24,3)
  for(let j=0;j<2300;j++){
    const x=(random()>.5?1:-1)*(8+random()*42),z=-16+random()*56
    if(z<shore(x)[1]&&x<20||Math.hypot(x,z)<16||Math.abs(z)<2.2||Math.abs(Math.abs(x)-27)<2.2)continue
    for(let i=0;i<4;i++)add(stalk,grassShades[i],x+random()*.37,-.002,z+random()*.23,.69,.65+random()*.88,.69,random()*2,random()*.58,random()*.74)
  }
  const water=lake(scene,meadow.map)
  // Soft contact and directional shadows, baked once for the static campus.
  const groundShade=textures.contact??=painted(1024,(ctx,n)=>{
    const f=n/384
    ctx.scale(f,f);ctx.translate(96,292)
    ctx.fillStyle='#030813'
    for(const o of obstacles){
      if(o.kind==='lake'||o.base||o.h<1.6)continue
      const taper=Math.min(14,(o.h+o.roof*.22)*.42)
      for(let j=0;j<=7;j++){
        ctx.save()
        ctx.translate(o.x-taper*j/8,o.z+taper*j/13);ctx.rotate(o.a)
        ctx.globalAlpha=j?.065:.37
        ctx.shadowBlur=j?6+j*2:8;ctx.shadowColor='#030819'
        if(o.round){
          ctx.beginPath();ctx.arc(0,0,o.w*(o.kind==='tree'?1.85:.55),0,tau);ctx.fill()
        }else ctx.fillRect(-o.w*.5-.19,-o.d*.5-.19,o.w+.38,o.d+.38)
        ctx.restore()
      }
    }
  })
  const contact=basic(0xffffff,{map:groundShade,transparent:true,opacity:.76,depthWrite:false})
  floor(contact,96,-100,384,384,.025)
  // A continuous highland rim beyond the playable area hides the ends of the terrain.
  const rim=new T.PlaneGeometry(1,1,224,18)
  const rp=rim.attributes.position,colors=[]
  for(let i=0;i<rp.count;i++){
    const angle=(rp.getX(i)+.5)*tau,t=rp.getY(i)+.5
    const radius=1.04+t*1.74
    const x=Math.sin(angle),z=Math.cos(angle)
    const mountain=8+19*Math.sin(5*angle+.9)**2+15*Math.cos(angle*13)**2+14*random()
    const y=-3+mountain*Math.sin(t*Math.PI)**1.5+Math.sin(angle*41+t*5)*t*5
    const scale=radius/Math.max(.7,Math.abs(x),Math.abs(z))
    rp.setXYZ(i,65+x*156*scale,y,-102+z*189*scale)
    const shade=.17+y*.0041
    colors.push(shade*.66,shade*.82,shade)
  }
  rim.computeVertexNormals()
  rim.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const highlands=material('earth',0x7d8f88,89,18)
  highlands.side=T.DoubleSide;highlands.vertexColors=true
  add(rim,highlands,0,0,0,1,1,1)

  floor(paving,0,-55,9,80.8,.018)
  for(const o of obstacles){
    const {x,z,w,d,h,kind}=o
    if(['pillar','beacon','tower','gate'].includes(kind))floor(shade,x,z,w*4,d*4,.03)
    if(kind==='tree')tree(x,z,h)
    local(x,z,o.a,()=>{
      switch(kind){
        case 'owlery':case 'turret':case 'needle':case 'grand':case 'astronomy':case 'pavilion':
          turret(w/2,h,o.roof,kind);break
        case 'glasshouse':case 'cloister':case 'gallery':case 'viaduct':
          arcade(w,d,h,o.roof,kind);break
        case 'portalWing':case 'school':case 'abbey':case 'clock':case 'cottage':
          school(w,d,h,o.roof,kind);break
        case 'spire':belfry(w,d,h,o.roof);break
        case 'garden':garden(w,d);break
        case 'gatePier':
          box(trim,0,h*.5,0,w,h,d);pinnacle(0,h,0,.62,o.roof);break
      }
      if(o.h>4&&!o.base&&kind!=='tree'&&x> -200){
        floor(shade,0,0,w+6,d+6,.017)
        for(const s of [-1,1])floor(shade,0,d*.5*s,w*1.67,4.5,.015)
      }
    })
    if(kind==='parapet'){
      box(masonry,x,.46,z,w,.93,d);box(trim,x,1,z,w+.18,.17,d)
      for(let k=-19;k<=19;k++){
        box(trim,x,.74,z+k*2,.55,1.51,.49)
        roof(bronze,x,1.62,z+k*2,.24,.31)
        if(k%3===0){
          round(amber,x,1.9,z+k*2,.116,.43)
          roof(metal,x,2.24,z+k*2,.236,.29)
          round(bronze,x,2.113,z+k*2,.19,.037)
          round(metal,x,1.692,z+k*2,.19,.052)
          for(const a of [-1,1])for(const b of [-1,1])box(metal,x+.087*a,1.915,z+k*2+.087*b,.023,.47,.023)
          const light=glow(0xffaf47,1.82,.74);light.position.set(x,1.91,z+k*2);scene.add(light)
        }
      }
    }
    if(kind.startsWith('hall')&&x>-200)box(masonry,x,h/2,z,w,h,d)
    if(kind==='sentinel'){
      floor(shade,x,z,5,4,.034)
      for(const [y,w0,h0] of [[.13,1.52,.25],[.64,1.22,.92],[1.13,1.52,.22]])box(trim,x,y,z,w0,h0,w0)
      for(const y of [.35,.96])box(bronze,x,y,z,1.27,.09,1.27)
      torch(x-Math.sign(x)*.63,1.66,z+.64,.8)
    }
    if(kind==='banquet'){
      floor(shade,x,z,4.52,12.21,.028)
      box(wood,x,.87,z,1.42,.16,d)
      for(const dz of [-5.7,-2.1,2.1,5.7]){
        box(wood,x,.42,z+dz,1.14,.86,.21)
        for(const sign of [-1,1])box(wood,x+sign*1.03,.22,z+dz,.26,.45,.21)
      }
      for(const sign of [-1,1]){
        box(wood,x+sign*1.03,.46,z,.38,.115,d)
        for(let i=0;i<12;i++){
          const px=x+sign*.417,pz=z-5.52+i
          round(bronze,px,.99,pz,.182,.065)
          round(trim,px,1.025,pz,.146,.016)
          const cup=px-sign*.224
          round(bronze,cup,.977,pz+.28,.059,.02)
          round(bronze,cup,1.04,pz+.28,.016,.11)
          round(bronze,cup,1.14,pz+.28,.064,.115)
          round(deep,cup,1.199,pz+.28,.053,.005)
          if(sign>0&&i%2){
            round(ivory,x,1.22,pz,.044,.51)
            roof(amber,x,1.553,pz,.073,.19)
            const f=glow(0xffb335,.84,.97);f.position.set(x,1.55,pz);scene.add(f)
          }
        }
      }
    }
    if(kind==='pillar'){
      round(masonry,x,6.83,z,.47,13.7)
      for(const y of [.23,.7,9.7,10.06,11.27])round(trim,x,y,z,.82,.29)
      for(const y of [2.4,8.8])round(bronze,x,y,z,.64,.11)
      const sign=Math.sign(x)
      box(jFlag(z),x-sign*.76,7.23,z,1.48,4.1,.087)
      box(bronze,x-sign*.76,9.28,z,1.73,.11,.11)
      add(cube,bronze,x-sign*.76,7.33,z,.57,.57,.11,0,0,Math.PI/4)
    }
    if(kind==='beacon'){
      round(masonry,x,.84,z,.58,1.7)
      round(trim,x,1.73,z,.68,.24)
      round(bronze,x,1.99,z,.47,.29)
      for(const [c,size] of [[0xff721d,3.72],[0xffb126,1.52],[0xffedb5,.8]]){
        const s=glow(c,size);s.position.set(x,2.36,z);s.scale.y*=1.6;scene.add(s)
      }
    }
  }
  function jFlag(z){return Math.round(z/7.33)%2?red:green}
  local(0,-60,0,()=>{
  // Stone fan arch at the open entrance to the Great Hall.
  for(const z of [-66.17,-67.78])arch(0,z,7.36,4.15,.59,2.52)
  box(masonry,0,11.31,-66.99,7.4,9.43,1.08)
  for(const s of [-1,1]){
    for(let i=0;i<22;i++){
      const u=(i+.5)/22,h=4.15+2.52*Math.sqrt(1-u)
      box(masonry,s*3.68*u,(h+6.84)/2,-66.99,.179,6.84-h,1.08)
    }
    for(const z of [-37.1,-66.04])torch(s*2.83,2.83,z,.88)
    for(const x of [3.82,5.13,7.41])buttress(s*x,-66.21,15.8)
    windowAt(s*6.28,8.48,-66.42,1.87,10.45)
    for(let j=0;j<10;j++){
      const z=-69.23-3.59*j
      windowAt(s*7.36,7.64,z,2.91,10.69,-s*Math.PI/2,j%3?0:2)
      windowAt(s*8.21,7.64,z,2.91,10.69,s*Math.PI/2,j%3?0:2)
      box(trim,s*8.23,7.95,z+1.79,.86,15.9,.37)
      pinnacle(s*8.23,15.84,z+1.79,.42,2.13)
    }
    for(const y of [1,12.9,13.54,15.86])box(trim,s*7.76,y,-85.7,1.36,.27,38)
    box(bronze,s*2.53,.042,-85.16,.11,.022,36.57)
    box(bronze,s*2.27,.042,-85.16,.057,.022,36.57)
    for(let j=0;j<70;j++)add(cube,bronze,s*2.4,.046,-67.44-j*.51,.17,.011,.17,Math.PI/4)
  }
  roseAt(0,11.35,-66.33,3.09)
  for(const s of [-1,1])windowAt(s*5.31,7.52,-103.77,3.54,10.91,0,2)
  floor(paving,0,-85.54,16,38.67,.008)
  floor(runner,0,-85.13,5.42,36.62,.023)
  box(deep,0,14.01,-85.68,15.56,.36,38.58)
  for(let j=0;j<5;j++)arch(0,-70.17-j*7.33,12.56,9.43,.52,4.31)
  local(0,-85.72,Math.PI/2,()=>ridge(0,16,0,38.9,11,16.58))
  for(let i=-2;i<=2;i++)windowAt(i*1.14,18.19,-66.01,.92,6.48-1.11*Math.abs(i),0,0)
  for(let i=0;i<148;i++){
    const x=random()*11-5.5,y=4.46+random()*4.55,z=-68-random()*34.51
    round(ivory,x,y,z,.041,.44)
    roof(amber,x,y+.31,z,.062,.22)
    if(i%5===0){
      const light=glow(0xffbf55,.83,.88);light.position.set(x,y+.31,z-60);scene.add(light)
    }
  }
  for(const z of [-63,-75,-87,-99]){
    const fire=new T.PointLight(0xffa045,108,16,1.8)
    fire.position.set(0,5.1,z-60);scene.add(fire)
  }
  })
  const kit={scene,add,arch,plane,cube,box,round,roof,floor,wood,trim,bronze,metal,amber,ivory,masonry,paving,
    slate,runner,windowAt,ridge,roseAt,pinnacle,local,torch,halo,textures,painted,standard,basic}
  let interior
  local(schoolX,0,0,()=>{interior=academy(kit)},schoolY)
  local(schoolX,0,0,()=>buildStoreys(kit))
  buildGrounds(kit)
  stadium(kit)
  box(masonry,216.72,.65,-102,1,1.36,367)
  for(const z of [-285.72,80.72])box(masonry,65,.65,z,305,1.36,1)
  const cells=visibility()
  for(const [mat,byShape] of batch)for(const [shape,matrices] of byShape){
    cells.register(scene,shape,mat,matrices,shape===stalk?'grass':'',shape===stalk?24:Infinity)
  }
  joinHalos(scene)
  const tick=(time,baking,camera,renderer,clock)=>{
    interior(time,camera,renderer,clock)
    water(time,baking)
    cells.update(camera,baking)
  }
  tick.impact=water.impact
  const disposeGrounds=landscape(scene,trees,cells.register,farCount)
  tick.dispose=()=>{interior.dispose();disposeGrounds()}
  return tick
}
