// Plan coordinates refer to the north-up working view of fig. 2.5 (page 36).
// The hall's threshold and the two ends of the viaduct fix the rotation.
// All widths, doors and clearances in the game are in metres.
export const bearing=Math.atan2(3,-2),scale=.234
export const transform=(x,z,a,u,v)=>({x:x+u*Math.cos(a)-v*Math.sin(a),z:z+u*Math.sin(a)+v*Math.cos(a)})
export const plan=(u,v)=>transform(0,-127,bearing,(u-837)*scale,(v-727)*scale)
export function survey(x,z){
  const q=transform(0,0,-bearing,x,z+127)
  return [837+q.x/scale,727+q.z/scale]
}
export const campus=[]
function part(kind,x,z,w,d,h,roof=0,a=0,base=0){
  if(kind==='cloister'||kind==='gallery')base=h-.9
  const block={kind,x,z,w,d,h,roof,a,base}
  campus.push(block)
  return block
}
const cross=Math.PI/2
function wing(kind,u,v,w,d,h,roof=0,turn=0,base=0){
  const {x,z}=plan(u,v)
  return part(kind,x,z,w*scale,d*scale,h,roof,bearing+turn,base)
}
const turret=(u,v,r,h,cap,kind='turret')=>wing(kind,u,v,2*r,2*r,h,cap)
const range=(u,v,w,d,h,cap,vertical=false,kind='school')=>wing(kind,u,v,w,d,h,cap,vertical?cross:0)
for(const s of [-1,1]){
  part('cloister',s*13.72,-111.5,31.7,2.77,4.24,1.66,cross)
  for(const z of [-96.8,-125.54])part('cloister',s*8.46,z,10.48,2.7,4.24,1.66)
  for(const z of [-105.58,-117.91])part('garden',s*6.28,z,6.12,8.35,.67)
  for(const z of [-95.53,-123.64])part('sentinel',s*3.37,z,1.3,1.24,4)
  part('gatePier',s*2.85,-97.4,.8,1.26,4.35,2.82)
  part('hallSide',s*7.79,-145.7,.81,38,16)
  part('hallFace',s*5.72,-126.99,4.2,1.08,16)
  for(let i=0;i<5;i++)part('pillar',s*6.28,-130.17-i*7.33,1.04,1.04,13.7)
  for(const z of [-134.8,-150.62])part('banquet',s*4.32,z,2.38,12.58,1)
  part('needle',s*4.39,-126.63,1.51,1.51,18.3,11)
  part('needle',s*7.58,-163.7,1.65,1.65,17.92,8)
  part('hallBack',s*5.25,-164.3,5.5,1,16)
  part('parapet',s*4.43,-55,.38,80,1.1)
}
part('naveRoof',0,-145.64,16.3,38.8,16,11,0,13.75)
part('portal',0,-126.99,7.36,1.54,16,0,0,6.6)
part('doorHead',0,-164.3,5,1,16,0,0,4.13)
part('grand',14.24,-130.8,16.48,16.48,32.4,34.8)
part('turret',6.6,-131.14,3.83,3.83,20.77,9.2)
part('turret',-10.2,-150.1,5.54,5.54,12.6,8.2)
// North and south ranges of the old quadrangle and the links to the hall.
range(688,565,174,42,18.05,7.4)
range(690,677,167,47,16.4,6.8)
range(623,621,121,39,14.4,5.7,true,'portalWing')
range(754,621,116,36,16.2,5.91,true,'portalWing')
for(const u of [604,772])for(const v of [546,703])turret(u,v,13,22+(u===604?2:0),10.4)
turret(673,544,9,20.1,12)
turret(741,546,15,23.1,13)
range(692,591,92,10,5.12,2.15,false,'gallery')
range(688,651,91,10,5.12,2.15,false,'gallery')
range(728,505,81,18,6.7,2.4,true,'gallery')
// Clock court and timber bridge (west of the deep ravine).
range(543,622,83,44,23,10.8,true,'clock')
range(584,622,38,14,5.82,2,false,'gallery')
for(const v of [592,653])range(481,v,90,13,4.88,2.43,false,'cloister')
for(const v of [601,644])range(435,v,26,12,4.88,2.43,true,'cloister')
for(const v of [590,655])turret(435,v,9.3,8.6,5.3)
turret(525,584,11,24.5,11)
turret(555,659,8,26.5,12)
wing('woodBridge',269,622,330,21,5.23,2.25,0,4.57)
for(const s of [-1,1])wing('timberRail',269,622+s*10,331,1.21,1.14)
turret(280,318,16.8,18.3,11.86,'owlery')
turret(295,326,6,15,8.7)
// The viaduct entrance has paired cylindrical end towers and a clear central arch.
range(884,503,123,40,13.83,7.1,false,'portalWing')
for(const u of [823,945])for(const v of [483,523])turret(u,v,12,18.3,9.23)
range(801,548,53,14,6.23,2.54,false,'gallery').a=bearing-.546
// The middle court and the bell towers. Keep the two passages into the quad open.
range(739,277,174,36,18.24,7.38)
range(858,353,150,33,16.46,6.21,true,'portalWing')
range(711,331,123,31,16.24,6.13,true,'portalWing')
range(840,447,77,43,15.2,5.7)
range(717,437,68,59,15.76,7.33)
range(943,440,40,49,12,6.32)
range(905,449,72,17,5.32,2.13,false,'gallery')
range(936,345,154,26,14.55,6.5,true,'abbey')
range(785,304,108,11,5.11,2.02,false,'cloister')
for(const u of [737,834])range(u,348,89,10,5.11,2.02,true,'cloister')
for(const u of [699,852,916])range(u,264,32,34,u===699?26:23,16,false,'spire')
range(883,430,39,39,24.2,15,false,'spire')
turret(646,442,13,15,8.7)
turret(753,419,10.3,20,10.8)
turret(783,406,22,36.8,20.6,'astronomy')
turret(763,419,8,40.5,12.46)
turret(800,390,9.5,43.2,14.22)
turret(806,416,5.3,34.1,11.2)
// Six north hothouses, four along the east face, and the octagonal north exit.
for(const u of [731,821,944])for(const v of [205,230])range(u,v,78,19,1.93,1.65,false,'glasshouse')
for(const u of [960,985])for(const v of [284,366])range(u,v,74,19,1.92,1.69,true,'glasshouse')
turret(884,186,15,5.41,4.51,'pavilion')
part('cottage',144,-60,8.9,7.6,4.3,5.24)
part('willow',119,-57,2.18,2.18,11.4)
// Landing on the west bank with an open route down the middle.
part('boathouse',-60,-110,16,10,7,4.9,0,6.3)
for(const s of [-1,1])part('boatWall',-60,-110+s*4.64,16,.6,6.67)
export const lakeY=-9.8
export function shore(x){
  const west=Math.max(0,Math.min(1,(-x-6)/57))
  const east=Math.max(0,Math.min(1,(x-7)/15))
  const ripple=Math.min(1,Math.max(0,(Math.abs(x)-5)/12))
  const north=-95-4*west+east*19+ripple*(2.1*Math.sin(x*.31)+2.4*Math.cos(x*.17))
  const landing=Math.min(1,Math.max(0,(6-Math.abs(x+72))/3))
  return [north*(1-landing)-102*landing,
    -15.12+west*30-east*17+ripple*(2.3*Math.sin(x*.21)-2.11*Math.cos(.32*x))]
}
export function onLake(x,z){
  if(x< -126||x>22||Math.abs(x)<4.4)return false
  const [a,b]=shore(x)
  return z>=a&&z<=b
}

// Distances along/across the west timber bridge, with a steep-sided ravine.
export function ravine(x,z){
  if(x<40||x>148||z> -170||z< -280)return 0
  const dx=x-94.17,dz=z+223.96
  const u=(-2*dx+3*dz)*.27735,v=(3*dx+2*dz)*.27735
  const r=((u+.042*v*v*.14)/36.5)**2+(v/35)**2
  return r>=1?0:-Math.min(1,(1-r)*1.62)*(12+2*Math.cos(v*.22)+Math.sin(u*.35+v*.19))
}
export function onPier(x,z){
  return Math.abs(x+72)<=1.69&&z>=-103&&z<=-80.39||x>=-73.69&&x<=-50.74&&Math.abs(z+81.6)<=1.22
}
export function terrainHeight(x,z){
  if(onPier(x,z))return -9.3*Math.max(0,Math.min(1,(z+102)/19.84))

  if(x>=40&&x<=148&&z< -170){
    if(Math.abs((x-94.17)*3+(z+223.96)*2)<9.06)return 0
    return ravine(x,z)
  }
  return 0
}
export const village=[
  [-58,40,9,7,5.8,5.1],[-45,38,10,6,6.8,4.6],[-34,33,8,7,4.7,5.4],
  [-23,30,6,8,6.7,4.4],[-14,50,9,7,5,5],[-31,54,9,7,6,6],
  [-42,58,8,8,6,4.35],[-54,61,11,7,4.8,5.24],[-68,58,7,9,7,6],
  [-73,42,10,8,5,5],[-64,25,11,6,5.2,5.1],[-45,25,12,8,4.8,6.2],
  [-71,72,19,6,4.7,3.8]
]
for(const b of village)part('house',...b)
