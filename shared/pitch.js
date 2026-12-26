// Beyond the northern glasshouses. All flight, scoring and rendering use this pitch.
export const pitch={x:168,z:1,rx:31,rz:51,goals:36,height:23}
export const teams=['Алые','Синие']
export const hoops=[[-7,8],[0,12],[7,8]]
export const goalZ=team=>pitch.z+(team?1:-1)*pitch.goals
export const fieldDistance=(x,z)=>Math.hypot((x-pitch.x)/pitch.rx,(z-pitch.z)/pitch.rz)
export const stands=Array.from({length:64},(_,i)=>{
  const a=i*Math.PI/32,x=pitch.x+pitch.rx*Math.sin(a),z=pitch.z+pitch.rz*Math.cos(a)
  const dx=pitch.rx*Math.cos(a),dz=-pitch.rz*Math.sin(a)
  const w=Math.hypot(dx,dz)*Math.PI/32
  const gate=i===48||i===0
  return {x,z,w,a:Math.atan2(dz,dx),h:gate?0:i%4===2?16:6,gate}
})
