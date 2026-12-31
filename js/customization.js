// Набор задаёт пять независимых деталей. Личные данные не входят в комплект.
// [код, название, тон, свет, акцент, мотив, коллекция, Premium]
const LOOKS=[
  ["souls","Пленённые души","111113","bbc3cc","767985","ghost","dark",false],
  ["boom","Доктор Бум","071e10","9efa6d","22b741","medal","dark",false],
  ["doom","Доктор Дум","082415","84ff35","20bf36","chip","dark",true],
  ["raven","Фиолетовый шторм","211343","d3a1ff","8555df","feather","space",false],
  ["leopard","Снежный барс","1b2837","cdf6ff","8baeca","diamond","nature",true],
  ["eclipse","Кровавая луна","2a080d","ff704e","c7252b","bat","dark",true],
  ["koi","Карпы кои","083347","ffd996","f8845c","wave","nature",false],
  ["bloom","Цветение","462038","ffc1db","de75ac","petal","nature",false],
  ["megalodon","Мегалодон","062338","7fe8ff","3785da","foam","nature",true],
  ["mercury","Жидкий хром","181b22","ecf4ff","97acd5","blade","street",false],
  ["amber","Дикий мёд","3f2709","ffe282","e39927","honey","nature",true],
  ["neoncity","Ночной город","141b42","53e8ff","f457ff","glitch","street",true],
  ["velvet","Чёрная роза","360911","ff7488","b92e56","rose","dark",true],
  ["seraph","Серафим","2c3041","fff1c8","d0b188","plume","space",true],
  ["flame","Адское пламя","301405","ffca55","f24910","ember","dark",true],
  ["mallow","Лавандовый сон","39264f","facaff","c0a1ff","heart","soft",false],
  ["jelly","Биолюминесценция","042d3a","77fff0","309bdf","bubble","nature",true],
  ["wyrm","Обсидиановый дракон","0a262a","47f4e3","408691","scale","dark",true],
  ["kitsune","Кицунэ","381116","ff8661","f8ce81","rune","dark",true],
  ["prism","Призма","292457","c7a6ff","7cebff","wing","soft",true],
  ["widow","Чёрная вдова","200f1c","ff5678","aaafc5","web","dark",true],
  ["grove","Светлячки","0f311b","dbfa73","5ad28c","leaf","nature",false],
  ["crescent","Лунная колыбель","101d45","ffd58a","8d9dff","star","space",true],
  ["vinyl","Винил","28153f","f583ff","8853f3","sound","street",true],
  ["ice","Ледник","113353","affaff","5eb1ff","crystal","nature",true],
  ["fox","Рыжая осень","3c1f11","ffb971","e8763c","maple","soft",true],
  ["paint","Граффити","2b1d3c","ffdf54","ff51b2","spray","street",false],
  ["crane","Красное солнце","35252b","ffe8c9","da5747","ink","soft",true],
  ["chrono","Часовщик","302515","ffd697","b38542","gear","space",true]
].map(([id,name,tone,light,accent,motif,group,prem])=>({
  id,name,tone:'#'+tone,light:'#'+light,accent:'#'+accent,motif,group,prem
}));
const LOOK_MAP=new Map(LOOKS.map(p=>[p.id,p]));
const LOOK_SPECIAL=[
  {id:'jaws',name:'Акульи челюсти',tone:'#152542',light:'#b8eeff',accent:'#498dec',prem:false},
  {id:'tabby',name:'Голодный котик',tone:'#3d2318',light:'#ffe5ae',accent:'#e19445',prem:false},
  {id:'iron',name:'Железный человек',tone:'#451015',light:'#ffdd97',accent:'#ba3826',prem:false}
];
const AV_FRAMES=[{id:'',name:'Без рамки'},...LOOK_SPECIAL,...LOOKS];
const AV_FRAME_MAP=Object.fromEntries(AV_FRAMES.map(f=>[f.id,f]));
const PROFILE_WALLPAPERS=[{id:'',name:'Без обоев'},...LOOKS];
const PROFILE_FX=[{id:'',name:'Без эффекта'},...LOOKS];
const NAME_PLATES=[{id:'',name:'Без плашки'},...LOOKS];
const LOOK_FIT={
  boom:[177,176,124],
  doom:[175,167,107],
  raven:[176,178,123],
  leopard:[168,157,118],
  souls:[169,162,113],
  eclipse:[179,188,109],
  koi:[164,173,104],
  bloom:[175,164,117],
  megalodon:[164,165,109],
  mercury:[180,176,111],
  amber:[170,172,110],
  neoncity:[177,155,108],
  velvet:[168,159,115],
  seraph:[178,167,107],
  flame:[175,168,108],
  mallow:[176,187,103],
  jelly:[165,178,108],
  wyrm:[170,181,108],
  kitsune:[162,177,109],
  prism:[181,178,118],
  widow:[157,159,101],
  grove:[177,157,98],
  crescent:[170,163,103],
  vinyl:[175,160,103],
  ice:[177,158,106],
  fox:[174,181,106],
  paint:[175,178,108],
  crane:[177,170,117],
  chrono:[174,191,116],
  jaws:[181,184,105],
  iron:[177,184,99],
  tabby:[177,179,113],
};
// У старых клиентов остаются корректные значения в хранилище. Преобразуем
// только для вывода и нового черновика, без фоновых записей в аккаунты.
const LOOK_OLD={
  shark:'jaws',ironman:'iron',cat:'tabby',cathood:'tabby',cutecat:'tabby',catears:'leopard',
  nerd:'mercury',soulfire:'flame',cobweb:'widow',blood:'eclipse',inkburst:'paint',venom:'wyrm',
  cloudmoon:'crescent',bubble:'jelly',sakura:'bloom',bunny:'mallow',heartsparkle:'prism',angelic:'seraph',
  wings:'seraph',contour:'mercury',hw_graveyard:'eclipse',hw_bloodmoon:'eclipse',
  spider:'widow',shards:'prism',frost:'ice',symbiote:'wyrm',hw_web:'widow',hw_graves:'eclipse',
  hw_mist:'raven',hw_moon:'crescent',web:'widow',hw_groundfog:'raven',hw_leaves:'fox',
  hw_blood:'velvet',skull:'souls',stars:'crescent',hw_moonbats:'crescent',hw_webs:'widow',
  elephant:'grove',hippo:'koi',giraffe:'amber',eagle:'seraph'
};
function _lookId(id,frame=false){
  if(typeof id!=='string')return '';
  const key=Object.hasOwn(LOOK_OLD,id)?LOOK_OLD[id]:id;
  return (frame?Object.hasOwn(AV_FRAME_MAP,key):LOOK_MAP.has(key))?key:'';
}
function _avFrameParse(val){
  const [id,,fx,np]=String(val||'').split('|');
  return {id:_lookId(id,true),color:'',fx:_lookId(fx),np:_lookId(np)};
}
function _cosJoin(o){return [o.id,'',o.fx,o.np].join('|').replace(/\|+$/,'');}
function _cosDraft(){return _avFrameParse(_spDraft?_spDraft.avFrame:myAvFrame);}
function _lookAssets(p){
  return '--look-tone:'+p.tone+';--look-light:'+p.light+';--look-accent:'+p.accent+';';
}
const LOOK_DIR=(document.querySelector('meta[name="slon-art"][content="1"]')?
  location.origin+'/':'')+'img/styles/';
function _lookImage(id,small=false){
  return LOOK_DIR+id+(small?'-sm':'')+'.webp';
}
function _lookFrame(id){return LOOK_DIR+id+'-frame.webp';}
function _lookStyles(el,p){
  for(const key of ['tone','light','accent'])el.style.setProperty('--look-'+key,p[key]);
}
// Локальные движения на ободке. Координаты относятся к текстуре, а не
// к окну браузера, поэтому их не нужно пересчитывать после поворота экрана.
const LOOK_DETAILS={
  doom:'energy',raven:'stars',leopard:'snow',souls:'mist',
  eclipse:'bats',koi:'bubbles',bloom:'petals',megalodon:'bubbles',
  mercury:'glint',amber:'honey',neoncity:'pixels',velvet:'petals',
  seraph:'halo',flame:'energy',mallow:'hearts',jelly:'bubbles',
  wyrm:'gaze',kitsune:'lights',prism:'stars',widow:'drop',grove:'lights',
  crescent:'stars',vinyl:'vinyl',ice:'snow',fox:'petals',paint:'pixels',crane:'cloud',chrono:'cogs'
};
// Собираем точки в три небольшие текстуры. Двигаются только группы целиком.
const _boomLayers=new Map();
function _boomSparks(ring){
  if(_boomLayers.has(ring))return _boomLayers.get(ring);
  const colors=['#73fa22','#22c40d','#67ff32','#031c05','#f0ffce','#1e9708','#0c4e02'];
  let html='';
  for(let j=0;j<3;j++){
    let dots='';
    for(let i=0;i<24;i++){
      const n=i*3+j,theta=(168+((n*91)%204))*Math.PI/180,r=33+(n*17%11);
      const x=ring?50+Math.cos(theta)*r:19+(n*73%81);
      const y=ring?48+Math.sin(theta)*r:8+(n*47%85);
      dots+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+(.42+(n*37%13)*.075).toFixed(2)+'" fill="'+colors[n%colors.length]+'"/>';
    }
    html+='<svg class="boom-dust boom-dust-'+j+'" viewBox="0 0 100 100">'+dots+'</svg>';
  }
  _boomLayers.set(ring,html);return html;
}
function _avFrameDetail(id){
  if(id==='boom')return _boomSparks(true)+'<i class="boom-coin"></i><i class="boom-coin right"></i>';
  const k=LOOK_DETAILS[id];
  if(!k)return '';
  const count={cogs:2,halo:1,cloud:2,glint:1,gaze:1,drop:1,honey:1,vinyl:5,mist:2}[k]||3;
  let html='';
  for(let n=0;n<count;n++){
    if(k==='cogs'){
      html+='<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" stroke-width="4" stroke-dasharray="4.25 3.6"/><circle cx="20" cy="20" r="13.8" stroke-width="1.7"/><path d="M20 6v9m0 10v9M6 20h9m10 0h9M10 10l6 6m8 8 6 6m-20 0 6-6m8-8 6-6" stroke-width="1.7"/></svg>';
    }else if(k==='bats'){
      html+='<svg viewBox="0 0 32 18"><path d="M1 1q8 0 12 6l1-4 2 3 2-3 1 4q4-6 12-6-4 5-4 9-6-2-7 4-2-1-4 3-2-4-4-3-1-6-7-4Q5 6 1 1Z"/></svg>';
    }else if(k==='hearts'){
      html+='<svg viewBox="0 0 24 24"><path d="M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z"/></svg>';
    }else html+='<i></i>';
  }
  return '<span class="orn-detail od-'+k+'">'+html+'</span>';
}

// Центр и радиус окна измерены на текстурах 354×354. Окно совпадает с аватаром
// при любом его размере, а блики, уши и плавники могут выступать наружу.
// Силуэт и шов лицевой пластины заданы в координатах исходника 512 × 512.
// Перспектива действует на жёсткий щиток с отдельной внутренней кромкой.
function _ironContour(points){
  return 'polygon('+points.map(([x,y])=>(x/5.12).toFixed(2)+'% '+(y/5.12).toFixed(2)+'%').join(',')+')';
}
const _ironOutline=_ironContour([
  [256,8],[300,11],[331,17],[364,31],[382,45],[392,83],[398,124],[400,150],[406,167],
  [405,228],[403,255],[395,270],[390,314],[380,364],[371,391],[349,430],[314,471],
  [292,469],[256,473],[220,469],[198,471],[164,430],[141,391],[132,364],[122,314],
  [117,270],[109,255],[106,228],[106,167],[112,150],[114,124],[120,83],[130,45],
  [148,31],[181,17],[212,11]
]);
const _ironPanel=_ironContour([
  [127,59],[147,45],[174,34],[202,26],[218,112],[225,132],[256,134],[287,132],[294,112],
  [310,26],[338,34],[365,45],[385,59],[382,186],[393,245],[388,269],[375,291],
  [342,352],[336,388],[320,405],[307,390],[205,390],[192,405],[176,388],[170,352],
  [137,291],[124,269],[119,245],[130,186]
]);
function _ironHtml(src,quiet){
  const photo='<img class="look-print iron-hull" alt="" draggable="false" decoding="async" '+(quiet?'loading="lazy" ':'')+'src="'+src+'">';
  // В маленькой строке оставляем открытое окно для аватара. В каталоге виден весь шлем.
  if(quiet)return photo;
  return photo+
    '<span class="iron-rim"></span>'+
    '<span class="iron-link"></span><span class="iron-link right"></span>'+
    '<span class="iron-visor">'+
      '<i class="iron-bevel"></i>'+
      '<img class="iron-gold" alt="" draggable="false" decoding="async" src="'+src+'">'+
      '<svg class="iron-eyes" viewBox="0 0 512 512" aria-hidden="true">'+
        '<path d="M136 234 140 218Q175 236 223 244L216 262Q154 260 136 234ZM376 234 372 218Q337 236 289 244L296 262Q358 260 376 234Z"/>'+
      '</svg>'+
      '<span class="iron-under"><svg viewBox="0 0 190 44" fill="none" aria-hidden="true">'+
        '<path fill="#101315" d="M2 5h188l-23 20h-21l-10 11H54L44 25H23Z"/>'+
        '<path stroke="#87817b" stroke-width="2" d="m19 17 10 5h17l10 10h78l10-10h17l10-5M60 11h70m-60 8h50"/>'+
        '<path stroke="#322e28" stroke-width="3" d="M66 25h58M38 12h12m90 0h12"/>'+
        '<path stroke="#c1d5e0" stroke-width="2" d="M30 15h13m104 0h13"/>'+
      '</svg></span>'+
      '<i class="iron-light"></i>'+
    '</span>';
}
// Один цикл на событие. После закрытия выдерживаем случайную паузу.
// Скрытые карточки, снятые рамки и миниатюры таймеров не оставляют.
function _ironSchedule(el,delay){
  clearTimeout(el._ironWait);el._ironWait=0;
  el.classList.remove('iron-cycle');
  if(delay<0||!el._ironReady||!el.isConnected||!el.classList.contains('look-live')||document.hidden||_reduceMotion.matches)return;
  el._ironWait=setTimeout(()=>{
    el._ironWait=0;
    if(el.isConnected&&el.classList.contains('look-live')&&!document.hidden)el.classList.add('iron-cycle');
  },delay);
}
function _ironStart(el){
  el.addEventListener('animationend',e=>{
    if(e.animationName==='ironLift')_ironSchedule(el,8000+Math.round(Math.random()*8000));
  });
  const image=el.querySelector('.iron-hull');
  image.decode().then(()=>{
    el._ironReady=true;
    _ironSchedule(el,1250);
  }).catch(()=>{});
}
function _ironVisibility(){
  for(const el of document.querySelectorAll('slon-ornament.avf-iron.look-live')){
    _ironSchedule(el,document.hidden?-1:1450);
  }
}
document.addEventListener('visibilitychange',_ironVisibility);
_reduceMotion.addEventListener?.('change',_ironVisibility);
function _lookGeometry(id){
  const [x,y,r]=LOOK_FIT[id]||[177,177,112];
  const overlap={prism:17,widow:20,koi:11,bloom:12,grove:10,crane:15,crescent:9,fox:8};
  return {x,y,d:2*(r+(overlap[id]||6))};
}
function _avFrameInner(id,lazy=false){
  if(!id||!Object.hasOwn(AV_FRAME_MAP,id))return '';
  const {x,y,d}=_lookGeometry(id);
  const w=(35400/d).toFixed(2),tx=(50-x*100/d).toFixed(2),ty=(50-y*100/d).toFixed(2);
  const pivot=(x/3.54).toFixed(2)+'% '+(y/3.54).toFixed(2)+'%';
  const pos='width:'+w+'%;height:'+w+'%;left:'+tx+'%;top:'+ty+'%;--pivot:'+pivot+';';
  if(id==='iron'){
    const shell=pos+'--iron-hull:'+_ironOutline+';--iron-edge:'+_ironPanel+';';
    return '<span class="look-fit" style="'+shell+'">'+_ironHtml(_lookFrame(id),lazy)+'</span>';
  }
  const img=(asset,cls='')=>'<img alt="" draggable="false" decoding="async" '+(lazy?'loading="lazy" ':'')+'class="look-print '+cls+'" src="'+_lookFrame(asset)+'">';
  let layers=img(id);
  if(!lazy&&id==='jaws'){
    // Два жёстких сегмента челюсти с общими шарнирами и целыми плавниками.
    layers=img(id,'jaw-head')+img(id,'jaw-bottom')+'<i class="jaw-glint"></i>';
  }else if(!lazy&&id==='tabby'){
    layers=img(id,'tabby-1')+img('tabby2','tabby-2')+img('tabby3','tabby-3')+img('tabby4','tabby-4');
  }else if(!lazy){
    layers+=_avFrameDetail(id)+'<i class="look-shine"></i>';
  }
  return '<span class="look-fit" style="'+pos+'">'+layers+'</span>';
}
function _avFrameApply(host,val,compact=false){
  if(!host)return;
  const {id}=_avFrameParse(val);
  const old=host.querySelector(':scope > .avf');
  if(old&&host.dataset.avframe===id)return;
  old?.remove();
  host.classList.toggle('avf-host',!!id);
  host.classList.toggle('avf-small',!!id&&compact);
  if(!id){
    host.style.removeProperty('--avf-scale');delete host.dataset.avframe;return;
  }
  host.dataset.avframe=id;
  // В маленькой строке загружаем одну открытую позу без наблюдателей и анимаций.
  if(compact){
    const {x,y,d}=_lookGeometry(id);
    const scale=.605*d/Math.max(x,y,354-x,354-y);
    host.style.setProperty('--avf-scale',Math.min(.88,scale).toFixed(3));
  }
  const el=document.createElement(compact?'span':'slon-ornament');
  el.className='avf avf-'+id;el.setAttribute('aria-hidden','true');
  _lookStyles(el,AV_FRAME_MAP[id]);
  el.innerHTML=_avFrameInner(id,compact);host.appendChild(el);
  if(compact)return;
  if(id==='iron')_ironStart(el);
  // Пока все фазы кота не загрузились, держим открытую пасть.
  if(id==='tabby'){
    const frames=[...el.querySelectorAll('.look-print')];
    Promise.all(frames.map(img=>img.decode())).then(()=>el.classList.add('tabby-ready')).catch(()=>{});
  }
}
function _avFrameReveal(host){
  const f=host?.querySelector(':scope > .avf');
  if(!f||_reduceMotion.matches||document.body.classList.contains('perf-noanim'))return;
  f.animate?.([{opacity:0,transform:'scale(.91)'},{opacity:1,transform:'scale(1)'}],
    {duration:255,easing:'cubic-bezier(.15,.87,.29,1)'});
}
function _wallpaperApply(host,raw){
  if(!host)return;
  const id=_lookId(raw);
  if((host.dataset.look||'')===id&&(!id||host.firstChild))return;
  host.classList.toggle('active',!!id);host.dataset.look=id;
  host.replaceChildren();
  if(!id)return;
  const p=LOOK_MAP.get(id);_lookStyles(host,p);
  const layer=document.createElement('slon-ornament');
  layer.setAttribute('aria-hidden','true');
  layer.className='look-wall';
  if(id==='souls'){
    layer.style.setProperty('--ls-art','url("'+_lookImage(id)+'")');
    layer.innerHTML=_lookFxInner(p);
  }else{
    const bg=document.createElement('img');bg.alt='';bg.className='look-picture';bg.decoding='async';
    bg.src=_lookImage(id);layer.append(bg);
  }
  host.append(layer);
}
function _profThemeApply(el,id){
  if(!el)return;
  const p=LOOK_MAP.get(id);
  const old=!p&&id&&THEMES.find(t=>t.id===id);
  if(old)el.dataset.theme=old.id;else delete el.dataset.theme;
  if(p){el.dataset.lookTheme=p.id;_lookStyles(el,p);}else delete el.dataset.lookTheme;
  el.classList.toggle('prof-themed',!!(p||old));
}

// Векторная миниатюра каждого набора используется также в узорах профиля.
const LOOK_GLYPHS={
  medal:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20ZM12 5l1.9 4.5 4.9.4-3.8 3.2 1.2 4.8-4.2-2.6-4.2 2.6L9 13.1l-3.8-3.2 4.9-.4Z',
  ghost:'M4 20V10a8 8 0 0 1 16 0v10l-4-2.8-4 3.2-4-3.2L4 20ZM9 10v2m6-2v2m-5 3q2-2 4 0',
  chip:'M12 2 15 9l7 3-7 3-3 7-3-7-7-3 7-3zM4 7l1-3 3-1m8 18 3-1 1-3',
  feather:'M3 21 15 9M6 17C3 8 12 1 21 3c0 3-1 6-3 8h-4l2 2c-2 3-5 5-10 4Z',
  diamond:'m3 9 4-5h10l4 5-9 12L3 9Zm0 0h18M12 4l-3 5 3 12 3-12z',
  bat:'M2 5Q6 6 9 10l1-3 2 2 2-2 1 3q3-4 7-5l-2 6q-4 0-4 5-3-1-4 4-1-5-4-4 0-5-4-5z',
  wave:'M3 18c5 0 4-12 12-12 4 0 6 2 6 6q-4-4-6-1c-2 4 1 6 5 6M2 21q6-1 9-7 1 6 6 6M3 12l2-2',
  petal:'M12 12C3 11 7 3 9 2l3 2 3-2c2 2 5 9-3 10Zm0 0q1 10-7 7l-2-2v-3q3-5 9-2Zm0 0q8-4 9 3v3l-3 1q-6 2-6-7Zm0 0v9',
  foam:'M3 20c4-5 7-12 6-18 6 3 9 9 9 16m-16 2q2-3 5-1t5 0 5 0 5 0M5 8l-2-2M19 11l2-3',
  blade:'M4 20Q11 12 3 8q6 0 8-5l2 8q6-8 9-8l-7 11 6 2-8 1-3 5-1-6z',
  honey:'M12 2 20.7 7v10L12 22l-8.7-5V7zM7 9l5-3 5 3v6l-5 3-5-3z',
  glitch:'M6 4h13l-5 6h7L8 21l3-7H4l4-6M2 11h3M17 20h4',
  rose:'M5 11Q-1 3 10 5q8-7 9 3 7 6-2 8-3 8-9 3-7-1-3-8Zm0 0q7 1 12 5M10 5q-5 6 4 8 5-3 0-5h-3',
  plume:'M3 4q6 0 10 9 1 5 7 7l-8-1-4-3h4q-6-1-7-5l5 2q-6-2-7-9Zm12 2h7m-3-3v6',
  ember:'M12 2c5 5-1 7 5 10 2-1 2-3 2-4 7 13-7 17-13 11q-5-5 1-12c0 4 2 4 2 4q3-4 3-9Zm0 12q-6 7 0 8 6-1 0-8',
  heart:'M12 21 3.5 12C-2 5 7 0 12 7c5-7 14-2 8.5 5zM6 8q.5-2 3-1',
  bubble:'M21 11a9 9 0 0 0-18 0q3 3 6 0 3 3 6 0 3 3 6 0ZM6 14q-2 4 1 6m4-6q1 3-1 8m5-8q-2 5 1 7m2-7q3 2 1 4M7 8q1-3 5-3',
  scale:'M6 9 2 3l8 3 2-4 2 4 8-3-4 6 3 1-3 5-4 2-2 5-2-5-4-2-3-5zM8 11l2 2m6-2-2 2',
  rune:'M4 3l6 4h4l6-4-1 8q3 6-7 11Q2 17 5 11L4 3Zm3 9 3 2m7-2-3 2m-2-7v3m-1 7h2',
  wing:'M12 12C7 3 1 1 2 8q0 5 5 5-6 6 0 7 4 0 5-8Zm0 0C17 3 23 1 22 8q0 5-5 5 6 6 0 7-4 0-5-8Zm-2-8 2 3 2-3',
  web:'M12 2v20M2 12h20M4 4l16 16M20 4 4 20M6 6Q12 8 18 6q-2 6 0 12-6-2-12 0 2-6 0-12Z',
  leaf:'M3 21l12-12M6 18C0 7 11 6 21 3c-1 10-2 19-15 15ZM10 14v-4m0 4h5',
  star:'M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10ZM18 3v4m-2-2h4',
  sound:'M3 10v4m4-8v12m5-16v20m5-14v8m4-6v4',
  crystal:'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m10 14-1-4 4-1M4 14l4 1-1 4M20 10l-4-1 1-4',
  maple:'M12 22v-6L6 18l1-3-5-5 4 1 1-4 3 3 2-8 2 8 3-3 1 4 4-1-5 5 1 3-6-2',
  spray:'M8 9 3 3l7 3 3-4 1 5 7-1-4 5 5 3-7 1-2 7-3-6-7 3 4-6-5-2z',
  ink:'M2 18q3-6 9-5L18 3l-1 9 5-1-3 3-7 1-6 6 2-5-6 2Zm1-9a4 4 0 1 1 8 0',
  gear:'M10 2h4l1 3 3 1 2 3-1 3 1 3-2 3-3 1-1 3h-4l-1-3-3-1-2-3 1-3-1-3 2-3 3-1zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0'
};

function _lookGlyph(p){
  return `<svg class="look-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${LOOK_GLYPHS[p.motif]}"/></svg>`;
}
const _lookVisibility=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  for(const entry of entries){
    const el=entry.target;
    el.classList.toggle('look-live',entry.isIntersecting);
    if(el.classList.contains('avf-iron'))_ironSchedule(el,entry.isIntersecting?1250:-1);
  }
}):null;
if(typeof customElements!=='undefined'&&!customElements.get('slon-ornament')){
  customElements.define('slon-ornament',class extends HTMLElement{
    connectedCallback(){
      if(_lookVisibility)_lookVisibility.observe(this);else this.classList.add('look-live');
    }
    disconnectedCallback(){
      _lookVisibility?.unobserve(this);
      if(this.classList.contains('avf-iron'))_ironSchedule(this,-1);
    }
  });
}

function _lookFxInner(p){
  if(p.id==='boom')return _boomSparks(false)+'<i class="boom-flare"></i>';
  if(p.id==='souls'){
    return '<i class="ls-hand"></i><i class="ls-face"></i><i class="ls-grain"></i>';
  }
  if(p.id==='raven'||p.id==='neoncity'){
    return `<svg viewBox="0 0 400 225" preserveAspectRatio="none" class="lx-flash" aria-hidden="true">
      <path d="M325 -4l-53 54 28-5-41 56 13-38-25 5 38-79M268 54l-28 2-17 26m74-56 22 20-6 28 20 24M34 134l45 25-18 4 34 48-47-57 13 1z" fill="currentColor"/></svg>
      <i class="lx-light"></i>`;
  }
  if(p.id==='vinyl'){
    return '<span class="lx-eq">'+Array.from({length:16},(_,i)=>`<i style="--off:${-(i*7%11)*.13}s;height:${30+(i*17%65)}%"></i>`).join('')+'</span>';
  }
  if(p.id==='eclipse'){
    return `<span class="lx-moon"></span><i class="lx-cloud"></i><i class="lx-cloud lx-far"></i>`;
  }
  if(p.id==='widow'){
    return `<svg class="lx-web" viewBox="0 0 150 150" fill="none" stroke="currentColor" stroke-width=".75">
      <path d="M150 0 0 15M150 0 14 66M150 0 60 105M150 0 120 135M150 0v148M47 10q8 17 6 37 19 6 31 30 26-9 44 14 6-7 22-4M83 7q8 12 3 24 15 3 21 19 18-3 28 15 4-6 15-6M119 2q2 8-2 14 13 2 14 8l13 6 6-3"/>
      <circle cx="53" cy="47" r="2"/><circle cx="107" cy="50" r="1"/></svg><i class="lx-dew"></i>`;
  }
  if(['mercury','chrono','ice','seraph','prism','leopard'].includes(p.id)){
    return '<i class="lx-sheen"></i><i class="lx-star"></i><i class="lx-star two"></i><i class="lx-star three"></i>';
  }
  if(['koi','megalodon','jelly'].includes(p.id)){
    return '<i class="lx-ray"></i><i class="lx-water"></i><i class="lx-water lx-far"></i>';
  }
  // Небольшие группы частиц летят по разным дугам. Сотен таймеров нет.
  const glyph=_lookGlyph(p);
  return [0,1,2].map(n=>`<i class="lx-mote mote-${n}">${glyph}</i>`).join('')+'<i class="lx-sparks"></i>';
}
function _fxApply(host,val){
  if(!host)return;
  const {fx}=_avFrameParse(val);
  const old=host.querySelector(':scope > .pfx');
  if(old&&fx&&old.dataset.fx===fx)return;
  old?.remove();
  if(!fx){delete host.dataset.lookFx;return;}
  const p=LOOK_MAP.get(fx),el=document.createElement('slon-ornament');
  host.dataset.lookFx=el.dataset.fx=fx;
  el.setAttribute('aria-hidden','true');
  el.className='pfx look-fx fx-'+fx;
  _lookStyles(el,p);
  if(fx==='souls')el.style.setProperty('--ls-art','url("'+_lookImage('souls')+'")');
  el.innerHTML=_lookFxInner(p);
  host.appendChild(el);
}
function _npApply(el,val){
  if(!el)return;
  const {np,id}=_avFrameParse(val);
  if((el.dataset.lookAvatar||'')!==id){
    const av=el.querySelector(':scope > .sb-av,:scope > .lk-small-av');
    if(av){
      _avFrameApply(av,id,true);
      if(id)el.dataset.lookAvatar=id;else delete el.dataset.lookAvatar;
    }
  }
  if((el.dataset.np||'')===np&&(!np||el.querySelector(':scope > .np')))return;
  el.querySelector(':scope > .np')?.remove();
  el.classList.toggle('np-host',!!np);
  if(!np){delete el.dataset.np;return;}
  const p=LOOK_MAP.get(np),d=document.createElement('slon-ornament');
  el.dataset.np=np;d.className='np look-plate plate-'+np;
  d.setAttribute('aria-hidden','true');_lookStyles(d,p);
  d.innerHTML=`<img loading="lazy" decoding="async" alt="" src="${_lookImage(np,true)}">`;
  el.prepend(d);
}
function _npPaint(pid){_npApply($('si-'+pid),peerAvFrames[pid]||'');}
function _lookPatternSvg(pat){
  const p=LOOK_MAP.get(pat.look);if(!p)return '';
  const shape=`<symbol id="em" viewBox="0 0 24 24"><path d="${LOOK_GLYPHS[p.motif]}" fill="none" stroke="#fff" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/></symbol>`;
  let pieces='';
  function add(x,y,width,angle,op){
    pieces+=`<use href="#em" x="${Math.round(x-width/2)}" y="${Math.round(y-width/2)}" width="${width}" height="${width}" transform="rotate(${angle} ${Math.round(x)} ${Math.round(y)})" opacity="${op}"/>`;
  }
  if(pat.layout==='orbit'){
    for(let i=0;i<4;i++){
      const n=8+i*5;
      for(let j=0;j<n;j++){
        const a=2*Math.PI*(j+.37*i)/n;
        add(320+Math.cos(a)*(112+67*i),200+Math.sin(a)*(88+38*i),29-i*4,Math.round(a*180/Math.PI)+90,(.39-i*.066).toFixed(2));
      }
    }
  }else if(pat.layout==='dust'){
    for(let i=0;i<46;i++){
      const x=25+(i*173)%590,y=16+(i*i*31+73*i)%368;
      if(Math.hypot((x-320)*.8,y-200)>65)add(x,y,10+i*13%25,(i*71)%80-40,[.13,.25,.36][i%3]);
    }
  }else{
    for(let y=-1;y<8;y++)for(let x=0;x<13;x++)add(x*55+(y%2)*27,23+y*55,22,((x+y)%2?-21:21),.26);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><defs>${shape}</defs>${pieces}</svg>`;
}
function _lookPatternId(id){
  if(!id)return '';
  if(PREMIUM_BG_PATTERNS.some(p=>p.id===id))return id;
  if(!/^pat_[a-z0-9_]+$/.test(id))return '';
  const legacy={pat_elephant:'grove',pat_hippo:'koi',pat_giraffe:'amber',pat_eagle:'seraph',
    pat_c_w:'paint',pat_c_haha:'neoncity',pat_e_love:'mallow',pat_e_heart:'mallow',pat_e_ghost:'souls',
    pat_e_cool:'mercury',pat_e_star:'crescent',pat_e_fire:'flame',pat_e_skull:'souls'};
  return 'weave_'+(legacy[id]||'prism')+'_orbit';
}
function _lookChatId(value){return _lookId(value)||'none';}
function _lookPaintChat(el,value){
  if(!el)return;
  const id=_lookChatId(value),p=LOOK_MAP.get(id);
  if(el.dataset.chatLook===id)return;
  el.dataset.chatLook=id;
  el.classList.toggle('look-chat',!!p);
  if(!p){
    el.style.removeProperty('--chat-art');el.style.removeProperty('--chat-ink');
    return;
  }
  el.style.setProperty('--chat-art','url("'+_lookImage(p.id)+'")');
  el.style.setProperty('--chat-ink',p.tone);
}
const LOOK_LAYOUTS=[['orbit','Орбита'],['dust','Россыпь'],['tile','Сетка']];
for(const p of LOOKS){
  THEMES.push({id:'skin_'+p.id,lbl:p.name,premium:p.prem,look:p,
    grad:'linear-gradient(125deg,'+p.tone+','+p.accent+')'});
  CHAT_WALLPAPERS[p.id]={label:p.name,prem:p.prem};
  for(const [layout,name] of LOOK_LAYOUTS){
    PREMIUM_BG_PATTERNS.push({id:'weave_'+p.id+'_'+layout,look:p.id,layout,
      label:p.name+' · '+name,emoji:_lookGlyph(p),prem:p.prem});
  }
}
