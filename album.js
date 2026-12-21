'use strict';
const $ = s => document.querySelector(s);
const viewer = $('#viewer'), bio = $('#bio'), year = $('#year'), board = $('#board');
const dateFormat = new Intl.DateTimeFormat('ru', {day:'numeric', month:'long',year:'numeric',timeZone:'UTC'});
const dateText = item => dateFormat.format(new Date(item.date)).replace(/\s*г\.$/,'');
let order = album.slice(), visible = [], current = 0;
const pins = ['#d62e2d','#5698b1','#edb128','#489579','#9f79ae','#d54132','#5698b1','#ebaa26'];
const angles = [-3.1,2.1,-1.7,3.2,1.9,-2.5,2.8,-1.6];
for(const y of [...new Set(album.map(p=>p.date.slice(0,4)))].sort().reverse()){
  year.add(new Option(y,y));
}
$('#all span').textContent = album.length;
function fileName(item){
  return item.id+'.webp'+(item.id.startsWith('google-')?'?v=3':'');
}
function draw(){
  visible = order.filter(p=>p.date.startsWith(year.value));
  $('#all').setAttribute('aria-pressed',String(!year.value));
  $('#shuffle').disabled = visible.length<2;
  board.replaceChildren();
  visible.forEach((item,i)=>{
    const card=document.createElement('article');
    card.id='photo-'+item.id;
    card.style.setProperty('--tilt',angles[i%8]+'deg');
    card.style.setProperty('--pin',pins[i%8]);
    card.innerHTML='<button class="open"><img><time></time></button>';
    const img=card.querySelector('img'),time=card.querySelector('time');
    img.alt=item.alt;
    img.loading=i<8?'eager':'lazy';
    img.src='thumbs/'+fileName(item);
    time.dateTime=item.date;
    time.textContent=dateText(item);
    card.querySelector('.open').onclick=()=>show(i);
    board.append(card);
  });
}
function show(index){
  current=(index+visible.length)%visible.length;
  const item=visible[current];
  $('#photo').src='photos/'+fileName(item);
  $('#photo').alt=item.alt;
  $('#counter').textContent=(current+1)+' / '+visible.length;
  $('#viewer time').textContent=dateText(item);
  $('#prev').disabled=$('#next').disabled=visible.length<2;
  if(!viewer.open) viewer.showModal();
}
$('#all').onclick=()=>{year.value='';order=album.slice();draw()};
$('#about').onclick=()=>bio.showModal();
$('#year2021').onclick=()=>{bio.close();year.value='2021';draw();board.scrollIntoView({block:'nearest'})};
year.onchange=draw;
$('#shuffle').onclick=()=>{
  const first=visible[0];
  do {
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
  } while(visible.length>1 && order.find(p=>visible.includes(p))===first);
  draw();
};
$('#prev').onclick=()=>show(current-1);
$('#next').onclick=()=>show(current+1);
viewer.onkeydown=e=>{
  if(e.key==='ArrowRight') show(current+1);
  if(e.key==='ArrowLeft') show(current-1);
};
for(const dialog of [viewer,bio]){
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
}
let start;
viewer.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null};
viewer.ontouchend=e=>{
  if(!start) return;
  const dx=e.changedTouches[0].clientX-start.clientX;
  const dy=e.changedTouches[0].clientY-start.clientY;
  if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5)show(current+(dx<0?1:-1));
  start=null;
};
draw();
