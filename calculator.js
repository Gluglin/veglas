'use strict';
// Тарифы и границы взяты из публичной версии veglas51.ru/calculator/.
// Незаполненный тариф никогда не попадает в сумму как бесплатная дверь.
const doorMaterials=[
  ['ЛДСП',4000],['Зеркало',6500],['ЛДСП + зеркало',9500],['Фотопечать',7000],
  ['Frizz',null],['ЛДСП + Frizz',null],['Ротанг и бамбук',null]
];
const extras=[['Корзины',7500],['Сетки',3600],['Брючницы',8000],['Галстучницы',8000],['Пантографы',23600],['Боковые полки',null]];
function doorRange(width){
  const min=Math.max(2,Math.floor(width/1000)),max=Math.floor(width/450);
  return Array.from({length:max-min+1},(_,i)=>min+i);
}
function calculateWardrobe({width:w,height:h,depth:d,mm,panels,sections,shelves,boxes,doors,rail,items}){
  const rate=mm===16?4000:11000;
  const frame=(w*(panels[0]+panels[1])+h*(panels[2]+panels[3]))*d/1e6*rate;
  const storage=(h*d*Math.max(0,sections-1)+w/Math.max(1,sections)*d*shelves)/1e6*rate+3000*boxes;
  const system=rail*(h>2700?2:1)*doors.length;
  const rates=doors.map(index=>doorMaterials[index][1]);
  const doorsCost=rates.includes(null)?null:system+rates.reduce((sum,r)=>sum+w/doors.length*h/1e6*r,0);
  const additional=items.reduce((sum,n,i)=>sum+n*(extras[i][1]??(300*d/1e6*4000)),0);
  const total=doorsCost===null?null:Math.ceil(frame+storage+doorsCost+additional-1e-8);
  return {frame,storage,doorsCost,additional,total};
}
function showCalculator(){
  const field=(label,name,value=0,min=0,max=20)=>'<label>'+label+'<input type="number" inputmode="numeric" name="'+name+'" required min="'+min+'" max="'+max+'" step="1" value="'+value+'"></label>';
  const options=(list,chosen)=>list.map(([name,value])=>'<option value="'+value+'" '+(value===chosen?'selected':'')+'>'+name+'</option>').join('');
  const select=(label,name,choices,chosen)=>'<label>'+label+'<select name="'+name+'">'+options(choices,chosen)+'</select></label>';
  const panelNames=['Крышка','Дно','Левая стенка','Правая стенка'];
  const types=[['Корпусный','free'],['В нишу','niche'],['В угол','corner'],['Свой вариант','custom']];
  const layouts={free:[1,1,1,1],niche:[0,0,0,0],corner:[1,1,1,0]};
  const doorOptions=doorMaterials.map(([name,rate],i)=>[name+(rate===null?' · по запросу':''),i]);
  dialog('calculator','<h2 id="dialog-title">Калькулятор шкафа‑купе</h2><p class="note">Укажите примерные размеры в миллиметрах. Можно изменить комплектацию.</p>'+
    '<form id="wardrobe"><div class="triple">'+field('Ширина','width',1800,900,5000)+field('Высота','height',2400,1000,2800)+field('Глубина','depth',600,350,1200)+'</div>'+
    '<div class="pair">'+select('Конструкция','layout',types)+select('Толщина ЛДСП','thickness',[['16 мм',16],['25 мм',25]])+'</div>'+
    '<div id="panels" hidden>'+panelNames.map((name,i)=>'<label><input type="checkbox" name="side'+i+'" checked>'+name+'</label>').join('')+'</div>'+
    '<div class="pair">'+select('Двери, шт.','count',[])+select('Раздвижная система','rail',[['Raum+',9500],['Absolut Doors',13500]])+'</div><div class="pair" id="doors"></div>'+
    '<details><summary>Секции, полки и ящики</summary><label class="inline"><input type="checkbox" name="standard" checked>Стандартное наполнение</label>'+
    '<div class="triple">'+field('Секции','sections',2)+field('Полки','shelves',10)+field('Ящики','boxes')+'</div></details>'+
    '<details><summary>Дополнительное оснащение</summary><div class="triple">'+extras.map(([name],i)=>field(name,'extra'+i)).join('')+'</div></details>'+
    '<div class="subtotal"></div><p role="alert" id="warning"></p>'+
    '<div class="total"><div><p class="note">Без доставки и установки</p><output aria-live="polite"></output></div>'+
    '<button class="solid" type="submit">Обсудить расчёт'+icon('arrow')+'</button></div></form>');
  const form=$('#wardrobe'), el=form.elements, get=name=>Number(el.namedItem(name).value);
  let estimate='';
  function update(){
    const w=get('width'),h=get('height'),d=get('depth');
    const preset=layouts[el.layout.value];
    $('#panels').hidden=!!preset;
    const panels=preset||panelNames.map((_,i)=>Number(el.namedItem('side'+i).checked));
    const standard=el.standard.checked;
    for(const [key,value] of Object.entries({sections:2,shelves:2+Math.floor(h/300),boxes:0})){
      el.namedItem(key).disabled=standard;
      if(standard)el.namedItem(key).value=value;
    }
    const invalid=Array.from(el).find(e=>e.willValidate&&!e.validity.valid);
    $('button[type=submit]',form).disabled=!!invalid;
    if(invalid){
      $('#warning').textContent=invalid.closest('label').firstChild.textContent+' — введите целое число от '+invalid.min+' до '+invalid.max+'.';
      $('output',form).textContent='—';
      $('.subtotal').textContent='';
      return;
    }
    const range=doorRange(w), n=range.includes(get('count'))?get('count'):range[0];
    const signature=range.join(',');
    if(el.count.dataset.range!==signature){
      el.count.innerHTML=options(range.map(i=>[i,i]),n);
      el.count.dataset.range=signature;
    }
    const container=$('#doors');
    while(container.children.length>n)container.lastElementChild.remove();
    while(container.children.length<n){
      const index=container.children.length+1;
      container.insertAdjacentHTML('beforeend',select('Дверь '+index,'door'+index,doorOptions,2));
    }
    const doors=$$('#doors select').map(s=>Number(s.value)), items=extras.map((_,i)=>get('extra'+i));
    const result=calculateWardrobe({width:w,height:h,depth:d,panels,mm:get('thickness'),sections:get('sections'),shelves:get('shelves'),boxes:get('boxes'),doors,rail:get('rail'),items});
    const price=result.total===null?'По запросу':'≈ '+money(result.total);
    $('#warning').textContent=result.total===null?'Для этой отделки цену нужно уточнить у мастера.':'';
    $('output',form).textContent=price;
    $('.subtotal').innerHTML=[['Каркас',result.frame],['Наполнение',result.storage],['Двери',result.doorsCost],['Оснащение',result.additional]]
      .map(([name,cost])=>'<span>'+name+'<b>'+(cost===null?'По запросу':money(Math.round(cost)))+'</b></span>').join('');
    estimate=[w+' × '+h+' × '+d+' мм, ЛДСП '+get('thickness')+' мм.',el.layout.selectedOptions[0].text+
      (preset?'':' ('+(panelNames.filter((_,i)=>panels[i]).join(', ')||'без панелей')+')')+'.',
      n+' дв., '+el.rail.selectedOptions[0].text+' — '+doors.map(i=>doorMaterials[i][0]).join(', ')+'.',
      'Секций — '+get('sections')+', полок — '+get('shelves')+', ящиков — '+get('boxes')+'.',
      ...extras.flatMap(([label],i)=>items[i]?[label+' — '+items[i]+'.']:[]),
      'Ориентир без доставки и установки — '+price+'.'].join('\n');
  }
  form.addEventListener('input',update);
  form.onsubmit=e=>{e.preventDefault();update();if(form.checkValidity())order('wardrobes',null,estimate)};
  update();
}
