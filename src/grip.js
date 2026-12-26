import {modelId} from '../shared/spells.js'
import * as T from 'three'

// Millimetres in the upright meshes. Each scan has different proportions.
// Wrist, scale, height of the separated fingers, then little to index finger
// and thumb. Each digit is measured at two sections [x,z,height, x,z,height].
const hands={
  harry:      [[-520,943,21],0.97,868,[
    [-552,-3,857,-549,3,839],[-562,18,857,-559,25,825],[-573,42,857,-570,53,812],[-574,67,857,-573,72,834],[-526,86,917,-534,103,887]]],
  draco:      [[-486,926,27],0.98,894,[
    [-487,-10,887,-482,-6,851],[-503,12,887,-498,18,834],[-512,39,887,-509,47,827],[-514,68,887,-511,76,844],[-450,85,931,-464,95,901]]],
  hermione:   [[-441,1002,21],0.93,916,[
    [-502,-1,916,-507,2,876],[-508,18,916,-520,24,851],[-510,41,916,-522,44,849],[-507,64,916,-519,68,862],[-461,80,936,-475,85,901]]],
  dumbledore: [[-470,940,52],1.15,829,[
    [-512,33,823,-518,44,757],[-534,58,823,-547,81,748],[-554,82,823,-566,104,750],[-570,107,823,-581,123,778],[-501,130,884,-519,152,846]]],
  minerva:    [[-431,840,58],1,783,[
    [-458,23,776,-458,27,743],[-473,45,776,-473,54,728],[-485,72,776,-489,85,724],[-494,107,776,-498,119,748],[-432,123,806,-436,131,789]]],
  hagrid:     [[-443,961,76],1.12,864,[
    [-486,76,860,-493,86,838],[-498,104,860,-502,115,824],[-501,134,860,-506,144,825],[-499,163,870,-502,170,846],[-425,147,948,-430,168,918]]],
  snape:      [[-416,996,60],1.05,865,[
    [-425,83,862,-427,104,816],[-449,87,862,-458,117,801],[-472,94,862,-483,125,802],[-492,104,872,-507,132,817],[-492,135,922,-503,145,907]]],
  sirius:     [[-501,970,58],.97,875,[
    [-537,38,872,-541,48,833],[-548,59,872,-553,73,814],[-556,83,872,-558,98,810],[-556,108,872,-557,119,823],[-507,124,912,-521,135,879]]],
  voldemort:[[-568,1060,205],1.05,990,[
    [-617,173,990,-619,174,932],[-625,198,990,-629,210,916],[-632,226,990,-643,240,913],[-627,256,990,-637,269,934],[-549,258,1030,-549,281,979]]],
  lupin:      [[-371,919,55],1,831,[
    [-398,36,828,-404,43,789],[-414,59,828,-429,78,770],[-425,85,828,-441,108,764],[-429,114,828,-439,129,780],[-386,133,878,-397,152,846]]],
  lucius:     [[-469,996,75],.99,927,[
    [-513,53,924,-517,56,887],[-529,74,924,-541,80,877],[-537,102,924,-554,111,869],[-533,130,924,-548,139,879],[-473,139,954,-481,153,918]]],
  arthur:     [[-373,930,37],1.11,850,[
    [-401,7,850,-392,12,792],[-413,34,850,-406,45,774],[-416,62,850,-408,74,769],[-410,91,850,-401,100,789],[-361,94,890,-370,110,846]]],
  ron:        [[-516,959,47],1.01,862,[
    [-575,27,865,-580,28,826],[-582,53,865,-590,58,806],[-584,80,865,-596,89,799],[-579,107,865,-590,118,809],[-522,120,885,-530,129,854]]],
  umbridge:   [[-363,883,40],0.92,840,[
    [-396,13,840,-414,21,813],[-409,36,840,-447,44,791],[-415,60,840,-450,64,788],[-414,83,840,-446,88,803],[-354,103,863,-366,116,843]]],
  bellatrix:  [[-365,974,36],0.94,870,[
    [-381,35,867,-382,53,835],[-402,36,867,-407,65,812],[-426,43,867,-430,72,815],[-450,55,867,-452,70,835],[-441,94,907,-450,100,891]]],
  trelawney:  [[-473,1010,38],.95,913,[
    [-496,47,916,-522,69,868],[-519,53,916,-548,83,847],[-542,61,916,-567,88,845],[-565,69,916,-587,84,866],[-563,86,974,-592,96,954]]],
  luna:       [[-399,985,28],.87,890,[
    [-437,-2,889,-442,-2,865],[-449,19,889,-457,21,839],[-455,41,889,-465,44,834],[-458,64,889,-472,68,844],[-407,85,939,-418,99,896]]],
  molly:      [[-416,948,39],1.04,830,[
    [-469,29,820,-475,35,789],[-479,53,820,-488,62,769],[-483,79,820,-492,91,761],[-481,106,820,-491,116,771],[-437,127,870,-449,144,840]]],
  moody:      [[-479,980,76],1.16,893,[
    [-525,53,895,-534,57,843],[-536,81,895,-550,95,822],[-539,110,895,-557,132,821],[-534,141,895,-547,161,838],[-471,162,925,-471,180,905]]],
  cedric:     [[-451,965,20],1,872,[
    [-484,-3,865,-483,0,841],[-496,18,865,-493,20,821],[-503,40,865,-500,42,813],[-506,63,865,-497,63,826],[-448,71,925,-460,82,887]]],
  slughorn:   [[-470,955,63],1.13,880,[
    [-511,43,880,-527,52,820],[-520,70,880,-530,87,802],[-518,97,880,-526,117,800],[-512,126,880,-523,143,815],[-469,150,910,-477,159,891]]],
  tonks:      [[-344,952,51],0.99,868,[
    [-406,39,865,-416,42,835],[-418,62,865,-436,70,818],[-422,89,865,-443,101,812],[-419,117,865,-441,126,831],[-339,126,895,-344,144,865]]],
  fred:       [[-438,925,27],1,846,[
    [-436,28,845,-447,45,805],[-460,29,845,-475,54,783],[-483,41,845,-496,64,781],[-505,56,845,-511,70,801],[-496,74,912,-511,82,891]]],
  ginny:      [[-441,945,33],0.91,882,[
    [-480,6,887,-492,12,844],[-484,28,887,-505,37,815],[-485,50,887,-505,61,813],[-478,74,887,-498,82,825],[-438,85,904,-445,91,881]]],
  riddle:     [[-440,946,29],1,842,[
    [-472,-1,827,-470,2,807],[-480,20,827,-480,26,781],[-484,45,827,-486,52,771],[-484,73,827,-485,75,791],[-447,94,887,-457,100,855]]],
}

const v=(...p)=>new T.Vector3(...p)
const {lerp,clamp,smoothstep}=T.MathUtils
const up=v(0,0,1)
const origin=v(19,26,74)
export function gripFrame(name,elbow){
  const [w,s]=hands[modelId(name)]
  const wrist=v(...w).multiplyScalar(.001)
  const forward=wrist.clone().sub(elbow).normalize()
  const across=v().crossVectors(up,forward).normalize()
  const normal=v().crossVectors(forward,across)
  const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across,normal,forward))
    .multiply(new T.Quaternion().setFromAxisAngle(v(1,0,0),.34))
  const offset=origin.clone().multiplyScalar(.001*s).applyQuaternion(rotation)
  return {wrist,rotation,offset}
}

function section([x,z,y,tx,tz,ty],height){
  const t=clamp((y-height)/(y-ty),-.38,1)
  return [lerp(x,tx,t),lerp(z,tz,t)]
}

// Map the actual textured vertices of the open hand onto a cylindrical grasp.
// +Y points up the wand. +Z runs from the wrist to the knuckles.
function curl(p,name){
  const [[wx,wy,wz],s,h,digits]=hands[modelId(name)]
  // Rotate forward-facing palms into the same local frame as the other scans.
  const front=['trelawney','snape','fred','bellatrix'].includes(modelId(name))
  const align=([x,z])=>front?[wx+z-wz,wz-x+wx]:[x,z]
  const [x,z]=align([p.x,p.z]),y=p.y
  const row=digits.map(d=>align(section(d,y)))
  const start=h+Math.min(32*s,(wy-h)*.35)
  const t=clamp((wy-y)/(wy-start),0,1)
  const center=lerp(wz,(row[1][1]+row[2][1])/2,t)
  const breadth=lerp(73*s,(row[3][1]-row[0][1])*4/3,t)
  const side=(z-center)/breadth
  const f=clamp(side*4+1.5,0,3)
  const a=Math.floor(f),b=Math.ceil(f)
  const xf=lerp(row[a][0],row[b][0],f-a)
  const dx=(x-lerp(wx,xf,t))/s
  const thumb=digits[4]
  const [tx,tz]=row[4]
  const nearThumb=Math.hypot(x-tx,z-tz)/s
  // On a rotated palm the base of the index finger is also far from the
  // knuckle plane. Only the measured thumb should cross to the other side.
  const acrossPalm=name==='dumbledore'||front?0:smoothstep(dx,13,31)*smoothstep(side,.02,.38)
  const weight=smoothstep((wy-y)/(wy-thumb[2]),.25,1)*Math.max(1-smoothstep(nearThumb,16,32),acrossPalm)
  // Bring the splayed fingertips together while retaining the original webbing.
  let finger=0
  for(let j=1;j<4;j++)if(z>(row[j-1][1]+row[j][1])/2)finger=j
  const [cx,cz]=row[finger]
  const closed=smoothstep(start-y,0,start-h)
  const pad=lerp(dx,(x-cx)/s,closed)
  const size=name==='lucius'?1.1:1
  const spread=finger===0?1.16:finger===3?1.1:1.04
  const width=lerp(side*79,[-27,-10,9,28][finger]+(z-cz)/s*size*spread,closed)
  const end=lerp(lerp(digits[a][5],digits[b][5],f-a),digits[finger][5],closed)
  const angle=clamp((start-y)/(start-end),0,1.05)*lerp(3.86,4.2,Math.min(1,lerp(f,finger,closed)))
  const r=Math.max(14.8,24-pad*lerp(1,1.16*size,closed))
  const target=v(-Math.cos(angle)*r,width,Math.sin(angle)*r)
  if(y>start){
    target.z=-74*(1-t)
    target.y-=26*(1-t)
    target.x+=5*(1-t)
  }
  if(weight){
    const u=clamp((thumb[2]-y)/(thumb[2]-thumb[5]),-.62,1.05)
    const across=(z-tz)/s
    const pad=v(30+7*u+(x-tx)/s,34-21*u+.78*across,-12+23*u+.72*across)
    target.lerp(pad,weight)
  }
  const radius=Math.hypot(target.x,target.z)
  if(radius<15.2){target.x*=15.2/radius;target.z*=15.2/radius}
  return target.multiplyScalar(s)
}

// Flood from a fingertip below the cuff. A radius alone will also pick up
// loose sleeves, especially the long ones that hang alongside the fingers.
function isolate(geo,name){
  const [[wx,limit],,h,digits]=hands[modelId(name)]
  const {position}=geo.attributes
  const nodes=new Map(),vertices=[]
  let seed,best=Infinity
  const [fx,fz,fy]=digits[2]
  for(let i=0;i<position.count;i++){
    const x=position.getX(i)*1000,y=position.getY(i)*1000
    if(x>wx+150||y>limit||y<h-150)continue
    const z=position.getZ(i)*1000
    const key=[x,y,z].map(n=>n.toFixed(2)).join()
    if(!nodes.has(key))nodes.set(key,{indices:[],neighbors:[],sum:v()})
    const node=nodes.get(key)
    vertices[i]=node
    node.indices.push(i)
    const dist=(x-fx)**2+(y-fy)**2+(z-fz)**2
    if(dist<best){best=dist;seed=node}
  }
  const idx=geo.index.array
  for(let i=0;i<idx.length;i+=3){
    for(let j=0;j<3;j++){
      const a=vertices[idx[i+j]],b=vertices[idx[i+(j+1)%3]]
      if(a&&b){a.neighbors.push(b);b.neighbors.push(a)}
    }
  }
  const group=new Set([seed])
  for(const node of group)for(const n of node.neighbors)group.add(n)
  return {group,vertices,limit}
}

// Relax sharp folds introduced by bending the low-poly fingers. Test whole
// edges against the cylinder, as a chord can still cut through the handle
// even when both endpoints are outside it.
function fitSurface(group,radius){
  for(let pass=0;pass<4;pass++){
    for(const node of group){
      const mean=v()
      for(const n of node.neighbors)mean.add(n.point)
      node.next=node.point.clone().lerp(mean.divideScalar(node.neighbors.length),.42*node.weight)
    }
    for(const node of group)node.point=node.next
  }
  for(const node of group){
    const p=node.point
    const l=Math.hypot(p.x,p.z)
    if(l<radius){p.x*=radius/l;p.z*=radius/l}
  }
  for(const {point:a,neighbors} of group)for(const {point:b} of neighbors){
    const dx=b.x-a.x,dz=b.z-a.z
    const t=clamp(-(a.x*dx+a.z*dz)/(dx*dx+dz*dz||1),0,1)
    const x=a.x+t*dx,z=a.z+t*dz
    const d=Math.hypot(x,z)
    if(d>=radius)continue
    for(const p of [a,b]){
      p.x+=x*(radius/d-1)
      p.z+=z*(radius/d-1)
    }
  }
}

export function closeGrip(geo,name,frame){
  const {position,normal,skinIndex,skinWeight}=geo.attributes
  const [,s]=hands[modelId(name)]
  const {group,vertices,limit}=isolate(geo,name)
  // Fingers are rigidly attached to the wrist. The cuff follows the forearm.
  const inv=frame.rotation.clone().invert()
  const center=frame.offset.clone().add(frame.wrist).multiplyScalar(1000)
  for(const node of group){
    const p=v().fromBufferAttribute(position,node.indices[0]).multiplyScalar(1000)
    const extent=(limit-p.y)/s
    node.weight=smoothstep(extent,0,24)
    const dst=curl(p,name)
    node.point=p.sub(center).applyQuaternion(inv).lerp(dst,node.weight)
  }
  fitSurface(group,gripRadius(name)*1000+.12)
  for(const {point,weight,indices} of group){
    // The inside edge of a bulky cuff can also touch the handle.
    const wristWeight=Math.max(weight,1-smoothstep(Math.hypot(point.x,point.z)/s,17.6,24))
    const p=point.applyQuaternion(frame.rotation).add(center).multiplyScalar(.001)
    for(const i of indices){
      skinIndex.setXYZW(i,5,4,0,0)
      skinWeight.setXYZW(i,wristWeight,1-wristWeight,0,0)
      position.setXYZ(i,p.x,p.y,p.z)
    }
  }
  // Accumulate in full precision and share normals across texture seams.
  const a=v(),b=v(),c=v(),idx=geo.index.array
  for(let i=0;i<idx.length;i+=3){
    const j=idx[i],k=idx[i+1],l=idx[i+2]
    if(!vertices[j]&&!vertices[k]&&!vertices[l])continue
    a.fromBufferAttribute(position,j)
    b.fromBufferAttribute(position,k).sub(a)
    c.fromBufferAttribute(position,l).sub(a)
    b.cross(c)
    for(const index of [j,k,l])vertices[index]?.sum.add(b)
  }
  for(const node of group){
    const n=node.sum.normalize()
    for(const i of node.indices)normal.setXYZ(i,n.x,n.y,n.z)
  }
}
export const gripRadius=name=>.014*hands[modelId(name)][1]
