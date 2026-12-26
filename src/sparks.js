import * as T from 'three'
import {glow} from './wizard.js'

// All projectiles, impacts and wand trails share one dynamic buffer and draw.
const white=new T.Color(0xffffff)
export function sparks(scene){
  const max=1536
  const buffer=()=>new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage)
  const centers=buffer(),tints=buffer()
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  geo.setAttribute('centerSize',centers)
  geo.setAttribute('tint',tints)
  const sample=glow(0xffffff,1)
  const material=new T.ShaderMaterial({
    uniforms:{halo:{value:sample.material.map},fogDensity:{value:0}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute vec4 centerSize, tint;
      varying vec4 colorAlpha;
      varying vec2 st;
      uniform float fogDensity;
      void main(){
        st=uv;
        colorAlpha=tint;
        vec4 p=viewMatrix*vec4(centerSize.xyz,1.);
        p.xy+=position.xy*centerSize.w;
        colorAlpha.a*=exp(-p.z*p.z*fogDensity*fogDensity);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec4 colorAlpha;
      varying vec2 st;
      uniform sampler2D halo;
      void main(){
        gl_FragColor=colorAlpha*texture2D(halo,st);
        #include <colorspace_fragment>
      }`
  })
  sample.material.dispose()
  const mesh=new T.Mesh(geo,material)
  mesh.frustumCulled=false
  mesh.name='spell sparks'
  scene.add(mesh)
  let count=0
  function add(p,size,color=white,opacity=1){
    if(count>=max)return
    centers.setXYZW(count,p.x,p.y,p.z,size)
    tints.setXYZW(count,color.r,color.g,color.b,opacity)
    count++
  }
  function flush(){
    geo.instanceCount=count
    mesh.visible=count>0
    material.uniforms.fogDensity.value=scene.fog.density
    if(count)for(const attr of [centers,tints]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,count*4)
      attr.needsUpdate=true
    }
    count=0
  }
  return {add,flush}
}
