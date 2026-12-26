import * as T from 'three'
import {spells} from '../shared/spells.js'

// Ribbon segments share a draw call, even when several spells overlap.
// Expand in eye space so a stroke also reads when seen edge-on.
function ribbons(scene){
  const max=2048
  const attr=n=>new T.InstancedBufferAttribute(new Float32Array(max*n),n).setUsage(T.DynamicDrawUsage)
  const from=attr(4),to=attr(4),rgb=attr(3)
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  geo.setAttribute('fromWidth',from)
  geo.setAttribute('toAlpha',to)
  geo.setAttribute('tint',rgb)
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{fogDensity:{value:0}},
    vertexShader:`
      attribute vec4 fromWidth,toAlpha;
      attribute vec3 tint;
      uniform float fogDensity;
      varying vec4 colorAlpha;
      varying float edge;
      void main(){
        vec4 a=viewMatrix*vec4(fromWidth.xyz,1.);
        vec4 b=viewMatrix*vec4(toAlpha.xyz,1.);
        vec4 p=mix(a,b,uv.x);
        vec2 d=b.xy-a.xy;
        vec2 perpendicular=vec2(-d.y,d.x)*inversesqrt(max(dot(d,d),.0000001));
        edge=uv.y*2.-1.;
        p.xy+=perpendicular*fromWidth.w*edge;
        colorAlpha=vec4(tint,toAlpha.w*exp(-p.z*p.z*fogDensity*fogDensity));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec4 colorAlpha;
      varying float edge;
      void main(){
        float core=exp(-edge*edge*52.);
        float halo=exp(-edge*edge*4.);
        gl_FragColor=vec4(mix(colorAlpha.rgb,vec3(1.),.52*core),colorAlpha.a*(core+.46*halo));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  mesh.name='spell ribbons'
  scene.add(mesh)
  let n=0
  function line(a,b,width,color,alpha){
    if(n===max)return
    from.setXYZW(n,a.x,a.y,a.z,width)
    to.setXYZW(n,b.x,b.y,b.z,alpha)
    rgb.setXYZ(n,color.r,color.g,color.b)
    n++
  }
  function flush(){
    mat.uniforms.fogDensity.value=scene.fog?.density||0
    geo.instanceCount=n;mesh.visible=n>0
    if(n)for(const data of [from,to,rgb]){
      data.clearUpdateRanges()
      data.addUpdateRange(0,n*data.itemSize)
      data.needsUpdate=true
    }
    n=0
  }
  return {line,flush}
}

const {sin,cos,PI}=Math,tau=2*PI
const colors=spells.map(s=>new T.Color(s.color))
const gold=new T.Color(0xffda73),white=new T.Color(0xe4fbff),blue=new T.Color(0x639eff)
const red=new T.Color(0xff4430),mint=new T.Color(0x4ae8ba)
const up=new T.Vector3(0,1,0)
const aroundCaster=new Set([2,5,11,20,21,22,23,24])
const atTip=new Set([16,17])

export function spellEffects(scene,sparks){
  const strokes=ribbons(scene)
  const p=new T.Vector3(),q=new T.Vector3(),center=new T.Vector3()
  const facing=new T.Quaternion()
  let origin,rotation,scale,opacity,color
  function point(out,x,y,z){
    return out.set(x,y,z).multiplyScalar(scale).applyQuaternion(rotation).add(origin)
  }
  function line(x,y,z,X,Y,Z,w=.058,c=color,a=1){
    strokes.line(point(p,x,y,z),point(q,X,Y,Z),w*scale,c,opacity*a)
  }
  function mote(x,y,z,w,c=color,a=1){
    sparks.add(point(p,x,y,z),w*scale,c,a*opacity)
  }
  // Draw an arc in the XY plane, tilted about X for halos and shock waves.
  function arc(radius,tilt=0,y=0,z=0,start=0,length=tau,w=.055,c=color,n=28){
    let x=radius*cos(start),v=radius*sin(start)
    const ct=cos(tilt),st=sin(tilt)
    for(let i=1;i<=n;i++){
      const angle=start+length*i/n,X=radius*cos(angle),V=radius*sin(angle)
      line(x,y+v*ct,z+v*st,X,y+V*ct,z+V*st,w,c)
      x=X;v=V
    }
  }
  function helix(count,turns,phase,r,h,along,c=color){
    for(let k=0;k<count;k++){
      let a=phase+k*tau/count
      for(let j=1;j<=24;j++){
        const f=j/24,b=a+tau*turns/24
        const u=(f-1/24)*h,v=f*h
        const x=cos(a)*r,X=cos(b)*r,z=sin(a)*r,Z=sin(b)*r
        if(along)line(x,z,-u,X,Z,-v,.067,c,1-.75*f)
        else line(x,u-h*.5,z,X,v-h*.5,Z,.054,c)
        if(j%6===0)mote(X,along?Z:v-h*.5,along?-v:Z,.19,c)
        a=b
      }
    }
  }
  // Shared spell motifs for launch, travel and impact. Z is the flight axis.
  function draw(id,at,orientation,size,t,u,alpha,flight=false){
    origin=at;rotation=orientation;scale=size;opacity=alpha;color=colors[id]
    const spin=t*5,spread=flight?1:.18+.82*(1-(1-u)**3)
    const r=spread
    switch(id){
      case 0: // Disarming lash
        helix(2,1.15,spin*2,.24*r,flight?3.7:1.35,true,red)
        for(let i=0;i<5;i++){
          const a=i*tau/5+spin
          line(.16*cos(a),.16*sin(a),0,r*cos(a),r*sin(a),-.4,.065,gold)
        }
        break
      case 1: // Stun stars
        for(let i=0;i<5;i++){
          const a=i*tau/5+spin,b=a+2*tau/5
          line(.65*r*cos(a),.65*r*sin(a),0,.65*r*cos(b),.65*r*sin(b),0,.09)
          mote(.84*r*cos(a),.84*r*sin(a),0,.35,gold)
        }
        break
      case 2: // Shield blooming from three intersecting meridians
        for(const tilt of [PI/2,.68,-.68])arc(r,tilt,0,0,spin,tau,.048,color,44)
        arc(r*.98,PI/2,0,0,spin,PI*.75,.09,white)
        break
      case 3: // Tongues of flame
        for(let i=0;i<9;i++){
          const a=i*2.4,g=.62+.28*sin(7*a+spin),x=.46*cos(a),z=.46*sin(a)
          for(let j=0;j<7;j++){
            const f=j/7
            mote(r*(x*(1-f)+.14*sin(spin*3+f*7+a)),r*(g*f-.18),r*z-(flight?f*3:0),
              (.92-.68*f)*g,j<2?gold:j<4?color:red,1-.62*f)
          }
        }
        break
      case 4: // Pressure front
        for(let i=0;i<3;i++)arc((.96-.19*i)*r,0,0,-.52*i,0,tau,.075,i===1?white:color)
        break
      case 5: // Rising double helix of healing sparks
        helix(2,.84,-spin,.57,1.88,false,mint)
        for(let i=0;i<6;i++){
          const a=i*2.4,y=((u+i/6)%1)*1.8-.9,x=.67*cos(a),z=.67*sin(a)
          line(x-.075,y,z,x+.075,y,z,.044)
          line(x,y-.11,z,x,y+.11,z,.044)
          mote(x,y,z,.29,white)
        }
        break
      case 6: // Tapered silver crescent
        for(let i=-14;i<14;i++){
          const f=i/14,g=(i+1)/14
          line(f*r,.63*f*r,-f*f*r,g*r,.63*g*r,-g*g*r,.16*(1-f*f),white)
          if(i%3===0)mote(f*r,.63*f*r,-f*f*r,.28)
        }
        break
      case 7: // Slowing clock
        arc(.8*r)
        for(let i=0;i<12;i++){
          const a=i*tau/12
          line(.62*r*cos(a),.62*r*sin(a),0,.75*r*cos(a),.75*r*sin(a),0,.062)
        }
        line(0,0,0,.54*r*sin(spin),.54*r*cos(spin),0,.065,white)
        line(0,0,0,-.3*r,.14*r,0,.086)
        break
      case 8: // Crossing restraints
        for(const k of [-1,1]){
          arc(.62,k*.79,0,0,spin,tau,.073)
          for(let i=0;i<10;i++){
            const a=i*tau/10+spin
            mote(.62*cos(a),.435*sin(a),k*.44*sin(a),.23,white)
          }
        }
        break
      case 9: // Forked explosive cracks
        for(let i=0;i<8;i++){
          const a=i*2.4+spin*.15,x=cos(a)*r,y=sin(a)*r
          line(0,0,0,x*.55,y*.55,0,.115,gold)
          line(x*.55,y*.55,0,x*.51-y*.2,y*.51+x*.2,-.28,.074,red)
          line(x*.51-y*.2,y*.51+x*.2,-.28,x,y,-.6,.054)
          mote(x,y,-.6,.37)
        }
        break
      case 10: // Shattered facets
        for(let i=0;i<8;i++){
          const a=i*tau/8+spin*.33,x=cos(a)*r,y=sin(a)*r,z=.4*sin(a*3)
          line(.42*x,.42*y,0,x,y,z,.076)
          line(x,y,z,.72*x-.21*y,.72*y+.21*x,0,.045,white)
          line(.72*x-.21*y,.72*y+.21*x,0,.42*x,.42*y,0,.046,blue)
        }
        break
      case 11: // Broken seals
        for(let i=0;i<6;i++){
          const a=i*tau/6+spin*.36
          arc(r,PI/2,.38*cos(a*3),0,a,.74,.07,gold,9)
          line(r*cos(a),0,r*sin(a),1.32*r*cos(a),.2*sin(a*3),1.32*r*sin(a),.047)
        }
        break
      case 12: // Pulling spiral
        for(let k=0;k<3;k++)for(let i=0;i<24;i++){
          const f=i/24,g=(i+1)/24,a=spin+k*tau/3+f*5,b=a+5/24
          const d=flight?1:1-.74*u
          line(d*f*cos(a),d*f*sin(a),-2*f,d*g*cos(b),d*g*sin(b),-2*g,.068)
        }
        break
      case 13: // Levitation
        helix(1,1.6,-spin*1.6,.45,1.8,false)
        for(const x of [-.32,.32]){
          line(x,-.55,0,x,.68,0,.064)
          for(const k of [-1,1])line(x,.68,0,x+.15*k,.48,0,.05,white)
        }
        break
      case 14: // Expanding blast with ground shock wave
        arc(r,PI/2,-.24,0,0,tau,.07,gold,44)
        arc(.72*r,PI/2,-.19,0,0,tau,.045,red)
        arc(.61*r,0,-.18,0,0,PI,.061)
        for(let i=0;i<12;i++)mote(r*cos(i),.18*sin(i*3),r*sin(i),.37)
        break
      case 15: // Arcing water spray
        for(let i=0;i<14;i++){
          const a=2.4*i+spin*.3,f=flight?(t*2+i/14)%1:u
          const d=f*(.55+.45*sin(i)**2),x=cos(a)*d,y=sin(a)*d+f*(1-1.6*f),z=-f*(flight?4:1)
          line(x,y,z,x*.86,y*.86+.12*f,z+.23,.065,i%2?color:white)
          mote(x,y,z,.29)
        }
        break
      case 16: // Light flaring out
        arc(r*.62,.18,0,0,0,tau,.026)
        for(let i=0;i<8;i++){
          const a=i*PI/4+spin*.12,d=r*(i%2?.46:.96)
          line(0,0,0,d*cos(a),d*sin(a),0,.055,i%2?gold:white)
        }
        mote(0,0,0,1.8)
        break
      case 17: // Light imploding
        for(let i=0;i<3;i++)arc((1-u)*(.68-.16*i),i*.94,0,0,-spin,tau,.05,i===1?blue:color)
        break
      case 18: // Branched frost crystals
        for(let i=0;i<6;i++){
          const a=i*PI/3+spin*.12,x=r*cos(a),y=r*sin(a)
          line(0,0,0,x,y,0,.065)
          for(const k of [-.2,.2])line(.56*x,.56*y,0,.74*x-y*k,.74*y+x*k,0,.045,white)
          mote(x,y,0,.25)
        }
        break
      case 19: // Golden orbit around the levitated stone
        for(const k of [-1,1]){
          arc(.78,k*spin,0,0,spin,PI*1.65,.041,gold)
          mote(.78*cos(spin),.78*sin(spin)*cos(spin),k*.78*sin(spin)**2,.45)
        }
        break
      case 20: // Fading cloak
        for(let i=0;i<6;i++){
          const y=1-u*2+.09*i
          arc(.54+.05*sin(i+spin),PI/2,y,0,spin+i,PI*.83,.037,i%2?blue:color)
        }
        break
      case 21: // Speed streaks
        for(const side of [-1,1])for(let i=0;i<4;i++){
          const x=side*(.42+.1*i),y=-.76+.18*i,z=.45-u*(1.55+i*.23)
          line(x,y,z,x,y,z-.76,.062,mint)
          line(x,y,z,x+side*.14,y,z-.24,.046)
          mote(x,y,z,.28)
        }
        break
      case 23: // Sparks rising off the shoulders
        for(let i=0;i<12;i++){
          const a=spin+i*tau/12,y=1.65*u-.74+.13*(i%3)
          const x=.53*r*cos(a),z=.53*r*sin(a)
          line(x,y-.36,z,x,y,z,.041)
          mote(x,y,z,.14,white)
        }
        break
      case 24: // Intersecting protective orbits
        for(let i=0;i<4;i++)arc(.92*r,spin*.48+i*PI/4,0,0,spin+i,1.76*PI,.042)
        break
      case 25: // Constricting coils
        helix(2,2.4,-spin,.47*(1-.5*u),1.25,flight)
        break
      case 26: // Crossing blades
        for(const s of [-1,1]){
          line(-.83*r,s*.69*r,0,.83*r,-s*.69*r,0,.081)
          line(-.63*r,s*.54*r,.04,.57*r,-s*.49*r,.04,.029,white)
          mote(.83*r,-s*.69*r,0,.17)
        }
        break
      case 22: // Rolling smoke curls
        for(let i=0;i<5;i++){
          const a=i*2.4+spin*.25
          arc((.36+i*.1)*r,PI/2+.24*sin(a),u*1.2-.55+i*.08,.42*cos(a),a,PI*1.09,.11,color,16)
        }
        break
    }
  }
  function launch(f,ev,player){
    f.id=ev.kind==='reflect'?2:ev.id
    f.rotation=new T.Quaternion().setFromAxisAngle(up,PI-player.yaw)
    if(f.direct&&aroundCaster.has(f.id)){
      f.anchor='body'
      f.duration=f.id===2?.62:1
    }else if(f.direct&&atTip.has(f.id)){
      f.anchor='tip'
      f.duration=.58
    }else if(ev.kind==='hit'&&[1,7,8,13,18,25].includes(f.id)){
      f.anchor='target'
      f.duration=.86
    }
    f.player=ev.i
  }
  function burst(f,actor){
    const u=f.age/f.duration,alpha=1-u*u
    let size=f.direct?.47:1.14
    center.copy(f.origin)
    if(f.anchor){
      if(!actor.marker.visible)return
      if(f.anchor==='tip'&&actor.w)actor.w.tip.getWorldPosition(center)
      else{
        center.copy(actor.marker.position)
        center.y+=f.id===1?2:1
      }
      size=f.id===2?1.65:f.id===1?.59:1
    }else if(!f.direct&&f.id===14)size=3
    draw(f.id,center,f.rotation,size,f.age,u,alpha)
  }
  function travel(id,g,t){
    facing.copy(g.quaternion)
    draw(id,g.position,facing,id===19?.5:.66,t,0,.91,true)
  }
  return {launch,burst,travel,flush:strokes.flush}
}
