// Local pronunciation templates. A small log filter bank with
// cepstral features and dynamic time warping allows different speaking rates.
import {sampleRate} from '../shared/voice.js'
import {spells} from '../shared/spells.js'
const storageKey='duelPronunciationV1'
const bands=26, windowSize=320
const win=Float32Array.from({length:windowSize},(_,i)=>.54-.46*Math.cos(2*Math.PI*i/(windowSize-1)))
const coefs=Float32Array.from({length:bands},(_,i)=>{
  const hz=700*(Math.exp(Math.log(1+6500/700)*(i+1)/bands)-1)
  return 2*Math.cos(2*Math.PI*hz/sampleRate)
})
const dct=Array.from({length:12},(_,i)=>coefs.map((_,j)=>Math.cos((i+1)*(j+.5)*Math.PI/bands)))
export function signature(frames){
  const features=[]
  for(const frame of frames){
    for(let start=0;start+windowSize<=frame.length;start+=windowSize){
      const samples=win.map((w,i)=>w*(frame[start+i]-.96*(frame[start+i-1]||0)))
      const logs=coefs.map(c=>{
        let a=0,b=0
        for(let i=0;i<samples.length;i++){
          const next=samples[i]+c*a-b
          b=a;a=next
        }
        return Math.log(100000+a*a+b*b-c*a*b)
      })
      const cepstrum=dct.map(row=>row.reduce((total,x,j)=>total+x*logs[j],0))
      features.push(cepstrum)
    }
  }
  for(let k=0;k<12;k++){
    const mean=features.reduce((sum,row)=>sum+row[k],0)/features.length
    for(const row of features)row[k]-=mean
  }
  return features.map(row=>{
    const magnitude=Math.hypot(...row)||1
    return row.map(x=>x/magnitude)
  })
}
export function compare(a,b){
  if(!a.length||!b.length||a.length>1.8*b.length||b.length>1.8*a.length)return 1
  let prev=Array(b.length+1).fill(Infinity)
  prev[0]=0
  for(let i=0;i<a.length;i++){
    const row=[Infinity]
    for(let j=0;j<b.length;j++){
      let cost=1
      for(let k=0;k<12;k++)cost-=a[i][k]*b[j][k]
      row.push(Math.max(0,cost)+Math.min(prev[j],prev[j+1]+.06,row[j]+.06))
    }
    prev=row
  }
  return prev[b.length]/Math.max(a.length,b.length)
}
export class Templates{
  constructor(onmatch,change,notice){
    this.onmatch=onmatch;this.change=change;this.notice=notice
    this.saved=new Map()
    try{
      const entries=JSON.parse(localStorage.getItem(storageKey)||'{}')
      for(const spell of spells){
        const profile=entries[spell.id]
        if(Array.isArray(profile)&&profile.length>0&&profile.length<=144&&profile.every(row=>
          Array.isArray(row)&&row.length===12&&row.every(Number.isFinite)))this.saved.set(spell,profile)
      }
    }catch{}
    this.sensitivity=1
    this.record=null
    this.reset()
  }
  reset(){
    this.buffer=[];this.tail=0;this.pre=[]
  }
  cancel(){
    clearTimeout(this.timeout)
    this.record=null;this.reset();this.change()
  }
  learn(spell){
    this.cancel()
    this.record=spell
    this.timeout=setTimeout(()=>{
      this.cancel()
      this.notice('Не слышу заклинания. Проверьте микрофон и повторите.')
    },6000)
    this.change()
    this.notice('Скажите «'+spell.name+'» и сделайте паузу')
  }
  process(frame,rms){
    if(!this.saved.size&&!this.record)return
    if(!this.buffer.length){
      if(rms<.014/this.sensitivity){
        this.pre=[...this.pre.slice(-1),frame]
        return
      }
      this.buffer=this.pre
    }
    this.buffer.push(frame)
    this.tail=rms<.008/this.sensitivity?this.tail+1:0
    if(this.tail<6&&this.buffer.length<75)return
    const frames=this.buffer.slice(0,this.buffer.length-this.tail)
    this.reset()
    if(frames.length<7||frames.length>72)return
    const profile=signature(frames)
    if(this.record){
      const spell=this.record
      this.saved.set(spell,profile)
      let stored=true
      try{localStorage.setItem(storageKey,JSON.stringify(Object.fromEntries([...this.saved].map(([s,p])=>[s.id,p]))))}
      catch{stored=false}
      this.cancel();this.notice(stored?'Запомнил «'+spell.name+'». Повторите для проверки.':'Образец работает до закрытия страницы: браузер не разрешил сохранить его.')
      return
    }
    let best=Math.min(.59,.52*this.sensitivity),chosen
    for(const [spell,reference] of this.saved){
      const value=compare(profile,reference)
      if(value<best){best=value;chosen=spell}
    }
    if(chosen)this.onmatch(chosen)
  }
}
