import * as T from 'three'

// Keep the shader light count fixed. Only spend lighting slots on torches and wands
// whose radius reaches the current view, prioritizing active spells.
export function localLights(scene,capacity=5){
  const sources=scene.children.filter(o=>o.isPointLight)
  for(const light of sources)light.removeFromParent()
  const pool=Array.from({length:capacity},()=>{
    const light=new T.PointLight(0xffffff,0)
    scene.add(light)
    return light
  })
  const frustum=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere()
  return camera=>{
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const light of sources){
      sphere.set(light.position,light.distance)
      light.userData.rank=light.intensity&&frustum.intersectsSphere(sphere)
        ? (light.userData.wand?1000:0)+1/(1+light.position.distanceToSquared(camera.position)):0
    }
    sources.sort((a,b)=>b.userData.rank-a.userData.rank)
    for(let i=0;i<capacity;i++){
      const target=pool[i],source=sources[i]
      if(!source?.userData.rank){target.intensity=0;continue}
      target.position.copy(source.position)
      target.color.copy(source.color)
      target.intensity=source.intensity
      target.distance=source.distance
      target.decay=source.decay
    }
  }
}
