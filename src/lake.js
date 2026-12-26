import * as T from 'three'
import {shore,lakeY} from '../shared/campus.js'

const loader=new T.TextureLoader(),cache={}
function texture(file,periodic=false){
  if(cache[file])return cache[file]
  const map=loader.load('/scenery/'+file)
  map.wrapS=T.RepeatWrapping
  if(periodic)map.wrapT=T.RepeatWrapping
  else map.colorSpace=T.SRGBColorSpace
  return cache[file]=map
}

// Waves fade to the real outline of the lake. The stone bridge is above a separate gap.
function surface(){
  const p=[],st=[],ids=[],rows=28
  for(const [lo,hi,cols] of [[-126,-55,34],[-55,-4.33,128],[4.33,22,54]]){
    const base=p.length/3
    for(let i=0;i<=cols;i++){
      const x=lo+(hi-lo)*i/cols
      const [north,south]=shore(x)
      for(let j=0;j<=rows;j++){
        const d=(south-north)*j/rows
        p.push(x,lakeY,north+d)
        st.push(d,south-north-d)
        if(i&&j){
          const n=base+i*(rows+1)+j
          ids.push(n-rows-2,n-rows-1,n,n-rows-2,n,n-1)
        }
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(st,2))
  geo.setIndex(ids)
  return geo
}
const vertexShader=`
  uniform float t;
  varying vec3 water;
  varying vec2 banks;
  void main(){
    banks=uv;
    water=position;
    float shore=min(min(uv.x,uv.y),abs(water.x)-4.47);
    float h=sin(dot(water.xz,vec2(.72,1.42))+t*1.65)*.026
          +sin(dot(water.xz,vec2(-1.35,2.1))-t*1.28)*.016
          +sin(dot(water.xz,vec2(2.2,.7))+t*2.08)*.009;
    water.y+=h*smoothstep(0.,2.2,shore);
    gl_Position=projectionMatrix*viewMatrix*vec4(water,1.);
  }`
const fragmentShader=`
  varying vec3 water;
  varying vec2 banks;
  uniform sampler2D west,hall,east,swell,gravel;
  uniform float t;
  uniform vec4 rings[3];
  uniform float fogDensity;
  uniform vec3 fogColor;
  // Intersect the reflected ray with a local proxy for the shore and bridge.
  // Correcting for the viewing position keeps windows aligned as the eye moves.
  vec2 directionUV(vec3 d){
    return vec2(atan(d.x,-d.z)*.15915494+.5,asin(clamp(normalize(d).y,.001,.999))*.63661977);
  }
  vec2 probeUV(vec3 ray,float x,vec2 leftRight){
    vec2 side=mix(vec2(leftRight.x,-96.),vec2(leftRight.y,-13.),step(vec2(0.),ray.xz));
    vec2 travel=(side-water.xz)/(ray.xz+vec2(.00001));
    float l=clamp(min(travel.x,travel.y),.1,110.);
    vec3 d=water-vec3(x,-9.61,-55.)+l*ray;
    return directionUV(mix(d,ray*l,smoothstep(.57,.98,ray.y)));
  }
  void main(){
    vec3 eye=cameraPosition-water;
    float distance=length(eye);
    vec3 v=eye/distance;
    vec2 p=water.xz;
    float depth=min(min(banks.x,banks.y),max(.0,22.-p.x));
    float pier=abs(p.x)-4.44;
    float edge=min(pier,depth);
    vec3 large=texture2D(swell,p*vec2(.056,.076)+vec2(.010,-.021)*t).xyz-.5;
    vec3 mid=texture2D(swell,mat2(.123,.067,-.067,.123)*p+vec2(-.024,.031)*t+.041*large.xy).xyz-.5;
    vec3 fine=texture2D(swell,mat2(-.39,.14,.14,.39)*p+vec2(.028,-.043)*t).xyz-.5;
    vec2 slope=large.xy*vec2(.19,.132)+vec2(mid.x*.15+mid.y*.065,mid.y*.112)+fine.xy*.076;
    slope+=vec2(.009,.021)*cos(dot(p,vec2(.72,1.42))+t*1.65)
          +vec2(-.011,.016)*cos(dot(p,vec2(-1.35,2.1))-t*1.28);
    float crest=large.b+mid.b*.62+fine.b*.35;
    for(int i=0;i<3;i++){
      vec4 impact=rings[i];
      float age=t-impact.z;
      if(age>=0.&&age<2.1){
        vec2 delta=p-impact.xy;
        float r=length(delta),phase=r-2.85*age;
        float wave=exp(-phase*phase*2.7)*(1.-age/2.1)*impact.w;
        slope+=delta/max(.05,r)*cos(phase*12.)*.165*wave;
        crest+=wave*.57;
      }
    }
    vec3 n=normalize(vec3(slope.x,1.,slope.y));
    float grazing=1.-clamp(dot(n,v),0.,1.);
    float fresnel=.051+.904*pow(grazing,4.2);
    vec3 ray=reflect(-v,n);
    ray.y=max(.008,abs(ray.y));
    float blur=.52+smoothstep(17.,90.,distance)*1.6;
    vec3 env;
    if(p.x>0.){
      env=textureLod(east,probeUV(ray,11.,vec2(4.3,28.)),blur).rgb;
    }else{
      vec2 uv=probeUV(ray,-16.,vec2(-95.,-4.3));
      env=textureLod(hall,uv,blur).rgb;
      if(p.x< -24.){
        vec3 farBank=textureLod(west,probeUV(ray,-43.,vec2(-110.,-4.3)),blur).rgb;
        env=mix(env,farBank,smoothstep(24.,41.,-p.x));
      }
    }
    // Shallow, green-blue margins, stronger absorption in deep water.
    float shallow=exp(-depth*.87);
    vec3 bed=mix(vec3(.0026,.019,.032),vec3(.029,.087,.078),shallow);
    bed*=.94+.74*crest+.25*large.y+.23*fine.x;
    // Refract the shoreline texture through the shallow water.
    if(depth<3.6){
      vec2 bottom=(p+vec2(-27.,58.)+slope*(.9+depth))*vec2(.138,-.142)+.5;
      vec3 stones=texture2D(gravel,bottom).rgb;
      float ripple=pow(1.-abs(sin(crest*5.7+mid.y*3.1)),4.);
      bed+=stones*vec3(.16,.33,.32)*shallow*(.84+.75*ripple);
    }
    vec3 color=mix(bed,env*vec3(.79,.92,1.03),fresnel);
    color+=env*vec3(.29,.22,.11)*smoothstep(.067,.51,env.r);
    float glint=pow(max(.0,dot(ray,normalize(vec3(.42,.52,-.74)))),624.);
    color+=vec3(.37,.56,.75)*glint*clamp(.24+crest*.52,.056,.95);
    // Warm streaks under the bridge lanterns and the braziers on both banks.
    float side=p.x>0.?1.:-1.;
    vec3 lamp=vec3(4.44*side,1.95,-55.+6.*clamp(floor((p.y+55.+3.)/6.),-6.,6.));
    vec3 light=lamp-water;
    float sparkle=pow(max(dot(ray,normalize(light)),.0),52.);
    float bankLight=pow(max(dot(ray,normalize(vec3(7.9*side,2.5,-14.6)-water)),.0),109.);
    color+=vec3(1.,.449,.145)*(sparkle*.86+bankLight*.95)*clamp(.78+crest*.64,.21,1.35);
    color*=.48+.52*smoothstep(.0,.8,edge);
    float wash=edge+.48*crest+.074*sin(t*1.6+p.x*2.1)+.09*sin(p.y*4.4-t);
    float foam=(1.-smoothstep(.011,.137,abs(wash-.155)))*smoothstep(-.003,.39,mid.b+fine.r+large.g*.41);
    color+=vec3(.165,.23,.257)*foam;
    color=mix(color,fogColor,1.-exp(-distance*distance*fogDensity*fogDensity));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`
export function lake(scene,gravel){
  const rings=Array.from({length:3},()=>new T.Vector4(0,0,-10,0))
  const uniforms={t:{value:0},fogColor:{value:scene.fog.color},fogDensity:{value:0},rings:{value:rings},
    gravel:{value:gravel},swell:{value:texture('ripples.png',true)}}
  for(const id of ['west','hall','east'])uniforms[id]={value:texture('lake-'+id+'.webp')}
  const model=new T.Mesh(surface(),new T.ShaderMaterial({uniforms,vertexShader,fragmentShader}))
  model.name='lake'
  scene.add(model)
  let cursor=0
  function update(t,baking=false){
    model.visible=!baking
    uniforms.t.value=t
    uniforms.fogDensity.value=scene.fog.density
  }
  update.impact=(x,z)=>{
    const [a,b]=shore(x)
    if(x>22||Math.abs(x)<4.4||z<a||z>b)return
    rings[cursor++%rings.length].set(x,z,uniforms.t.value,1)
  }
  return update
}
