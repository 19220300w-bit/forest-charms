// Each silhouette contains the same clear four-by-four centre. No gravity lane
// joins the two sides of a cutout. Movement and matches still use the 8x8 grid.
const silhouettes={
  diamond:['Ромб',2,4,6,8,8,6,4,2],
  heart:['Сердце','01100110',8,8,8,6,6,4,2],
  cross:['Крест',4,4,8,8,8,8,4,4],
  hourglass:['Песочные часы',8,8,6,4,4,6,8,8],
  butterfly:['Бабочка','11000011','11100111',8,6,6,8,'11100111','11000011']
};
const forms=Object.keys(silhouettes);
const masks={square:ids};
for(const name of forms){
  masks[name]=ids.filter(i=>{
    const line=silhouettes[name][row(i)+1];
    return typeof line==='number'?Math.abs(col(i)-3.5)<line/2:line[col(i)]==='1';
  });
}
const centre=i=>row(i)>=2&&row(i)<=5&&col(i)>=2&&col(i)<=5;
function shapeAt(level,seed){
  if(level===1)return 'square';
  const block=Math.floor((level-2)/5);
  const order=n=>shuffle(forms.slice(),rng(seed+Math.imul(n,2654435761)));
  const bag=order(block);
  if(block&&bag[0]===order(block-1)[4])[bag[0],bag[1]]=[bag[1],bag[0]];
  return bag[(level-2)%5];
}

const trials={
  cargo:['Доставка','Доставьте оба груза к нижнему краю. Убирайте фишки ниже груза в том же столбце. Преграды на пути нужно сначала снять.'],
  gems:['Клады','Собирайте фишки на клетках с бриллиантами. Бонусы тоже открывают клады.'],
  paint:['Мозаика','Соберите фишки на каждой клетке. Закрашенные клетки отмечены золотой точкой.'],
  wings:['Бабочки','Соберите фишку под бабочкой или зацепите её бонусом. После каждого хода оставшиеся бабочки перелетают на соседние клетки.'],
  keys:['Ключи','Соберите фишки с ключами. Когда все ключи найдены, можно разрушить преграды с замочком.'],
  gates:['Порталы','Убирайте фишки ниже двух сияющих врат в центре. Фишки, пролетевшие из одного столбца в другой, идут в зачёт.'],
  ivy:['Побеги','Соберите комбинацию на побеге или рядом с ним. Если пропустите все побеги, появится ещё один. За уровень вырастет не больше трёх новых.']
};
const challenges=Object.keys(trials);
const challengeAt=level=>level%10===0?challenges[(level/10-1)%challenges.length]:null;
const gateLanes=Array.from({length:8},(_,x)=>ids.filter(i=>col(i)===(row(i)<4&&(x===3||x===4)?7-x:x)));
function newTrial(state,r){
  const kind=challengeAt(state.level);
  if(!kind)return;
  const open=shuffle(ids.filter(i=>!blocked(state.b[i])),r);
  const count={cargo:2,gems:7,paint:masks[state.shape].length,wings:5,keys:3,gates:10,ivy:4}[kind];
  const spots=kind==='cargo'?[19,20]:kind==='paint'?masks[state.shape].slice():kind==='gates'?[]:open.slice(0,count);
  const seals=kind==='keys'?ids.filter(i=>state.b[i].h).slice(0,3):[];
  state.trial={kind,spots,seals};
  state.goals[1]={id:kind,n:0,max:count};
}
function trialHits(state,clear){
  const t=state.trial;
  if(!t||t.kind==='gates')return;
  const goal=state.goals[1],next=[];
  for(let i of t.spots){
    if(t.kind==='cargo'){
      const column=lines[N+col(i)].filter(j=>!hole(state.b[j]));
      let steps=0;
      for(const j of column){
        if(j<=i)continue;
        if(state.b[j].h)break;
        if(clear.has(j))steps++;
      }
      const last=column.at(-1);
      const pos=Math.min(last,i+8*steps);
      if(pos<last)next.push(pos);
    }else if(!clear.has(i)&&!(t.kind==='ivy'&&near(i).some(j=>clear.has(j))))next.push(i);
  }
  t.spots=next;
  goal.n=goal.max-next.length;
  if(!next.length)t.seals=[];
}
function afterTrialMove(state,previous,r){
  const t=state.trial;
  if(!t?.spots.length)return;
  const taken=new Set(t.spots);
  const free=i=>!blocked(state.b[i])&&!taken.has(i);
  if(t.kind==='wings'){
    t.spots=t.spots.map(i=>{
      const to=shuffle(near(i).filter(free),r)[0]??i;
      taken.add(to);
      return to;
    });
  }
  if(t.kind==='ivy'&&state.goals[1].n===previous&&state.goals[1].max<7){
    const dest=shuffle(t.spots.flatMap(near).filter(free),r)[0];
    if(dest!=null){t.spots.push(dest);state.goals[1].max++}
  }
}

const costs=[4,5];
const medals=[
 ['fusion','Первый вихрь','Соедините два бонуса','Ветерок','#78eee4','#176370','wind',1],
 ['spark','Звёздная кузница','Создайте 30 бонусов','Луч солнца','#ffd565','#b35722','spark',30],
 ['cascade','Морской прибой','Соберите каскад из 5 волн','Лагуна','#72dbff','#2857b8','wave',5],
 ['pure','Своим умом','Пройдите 3 уровня без подсказки, перемешивания и помощниц','Оливковая ветвь','#b9f686','#367042','leaf',3],
 ['rainbow','Двойная радуга','Соедините две радуги','Опал','#e3afff','#7541af','prism',1],
 ['shapes','Мастер узоров','Победите на всех пяти формах поля','Гранат','#ffa89b','#9b2241','gemstone',5],
 ['duet','Лапка к лапке','Позовите обеих помощниц за один уровень','Медовые лапки','#ffe293','#ac5c25','paw',1],
 ['cats','Свой в доме','Пройдите 10 уровней в теме «Тихий тыгыдык»','Ночная гостья','#baadff','#513794','kitty',10],
 ['firstTrial','За порогом','Завершите первое особое испытание','Янтарный ключ','#ffd073','#875319','keys',1],
 ['combos','Алхимик','Используйте все 10 видов слияний','Сияние льда','#a2faff','#247580','starburst',10],
 ['trials','Семь чудес','Пройдите все 7 видов испытаний','Крылья зари','#ffabd5','#9c3173','wings',7],
 ['wins','Хранитель чар','Завершите 50 уровней','Корона леса','#ffea85','#17755b','crown',50]
];
const countsFor=book=>({
  ...book,firstTrial:book.trials.length,shapes:book.shapes.length,
  trials:book.trials.length,combos:book.combos.length
});
const earned=book=>{const scores=countsFor(book);return medals.filter(m=>scores[m[0]]>=m[7])};
function newBook(){
  return {fusion:0,spark:0,cascade:0,pure:0,rainbow:0,duet:0,cats:0,wins:0,
    shapes:[],trials:[],combos:[],equipped:''};
}
function travel(s,from){
  s.book=from?structuredClone(from.book):newBook();
  s.charge=from?from.charge.slice():[0,0];
  s.run={assisted:false,used:0,finished:false};
  return s;
}
function remember(list,id){if(id&&!list.includes(id))list.push(id)}
function restoreAwards(next,old){
  // Rolling back a board must not roll back the album. Never add counters on import.
  const dest=next.book;
  for(const [key,value] of Object.entries(old.book)){
    if(typeof value==='number')dest[key]=Math.max(dest[key],value);
    if(Array.isArray(value))value.forEach(v=>remember(dest[key],v));
  }
  if(!dest.equipped)dest.equipped=old.book.equipped;
}
function recordWave(state,combo,born){
  if(!state.book)return;
  if(combo){
    state.book.fusion=1;
    remember(state.book.combos,combo);
    if(combo==='rain-rain')state.book.rainbow=1;
  }
  if(born){
    state.book.spark=Math.min(30,state.book.spark+born);
    state.charge=state.charge.map((n,i)=>Math.min(costs[i],n+born));
  }
}
function finishTurn(s,depth,before,r=Math.random){
  s.book.cascade=Math.max(s.book.cascade,Math.min(depth,5));
  afterTrialMove(s,before,r);
}
function recordVictory(s,theme){
  if(s.run.finished||!won(s))return;
  const b=s.book;
  s.run.finished=true;
  b.wins=Math.min(b.wins+1,50);
  if(!s.run.assisted)b.pure=Math.min(3,b.pure+1);
  if(theme==='cats')b.cats=Math.min(10,b.cats+1);
  if(s.shape!=='square')remember(b.shapes,s.shape);
  remember(b.trials,s.trial?.kind);
}
function summon(s,who,r=Math.random){
  if(![0,1].includes(who)||s.charge[who]!==costs[who])return null;
  const locked=ids.filter(i=>s.b[i].h&&!s.trial?.seals.includes(i));
  if(who===1&&!locked.length)return null;
  s.charge[who]=0;s.run.used|=1<<who;s.run.assisted=true;
  if(s.run.used===3)s.book.duet=1;
  if(who===1)return {hits:locked,lines:[]};
  // Pick a random useful lane first, then a different random lane.
  const t=s.trial;
  const targets=t?.spots.length?t.spots:t?.kind==='gates'?[35,36]:locked;
  const chosen=shuffle(targets.slice(),r)[0];
  const first=chosen==null?Math.floor(r()*16):t?.kind==='cargo'||r()<.5?N+col(chosen):row(chosen);
  const second=shuffle(lines.map((_,i)=>i).filter(n=>n!==first),r)[0];
  return {hits:[],lines:[first,second]};
}
