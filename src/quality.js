// Adapt only the 3D framebuffer. UI and aiming stay in CSS pixels.
// Several slow frames are required, so a loading spike won't blur a whole match.
export class RenderScale{
  reset(mode,width,height,dpr){
    this.auto=mode==='auto'
    const limit=Math.sqrt(2200000/Math.max(1,width*height))
    this.top=this.auto?Math.min(dpr,1.5,limit):mode==='high'?Math.min(dpr,1.75):Math.min(dpr,1)*(mode==='low'?.75:1)
    this.bottom=Math.min(this.top,Math.max(.5,Math.min(.7,this.top*.6)))
    this.scale=this.top
    this.clear()
    return this.scale
  }
  clear(){this.seconds=this.count=this.good=this.slow=0}
  sample(dt){
    if(!this.auto||dt<=0||dt>.12)return false
    this.seconds+=dt
    this.count++
    if(dt>.022)this.slow++
    if(this.seconds<1.6)return false
    const mean=this.seconds/this.count
    const slow=mean>.022&&this.slow>=this.count*.2
    this.good=mean<.018&&this.slow<.06*this.count?this.good+1:0
    this.seconds=this.count=this.slow=0
    let scale=this.scale
    if(slow)scale=Math.max(this.bottom,scale*(mean>.032?.8:.9))
    else if(this.good>=3)scale=Math.min(this.top,scale*1.08)
    if(scale===this.scale)return false
    this.good=0
    this.scale=scale
    return true
  }
}
