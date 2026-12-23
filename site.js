'use strict';
const $=(s,parent=document)=>parent.querySelector(s);
const $$=(s,parent=document)=>[...parent.querySelectorAll(s)];
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const asset=file=>typeof embedded==='undefined'?file:embedded[file];
const photo=(p,i)=>asset('assets/works/'+p.id+'-'+i+'.webp');
const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
const modal=$('#modal'), inside=$('#inside'), hero=$('.hero'), scene=$('.scene');
let active=0, filter='all', limit=6;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const moveTo=el=>el.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
const noBreak=s=>s.replaceAll(' ','\u00a0');
function menu(open){
  $('#nav').classList.toggle('expanded',open);
  const btn=$('.burger');
  btn.setAttribute('aria-expanded',open);
  btn.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
  $('use',btn).setAttribute('href',open?'#close':'#menu');
  if(!open) $('#useful').open=false;
}
$('.burger').onclick=()=>menu(!$('#nav').classList.contains('expanded'));
document.addEventListener('click',e=>{
  if(!e.target.closest('.header')) menu(false);
  if(!e.target.closest('#useful')) $('#useful').open=false;
  if(!e.target.closest('#spots')) hidePoint();
});
function dialog(type,html){
  menu(false);
  hidePoint();
  modal.className=type;
  inside.innerHTML=html;
  if(!modal.open) modal.showModal();
  inside.scrollTop=0;
  const focus=$('[autofocus]',inside)||$('#dialog-title');
  focus.tabIndex=focus.tagName==='H2'?-1:0;
  focus.focus({preventScroll:true});
}
function dismiss(){
  if(!modal.open)return;
  modal.close();
  if(isModalHash(location.hash)) history.replaceState(null,'',location.pathname+location.search);
}
modal.oncancel=e=>{e.preventDefault();dismiss()};
modal.onclick=e=>{
  const b=modal.getBoundingClientRect();
  if(e.target===modal&&(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom))dismiss();
};
$('.dismiss').onclick=dismiss;
modal.addEventListener('close',()=>{
  if(!modal.open)inside.replaceChildren();
});
function swipe(el,fn){
  let start;
  el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  el.addEventListener('touchend',e=>{
    if(!start||e.touches.length)return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>50&&Math.abs(dx)>1.8*Math.abs(dy))fn(dx>0?-1:1);
    start=null;
  },{passive:true});
}

// Координаты меток заданы в процентах исходного кадра. Учитываем обрезку object-fit.
function placePoints(){
  const img=$$('.pictures img')[active];
  const zoom=Math.max(img.clientWidth/1448,img.clientHeight/1086);
  const ox=(img.clientWidth-1448*zoom)*(active===0?0:.5);
  const oy=(img.clientHeight-1086*zoom)*(active===0 ? .52 : .5);
  $$('.spot').forEach((node,i)=>{
    const [x,y]=offers[active].points[i];
    node.style.left=Math.min(scene.clientWidth-30,ox+x*14.48*zoom)+'px';
    node.style.top=Math.max(32,Math.min(scene.clientHeight-85,oy+y*10.86*zoom))+'px';
  });
  hidePoint();
}
function hidePoint(){
  $('.popover')?.remove();
  $$('.spot').forEach(b=>{
    b.setAttribute('aria-expanded','false');
    b.removeAttribute('aria-describedby');
  });
}
function showPoint(btn,i){
  const wasOpen=btn.getAttribute('aria-expanded')==='true';
  hidePoint();
  if(wasOpen)return;
  const data=offers[active].points[i];
  const pop=document.createElement('div');
  pop.className='popover';
  pop.id='detail';
  pop.innerHTML='<b>'+data[2]+'</b>'+data[3];
  $('#spots').append(pop);
  btn.setAttribute('aria-expanded','true');
  btn.setAttribute('aria-describedby','detail');
  pop.style.left=Math.max(10,Math.min(scene.clientWidth-pop.offsetWidth-10,btn.offsetLeft-pop.offsetWidth/2))+'px';
  pop.style.top=(btn.offsetTop>pop.offsetHeight+44?btn.offsetTop-pop.offsetHeight-32:btn.offsetTop+32)+'px';
}
function setSlide(n){
  active=(n+offers.length)%offers.length;
  const entry=offers[active];
  hero.dataset.service=entry.key;
  $$('nav>a').forEach(a=>{
    if(a.hash==='#'+entry.key)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  $$('.pictures img').forEach((img,i)=>img.setAttribute('aria-hidden',i!==active));
  $('h1').innerHTML=entry.title;
  $('#intro').textContent=entry.description;
  $('#price').textContent=noBreak(entry.price);
  $('#primary span').textContent=entry.action;
  $('#secondary').href=entry.link[0];
  $('#secondary').textContent=entry.link[1];
  $('#position').textContent=(active+1)+' / '+offers.length;
  $('#see-project').href='#project-'+entry.id;
  $('#spots').replaceChildren(...entry.points.map((point,i)=>{
    const b=document.createElement('button');
    b.className='spot';
    b.type='button';
    b.setAttribute('aria-label',point[2]);
    b.setAttribute('aria-expanded','false');
    b.innerHTML=icon('plus');
    b.onclick=()=>showPoint(b,i);
    return b;
  }));
  placePoints();
}
function cycle(by){
  setSlide(active+by);
  setFilter(offers[active].key);
  history.replaceState(null,'','#'+offers[active].key);
}
$$('[data-slide]').forEach(b=>b.onclick=()=>cycle(Number(b.dataset.slide)));
swipe(scene,cycle);
new ResizeObserver(placePoints).observe(scene);
$('#primary').onclick=()=>active===1?navigate('#calc'):order(offers[active].key);
$('#secondary').addEventListener('click',()=>{if(active===1)setFilter('wardrobes')});

// Галерея использует только исходные фото компании, в том числе для первой карточки.
function card(p){
  return '<a class="project" href="#project-'+p.id+'"><span class="frame"><img loading="lazy" src="'+photo(p,p.first)+'" alt="'+p.title+'">'+
    (p.count>1?'<small>'+icon('photos')+p.count+'</small>':'')+'</span><b>'+p.title+icon('diagonal')+'</b></a>';
}
function projects(append=false){
  const list=catalog.filter(p=>filter==='all'||p.category===filter||(filter==='counters'&&p.counter));
  const grid=$('#projects');
  if(!append)grid.replaceChildren();
  const offset=grid.children.length;
  grid.insertAdjacentHTML('beforeend',list.slice(offset,limit).map(card).join(''));
  $('#shown').textContent='Показано '+Math.min(limit,list.length)+' из '+list.length;
  $('#more').hidden=limit>=list.length;
  if(append)grid.children[offset]?.focus({preventScroll:true});
}
function setFilter(value){
  filter=value;
  limit=6;
  $$('#filters button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.category===filter));
  projects();
}
$('#filters').innerHTML=Object.entries(categories).map(([id,title])=>'<button type="button" data-category="'+id+'">'+title+'</button>').join('');
$$('#filters button').forEach(b=>b.onclick=()=>setFilter(b.dataset.category));
$('#more').onclick=()=>{limit+=6;projects(true)};
function project(p){
  let position=0;
  const isCounter=p.counter && (filter==='counters'||(active===2 && offers[active].id===p.id));
  const service=isCounter?'counters':p.category;
  const btnText={kitchens:'Хочу похожую кухню',wardrobes:'Хочу похожий шкаф',counters:'Обсудить столешницу',other:'Обсудить проект'};
  const cover=offers.some(o=>o.id===p.id);
  dialog('lightbox','<div class="viewer"><img id="large" alt=""><div class="arrows" '+(p.count<2?'hidden':'')+'>'+
    '<button class="circle prev" id="back" aria-label="Предыдущее фото">'+icon('arrow')+'</button><span id="index"></span>'+
    '<button class="circle" id="forward" aria-label="Следующее фото">'+icon('arrow')+'</button></div></div>'+
    '<div class="project-bar"><div><p class="note" id="caption"></p><h2 id="dialog-title">'+p.title+'</h2></div>'+
    '<button type="button" class="solid" id="similar">'+btnText[service]+icon('arrow')+'</button></div>');
  function render(by){
    position=(position+p.count+by)%p.count;
    const frame=(p.first+position)%p.count;
    $('#large').src=photo(p,frame);
    $('#large').alt=p.title+', фото '+(position+1);
    $('#index').textContent=(position+1)+' / '+p.count;
    $('#caption').textContent=cover&&frame===p.first?'Фото проекта до обработки обложки':'Фото проекта';
  }
  $('#back').onclick=()=>render(-1);
  $('#forward').onclick=()=>render(1);
  swipe($('.viewer'),render);
  $('#similar').onclick=()=>order(service,p);
  render(0);
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modal.open){hidePoint();menu(false)}
  if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
  const by=e.key==='ArrowRight'?1:-1;
  if(modal.open&&$('#large')){e.preventDefault();$(by>0?'#forward':'#back').click()}
  else if(!modal.open&&scene.contains(e.target)){e.preventDefault();cycle(by)}
});

// Ссылки работают и у автономной страницы, без зависимостей от сервера.
function isModalHash(h){return h.startsWith('#project-')||h==='#calc'}
function route(h){
  if(h==='#calc'){showCalculator();return}
  if(h.startsWith('#project-')){
    const item=catalog.find(p=>h==='#project-'+p.id);
    if(item){project(item);return}
  }
  if(modal.open)modal.close();
  const index=offers.findIndex(o=>h==='#'+o.key);
  if(index!==-1){setSlide(index);setFilter(offers[index].key);moveTo($('#main'));return}
  const target=document.getElementById(h.slice(1));
  if(target?.matches('.answers details'))target.open=true;
  if(target)moveTo(target);
}
function navigate(h){
  const mode=isModalHash(h)||isModalHash(location.hash)?'replaceState':'pushState';
  if(h!==location.hash)history[mode](null,'',h);
  route(h);
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  menu(false);
  if(a.closest('nav') && a.hash==='#works')setFilter('all');
  navigate(a.hash);
});
window.addEventListener('hashchange',()=>route(location.hash||'#kitchens'));

function search(){
  dialog('search-panel','<h2 id="dialog-title">Поиск по сайту</h2><label class="search-line">'+icon('search')+
    '<input aria-label="Поиск" type="search" placeholder="Например, угловая кухня" autofocus></label><div id="results"></div>');
  const links=[['Кухни на заказ','kitchens'],['Шкафы-купе на заказ','wardrobes'],['Столешницы и монтаж','counters'],
    ['Наши работы','works'],['Как сделать замер','measure'],['Калькулятор шкафа','calc'],['Материалы, фартук и фасады','materials'],
    ['Доставка и установка','installation'],['Как мы работаем','process'],['Гарантия','warranty'],['Контакты, телефон и адрес','contacts']];
  const clean=str=>str.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim();
  const input=$('input',inside);
  function draw(){
    const q=clean(input.value).split(' ').map(s=>s.startsWith('кух')?'кух':s.length>5?s.slice(0,-2):s);
    const matches=s=>q.every(w=>clean(s).includes(w));
    const results=links.filter(([label])=>matches(label));
    const found=clean(input.value)?catalog.filter(p=>matches(p.title+' '+categories[p.category])):[];
    $('#results').innerHTML=results.map(([label,id])=>'<a href="#'+id+'">'+label+icon('diagonal')+'</a>').join('')+
      found.map(p=>'<a href="#project-'+p.id+'"><img loading="lazy" src="'+photo(p,p.first)+'" alt="">'+p.title+icon('diagonal')+'</a>').join('')||
      '<p>Совпадений нет. Попробуйте «кухня», «шкаф» или «замер».</p>';
  }
  input.oninput=draw;
  input.onkeydown=e=>{if(e.key==='Enter')$('#results a')?.click()};
  draw();
}
$('[data-search]').onclick=search;
$('#company').onclick=()=>dialog('info','<h2 id="dialog-title">Реквизиты</h2><p>ИНН 5190926357<br>КПП 519001001<br>ОГРН 1105190014600<br>ОКПО 64726527</p>');

const services={kitchens:'Кухня на заказ',wardrobes:'Шкаф-купе',counters:'Столешница и монтаж',other:'Другая мебель'};
function order(service,p=null,estimate=''){
  const titles=Object.entries(services).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('');
  dialog('request','<h2 id="dialog-title">Оставить заявку</h2>'+
    (p?'<div class="reference"><img src="'+photo(p,p.first)+'" alt=""><b>'+p.title+'</b></div>':'')+
    '<form id="request"><label>Что вас интересует<select id="service">'+titles+'</select></label>'+
    (estimate?'<details class="estimate-summary"><summary>Расчёт шкафа</summary><p></p></details>':'')+
    '<label>Размеры и пожелания <textarea rows="3" maxlength="500" id="comment"></textarea></label>'+
    '<div class="pair"><label>Имя<input name="name" autocomplete="given-name" maxlength="55" placeholder="Как к вам обращаться"></label>'+
    '<label>Телефон<input required name="phone" type="tel" autocomplete="tel" maxlength="25" placeholder="+7 (___) ___-__-__"></label></div>'+
    '<p class="note">Подготовим текст для письма или SMS. Вы сможете проверить его и добавить фото перед отправкой.</p>'+
    '<button class="solid" type="submit">Подготовить заявку'+icon('arrow')+'</button></form>'+
    '<div id="message" hidden><p>Проверьте текст. Для отправки откройте почту или SMS и подтвердите отправку в приложении.</p>'+
    '<textarea aria-label="Текст заявки" readonly rows="6"></textarea><div class="send"><a id="mail" class="solid">'+icon('email')+'Открыть почту</a>'+
    '<a id="sms" class="outlined">SMS</a><button id="copy-message" class="outlined" type="button" aria-live="polite">'+icon('copy')+'Копировать</button></div>'+
    '<p class="note">Если приложение не открылось, скопируйте заявку и отправьте на <a href="mailto:info@veglas51.ru">info@veglas51.ru</a> или по номеру <a href="tel:+79022825707">+7 (902) 282-57-07</a>.</p>'+
    '<button class="text-link" type="button" id="edit">Изменить заявку</button></div>');
  const form=$('#request'),message=$('#message'),kind=$('#service'),phone=form.elements.phone;
  kind.value=service;
  if(estimate){
    $('.estimate-summary p').textContent=estimate;
    kind.disabled=true;
  }
  function hint(){
    $('#comment').placeholder=estimate?'Что ещё важно учесть?':{
      kitchens:'Например, угловая кухня 240 × 180 см, нужна установка',
      counters:'Длина и глубина, вырезы под мойку и технику, нужен ли монтаж',
      wardrobes:'Ширина, высота и глубина, число дверей',other:'Что хотите изготовить?'
    }[kind.value];
  }
  hint();kind.onchange=hint;
  phone.oninput=()=>phone.setCustomValidity('');
  form.onsubmit=e=>{
    e.preventDefault();
    const number=phone.value.trim();
    if(!/^\+?[0-9() -]+$/.test(number)||!/^([78]?\d{10})$/.test(number.replace(/\D/g,''))){
      phone.setCustomValidity('Укажите 10 цифр номера или 11 цифр с кодом 7 или 8.');
      phone.reportValidity();return;
    }
    const label=services[kind.value];
    const ref=p?'Пример — '+p.title+' ('+sourcePhoto(p)+')':'';
    const body=['Здравствуйте! Прошу рассчитать стоимость.','Заказ — '+label+'.',ref,estimate,$('#comment').value.trim(),[form.elements.name.value.trim(),number].filter(Boolean).join(', ')].filter(Boolean).join('\n');
    const field=$('textarea',message);
    field.value=body;
    $('#mail').href='mailto:info@veglas51.ru?subject='+encodeURIComponent('Заявка — '+label)+'&body='+encodeURIComponent(body);
    $('#sms').href='sms:+79022825707'+(/iPhone|iPad|iPod/.test(navigator.userAgent)?'&':'?')+'body='+encodeURIComponent(body);
    const copyButton=$('#copy-message');
    copyButton.innerHTML=icon('copy')+'Копировать';
    copyButton.onclick=async()=>{
      try{await navigator.clipboard.writeText(body)}
      catch{
        field.select();
        if(!document.execCommand('copy')){copyButton.textContent='Выделено для копирования';return}
      }
      copyButton.innerHTML=icon('check')+'Скопировано';
    };
    $('#dialog-title').textContent='Текст заявки';
    form.hidden=true;message.hidden=false;inside.scrollTop=0;$('#mail').focus({preventScroll:true});
  };
  $('#edit').onclick=()=>{
    $('#dialog-title').textContent='Оставить заявку';
    form.hidden=false;message.hidden=true;inside.scrollTop=0;$('#comment').focus({preventScroll:true});
  };
}
$$('[data-order]').forEach(b=>b.onclick=()=>order(b.dataset.order||offers[active].key));
setSlide(0);
setFilter('all');
if(location.hash)route(location.hash);
