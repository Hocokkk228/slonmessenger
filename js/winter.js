// Новогоднее оформление. Один тайл на слой, между жестами JS не работает.
(function(){
  const mobile=matchMedia('(max-width:640px)');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const now=new Date(),day=(now.getMonth()+1)*100+now.getDate();
  const season=day>=1215||day<=115;
  const key='sl_winter';
  let mode='auto',air=null,uid=0;
  try{mode=localStorage.getItem(key)||'auto';}catch(e){}
  function enabled(){return mode==='on'||mode==='auto'&&season;}
  function flakes(n,seed,ice=false){
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    let s='<svg xmlns="http://www.w3.org/2000/svg" width="384" height="336" viewBox="0 0 384 336">';
    for(let i=0;i<n;i++){
      const x=Math.round(6+372*random()),y=Math.round(6+324*random()),r=.6+1.15*random();
      const a=(.33+random()*.6).toFixed(2);
      s+='<g transform="translate('+x+' '+y+')" opacity="'+a+'">';
      s+=i%9?'<circle r="'+r.toFixed(2)+'" fill="#effaff"/>':
        '<path d="M0 -4V4M-3.46 -2L3.46 2M-3.46 2L3.46 -2" stroke="#f1fbff" stroke-width="1.1" stroke-linecap="round"/>';
      s+='</g>';
    }
    return 'url("data:image/svg+xml,'+encodeURIComponent((ice?s.replaceAll('#effaff','#79b2e3').replaceAll('#f1fbff','#89bfe9'):s)+'</svg>')+'")';
  }

  // Кромка отдельна от кнопок. Маска стирается только на пройденном участке.
  function cap(host,type){
    if(!host||host.querySelector(':scope > .snow-cap'))return;
    const id='snow'+(++uid),el=document.createElement('div');
    el.className='snow-cap snow-'+type;el.setAttribute('aria-hidden','true');
    const ridge=type==='input'?
      'M1 14Q6 6 21 9Q33 2 52 6Q65 8 77 7Q94 5 108 11Q148 14 173 10Q190 6 207 9Q225 12 253 10Q270 4 293 7Q325 11 338 6Q356 4 359 14':
      'M1 14Q6 6 17 7Q28 1 43 5Q52 3 66 8Q79 6 95 10Q111 12 126 8Q142 4 156 8Q168 9 178 7Q200 4 212 10Q236 12 252 8Q272 3 289 6Q299 7 311 5Q325 2 338 7Q352 5 359 14';
    el.innerHTML='<svg width="100%" height="100%" viewBox="0 0 360 22" preserveAspectRatio="none">'+
      '<defs><linearGradient id="'+id+'ice" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fff"/><stop offset=".46" stop-color="#f0faff"/><stop offset=".78" stop-color="#c5e1fa"/><stop offset="1" stop-color="#93b9e6"/></linearGradient>'+
      '<mask id="'+id+'m" maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="22"><rect width="360" height="22" fill="white"/><g fill="black"></g></mask></defs>'+
      '<g mask="url(#'+id+'m)"><path fill="url(#'+id+'ice)" stroke="#bedaf2" stroke-width=".45" d="'+ridge+
      'Q350 11 343 15Q337 17 333 14Q323 12 318 17Q315 20 311 17Q305 13 294 15Q284 17 273 15Q257 12 240 14Q225 15 215 14Q202 12 191 16Q185 18 179 15Q161 12 145 15Q135 17 128 15Q123 12 112 15Q92 17 72 14Q55 13 46 16Q41 20 37 16Q33 13 19 15Q9 16 1 14Z"/>'+
      '<path d="'+ridge+'" fill="none" stroke="#fff" stroke-width="1.1"/>'+
      '<path d="M16 11Q34 5 59 10M153 11L175 10M284 10L320 8" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="2"/></g></svg>';
    host.appendChild(el);
    const eraser=el.querySelector('mask g');
    let swipe=null,restore=0;
    function brush(e){
      if(!swipe||swipe.id!==e.pointerId)return;
      const x=Math.min(360,Math.max(0,(e.clientX-swipe.left)*360/swipe.w));
      swipe.min=Math.min(x-16,swipe.min);swipe.max=Math.max(x+16,swipe.max);
      swipe.rect.setAttribute('x',swipe.min);
      swipe.rect.setAttribute('width',swipe.max-swipe.min);
      if(Math.abs(x-swipe.last)<14||reduced.matches||document.body.classList.contains('perf-noanim'))return;
      swipe.last=x;
      const puff=document.createElement('i');puff.style.left=x/3.6+'%';
      el.appendChild(puff);setTimeout(()=>puff.remove(),510);
    }
    el.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      e.stopPropagation();e.preventDefault();el.setPointerCapture(e.pointerId);
      const r=el.getBoundingClientRect(),rect=document.createElementNS('http://www.w3.org/2000/svg','rect');
      rect.setAttribute('height','22');rect.setAttribute('rx','9');eraser.appendChild(rect);
      swipe={id:e.pointerId,left:r.left,w:r.width,min:360,max:0,last:-100,rect};
      clearTimeout(restore);brush(e);
    };
    el.onpointermove=brush;
    el.onlostpointercapture=()=>{
      swipe=null;
      if(eraser.childElementCount>16)el.classList.add('swept');
      // Снег снова накапливается через две минуты.
      restore=setTimeout(()=>{eraser.replaceChildren();el.classList.remove('swept');},120000);
    };
  }
  window._winterMount=dock=>{if(enabled())cap(dock,'dock');};
  function refresh(){
    document.body.classList.toggle('winter',enabled());
    if(!enabled()){air?.remove();air=null;return;}
    if(!air){
      air=document.createElement('div');air.className='winter-air';air.setAttribute('aria-hidden','true');
      air.style.setProperty('--small-flakes',flakes(23,731));
      air.style.setProperty('--ice-flakes',flakes(23,731,true));
      air.style.setProperty('--large-flakes',flakes(11,102));
      document.body.appendChild(air);
    }
    if(mobile.matches)cap($('sDock'),'dock');
    else{cap(document.querySelector('.main'),'side');cap(document.querySelector('#inpWrap .inp-row'),'input');}
  }
  window._winterRefresh=refresh;
  window._winterOptions=()=>'<div class="winter-pick">'+[['auto','По сезону'],['on','Всегда'],['off','Выкл.']].map(([v,t])=>
    '<button aria-pressed="'+(mode===v)+'" data-mode="'+v+'" onclick="_winterSet(this)">'+t+'</button>').join('')+'</div>';
  window._winterSet=btn=>{
    mode=btn.dataset.mode;
    try{localStorage.setItem(key,mode);}catch(e){}
    for(const b of btn.parentElement.children)b.setAttribute('aria-pressed',String(b===btn));
    refresh();
  };
  mobile.addEventListener('change',refresh);
  refresh();
})();
