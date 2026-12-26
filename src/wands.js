import {gripRadius} from './grip.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Individual silhouettes. The geometry is built in a local grip frame with +Y along the shaft.
const designs={
  harry:['Остролист · золотой разлом',.391,0x793d20,0x3a1c12,0xffbb60,0xffae38],
  draco:['Боярышник · серебряный шип',.361,0xc49b67,0x18202b,0xb0cccf,0x6ef7cc],
  hermione:['Виноградная лоза · плющ',.388,0x9b5933,0x59351d,0xe39c4d,0xffdb63],
  dumbledore:['Бузина · созвездие',.463,0x66341c,0x482614,0xc19761,0xafacff],
  minerva:['Пихта · зелёная грань',.414,0x925c37,0x121f1c,0xe4b65f,0x67fac0],
  hagrid:['Дуб · розовый зонт',.55,0xd66a8f,0x603323,0xffc595,0xff91b7],
  snape:['Обсидиан · чёрная спираль',.415,0x1d1922,0x070b13,0x918493,0xc2a5ff],
  sirius:['Чёрное дерево · звёздные руны',.401,0x372522,0x28272f,0xbcb8a9,0x83ceff],
  voldemort:['Тис · лунный клык',.447,0xe1d6b7,0xb6ab8d,0x796c52,0xa0ff70],
  lupin:['Кипарис · лунные насечки',.37,0x755039,0x402c27,0xc0ad8e,0xd1d8ff],
  lucius:['Вяз · серебряный змей',.41,0x24212a,0x101419,0xc9d2cd,0xb4e3ce],
  arthur:['Ясень · латунные кольца',.37,0x996c42,0x5c3a26,0xccad6e,0xffcb80],
  ron:['Ива · медный узор',.36,0x9b6946,0x61402c,0xcc8e5c,0xffbd70],
  umbridge:['Берёза · розовый бант',.33,0xc89b8f,0x99516d,0xeac09f,0xffacd6],
  bellatrix:['Орех · изогнутый коготь',.33,0x33231e,0x191416,0x92745c,0xc6a0ff],
  luna:['Берёза · серебряный бутон',.365,0xc19d75,0x776451,0xd4e7ef,0x94dcff],
  trelawney:['Лещина · хрустальная сфера',.399,0x724940,0x422938,0xcba364,0xd398ff],
  molly:['Вишня · медная лоза',.342,0x9c5239,0x653021,0xe49d64,0xff905a],
  tonks:['Лещина · аметист',.35,0x6a3646,0x321f33,0xc389db,0xff75dc],
  cedric:['Ясень · золотые полосы',.38,0x855535,0x362a23,0xe9bb55,0xffde78],
  slughorn:['Кедр · зелёная капля',.345,0x794126,0x3c2a22,0x57b788,0x94ffc6],
  ginny:['Тис · языки пламени',.364,0x843920,0x4d2116,0xe89958,0xff6642],
  fred:['Клён · медная спираль',.388,0x864028,0x442018,0xec9855,0xff904d],
  george:['Вяз · двойная спираль',.371,0x643221,0x362020,0xedd294,0x72d9ff],
  riddle:['Тис · серебряная грань',.401,0x272325,0x100f10,0xa9c5c6,0x88ffb0],
  moody:['Дуб · бронзовые обручи',.427,0x573e2c,0x332922,0xb28a4f,0x78cdff]
}
export const wandName=id=>designs[id][0]
const v=(...p)=>new T.Vector3(...p)
export function makeWand(name,glow){
  const [,length,wood,grip,trim,light]=designs[name]
  const stick=new T.Group(),tip=new T.Group(),palm=new T.Group()
  const radius=gripRadius(name)
  const t=radius/.014
  const materials=new Map()
  function part(geometry,color,metal=0){
    const key=color+'-'+metal
    if(!materials.has(key))materials.set(key,{parts:[],material:new T.MeshStandardMaterial({color,roughness:metal?.34:.67,metalness:metal})})
    materials.get(key).parts.push(geometry.index?geometry.toNonIndexed():geometry)
  }
  const cylinder=(bottom,top,a,b,c,m=0,n=12)=>part(new T.CylinderGeometry(b,a,top-bottom,n).translate(0,(bottom+top)/2,0),c,m)
  const ring=(y,r=.017,w=.004,c=trim)=>cylinder(y-w/2,y+w/2,r,r,c,.68)
  const sphere=(x,y,z,rx,ry,rz,c,m=0)=>part(new T.SphereGeometry(1,14,10).scale(rx,ry,rz).translate(x,y,z),c,m)
  const line=(pts,r,c,m=0)=>part(new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(14,pts.length*2),r,7,false),c,m)
  const spiral=(a,b,loops,r1,r2,s,c,offset=0)=>{
    const pts=[]
    for(let i=0;i<=loops*16;i++){
      const u=i/(loops*16),q=u*loops*Math.PI*2+offset,r=T.MathUtils.lerp(r1,r2,u)
      pts.push(v(Math.cos(q)*r,T.MathUtils.lerp(a,b,u),Math.sin(q)*r))
    }
    line(pts,s,c,.38)
  }
  // Leave the entire contact area cylindrical. Trim starts beyond the fist.
  cylinder(-.085*t,.083*t,radius,radius,grip)
  cylinder(.067*t,length,.012*t,.0038,wood)
  for(const s of [-1,1])ring(s*.077*t,.017*t,.007)
  if(name==='harry'){
    for(let i=0;i<5;i++){
      const a=i*1.257,points=[.019,.011,.014,.007,.006].map((r,j)=>v(Math.cos(a+j*.19)*r,.068+j*(.022+i*.004),Math.sin(a+j*.19)*r))
      line(points,.0042,i===1?trim:grip)
    }
    spiral(-.083,-.06,2,.014,.014,.002,wood)
    sphere(0,-.089,0,.019,.018,.019,grip)
  }else if(name==='draco'){
    cylinder(.08,.159,.017,.01,grip,0,8)
    for(const y of [.087,.102,.136,.146])ring(y,.017-(y-.087)*.07)
    cylinder(-.118,-.085,.002,.018,trim,.56,6)
    cylinder(.15,.193,.011,.009,trim,.6)
  }else if(name==='hermione'){
    spiral(.062,.307,3,.015,.006,.0035,trim)
    for(let i=0;i<8;i++){
      const a=i*2.39,y=.093+i*.022
      part(new T.SphereGeometry(1,8,7).scale(.006,.021,.004).rotateZ(-.64).translate(.013,y,0).rotateY(a),i%2?0x859348:trim,.35)
    }
  }else if(name==='dumbledore'){
    for(let i=0;i<6;i++){
      const y=.10+i*.064,r=.023-i*.0024
      sphere(0,y,0,r,r*1.4,r,grip);ring(y,r+.001,.003)
      for(let j=0;j<7;j++)sphere(Math.sin(j*.898)*r,y+.006,Math.cos(j*.898)*r,.002,.003,.002,trim,.5)
    }
    cylinder(.060,.078,.018,.018,0xe6dcb2)
    sphere(0,-.095,0,.026,.031,.026,grip)
  }else if(name==='minerva'){
    cylinder(.074,.141,.02,.012,grip,.25,8)
    for(let i=0;i<3;i++)ring(.102+i*.012,.019-i*.001)
    cylinder(-.139,-.075,.008,.021,trim,.65,8)
    part(new T.OctahedronGeometry(.024).scale(1,1.43,1).translate(0,-.151,0),0x16936b,.46)
    spiral(.147,.235,2,.011,.008,.002,trim)
  }else if(name==='hagrid'){
    cylinder(.112,.488,.052,.014,wood,0,9)
    for(let j=0;j<9;j++){
      const a=j*2*Math.PI/9
      line([v(.052*Math.cos(a),.108,.052*Math.sin(a)),v(.034*Math.cos(a),.325,.034*Math.sin(a)),v(.014*Math.cos(a),.491,.014*Math.sin(a))],.003,j%2?0x923454:0xf9acc0)
    }
    ring(.23,.044,.026,0x922f5c);ring(.495,.017,.018)
    line([v(0,-.075,0),v(0,-.169,0),v(.045,-.202,0),v(.09,-.17,0),v(.088,-.134,0)],.014,grip)
  }else if(name==='snape'){
    cylinder(.069,.17,.022,.011,grip,0,8)
    for(let j=0;j<3;j++)spiral(.064,.191,1,.022,.009,.0023,trim,j*2.094)
    for(const y of [-.092,-.082,.071,.156,.17])ring(y,y>.15?.014:.022,.005)
    cylinder(-.133,-.085,.01,.02,grip,0,8)
  }else if(['lupin','lucius','arthur','ron','umbridge','bellatrix'].includes(name)){
    cylinder(-.105,-.069,.019,radius,grip,0,name==='lucius'?8:12)
    ring(-.105,.019,.006);ring(.072,.017,.006)
    if(name==='lucius'){
      sphere(0,-.116,0,.027,.022,.021,trim,.7)
      for(const side of [-1,1])sphere(side*.016,-.11,.018,.004,.004,.004,0x7dba79,.3)
      spiral(.07,.15,2,.015,.011,.002,trim)
    }else if(name==='bellatrix'){
      line([v(.042,-.13,0),v(.018,-.12,0),v(.004,-.103,0),v(0,-.078,0)],.012,grip)
      spiral(.08,.2,2,.014,.009,.002,trim)
    }else if(name==='umbridge'){
      sphere(0,-.105,0,.023,.02,.023,trim,.3)
      for(const side of [-1,1])sphere(side*.021,.087,0,.023,.012,.008,0xe8a9b5)
      ring(.087,.019,.007)
    }else{
      spiral(.07,.18,name==='ron'?3:2,.015,.01,.002,trim)
      if(name==='arthur')for(const y of [-.098,-.087,.064,.085])ring(y,.020,.003)
      if(name==='lupin')for(const y of [-.095,-.065,.064])ring(y,.020,.004)
    }
  }else if(name==='luna'){
    for(let i=0;i<5;i++)spiral(.071,.13,.35,.013,.007,.004,trim,2*Math.PI*i/5)
    sphere(0,-.093,0,.015,.022,.015,trim,.5)
  }else if(name==='trelawney'){
    sphere(0,-.107,0,.024,.024,.024,0x8966b0,.35)
    ring(-.107,.025,.004)
    spiral(.075,.21,4,.015,.009,.002,trim)
  }else if(name==='molly'){
    spiral(.07,.22,3,.015,.009,.003,trim)
    spiral(.07,.22,3,.015,.009,.002,trim,Math.PI)
    ring(-.087,.018,.012)
  }else if(name==='fred'||name==='george'||name==='ginny'){
    const count=name==='fred'?1:name==='george'?2:5
    for(let i=0;i<count;i++)spiral(.086,.203, count===5?.42:3,.015,.008,.0025,trim,i*2*Math.PI/count)
    ring(-.088,.017,.01)
  }else if(name==='tonks'||name==='slughorn'){
    sphere(0,-.099,0,.016,name==='tonks'?.017:.026,.016,trim,.4)
    spiral(.087,.15,2,.014,.01,.002,trim)
  }else if(name==='cedric'||name==='riddle'){
    cylinder(.083,.159,.016,.011,grip,0,name==='riddle'?5:10)
    for(const y of [.09,.106,.157])ring(y,.017,.004)
    if(name==='riddle')spiral(.16,.3,1,.011,.006,.002,trim)
  }else if(name==='moody'){
    cylinder(-.117,-.083,.022,.016,grip,0,8)
    for(const y of [-.117,-.099,.092,.11,.128])ring(y,y<0?.023:.015,.008)
  }else if(name==='sirius'){
    cylinder(-.109,-.066,.022,.018,grip,0,4)
    cylinder(.064,.164,.018,.013,grip,0,4)
    for(let i=0;i<9;i++){
      const y=i*.011+.068
      for(let j=0;j<4;j++)part(new T.BoxGeometry(.012,.002,.003).rotateZ(i%2?.54:-.54).translate(0,y,.0125).rotateY(Math.PI*(j+.5)/2),trim,.55)
    }
    ring(.169,.014,.009);ring(-.11,.023,.01)
    spiral(.18,.305,3,.01,.006,.0016,trim)
  }else{
    line([v(0,-.08,0),v(-.006,-.104,0),v(.004,-.128,0),v(.055,-.141,0)],.013,wood)
    for(const s of [-1,1]){
      line([v(0,.070,0),v(s*.034,.081,0),v(s*.046,.123,.02)],.007,wood)
      for(let j=0;j<4;j++)ring(.105+j*.012,.014-j*.001,.003)
    }
    cylinder(.08,.225,.017,.008,wood)
  }
  // The hand belongs to the character mesh; only the wand is built here.
  const wandParts=new Map(materials)
  function build(target,items){
    for(const {parts,material} of items.values())target.add(new T.Mesh(mergeGeometries(parts),material))
  }
  build(stick,wandParts)
  stick.add(palm,tip);stick.userData.palm=palm
  tip.position.y=length
  tip.add(glow(light,.27,.68),glow(light,.105),glow(0xfff8d7,.048))
  const flare=glow(light,.07)
  flare.scale.set(.16,.009,1);tip.add(flare)
  return {stick,tip,palm}
}
