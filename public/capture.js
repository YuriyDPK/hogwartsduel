// Stream mono audio to the page in 40 ms frames, downsampling by integration.
// Intentionally leave the worklet's output silent (no microphone monitoring).
class Capture extends AudioWorkletProcessor{
  constructor({processorOptions:{rate,size}}){
    super()
    this.data=new Int16Array(size)
    this.rate=rate
    this.i=0
    this.sum=this.count=this.phase=0
  }
  process(inputs){
    const channel=inputs[0]?.[0]
    if(channel)for(const value of channel){
      this.sum+=value
      this.count++
      this.phase+=this.rate
      if(this.phase>=sampleRate){
        this.phase-=sampleRate
        this.data[this.i++]=Math.round(32767*Math.max(-1,Math.min(1,this.sum/this.count)))
        this.sum=this.count=0
        if(this.i===this.data.length){
          this.port.postMessage(this.data.buffer)
          this.i=0
        }
      }
    }
    return true
  }
}
registerProcessor('capture',Capture)
