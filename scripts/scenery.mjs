// Convert CC0 glTF environmental meshes into an indexed static mesh pack.
// For the fir canopies, project each angular sector onto its own axial
// plane. Preserve all original twigs in the depth-tested colour/opacity maps.
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
import sharp from 'sharp'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
const root=process.argv[2]+'/',out='public/scenery/'
mkdirSync(out,{recursive:true})
await simplify.ready
const offsets={},buffers=[]
let offset=0
function mesh(name,model,primitive,budget){
  const pos=model(primitive.attributes.POSITION)
  const nrm=model(primitive.attributes.NORMAL)
  const uv=primitive.attributes.TEXCOORD_0!=null?model(primitive.attributes.TEXCOORD_0):Float32Array.from({length:pos.length*2/3},(_,k)=>k%2?pos[3*((k-1)/2)+1]*.45:Math.atan2(pos[3*k/2],pos[3*k/2+2])/6.283)
  let indices=new Uint32Array(model(primitive.indices))
  if(indices.length>budget*3)indices=simplify.simplify(indices,pos,3,budget*3,.12)[0]
  const [remap,count]=simplify.compactMesh(indices)
  const data=new Float32Array(count*8)
  for(let i=0;i<remap.length;i++){
    const j=remap[i]*8
    if(j>=data.length)continue
    for(let k=0;k<3;k++){
      data[j+k]=pos[i*3+k];data[j+3+k]=nrm[i*3+k]
    }
    data[j+6]=uv[i*2];data[j+7]=1-uv[i*2+1]
  }
  offsets[name]=[offset,count,indices.length]
  buffers.push(Buffer.from(data.buffer),Buffer.from(indices.buffer,indices.byteOffset,indices.byteLength))
  offset+=data.byteLength+indices.byteLength
  console.log(name,indices.length/3,'tris')
}
function gltf(file){
  const doc=JSON.parse(read(root+file+'.gltf'))
  const buf=read(root+file.slice(0,file.lastIndexOf('/')+1)+doc.buffers[0].uri)
  function data(index){
    const a=doc.accessors[index],v=doc.bufferViews[a.bufferView]
    const type={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType]
    return new type(buf.buffer,buf.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*({VEC2:2,VEC3:3,SCALAR:1}[a.type]))
  }
  return {doc,data}
}
for(const [name,id,budget] of [['stone','rock_moss_set_01',930],['plant','fern_02',1200],['sentinel','gothic_statue',2800],['door','large_castle_door',2300],['wall','castle_brick_01'],['slate','roof_slates_02'],['cut','medieval_blocks_05'],['earth','forest_floor']]){
  const dir=root+id+'/textures/'+id
  for(const [suffix,ext] of [['diff',''],['nor_gl','-n']]){
    if(ext&&['plant','earth'].includes(name))continue
    const tex=sharp(dir+'_'+suffix+'_1k.jpg')
    if(name==='plant'){
      const mask=await sharp(root+id+'/alpha.jpg').greyscale().raw().toBuffer()
      tex.joinChannel(mask,{raw:{width:1024,height:1024,channels:1}})
    }
    await tex.resize(['wall','slate','cut','earth'].includes(name)?1024:768).webp({quality:ext?81:86}).toFile(out+name+ext+'.webp')
  }
  if(budget){
    const {doc,data}=gltf(id+'/'+id)
    doc.meshes.forEach((m,i)=>mesh(name+i,data,m.primitives[0],budget))
  }
}
const {doc,data}=gltf('fir')
const dir=root+'fir_tree_01/'
await sharp(dir+'bark_diff.jpg').resize(512).webp({quality:85}).toFile(out+'bark.webp')
const needles=await sharp(dir+'twig_diff.jpg').removeAlpha().raw().toBuffer()
const alpha=await sharp(dir+'twig_alpha.jpg').greyscale().raw().toBuffer()
const W=576,H=1248,views=4
for(const [i,m] of doc.meshes.entries()){
  const trunk=m.primitives.find(p=>[1,4,5].includes(p.material))
  mesh('fir'+i,data,trunk,1300)
  mesh('branch'+i,data,m.primitives.find(p=>p.material===0),1800)
  mesh('dry'+i,data,m.primitives.find(p=>p.material===3),430)
  const top=[19,14.2,14.7][i],width=[7.55,6.65,7.36][i]
  const rgba=Buffer.alloc(W*H*views*4),zbuf=new Float32Array(W*H*views).fill(-100)
  const dirs=Array.from({length:views},(_,j)=>[Math.cos(j*Math.PI/views),Math.sin(j*Math.PI/views)])
  for(const p of m.primitives.filter(p=>[0,2,3].includes(p.material))){
    const twig=p.material===2, pos=data(p.attributes.POSITION), uv=data(p.attributes.TEXCOORD_0),idx=data(p.indices)
    for(let j=0;j<idx.length;j+=3){
      const a=idx[j],b=idx[j+1],c=idx[j+2]
      const x=pos[a*3],z=pos[a*3+2],rad=Math.hypot(x,z)
      const sector=(Math.round(Math.atan2(z,x)*views/Math.PI)+2*views)%views
      const [co,si]=dirs[sector]
      const x0=W/2+(x*co+z*si)*W/width, y0=H*(1-pos[3*a+1]/top)
      const xb=W/2+(pos[3*b]*co+pos[3*b+2]*si)*W/width,yb=H*(1-pos[3*b+1]/top)
      const xc=W/2+(pos[3*c]*co+pos[3*c+2]*si)*W/width,yc=H*(1-pos[3*c+1]/top)
      const bx=xb-x0,by=yb-y0,cx=xc-x0,cy=yc-y0,det=bx*cy-cx*by
      if(Math.abs(det)<.01)continue
      const x1=Math.max(0,Math.floor(Math.min(x0,xb,xc))),x2=Math.min(W-1,Math.max(x0,xb,xc))
      const y1=Math.max(0,Math.floor(Math.min(y0,yb,yc))),y2=Math.min(H-1,Math.max(y0,yb,yc))
      const depth=z*co-x*si
      const shade=.68+.45*Math.min(1,rad/2)+.18*Math.cos(y0*.05+x)
      for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
        const s=((x+.5-x0)*cy-(y+.5-y0)*cx)/det,t=((y+.5-y0)*bx-(x+.5-x0)*by)/det
        if(s<0||t<0||s+t>1)continue
        const index=y*W*views+sector*W+x
        if(zbuf[index]>depth)continue
        const u=Math.floor((uv[2*a]*(1-s-t)+uv[2*b]*s+uv[2*c]*t)*1024)&1023
        const v=Math.floor((uv[2*a+1]*(1-s-t)+uv[2*b+1]*s+uv[2*c+1]*t)*1024)&1023
        const off=v*1024+u
        if(twig&&alpha[off]<74)continue
        zbuf[index]=depth
        for(let l=0;l<3;l++)rgba[4*index+l]=Math.min(255,(twig?needles[off*3+l]:[85,63,46][l])*shade)
        rgba[4*index+3]=255
      }
    }
  }
  await sharp(rgba,{raw:{width:W*views,height:H,channels:4}}).webp({quality:85,alphaQuality:94}).toFile(out+'fir'+i+'.webp')
}
write(out+'landscape.bin',Buffer.concat(buffers))
write('src/landscape.json',JSON.stringify(offsets))
