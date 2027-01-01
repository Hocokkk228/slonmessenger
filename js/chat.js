function fmtDateSeparator(ts){
  const d=new Date(ts), now=new Date();
  const isSameDay=(a,b)=>a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
  const yesterday=new Date(now); yesterday.setDate(now.getDate()-1);
  if(isSameDay(d,now))return 'Сегодня';
  if(isSameDay(d,yesterday))return 'Вчера';
  const months=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  const sameYear=d.getFullYear()===now.getFullYear();
  return d.getDate()+' '+months[d.getMonth()]+(sameYear?'':' '+d.getFullYear());
}

function linkify(text){
  text=_visibleMessageText(text);
  if(!text)return '';
  const urlRegex=/(\bhttps?:\/\/[^\s<>"']+|\bwww\.[^\s<>"']+)/gi;
  let lastIndex=0, out='';
  text.replace(urlRegex,(match,_g,idx)=>{
    out+=esc(text.slice(lastIndex,idx));
    let url=match;
    if(/^www\./i.test(url))url='https://'+url;
    // отрезаем хвостовые знаки препинания
    let tail='';
    while(/[.,!?;:)\]}'"]$/.test(match)){
      tail=match.slice(-1)+tail;
      match=match.slice(0,-1);
      url=url.slice(0,-1);
    }
    out+='<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" class="msg-link" onclick="event.stopPropagation()">'+esc(match)+'</a>'+esc(tail);
    lastIndex=idx+(match.length+tail.length);
    return match;
  });
  out+=esc(text.slice(lastIndex));
  return out;
}

function storePhoto(d){if(!d)return null;const id='ph_'+(++_pid);photoStore[id]=d;return id;}

async function openPhoto(id){
  const src=await _resolvePhotoSrc(id);
  if(!src){toast('Фото недоступно');return;}
  $('photoImg').src=src;$('photoView').classList.add('show');
}

async function _resolvePhotoSrc(id){
  if(!id)return null;
  if(id.startsWith('idb:')){
    const parts=id.split(':');
    return await _loadMediaFromIdb(parts[1],parts[2]||'photo');
  }
  return photoStore[id]||null;
}

function closePhoto(){$('photoView').classList.remove('show');setTimeout(()=>{$('photoImg').src='';},300);}

async function makeThumb(dataUrl,maxPx=400,q=0.75){
  return new Promise(res=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const r=Math.min(maxPx/img.naturalWidth,maxPx/img.naturalHeight,1);
        const c=document.createElement('canvas');
        c.width=Math.round(img.naturalWidth*r);c.height=Math.round(img.naturalHeight*r);
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        res(c.toDataURL('image/jpeg',q));
      }catch(e){res(null);}
    };
    img.onerror=()=>res(null);img.src=dataUrl;
  });
}

const _msgWaitSvg='<svg viewBox="0 0 24 24" aria-label="Ожидает отправки"><circle cx="12" cy="12" r="8.2"/><path d="M12 7v5l3.5 2"/></svg>';
function sendMsg(){
  const inp=$('msgInp'),txt=inp.value.trim();if(!txt)return;
  // SLON-канал
  if(activeChat===SLON_CHANNEL_ID){
    if(CHANNEL_ADMINS.has(myUsername)){showChannelPublish();inp.value='';}
    else{toast('Это канал — сюда нельзя писать');inp.value='';}
    return;
  }
  // Пользовательский канал
  if(activeChat.startsWith('ch_')){
    const chMeta=myChannels[activeChat]||subscribedChannels[activeChat]||{};
    if(chMeta.owner===myUsername){
      // Владелец — публикуем пост напрямую
      const postId='post_'+Date.now();const ts=Date.now();
      if(window._fbDb&&chMeta.username){
        window._fbSet(window._fbRef(window._fbDb,'user_channels/'+chMeta.username+'/posts/'+postId),
          {id:postId,text:txt,ts,author:myUsername}).catch(()=>{});
      }
      // Firebase onChildAdded сам добавит сообщение — не дублируем вручную
      inp.value='';resizeInp(inp);
    }else{toast('Только владелец может публиковать посты');inp.value='';}
    return;
  }
  // Режим редактирования
  if(inp.dataset.editId){
    const mid=inp.dataset.editId;
    const found=_getMsgFromHist(mid);
    if(found){
      found.m.text=txt;found.m.edited=true;
      const bub=document.querySelector('[data-msg-id="'+mid+'"] .msg-bub');
      if(bub)bub.innerHTML=linkify(txt)+'<span style="font-size:10px;opacity:.5;margin-left:4px">ред.</span>';
      saveAll();
      if(activeChat?.startsWith('g_'))sendData(conns[activeChat]||activeChat,{type:'msg_edit',id:mid,text:txt});
      else if(found.pid!=='ai'&&typeof _mlEdit==='function')_mlEdit(found.pid,mid,{text:txt,edited:true});
    }
    cancelEdit();
    return;
  }
  inp.value='';resizeInp(inp);
  if(activeChat.startsWith('g_')){const reply=_replyTo?{..._replyTo}:null;cancelReply();sendGrpMsg(activeChat,txt,reply);return;}
  const mid='m'+Date.now()+'_'+Math.random().toString(36).slice(2,6);
  const ts=Date.now();
  const reply=_replyTo?{..._replyTo}:null;cancelReply();
  const msg={id:mid,sender:'me',text:txt,ts,time:fmtTime(ts),status:'sent'};
  if(reply)msg.reply=reply;
  if(!chatHist[activeChat])chatHist[activeChat]=[];
  chatHist[activeChat].push(msg);appendMsg(msg);scrollDown();
  updatePreview(activeChat,'Вы: '+txt.slice(0,28));saveAll();
  if(activeChat==='ai'){
    $('typing').classList.add('show');scrollDown('soft');
    const delay=300+Math.random()*300; // короткая задержка + реальное время ответа API
    setTimeout(async()=>{
      const replyText=await aiReply(txt); // ждём реальный ответ от Hugging Face (с фолбэком)
      $('typing').classList.remove('show');
      const rts=Date.now();
      const r={id:'m'+Date.now(),sender:'inc',name:'СЛОН',text:replyText,ts:rts,time:fmtTime(rts)};
      chatHist.ai.push(r);appendMsg(r);scrollDown();saveAll();
      updatePreview('ai',': '+r.text.slice(0,25));
    },delay);
  }else{
    _mlPost(activeChat,{id:mid,k:'text',text:txt,ts,reply:reply||undefined});
  }
}

function recvMsg(pid,text,nick,avatar,mid,ts,reply){
  if(!chatHist[pid])chatHist[pid]=[];
  if(nick&&nick!=='')peerNames[pid]=nick;
  if(avatar!==undefined){peerAvatars[pid]=avatar;updateSbAvatar(pid);}
  const msgId=mid||('m'+Date.now());
  // Дедупликация
  if(mid&&chatHist[pid].some(m=>m.id===mid))return;
  // Время сообщения — оригинальный ts отправителя, иначе текущее
  const msgTs=ts||Date.now();
  const msg={id:msgId,sender:'inc',senderId:pid,name:peerNames[pid]||('@'+pid),avatar:avatar||peerAvatars[pid]||null,text,ts:msgTs,time:fmtTime(msgTs)};
  if(reply&&reply.id)msg.reply={id:String(reply.id),name:String(reply.name||''),text:String(reply.text||'').slice(0,120)};
  // собеседник на шифровании, а это пришло открытым текстом — помечаем (могли подсунуть)
  if(typeof _e2eMust==='function'&&_e2eMust(pid))msg.unenc=true;
  chatHist[pid].push(msg);
  // Отправляем read receipt если чат открыт
  if(activeChat===pid)setTimeout(()=>_sendRead(pid),50);
  if(activeChat===pid){
    appendMsg(msg);scrollDown();
    if(document.visibilityState!=='visible'&&_notifOn('private')){
      playNotifSound();
      showDesktopNotif(peerNames[pid]||('@'+pid),_notifText('private',text).slice(0,60),peerAvatars[pid]||null,'msg:'+pid,{kind:'msg',chat:pid});
    }
  }
  else{addUnread(pid);if(!mutedChats[pid]&&_notifOn('private')){playNotifSound();showDesktopNotif(peerNames[pid]||('@'+pid),_notifText('private',text).slice(0,60),peerAvatars[pid]||null,'msg:'+pid,{kind:'msg',chat:pid});}}
  saveAll();
}

// В личке подпись и аватар у каждой реплики не видны. Не создаём сотни лишних картинок.
function _msgSender(wrap,body,msg,isOut){
  if(!$('msgs').classList.contains('is-group'))return;
  const av=document.createElement('div');av.className='msg-av';
  if(isOut){
    if(myAvatar){const i=document.createElement('img');i.src=myAvatar;av.appendChild(i);}
    else av.innerHTML=_avHtml(myUsername,myNick||myUsername);
  }else{
    const src=msg.avatar||peerAvatars[msg.senderId]||null;
    if(src){const i=document.createElement('img');i.src=src;av.appendChild(i);}
    else av.innerHTML=_avHtml(msg.senderId||msg.name,msg.name||'?');
  }
  if(!isOut&&msg.name){
    const w=document.createElement('div');w.className='msg-who';
    const hasPrem=msg.senderId&&peerPremium[msg.senderId];
    // ⭐ значок Premium + верифицированный SLON канал
    const badge=hasPrem?_badge('prem'):'';
    const elephantBadge=(msg.senderId&&peerElephantBadges[msg.senderId])?_badge('slon'):'';
    w.innerHTML=esc(msg.name)+elephantBadge+badge;
    body.appendChild(w);
  }
  wrap.appendChild(av);
}

function _appendBubble(msg,container){
  const c=container||$('msgs');
  // старые служебные «Подключение к @… через Firebase…» больше не показываем
  if(msg.sender==='system'&&/^(Подключение|Соединение установлено|Собеседник отключился)/.test(msg.text||''))return;
  if(msg.sender==='system'){const d=document.createElement('div');d.className='sys';d.textContent=msg.text;c.appendChild(d);return;}
  // Date separator: вставляем разделитель если это сообщение нового дня
  if(msg.ts){
    // Берём ts последнего СООБЩЕНИЯ через data-атрибут на контейнере
    // (не через querySelector который ломается на date-separator div'ах)
    const prevTs=parseInt(c.dataset.lastMsgTs||'0',10)||0;
    const newDate=new Date(msg.ts);
    const prevDate=prevTs?new Date(prevTs):null;
    const isNewDay=!prevDate||
      prevDate.getFullYear()!==newDate.getFullYear()||
      prevDate.getMonth()!==newDate.getMonth()||
      prevDate.getDate()!==newDate.getDate();
    if(isNewDay){
      const sep=document.createElement('div');
      sep.className='date-separator';
      sep.innerHTML='<span>'+esc(fmtDateSeparator(msg.ts))+'</span>';
      c.appendChild(sep);
    }
    // Обновляем ts последнего сообщения на контейнере
    c.dataset.lastMsgTs=String(msg.ts);
  }
  const isOut=msg.sender==='me';
  const wrap=document.createElement('div');wrap.className='msg '+(isOut?'out':'inc');
  const body=document.createElement('div');body.className='msg-body';
  _msgSender(wrap,body,msg,isOut);
  if(msg.type==='call'){
    const out=!!msg.callOutgoing, oc=msg.callOutcome, vid=!!msg.isVideo;
    const kind=vid?'видеозвонок':'звонок', Kind=vid?'Видеозвонок':'Звонок';
    const label = oc==='answered' ? (out?'Исходящий ':'Входящий ')+kind
      : oc==='missed' ? 'Пропущенный '+kind
      : oc==='declined' ? Kind+' отклонён'
      : oc==='cancelled' ? Kind+' отменён'
      : Kind;
    const bad = (oc==='missed'||oc==='declined'||oc==='cancelled');
    const dur = (oc==='answered'&&msg.callSecs) ? _fmtCallDur(msg.callSecs) : '';
    const icoPath = vid
      ? 'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z'
      : 'M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z';
    const arrow = out
      ? '<svg viewBox="0 0 24 24"><path d="M9 5v2h6.59L4 18.59 5.41 20 17 8.41V15h2V5z"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M19 17.59L17.59 19 6 7.41V14H4V4h10v2H7.41z"/></svg>';
    const bub=document.createElement('div');
    bub.className='msg-bub call-bub'+(bad?' call-bad':'');
    bub.innerHTML=`<span class="call-ico"><svg viewBox="0 0 24 24"><path d="${icoPath}"/></svg></span>
      <span class="call-info"><span class="call-title">${esc(label)}</span>
      <span class="call-sub"><span class="call-arrow">${arrow}</span>${esc(msg.time||fmtTime(msg.ts||Date.now()))}${dur?' · '+esc(dur):''}</span></span>`;
    body.appendChild(bub);
  }else if(msg.photoId){
    const bub=document.createElement('div');bub.className='photo-bub';
    const pid2=msg.photoId;bub.onclick=()=>openPhoto(pid2);
    const img=document.createElement('img');img.loading='lazy';
    // Показываем маленький thumb сразу (если есть), полноразмерное фото подгружаем асинхронно (может лежать в IndexedDB после перезагрузки)
    if(msg.photoThumb)img.src=msg.photoThumb;
    img.decoding='async';_bubblePreview(img,pid2,_resolvePhotoSrc);
    bub.appendChild(img);
    if(msg.caption){const caption=document.createElement('div');caption.className='photo-caption';caption.innerHTML=linkify(msg.caption);caption.onclick=e=>e.stopPropagation();bub.appendChild(caption);}
    // Прогресс отправки
    const prog=document.createElement('div');prog.className='upload-progress';
    if(msg.uploadProgress!=null&&msg.uploadProgress<100){_renderProgressRing(prog,msg.uploadProgress);}
    else{prog.style.display='none';}
    bub.appendChild(prog);
    body.appendChild(bub);
  }else if(msg.fileInfo&&typeof _isVideoMsg==='function'&&_isVideoMsg(msg)){
    // видео — кадр и кнопка «▶», по клику открывается в просмотре
    const bub=document.createElement('div');bub.className='video-bub';
    bub.innerHTML='<video preload="metadata" muted playsinline></video><span class="vb-play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span><span class="vb-name">'+esc(msg.fileInfo.name)+'</span>';
    const v=bub.querySelector('video');
    _bubblePreview(v,msg.fileDataId,_resolveFileSrc,'#t=0.1');
    bub.onclick=()=>openMedia(msg);
    const prog=document.createElement('div');prog.className='upload-progress';
    if(msg.uploadProgress!=null&&msg.uploadProgress<100){_renderProgressRing(prog,msg.uploadProgress);}else{prog.style.display='none';}
    bub.appendChild(prog);body.appendChild(bub);
  }else if(msg.fileInfo){
    const bub=document.createElement('div');bub.className='file-bub';
    const fid=msg.fileDataId;bub.onclick=()=>{if(fid)dlFile(fid,msg.fileInfo.name);};
    bub.innerHTML=`<div class="file-ico">${icoSvg('i-attach')}</div><div style="flex:1;min-width:0"><div class="file-name">${esc(msg.fileInfo.name)}</div><div class="file-sz">${msg.fileInfo.size||''}</div></div>`;
    // Прогресс отправки
    const prog=document.createElement('div');prog.className='upload-progress';
    if(msg.uploadProgress!=null&&msg.uploadProgress<100){_renderProgressRing(prog,msg.uploadProgress);}
    else{prog.style.display='none';}
    bub.appendChild(prog);
    body.appendChild(bub);
  }else{
    const bub=document.createElement('div');bub.className='msg-bub';
    // Линки: кликабельные, текст эскейпим внутри linkify
    const text=linkify(msg.text||'');
    const live=c.classList.contains('history-live')&&msg.text?.length<=480;
    bub.innerHTML=_replyHtml(msg.reply)+(live?'<span class="msg-reveal">'+text+'</span>':text);
    if(msg.edited){
      const ed=document.createElement('span');ed.style.cssText='font-size:10px;opacity:.5;margin-left:4px';ed.textContent='ред.';
      bub.appendChild(ed);
    }
    body.appendChild(bub);
  }
  if(msg.caption&&!msg.photoId){const caption=document.createElement('div');caption.className='file-caption msg-bub';caption.innerHTML=linkify(msg.caption);body.appendChild(caption);}
  const t=document.createElement('div');t.className='msg-time';
  let statusIcon='';
  // старые записи о звонках — без статуса: ответил/отклонил → видел, иначе доставлено
  if(isOut&&msg.type==='call'&&!msg.status)msg.status=(msg.callOutcome==='answered'||msg.callOutcome==='declined')?'read':'delivered';
  if(!isOut&&msg.unenc)statusIcon=' <span class="ticks unenc" title="Пришло без сквозного шифрования">⚠︎</span>';
  if(isOut){
    if(msg.status==='wait') statusIcon=' <span class="ticks wait" title="Ожидает отправки">'+_msgWaitSvg+'</span>';
    else if(msg.status==='read') statusIcon=' <span class="ticks read">✓✓</span>';
    else if(msg.status==='delivered') statusIcon=' <span class="ticks">✓✓</span>';
    else statusIcon=' <span class="ticks sent">✓</span>';
  }
  t.innerHTML=esc(msg.time||fmtTime(msg.ts||Date.now()))+statusIcon;
  // Кнопка меню сообщения
  const menuBtn=document.createElement('button');
  menuBtn.className='msg-menu-btn';menuBtn.innerHTML='&#8942;';
  menuBtn.title='Действия';
  menuBtn.onclick=e=>{e.stopPropagation();showMsgMenu(e,msg,isOut);};
  body.appendChild(t);
  if(msg.pinned){const pin=document.createElement('div');pin.className='msg-pin-badge';pin.innerHTML='<svg viewBox="0 0 24 24"><path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z"/></svg>';body.insertBefore(pin,body.firstChild);}
  wrap.dataset.msgId=msg.id;
  wrap.appendChild(body);wrap.appendChild(menuBtn);c.appendChild(wrap);
}

function sysMsg(id,text){
  const h=id.startsWith('g_')?grpHist:chatHist;
  if(!h[id])h[id]=[];
  h[id].push({sender:'system',text});
  if(activeChat===id){
    appendMsg(h[id][h[id].length-1]);scrollDown();
  }
}

// ── Меню сообщения: то же, что у чатов в сайдбаре (иконки, появляется у курсора) ──
const _MI={
  reply:'M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z',
  copy:'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z',
  save:'M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z',
  edit:'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  pin:'M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2z',
  open:'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z',
  img:'M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z',
  dl:'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
  del:'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
};
let _msgMenuTarget=null;
function showMsgMenu(e,msg,isOut){
  e.preventDefault?.();e.stopPropagation?.();
  closeMsgMenu();
  _msgMenuTarget={msg,isOut};
  const acts=[];
  const add=(ico,label,fn,danger)=>acts.push({ico,label,fn,danger});
  const isChannel=_isChannelId?.(activeChat)||activeChat===SLON_CHANNEL_ID;
  const isVid=typeof _isVideoMsg==='function'&&_isVideoMsg(msg);
  if((msg.photoId||isVid)&&typeof openMedia==='function')add('open','Открыть',()=>openMedia(msg));
  if(!isChannel&&activeChat!=='ai')add('reply','Ответить',()=>startReply(msg));
  if(msg.photoId)add('img','Копировать изображение',()=>_copyImage(msg));
  if(msg.text)add('copy','Копировать текст',()=>{navigator.clipboard.writeText(msg.text);toast('Скопировано');});
  if(msg.photoId)add('dl','Скачать фото',()=>_downloadPhoto(msg));
  else if(msg.fileInfo&&msg.fileDataId)add('dl','Скачать файл',()=>dlFile(msg.fileDataId,msg.fileInfo.name));
  else if(msg.voiceData)add('dl','Скачать аудио',()=>_downloadVoice(msg));
  else if(msg.slonData)add('dl','Скачать кружок',()=>_downloadSlon(msg));
  if(activeChat!=='saved')add('save','В Избранное',()=>_saveMsgToSaved(msg));
  if(activeChat===SLON_CHANNEL_ID&&CHANNEL_ADMINS.has(myUsername)){
    if(msg.text)add('edit','Редактировать пост',()=>adminEditChannelPost(msg));
    add('del','Удалить у себя',()=>deleteMsg(msg,false));
    add('del','Удалить пост у всех',()=>adminDeleteChannelPost(msg),true);
  }else{
    if(isOut&&msg.text)add('edit','Изменить',()=>startEditMsg(msg));
    add('pin',msg.pinned?'Открепить':'Закрепить',()=>togglePinMsg(msg));
    add('del','Удалить',()=>_askDeleteMsg(msg,isOut),true);
  }
  const menu=$('chatCtxMenu');
  let foot='';
  if(isOut&&activeChat!=='saved'&&activeChat!=='ai'){
    const st=msg.status==='read'?(msg.readAt?'прочитано в '+fmtTime(msg.readAt):'прочитано'):msg.status==='delivered'?'доставлено':'отправлено';
    foot='<div class="ctx-foot"><span class="ctx-foot-ticks'+(msg.status==='read'?' read':'')+'">'+(msg.status==='read'||msg.status==='delivered'?'✓✓':'✓')+'</span>'+st+'</div>';
  }
  menu.innerHTML=acts.map((x,i)=>(x.ico==='del'&&acts[i-1]?.ico!=='del'?'<div class="ctx-sep"></div>':'')+
    `<div class="ctx-item${x.danger?' danger':''}" data-i="${i}"><svg viewBox="0 0 24 24"><path d="${_MI[x.ico]}"/></svg><span>${x.label}</span></div>`).join('')+foot;
  menu.querySelectorAll('.ctx-item').forEach(el=>el.onclick=ev=>{
    ev.stopPropagation();el.classList.add('picked');closeMsgMenu();
    // «Ответить» трогает поле ввода (клавиатура на телефоне) — ждём, пока меню плавно исчезнет
    const fn=acts[+el.dataset.i].fn;if(acts[+el.dataset.i].ico==='reply')setTimeout(fn,170);else fn();
  });
  [...menu.children].forEach((el,i)=>{el.style.animationDelay=(i*0.02)+'s';});
  // у курсора (или у кнопки ⋮ / точки долгого нажатия)
  let x=e.clientX,y=e.clientY;
  if(x==null||(x===0&&y===0)){const r=e.target?.getBoundingClientRect?.();if(r){x=r.left;y=r.bottom;}}
  menu.classList.add('show');
  const w=menu.offsetWidth||206,h=menu.offsetHeight||acts.length*42;
  menu.style.left=Math.max(8,Math.min(x,window.innerWidth-w-8))+'px';
  menu.style.top=Math.max(8,Math.min(y,window.innerHeight-h-8))+'px';
}
// Удаление сообщения — через окно подтверждения
async function _askDeleteMsg(msg,isOut){
  const peer=peerNames[activeChat]||'';
  const both=isOut&&activeChat!=='saved'&&!activeChat.startsWith('g_');
  const r=typeof slonConfirm==='function'?await slonConfirm({title:'Удалить сообщение',text:'Удалить это сообщение насовсем?',
    buttons:both?[{label:'Удалить у меня и у '+peer,value:'all',danger:true},{label:'Удалить только у меня',value:'me',danger:true},{label:'Отмена',value:null}]
      :[{label:'Удалить',value:'me',danger:true},{label:'Отмена',value:null}]}):'me';
  if(r)deleteMsg(msg,r==='all');
}
// Копировать фото в буфер (браузеры принимают только PNG)
async function _copyImage(msg){
  try{
    const src=await _resolvePhotoSrc(msg.photoId);if(!src)throw 0;
    const img=new Image();img.src=src;await img.decode();
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);
    const blob=await new Promise(r=>c.toBlob(r,'image/png'));
    await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
    toast('Изображение скопировано');
  }catch(e){toast('Не получилось скопировать');}
}
function closeMsgMenu(){$('chatCtxMenu')?.classList.remove('show');_msgMenuTarget=null;}

// ПКМ по сообщению и долгое нажатие на телефоне — открыть меню
(function(){
  const find=el=>{
    const w=el.closest?.('.msg[data-msg-id]');if(!w)return null;
    const f=_getMsgFromHist(w.dataset.msgId);if(!f)return null;
    return {m:f.m,isOut:w.classList.contains('out')};
  };
  const box=()=>$('msgs');
  document.addEventListener('contextmenu',e=>{
    if(!box()?.contains(e.target))return;
    if(e.target.closest('a,input,textarea,video'))return;
    const f=find(e.target);if(!f)return;
    showMsgMenu(e,f.m,f.isOut);
  });
  let lp=null;
  document.addEventListener('touchstart',e=>{
    if(!box()?.contains(e.target)||e.touches.length>1)return;
    const f=find(e.target);if(!f)return;
    const t=e.touches[0];
    lp=setTimeout(()=>{lp=null;navigator.vibrate?.(15);showMsgMenu({clientX:t.clientX,clientY:t.clientY,target:e.target},f.m,f.isOut);},450);
  },{passive:true});
  const cancel=()=>{if(lp){clearTimeout(lp);lp=null;}};
  document.addEventListener('touchmove',cancel,{passive:true});
  document.addEventListener('touchend',cancel,{passive:true});
})();

// ── Ответ на сообщение (как в Telegram): над полем ввода плавно выезжает цитата ──
let _replyTo=null;
function _replySnippet(m){
  return _visibleMessageText(m.text)||(m.photoId?'Фото':m.voiceData?'Голосовое':m.slonData?'Кружок':m.fileInfo?(''+m.fileInfo.name):'Сообщение');
}
function _replyName(m){return m.sender==='me'?(myNick||'Вы'):(m.name||peerNames[m.senderId]||peerNames[activeChat]||'');}
function startReply(m){
  _replyTo={id:m.id,name:_replyName(m),text:String(_replySnippet(m)).slice(0,120)};
  $('rbName').textContent=_replyTo.name;
  $('rbText').textContent=_replyTo.text;
  $('inpWrap').classList.add('replying');
  if(typeof cancelEdit==='function'&&$('msgInp').dataset.editId)cancelEdit();
  $('msgInp').focus();
}
function cancelReply(){_replyTo=null;$('inpWrap').classList.remove('replying');}
// нажали на цитату — прокрутить к исходному сообщению и подсветить
function jumpToMsg(id){
  const box=$('msgs'),selector='[data-msg-id="'+CSS.escape(String(id))+'"]';
  let el=box.querySelector(selector);
  if(!el&&activeChat){
    const i=_rcHistory(activeChat).findIndex(m=>String(m?.id)===String(id));
    if(i>=0){_rcShow(activeChat,i);el=box.querySelector(selector);}
  }
  if(!el){toast('Сообщение не найдено');return;}
  el.scrollIntoView({behavior:'smooth',block:'center'});
  el.classList.remove('msg-flash');void el.offsetWidth;el.classList.add('msg-flash');
}
function _replyHtml(r){
  if(!r)return '';
  return `<div class="msg-reply" onclick="event.stopPropagation();jumpToMsg('${String(r.id).replace(/[^\w-]/g,'')}')"><b>${esc(r.name||'')}</b><span>${esc(_visibleMessageText(r.text)||'')}</span></div>`;
}

async function _downloadPhoto(msg){
  const src=await _resolvePhotoSrc(msg.photoId);
  if(!src){toast('Фото недоступно');return;}
  const a=document.createElement('a');
  a.href=src;
  a.download=msg.fileName||('photo_'+msg.id+'.jpg');
  document.body.appendChild(a);a.click();a.remove();
}

function _downloadVoice(msg){
  if(!msg.voiceData){toast('Аудио недоступно');return;}
  const a=document.createElement('a');
  a.href=msg.voiceData;
  a.download='voice_'+msg.id+'.webm';
  document.body.appendChild(a);a.click();a.remove();
}

function _downloadSlon(msg){
  if(!msg.slonData){toast('Слонкружок недоступен');return;}
  const a=document.createElement('a');
  a.href=msg.slonData;
  a.download='slon_'+msg.id+'.webm';
  document.body.appendChild(a);a.click();a.remove();
}


function _getMsgFromHist(mid){
  for(const hist of [chatHist,grpHist]){
    for(const pid of Object.keys(hist||{})){
      const m=hist[pid].find(x=>x.id===mid);
      if(m)return{m,pid,hist};
    }
  }
  return null;
}

function _updateMsgStatus(mid,status){
  const el=document.querySelector('[data-msg-id="'+mid+'"] .ticks');
  if(el){
    if(status==='read'){el.textContent='✓✓';el.className='ticks read';}
    else if(status==='delivered'){el.textContent='✓✓';el.className='ticks';}
    else if(status==='wait'){el.innerHTML=_msgWaitSvg;el.className='ticks wait';el.title='Ожидает отправки';}
    else{el.textContent='✓';el.className='ticks sent';}
  }
}

function deleteMsg(msg,forAll){
  const mid=msg.id;
  // Удаляем из локальной истории
  const found=_getMsgFromHist(mid);
  if(found&&found.hist===chatHist&&typeof _mlDelete==='function')_mlDelete(found.pid,found.m,forAll);
  if(found){
    found.hist[found.pid]=found.hist[found.pid].filter(m=>m.id!==mid);
    // Удаляем из DOM
    const el=document.querySelector('[data-msg-id="'+mid+'"]');
    if(el)el.remove();
    saveAll();
  }
  if(forAll&&activeChat&&activeChat!=='ai'&&activeChat!=='saved'){
    sendData(conns[activeChat]||activeChat,{type:'msg_delete',id:mid,forAll:true});
  }
  toast(forAll?'Удалено у всех':'Удалено у себя');
}

function _handleMsgDelete(pid,data){
  if(!data.forAll)return;
  const mid=data.id;
  // Удаляем из истории полностью (любые сообщения — и своё и собеседника)
  if(chatHist[pid]){
    chatHist[pid]=chatHist[pid].filter(m=>m.id!==mid);
  }
  // Удаляем из DOM
  const el=document.querySelector('[data-msg-id="'+mid+'"]');
  if(el)el.remove();
  saveAll();
}

function startEditMsg(msg){
  const inp=$('msgInp');
  inp.value=msg.text||'';inp.focus();
  inp.dataset.editId=msg.id;
  const hint=document.createElement('div');
  hint.id='editHint';hint.style.cssText='padding:4px 12px;font-size:12px;color:var(--text2);background:var(--bg2);border-top:1px solid var(--border);';
  hint.innerHTML='Редактирование · <button onclick="cancelEdit()" style="background:none;border:none;color:var(--accent);cursor:pointer;">Отмена</button>';
  const bar=$('editHint');if(bar)bar.remove();
  inp.parentNode.insertBefore(hint,inp);
}

function cancelEdit(){
  const inp=$('msgInp');
  delete inp.dataset.editId;
  const hint=$('editHint');if(hint)hint.remove();
  inp.value='';
}

function _handleMsgEdit(pid,data){
  if(!data.id||!data.text)return;
  const hist=chatHist[pid];if(!hist)return;
  const m=hist.find(x=>x.id===data.id);
  if(m){
    m.text=data.text;m.edited=true;
    const bub=document.querySelector('[data-msg-id="'+data.id+'"] .msg-bub');
    if(bub)bub.innerHTML=esc(data.text)+'<span style="font-size:10px;opacity:.5;margin-left:4px">ред.</span>';
    saveAll();
  }
}

function togglePinMsg(msg){
  msg.pinned=!msg.pinned;
  // Обновляем DOM
  const wrap=document.querySelector('[data-msg-id="'+msg.id+'"]');
  if(wrap){
    const old=wrap.querySelector('.msg-pin-badge');if(old)old.remove();
    if(msg.pinned){const pin=document.createElement('div');pin.className='msg-pin-badge';pin.innerHTML='<svg viewBox="0 0 24 24"><path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z"/></svg>';wrap.querySelector('.msg-body').insertBefore(pin,wrap.querySelector('.msg-body').firstChild);}
  }
  _updatePinnedBar();
  saveAll();
  // Сообщаем собеседнику
  if(activeChat&&activeChat!=='ai'&&activeChat!=='saved'){
    sendData(conns[activeChat]||activeChat,{type:'msg_pin',id:msg.id,pinned:msg.pinned});
  }
}

function _handleMsgPin(pid,data){
  const hist=chatHist[pid];if(!hist)return;
  const m=hist.find(x=>x.id===data.id);
  if(m){
    m.pinned=data.pinned;
    const wrap=document.querySelector('[data-msg-id="'+data.id+'"]');
    if(wrap){
      const old=wrap.querySelector('.msg-pin-badge');if(old)old.remove();
      if(data.pinned){const pin=document.createElement('div');pin.className='msg-pin-badge';pin.innerHTML='<svg viewBox="0 0 24 24"><path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z"/></svg>';wrap.querySelector('.msg-body').insertBefore(pin,wrap.querySelector('.msg-body').firstChild);}
    }
    _updatePinnedBar();saveAll();
  }
}

function _updatePinnedBar(){
  if(!activeChat)return;
  const hist=chatHist[activeChat]||grpHist[activeChat]||[];
  const pinned=hist.filter(m=>m.pinned);
  const bar=$('pinnedBar');const txt=$('pinnedText');
  if(!bar||!txt)return;
  if(pinned.length>0){
    bar.classList.add('show');
    txt.textContent=(_visibleMessageText(pinned[pinned.length-1].text)||'Медиа').slice(0,50);
    const lbl=$('pinnedLbl');if(lbl)lbl.textContent='Закреплённое сообщение'+(pinned.length>1?' #'+pinned.length:'');
  }else{
    bar.classList.remove('show');
  }
}

function scrollToPinned(){
  if(!activeChat)return;
  const hist=chatHist[activeChat]||grpHist[activeChat]||[];
  const pinned=hist.filter(m=>m.pinned);
  if(!pinned.length)return;
  const last=pinned[pinned.length-1];
  jumpToMsg(last.id);
}

function deleteChatFor(forAll){
  if(!activeChat||activeChat==='ai')return;
  if(forAll){
    // Чистим у обоих
    chatHist[activeChat]=[];
    renderChat(activeChat);
    sendData(conns[activeChat]||activeChat,{type:'chat_delete',forAll:true});
    toast('Чат удалён у всех');
  }else{
    // Только у себя — удаляем чат насовсем
    if(typeof _deleteChatFull==='function'){_deleteChatFull(activeChat);return;}
    delete chatHist[activeChat];
    delete peerNames[activeChat];
    delete peerAvatars[activeChat];
    const si=$('si-'+activeChat);if(si)si.remove();
    $('chatPanel').classList.remove('open');
    activeChat=null;
    saveAll();
    toast('Чат удалён');
  }
}

function _handleChatDelete(pid,data){
  if(!data.forAll)return;
  chatHist[pid]=[];
  if(activeChat===pid)renderChat(pid);
  saveAll();
  toast((peerNames[pid]||('@'+pid))+' удалил историю чата');
}

// В DOM держим только несколько соседних страниц. Границы берём из реальных
// сообщений, т.к. синхронизация может удалить запись или заменить массив истории.
const _rcSize=32;
let _rcView=null;
function _rcHistory(id){return (id.startsWith('g_')?grpHist[id]:chatHist[id])||[];}
function _rcWrite(page,msg){
  const before=page.lastElementChild;
  _appendBubble(msg,page);
  const el=page.lastElementChild;
  if(el&&el!==before)el._entry=msg;
}
function _rcPage(hist,from,to,prevTs){
  const page=document.createElement('div');
  page.className='history-page';
  page.dataset.lastMsgTs=String(prevTs||0);
  if(!from)page.innerHTML='<div class="sys">Начало чата</div>';
  for(let i=from;i<to;i++)if(hist[i])_rcWrite(page,hist[i]);
  return page;
}
function _rcEdge(box,hist,older){
  let page=older?box.firstElementChild:box.lastElementChild;
  for(;page;page=older?page.nextElementSibling:page.previousElementSibling){
    let el=older?page.firstElementChild:page.lastElementChild;
    for(;el;el=older?el.nextElementSibling:el.previousElementSibling){
      const m=el._entry;if(!m)continue;
      let i=hist.indexOf(m);
      if(i<0&&m.id)i=hist.findIndex(x=>x?.id===m.id);
      if(i>=0)return i;
    }
  }
  return -1;
}
function _rcShow(id,center){
  const box=$('msgs'),hist=_rcHistory(id);
  const from=Math.max(0,center==null?hist.length-40:Math.min(hist.length-40,center-20));
  const to=Math.min(hist.length,from+40);
  _rcView={id,older:from>0,newer:to<hist.length};
  box.classList.toggle('is-group',id.startsWith('g_')||id==='ai');
  box.replaceChildren(_rcPage(hist,from,to));
  $('scrollDownBtn')?.classList.toggle('show',_rcView.newer);
}
function _rcTrim(box,older){
  while(box.childElementCount>5){
    if(older){box.lastElementChild.remove();_rcView.newer=true;}
    else{box.firstElementChild.remove();_rcView.older=true;}
  }
}
// При догрузке запоздавших сообщений собираем одно окно за кадр. Привязка
// к видимой строке сохраняется, даже когда перед ней вставилась новая запись.
function _rcRefresh(id){
  const view=_rcView;
  if(!view||view.id!==id)return renderChat(id);
  if(view.refresh)return;
  view.refresh=requestAnimationFrame(()=>{
    view.refresh=0;
    if(_rcView!==view||activeChat!==id)return;
    const box=$('msgs');
    if(!view.newer&&box.scrollHeight-box.scrollTop-box.clientHeight<96)return renderChat(id);
    const hist=_rcHistory(id);
    const y=box.scrollTop+Math.min(190,box.clientHeight/2);
    for(const node of box.querySelectorAll('.history-page > *')){
      const m=node._entry;
      if(!m||node.offsetTop+node.offsetHeight<y)continue;
      const i=hist.indexOf(m);if(i<0)continue;
      const pos=node.offsetTop-box.scrollTop;
      _rcShow(id,i);
      const anchor=Array.from(box.firstElementChild.children).find(el=>el._entry===m);
      if(anchor)box.scrollTo({top:anchor.offsetTop-pos,behavior:'instant'});
      _updatePinnedBar();
      return;
    }
    renderChat(id);
  });
}
function _rcExtend(box,older){
  const v=_rcView,hist=_rcHistory(v.id);
  const edge=_rcEdge(box,hist,older);
  if(edge<0)return;
  const from=older?Math.max(0,edge-_rcSize):edge+1;
  const to=older?edge:Math.min(hist.length,from+_rcSize);
  if(older)v.older=from>0;else v.newer=to<hist.length;
  if(from>=to)return;
  const page=_rcPage(hist,from,to,older?0:box.lastElementChild.dataset.lastMsgTs);
  // Сохраняем видимую позицию при добавлении/снятии страницы сверху.
  const first=box.firstElementChild.firstElementChild;
  const anchor=older?(first?.nextElementSibling||first||box.firstElementChild):box.lastElementChild;
  const adjust=older||box.childElementCount>=5;
  const pos=adjust?anchor.offsetTop-box.scrollTop:0;
  if(older){
    if(first?.classList.contains('date-separator')&&page.dataset.lastMsgTs!=='0'&&
      first.textContent===fmtDateSeparator(+page.dataset.lastMsgTs))first.remove();
    box.prepend(page);
  }else box.append(page);
  _rcTrim(box,older);
  if(adjust)box.scrollTo({top:anchor.offsetTop-pos,behavior:'instant'});
}
function _rcOnScroll(){
  const v=_rcView,box=$('msgs');
  if(!v||v.id!==activeChat||!box.clientHeight)return;
  const y=box.scrollTop,rest=box.scrollHeight-box.clientHeight-y;
  const limit=Math.min(box.clientHeight*.7,620);
  if(v.older&&y<limit&&y<rest)_rcExtend(box,true);
  else if(v.newer&&rest<limit)_rcExtend(box,false);
  $('scrollDownBtn')?.classList.toggle('show',v.newer||rest>300);
}
$('msgs')?.addEventListener('scroll',_rcOnScroll,{passive:true});

// Точка входа для живых сообщений. Расширения рисуют только содержимое пузыря.
function appendMsg(msg,container){
  if(container)return _appendBubble(msg,container);
  const box=$('msgs'),v=_rcView;
  if(!v||v.id!==activeChat)return _appendBubble(msg,box);
  if(v.newer){
    if(msg.sender==='me'){_rcShow(activeChat);scrollDown(true);}
    return;
  }
  let page=box.lastElementChild;
  if(!page?.classList.contains('history-live')||page.childElementCount>=_rcSize){
    if(box.childElementCount>=5){
      const next=box.children[1],pos=next.offsetTop-box.scrollTop;
      if(pos>0){
        v.newer=true;
        if(msg.sender==='me')scrollDown(true);
        else $('scrollDownBtn')?.classList.add('show');
        return;
      }
      box.firstElementChild.remove();v.older=true;
      box.scrollTo({top:next.offsetTop-pos,behavior:'instant'});
    }
    const prevTs=page?.dataset.lastMsgTs;
    page=document.createElement('div');page.className='history-page history-live';
    page.dataset.lastMsgTs=prevTs||'0';box.append(page);
  }
  _rcWrite(page,msg);
}
function renderChat(id){
  _rcShow(id);
  _updatePinnedBar();
  scrollDown(true);
  _sendRead(id,true);
}

// «Прочитано» собеседнику: чат открыт и виден на экране. Шлём «всё до последнего
// входящего» (upto) — надёжно, даже если какое-то отдельное подтверждение потерялось.
function _sendRead(id,force){
  if(!id||id==='ai'||id==='saved'||id.startsWith('g_')||(typeof _isChannelId==='function'&&_isChannelId(id)))return;
  if(document.visibilityState!=='visible'||activeChat!==id)return;
  if(_compactUI&&$('sidebar')?.classList.contains('open'))return;   // на телефоне открыт список, а не чат
  const hist=chatHist[id]||[];
  const unread=hist.filter(m=>m?.sender==='inc'&&!m.readSent);
  if(!unread.length&&!force)return;
  let upto=0;for(let i=hist.length-1;i>=0;i--){const m=hist[i];if(m&&m.sender==='inc'&&(m.ts||0)>upto){upto=m.ts;break;}}
  if(!upto)return;
  sendData(conns[id]||id,{type:'read',ids:unread.map(m=>m.id).slice(-50),upto});
  if(unread.length){unread.forEach(m=>m.readSent=true);saveAll();}
}
// Вернулись в приложение / закрыли список на телефоне — дочитываем открытый чат
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(()=>_sendRead(activeChat),300);});
window.addEventListener('focus',()=>setTimeout(()=>_sendRead(activeChat),300));

function clearChat(){
  if(activeChat.startsWith('g_'))grpHist[activeChat]=[];else chatHist[activeChat]=[];
  renderChat(activeChat);saveAll();toast('Чат очищен');
}

function showChatDeleteMenu(){
  if(!activeChat||activeChat==='ai')return;
  _askDeleteChat(activeChat);
}

function showRemoteTyping(pid){
  if(activeChat!==pid)return;
  $('typing').classList.add('show');scrollDown('soft');
  clearTimeout(typingTimers[pid]);
  typingTimers[pid]=setTimeout(()=>$('typing').classList.remove('show'),2800);
}

// Поле ввода: есть текст → круглая кнопка «отправить», пусто → «микрофон»
// Кнопка «Отправить» не забирает фокус у поля — клавиатура остаётся открытой (как в Telegram)
let _inpHadFocus=false;
function _keepInpFocus(e){_inpHadFocus=document.activeElement===$('msgInp');if(_inpHadFocus)e.preventDefault();}
function _restoreInpFocus(){if(_inpHadFocus){const i=$('msgInp');if(i&&document.activeElement!==i)i.focus({preventScroll:true});}_inpHadFocus=false;}
let _inpComp='';   // слово, которое сейчас набирается (composition)
function _syncInpState(){
  const inp=$('msgInp');$('inpWrap')?.classList.toggle('has-text',!!(inp?.value.trim()||_inpComp.trim()));
}

// Android (русская раскладка и подсказки клавиатуры): слово набирается в режиме «composition»,
// и input/value приходят с опозданием — поэтому кнопка «отправить» не появлялась. Следим и за этим.
(function(){
  const bind=()=>{
    const i=document.getElementById('msgInp');if(!i){setTimeout(bind,500);return;}
    i.addEventListener('compositionupdate',e=>{_inpComp=e.data||'';_syncInpState();});
    i.addEventListener('compositionend',()=>{_inpComp='';});
    ['compositionend','keyup','change','paste','cut'].forEach(ev=>i.addEventListener(ev,()=>setTimeout(_syncInpState,0)));
    i.addEventListener('input',_syncInpState);
    i.addEventListener('blur',_syncInpState);
  };
  bind();
})();
function onTyping(el){
  resizeInp(el);
  _syncInpState();
  if(activeChat!=='ai'&&activeChat!=='saved'&&!activeChat.startsWith('g_')&&(_fbMode||conns[activeChat]?.open))
    sendData(conns[activeChat]||activeChat,{type:'typing'});
}

function handleFile(inp){
  const file=inp.files[0];if(!file)return;
  const target=inp._chat||activeChat,caption=String(inp._caption||'').trim().slice(0,1024);
  if(target!==activeChat){toast('Чат изменился — выбери фото ещё раз');return;}
  if(file.size>500*1024*1024){toast('Файл > 500 МБ');inp.value='';return;}
  inp.value='';const isImg=file.type.startsWith('image/');
  const reader=new FileReader();
  reader.onload=async e=>{
    if(target!==activeChat){toast('Чат изменился — выбери фото ещё раз');return;}
    const data=e.target.result,fid='f'+Date.now()+'_'+Math.random().toString(36).slice(2,9);
    const ts=Date.now();
    if(isImg){
      const photoId=storePhoto(data),thumb=await makeThumb(data);
      if(target!==activeChat){toast('Чат изменился — выбери фото ещё раз');return;}
      const msg={id:fid,sender:'me',ts,time:fmtTime(ts),photoId,photoThumb:thumb||data,fileName:file.name,uploadProgress:0,...(caption?{caption}:{})};
      pushMsg(msg);sendFileTo(fid,file.name,file.type,true,data,ts,caption);
    }else{
      const fdid='fd_'+fid;fileStore[fdid]=data;
      const msg={id:fid,sender:'me',ts,time:fmtTime(ts),fileInfo:{name:file.name,size:fmtSz(file.size)},fileDataId:fdid,uploadProgress:0,...(caption?{caption}:{})};
      pushMsg(msg);sendFileTo(fid,file.name,file.type,false,data,ts,caption);
    }
  };
  reader.readAsDataURL(file);
}

function pushMsg(msg){
  const h=activeChat.startsWith('g_')?grpHist:chatHist;
  if(!h[activeChat])h[activeChat]=[];
  h[activeChat].push(msg);appendMsg(msg);scrollDown();
  updatePreview(activeChat,'Вы:'+(msg.fileName||'Файл').slice(0,20));saveAll();
}

async function sendFileTo(fid,name,mime,isImg,data,ts,caption){
  // В Firebase-режиме используем большие chunks (~100KB) чтобы меньше RTDB вызовов,
  // но ниже лимита 256KB на один RTDB child
  const chunkSize=_fbMode?100000:CHUNK;
  const chunks=[];
  for(let i=0;i<data.length;i+=chunkSize)chunks.push(data.slice(i,i+chunkSize));
  const total=chunks.length;

  const doSend=async (conn,pid)=>{
    sendData(conn,{type:'file_start',id:fid,name,mime,chunks:total,isImg,ts,...(caption?{caption}:{})});
    for(let i=0;i<total;i++){
      sendData(conn,{type:'file_chunk',id:fid,i,d:chunks[i]});
      // Обновляем прогресс на каждые 5%, чтобы не перерисовывать слишком часто
      const pct=Math.round(((i+1)/total)*100);
      _setMsgUploadProgress(fid,pct);
      // В Firebase-режиме делаем yield в event loop чтобы не блокировать UI
      if(_fbMode&&i%3===0)await new Promise(r=>setTimeout(r,0));
    }
    sendData(conn,{type:'file_end',id:fid});
    _setMsgUploadProgress(fid,100);
    setTimeout(()=>_setMsgUploadProgress(fid,null),500); // убрать индикатор
  };

  if(activeChat.startsWith('g_')){
    const gid=activeChat;
    const g=groups[gid]||{};
    const promises=[];
    g.members?.forEach(pid=>{
      if(pid!==myUsername&&(_fbMode||conns[pid]?.open))promises.push(doSend(conns[pid]||pid,pid));
    });
    await Promise.all(promises);
    // Публикуем в grp_msgs чтобы участники онлайн позже тоже видели
    if(window._fbDb&&_fbMode){
      window._fbSet(window._fbRef(window._fbDb,'grp_msgs/'+gid+'/'+fid),{
        id:fid,type:'file',gid,sid:myUsername,nick:myNick||('@'+myUsername),
        avatar:myAvatar||null,fileName:name,fileMime:mime,fileIsImg:isImg,ts:ts||Date.now()
      }).catch(()=>{});
    }
  }else if(activeChat!=='ai'){
    const chat=activeChat,m=(chatHist[chat]||[]).find(x=>x.id===fid);
    await _mlSendMedia(chat,fid,isImg?'photo':'file',data,{name,mime,ts,size:m?.fileInfo?.size||'',caption},
      pct=>_setMsgUploadProgress(fid,Math.min(99,pct)));
    _setMsgUploadProgress(fid,100);setTimeout(()=>_setMsgUploadProgress(fid,null),500);
  }
}

function _setMsgUploadProgress(fid,pct){
  // Найти сообщение в любом активном чате
  for(const hist of Object.values(chatHist)){
    if(!hist)continue;
    const m=hist.find(x=>x.id===fid);
    if(m){m.uploadProgress=pct; break;}
  }
  const el=document.querySelector('[data-msg-id="'+fid+'"] .upload-progress');
  if(el){
    if(pct==null||pct>=100){el.style.display='none';}
    else{el.style.display='';el.dataset.pct=pct;_renderProgressRing(el,pct);}
  }
}

function _renderProgressRing(el,pct){
  const r=14, c=2*Math.PI*r;
  const dash=(pct/100)*c;
  el.innerHTML=
    '<svg width="36" height="36" viewBox="0 0 36 36" style="transform:rotate(-90deg)">'+
      '<circle cx="18" cy="18" r="'+r+'" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="3"/>'+
      '<circle cx="18" cy="18" r="'+r+'" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" '+
        'stroke-dasharray="'+dash+' '+c+'" style="transition:stroke-dasharray .15s"/>'+
    '</svg>'+
    '<div class="upload-pct">'+pct+'%</div>';
}

function _showIncomingFileProgress(pid,fid,name,totalChunks){
  // Прогресс показываем в превью чата (опционально); просто toast при больших файлах
  if(totalChunks>5){
  }
}

function _updateIncomingFileProgress(fid,recv,total){
  // Можно дополнительно показывать; для минимализма пока пропускаем
}

function _hideIncomingFileProgress(fid){
  delete _incFileProgress[fid];
}

async function finishFile(fid,pid){
  const f=inFiles[fid];if(!f)return;
  for(let i=0;i<f.total;i++)if(f.parts[i]==null){toast('Файл неполный');delete inFiles[fid];return;}
  const fullData=f.parts.join('');
  const isImg=f.mime?.startsWith('image/')||f.isImg;
  delete inFiles[fid];
  const msgTs=f.ts||Date.now();
  let msg;
  if(isImg){
    const photoId=storePhoto(fullData),thumb=await makeThumb(fullData);
    msg={id:fid,sender:'inc',name:peerNames[pid]||('@'+pid),avatar:peerAvatars[pid]||null,ts:msgTs,time:fmtTime(msgTs),photoId,photoThumb:thumb||fullData,fileName:f.name};
    if(f.caption)msg.caption=String(f.caption).slice(0,1024);
  }else{
    const fdid='fd_'+fid;
    try{
      const b64=_duParts(fullData).b64;
      const bin=atob(b64);const arr=new Uint8Array(bin.length);
      for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);
      fileStore[fdid]=URL.createObjectURL(new Blob([arr],{type:f.mime||'application/octet-stream'}));
    }catch(e){fileStore[fdid]=null;}
    msg={id:fid,sender:'inc',name:peerNames[pid]||('@'+pid),avatar:peerAvatars[pid]||null,ts:msgTs,time:fmtTime(msgTs),fileInfo:{name:f.name,size:''},fileDataId:fdid};
    if(f.caption)msg.caption=String(f.caption).slice(0,1024);
  }
  if(!chatHist[pid])chatHist[pid]=[];
  chatHist[pid].push(msg);
  if(activeChat===pid){appendMsg(msg);scrollDown();}
  else addUnread(pid);
  saveAll();
}

async function dlFile(fdid,name){
  const src=await _resolveFileSrc(fdid);
  if(!src){toast('Файл недоступен');return;}
  const a=document.createElement('a');a.href=src;a.download=name;a.click();
}

async function _resolveFileSrc(fdid){
  if(!fdid)return null;
  if(fdid.startsWith('idb:')){
    const parts=fdid.split(':');
    return await _loadMediaFromIdb(parts[1],parts[2]||'file');
  }
  return fileStore[fdid]||null;
}

function scrollDown(force){
  const m=$('msgs');if(!m)return;
  if(_rcView?.newer){
    if(force!==true)return;
    _rcShow(activeChat);
  }
  const view=_rcView;
  if(force!==true){
    const last=m.lastElementChild?.lastElementChild;
    if((force==='soft'||!last?.classList.contains('out'))&&m.scrollHeight-m.scrollTop-m.clientHeight>=160)return;
  }
  if(view?.scrollFrame)cancelAnimationFrame(view.scrollFrame);
  const frame=requestAnimationFrame(()=>{
    if(view!==_rcView)return;
    if(view)view.scrollFrame=0;
    m.scrollTo({top:m.scrollHeight,behavior:force===true||document.body.classList.contains('perf-nosmooth')?'instant':'smooth'});
  });
  if(view)view.scrollFrame=frame;
}

function resizeInp(el){
  el.style.height='auto';
  el.style.height=Math.min(el.scrollHeight,100)+'px';
  if(el.id==='msgInp')_syncInpState();
}

function handleKey(e){
  if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMsg();}
}

function showChatCtxMenu(e,id){
  e.preventDefault();e.stopPropagation();
  ctxTargetId=id;
  const menu=$('chatCtxMenu');
  const isArch=!!archivedChats[id];
  const isPinned=!!pinnedChats[id];
  const isMuted=!!mutedChats[id];
  const isChannel=id===SLON_CHANNEL_ID;
  const isSpecial=id==='ai'||id==='saved'; // нет пина/мьюта/архива для этих

  const item=(svgPath,label,fn,danger)=>`<div class="ctx-item${danger?' danger':''}" onclick="${fn}">
      <svg viewBox="0 0 24 24"><path d="${svgPath}"/></svg><span>${label}</span></div>`;

  let html='';
  if(!isSpecial){
    html+=item('M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zm0 12.5c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8a3 3 0 100 6 3 3 0 000-6z',
      'Просмотр','_ctxPreview()');
    html+=item('M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z',
      'Отметить как непрочитанное','_ctxMarkUnread()');
    html+='<div class="ctx-item" onclick="event.stopPropagation();_ctxAddToFolder()"><svg viewBox="0 0 24 24"><path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg><span style="flex:1">Добавить в папку</span><svg style="width:13px;height:13px;fill:var(--text2)"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" fill="none"/></svg></div>';
    html+='<div class="ctx-sep"></div>';
    html+=item(isPinned?'M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2z':'M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2z',
      isPinned?'Открепить':'Закрепить чат','ctxPinToggle()');
    html+=item(isMuted?'M18 16.08c.67-.06 1.27-.35 1.73-.81L21 14c.49-.49.49-1.28 0-1.77l-4.24-4.24-4.24-4.24L4.27 1.49 3 2.77l4.5 4.5C6.61 8.24 6 9.56 6 11v4c0 1.1-.9 2-2 2v1h9.05l2.86 2.86 1.27-1.27L18 16.08zM7.58 9.35L17 18.76V19H5v-8c0-1.17.45-2.23 1.17-3.02l1.41 1.37zM11 21c1.1 0 2-.9 2-2H9c0 1.1.9 2 2 2zm1.5-14h-1V5.73L15 9.23V11h-2.5z':'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
      isMuted?'Включить уведомления':'Выключить уведомления','ctxMuteToggle()');
    if(!isChannel){
      html+=item('M20 4H4v2h16V4zm1 4H3v12c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8zm-9 9l-5-5h3V9h4v3h3l-5 5z',
        isArch?'Из архива':'В архив','ctxArchiveToggle()');
    }
    html+='<div class="ctx-sep"></div>';
    html+=item('M6 13h12v-2H6v2zm-4 6h20v-2H2v2zM2 5v2h20V5H2z','Очистить историю','ctxClearHistory()');
  }
  html+=item('M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
    'Удалить чат','ctxDeleteChat()',true);

  // Строим с stagger-анимацией
  menu.innerHTML=html;
  [...menu.children].forEach((el,i)=>{el.style.animationDelay=(i*0.02)+'s';});

  menu.style.left=Math.min(e.clientX,window.innerWidth-206)+'px';
  menu.style.top=Math.min(e.clientY,window.innerHeight-menu.children.length*42-10)+'px';
  menu.classList.add('show');
}

function _ctxPreview(){
  $('chatCtxMenu').classList.remove('show');
  if(!ctxTargetId)return;
  toast('Предпросмотр скоро появится');
}

function _ctxMarkUnread(){
  $('chatCtxMenu').classList.remove('show');
  if(!ctxTargetId)return;
  addUnread(ctxTargetId);
  toast('Отмечено как непрочитанное');
}

function _ctxAddToFolder(){
  if(!ctxTargetId)return;
  _ctxFolderMenu(ctxTargetId); // подменю с папками — settings-extra.js
}

function ctxClearHistory(){
  $('chatCtxMenu').classList.remove('show');
  if(!ctxTargetId)return;
  const id=ctxTargetId;
  showModal(`
    <div class="m-title">Очистить историю?</div>
    <div class="m-info">Все сообщения в чате с <b>${esc(peerNames[id]||('@'+id))}</b> будут удалены. Сам чат и контакт останутся.</div>
    <div class="m-btns">
      <button class="btn-cancel" onclick="closeModal()">Отмена</button>
      <button class="btn-danger" onclick="_doClearHistory('${id}')">Очистить</button>
    </div>
  `);
}

function _doClearHistory(id){
  closeModal();
  if(id.startsWith('g_'))grpHist[id]=[];else chatHist[id]=[];
  if(activeChat===id)renderChat(id);
  updatePreview(id,'');
  saveAll();
  toast('История очищена');
}

function ctxPinToggle(){
  $('chatCtxMenu').classList.remove('show');
  if(!ctxTargetId)return;
  const id=ctxTargetId;
  if(pinnedChats[id]){
    delete pinnedChats[id];
    toast('Чат откреплён');
  }else{
    pinnedChats[id]=true;
    toast('Чат закреплён');
  }
  saveAll();
  rebuildSidebar(); // Перестраиваем сайдбар чтобы закреплённые были сверху
}

function ctxMuteToggle(){
  $('chatCtxMenu').classList.remove('show');
  if(!ctxTargetId)return;
  const id=ctxTargetId;
  if(mutedChats[id]){
    delete mutedChats[id];
  }else{
    mutedChats[id]=true;
  }
  saveAll();
  // Обновляем иконку в сайдбаре
  _updateSbMuteIcon(id);
}

function _updateSbMuteIcon(id){
  const el=$('si-'+id);if(!el)return;
  let muteEl=el.querySelector('.sb-mute');
  if(mutedChats[id]){
    if(!muteEl){
      muteEl=document.createElement('span');
      muteEl.className='sb-mute';
      muteEl.innerHTML=_ico('bellOff');
      muteEl.style.cssText='width:12px;height:12px;position:absolute;top:4px;right:4px;opacity:.6;color:var(--text2)';
      el.style.position='relative';
      el.appendChild(muteEl);
    }
  }else{
    muteEl?.remove();
  }
}

function ctxArchiveToggle(){
  $('chatCtxMenu').classList.remove('show');
  if(!ctxTargetId)return;
  if(archivedChats[ctxTargetId]){
    delete archivedChats[ctxTargetId];
    // Move from archive back to main list
    const el=$('si-'+ctxTargetId);
    if(el){el.classList.remove('archived');$('sbList').appendChild(el);}
    toast('Чат возвращён из архива');
  }else{
    archivedChats[ctxTargetId]=true;
    // Move to archive list
    const el=$('si-'+ctxTargetId);
    if(el){el.classList.add('archived');$('archiveList').appendChild(el);}
    updateArchiveHeader();
    toast('Чат перемещён в архив');
    if(activeChat===ctxTargetId)openChat('ai');
  }
  saveAll();
  updateArchiveHeader();
}

function ctxDeleteChat(){
  $('chatCtxMenu').classList.remove('show');
  if(!ctxTargetId)return;
  const id=ctxTargetId;
  _askDeleteChat(id);
}
// Удалить чат: у меня и у собеседника / только у меня (как в Telegram)
async function _askDeleteChat(id){
  const name=peerNames[id]||('@'+id);
  const personal=!id.startsWith('g_')&&id!=='saved'&&!(typeof _isChannelId==='function'&&_isChannelId(id));
  const r=await slonConfirm({title:'Удалить чат',avatar:(peerAvatars[id]?'<img src="'+esc(peerAvatars[id])+'" alt="">':''),
    text:'Удалить чат с '+name+' насовсем?',
    buttons:personal?[{label:'Удалить у меня и у '+name,value:'all',danger:true},{label:'Удалить только у меня',value:'me',danger:true},{label:'Отмена',value:null}]
      :[{label:'Удалить',value:'me',danger:true},{label:'Отмена',value:null}]});
  if(!r)return;
  if(r==='all')sendData(conns[id]||id,{type:'chat_delete',forAll:true});
  doDeleteChat(id);
}

function doDeleteChat(id){
  closeModal();
  if(typeof _deleteChatFull==='function'){_deleteChatFull(id);return;} // полное удаление (settings-extra.js)
  if(id.startsWith('g_')){delete grpHist[id];}
  else{chatHist[id]=[];}
  delete archivedChats[id];
  const el=$('si-'+id);if(el)el.remove();
  if(activeChat===id)openChat('ai');
  updatePreview('ai','');
  saveAll();
  toast('Чат удалён');
}

function updateArchiveHeader(){
  const hdr=$('archiveHdr');
  const hasArchived=$('archiveList').children.length>0;
  hdr.style.display=hasArchived?'flex':'none';
  if(typeof _arcUpdate==='function')_arcUpdate(); // новый архив (settings-extra.js)
}

function toggleArchiveSection(){
  const list=$('archiveList');
  const arrow=$('archiveArrow');
  list.classList.toggle('open');
  arrow.textContent=list.classList.contains('open')?'▾':'▸';
}
