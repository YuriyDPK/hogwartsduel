import {identify} from '../shared/spells.js'
import {frameSize,sampleRate} from '../shared/voice.js'
import {Templates} from './pronunciation.js'
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
const problems={
  NotAllowedError:'Доступ запрещён. Разрешите микрофон для сайта в браузере и настройках системы.',
  NotFoundError:'Микрофон не найден. Подключите устройство и нажмите M.',
  NotReadableError:'Микрофон занят или недоступен. Проверьте устройство ввода.',
  SecurityError:'Браузер заблокировал микрофон для этого сайта.'
}
export class Voice{
  constructor(sound,change,heard,notice){
    Object.assign(this,{sound,change,heard,notice,active:false,pending:false,muted:false,version:0})
    this.templates=new Templates(s=>this.trigger(s),change,notice)
  }
  set sensitivity(value){
    this.templates.sensitivity=Math.max(.75,Math.min(1.3,value||1))
  }
  get sensitivity(){return this.templates.sensitivity||1}
  toggle(){
    if(this.active||this.pending){
      this.muted=true
      this.stop()
    }else{
      this.muted=false
      this.start()
    }
  }
  auto(){
    if(!this.muted&&!this.active&&!this.pending)this.start()
  }
  async start(){
    if(!window.isSecureContext)return this.notice('Для микрофона откройте игру по HTTPS.')
    if(!navigator.mediaDevices?.getUserMedia)return this.notice('Браузер не поддерживает микрофон. Откройте ссылку в Chrome.')
    this.sound.unlock()
    const ctx=this.sound.ctx
    if(!ctx?.audioWorklet)return this.notice('Для голосового чата обновите браузер или откройте игру в Chrome.')
    this.pending=true;this.change()
    const version=++this.version
    let stream
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:{
        echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1
      }})
      if(!this.module)this.module=ctx.audioWorklet.addModule('/capture.js')
      await this.module
      if(this.version!==version){stream.getTracks().forEach(t=>t.stop());return}
      this.stream=stream
      const [track]=stream.getAudioTracks()
      track.onended=()=>{
        if(this.version!==version)return
        this.stop()
        this.notice('Микрофон отключён. После подключения нажмите M.')
      }
      const node=this.node=new AudioWorkletNode(ctx,'capture',{processorOptions:{rate:sampleRate,size:frameSize}})
      node.port.onmessage=({data})=>{
        if(this.version!==version||!this.active)return
        const samples=new Int16Array(data)
        let energy=0
        for(let j=0;j<samples.length;j++)energy+=samples[j]**2
        const rms=Math.sqrt(energy/samples.length)/32768
        this.sound.send(data,rms)
        this.templates.process(samples,rms)
        for(const m of document.querySelectorAll('.mic-meter'))m.value=Math.min(1,rms*10)
      }
      this.source=ctx.createMediaStreamSource(stream)
      this.source.connect(node).connect(ctx.destination)
      this.active=true;this.pending=false
      this.mode=Recognition?'starting':'local'
      this.change()
      this.listen()
    }catch(error){
      stream?.getTracks().forEach(t=>t.stop())
      if(version!==this.version)return
      this.stop()
      this.notice(problems[error.name]||'Микрофон не запустился. Проверьте разрешения и нажмите M.')
    }
  }
  trigger(spell){
    const now=performance.now()
    if(this.templates.record||now-(this.last??-Infinity)<710)return
    this.last=now
    this.heard(spell)
  }
  listen(){
    if(!this.active)return
    if(!Recognition)return this.local()
    try{
      const r=this.rec=new Recognition()
      r.lang='ru-RU'; r.interimResults=true;r.continuous=true;r.maxAlternatives=5
      const used=new Set()
      r.onstart=()=>{
        if(r!==this.rec)return
        this.mode='speech';this.change()
      }
      r.onresult=e=>{
        if(r!==this.rec)return
        for(let i=e.resultIndex;i<e.results.length;i++){
          if(used.has(i))continue
          const s=Array.from(e.results[i],x=>identify(x.transcript.trim(),this.sensitivity)).find(Boolean)
          if(s){
            used.add(i)
            this.trigger(s)
          }
        }
      }
      r.onerror=e=>{
        if(r!==this.rec||e.error==='no-speech')return
        this.local()
      }
      r.onend=()=>{if(this.active&&this.rec===r)this.timer=setTimeout(()=>this.listen(),360)}
      // Recognition has its own lifecycle. A failed recognition session never closes voice chat.
      r.start(this.stream.getAudioTracks()[0])
    }catch{this.local()}
  }
  local(){
    const r=this.rec
    this.rec=null
    try{r?.abort()}catch{}
    this.mode='local';this.change()
    this.notice('Микрофон работает. Распознавание браузера недоступно. Запомните произношение в книге (B).')
  }
  stop(){
    ++this.version
    this.active=false;this.pending=false
    clearTimeout(this.timer)
    const r=this.rec; this.rec=null
    try{r?.abort()}catch{}
    this.source?.disconnect();this.node?.disconnect()
    if(this.node)this.node.port.onmessage=null
    this.stream?.getTracks().forEach(t=>t.stop())
    this.stream=this.node=this.source=null
    this.templates.cancel()
    this.change()
  }
}
