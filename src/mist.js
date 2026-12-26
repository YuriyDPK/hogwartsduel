import * as T from 'three'
import {smokeRadius} from '../shared/duel.js'

// Translucent, turbulent slices sample different depths of a single cloud.
function vapor(){
  const m=new T.ShaderMaterial({
    uniforms:{age:{value:0},strength:{value:1}},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
    varying vec2 st;
    varying float layer;
    attribute float depth;
    void main(){
      st=uv*2.-1.;layer=depth;
      vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
      float radius=length(modelViewMatrix[0].xyz);
      eye.xyz+=position*radius;
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader:`
    uniform float age;uniform float strength;
    varying vec2 st;
    varying float layer;
    float h(vec2 p){return fract(sin(dot(p,vec2(23.23,74.77)))*41712.129);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
    }
    void main(){
      float r=dot(st,st)+layer*layer*.8;
      if(r>=1.)discard;
      vec2 u=st*2.7+vec2(layer*7.1,layer*4.1-age*.49);
      u+=vec2(noise(u+age*.16),noise(u-.2*age));
      float n=.5*noise(u)+.27*noise(u*2.3)+.15*noise(u*5.)+.08*noise(u*10.);
      vec3 color=mix(vec3(.09,.13,.2),vec3(.69,.78,.9),clamp(.65*n+.23*st.y+.11,0.,1.));
      float a=(1.-smoothstep(.15,.83+.17*n,r))*(.36+.65*n)*strength;
      gl_FragColor=vec4(color,a);
    }`
  })
  m.forceSinglePass=true
  const p=[],uv=[],depth=[]
  for(let i=0;i<9;i++){
    const d=(i-4)/5
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      p.push(x*1.25,y*.85,d);uv.push(x*.5+.5,y*.5+.5);depth.push(d)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('depth',new T.Float32BufferAttribute(depth,1))
  const cloud=new T.Mesh(geo,m)
  cloud.frustumCulled=false
  return cloud
}
export class Mist{
  constructor(scene){
    this.scene=scene;this.clouds=new Map()
    this.veil=document.createElement('div')
    this.veil.className='mist-veil'
    document.querySelector('#interface').prepend(this.veil)
  }
  update(smoke,p){
    let inside=0
    for(const [i,obj] of this.clouds)if(!smoke.some(s=>s.index===i)){
      this.scene.remove(obj);obj.geometry.dispose();obj.material.dispose();this.clouds.delete(i)
    }
    for(const s of smoke){
      if(!this.clouds.has(s.index)){
        const obj=vapor()
        this.clouds.set(s.index,obj);this.scene.add(obj)
      }
      const obj=this.clouds.get(s.index),r=smokeRadius(s)
      obj.position.set(s.x,1.3+s.y,s.z);obj.scale.setScalar(r)
      obj.material.uniforms.age.value=6-s.life
      obj.material.uniforms.strength.value=Math.min(1,s.life*2)
      inside=Math.max(inside,T.MathUtils.smoothstep(r-Math.hypot(s.x-p.x,s.z-p.z,1.4*(s.y-p.y)),0,1.8))
    }
    this.veil.style.opacity=String(inside*.69)
  }
}
