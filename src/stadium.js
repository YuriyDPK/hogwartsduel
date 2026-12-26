import * as T from 'three'
import {pitch,stands,goalZ,hoops} from '../shared/pitch.js'

const colors=['#ad2443','#156694','#167457','#b87922']
function turf(g,n){
  g.scale(n/64,n/104)
  g.translate(32,52)
  g.beginPath();g.ellipse(0,0,31.7,51.9,0,0,7);g.clip()
  for(let i=-13;i<13;i++){
    g.fillStyle=i%2?'#46774d':'#3e6e45'
    g.fillRect(-32,i*4,64,4.05)
  }
  g.fillStyle='#192e1a'
  let s=91
  const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<79000;i++){
    g.globalAlpha=rnd()*.52
    if(i===54000)g.fillStyle='#b8d474'
    g.fillRect(rnd()*64-32,rnd()*104-52,.055,.14)
  }
  g.globalAlpha=1
  const edge=g.createRadialGradient(0,0,21,0,0,32)
  edge.addColorStop(0,'#00000000');edge.addColorStop(1,'#111722a6')
  g.save();g.scale(1,1.64);g.fillStyle=edge;g.fillRect(-32,-32,64,64);g.restore()
  function oval(z,w,h){
    g.beginPath();g.ellipse(0,z,w,h,0,0,7);g.stroke()
  }
  g.lineWidth=.16;g.strokeStyle='#f9edc3'
  oval(0,27,45);oval(0,6.8,6.8)
  for(const z of [-35,35])oval(z,12,8)
  g.strokeRect(-27,-.03,54,.06)
  g.lineWidth=.084;g.strokeStyle='#f8c46a';oval(0,27.56,45.62);oval(0,6.32,6.32);oval(0,2.4,2.4)
  for(let i=0;i<16;i++){
    g.rotate(Math.PI/8);g.beginPath();g.moveTo(-.52,2.58);g.lineTo(0,i%2?4.1:5.82);g.lineTo(.52,2.58);g.stroke()
  }
}
function cloth(g,n,id){
  g.fillStyle=colors[id];g.fillRect(0,0,n,n)
  g.fillStyle='#e6d49e'
  for(let j=0;j<10;j++)for(let i=0;i<4;i++)if((i+j)%2)g.fillRect(n*i/4,n*j/10,n/4,n/10)
  const shade=g.createLinearGradient(0,0,n,0)
  for(let i=0;i<=24;i++)shade.addColorStop(i/24,i%2?'#10051d55':'#f9be5a15')
  g.fillStyle=shade;g.fillRect(0,0,n,n)
  g.fillStyle=colors[id];g.fillRect(0,0,n,n*.3)
  g.strokeStyle='#f7cd6f';g.lineWidth=n*.022;g.strokeRect(n*.04,0,n*.92,n*.287)
  g.fillStyle='#fff3c1';g.font='bold '+n*.23+'px Georgia';g.textAlign='center'
  g.fillText(['G','R','S','H'][id],n*.5,n*.218)
}
function spectators(g,n){
  g.fillStyle='#2c1f24';g.fillRect(0,0,n,n)
  for(let y=0;y<7;y++)for(let x=0;x<13;x++){
    const u=x*n/13+9+(y%2)*8,v=y*n/7+12+Math.sin(y*x)*4
    g.fillStyle=[...colors,'#3b1822','#543a35','#483248','#2c2230'][(x*17+y*7+x*y*3)%8]
    g.beginPath();g.ellipse(u,v+18,10,16,0,0,7);g.fill()
    g.fillStyle=(x+y)%3?'#cca47d':'#7e5740';g.beginPath();g.arc(u,v,6.3,0,7);g.fill()
    g.fillStyle='#2b2023';g.fillRect(u-6,v-7,12,6)
  }
}
export function stadium(k){
  const {scene,add,box,round,roof,floor,painted,textures,standard,basic,plane,trim,wood,metal,paving,bronze,amber,slate}=k
  const {x,z}=pitch
  const turfMat=standard(0xffffff,textures.pitch??=painted(1536,turf))
  turfMat.alphaTest=.5;turfMat.roughness=1
  floor(turfMat,x,z,64,104,.012)
  const bands=colors.map(c=>standard(c)),cloths=colors.map((c,i)=>standard(0xffffff,textures['stripe'+i]??=painted(256,(g,n)=>cloth(g,n,i))))
  const fans=standard(0xc5c7e3,textures.crowd??=painted(256,spectators))
  const gold=standard(0xe6a638)
  gold.metalness=.53;gold.roughness=.29;gold.emissive.set(0x653312)
  const posts=new T.TorusGeometry(2.12,.126,8,48)
  const rim=new T.TorusGeometry(2.14,.026,5,40)
  const roofTop=new T.ConeGeometry(1,1,8)
  const silks=new T.BufferGeometry()
  silks.setAttribute('position',new T.Float32BufferAttribute([0,0,0, 0,-1.23,0, 3.18,-.34,.34],3))
  silks.computeVertexNormals()
  const flags=colors.map(c=>basic(c,{side:T.DoubleSide}))
  for(const team of [0,1]){
    const target=goalZ(team)
    for(const [u,h] of hoops){
      round(metal,x+u,(h-2)/2,target,.14,h-2)
      round(gold,x+u,(h-2)/2,target,.112,h-1.89)
      for(const y of [.23,.83,h-2.27])round(gold,x+u,y,target,.32,.38)
      for(const side of [-1,1])box(bands[team],x+u,.5*(h-2),target+side*.151,.39,h-3,.048)
      add(posts,gold,x+u,h,target,1,1,1)
      for(const dz of [-.123,.123])add(rim,amber,x+u,h,target+dz,1,1,1)
    }
  }
  stands.forEach(({x,z,a,w,h,gate},i)=>{
    const id=Math.floor(i/4)%4
    function wall(mat,y,off,width,height,depth){
      box(mat,x-Math.sin(a)*off,y,z+Math.cos(a)*off,width,height,depth,-a)
    }
    const panel=(m,y,d,w,h,angle=0)=>add(plane,m,x-Math.sin(a)*d,y,z+Math.cos(a)*d,w,h,1,Math.PI-a,angle)
    if(gate){
      wall(wood,6.52,0,w+.5,1.2,3.8)
      wall(bronze,5.94,0,w+.3,.2,4.1)
      for(const s of [-1,1]){
        round(trim,x+s*Math.cos(a)*(w*.5-.24),3,z+s*Math.sin(a)*(w*.5-.24),.32,6.3)
      }
      return
    }
    wall(wood,2.7,.1,w+.21,5.6,3.64)
    wall(bands[id],1.53,-1.86,w+.19,2.28,.21)
    for(const y of [.36,2.73,5.54])wall(bronze,y,-1.98,w+.24,.13,.19)
    if(h===16){
      wall(wood,9.12,0,w+1.05,9.4,4.71)
      for(const d of [-2.4,2.4]){
        wall(bands[id],8.21,d,w+.98,10.7,.12)
        add(plane,cloths[id],x-Math.sin(a)*d*1.04,8.07,z+Math.cos(a)*d*1.04,w+.83,10.7,1,(d<0?Math.PI:0)-a)
      }
      for(const dx of [-1,1])for(const dz of [-1,1]){
        const u=(w*.5+.52)*dx,v=2.42*dz
        const tx=x+u*Math.cos(a)-v*Math.sin(a),tz=z+u*Math.sin(a)+v*Math.cos(a)
        round(bronze,tx,8,tz,.128,16.3)
        round(amber,tx,14.25,tz,.158,.6)
      }
      for(const y of [2.67,13.55,16.19])wall(bronze,y,0,w+1.56,.32,5.42)
      wall(metal,14.78,0,w+.19,2.12,3.6)
      panel(fans,14.55,-1.9,w+.12,1.74)
      add(roofTop,bands[id],x,18.33,z,4.24,4.4,4.24,-a+Math.PI/8)
      round(bronze,x,21,z,.062,3.65)
      add(silks,flags[id],x,22.69,z,1,1,1,.1*Math.cos(i))
      round(amber,x,22.95,z,.15,.31)
    }else{
      panel(fans,4.2,-2.14,w+.14,2.77,-.15)
      wall(bands[id],5.94,0,w+.34,.62,4.2)
      wall(bronze,6.32,0,w+.29,.16,4.23)
      for(const side of [-1,1]){
        const dx=w*.5*side
        round(wood,x+Math.cos(a)*dx+Math.sin(a)*2.12,3.16,z+Math.sin(a)*dx-Math.cos(a)*2.12,.11,6.51)
      }
    }
  })
  // The viaduct leads to the west entrance. The garden walk reaches the south gate.
  const path=(x1,z1,x2,z2)=>{
    const a=Math.atan2(z2-z1,x2-x1)
    add(plane,paving,(x1+x2)/2,-.019,(z1+z2)/2,Math.hypot(x1-x2,z1-z2)+1.2,5,1,-a,-Math.PI/2)
  }
  path(102,-8,122,1);path(122,1,138,1)
  function lantern(x,z){
    round(wood,x,1.37,z,.11,2.74);round(amber,x,2.84,z,.21,.65);roof(slate,x,3.37,z,.36,.53)
    round(bronze,x,.43,z,.23,.86)
    floor(k.halo,x,z,9,9,.044)
    k.torch(x,2.62,z,.61)
  }
  for(const side of [-1,1])for(let i=0;i<4;i++)lantern(115+i*6.3,1+side*3.1)
  const avenue=[[0,21],[16,34],[41,47],[93,54],[141,67],[168,61],[168,52]]
  for(let i=1;i<avenue.length;i++){
    const [u,v]=avenue[i-1],[x,z]=avenue[i]
    path(u,v,x,z)
    const a=Math.atan2(z-v,x-u)
    for(const s of [-1,1])lantern((x+u)/2+s*3.24*Math.sin(a),(z+v)/2-s*3.24*Math.cos(a))
  }
  for(const dx of [-20,20])for(const dz of [-25,25]){
    const lamp=new T.PointLight(0xffdb9c,220,34,1.6)
    lamp.position.set(x+dx,14,z+dz);scene.add(lamp)
  }
}
