import {teams} from '../shared/pitch.js'
import {targetScore} from '../shared/quidditch.js'
import {rooms,inside,floorIndex} from '../shared/school.js'
const $=selector=>document.querySelector(selector)
export function pitchMenu(primary,action,training){
  return `<header class="pitch-title"><small>Школьный кубок</small><h2>Квиддич</h2>
  <div class="rings"><i></i><i></i><i></i></div></header>
  <p>Матч длится 3 минуты или до ${targetScore} очков. Летите к красному квоффлу, чтобы подобрать его. Бросайте мяч в любое из трёх колец соперника. Гол приносит 10 очков.</p>
  <div class="play-keys"><div><kbd>F</kbd> Навестись на мяч или кольца</div>
  <div><kbd>ЛКМ / X</kbd> Бросок</div><div><kbd>E</kbd> Пас напарнику</div>
  <div><kbd>Q</kbd> Рывок и отбор рядом с соперником</div>
  <div><kbd>R</kbd> Найти золотой снитч</div>
  <div><kbd>Пробел / C</kbd> Вверх и вниз</div></div>
  <p>Уворачивайтесь от фиолетовых бладжеров. Через 45 секунд появится снитч. Коснитесь его, чтобы получить 30 очков. В матче работает голосовой чат, палочки убраны.</p>
  ${training?primary('sportbot','Играть с ботом')+action('sporthost','Создать комнату на 2–4 игроков','option')+action('sportquick','Найти соперника','option'):''}`
}
export function schoolMenu(action){
  const destinations=indoors=>{
    const spots=rooms.filter(r=>inside(r.x)===indoors)
    if(indoors)spots.sort((a,b)=>a.y-b.y)
    return '<div class="destinations">'+spots.map(({id,name,y},i)=>{
      const code=indoors?['−1','0','I','II','III','IV','V','VI','VII','★'][floorIndex(y)]:String(i+1).padStart(2,'0')
      return action('go-'+id,'<b>'+code+'</b>'+name,'option')
    }).join('')+'</div>'
  }
  return `<h2>По Хогвартсу</h2><p>За дверью в дальнем конце Большого зала находится вестибюль. На III этаже за мраморной лестницей ищите живые портреты и кабинет чар.</p>
    <h3>Замок и окрестности</h3>${destinations(false)}
    <h3>Этажи и кабинеты</h3>${destinations(true)}
    <p>В учебном крыле красная лестница ведёт в галерею портретов, а синяя к планетарию. Для перехода в башню поднимитесь по мраморной лестнице.</p>`
}
export function scoreHUD(action,me,n){
  return `<div class="sport-score"><b>Алые <strong id="score0">0</strong></b><span id="sportTime">3:00</span><b><strong id="score1">0</strong> Синие</b></div>
    <div id="club" class="side${me%2}">Вы · ${teams[me%2]}</div>
    <div id="tracker" class="ball-marker"></div><div id="golden" class="ball-marker" hidden></div>
    <div class="ball-keys">${action('track','<kbd>F</kbd> <span>Мяч</span>','ball-btn')}
    ${action('throw','<kbd>X</kbd> <span>Отбор</span>','ball-btn')}
    ${n>2?action('pass','<kbd>E</kbd> Пас','ball-btn'):''}
    ${action('seek','<kbd>R</kbd> Снитч','ball-btn','hidden')}</div>`
}
export function sportHud(m,me,label){
  const q=m.sport,own=q.owner===me
  q.score.forEach((v,i)=>label($('#score'+i),v))
  label($('#sportTime'),$('#time').textContent)
  label($('[data-act=track] span'),own?'Кольца':'Мяч')
  label($('[data-act=throw] span'),own?'Бросок':'Отбор')
  $('[data-act=seek]').hidden=!q.snitch
  label($('#banner'),m.wait?Math.ceil(m.wait):'')
  const p=m.players[me]
  label($('#state'),p.stun?'Оглушение':q.show>0?q.news:own?'Квоффл у вас · бросайте в кольца':q.owner<0?'Подлетите к квоффлу':'Мяч у команды «'+teams[m.players[q.owner].team]+'»')
}
