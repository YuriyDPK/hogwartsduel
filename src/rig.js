import {modelId} from '../shared/spells.js'
import * as T from 'three'
import {closeGrip,gripFrame} from './grip.js'

// Landmarks in the supplied upright meshes: shoulder, elbow, palm, collar,
// sleeve/torso boundary, lower edge of the robe, and the ankle line.
const landmarks={
  harry:      [[.215,1.382,-.007],[.349,1.136,-.015],[.553,.915,.021],1.5,.213,.28,.237,.126],
  draco:      [[.18,1.492,-.015],[.312,1.217,-.03],[.494,.937,.028],1.581,.19,.2,.236,.156],
  hermione:   [[.178,1.455,-.037],[.319,1.217,-.037],[.483,.954,.032],1.545,.183,.25,.244,.052],
  hagrid:     [[.242,1.446,-.037],[.348,1.209,-.007],[.49,.904,.1],1.525,.272,.261,.323,.217],
  snape:      [[.186,1.492,-.037],[.304,1.217,-.045],[.466,.919,.08],1.581,.198,.23,.186,.1],
  sirius:     [[.208,1.492,-.045],[.334,1.232,-.045],[.538,.901,.063],1.569,.207,.28,.631,.128],
  minerva:    [[.178,1.341,-.037],[.275,1.061,-.022],[.469,.805,.054],1.43,.184,.22,.078,.186],
  dumbledore: [[.215,1.432,-.022],[.319,1.195,-.022],[.523,.864,.062],1.531,.208,.254,.123,.132],
  voldemort:  [[.209,1.47,.101],[.41,1.218,.135],[.608,.98,.219],1.595,.231,.213,0,.142],
  lupin:      [[.193,1.499,-.067],[.275,1.21,-.059],[.408,.856,.063],1.581,.189,.186,.75,.098],
  lucius:     [[.215,1.484,-.03],[.319,1.247,-.022],[.508,.957,.087],1.566,.209,.27,.603,.081],
  arthur:     [[.193,1.462,-.052],[.275,1.232,-.059],[.397,.894,.039],1.566,.199,.22,.765,.141],
  ron:        [[.193,1.477,-.03],[.327,1.202,-.03],[.561,.89,.06],1.565,.193,.18,.269,.154],
  umbridge:   [[.187,1.4,-.037],[.26,1.158,-.03],[.393,.866,.042],1.507,.179,.18,.44,.055],
  bellatrix:  [[.171,1.44,-.007],[.26,1.18,0],[.41,.905,.041],1.536,.178,.18,.135,.057],
  trelawney:  [[.195,1.442,-.007],[.327,1.195,-.007],[.51,.946,.05],1.565,.211,.28,.342,.065],
  luna:       [[.176,1.459,-.015],[.278,1.213,-.007],[.43,.93,.03],1.565,.188,.18,.346,.062],
  molly:      [[.2,1.441,-.03],[.289,1.202,-.015],[.459,.865,.06],1.553,.189,.25,.256,.077],
  moody:      [[.208,1.477,-.022],[.334,1.217,-.03],[.515,.922,.093],1.559,.225,.25,.238,.174],
  cedric:     [[.186,1.45,-.022],[.312,1.195,-.03],[.491,.905,.025],1.551,.195,.21,.29,.141],
  slughorn:   [[.211,1.492,-.052],[.341,1.21,-.03],[.512,.911,.084],1.59,.217,.27,.52,.119],
  tonks:      [[.156,1.455,-.037],[.237,1.21,-.03],[.389,.907,.069],1.536,.166,.19,.74,.223],
  fred:       [[.215,1.484,-.022],[.297,1.202,-.03],[.466,.878,.028],1.566,.207,.18,.265,.163],
  ginny:      [[.171,1.455,-.03],[.312,1.202,-.022],[.468,.922,.042],1.551,.18,.22,.265,.054],
  riddle:     [[.2,1.492,-.007],[.312,1.187,-.007],[.473,.886,.032],1.573,.194,.2,.289,.126],
}
export const longSleeves=name=>name==='voldemort'||name==='dumbledore'
export function rig(id){
  const name=modelId(id)
  const [shoulder,elbow,hand,neck,width,slope,hem,leg]=landmarks[name]
  const z=name==='voldemort'?.12:0
  const hips=name==='minerva'?.86:name==='hagrid'?.89:.94
  const grip=gripFrame(name,new T.Vector3(-elbow[0],elbow[1],elbow[2]))
  return {shoulder,elbow,hand,neck,width,slope,hem,leg,z,hips,grip}
}
const clamp=T.MathUtils.clamp
const sm=(low,high,x)=>T.MathUtils.smoothstep(x,low,high)
// Height up to which each pair of trouser legs is separate from the coat.
const legSeams={
  hermione:.53,cedric:.31,slughorn:.535,snape:.397,fred:.26,ginny:.53,bellatrix:.133,draco:.31,harry:.66,umbridge:.31,riddle:.66,
  lucius:.71,trelawney:.36,luna:.685,ron:.40,hagrid:.36,sirius:.69,molly:.273,moody:.68}
// The lower sleeve is a separate surface until the fabric meets the torso.
const armSeams={
  cedric:1.13,slughorn:1.21,tonks:1.27,arthur:1.25,fred:1.055,ginny:1.15,bellatrix:1.27,draco:1.05,harry:1.07,umbridge:1.11,riddle:1.07,
  lucius:1.25,trelawney:1.19,luna:1.29,ron:1.15,lupin:1.33,hagrid:1.31,dumbledore:1.23,sirius:1.27,molly:1.23,moody:1.19}
// Flood the welded mesh up to the seam, separating overlapping pieces of fabric.
function belowSeam(points,edges,height,seed){
  const found=new Set()
  points.forEach(([a,y],i)=>{if(y<height&&seed(a,y))found.add(i)})
  for(const i of found)for(const j of edges[i])if(points[j][1]<height)found.add(j)
  return found
}

export function bindWeights(geo,name){
  const {shoulder,elbow,hand,neck,width,slope,hem,leg,z:mid,hips,grip:frame}=rig(name)
  const pos=geo.attributes.position
  const indices=[], weights=[]
  const long=longSleeves(name),flowing=long||['minerva','hermione','snape','molly','trelawney','ron','moody'].includes(name)
  const points=[],legSeam=legSeams[name]
  // Smooth assignments across neighboring vertices, including UV seams.
  const labels=[],unique=new Map(),edges=[],mapping=[]
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i)-mid, a=Math.abs(x)
    const key=[x,y,z].map(v=>Math.round(v*100000)).join('/')
    if(unique.has(key)){mapping.push(unique.get(key));continue}
    const id=unique.size
    unique.set(key,id);mapping.push(id);edges.push(new Set())
    points.push([a,y,Number(x>0),z])
  }
  const tris=geo.index.array
  for(let k=0;k<tris.length;k+=3)for(let j=0;j<3;j++){
    const a=mapping[tris[k+j]],b=mapping[tris[k+(j+1)%3]]
    edges[a].add(b);edges[b].add(a)
  }
  const armSeam=armSeams[name]
  const sleeves=armSeam&&belowSeam(points,edges,armSeam,(a,y)=>a>elbow[0]+.055&&y>hand[1]-.08)
  const legs=legSeam&&belowSeam(points,edges,legSeam,(_,y)=>y<.08)
  for(const [id,[a,y,side,z]] of points.entries()){
    const arm=3+side*3,thigh=9+side*2
    const seam=shoulder[1]-.175
    const cut=width+slope*Math.max(0,seam-y)-.1*Math.max(0,y-seam)
    const sleeveBottom=flowing?(name==='voldemort'?.59:.61):hand[1]-.146
    const sleeve=y<armSeam?Number(sleeves.has(id)):
      sm(cut-.011,cut+.014,a)*(1-sm(shoulder[1]-.021,shoulder[1]+.09,y))*sm(sleeveBottom-.02,sleeveBottom+.048,y)
    const w=Array(long?20:16).fill(0)
    if(sleeve>0){
      const fore=sm(-.076,.084,(a-elbow[0])*.78+(elbow[1]-y)*.58)
      const grip=side*sm(hand[0]-.065,hand[0]-.022,a)*sm(-.14,-.024,hand[1]-y)
      w[1]=1-sleeve;w[arm]=sleeve*(1-fore)
      w[arm+1]=sleeve*fore*(1-grip);w[arm+2]=sleeve*fore*grip
    }else if(y>neck-.062){
      const head=sm(neck-.06,neck+.058,y)
      w[1]=1-head;w[2]=head
    }else if(y>hips+.1)w[1]=1
    else{
      const spine=sm(hips-.11,hips+.1,y)
      const limb=1-sm(hips-.12,hips+.06,y)
      const shin=1-sm(hips*.43,hips*.602,y)
      const ankle=1-sm(.092,.17,y)
      const edge=sm(leg+.058,leg+.114,a)
      const back=1-sm(-.141,-.07,z)
      const center=1-sm(.004,leg*.8,a)
      // Long closed skirts move with both thighs without splitting in the middle.
      const drape=flowing?.74:0
      const cloth=sm(hem-.016,hem+.048,y)*Math.max(edge,back,center,drape)
      const fabric=legSeam?(legs.has(id)?sm(legSeam*.62,legSeam,y):1):long?1:cloth
      w[0]=(1-spine)*(1-limb);w[1]=spine
      const part=(1-spine)*limb
      w[13]=fabric*part
      w[thigh]=(1-shin)*(1-fabric)*part
      w[thigh+1]=shin*(1-ankle)*(1-fabric)*part
      w[14+side]=ankle*(1-fabric)*part
      if(name==='trelawney'||name==='molly'||name==='hagrid'){
        // Keep the side of a closed skirt with its calf, feathering the
        // motion toward the middle and the waistband.
        const follow=.6*(1-sm(hem,hem+.32,y))*sm(.003,leg,a)*w[13]
        w[13]-=follow
        w[thigh+1]+=follow
      }
    }
    labels.push(w)
  }
  if(long){
    // Below the waist Dumbledore's boots are separate shells inside his robe.
    // Voldemort's sleeves are detached from his skirt up to the underarm.
    const boots=name==='dumbledore'?belowSeam(points,edges,.126,(_,y)=>y<.05):new Set()
    const flaps=sleeves||belowSeam(points,edges,1.14,(a,y)=>a>.48&&y>.96)
    for(const [i,[a,y,side]] of points.entries()){
      const w=labels[i]
      if(boots.has(i)){
        const join=sm(.073,.126,y)
        w.fill(0)
        w[14+side]=1-join
        w[13]=join
        continue
      }
      if(y>elbow[1]+.14)continue
      const arm=3+3*side,hang=16+2*side
      const t=clamp((a-elbow[0])/(hand[0]-elbow[0]),0,1)
      const depth=elbow[1]+(hand[1]-elbow[1])*t-y
      const free=sm(.07,.22,depth)
      const influence=1-sm(elbow[1]-.06,elbow[1]+.14,y)
      // Blend the sewn-in folds across the entire seam, not just its edge.
      const sleeve=y<1.14?Number(flaps.has(i)):
        sm(width-.025,width+.125,a)*sm(.605,.84,y)
      const fore=sm(elbow[0]-.065,elbow[0]+.07,a)
      const next=Array(20).fill(0)
      const spine=sm(hips-.11,hips+.1,y)
      next[13]=(1-sleeve)*(1-spine)
      next[1]=(1-sleeve)*spine
      next[arm]=sleeve*(1-fore)*(1-free)
      next[arm+1]=sleeve*fore*(1-free)
      next[hang]=sleeve*free*(1-t)
      next[hang+1]=sleeve*free*t
      labels[i]=w.map((value,k)=>value*(1-influence)+next[k]*influence)
    }
  }
  let values=labels
  for(let iter=0;iter<3;iter++){
    values=values.map((row,i)=>{
      const result=row.slice()
      for(const other of edges[i])for(let b=0;b<row.length;b++)result[b]+=values[other][b]
      return result.map((n,k)=>.25*row[k]+.75*n/(1+edges[i].size))
    })
  }
  for(let vertex=0;vertex<mapping.length;vertex++){
    const id=mapping[vertex]
    let row=values[id]
    // Distal hands can hang below the waist in the source meshes. Never blend
    // those vertices into the torso or legs when the forearm is raised.
    const px=pos.getX(vertex),py=pos.getY(vertex),distance=Math.abs(px)
    if(name==='dumbledore'&&py<.073){row.fill(0);row[px<0?14:15]=1}
    const distal=sm(hand[0]-.14,hand[0]-.075,distance)*(1-sm(hand[1]+.12,hand[1]+.22,py))
    if(py>hand[1]-.28&&distal>0&&(!long||py>hand[1]-.12)&&(!sleeves||py>=armSeam||sleeves.has(id))){
      row=row.map(w=>w*(1-distal))
      row[px<0?4:8]+=distal
    }
    // Keep facial features and separate eye/glasses surfaces rigid when the head turns.
    if(name!=='voldemort'&&py>=neck+.06){
      row.fill(0);row[2]=1
    }
    const ids=row.map((_,k)=>k).sort((a,b)=>row[b]-row[a]).slice(0,4)
    const total=ids.reduce((sum,k)=>sum+row[k],0)
    indices.push(...ids)
    weights.push(...ids.map(k=>clamp(row[k]/total,0,1)))
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  closeGrip(geo,name,frame)
}
