// The save format uses 'ice' for all obstacles. Only the presentation varies.
// Each position is a cell in the 3 x 3 transparent sprite sheet. Ice remains vector art.
function shell(name,task,nearby,slot,tint,shade){
  return {name,task,nearby,tint,shade,position:slot==null?'0% 0%':(slot%3)*50+'% '+Math.floor(slot/3)*50+'%'};
}
const shells={
  forest:shell('Корни','Распутать корни','с корнями',0,'#ffce84','#79421e'),
  desert:shell('Песчаник','Разбить песчаник','с песчаником',1,'#ffe1a0','#93431c'),
  ocean:shell('Водоросли','Убрать водоросли','с водорослями',2,'#84ffcd','#006153'),
  ice:shell('Лёд','Разбить лёд','со льдом',null,'#d7ffff','#15528d'),
  volcano:shell('Базальт','Расколоть базальт','с базальтом',3,'#ffaf5b','#86270f'),
  sakura:shell('Ветви','Раздвинуть ветви','с ветвями',4,'#ffcde3','#963957'),
  mushroom:shell('Грибница','Убрать грибницу','с грибницей',5,'#ffe9c8','#914924'),
  cave:shell('Аметист','Расколоть аметист','с аметистом',6,'#e5bfff','#62319e'),
  jungle:shell('Лианы','Срезать лианы','с лианами',7,'#d9ff82','#286621'),
  sky:shell('Тучи','Развеять тучи','с тучами',8,'#fff3c0','#4d5596')
};
// Save data uses stable color indices. Biome art and text are derived from the level.
const places = [
  ['forest','Зачарованный лес','Яблоко Лист Звезда Капля Цветок Жёлудь','Яблоки Листья Звёзды Капли Цветы Жёлуди',
   '164356 103649 0b333b 061f2b 9aefba 26b09a','45%'],
  ['desert','Золотая пустыня','Опунция Кактус Солнце Скарабей Цветок Янтарь','Опунции Кактусы Солнца Скарабеи Цветы Янтарь',
   '663e50 523046 512d40 2e192d ffd980 f27b4d','26%'],
  ['ocean','Коралловый океан','Морская_звезда Морская_улитка Рыбка Жемчужина Ракушка Коралл','Звёзды Улитки Рыбки Жемчуг Ракушки Кораллы',
   '14517a 103d65 0b4563 071d40 7df5fa 15adcf','18%'],
  ['ice','Ледяные земли','Ягода Сосулька Звезда Снежинка Кристалл Шишка','Ягоды Сосульки Звёзды Снежинки Кристаллы Шишки',
   '305079 253964 263f6c 141e44 9efaff 5397ff','25%'],
  ['volcano','Вулканические острова','Лава Лист Молния Волна Обсидиан Пламя','Лава Листья Молнии Волны Обсидиан Пламя',
   '623745 492836 512332 230f20 ffd474 f25639','17%'],
  ['sakura','Сад сакуры','Фонарик Бамбук Веер Чайник Сакура Карп','Фонарики Бамбук Веера Чайники Сакура Карпы',
   '653a60 4f304e 63314e 301934 ffd2ed f0799b','19%'],
  ['mushroom','Грибное королевство','Мухомор Папоротник Лисичка Гриб Раковина Тыква','Мухоморы Листья Лисички Грибы Раковины Тыквы',
   '334568 283255 383454 1b1b34 f8b8ff c262ec','14%'],
  ['cave','Кристальные пещеры','Рубин Изумруд Звезда Алмаз Аметист Топаз','Рубины Изумруды Звёзды Алмазы Аметисты Топазы',
   '453d74 322a5a 3b2a63 171339 dbc3ff 9371ff','21%'],
  ['jungle','Тропические джунгли','Гибискус Хамелеон Банан Бабочка Ягода Манго','Гибискусы Хамелеоны Бананы Бабочки Ягоды Манго',
   '14574b 0c403b 104538 06251f c7f771 39c37c','74%'],
  ['sky','Небесные острова','Воздушный_шар Перо Месяц Облако Звезда Крыло','Шары Перья Месяцы Облака Звёзды Крылья',
   '415285 33416f 354273 202441 fff1b5 feac74','25%'],
].map(([id,title,single,plural,palette,focus])=>({
  id,title,labels:single.split(' ').map(s=>s.replaceAll('_',' ')),names:plural.split(' '),
  colors:palette.split(' ').map(hex=>'#'+hex),focus,shell:shells[id]
}));

function placeFor(level){
  const chapter=Math.floor((level-1)/10);
  const cycle=Math.floor(chapter/places.length);
  if(!cycle)return places[chapter];
  // The last entry is stable within each shuffled cycle so the next first never repeats.
  const order=n=>n?shuffle([...places],rng(0x2a31+n)):places;
  const route=order(cycle);
  if(order(cycle-1).at(-1)===route[0])[route[0],route[1]]=[route[1],route[0]];
  return route[chapter%places.length];
}

// A fixed visual theme overrides the artwork only. The route and saved tile IDs stay intact.
const pharmacy={
  id:'pharmacy',title:'Лунная аптека',focus:'0%',
  labels:['Капсула','Аптечный крест','Таблетка','Капля','Флакон','Сердце'],
  names:['Капсулы','Кресты','Таблетки','Капли','Флаконы','Сердца'],
  colors:['#155269','#103e55','#154c59','#072235','#a9ffed','#29cbba'],
  shell:shell('Блистеры','Вскрыть блистеры','с блистером',null,'#ccfffa','#126778')
};
const holiday={
  id:'holiday',title:'Канун чуда',focus:'3%',
  labels:['Шапка Санты','Ёлка','Колокольчик','Ёлочный шар','Подарок','Пряник'],
  names:['Шапки','Ёлки','Колокольчики','Шары','Подарки','Пряники'],
  colors:['#334e7b','#253965','#263766','#111b41','#ffe6a0','#ec655f'],
  shell:shell('Ленты','Развязать ленты','с лентой',null,'#ffda8c','#a21939')
};
const cats={
  id:'cats',title:'Тихий тыгыдык',focus:'48%',
  labels:['Красный клубок','Салатовая коробка','Чёрная кошка','Чёрно-белая кошка','Щётка','Рыбка'],
  names:['Клубки','Коробки','Угольки','Белолапки','Щётки','Рыбки'],
  colors:['#427171','#345b60','#294f50','#142e39','#ffe097','#e68c58'],
  shell:shell('Нитки','Распутать нитки','с нитками',null,'#b7fff4','#11685f')
};
const themes=new Map([['biomes',placeFor],['pharmacy',()=>pharmacy],['holiday',()=>holiday],['cats',()=>cats]]);
let activeTheme='biomes';
function appearanceFor(level){return themes.get(activeTheme)(level)}

const embeddedArt=/* EMBED */{};
// A short blob URL keeps embedded HTML data out of inherited CSS values.
const localImages=new Map();
function imagePath(file){
  const data=embeddedArt[file];
  if(!data)return './'+file;
  if(!localImages.has(file)){
    const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0));
    localImages.set(file,URL.createObjectURL(new Blob([bytes],{type:'image/webp'})));
  }
  return localImages.get(file);
}
// An installed iPhone app can report a viewport short by the status bar height.
// Only use screen dimensions for a full-width standalone window in its current orientation.
function syncAppHeight(){
  const root=document.documentElement;
  let h=0;
  if(navigator.standalone || matchMedia('(display-mode: standalone)').matches){
    h=innerHeight;
    if(navigator.standalone && Math.abs(screen.width-innerWidth)<=1 &&
       screen.height>h && screen.height-h<=100)h=screen.height;
  }
  root.style.setProperty('--app-height',h+'px');
}
syncAppHeight();
for(const event of ['resize','orientationchange','pageshow'])
  window.addEventListener(event,syncAppHeight);
window.visualViewport?.addEventListener('resize',syncAppHeight);

const sceneryKeys=['light','dark','surface','shade','high','low'];
document.documentElement.style.setProperty('--shells','url("'+imagePath('shells.webp')+'")');
function decorate(node,place,landscape){
  node.dataset.biome=place.id;
  const style=node.style;
  const file=place.id+'-icons.webp';
  style.setProperty('--tokens','url("'+imagePath(file)+'")');
  style.setProperty('--shell-position',place.shell.position);
  style.setProperty('--shell-tint',place.shell.tint);
  style.setProperty('--shell-shade',place.shell.shade);
  if(!landscape)return;
  const canvas=node===document.body?document.documentElement.style:style;
  canvas.setProperty('--scene','url("'+imagePath(place.id+'.webp')+'")');
  canvas.setProperty('--focus',place.focus);
  sceneryKeys.forEach((key,i)=>canvas.setProperty('--'+key,place.colors[i]));
}

function atmosphere(container,place){
  container.replaceChildren();
  const random=rng(815+places.indexOf(place));
  const count=place===cats?9:place===holiday?(innerWidth<650?34:64):(innerWidth<650?16:27);
  const particles=document.createDocumentFragment();
  for(let i=0;i<count;i++){
    const item=document.createElement('i');
    const duration=6+random()*9;
    item.style.cssText='left:'+random()*100+'%;top:'+random()*100+'%;--depth:'+
      (.46+random()*.8)+';--dx:'+(random()*16-8)+'vw;animation-duration:'+duration+
      's;animation-delay:-'+random()*duration+'s';
    particles.append(item);
  }
  container.append(particles);
}

let preload=[],preparedId='';
function prepare(place){
  if(preparedId===place.id)return;
  preparedId=place.id;
  preload=[place.id+'-icons.webp',place.id+'.webp'].map(file=>{
    const picture=new Image();
    picture.decoding='async';
    picture.fetchPriority='low';
    picture.src=imagePath(file);
    return picture;
  });
}
function enterPlace(level){
  const place=appearanceFor(level);
  if(document.body.dataset.biome!==place.id){
    decorate(document.body,place,true);
    document.querySelector('meta[name="theme-color"]').content=place.colors[3];
    atmosphere(document.getElementById('weather'),place);
    document.getElementById('location').textContent=place.title;
    for(const item of document.querySelectorAll('.corner use'))
      item.setAttribute('href',place===cats?'#pawCorner':place===holiday?'#holidayCorner':place===pharmacy?'#clinicCorner':'#corner');
  }
  // One level ahead of the final puzzle, give the next landscape time to load.
  const nextLevel=level+(10-(level-1)%10);
  if(nextLevel-level<=2&&appearanceFor(nextLevel)!==place)prepare(appearanceFor(nextLevel));
  else{preload=[];preparedId=''}
  return place;
}

function revealPlace(dialog,level){
  const place=appearanceFor(level+1);
  dialog.querySelector('.kicker').textContent=activeTheme==='biomes'?'Новая локация':'Глава '+(level/10+1);
  decorate(dialog,place,true);
  if(place!==cats)atmosphere(dialog.querySelector('.motes'),place);
  dialog.querySelector('h1').textContent=place.title;
  dialog.querySelector('.completed').textContent='Уровень '+level+' пройден';
  dialog.querySelector('button').textContent='Играть · Уровень '+(level+1);
  const pieces=dialog.querySelector('.collection');
  pieces.replaceChildren();
  for(let i=0;i<6;i++){
    const holder=document.createElement('span');
    holder.style.setProperty('--i',i);
    const piece=document.createElement('i');
    piece.className='piece p'+i;
    holder.append(piece);pieces.append(holder);
  }
}
