// Появление только что введённых букв. Вся работа с вводом и выделением
// остаётся у браузера. Нет таймера в простое и подписок на отдельные поля.
(() => {
  if(!Element.prototype.animate||!CSS.supports('clip-path','path(evenodd,"M0 0 H1 V1 Z")'))return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const time=172;
  let host,line,field,frame=0,last=null,letters=[];
  const excluded=/pass|password|pin(?:code)?(?:inp|field)?$|secret|token|otp|code|^pc(?:inp|new|rep)$|^cp(?:old|new|conf)|cardnumber|security|recovery/i;
  function eligible(el){
    if(reduce.matches||document.hidden||document.body.classList.contains('perf-noanim'))return false;
    if(!(el instanceof HTMLTextAreaElement||el instanceof HTMLInputElement&&(el.type==='text'||el.type==='search')))return false;
    if(el.matches('[readonly],[disabled],[inputmode=numeric],[inputmode=decimal],[data-no-type-motion]')||
       el.closest('#pcLock,.auth-code,.email-code,.pass-input')||
       excluded.test(el.id)||excluded.test(el.name)||excluded.test(el.autocomplete))return false;
    return document.activeElement===el;
  }
  function prepare(){
    host=document.createElement('div');
    host.setAttribute('aria-hidden','true');
    host.inert=true;
    host.className='type-preview';
    // Не участвует в поиске, выделении, раскладке и обработке клавиш.
    const root=host.attachShadow({mode:'closed'});
    line=document.createElement('div');
    root.append(line);
    document.body.append(host);
  }
  function stop(){
    if(frame){cancelAnimationFrame(frame);frame=0;}
    if(!field)return;
    field.removeAttribute('data-letter-motion');
    field.style.removeProperty('--letter-cut');
    field=null;letters=[];last=null;
    if(host){host.hidden=true;line.replaceChildren();}
  }
  const fontProps=['fontFamily','fontSize','fontWeight','fontStyle','fontStretch','fontVariant','fontFeatureSettings',
    'fontKerning','letterSpacing','wordSpacing','textAlign','textIndent','textTransform','tabSize','wordBreak','overflowWrap'];
  function draw(){
    frame=0;
    const el=field;
    if(!el||!eligible(el)||el.selectionStart!==el.selectionEnd||el.selectionEnd!==letters.at(-1)?.end){stop();return;}
    const style=getComputedStyle(el),b=el.getBoundingClientRect();
    if(!b.width||!b.height||style.direction!=='ltr'||style.webkitTextSecurity&&style.webkitTextSecurity!=='none'||
       style.writingMode!=='horizontal-tb'||style.visibility!=='visible'||style.opacity!=='1'){stop();return;}
    const px=k=>parseFloat(style[k])||0;
    const x=px('paddingLeft'),y=px('paddingTop');
    const bw=px('borderLeftWidth')+px('borderRightWidth'),bh=px('borderTopWidth')+px('borderBottomWidth');
    const pw=x+px('paddingRight'),ph=y+px('paddingBottom');
    const content=style.boxSizing==='content-box';
    const w=px('width')+(content?pw+bw:0),h=px('height')+(content?ph+bh:0);
    const scale=Math.round(b.width/w*1000)/1000;
    if(!w||!h||Math.abs(scale*h-b.height)>1.5){stop();return;}
    const multi=el instanceof HTMLTextAreaElement;
    const value=el.value;
    const width=Math.abs(el.clientWidth-(w-bw))<1?w-bw-pw:el.clientWidth-pw;
    const height=h-ph-bh;
    const sx=el.scrollLeft,sy=el.scrollTop;
    const now=performance.now();
    letters=letters.filter(l=>l.at+time>now&&value.slice(l.start,l.end)===l.ch);
    if(!letters.length){stop();return;}
    if(!host)prepare();
    Object.assign(host.style,{left:b.x/scale+'px',top:b.y/scale+'px',width:w+'px',height:h+'px',zoom:String(scale)});
    const css=line.style;
    for(const k of fontProps)css[k]=style[k];
    Object.assign(css,{position:'absolute',boxSizing:'border-box',left:(x+px('borderLeftWidth')-sx)+'px',
      top:(y+px('borderTopWidth')-sy)+'px',color:style.color,width:width+'px',
      whiteSpace:multi?'pre-wrap':'pre',lineHeight:multi?style.lineHeight:height+'px'});
    // Набранная часть всегда отрисовывается самим input. Измеряем
    // переносы в изолированном слое, показываем лишь свежие знаки.
    line.style.visibility='hidden';
    const marks=[],pieces=document.createDocumentFragment(),range=document.createRange();
    let start=0;
    for(const l of letters){
      const glyph=document.createElement('span');
      glyph.textContent=l.ch;
      glyph.style.cssText='visibility:visible;position:relative';
      glyph.style.backgroundColor=style.backgroundColor;
      pieces.append(value.slice(start,l.start),glyph);
      start=l.end;
      marks.push({l,glyph});
    }
    pieces.append(value.slice(start));
    line.replaceChildren(pieces);
    host.hidden=false;
    for(const mark of marks){
      range.selectNodeContents(mark.glyph);
      const rect=range.getBoundingClientRect();
      if(!rect.width||rect.right<=b.left||rect.left>=b.right||rect.bottom<=b.top||rect.top>=b.bottom){stop();return;}
      mark.x=(rect.left-b.left)/scale;mark.y=(rect.top-b.top)/scale;
      mark.w=rect.width/scale;mark.h=rect.height/scale;
    }
    // Соседние буквы вырезаем одним прямоугольником без стыков.
    let cut='M-50 -50 H'+(w+50)+' V'+(h+50)+' H-50 Z';
    for(let i=0;i<marks.length;i++){
      const mark=marks[i],l=mark.l;
      const left=Math.max(x,mark.x),right=Math.min(w-bw,mark.x+mark.w);
      if(right<=left){stop();return;}
      last=mark.glyph.animate([{opacity:.12,top:'.35em'},
        {opacity:1,top:'-.03em',offset:.72},{opacity:1,top:'0em'}],
        {duration:time,delay:Math.min(0,l.at-now),easing:'cubic-bezier(.18,.72,.28,1)'});
      const next=marks[i+1];
      if(next&&Math.abs(next.y-mark.y)<.2&&Math.abs(next.x-right)<1){next.cutStart=mark.cutStart??left;continue;}
      cut+=' M'+(mark.cutStart??left)+' '+mark.y+' H'+(right-.35)+' v'+mark.h+' H'+(mark.cutStart??left)+' Z';
    }
    el.style.setProperty('--letter-cut','path(evenodd,"'+cut+'")');
    el.setAttribute('data-letter-motion','');
    last.onfinish=last.oncancel=e=>{if(last===e.target)stop();};
  }
  function input(e){
    const el=e.target;
    if(e.isComposing||e.inputType!=='insertText'||!e.data||e.data.length>2||!eligible(el)||
       !/^[\p{Script=Latin}\p{Script=Cyrillic}\p{N}\p{P}\p{S}]$/u.test(e.data)||
       el.value.length>2048||el.selectionStart!==el.selectionEnd){stop();return;}
    const end=el.selectionEnd,start=end-e.data.length;
    if(start<0||el.value.slice(start,end)!==e.data){stop();return;}
    if(el!==field||letters.at(-1)?.end!==start)stop();
    field=el;
    letters.push({start,end,ch:e.data,at:performance.now()});
    if(letters.length>4)letters.shift();
    if(!frame)frame=requestAnimationFrame(draw);
  }
  document.addEventListener('input',input,true);
  for(const event of ['pointerdown','compositionstart','focusout','visibilitychange','copy','cut','paste'])
    document.addEventListener(event,stop,true);
  document.addEventListener('keydown',e=>{if(field&&(e.key.length>1&&e.key!=='Shift'||e.ctrlKey||e.metaKey))stop();},true);
  document.addEventListener('scroll',e=>{if(field&&e.target!==field&&e.target.contains?.(field))stop();},{passive:true,capture:true});
  window.addEventListener('resize',stop);
  window.addEventListener('blur',stop);
  reduce.addEventListener('change',stop);
})();
