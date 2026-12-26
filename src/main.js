import {pitchMenu,schoolMenu,scoreHUD,sportHud} from './sport-ui.js'
import {fieldDistance,teams} from '../shared/pitch.js'
import {plan} from '../shared/campus.js'
import {rooms,schoolName,inside} from '../shared/school.js'
import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/cormorant-garamond/cyrillic-600.css'
import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/cyrillic-700.css'
import '@fontsource/manrope/latin-500.css'
import '@fontsource/manrope/latin-700.css'
import './style.css'
import {io} from 'socket.io-client'
import {WebGLRenderer} from 'three'
import {ArrowRight,ArrowLeft,BookOpen,Settings,Expand,Shrink,Keyboard,Mouse,Mic,MicOff,Check,X,Users,Copy,Shield,Flame,Zap,Wind,HeartPulse,Sparkles,Sword,Snowflake,LockKeyhole,Bomb,DiamondMinus,Sun,Swords,Target,DoorOpen,Plus,ChevronRight,RotateCcw,Magnet,ArrowUp,Orbit,Droplets,Lightbulb,Moon,Gem,Feather,EyeOff,Footprints,CloudFog} from 'lucide'
import {gestures} from '../shared/gestures.js'
import {heroes,houses,spells} from '../shared/spells.js'
import {newMatch} from '../shared/duel.js'
import {wandName} from './wands.js'
import {Gallery} from './gallery.js'
import {Voice} from './voice.js'
import {Sound} from './sound.js'
import {Lesson,introduction,farewell} from './lesson.js'
import {basics,loadLearned,trainingComplete} from './spell-progress.js'
import {RenderScale} from './quality.js'
import {Battle} from './battle.js'

const icons={ArrowRight,ArrowLeft,BookOpen,Settings,Expand,Shrink,Keyboard,Mouse,Mic,MicOff,Check,X,Users,Copy,Shield,Flame,Zap,Wind,HeartPulse,Sparkles,Sword,Snowflake,LockKeyhole,Bomb,DiamondMinus,Sun,Swords,Target,DoorOpen,Plus,ChevronRight,RotateCcw,Magnet,ArrowUp,Orbit,Droplets,Lightbulb,Moon,Gem,Feather,EyeOff,Footprints,CloudFog}
function icon(name,size=20){
  const paths=icons[name].map(([tag,attr])=>'<'+tag+' '+Object.entries(attr).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`
}
const $=s=>document.querySelector(s)
const menu=$('#menu'),hud=$('#interface'),dialog=$('#modal'),canvas=$('#view')
let hero='harry',screen='houses',room,match,me,battle,book='',toastTimer
const roster=Object.keys(heroes)
const houseIds=Object.keys(houses)
const membersOf=id=>roster.filter(key=>heroes[key].houseId===id)
let roomHouse=null
let lesson=null,firstVisit=!trainingComplete(),choosingRoomHero=false
let guideStage=null,guideTimer=null,previousSample
let inviteOrigin=location.origin
let code=new URLSearchParams(location.search).get('room')?.replace(/[^a-z0-9]/gi,'').toUpperCase().slice(0,5)||''
const options={resolution:localStorage.resolution||'auto',sensitivity:+localStorage.sensitivity||1}
const socket=io()
const sound=new Sound(socket)
document.addEventListener('pointerdown',()=>sound.unlock(),{capture:true})
document.addEventListener('keydown',()=>sound.unlock(),{capture:true})
function toast(s){
  const t=$('#toast')
  const container=dialog.open?dialog:document.body
  if(t.parentElement!==container)container.append(t)
  t.textContent=s;t.classList.add('show');clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>t.classList.remove('show'),3100)
}
let renderer
try{renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})}
catch{toast('Для трёхмерной графики включите WebGL 2 в браузере.')}
const gallery=renderer&&new Gallery(renderer)
const quality=new RenderScale()
function resize(){
  const ratio=quality.reset(options.resolution,innerWidth,innerHeight,window.devicePixelRatio)
  renderer?.setDrawingBufferSize(innerWidth,innerHeight,ratio)
  gallery?.resize()
  battle?.resize()
}
resize()
addEventListener('resize',()=>{resize();updateTutorial()})
const voice=new Voice(sound,updateMic,s=>{
  if(guideStage)return
  if(screen==='fight'&&!dialog.open)shoot(s.id)
  else{
    toast('Распознано · '+s.name)
    document.querySelectorAll('.spell').forEach(el=>el.classList.toggle('heard',+el.dataset.spell===s.id))
    $('.heard')?.scrollIntoView({block:'nearest',behavior:'smooth'})
  }
},toast)
voice.sensitivity=Number(localStorage.voiceTolerance)||1
function syncMenuMusic(){
  sound.menuMusic(!document.hidden&&['houses','select','lobby'].includes(screen)&&!voice.templates.record)
}
function updateMic(){
  syncMenuMusic()
  const label=voice.pending?'Запрашиваю доступ…':voice.active?'Микрофон включён':'Микрофон выключен'
  const indicator=$('#voiceMonitor')
  if(indicator)indicator.textContent=voice.active?(voice.mode==='local'?'Свой голос · B':'Слушаю'):(voice.pending?'Доступ…':'Микрофон · M')
  for(const el of document.querySelectorAll('.mic-state')){
    el.textContent=!voice.active?label:voice.mode==='local'?'Свой голос · обучите нужные чары':voice.mode==='starting'?'Подключаю распознавание…':'Русская речь · распознавание включено'
  }
  for(const el of document.querySelectorAll('.learn')){
    const id=Number(el.dataset.id)
    el.classList.toggle('recording',voice.templates.record===spells[id])
    el.textContent=voice.templates.record===spells[id]?'Слушаю… Отмена':voice.templates.saved.has(spells[id])?'✓ Запомнено · повторить':'Запомнить голос'
  }
  updateTutorial()
  for(const m of document.querySelectorAll('.mic-meter'))if(!voice.active)m.value=0
  for(const el of document.querySelectorAll('[data-act="mic"]')){
    el.classList.toggle('on',voice.active)
    el.setAttribute('aria-pressed',String(voice.active))
    el.innerHTML=icon(voice.active?'Mic':'MicOff',19)+'<span>'+label+'</span><i class="switch"></i>'
    el.title=voice.active?'Выключить микрофон (M)':'Включить микрофон и голосовые заклинания (M)'
  }
}
function stopTutorial(){
  sound.stopNarration()
  clearTimeout(guideTimer);guideStage=null
  document.querySelectorAll('.tutorial-highlight').forEach(el=>el.classList.remove('tutorial-highlight'))
  document.querySelector('#tutorial-tip')?.remove()
  document.querySelector('#tutorial-shade')?.remove()
}
function subtitle(text=''){
  const line=$('#subtitles')
  if(!line)return
  line.hidden=!text
  line.querySelector('span').textContent=text
}
function introduceLesson(){
  guideStage='intro'
  battle.clear()
  $('.learning').classList.add('intro')
  sound.narrate(introduction,subtitle,startTutorial)
}
function renderExercise(){
  if(lesson.explore){$('#time').textContent='';return}
  const spell=spells[lesson.current],{task,event}=lesson.exercise
  const node=$('#lesson')
  node.dataset.step=lesson.index+1
  node.innerHTML=`<div class="teacher">${icon('BookOpen',15)}Профессор Снейп</div>
    <strong>${spell.name}</strong>
    <p>Произнесите «${spell.say}»</p>
    <div class="assignment">${task} <b>${lesson.count} / 3</b></div>
    <div class="trail" aria-hidden="true">${[1,2,3].map(n=>'<i class="'+(n<=lesson.count?'lit':'')+'"></i>').join('')}</div>
    <div class="lesson-actions">
      ${event==='cast'?'':action('focus',icon('Target',16)+'К цели')}
      ${action('lesson-book',icon('Mic',16)+'Настроить голос')}
      ${action('skip',icon('DoorOpen',16)+'Выйти')}
    </div>`
  $('#time').textContent=(lesson.index+1)+' / '+basics.length
}
function guideSpell(){
  sound.stopNarration()
  subtitle()
  battle.clear()
  if(document.pointerLockElement)document.exitPointerLock()
  guideStage=voice.active?'book':'settings'
  updateTutorial()
}
function startTutorial(){
  if(!lesson||lesson.explore)return
  sound.stopNarration()
  subtitle()
  $('.learning').classList.remove('intro')
  if(dialog.open)dialog.close()
  battle?.clear()
  guideStage='cursor';updateTutorial()
}
function updateTutorial(){
  if(!guideStage||guideStage==='intro'||!lesson||lesson.explore)return
  if(guideStage==='listening'&&!voice.templates.record){
    const sample=voice.templates.saved.get(spells[lesson.current])
    guideStage=sample&&sample!==previousSample?'done':'record'
    previousSample=null
  }
  clearTimeout(guideTimer)
  guideTimer=setTimeout(drawTutorial,50)
}
function drawTutorial(){
  if(!guideStage||guideStage==='intro'||!lesson||lesson.explore)return
  document.querySelectorAll('.tutorial-highlight').forEach(el=>el.classList.remove('tutorial-highlight'))
  const inDialog=dialog.open
  let shade=document.querySelector('#tutorial-shade')
  if(['cursor','done'].includes(guideStage)){
    if(!shade){shade=document.createElement('div');shade.id='tutorial-shade';document.body.append(shade)}
  }else shade?.remove()
  const recordButton='dialog [data-act="learn"][data-id="'+lesson.current+'"]'
  const selector={
    settings:'.toolbar [data-act="pause"]',
    mic:'dialog .settings-microphone',
    book:'.toolbar [data-act="book"]',
    record:recordButton,
    listening:recordButton,
    practice:'#lesson'
  }[guideStage]
  const target=selector&&document.querySelector(selector)
  if(target){
    if(inDialog)target.scrollIntoView({block:'center',behavior:'instant'})
    target.classList.add('tutorial-highlight')
  }
  let tip=document.querySelector('#tutorial-tip')
  const parent=inDialog?dialog:document.body
  if(!tip){tip=document.createElement('div');tip.id='tutorial-tip';tip.setAttribute('role','status')}
  if(tip.parentElement!==parent)parent.append(tip)
  const spell=spells[lesson.current],saved=voice.templates.saved.has(spell)
  const touch=matchMedia('(pointer:coarse)').matches
  const messages={
    cursor:touch?'Шаг 1. Нажмите «Продолжить», чтобы перейти к настройкам.':'Шаг 1. Нажмите Esc, чтобы освободить курсор мыши.',
    settings:'Шаг 2. Нажмите на шестерёнку внизу экрана.',
    mic:voice.active?'Шаг 3. Скажите пару слов. Если полоска уровня звука движется, нажмите «Далее».':'Шаг 3. Включите микрофон и разрешите доступ в браузере.',
    book:'Откройте книгу внизу экрана. Сейчас изучаем «'+spell.name+'».',
    record:saved?'У вас уже есть запись «'+spell.name+'». Используйте её или нажмите «Повторить», чтобы записать заново.':'Нажмите «Запомнить голос» под заклинанием «'+spell.name+'».',
    listening:'Произнесите «'+spell.say+'» один раз и сделайте паузу.',
    done:'Образец для «'+spell.name+'» готов. Вернитесь на площадку.',
    practice:'Скажите «'+spell.name+'» три раза с паузами. '+(lesson.exercise.event==='cast'?'Следите за счётчиком в задании.':'Держите Снейпа в прицеле. Если сбились, нажмите «К цели».')
  }
  const buttons=[]
  if(guideStage==='cursor'&&touch)buttons.push(action('tutorial-cursor','Продолжить'))
  if(guideStage==='mic'&&voice.active)buttons.push(action('tutorial-next','Далее →'))
  if(guideStage==='record'&&saved)buttons.push(action('tutorial-saved','Использовать запись'))
  if(guideStage==='done')buttons.push(action('tutorial-return','Вернуться к уроку'))
  if(guideStage==='practice')buttons.push(action('tutorial-stop','Понятно, начинаю'))
  if(['mic','record','listening'].includes(guideStage))buttons.push(action('skip','Выйти из урока'))
  tip.dataset.stage=guideStage
  tip.innerHTML='<span>'+messages[guideStage]+'</span>'+(buttons.length?'<div>'+buttons.join('')+'</div>':'')
  const limits=inDialog?dialog.getBoundingClientRect():{left:0,top:0,right:innerWidth,bottom:innerHeight}
  const r=target?.getBoundingClientRect()
  const width=Math.min(340,limits.right-limits.left-24)
  tip.style.width=width+'px'
  const h=tip.offsetHeight
  const left=r?Math.max(limits.left+12,Math.min(r.left,limits.right-width-12)):(limits.left+limits.right-width)/2
  const top=r&&r.bottom+h+16<limits.bottom-12?r.bottom+10:r?Math.max(limits.top+12,r.top-h-10):(limits.top+limits.bottom-h)/2
  tip.style.left=left+'px';tip.style.top=top+'px'
}
function advanceCursorGuide(){
  if(guideStage!=='cursor')return
  if(document.pointerLockElement)document.exitPointerLock()
  guideStage='settings';updateTutorial()
}
function permittedTutorialTarget(element){
  if(!(element instanceof Element))return false
  const action=element.closest('[data-act]')
  const type=action?.dataset.act
  if(guideStage==='intro')return type==='tutorial-start'
  // The tip contains only the actions offered on the current step.
  if(action?.closest('#tutorial-tip'))return action.closest('#tutorial-tip').dataset.stage===guideStage
  if(guideStage==='settings')return !!action?.matches('.toolbar [data-act="pause"]')
  if(guideStage==='mic')return !!action?.matches('dialog .settings-microphone [data-act="mic"]')
  if(guideStage==='book')return !!action?.matches('.toolbar [data-act="book"]')
  if(guideStage==='record'||guideStage==='listening')return !!action?.matches('dialog [data-act="learn"][data-id="'+lesson.current+'"]')
  return false
}
for(const type of ['pointerdown','pointerup','mousedown','mouseup','click','dblclick','contextmenu','wheel','touchstart','touchend']){
  window.addEventListener(type,event=>{
    if(!guideStage||permittedTutorialTarget(event.target))return
    event.preventDefault();event.stopImmediatePropagation()
  },{capture:true,passive:false})
}
window.addEventListener('keydown',event=>{
  if(!guideStage)return
  if(guideStage==='intro'&&event.key==='Escape'){
    event.preventDefault();event.stopImmediatePropagation();startTutorial();return
  }
  if(guideStage==='cursor'&&event.key==='Escape'&&!event.repeat){
    event.preventDefault();event.stopImmediatePropagation();advanceCursorGuide();return
  }
  if(event.key==='Tab'){
    const targets=[...document.querySelectorAll('button[data-act]')].filter(permittedTutorialTarget)
    event.preventDefault()
    if(targets.length){
      const index=targets.indexOf(document.activeElement)
      targets[(index+(event.shiftKey?-1:1)+targets.length)%targets.length].focus({preventScroll:true})
    }
    return
  }
  if((event.key==='Enter'||event.key===' ')&&permittedTutorialTarget(document.activeElement))return
  event.preventDefault();event.stopImmediatePropagation()
},true)
window.addEventListener('keyup',event=>{if(guideStage&&!permittedTutorialTarget(document.activeElement)){event.preventDefault();event.stopImmediatePropagation()}},true)
function action(act,label,klass='',extra=''){
  return `<button data-act="${act}" class="${klass}" ${extra}>${label}</button>`
}
function planPins(){
  const places=[['stairs','Учебное крыло',plan(781,377),29],['hall','Большой зал',plan(761,778),15],
    ['field','Квиддич',{x:168,z:1}],['yard','Арена'],['wood','Деревянный мост'],['owl','Совятня',plan(280,318),15],['boat','Лодочная станция'],['village','Хогсмид',{x:-56,z:53}]]
  return '<div class="plan-pins"><div id="mapTitle">Хогвартс<small>Выберите место на карте</small></div>'+places.map(([id,label,at=rooms.find(r=>r.id===id),y=4])=>
    action('pin-'+id,label,'plan-pin',`data-pin="${at.x},${y},${at.z}"`)).join('')+'</div>'
}
const round=(act,i,title)=>action(act,icon(i,21),'round',`title="${title}" aria-label="${title}"`)
const primary=(act,label,i='ArrowRight')=>action(act,`<b></b><span>${label}</span>${icon(i,23)}`,'primary')
const mic=()=>action('mic','','mic')
const portrait=(id,select=false)=>`<button class="portrait ${id} house-${heroes[id].houseId} ${select&&id===hero?'chosen':''}" aria-label="${heroes[id].name}" title="${heroes[id].name}" ${select?`data-act="${id}" aria-pressed="${hero===id}"`:'disabled'}><span><img draggable="false" src="/art/${id}.webp?v=roster2" alt=""></span><i>${icon('Check',16)}</i></button>`
const eyebrow=s=>`<div class="eyebrow"><i></i>${s}<em></em></div>`
function houseChoices(){
  return `<div class="house-options" role="group" aria-label="Факультеты">${houseIds.map(id=>{
    const count=membersOf(id).length
    const unit=count===1?'персонаж':count<5?'персонажа':'персонажей'
    return action('house-'+id,`<i class="crest" aria-hidden="true" style="background-image:url(/art/${id}.webp)"></i><span>${houses[id].name}</span><small>${count} ${unit}</small>`,
      'house-choice house-'+id,`aria-label="${houses[id].name}"`)
  }).join('')}</div>`
}
function houseSelection(){
  return `<section class="house-stage" aria-labelledby="house-title">
    <h1 id="house-title">Выберите факультет</h1>
    <div class="house-flourish" aria-hidden="true"><i></i></div>
    ${houseChoices()}
  </section>`
}
function roomPicker(){
  return `<div class="roomhero-picker">
    ${action('choose-room-hero',icon('X',17)+'Отмена','cancel-choice')}
    ${roomHouse?
      action('houses',icon('ArrowLeft',16)+houses[roomHouse].name,'back')+
      `<p>Выберите персонажа</p><div class="room-portraits">${membersOf(roomHouse).map(id=>portrait(id,true)).join('')}</div>`:
      '<p>Выберите факультет</p>'+houseChoices()}
  </div>`
}
function selection(){
  const learned=loadLearned()
  const {name,houseId,house}=heroes[hero]
  return `<section class="pane select house-${houseId}">
    ${action('houses',icon('ArrowLeft',18)+'Сменить факультет','back change-house')}
    <h1 class="${name.length>16?'long':''}">${name}</h1>
    <div class="house"><i class="crest" aria-hidden="true" style="background-image:url(/art/${houseId}.webp)"></i>${house}</div>
    <div class="wandname">${icon("Sparkles",14)}${wandName(hero)}</div>
    <div class="portraits" role="group" aria-label="Выбор персонажа">${membersOf(houseId).map(id=>portrait(id,true)).join('')}</div>
    ${firstVisit?primary('lesson',basics.some(id=>learned.has(id))?'Продолжить обучение':'Начать обучение')+
      '<p class="training-required">Другие режимы откроются после обучения у профессора Снейпа.</p>':
      primary('lobby',code?'К приглашению':'Войти в лобби')}
  </section>`
}
function lobby(){
  return `<section class="pane lobby">
    ${action('select',icon('ArrowLeft')+'Выбор персонажа','back')}
    <h1>Лобби</h1>
    <div class="who">${heroes[hero].name} <i></i> ${heroes[hero].house}</div>
    ${primary('quick','Быстрый матч','Swords')}
    ${action('host',icon('Plus')+'Создать тайную комнату','option')}
    <form id="join"><input type="text" name="room" aria-label="Код комнаты" placeholder="Код комнаты" maxlength="5" autocomplete="off" value="${code}"><button type="submit">Войти ${icon('ArrowRight',17)}</button></form>
    ${action('explore',icon('Sparkles')+'Прогулка по Хогвартсу (тест)','option')}
    ${action('lesson',icon('BookOpen')+'Уроки профессора Снейпа','option')}
    ${action('bot',icon('Target')+'Тренировка с ботом','option train')}
    <p class="roomhint">Дуэли · от 2 до 4 игроков<br>В игре можно общаться голосом.</p>
    </section>`
}
function waiting(){
  return `<section class="pane lobby waiting">
    ${action('leave',icon('ArrowLeft')+'Покинуть комнату','back')}
    <h1>${room.sport?'Квиддич':room.mode==='quick'?'Быстрый матч':'Комната'}</h1>
    ${action('copy','<span>Код комнаты</span><strong>'+room.code+'</strong>'+icon('Copy',18),'code','title="Скопировать код и ссылку"')}
    <div class="roomhint">Игроки ${room.players.length} / 4 · ${room.sport?'командный матч':'каждый за себя'}</div>
    ${choosingRoomHero?roomPicker():`<div class="members">${[0,1,2,3].map(i=>{
      const m=room.players[i]
      return m?`<div>${m.id===socket.id?portrait(m.hero).replace('disabled','data-act="choose-room-hero"'):portrait(m.hero)}<article><b>${i+1}</b> ${heroes[m.hero].name}${m.id===socket.id?' · Вы':''}<small class="${m.ready?'yes':''}">${room.sport?teams[i%2]+' · ':''}${m.ready?'Готов':'Не готов'}</small></article></div>`:'<div><div class="empty">'+icon('Users',27)+'</div>Свободное место</div>'
    }).join('')}</div>
    <p class="roomhint">Нажмите на свой портрет, чтобы сменить персонажа</p>
    <p class="roomnote">${room.sport?'Игра начнётся, когда все будут готовы. При трёх игроках к синим присоединится бот. F — прицел, X — бросок, Q — отбор.':'Бой начнётся, когда все будут готовы. Включите микрофон для голосового чата и заклинаний.'} M — микрофон.</p>`}
    <div class="roommic">${mic()}</div>
    ${choosingRoomHero?'':primary('ready',room.players[me]?.ready?'Отменить готовность':'Я готов','Check')}
    ${action('invite',icon('Copy',16)+'Скопировать приглашение','back invite')}
  </section>`
}
function render(){
  const fight=screen==='fight'||screen==='end'
  document.body.classList.toggle('ingame',fight)
  const choosingHouse=screen==='houses'
  document.body.classList.toggle('choosing-house',choosingHouse)
  if(gallery)gallery.active=!fight&&!choosingHouse
  if(!fight){
    hud.innerHTML=''
    if(battle){battle.dispose();battle=null}
    if(choosingHouse)document.body.classList.add('loaded')
    else gallery?.choose(hero).catch(()=>toast('Не удалось загрузить модель. Обновите страницу.'))
    menu.innerHTML=`
    <header>
      <div class="brand"><img src="/art/crest.svg" alt=""><div>Хогвартс<small>Дуэльный клуб</small></div></div>
      <nav><span class="online ${socket.connected?'connected':''}"><i></i>${socket.connected?'В сети':'Подключение'}</span>
      ${action('book',icon('BookOpen',21)+'<span>Заклинания</span>','bookbtn','aria-label="Заклинания"')}
      ${round('settings','Settings','Настройки')}${round('fullscreen',document.fullscreenElement?'Shrink':'Expand','Во весь экран')}</nav>
    </header>
    ${choosingHouse?houseSelection():screen==='select'?selection():screen==='lobby'?lobby():waiting()}
    <footer>${mic()}<div class="rotate">${icon('Mouse',17)}Вращать персонажа</div>${action('controls',icon('Keyboard',21)+'Управление','controls')}</footer>`
    if(!renderer){
      document.body.classList.add('fallback')
      document.body.style.setProperty('--fallback','url(/art/'+hero+'.webp?v=roster2)')
    }
    if($('#join'))$('#join').onsubmit=e=>{
      e.preventDefault();code=e.currentTarget.room.value.trim().toUpperCase()
      if(!/^[A-Z0-9]{5}$/.test(code))return toast('Введите пять символов кода')
      enter('join')
    }
  }else{
    menu.innerHTML=''
    hud.innerHTML=`<div class="combat ${match.sport?'quid':lesson&&!lesson.explore?'learning':''}">
    ${match.sport?scoreHUD(action,me,match.players.length):''}
    ${lesson?.explore?planPins():''}
    ${lesson?.explore?'<div class="explore-keys">'+action('travel','<kbd>G</kbd> Места','ball-btn')+action('matchHere','<kbd>T</kbd> Играть в квиддич','ball-btn','hidden')+action('studyHere','<kbd>T</kbd> Урок чар','ball-btn','hidden')+'</div>':''}
    <div class="vitals ${room.players.length>2?'many':''}">${[me,...room.players.map((_,i)=>i).filter(i=>i!==me)].map(i=>`<div id="member${i}" class="duelist ${i===me?'self':'enemy'}">${portrait(room.players[i].hero)}<div><div><span>${room.players.length>2?(i+1)+' · ':''}${heroes[room.players[i].hero].name}</span><strong id="num${i}">100</strong></div><div class="health"><b id="hp${i}"></b></div></div></div>`).join('')}<span id="time">02:00</span></div>
    <div id="markers">${room.players.map((_,i)=>i!==me?`<span id="tag${i}" hidden>${icon('Mic',12)}${i+1}</span>`:'').join('')}</div>
    <div id="boons"></div><div id="location" title="Стрелка указывает на север">${icon("ArrowUp",17)}<span></span></div><div id="cross"></div>${lesson&&!lesson.explore?`
      <section id="lesson" aria-live="polite"></section>
      <div id="subtitles" role="status" hidden><b>Северус Снейп</b><span></span></div>
      ${action('tutorial-start','Пропустить '+icon('ChevronRight',16),'skip-intro')}`:''}<div id="banner"></div><div id="result"></div><div id="state"></div>
    <div class="toolbar">${mic()}<div class="listener"><span id="voiceMonitor"></span><meter class="mic-meter" min="0" max="1" value="0" aria-label="Громкость микрофона"></meter></div>
    <div class="recoveries">${spells.map(s=>`<span class="recovery" hidden style="--hue:${s.color}">${icon(s.icon,18)}<span>${s.name}</span><b></b></span>`).join('')}</div>
    ${match.sport?round('rules','BookOpen','Правила квиддича'):round('book','BookOpen','Заклинания (B)')}${round('pause','Settings','Меню (Esc)')}</div>
    ${!lesson||lesson.explore?`<aside class="flying"><div id="flightInfo" hidden></div><div class="airkeys">
    ${lesson?.explore?'<button id="closePlanBtn" type="button">Над замком</button><button id="verticalBtn" type="button">Вид сверху</button><button id="planBtn" type="button"><kbd>V</kbd><span>Обзор замка</span></button>':''}
    <button id="broomBtn" type="button"><kbd>F</kbd><span>Метла</span></button></div></aside>`:''}
    <div class="touch"><div id="stick"><b></b></div><div id="moves">${['Прыжок','Рывок','Присесть','Прицел'].map((l,i)=>`<button data-move="${i}">${l}</button>`).join('')}</div></div>
    </div>`
    refresh()
    if(lesson)renderExercise()
  }
  updateMic()
}
function modal(type){
  if(lesson&&!lesson.explore&&!guideStage){
    sound.stopNarration()
    subtitle()
  }
  book=type
  if(document.pointerLockElement)document.exitPointerLock()
  battle?.clear()
  const items=[
    ['G','Места в прогулке'],['T','Начать урок или матч на месте'],
    ['W A S D','Движение · S для шага назад'],['Tab','Ходьба / лёгкий бег'],['X + WASD','Идти шагом, пока зажата X'],['Shift + WASD','Быстрый бег'],['F','Сесть на метлу или начать посадку'],['Пробел','Прыжок · в полёте набор высоты'],['C / Ctrl','В полёте снизиться'],['V','Обзор замка в режиме прогулки'],['C / Ctrl','Присесть'],['Q','Уклониться по направлению движения'],['Мышь','Поворот головы и корпуса'],['ПКМ','Прицелиться'],['ЛКМ','Захватить курсор в бою'],['M','Микрофон'],['Голос','Произнесите название заклинания'],['B','Справочник заклинаний'],['Esc','Освободить курсор / меню']
  ]
  const controls=`<div class="keys">${items.map(([a,b])=>`<div><kbd>${a}</kbd><span>${b}</span></div>`).join('')}</div>`
  let content
  if(type==='quidditch'||type==='rules')content=pitchMenu(primary,action,type==='quidditch')
  else if(type==='travel')content=schoolMenu(action)
  else if(type==='book'){
    const learned=loadLearned(),unlocked=trainingComplete(learned)
    const entries=lesson&&!lesson.explore?basics.map(id=>spells[id]):spells
    content=`<h2>Книга заклинаний</h2><p>Колдуйте голосом. Включите микрофон и произнесите заклинание. Здесь можно сохранить произношение заклинаний. Закройте книгу, чтобы применить чары в бою.</p>
    <p class="learnhint">Если браузер не узнаёт слово, нажмите «Запомнить голос» и скажите его один раз. Образец хранится в этом браузере и сохраняется после обновления страницы. Во время боя вас слышат другие игроки.</p>
    <div class="entries">${entries.map(s=>`<div class="spell" data-spell="${s.id}" style="--hue:${s.color}"><aside>${icon(s.icon,24)}</aside><div><h3>${s.name}${unlocked||learned.has(s.id)?'':' · не изучено'}</h3>
    <b>${s.say}</b><p>${s.effect}</p><small>${s.damage?s.damage+' урона · ':''}Перезарядка ${s.cd.toString().replace('.',',')} с</small><button class="learn" data-act="learn" data-id="${s.id}"></button></div><div class="diagram" title="${gestures[s.id].label}"><svg width="54" height="46" viewBox="-1.14 -1.14 2.28 2.28"><g transform="scale(1 -1)"><polyline fill="none" stroke="currentColor" stroke-width=".08" stroke-linecap="round" stroke-linejoin="round" points="${gestures[s.id].points.map(a=>a.join(',')).join(' ')}"/><circle cx="${gestures[s.id].points[0][0]}" cy="${gestures[s.id].points[0][1]}" r=".13" fill="currentColor"/></g></svg>${gestures[s.id].label}</div></div>`).join('')}</div>`
  }else if(type==='controls')content='<h2>Управление</h2><p>Останьтесь последним волшебником на арене. Через 2 минуты побеждает игрок с самым большим запасом здоровья. Если лидеров несколько, объявляется ничья.</p>'+(['select','lobby'].includes(screen)?primary('lesson','Пройти обучение','Target'):'')+controls
  else if(type==='exit'&&match?.sport)content='<h2>Покинуть поле?</h2>'+primary('leave','Выйти из матча')+action('close','Продолжить матч','option')
  else if(type==='exit')content='<h2>Покинуть дуэль?</h2><p>Остальные продолжат бой, если в комнате останутся хотя бы два игрока.</p>'+primary('leave','Покинуть дуэль')+action('close','Продолжить бой','option')
  else content=`<h2>${type==='pause'?(match?.sport?'Меню матча':lesson?'Меню':'Меню дуэли'):'Настройки'}</h2>
  ${lesson?action('skip',lesson.explore?'Закончить прогулку':'Завершить обучение','option'):type==='pause'?'<p>Матч продолжается, пока открыто меню.</p>':''}
  ${action('fullscreen',icon(document.fullscreenElement?'Shrink':'Expand')+(document.fullscreenElement?'Выйти из полного экрана':'На весь экран'),'option')}
  <label>Качество графики<select id="resolution"><option value="auto">Авто</option><option value="high">Высокое</option><option value="medium">Среднее</option><option value="low">Низкое</option></select></label>
  <label>Чувствительность мыши<input id="sensitivity" type="range" min="0.3" max="2.4" step="0.1" value="${options.sensitivity}"></label>
  <label>Чувствительность заклинаний <output id="vpercent">${Math.round(voice.sensitivity*100)}%</output><input id="voiceSensitivity" type="range" min=".75" max="1.30" step=".05" value="${voice.sensitivity}"></label>
  <label>Музыка в меню <output id="musicPercent">${Math.round(sound.level('music')*100)}%</output><input type="range" min="0" max="1" step=".01" data-level="music" value="${sound.level('music')}"></label>
  <label>Громкость эффектов<input type="range" min="0" max="1" step=".01" data-level="effects" value="${sound.level('effects')}"></label>
  <label>Громкость игроков<input type="range" min="0" max="1.5" step=".05" data-level="voices" value="${sound.level('voices')}"></label>
  <div class="settings-microphone"><label>Голосовой чат ${mic()}</label><div class="test"><meter class="mic-meter" min="0" max="1" value="0" aria-label="Уровень микрофона"></meter><span class="mic-state"></span></div></div>
  <p>В лобби и во время боя сервер передаёт голос участникам комнаты без записи. Браузер может отправлять речь своей службе распознавания. Если она недоступна, настройте свой голос в книге.</p>
  ${match?.sport?action('rules','Правила квиддича','option'):action('controls',icon('Keyboard')+'Управление','option')}
  ${type==='pause'&&!lesson? action('exit',icon('DoorOpen')+(match?.sport?'Покинуть матч':'Покинуть дуэль'),'option'):''}`
  if(dialog.contains($('#toast')))document.body.append($('#toast'))
  dialog.className=type
  dialog.innerHTML=round('close','X','Закрыть')+content
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0;updateMic()
  if(type==='book'&&lesson&&!lesson.explore){
    const entry=dialog.querySelector('[data-spell="'+lesson.current+'"]')
    entry?.classList.add('lesson-current')
    if(!guideStage)entry?.scrollIntoView({block:'nearest'})
  }
  updateTutorial()
  for(const slider of dialog.querySelectorAll('[data-level]'))slider.oninput=()=>{
    const level=sound.level(slider.dataset.level,slider.value)
    if(slider.dataset.level==='music')$('#musicPercent').textContent=Math.round(level*100)+'%'
  }
  if($('#resolution')){
    $('#voiceSensitivity').oninput=e=>{
      voice.sensitivity=Number(localStorage.voiceTolerance=e.target.value)
      $('#vpercent').textContent=Math.round(voice.sensitivity*100)+'%'
    }
    $('#resolution').value=options.resolution
    $('#resolution').onchange=e=>{options.resolution=localStorage.resolution=e.target.value;resize()}
    $('#sensitivity').oninput=e=>{options.sensitivity=+e.target.value;localStorage.sensitivity=e.target.value}
  }
}
function enter(mode,sport=false){
  if(!trainingComplete())return toast('Сначала завершите обучение у профессора Снейпа')
  if(!socket.connected)return toast('Нет соединения с игровым сервером')
  if(!renderer)return toast('Включите WebGL 2 в браузере для игры')
  if(mode==='bot')voice.auto()
  socket.emit('enter',{mode,hero,code,sport})
}
function shoot(id){
  if(guideStage||match?.sport||!voice.active||screen!=='fight'||match?.wait||dialog.open||!match.players[me].hp)return
  if((!lesson||lesson.explore)&&!trainingComplete())return toast('Сначала завершите обучение у профессора Снейпа')
  battle?.send(true)
  if(lesson)lesson.emit('cast',id)
  else socket.emit('incantation',spells[id].name)
}
async function copy(text){
  try{await navigator.clipboard.writeText(text);toast('Скопировано')}
  catch{window.prompt('Скопируйте текст',text)}
}
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-act]')?.dataset.act
  if(!a)return
  if(!trainingComplete()&&['lobby','explore','quidditch','matchHere','host','bot','quick','sporthost','sportbot','sportquick'].includes(a)){toast('Сначала завершите обучение у профессора Снейпа');return}
  if(a==='lesson-book'||a==='tutorial-start'){startTutorial();return}
  if(a==='tutorial-saved'){guideStage='done';updateTutorial();return}
  if(a==='tutorial-cursor'){advanceCursorGuide();return}
  if(a==='tutorial-stop'){
    if(!voice.active){startTutorial();return}
    stopTutorial()
    lesson.focus(battle)
    sound.narrate([lesson.exercise],subtitle,subtitle)
    return
  }
  if(a==='tutorial-next'){if(guideStage==='mic'&&voice.active){dialog.close();guideStage='book';updateTutorial()}return}
  if(a==='tutorial-return'){
    $('#toast').classList.remove('show')
    dialog.close()
    guideStage='practice';updateTutorial()
    return
  }
  if(a==='mic')voice.toggle()
  if(a==='learn'){
    const spell=spells[+e.target.closest('[data-id]').dataset.id]
    if(voice.templates.record===spell)voice.templates.cancel()
    else if(voice.active){
      if(guideStage==='record')previousSample=voice.templates.saved.get(spell)
      voice.templates.learn(spell)
      if(guideStage==='record'){guideStage='listening';updateTutorial()}
    }
    else{if(!voice.pending)voice.toggle();toast('После включения микрофона нажмите «Запомнить голос» ещё раз')}
  }
  if(a==='close')dialog.close()
  if(a==='quidditch'||a==='matchHere')modal('quidditch')
  if(a==='rules')modal('rules')
  if(a==='travel'&&lesson?.explore)modal('travel')
  if((a.startsWith('go-')||a.startsWith('pin-'))&&lesson?.explore){
    const spot=rooms.find(r=>r.id===a.split('-')[1])
    if(!spot)return
    if(battle.overview)battle.showPlan()
    const p=match.players[0]
    Object.assign(p,newMatch().players[0],{x:spot.x,z:spot.z,y:spot.y||0,ground:spot.y||0,yaw:spot.yaw})
    battle.players[0].marker.position.set(p.x,p.y,p.z)
    battle.yaw=battle.bodyYaw=p.yaw;battle.pitch=spot.id==='stairs'?.17:['middle','clock','glass','quad','owl','yard','wood'].includes(spot.id)?.24:0
    battle.clear();dialog.close()
  }
  if(a==='studyHere'&&lesson?.explore){
    lesson=new Lesson(hero,onEffect,toast,false)
    room=lesson.room;me=0;startFight(lesson.match)
  }
  if(['sporthost','sportbot','sportquick'].includes(a)){
    if(!socket.connected)return toast('Нет соединения с игровым сервером')
    if(lesson?.explore)leaveLesson()
    dialog.close()
    enter(a.slice(5),true)
  }
  if(match?.sport){
    if(a==='track'||a==='seek')battle.aimSport(a==='seek')
    if(a==='throw'||a==='pass')battle.playBall(a==='pass')
  }
  if(['settings','controls','book','pause','exit'].includes(a)){
    if(guideStage==='settings'&&a==='pause')guideStage='mic'
    else if(guideStage==='book'&&a==='book')guideStage='record'
    modal(a)
  }
  if(a==='fullscreen'){
    if(document.fullscreenElement)document.exitFullscreen()
    else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('Полноэкранный режим недоступен'))
    else toast('Полноэкранный режим недоступен')
  }
  if((a==='lesson'||a==='explore')&&['select','lobby'].includes(screen)){
    if(!renderer)return toast('Включите WebGL 2 в браузере для игры')
    if(a==='explore')voice.auto()
    lesson=new Lesson(hero,onEffect,toast,a==='explore')
    room=lesson.room;me=0;startFight(lesson.match)
  }
  if(a==='focus')lesson?.focus(battle)
  if((a==='skip'||a==='graduate')&&lesson){
    leaveLesson()
    if(a==='graduate'&&code&&location.search.includes('room='))enter('join')
  }
  if(a==='choose-room-hero'&&screen==='room'){
    choosingRoomHero=!choosingRoomHero
    roomHouse=null
    render()
  }
  if(a==='houses'||a==='select'){
    if(screen==='room')roomHouse=null
    else screen='houses'
    render()
  }
  if(a.startsWith('house-')){
    const id=a.slice(6)
    if(!houseIds.includes(id))return
    if(screen==='room'&&choosingRoomHero)roomHouse=id
    else if(screen==='houses'){
      if(heroes[hero].houseId!==id)hero=membersOf(id)[0]
      screen='select'
    }
    render()
  }
  if(roster.includes(a)){
    if(screen==='room'&&choosingRoomHero&&heroes[a].houseId===roomHouse){
      choosingRoomHero=false
      socket.emit('chooseHero',a)
    }else if(screen==='select'&&heroes[a].houseId===heroes[hero].houseId){
      hero=a;render()
    }
  }
  if(a==='lobby'&&code&&location.search.includes('room='))enter('join')
  else if(a==='lobby'){screen='lobby';render()}
  if(['host','bot','quick'].includes(a))enter(a)
  if(a==='leave'){
    choosingRoomHero=false;sound.stop();socket.emit('leave');screen='lobby';room=match=null;code='';dialog.close()
    history.replaceState(null,'',location.pathname);render()
  }
  if(a==='ready'){
    if(!room.players[me].ready)voice.auto()
    socket.emit('ready')
  }
  if(a==='copy')copy('Код комнаты: '+room.code+'\n'+inviteOrigin+location.pathname+'?room='+room.code)
  if(a==='invite')copy(inviteOrigin+location.pathname+'?room='+room.code)

})
dialog.addEventListener('cancel',e=>{if(guideStage)e.preventDefault()})
dialog.addEventListener('close',()=>{
  if(dialog.open)return
  voice.templates.cancel()
  if(dialog.contains($('#toast')))document.body.append($('#toast'))
})
dialog.addEventListener('click',e=>{
  const r=dialog.getBoundingClientRect()
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
})
document.addEventListener('fullscreenchange',()=>{if($('#menu nav'))render();if(dialog.open&&['settings','pause'].includes(dialog.className))modal(dialog.className)})
document.addEventListener('keydown',e=>{
  if(e.code==='Tab'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!guideStage&&
      screen==='fight'&&!dialog.open&&!match.sport&&!match.wait&&match.winner===null&&
      battle&&!battle.overview&&match.players[me]?.hp&&!match.players[me].flying){
    e.preventDefault()
    if(!e.repeat){
      battle.walk=!battle.walk
      battle.send()
      toast(battle.walk?'Ходьба · Tab для лёгкого бега':'Лёгкий бег · Tab для ходьбы')
    }
    return
  }
  if(screen==='fight'&&!dialog.open&&e.code==='Space')e.preventDefault()
  if(e.repeat||e.target.matches('input,select')||e.metaKey||e.altKey)return
  if(e.code==='KeyM')voice.toggle()
  if(e.code==='KeyB'&&match?.sport){if(dialog.open)dialog.close();else modal('rules');return}
  if(e.code==='KeyB'){if(dialog.open&&book==='book')dialog.close();else modal('book');return}
  if(dialog.open)return
  if(e.code==='Escape'){
    if(screen==='select'){screen='houses';render()}
    else if(screen==='room'&&choosingRoomHero){
      if(roomHouse)roomHouse=null
      else choosingRoomHero=false
      render()
    }
  }
  if(e.code.startsWith('Arrow')){
    const group=$('.house-options,.portraits,.room-portraits')
    if(group){
      e.preventDefault()
      const buttons=[...group.querySelectorAll('button')]
      const cols=getComputedStyle(group).gridTemplateColumns.split(' ').length
      const shift={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.code]
      const current=buttons.findIndex(b=>b===document.activeElement)
      const start=current>=0?current:buttons.findIndex(b=>b.classList.contains('chosen'))
      const target=buttons[start<0?0:((start+shift)%buttons.length+buttons.length)%buttons.length]
      if(screen==='select'){
        hero=target.dataset.act
        render()
        $('.portraits .chosen').focus()
      }else target.focus()
    }
  }
  if(screen!=='fight')return
  if(lesson?.explore&&e.code==='KeyG')modal('travel')
  if(lesson?.explore&&e.code==='KeyT'){
    const button=$('.explore-keys [data-act="matchHere"]:not([hidden]),.explore-keys [data-act="studyHere"]:not([hidden])')
    button?.click()
  }
  if(lesson&&e.code==='KeyR')lesson.focus(battle)
  if(e.code==='Escape'&&!document.pointerLockElement)modal('pause')
})
document.addEventListener('visibilitychange',()=>{
  syncMenuMusic()
  if(!document.hidden&&sound.ctx)sound.unlock()
})
addEventListener('pagehide',()=>{voice.stop();sound.menuMusic(false);sound.stop()})
socket.on('localAddress',address=>{
  if(['localhost','127.0.0.1','[::1]'].includes(location.hostname))inviteOrigin=location.origin.replace(location.hostname,address)
})
socket.on('connect',()=>{
  const online=$('.online')
  if(online){online.innerHTML='<i></i>В сети';online.classList.add('connected')}
})
socket.on('disconnect',()=>{
  if(lesson)return
  sound.stop()
  if(room){choosingRoomHero=false;screen='lobby';room=match=null;dialog.close();toast('Связь прервана. Войдите в комнату заново.')}
  render()
})
socket.on('notice',text=>{if(screen==='select'&&code){screen='lobby';render()}toast(text)})
socket.on('lobby',data=>{
  room=data;me=room.players.findIndex(m=>m.id===socket.id)
  if(me>=0)hero=room.players[me].hero
  if(screen==='end'&&data.rematch){
    $('#result .primary span').textContent=data.players[me].ready?'Отменить готовность':'Готов к следующему раунду'
    return
  }
  if(screen==='fight')sound.stop()
  screen='room';dialog.close();render()
  sound.start(me,room.players,room.mode!=='bot',true)
})
socket.on('gone',i=>{if(room?.players[i])room.players[i].offline=true})
function saveLesson(){
  firstVisit=!trainingComplete()
  if(!firstVisit)localStorage.duelLesson='1'
}
function leaveLesson(){
  subtitle()
  if(guideStage)stopTutorial()
  saveLesson()
  sound.stop()
  screen=lesson.explore?'lobby':'select'
  lesson=room=match=null
  dialog.close()
  render()
}
function completeLesson(){
  saveLesson()
  match.winner=0;screen='end'
  sound.stop()
  if(guideStage)stopTutorial()
  if(document.pointerLockElement)document.exitPointerLock()
  $('#lesson').remove()
  $('.learning').classList.add('graduated')
  subtitle(farewell)
  $('#result').innerHTML=`<div>${eyebrow('Обучение завершено')}<h1>К дуэли!</h1>
    ${primary('graduate',code?'К приглашению':'К выбору героя')}</div>`
}
document.addEventListener('pointerlockchange',()=>{
  if(guideStage==='cursor'&&!document.pointerLockElement)advanceCursorGuide()
})
socket.on('start',startFight)
function startFight(data){
  dialog.close()
  if(data.sport&&data.players.length>room.players.length){
    room.players.push({id:'bot',hero:'hermione',ready:false})
  }
  room.players.forEach(p=>{p.ready=false})
  choosingRoomHero=false;screen='fight';match=data
  battle?.dispose()
  render()
  sound.start(me,match.players,!lesson&&room.mode!=='bot')
  battle=new Battle(renderer,lesson||socket,room,me,match,options)
  if(lesson&&!lesson.explore){
    lesson.onProgress=renderExercise
    lesson.onStep=guideSpell
    introduceLesson()
  }
  if(lesson?.explore)toast('Откройте «Места», чтобы попасть в кабинеты или на стадион.')
}
socket.on('snapshot',data=>{
  if(screen!=='fight')return
  match=data;battle.snapshot(data);sound.update(match.players);refresh()
  if(match.winner!==null){
    screen='end';sound.stop()
    if(document.pointerLockElement)document.exitPointerLock()
    dialog.close()
    const result=match.winner===-1?'Ничья':match.winner===(match.sport?me%2:me)?'Победа':'Поражение'
    if(match.sport){
      $('#result').innerHTML=`<div>${eyebrow('Квиддич · итог')}<h1>${result}</h1>
        <p>Алые ${match.sport.score[0]} — ${match.sport.score[1]} Синие</p>
        ${primary('ready','Сыграть ещё','RotateCcw')}${action('leave','Покинуть поле','option')}</div>`
      return
    }
    const respawn=newMatch(match.players.length)
    respawn.winner=match.winner
    room.players.forEach((player,i)=>{if(player.offline)respawn.players[i].hp=0})
    match=respawn;battle.snapshot(match);refresh()
    $('#result').innerHTML=`<div>${eyebrow('Дуэль завершена')}<h1>${result}</h1>
      <p>Следующий ${match.sport?'матч':'раунд'} начнётся, когда все будут готовы.</p>${primary('ready','Готов к следующему раунду','RotateCcw')}${action('leave','Покинуть комнату','option')}</div>`
  }
})
socket.on('effect',onEffect)
function onEffect(ev){
  if(screen!=='fight')return
  battle.effect(ev);sound.event(ev)
  if(ev.kind==='impact')return
  const label=ev.kind==='cast'?spells[ev.id].name:ev.kind==='hit'?'−'+ev.damage:ev.kind==='reflect'?'Отражено':'Щит разрушен'
  const f=document.createElement('div')
  f.className='float '+(ev.i===me?'mine':'theirs')
  f.style.color=spells[ev.id].color
  f.textContent=label;hud.append(f);setTimeout(()=>f.remove(),1150)
}
function label(el,value){
  const next=String(value)
  if(el.textContent!==next)el.textContent=next
}
function refresh(){
  for(const [i,p] of match.players.entries()){
    $('#member'+i).classList.toggle('talking',sound.speaking(i))
    $('#member'+i).classList.toggle('eliminated',!p.hp)
    $('#tag'+i)?.classList.toggle('talking',sound.speaking(i))
    const hp=$('#num'+i)
    if(hp.textContent!==String(p.hp)){
      $('#hp'+i).style.width=p.hp+'%'
      hp.textContent=p.hp
    }
  }
  const p=match.players[me],t=Math.ceil(match.total)
  if(!lesson)label($('#time'),String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'))
  if(!match.sport)label($('#banner'),lesson?'':match.wait?Math.ceil(match.wait):match.total>117.5?'ЛКМ — захват мыши · M — микрофон · B — заклинания':'')
  $('#banner').classList.toggle('countdown',!!match.wait)
  if(!match.sport)label($('#state'),!p.hp?'Вы выбыли · наблюдение':p.stun?'Оглушение':p.disarm?'Палочка выбита':p.bound?'Оковы':p.shield?'Щит активен':p.slow?'Замедление':p.dodge?'Уклонение':'')
  if($('#broomBtn')){
    const fly=p.flying
    label($('#broomBtn span'),fly?p.landing?'Отмена':'Посадка':'Метла')
    $('#broomBtn').classList.toggle('mounted',fly)
    const panel=$('#flightInfo')
    if(panel.hidden!==!fly)panel.hidden=!fly
    if(fly){
      label(panel,Math.round(p.y)+' м   ·   '+Math.round(p.speed*3.6)+' км/ч')
      const tip=match.sport?'':p.noLanding?'Найдите ровную площадку':p.landing?'Снижение':matchMedia('(pointer:coarse)').matches?'Вверх / Вниз':'Пробел ↑   C ↓   Shift быстрее'
      if(panel.dataset.tip!==tip)panel.dataset.tip=tip
    }
    label($('[data-move="0"]'),fly?'Вверх':'Прыжок')
    label($('[data-move="2"]'),fly?'Вниз':'Присесть')
  }
  if(lesson?.explore){
    $('#broomBtn').hidden=inside(p.x)
    const field=fieldDistance(p.x,p.z)<1.17
    $('[data-act=matchHere]').hidden=!field
    $('[data-act=studyHere]').hidden=schoolName(p.x,p.y,p.z)!=='Кабинет чар'
  }
  if(match.sport)sportHud(match,me,label)
  const boons=[]
  if(p.invisible)boons.push('Невидимость · '+Math.ceil(p.invisible)+' с')
  if(p.ward)boons.push('Защита 50% · '+Math.ceil(p.ward)+' с')
  if(p.snare)boons.push('Рывок и спринт недоступны · '+Math.ceil(p.snare)+' с')
  if(p.haste)boons.push('Скорость +15% · '+Math.ceil(p.haste)+' с')
  label($('#boons'),boons.join('   /   '))
  $('#cross').classList.toggle('aim',p.aim)
  $('#interface').classList.toggle('hurt',p.hit>.1)
  document.querySelectorAll('.recovery').forEach((el,i)=>{
    const cd=p.cd[i]
    if(el.hidden!==(cd<=0))el.hidden=cd<=0
    if(cd>0)label(el.lastElementChild,Math.ceil(cd))
  })
}
for(let i=0;i<80;i++){
  const el=document.createElement('i')
  el.style.cssText=`left:${Math.random()*100}%;bottom:${Math.random()*88-14}%;animation-delay:-${Math.random()*13}s;animation-duration:${Math.random()*7+5}s;--size:${Math.random()*2.5+.7}px`
  $('#ash').append(el)
}
let last=performance.now()
document.addEventListener('visibilitychange',()=>{last=performance.now();quality.clear()})
function frame(now){
  const dt=Math.min(.09,(now-last)/1000);last=now
  if(!document.hidden){
    if(lesson&&screen==='fight'&&!dialog.open){
      const finished=lesson.update(dt)
      battle.snapshot(match);refresh()
      if(finished)completeLesson()
    }
    if(battle){
      const active=screen==='fight'&&!dialog.open
      if(active&&quality.sample(dt))renderer.setPixelRatio(quality.scale)
      battle.render(now*.001,dt,active)
    }
    else if(gallery?.active)gallery.render(now*.001,dt)
  }
  requestAnimationFrame(frame)
}
render();frame(last)
