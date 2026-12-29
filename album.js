// This file contains presentation only. All player data lives with the board.
const companions=[
  ['Безумный тыгыдык','Чёрная кошка пробежит по двум разным линиям. Она выбирает случайные линии, отдавая предпочтение целям. Задетые бонусы тоже сработают.'],
  ['Бархатные лапки','Чёрно-белая кошка снимет один слой с каждой доступной преграды. Замки сначала нужно открыть ключами.']
];
function medalArt(m){
 const [,,,,light,deep,glyph]=m;
 return `<svg class="medallion" viewBox="0 0 100 108" aria-hidden="true" style="color:${light}">
  <path d="M24 60 14 104 33 95 44 107 55 66M76 60 86 104 67 95 56 107 45 66" stroke="url(#sunGold)" stroke-width="2.6" fill="${deep}"/>
  <path d="M30 73 24 96M70 73 76 96" stroke="${light}" stroke-width="3"/>
  <path d="M50 1 62 9 78 9 86 23 98 33 94 47 96 63 82 73 74 86 57 86 50 95 40 86 26 86 18 73 4 63 6 47 2 33 14 23 22 9 38 9Z" fill="url(#sunGold)" stroke="#6b461b" stroke-width="1.7"/>
  <circle cx="50" cy="46" r="38" fill="${deep}" stroke="#54291a" stroke-width="2"/>
  <circle cx="50" cy="46" r="36" fill="url(#glass)" stroke="${light}" stroke-width="2"/>
  <circle cx="50" cy="46" r="32" stroke="#fffebd" stroke-dasharray="1 5" stroke-linecap="round" stroke-width="1.4" fill="none"/>
  <use href="#${glyph}" x="24" y="20" width="52" height="52"/>
  <path d="M29 13 31 20 38 22 31 24 29 32 27 24 20 22 27 20Z" fill="#fffcdc"/>
  <path d="M50 77 57 84 50 92 43 84Z" fill="${light}" stroke="#714126" stroke-width="1.5"/>
 </svg>`;
}
function wearMedal(){
 const active=medals.find(m=>m[0]===state.book.equipped);
 const frame=document.querySelector('.frame');
 frame.classList.toggle('decorated',!!active);
 for(const [k,v] of [['--stone',active?.[4]],['--setting',active?.[5]]]){
   if(v)frame.style.setProperty(k,v);else frame.style.removeProperty(k);
 }
 document.querySelector('.logo svg').outerHTML=active?medalArt(active):'<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#sprout"/></svg>';
}
function meter(n,total){
 return '<div class="progressLine"><span class="track"><i style="width:'+100*Math.min(1,n/total)+'%"></i></span><b>'+Math.min(n,total)+' / '+total+'</b></div>';
}
function renderAlbum(){
 const album=$('album'),book=state.book,values=countsFor(book);
 const done=earned(book);
 album.querySelector('.albumSummary').innerHTML=meter(done.length,medals.length)+'<p>Выберите медаль, чтобы украсить поле и эмблему игры.</p>';
 const rows=album.querySelector('.honours');
 rows.replaceChildren();
 for(const medal of medals){
   const [key,name,goal,reward,,,,limit]=medal;
   const got=done.includes(medal),equipped=key===book.equipped;
   const card=document.createElement('button');
   card.className='honour'+(got?' earned':'');
   card.setAttribute('aria-pressed',String(equipped));
   card.innerHTML=medalArt(medal)+'<strong>'+name+'</strong><span>'+goal+'</span>'+
     (got?'<small>'+(equipped?'✓ На поле':'Получено')+' · '+reward+'</small>':meter(values[key],limit));
   card.onclick=()=>{
     let text=goal+'. Награда — медаль и рамка «'+reward+'».';
     if(key==='combos')text=goal+'. '+Object.entries(combinations).map(([k,v])=>(book.combos.includes(k)?'✓ ':'')+v[0]).join(' · ');
     if(key==='trials')text=goal+'. '+challenges.map(id=>(book.trials.includes(id)?'✓ ':'')+trials[id][0]).join(' · ');
     if(key==='shapes')text=goal+'. '+forms.map(id=>(book.shapes.includes(id)?'✓ ':'')+silhouettes[id][0]).join(' · ');
     detailView(medalArt(medal),name,text,meter(values[key],limit),got?(equipped?'Снять медаль':'Надеть · '+reward):'К наградам',()=>{
       if(!got)return;
       book.equipped=equipped?'':key;
       wearMedal();renderAlbum();save();
     });
   };
   rows.append(card);
 }
}
function detailView(emblem,title,text,progressText,action,apply){
 const dialog=$('detail');
 $('detailEmblem').innerHTML=emblem;
 $('detailTitle').textContent=title;
 $('detailNote').textContent=text;
 $('detailMeter').innerHTML=progressText;
 const btn=dialog.querySelector('.primary');
 btn.textContent=action;
 btn.onclick=()=>{dialog.close();apply?.()};
 dialog.showModal();
}
function showChallenge(){
 if(!state.trial||busy||drag)return;
 const g=state.goals[1], [name,about]=trials[g.id];
 const desc=g.id==='cargo'?about.replace('Доставьте оба груза к нижнему краю.',delivery[place.id][2]):about;
 detailView(goalArt(g,place),'Испытание · '+name,desc,meter(g.n,g.max),'К игре');
}
function drawHelpers(){
 for(const [who,[name]] of companions.entries()){
   const btn=$('helper'+who),num=state.charge[who],ready=num===costs[who];
   btn.style.setProperty('--fuel',num/costs[who]*360+'deg');
   btn.classList.toggle('ready',ready);
   const status=ready?'Готово':num+' / '+costs[who];
   btn.querySelector('small').textContent=ready?'✓':num+'/'+costs[who];
   btn.setAttribute('aria-label',name+' · '+status);
   btn.title=name+' · '+status;
 }
}
function wireJourney(){
 document.body.style.setProperty('--portraits','url("'+imagePath('cats-icons.webp')+'")');
 $('medalsMenu').onclick=()=>openChoice(()=>{
   renderAlbum();
   $('medalsMenu').querySelector('i').hidden=true;
   $('toggleMenu').classList.remove('newMedal');
   $('album').showModal();$('album').scrollTop=0;
 });
 for(const id of ['album','detail'])$(id).querySelector('.close').onclick=()=>$(id).close();
 for(const [who,[name,description]] of companions.entries()){
   $('helper'+who).onclick=()=>{
     if(busy||drag||document.querySelector('dialog[open]'))return;
     const ready=state.charge[who]===costs[who];
     const useful=!who||state.b.some((t,i)=>t.h&&!state.trial?.seals.includes(i));
     const help=!useful?'Сейчас нет доступных преград. Заряд сохранится.':ready?'': 'Создавайте бонусы для зарядки. Заряд переходит на следующий уровень.';
     detailView('<i class="portrait '+(who?'white':'')+'"></i>',name,description+' '+help,meter(state.charge[who],costs[who]),
       ready&&useful?'Позвать кошку':'К игре',()=>{if(ready&&useful)useHelper(who)});
   };
 }
}
function markCell(i){
 const t=state.trial;
 if(!t)return '';
 if(t.seals.includes(i))return 'seal';
 if(t.kind==='gates')return i===27||i===28?'outlet':i===35||i===36?'inlet':'';
 if(t.kind==='paint')return t.spots.includes(i)?'':'painted';
 if(t.spots.includes(i))return t.kind;
 if(t.kind==='cargo'&&t.spots.some(j=>col(i)===col(j))&&(row(i)===7||hole(state.b[i+8])))return 'exitPoint';
 return '';
}
function markerArt(mark){
 if(!mark||mark==='painted')return '';
 if(mark==='cargo')return cargoArt(place);
 if(mark==='exitPoint')return '<span class="destination" aria-hidden="true"><i class="piece p'+delivery[place.id][1]+'"></i></span>';
 if(['inlet','outlet'].includes(mark))return '<i class="passage" aria-hidden="true"></i>';
 return icon(mark,'tokenMark');
}
function journeyHeader(){
 const loc=$('location');
 loc.textContent=state.trial?'Испытание · '+trials[state.trial.kind][0]:place.title;
 loc.classList.toggle('challenge',!!state.trial);
 loc.onclick=state.trial?showChallenge:null;
 loc.tabIndex=state.trial?0:-1;
 if(state.trial)loc.setAttribute('role','button');else loc.removeAttribute('role');
 loc.onkeydown=e=>{if(state.trial&&['Enter',' '].includes(e.key)){e.preventDefault();showChallenge()}};
 board.setAttribute('aria-label','Игровое поле · '+(silhouettes[state.shape]?.[0]||'Квадрат'));
 drawHelpers();wearMedal();
}
function announceAwards(before){
 const gained=earned(state.book).filter(m=>!before.includes(m));
 if(!gained.length)return;
 $('medalsMenu').querySelector('i').hidden=false;
 $('toggleMenu').classList.add('newMedal');
 const summary='Награда · '+gained.map(m=>m[1]).join(' · ');
 if(!won(state)){toast(summary,2600);return}
 const dialog=arrival.open?arrival:end;
 const banner=document.createElement('div');
 banner.className='earnedBanner';
 banner.innerHTML=medalArt(gained[0])+'<span>'+summary+'</span>';
 dialog.querySelector('.primary').before(banner);
 dialog.addEventListener('close',()=>banner.remove(),{once:true});
}

// The physical destination and the carried token follow the selected theme.
const delivery={
 forest:[0,1,'Опустите яблоки к листьям.'],desert:[5,0,'Доставьте янтарь к опунциям.'],
 ocean:[3,4,'Опустите жемчужины в ракушки.'],ice:[2,3,'Доставьте звёзды к снежинкам.'],
 volcano:[4,5,'Доставьте обсидиан к пламени.'],sakura:[4,3,'Опустите цветы сакуры к чайникам.'],
 mushroom:[5,1,'Доставьте тыквы к папоротникам.'],cave:[3,4,'Опустите алмазы к аметистам.'],
 jungle:[3,0,'Проведите бабочек к цветам.'],sky:[4,3,'Доставьте звёзды к облакам.'],
 pharmacy:[2,4,'Опустите таблетки во флаконы.'],holiday:[4,1,'Положите подарки под ёлки.'],
 cats:[0,1,'Закатите клубки в салатовые коробки.']
};
function cargoArt(location){
 return '<span aria-hidden="true" class="parcel"><i class="piece p'+delivery[location.id][0]+'"></i></span>';
}
function moveCargo(old,step){
 for(const from of old){
   const to=state.trial.spots.find(i=>col(i)===col(from));
   if(to===from)continue;
   let target=to,node;
   if(to!=null)node=cells[to].querySelector('.parcel');
   else{
     target=lines[8+col(from)].filter(i=>!hole(state.b[i])).at(-1);
     node=document.createElement('span');
     node.className='delivered';node.innerHTML=cargoArt(place);cells[target].append(node);
   }
   if(!node)continue;
   const end=to==null?'scale(.15)':'scale(1)';
   const anim=node.animate([{transform:'translateY('+((row(from)-row(target))*step)+'px)'},{transform:'scale(1.11)',offset:.78},{transform:end}],240);
   if(to==null)anim.onfinish=()=>node.remove();
 }
}
function animateWings(old){
 const step=stepSize();
 state.trial.spots.forEach((to,k)=>{
    if(old[k]===to)return;
    const dx=(col(old[k])-col(to))*step,dy=(row(old[k])-row(to))*step;
    animate(cells[to].querySelector('.tokenMark'),[{translate:dx+'px '+dy+'px'},{translate:dx/2+'px '+(dy/2-9)+'px'},{translate:'0 0'}],300);
 });
}
async function traceLines(lanes){
 const step=stepSize();
 for(const n of lanes){
   const path=document.createElement('span'),vertical=n>=8;
   path.className='dashPath'+(vertical?' vertical':'');
   path.style[vertical?'left':'top']=(n%8)*12.5+'%';
   path.innerHTML='<span class="portrait"></span>';
   $('fx').append(path);
   const cat=path.firstElementChild;
   const axis=vertical?'Y':'X';
   cat.animate([{transform:'translate'+axis+'(-100%)'},{transform:'translate'+axis+'('+(step*8)+'px)'}],360);
   path.animate([{opacity:0},{opacity:1,offset:.25},{opacity:1,offset:.73},{opacity:0}],420).onfinish=()=>path.remove();
   await sleep(125);
 }
 await sleep(165);
}
