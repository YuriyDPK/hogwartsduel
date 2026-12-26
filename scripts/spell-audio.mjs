// Pack the original Sound takes into a single seekable game asset.
// Run from the repository root with ffmpeg installed.
import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {spells} from '../shared/spells.js'

const keys=['disarm','stun','shield','fire','push','heal','cut','slow','bind','blast','shatter','release',
  'pull','lift','bomb','water','light','dark','ice','stone','vanish','speed','smoke','awaken','ward','snare','rend']
// Create four distinct effects from the existing dry recordings.
const variants={
  awaken:['release','areverse,asetrate=58000,aresample=48000,highpass=f=420'],
  ward:['shield','asetrate=38000,aresample=48000,aecho=0.8:0.65:110|220:0.45|0.25'],
  snare:['bind','asetrate=41500,aresample=48000,lowpass=f=3600,aecho=0.85:0.8:165:0.5'],
  rend:['cut','asetrate=54000,aresample=48000,aecho=0.85:0.8:142:0.86']
}
if(keys.length!==spells.length)throw Error('Missing spell sounds')
const rate=48000,block=rate/100
const pcm=['-ac','1','-ar',String(rate),'-f','f32le']
const gap=new Float32Array(rate*.16)
let offset=gap.length
const chunks=[gap],cues=[]
for(const key of keys){
  const [source,filter]=variants[key]||[key]
  const effects=filter?['-af','aresample=48000,'+filter]:[]
  const buf=execFileSync('ffmpeg',['-v','error','-i','source-audio/spells/'+source+'.wav',...effects,...pcm,'-'])
  const data=new Float32Array(buf.buffer,buf.byteOffset,buf.byteLength/4)
  // Match the loudest 100 ms so that a short crack is as audible as a long swell.
  let peak=0,loud=0,power=0
  for(let i=0;i<data.length;i++){
    peak=Math.max(peak,Math.abs(data[i]))
    power+=data[i]**2-(data[i-block*10]||0)**2
    loud=Math.max(loud,Math.sqrt(Math.max(0,power)/(block*10)))
  }
  if(!(loud>.0001))throw Error(key+' has no audible samples')
  const gain=.146/loud
  const audible=n=>Math.abs(n)>peak*.008
  const start=Math.max(0,data.findIndex(audible)-block)
  const end=Math.min(data.length,data.findLastIndex(audible)+block*9)
  const clip=data.subarray(start,end)
  for(let i=0;i<clip.length;i++){
    const ramp=Math.min(1,i/96,(clip.length-i-1)/(block*3))
    clip[i]=.87*Math.tanh(gain*clip[i]/.87)*ramp
  }
  const time=n=>Number((n/rate).toFixed(6))
  cues.push({key,start:time(offset),duration:time(clip.length)})
  chunks.push(clip,gap)
  offset+=clip.length+gap.length
}
const input=Buffer.concat(chunks.map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)))
const master='source-audio/spells.wav'
execFileSync('ffmpeg',['-v','error','-y',...pcm,'-i','-',master],{input})
execFileSync('ffmpeg',['-v','error','-y','-i',master,'-codec:a','libmp3lame','-q:a','2','public/audio/spells.mp3'])
writeFileSync('src/spell-audio.json',JSON.stringify(cues,null,2)+'\n')
