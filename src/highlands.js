import * as T from 'three'
import {bearing,plan,shore,lakeY,ravine,village} from '../shared/campus.js'
import {material} from './grounds.js'

// Two continuous banks. The road and the lake share shore vertices, without
// a flat sheet of grass across the water. Keep world-space tiling across seams.
export function terrain(scene,meadow){
  function sheet(mat,side,cliff){
    const vertices=[],uv=[],ids=[]
    function vertex(x,y,z,u,v){
      vertices.push(x,y,z);uv.push(u,v)
    }
    const rows=cliff?5:1
    for(let i=0;i<=200;i++){
      const x=-126+148*i/200,z=shore(x)[side]
      for(let j=0;j<=rows;j++){
        const f=j/rows
        if(cliff){
          const inset=Math.sin(f*Math.PI)*(.68+.39*Math.sin(i*1.65+j*1.3)+.19*Math.sin(i*.48))
          vertex(x,-.073+(lakeY-1)*f,z+(side?-1:1)*inset,x/6,f*1.65)
        }else{
          const edge=j?(side?275:-446):z
          vertex(x,-.076,edge,x/690,-edge/670)
        }
        if(i&&j){
          const n=i*(rows+1)+j
          ids.push(n-rows-2,n-rows-1,n,n-rows-2,n,n-1)
        }
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(ids);g.computeVertexNormals()
    const o=new T.Mesh(g,mat)
    o.name='bank';scene.add(o)
  }
  meadow.side=T.DoubleSide
  const cliff=material('cut',0x766f64);cliff.side=T.DoubleSide
  for(const s of [0,1]){sheet(meadow,s,false);sheet(cliff,s,true)}
  // Nonuniform spacing gives the ravine detail without tessellating flat fields.
  const X=[22,...Array.from({length:94},(_,i)=>40+i*1.25),482]
  const Z=[-446,...Array.from({length:94},(_,i)=>-280+i*1.25),275]
  const east=new T.PlaneGeometry(1,1,X.length-1,Z.length-1)
  const {uv,position}=east.attributes
  const colors=[]
  for(let i=0;i<position.count;i++){
    const x=X[i%X.length],z=Z[Math.floor(i/X.length)]
    const y=ravine(x,z)
    position.setXYZ(i,x,y-.076,z)
    uv.setXY(i,x/690,-z/670)
    const shade=1+.043*y
    colors.push(shade,shade,shade)
  }
  east.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  east.computeVertexNormals()
  const valley=meadow.clone()
  valley.vertexColors=true
  scene.add(new T.Mesh(east,valley))
  const [north,south]=shore(22)
  const end=new T.Mesh(new T.PlaneGeometry(south-north+.22,11),cliff)
  end.rotation.y=-Math.PI/2;end.position.set(22,-5.537,(north+south)/2)
  scene.add(end)
}
export function buildGrounds(k){
  const {add,box,round,roof,floor,cube,plane,local,wood,trim,bronze,metal,amber,masonry,paving,
    slate,torch,halo,ridge,arch,windowAt,pinnacle,roseAt,standard,basic}=k
  const iron=standard(0x30201d),bark=standard(0x564135)
  function lamp(x,z,y=0){
    round(iron,x,y+1.23,z,.09,2.44);round(bronze,x,y+.31,z,.198,.61)
    torch(x,y+2.42,z,.66);floor(halo,x,z,7,7,y+.041)
  }
  function trail(points,w=3.55,y=-.025){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i]
      add(plane,paving,(x+u)/2,y,(z+v)/2,Math.hypot(u-x,v-z)+w*.38,w,1,-Math.atan2(v-z,u-x),-Math.PI/2)
    }
  }
  // Viaduct over the lake. Set each pier below the playable deck.
  local(0,-55,Math.PI/2,()=>{
    box(masonry,0,-.83,0,81,1.59,8.94)
    for(let j=-5;j<=5;j++){
      const x=j*8
      box(masonry,x,-6.5,0,1.65,11,8.37)
      for(const s of [-1,1]){
        const z=4.18*s
        box(trim,x,-5.37,z,1.18,10.6,.69)
        for(const y of [-8.59,-4.88,-1.62,-.52])box(trim,x,y,z,1.62,.36,1.09)
        if(j<5)for(let l=0;l<12;l++){
          const a=(l+.5)*Math.PI/12
          const u=x+4+3.46*Math.cos(a),v=-5.04+3.55*Math.sin(a)
          add(cube,trim,u,v,z,.92,.6,.51,0,0,-a)
          box(masonry,u,(v-1.23)/2,0,.92,Math.max(.09,-v-1.22),8.09)
        }
      }
    }
  })
  // Each paved court follows its own footprint, with gaps at the arched entries.
  const at=(u,v,fn)=>{const a=plan(u,v);local(a.x,a.z,bearing,fn)}
  for(const [u,v,w,d] of [[688,622,179,161],[485,622,108,74],[785,352,153,129],[884,495,158,97],[892,352,67,180],[839,316,313,290],[583,622,95,21],[727,507,21,92]]){
    at(u,v,()=>{
      const y=w===313?-.061:-.018
      floor(paving,0,0,w*.234,d*.234,y)
      for(const s of [-1,1]){
        floor(trim,s*(w*.117-.51),0,.19,d*.234,y+.012)
        floor(trim,0,s*(d*.117-.51),w*.234,.19,y+.013)
      }
    })
  }
  const lawn=material('earth',0x759163,4,3)
  for(const u of [762,808])for(const v of [327,370])at(u,v,()=>{
    floor(lawn,0,0,8.35,7.48,.002)
    for(const s of [-1,1])for(const j of [0,1])box(trim,j?s*4.19:0,.087,j?0:s*3.74,j?.18:8.51,.19,j?7.54:.18)
  })
  for(const u of [746,824])for(const v of [314,385]){
    const {x,z}=plan(u,v);lamp(x,z)
  }
  at(690,621,()=>{
    const ring=new T.TorusGeometry(1,.018,6,56)
    for(const r of [2.26,2.56,6.34])add(ring,bronze,0,.023,0,r,r,r,0,Math.PI/2)
    for(let j=0;j<16;j++)local(0,0,j*Math.PI/8,()=>add(cube,trim,0,.003,4.35,.095,.03,3.54))
  })
  // Lantern-lit station lane and the village on the far shore.
  trail([[-51,49],[-63,48],[-72,50],[-80,56]],3.8)
  trail([[-61,49],[-63,66],[-73,68]],3)
  trail([[-38,44],[-39,32],[-50,31],[-63,33]],2.42)
  for(const [x,z,w,d,h,cap] of village){
    local(x,z,0,()=>{
      box(masonry,0,h*.5,0,w,h,d)
      ridge(0,h,0,w+.39,cap,d+.51)
      box(iron,0,.37,0,w+.2,.74,d+.19)
      box(wood,0,h*.61,0,w+.16,.17,d+.19)
      for(const s of [-1,1]){
        local(0,s*d/2,s>0?0:Math.PI,()=>{
          box(wood,0,1.39,.12,1.51,2.77,.18)
          add(cube,slate,0,3.04,.46,2.16,.19,1.23,0,.28)
          for(const j of [-1,1]){
            windowAt(j*w*.292,1.79,.11,1.23,1.69,0,0)
            if(h>5.02)windowAt(j*w*.292,h-.92,.108,.98,1.42,0,1)
            box(wood,j*w*.471,h*.5,.087,.19,h,.18)
          }
          torch(1,2.04,.37,.45)
        })
        local(s*w/2,0,-s*Math.PI/2,()=>{
          windowAt(0,h*.62,.126,1.28,1.82,0,0)
          windowAt(0,h+1,.136,.82,1.31,0,1)
        })
      }
      box(trim,w*.315,h+cap-.87,0,.86,3.23,.87)
      box(metal,w*.315,h+cap+.81,0,.99,.24,.99)
    })
  }
  for(const x of [-82,-64,-45,-23.7])lamp(x,45)
  for(const z of [76.3,77.88])box(metal,-37,.083,z,96,.18,.13)
  for(let i=0;i<70;i++)box(wood,-84+i*1.35,.03,77.07,.23,.12,2.53)
  // West bridge has a roof, timber trusses, a clear walking lane and stone gates.
  at(269,622,()=>{
    const span=77.22,d=span/22
    box(iron,0,-.34,0,span,.53,4.93)
    for(let i=-4;i<=4;i++)for(const s of [-1,1]){
      const x=i*7.1,z=s*1.96
      box(wood,x,-7,z,.45,14.4,.51)
      box(masonry,x,-12.1,z,1.31,7.13,1.42)
      for(const d of [-1,1])add(cube,wood,x+1.79*d,-3,z,.32,6.53,.39,0,0,-.623*d)
    }
    for(let j=0;j<176;j++)box(wood,(j-87.5)*span/176,-.04,0,span/176-.02,.13,4.82)
    for(const s of [-1,1]){
      add(cube,slate,0,5.98,s*1.35,span+.56,.22,3.58,0,s*.668)
      box(iron,0,1.06,s*2.35,span,.17,.19)
      box(wood,0,4.83,s*2.35,span,.32,.28)
      for(let j=-11;j<=11;j++){
        const x=d*j,z=s*2.33
        box(wood,x,2.44,z,.27,5.22,.27)
        for(const sign of [-1,1]){
          add(cube,wood,x+sign*.64,4,z,.15,2.2,.18,0,0,-sign*.68)
          add(cube,iron,x,5.82,s*1.19,.161,.23,3.18,s*.705)
        }
        if(j<11)add(cube,wood,x+d/2,.521,z,.134,3.47,.125,0,0,j%2?1.31:-1.31)
        if(j%3===0)torch(x,2.73,z*.91,.49)
      }
    }
    box(bronze,0,7.12,0,span+.51,.19,.26)
    for(const s of [-1,1]){
      local(s*span*.5,0,Math.PI/2,()=>arch(0,0,4.8,3.33,.68,1.36))
      for(const t of [-1,1]){
        box(masonry,s*span*.5,2.55,t*2.52,1.44,5.14,1.06)
        pinnacle(s*span*.5,5.04,t*2.52,.62,3.1)
      }
    }
  })
  // Slim suspended shafts distinguish the Astronomy Tower's profile.
  at(783,406,()=>{
    for(const [u,v,h,r] of [[-5,-2,32,1.2],[3,4,36,1.55],[-3.4,4,34,.98]]){
      round(masonry,u,h-3,v,r,15.2)
      add(new T.ConeGeometry(1,1,12),trim,u,h-13.25,v,r,5.43,r,0,Math.PI)
      round(trim,u,h+4.49,v,r*1.13,.37);roof(slate,u,h+10,v,r*1.18,11)
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3
        windowAt(u+r*Math.sin(a),h+1.48,v+r*Math.cos(a),.58,2.46,a,0)
      }
    }
  })
  at(280,318,()=>{
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6
      local(0,0,a,()=>{
        windowAt(0,15,4,1.33,4.12,0,1)
        box(trim,0,12.86,4.26,1.43,.21,.9)
        pinnacle(.94,18.3,3.72,.38,3)
      })
    }
  })
  // A pair of lit doors leads to the full-scale book interior.
  box(masonry,0,10.05,-164.3,5,11.88,1)
  for(const s of [-1,1]){
    box(wood,s*1.21,2.04,-164.1,2.42,4.08,.14)
    for(const y of [.35,1.87,3.69])box(bronze,s*1.21,y,-164,2.38,.13,.091)
    round(amber,s*.27,1.82,-163.92,.1,.38)
    torch(s*2.82,2.27,-163.4,.74)
    for(const x of [3.42,5.27,6.66])windowAt(x*s,7.9,-164.85,1.23,9.3,Math.PI)
  }
  arch(0,-163.7,5.03,3.58,.44,1.23)
  roseAt(0,8.73,-163.68,2.41)
  // Lakeside landing, boathouse and three narrow skiffs.
  trail([[-11,-122],[-19,-112],[-34,-115],[-46,-109],[-61,-110]],3.96)
  trail([[-13,-117],[-14,-111],[-20,-111]],3)
  ridge(-60,6.81,-110,16.3,5,10.61)
  for(const s of [-1,1]){
    box(masonry,-60,3.31,-110+s*4.64,16,6.71,.6)
    for(const x of [-66,-62,-58,-54]){
      windowAt(x,3.21,-110+s*4.98,2.22,4.36,s>0?0:Math.PI)
      box(trim,x,3.41,-110+s*4.32,.42,6.86,.42)
    }
    local(-60+s*7.8,-110,Math.PI/2,()=>arch(0,0,8.57,3.63,.69,2.94))
    lamp(-60+s*8.46,-113.81)
  }
  floor(wood,-60,-110,16,8.76,.024)
  trail([[-60,-110],[-72,-110],[-72,-102]],4)
  for(let i=0;i<32;i++)box(wood,-72,-.15-i*.299,-102+i*.64,4,.34,.68)
  for(const s of [-1,1])add(cube,wood,-72+s*1.86,-3.56,-92,.15,.17,22.17,0,.437)
  lamp(-69.6,-103.75)
  for(const s of [-1,1])for(let i=0;i<=6;i++)round(iron,-72+s*1.86,-5.06-i*.78,-102+i*3.2,.15,12.35-i*1.54)
  for(let i=0;i<44;i++)box(wood,-72+i*.5,-9.41,-81.6,.484,.22,3.4)
  for(let i=0;i<3;i++){
    const x=-68+6.6*i
    box(wood,x,-9.78,-78.8,4.46,.38,1.5)
    for(const s of [-1,1]){
      box(iron,x,-9.57,-78.8+s*.79,4.5,.34,.12)
      add(cube,wood,x+2.54*s,-9.51,-78.8,.97,.34,1.5,0,0,s*.36)
      box(wood,x+s*.97,-9.51,-78.8,.46,.12,1.51)
    }
  }
  // Willow, paddock and the pumpkin beds between the hut and greenhouses.
  for(let j=0;j<9;j++){
    local(119,-57,j*2.4,()=>{
      add(cube,bark,0,6.27,1.67,.53,5,.62,.78)
      add(cube,bark,0,8.29,4.41,.4,.46,3.4,-.23)
      for(let i=0;i<5;i++){
        const len=2.3+Math.sin(j*4+i*.5)*1.57
        add(cube,lawn,(i-2)*.24,8.47-len/2,5.6+.43*Math.cos(i),.19,len,.28,.13)
      }
    })
  }
  round(bark,119,3,-57,1.13,6.8)
  const fruit=new T.SphereGeometry(1,9,6),orange=standard(0xef8129)
  for(let i=0;i<4;i++)for(let j=0;j<8;j++){
    const x=135+i*1.38,z=-63-j*.86
    add(fruit,orange,x,.31,z,.42,.33,.396)
    round(bark,x,.61,z,.064,.23)
  }
  for(const [x,z] of [[-12,-110],[-23,-111],[-44,-111],[128,-55],[150,-56],[99,-45]])lamp(x,z)
  trail([[114,-257],[141,-249],[159,-219],[161,-195],[152,-188],[134,-172],[127,-150],[118,-127],[116,-94],[126,-77],[144,-55]])
  trail([[29,-101],[28,-79],[34,-56],[47,-32],[64,-14],[102,-8],[122,-28],[144,-55]])
  trail([[0,15],[-9,31],[-24,41],[-51,49]],4)
}
