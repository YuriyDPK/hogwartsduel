// Fixed 40 ms frames of signed, mono 16 kHz PCM. No client-supplied recipient IDs.
export const sampleRate=16000
export const frameSize=640
export function spatial(listener,speaker){
  if(!listener||!speaker)return {gain:1,pan:0}
  const dx=speaker.x-listener.x, dz=speaker.z-listener.z
  const d=Math.hypot(dx,speaker.y-listener.y,dz)
  return {
    gain:1/(1+(Math.max(0,d-2)/8.5)**2),
    pan:.65*(Math.cos(listener.yaw)*dx+Math.sin(listener.yaw)*dz)/Math.max(1,d)
  }
}
