// Автономный макет. Никакого звука, загрузки треков или удалённых обложек.
(()=>{
  const cover=(hue,i)=>{
    const canvas=document.createElement('canvas');
    const size=canvas.width=canvas.height=600,c=canvas.getContext('2d');
    const bg=c.createLinearGradient(0,0,size*.4,size);
    bg.addColorStop(0,'hsl('+hue+',75%,9%)');
    bg.addColorStop(.52,'hsl('+(hue+15)+',82%,33%)');
    bg.addColorStop(1,'hsl('+(hue+5)+',88%,7%)');
    c.fillStyle=bg;c.fillRect(0,0,size,size);
    for(let n=0;n<115;n++){
      c.beginPath();c.moveTo(-2,360+n*1.6);
      c.bezierCurveTo(170,465-n*4,260,650-n*3,602,95+n*2.35);
      c.strokeStyle='hsla('+(hue+43-n*.85)+',99%,'+(62+17*Math.sin(n*.118))+'%,.82)';
      c.lineWidth=1.5;c.stroke();
    }
    const moon=c.createLinearGradient(180,120,240,260);
    moon.addColorStop(0,'#fff');moon.addColorStop(1,'hsl('+(hue-25)+',86%,71%)');
    c.fillStyle=moon;c.beginPath();c.arc(398,156,62,0,Math.PI*2);c.fill();
    c.font='600 17px system-ui';c.fillStyle='#e2f5ff';
    c.fillText('SLON    /    0'+(i+1),35,50);
    c.font='700 54px system-ui';c.fillText(['СЕВЕР','ПОЛЮС','ЛЁД','ТАЙГА'][i],32,555);
    return canvas.toDataURL('image/jpeg',.91);
  };
  localStorage.setItem(_npKeyLS(),'0');
  _mmMediaSession=()=>{};_msPos=()=>{};_nmSync=()=>{};
  _mmUserLoaded=myUsername;_mm.loaded=true;_mmCloudAt=Date.now();_mmFamLoad=async()=>{};
  _mm.list=['Северное сияние','На полюсе','Тонкий лёд','За горизонтом'].map((title,i)=>({
    id:'demo'+i,title,local:true,artist:'Студия SLON',dur:212,album:'Полярная ночь',cover:cover([209,271,173,10][i],i)
  }));
  for(const item of _mm.list)item.coverUrl=item.cover;
  _artLoad()[_artKey('Студия SLON')]={u:_mm.list[3].cover,ts:Date.now()};
  _mmLoad=async()=>_mm.list;_apiToken=()=>'';
  _mm.queue=_mm.list.map(x=>x.id);
  _mm.cur=_mm.list[0];_islTr={..._mm.cur,mm:_mm.cur.id};_pxAudioId=_islTr.id;
  _pxAudio=Object.assign(new EventTarget(),{paused:false,currentTime:82,duration:212,
    pause(){this.paused=true;_isl();},async play(){this.paused=false;_isl();}});
  _islOpen=false;_isl();
})();
