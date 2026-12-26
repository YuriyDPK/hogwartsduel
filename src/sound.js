import spellAudio from './spell-audio.json' with {type:'json'}
import {sampleRate,frameSize,spatial} from '../shared/voice.js'
const levels={effects:.63,voices:1,music:.04}

export class Sound{
  constructor(socket){
    this.socket=socket
    this.channels=new Map()
    this.clips={}
    this.meters=new Map()
    for(const key of Object.keys(levels)){
      if(localStorage[key]!=null&&Number.isFinite(+localStorage[key]))levels[key]=Math.max(0,Math.min(key==='voices'?1.5:1,+localStorage[key]))
    }
    socket.on('voice',(id,data)=>this.receive(id,data))
  }
  unlock(){
    if(!window.AudioContext)return
    if(!this.ctx){
      const ctx=this.ctx=new AudioContext({latencyHint:'interactive'})
      for(const key of Object.keys(levels)){
        this[key]=ctx.createGain()
        this[key].gain.value=key==='music'?0:levels[key]
        this[key].connect(ctx.destination)
      }
      for(const name of ['spells','wind','bolt','shield','impact']){
        fetch('/audio/'+name+'.mp3'+(name==='spells'?'?v=27':'')).then(r=>r.arrayBuffer()).then(buf=>ctx.decodeAudioData(buf))
          .then(clip=>{this.clips[name]=clip;if(name==='wind'&&this.players)this.ambience()})
          .catch(()=>{})
      }
    }
    if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{})
    if(this.inMenu&&(!this.song||this.song.paused))this.menuMusic(true)
  }
  menuMusic(active){
    this.inMenu=active
    if(!this.ctx)return
    const enabled=active&&levels.music>0
    if(!this.song){
      if(!enabled)return
      // Stream the full track instead of keeping a decoded PCM copy in memory.
      this.song=new Audio('/audio/menu.mp3')
      this.song.loop=true
      this.ctx.createMediaElementSource(this.song).connect(this.music)
    }
    clearTimeout(this.pauseMusic)
    const gain=this.music.gain,now=this.ctx.currentTime
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(enabled?levels.music:0,now,enabled?.12:.04)
    if(enabled){
      if(this.song.paused)this.song.play().catch(()=>{})
    }else if(!this.song.paused){
      this.pauseMusic=setTimeout(()=>this.song.pause(),240)
    }
  }
  level(key,value){
    if(value!==undefined){
      levels[key]=Number(value)
      localStorage[key]=value
      if(key==='music')this.menuMusic(this.inMenu)
      else if(this.ctx)this[key].gain.setTargetAtTime(levels[key],this.ctx.currentTime,.025)
    }
    return levels[key]
  }
  play(name,gain=1,pan=0,loop=false,cue=null){
    const buffer=this.clips[name]
    if(!buffer||!this.ctx)return
    const ctx=this.ctx, src=ctx.createBufferSource(), volume=ctx.createGain()
    const balance=ctx.createStereoPanner()
    balance.pan.value=pan;volume.gain.value=gain
    src.buffer=buffer;src.loop=loop
    src.connect(volume).connect(balance).connect(this.effects)
    if(cue)src.start(0,cue.start,cue.duration+.04)
    else src.start()
    return src
  }
  ambience(){
    if(!this.wind)this.wind=this.play('wind',.51,0,true)
  }
  narrate(lines,caption,finish){
    this.stopNarration()
    const track=this.narration={}
    const ready=lines.map(async ({clip})=>{
      if(!clip||!this.ctx||this.clips[clip])return
      try{
        const response=await fetch('/audio/'+clip+'.mp3')
        if(response.ok)this.clips[clip]=await this.ctx.decodeAudioData(await response.arrayBuffer())
      }catch{/* Timed captions also work offline. */}
    })
    const advance=async i=>{
      if(this.narration!==track)return
      if(i===lines.length){this.narration=null;finish();return}
      const {clip,text,seconds=6.5,nextText,changeAt}=lines[i]
      if(clip)await Promise.race([ready[i],new Promise(resolve=>setTimeout(resolve,2000))])
      if(this.narration!==track)return
      caption(text)
      if(nextText)track.cue=setTimeout(()=>caption(nextText),changeAt*1000)
      const next=()=>{
        clearTimeout(track.cue)
        advance(i+1)
      }
      track.source=clip&&this.ctx?.state==='running'?this.play(clip):null
      if(track.source)track.source.onended=next
      else track.timer=setTimeout(next,seconds*1000)
    }
    advance(0)
  }
  stopNarration(){
    const track=this.narration
    this.narration=null
    clearTimeout(track?.timer)
    clearTimeout(track?.cue)
    track?.source?.stop()
  }
  event(event){
    if(!this.players)return
    const pos=spatial(this.players[this.me],event)
    const gain=.24+.76*pos.gain
    if(event.kind==='cast'){
      const cue=spellAudio[event.id]
      if(cue&&this.clips.spells)this.play('spells',.86*gain,pos.pan,false,cue)
      else this.play('bolt',.6*gain,pos.pan)
    }else{
      this.play(event.kind==='reflect'?'shield':'impact',.46*gain,pos.pan)
    }
  }
  start(me,players,multi,lobby=false){
    this.stop()
    this.me=me;this.players=players;this.multi=multi;this.lobby=lobby
    if(!lobby)this.ambience()
  }
  update(players){
    this.players=players
    for(const [id,channel] of this.channels){
      const {gain,pan}=spatial(players[this.me],players[id])
      channel.volume.gain.setTargetAtTime(gain,this.ctx.currentTime,.07)
      channel.balance.pan.setTargetAtTime(pan,this.ctx.currentTime,.055)
    }
  }
  speaking(id){return (this.meters.get(id)||0)>performance.now()}
  send(data,rms){
    if(!this.players)return
    if(rms>0.009)this.meters.set(this.me,performance.now()+240)
    // Short hangover keeps syllable endings. Stop sending silence, keep mic open.
    if(rms>.003)this.transmitUntil=performance.now()+410
    if(this.multi&&this.transmitUntil>performance.now()&&this.socket.connected&&
      this.socket.io.engine?.writeBuffer.length<7)this.socket.emit('voice',data)
  }
  receive(id,data){
    const ctx=this.ctx
    if(!this.multi||!this.players?.[id]||id===this.me||!ctx||ctx.state!=='running'||
        !(data instanceof ArrayBuffer)||data.byteLength!==frameSize*2)return
    const now=ctx.currentTime
    let ch=this.channels.get(id)
    if(!ch){
      const volume=ctx.createGain(),balance=ctx.createStereoPanner()
      volume.connect(balance).connect(this.voices)
      ch={volume,balance,next:0}
      this.channels.set(id,ch)
      const pos=this.lobby?{gain:1,pan:0}:spatial(this.players[this.me],this.players[id])
      volume.gain.value=pos.gain;balance.pan.value=pos.pan
    }
    if(ch.next>now+.26)return
    const samples=new Int16Array(data)
    const buf=ctx.createBuffer(1,frameSize,sampleRate)
    const floats=buf.getChannelData(0)
    let energy=0
    for(let i=0;i<samples.length;i++){
      floats[i]=samples[i]/32768
      energy+=floats[i]*floats[i]
    }
    if(energy/samples.length>.00007)this.meters.set(id,performance.now()+300)
    const source=ctx.createBufferSource()
    source.buffer=buf;source.connect(ch.volume)
    if(ch.next<now+.002)ch.next=now+.074
    source.start(ch.next)
    ch.next+=buf.duration
  }
  stop(){
    this.stopNarration()
    this.wind?.stop();this.wind=null
    this.multi=false;this.players=null
    for(const ch of this.channels.values())ch.balance.disconnect()
    this.channels.clear();this.meters.clear()
  }
}
