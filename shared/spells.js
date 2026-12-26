export const houses={
  gryffindor:{name:'Гриффиндор',color:'#bc3531'},
  slytherin:{name:'Слизерин',color:'#258669'},
  ravenclaw:{name:'Когтевран',color:'#3976bd'},
  hufflepuff:{name:'Пуффендуй',color:'#d89f30'}
}
const character=(name,houseId)=>({name,houseId,house:houses[houseId].name,color:houses[houseId].color})
export const heroes={
  harry:character('Гарри Поттер','gryffindor'),
  draco:character('Драко Малфой','slytherin'),
  hermione:character('Гермиона Грейнджер','gryffindor'),
  dumbledore:character('Альбус Дамблдор','gryffindor'),
  minerva:character('Минерва Макгонагалл','gryffindor'),
  hagrid:character('Рубеус Хагрид','gryffindor'),
  snape:character('Северус Снейп','slytherin'),
  sirius:character('Сириус Блэк','gryffindor'),
  voldemort:character('Волан-де-Морт','slytherin'),
  lupin:character('Римус Люпин','gryffindor'),
  lucius:character('Люциус Малфой','slytherin'),
  arthur:character('Артур Уизли','gryffindor'),
  ron:character('Рон Уизли','gryffindor'),
  umbridge:character('Долорес Амбридж','slytherin'),
  bellatrix:character('Беллатриса Лестрейндж','slytherin'),
  luna:character('Полумна Лавгуд','ravenclaw'),
  trelawney:character('Сивилла Трелони','ravenclaw'),
  molly:character('Молли Уизли','gryffindor'),
  moody:character('Аластор Грюм','hufflepuff'),
  tonks:character('Нимфадора Тонкс','hufflepuff'),
  slughorn:character('Гораций Слизнорт','slytherin'),
  cedric:character('Седрик Диггори','hufflepuff'),
  ginny:character('Джинни Уизли','gryffindor'),
  fred:character('Фред Уизли','gryffindor'),
  george:character('Джордж Уизли','gryffindor'),
  riddle:character('Том Реддл','slytherin')
}

// The twins share one scan, but have separate portraits, wands and player IDs.
export const modelId=id=>id==='george'?'fred':id

// Damage, status lengths and cooldowns are specific to this duelling ruleset.
export const spells=[
  ['Экспеллиармус','Экс-пел-ли-А́Р-мус','Обезоруживает на 2 с',14,4,'#ff553b','Zap','expelliarmus|экспелиармус|экспели армус|экспилярмус|экспелли ар мус|экспресс армус|экспелиармос|экспелярмус|экспельярмус|экс пели армус|экспели арбуз'],
  ['Ступефай','Сту-пе-ФА́Й','Оглушает на 0,9 с',16,3,'#ff9473','Sparkles','stupefy|оступеней|остолбеней|ступифай|ступе фай|ступай фай|ступи фай|ступифаи|ступефэй|ступи фай|ступефайр|остолбеней'],
  ['Протего','Про-ТЕ́-го','Отражает атаки в течение 4 с',0,6,'#71caff','Shield','protego|протэго|про тего|протега|про тэга|протейго|пратего|протегоу'],
  ['Инсендио','Ин-СЕ́Н-ди-о','Огненный снаряд',24,4,'#ff9536','Flame','incendio|инцендио|инсендиа|инсендия|ин сен дио|инсэндио|инсиндио'],
  ['Депульсо','Де-ПУ́ЛЬ-со','Отбрасывает противника',13,3,'#ae9bff','Wind','depulso|депульса|де пульсо|де пульса'],
  ['Эпискей','Э-пи-СКЕ́Й','Восстанавливает 22 здоровья',0,12,'#72f6b1','HeartPulse','episkey|эпискеи|эпискей|эпиз кей|эписки|эпис кей|эпискай|эпизкей'],
  ['Диффиндо','Диф-ФИ́Н-до','Быстрый режущий луч',12,1.3,'#d7f0ff','Sword','diffindo|дифиндо|диффинда|дефиндо|ди фин до'],
  ['Импедимента','Им-пе-ди-МЕ́Н-та','Замедляет на 4 с',10,5,'#65eef3','Snowflake','impedimenta|импедименто|импедимента|импеди мента|импедимэнта|импедимент|импиди мента'],
  ['Петрификус Тоталус','Пе-ТРИ́-фи-кус то-ТА́-лус','Сковывает на 2,5 с',8,7,'#b4b0ff','LockKeyhole','petrificus totalus|петрификус|петри фикус тоталус|петрефикус тоталус|петрификус тоталис|петрификус тоталос|петрификус тоталлюс|петрификус тотал|петрифик усталос'],
  ['Конфринго','Кон-ФРИ́Н-го','Мощная взрывная атака',30,7,'#ff693b','Bomb','confringo|конфринга|кон фринго|камфринго'],
  ['Редукто','Ре-ДУ́К-то','Разрушает щит или наносит урон',19,5,'#44caff','DiamondMinus','reducto|редукта|редуктор|ре дукто'],
  ['Фините','Фи-НИ́-те','Снимает замедление и оковы',0,5,'#ffe493','Sun','finite|фините инкантатем|фените|финита|финитэ'],
  ['Акцио','А́к-ци-о','Притягивает соперника к вам',6,5,'#c7a6ff','Magnet','accio|акцио|аксио|акциё|акцио|аккио'],
  ['Левикорпус','Ле-ви-КО́Р-пус','Подбрасывает цель и сковывает на 1 с',8,6,'#ffa6d8','ArrowUp','levicorpus|леви корпус|левикорпос|ливикорпус'],
  ['Бомбарда','Бом-БА́Р-да','Взрыв в радиусе 3 м. Соседним целям — 12 урона',22,7,'#ffb261','Orbit','bombarda|бом барда|бамбарда|бомбарда максима'],
  ['Агуаменти','А-гуа-МЕ́Н-ти','Струя воды отталкивает и замедляет на 1 с',11,3,'#6adaff','Droplets','aguamenti|акваменти|агва менти|агуамэнти|аква менти'],
  ['Люмос','ЛЮ́-мос','Зажигает свет на конце палочки',0,1,'#ffedb9','Lightbulb','lumos|люмус|лю мас|люмос максима'],
  ['Нокс','Но́кс','Гасит свет палочки',0,1,'#b5bade','Moon','nox|нокс|нок с|нокc'],
  ['Глациус','ГЛА́-ци-ус','Замораживает на 2 с',12,6,'#a2edff','Gem','glacius|гласиус|глейсиус|глациос|глациюс'],
  ['Вингардиум Левиоса','Вин-ГА́Р-ди-ум ле-ви-О́-са','Поднимает камень и бросает в цель',20,4,'#ffe7a0','Feather','wingardium leviosa|вингардиум левиоза|вингардиум левиоса|вингардиум|левиоса|левиоза|венгардиум левиосса'],
  ['Дезиллюминация','Де-зил-лю-ми-НА́-ци-я','Скрывает на 5 с. Можно сказать «Невидимость»',0,17,'#acbcff','EyeOff','невидимость|дезиллюминационные чары|дезилюминация|дизиллюминация|дезиллюзио|disillusionment'],
  ['Велосито','Ве-ло-СИ́-то','Ускоряет движение на 15% на 6 с. Можно сказать «Ускорение»',0,14,'#76f0ba','Footprints','велосито|велосита|вилосито|велосити|ускорение|velocito'],
  ['Фумос','ФУ́-мос','Создаёт дымовую завесу на 6 с. Можно сказать «Дымовая завеса»',0,15,'#c2d7ee','CloudFog','фумос|фумус|фумас|фумос максима|дымовая завеса|fumos'],
  ['Реннервейт','Рен-нер-ВЕ́ЙТ','Снимает оглушение и возвращает выбитую палочку',0,10,'#ffe694','HeartPulse','rennervate|ренервейт|реннервейт|ренер вейт|эннервейт'],
  ['Сальвио Гексиа','СА́ЛЬ-ви-о ГЕ́К-си-а','Вдвое снижает входящий урон на 5 с',0,15,'#58efce','Shield','salvio hexia|сальвио гексия|сальвио хексия|сальвио|сальвио хексиа'],
  ['Инкарцеро','Ин-КА́Р-це-ро','Блокирует рывок и быстрый бег на 5 с',12,7,'#e8a466','LockKeyhole','incarcerous|инкарцера|инкарсеро|ин карцеро|инкарцерус'],
  ['Сектумсемпра','Сек-тум-СЕ́М-пра','Наносит ещё 10 урона, если у цели осталось не больше 50 здоровья',18,8,'#ff4979','Sword','sectumsempra|сектум семпра|сектумсэмпра|сектумсемпра|сектумсембра']
].map(([name,say,effect,damage,cd,color,icon,aliases],id)=>({id,name,say,effect,damage,cd,color,icon,aliases:[name,...aliases.split('|')]}))

const clean=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z]/g,'').replace(/(.)\1/g,'$1')
function distance(a,b){
  let row=Array.from({length:b.length+1},(_,i)=>i)
  for(const [i,c] of [...a].entries()){
    const next=[i+1]
    for(let j=0;j<b.length;j++)next.push(Math.min(row[j+1]+1,next[j]+1,row[j]+Number(c!==b[j])))
    row=next
  }
  return row.at(-1)
}
const dictionary=spells.flatMap(spell=>[...new Set(spell.aliases.map(clean))].map(word=>({word,spell})))
// Require exact matches on very short words. Longer incantations may contain
// multiple recognition errors, but only if they have a clear winner.
export function identify(text,sensitivity=1){
  const words=clean(text.slice(-70))
  if(words.length<3)return null
  let best=Infinity,second=Infinity,result=null
  for(const {word,spell} of dictionary){
    if(words===word||word.length>=6&&words.endsWith(word))return spell
    if(word.length<=4||Math.abs(words.length-word.length)>4)continue
    const base=word.length>=10?.33:word.length>=7?.29:.21
    const tolerance=Math.min(.39,base*sensitivity)
    const score=distance(words,word)/word.length
    if(score>tolerance)continue
    if(score<best){
      if(result!==spell)second=best
      best=score;result=spell
    }else if(result!==spell)second=Math.min(score,second)
  }
  return second-best<.045?null:result
}
