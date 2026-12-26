import * as T from 'three'

export const detailVersion=2
// Aligned views share one allocation. Only indices change when crossing a distance threshold.
export function decodeDetail(data){
  const [version,n,hi,lo]=new Uint32Array(data,0,4)
  if(version!==detailVersion||!n||16+38*n+2*(hi+lo)!==data.byteLength)throw Error('Invalid character geometry')
  let offset=16
  function read(Type,count,size,normalized=false){
    const array=new Type(data,offset,count*size)
    offset+=array.byteLength
    return new T.BufferAttribute(array,size,normalized)
  }
  const geo=new T.BufferGeometry(),far=new T.BufferGeometry()
  geo.setAttribute('position',read(Float32Array,n,3))
  geo.setAttribute('uv',read(Float32Array,n,2))
  geo.setAttribute('skinIndex',read(Uint8Array,n,4))
  geo.setAttribute('skinWeight',read(Uint16Array,n,4,true))
  geo.setAttribute('normal',read(Int16Array,n,3,true))
  for(const [key,attribute] of Object.entries(geo.attributes))far.setAttribute(key,attribute)
  geo.setIndex(read(Uint16Array,hi,1))
  far.setIndex(read(Uint16Array,lo,1))
  return {geo,far}
}
