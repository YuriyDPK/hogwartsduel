import * as T from 'three'

// Partition each material batch once, retaining a single draw per geometry.
// Repack the visible ranges only on a cell transition. All transforms are in world space.
export function visibility(){
  const batches=[]
  const frustum=new T.Frustum(),vp=new T.Matrix4(),previous=new T.Matrix4()
  const box=new T.Box3(),extent=new T.Vector3(),eye=new T.Vector3()
  const hall=new T.Box3(new T.Vector3(-13,-1,-165),new T.Vector3(13,17,-124))
  const portal=new T.Box3(new T.Vector3(-4,-.5,-128),new T.Vector3(4,7,-126))
  let dirty=true,lastBake=false
  function register(parent,shape,mat,matrices,name='',limit=Infinity,from=0){
    if(!matrices.length)return
    if(!shape.boundingBox)shape.computeBoundingBox()
    const regions=new Map()
    for(const matrix of matrices){
      const e=matrix.elements
      box.copy(shape.boundingBox).applyMatrix4(matrix)
      box.getSize(extent)
      let range=limit
      if(!name){
        const size=Math.max(extent.x,extent.y,extent.z)
        if(size<.66)range=Math.min(range,45)
        else if(size<1.38&&shape.type!=='PlaneGeometry')range=Math.min(range,88)
      }
      const key=[Math.floor(e[12]/12),Math.floor(e[13]/14),Math.floor(e[14]/12),range].join('/')
      if(!regions.has(key))regions.set(key,{bounds:new T.Box3(),items:[],range,from})
      const region=regions.get(key)
      region.bounds.union(box)
      region.items.push(matrix)
    }
    const cells=[...regions.values()]
    for(const cell of cells){
      cell.data=new Float32Array(cell.items.length*16)
      cell.items.forEach((m,i)=>m.toArray(cell.data,i*16))
      cell.items=null
      cell.bounds.expandByScalar(.35)
      cell.inside=cell.bounds.intersectsBox(hall)
      cell.academy=cell.bounds.max.x< -220
    }
    const mesh=new T.InstancedMesh(shape,mat,matrices.length)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    mesh.matrixAutoUpdate=false
    mesh.name=name
    mesh.visible=false
    parent.add(mesh)
    batches.push({mesh,cells})
    dirty=true
  }
  function update(camera,baking=false){
    if(!baking){
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      if(!dirty&&!lastBake&&previous.equals(vp))return
      previous.copy(vp)
      frustum.setFromProjectionMatrix(vp)
      eye.setFromMatrixPosition(camera.matrixWorld)
    }
    dirty=false
    lastBake=baking
    const indoor=!baking&&Math.abs(eye.x)<7.2&&eye.y<13.7&&eye.z< -128&&eye.z> -163.5&&!frustum.intersectsBox(portal)
    for(const {mesh,cells} of batches){
      let changed=false
      for(const cell of cells){
        let enabled=baking?!cell.from&&!cell.academy:cell.academy===(eye.x< -220)&&(!cell.academy||cell.bounds.min.y<eye.y+10&&cell.bounds.max.y>eye.y-8)&&(!indoor||cell.inside)&&frustum.intersectsBox(cell.bounds)
        if(enabled&&!baking&&(cell.range!==Infinity||cell.from)){
          const d=cell.bounds.distanceToPoint(eye)
          enabled=d<cell.range&&d>=cell.from
        }
        if(enabled!==cell.enabled){changed=true;cell.enabled=enabled}
      }
      if(!changed)continue
      let length=0
      for(const cell of cells)if(cell.enabled){
        mesh.instanceMatrix.array.set(cell.data,length)
        length+=cell.data.length
      }
      mesh.visible=length>0
      mesh.count=length/16
      if(length){
        mesh.instanceMatrix.clearUpdateRanges()
        mesh.instanceMatrix.addUpdateRange(0,length)
        mesh.instanceMatrix.needsUpdate=true
      }
    }
  }
  return {register,update}
}

// A single camera-facing draw for the fixed flames and floating candles.
export function joinHalos(scene){
  const sprites=scene.children.filter(o=>o.isSprite)
  if(!sprites.length)return
  const mat=new T.MeshBasicMaterial({map:sprites[0].material.map,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,fog:false})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
      mvPosition.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
      gl_Position=projectionMatrix*mvPosition;
    `)
  }
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),mat,sprites.length)
  mesh.name='flames'
  const color=new T.Color()
  sprites.forEach((s,i)=>{
    s.updateMatrix()
    mesh.setMatrixAt(i,s.matrix)
    mesh.setColorAt(i,color.copy(s.material.color).multiplyScalar(s.material.opacity))
    s.removeFromParent()
    s.material.dispose()
  })
  scene.add(mesh)
}
