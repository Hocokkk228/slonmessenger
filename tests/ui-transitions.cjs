// Изолированный тест навигации. Запуск через TRANSITIONS=1 node tests/ui-perf.cjs.
// Вкладки, обратный переход, активность анимаций, стоимость кадра на той же нагрузке.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
module.exports=async function transitions(page){
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU||4)});
  const count=Number(process.env.TRACKS||600);
  await page.evaluate(n=>{
    _mmUserLoaded=myUsername;_mm.loaded=true;
    _mm.list=Array.from({length:n},(_,i)=>({id:'local_'+i,artist:'Исполнитель '+i%90,album:'Альбом '+i%60,title:'Трек '+i,dur:147,local:true}));
    _mmLoad=async()=>_mm.list;_mmFamLoad=async()=>{};
    _apiToken=()=>'';_mm.base='';
    window.stats={};window.fxEvents=[];
    for(const k of ['_spRender','_mxRefresh','_mmPaint','_mxGroups','_mxHome','_rcShow','_showContactsList','_mxLib','updateChatHeader','saveAll','_mmPaintPlay']){
      if(typeof window[k]!=='function')continue;
      const fn=window[k];window[k]=function(){
        const s=performance.now();
        try{return fn.apply(this,arguments);}
        finally{
          const entry=stats[k]||(stats[k]={calls:0,ms:0});
          entry.calls++;entry.ms+=performance.now()-s;
        }
      };
    }
    for(const ev of ['transitionstart','transitionend','transitioncancel','animationstart']){
      document.addEventListener(ev,e=>{
        if(e.type==='animationstart'&&!/^(nav|spPage|mxIn|tab)/i.test(e.animationName))return;
        if(e.type!=='animationstart'&&e.propertyName!=='transform'&&e.propertyName!=='translate')return;
        if(e.target.matches('#spPanel,.sp-page,#contactsPanel,#sidebar,#chatPane,#sDock,.sdock-page,#mxBody,.mx-frame,.mx-content,.sdock-ind,#spBase,#msgs,.mx-list-view,.nav-stage')){
          fxEvents.push([e.target.id||e.target.classList[0],ev,Math.round(performance.now()-window.started)]);
        }
      },true);
    }
    window.runNav=step=>new Promise(resolve=>{
      window.stats={};window.fxEvents=[];window.tasks.length=0;
      requestAnimationFrame(()=>{
        const start=window.started=performance.now(),gaps=[];let last=start;
        performance.mark('nav-'+step);
        switch(step){
          case 'enter':case 'reopen':openChat('peer0');break;
          case 'other':openChat('peer1');break;
          case 'back':case 'back2':case 'back3':backToList();break;
          case 'music':case 'music2':_dockTap('main','music');break;
          case 'library':_dockTap('music','lib');break;
          case 'artists':_mxChipGo('art');break;
          case 'tracks':_mxChipGo('tracks');break;
          case 'search':_dockTap('music','search');break;
          case 'home':_dockTap('music','home');break;
          case 'contacts':case 'contacts2':_dockTap('main','contacts');break;
          case 'settings':case 'settings2':_dockTap('main','settings');break;
          default:_dockTap('main','chats');
        }
        const js=Math.round(performance.now()-start);
        requestAnimationFrame(function tick(){
          const now=performance.now();
          gaps.push(Math.round(now-last));last=now;
          if(now-start<535)return requestAnimationFrame(tick);
          const names=Object.entries(stats).filter(([,v])=>v.ms>=.6||v.calls>1).map(([k,v])=>k.replace(/^_/,'')+'*'+v.calls+'='+Math.round(v.ms));
          const max=Math.max(...gaps),slow=gaps.filter(t=>t>33).length,first=gaps[0];
          const events=fxEvents.filter(x=>x[1]==='transitionstart'||x[1]==='animationstart').map(x=>x[0]+'@'+x[2]);
          const dom=document.getElementsByTagName('*').length;
          resolve({js,first,max,slow,frames:gaps.length,dom,events,names,long:tasks.map(a=>a[1]),gaps});
        });
      });
    });
  },count);
  await page.waitForTimeout(300);
  const measure=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const results={},events=[];
  if(process.env.NAV_TRACE){
    cdp.on('Tracing.dataCollected',data=>events.push(...data.value));
    await cdp.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,disabled-by-default-devtools.timeline',transferMode:'ReportEvents'});
  }
  for(const name of (process.env.STEPS||'enter back reopen back2 other back3 music library artists tracks search home list music2 list2 settings list3 contacts settings2 contacts2 list4').split(' ')){
    const a=await measure();
    const info=await page.evaluate(step=>window.runNav(step),name);
    const b=await measure();
    const ms=k=>Math.round((b[k]-a[k])*1000);
    const data={...info,task:ms('TaskDuration'),script:ms('ScriptDuration'),style:ms('RecalcStyleDuration'),layout:ms('LayoutDuration'),layouts:b.LayoutCount-a.LayoutCount};
    results[name]=data;
    console.log(name,[info.js,info.first,info.max,info.slow,info.frames,data.task,data.script,data.style,data.layout,data.layouts,info.dom].join(' '),info.names.join(' '),info.events.join(' '));
    if(process.env.NAV_SNAP&&process.env.SHOTS){
      fs.mkdirSync(process.env.SHOTS,{recursive:true});
      await page.screenshot({path:path.join(process.env.SHOTS,name+'.png'),scale:'css'});
    }
  }
  if(process.env.NAV_TRACE){
    const done=new Promise(r=>cdp.once('Tracing.tracingComplete',r));
    await cdp.send('Tracing.end');await done;
    const time={},paints={};
    if(process.env.SHOTS){
      fs.mkdirSync(process.env.SHOTS,{recursive:true});
      const short=events.filter(e=>e.name.startsWith('nav-')||e.dur>1800&&
        /^(FunctionCall|Layout|PrePaint|UpdateLayoutTree|Paint|Layerize|FireAnimationFrame|RunTask|AnimationFrame::Render|EvaluateScript|EventDispatch|HitTest|RunMicrotasks|RecalculateStyles|Commit|ParseHTML|IntersectionObserver.*|UpdateLayerTree)$/.test(e.name))
        .map(e=>[Math.round(e.ts/1000),Math.round((e.dur||0)/1000),e.name,e.args?.data?.functionName||e.args?.data?.nodeName||e.args?.elementCount||e.args?.beginData?.dirtyObjects||'',e.args?.data?.lineNumber||'',e.args?.data?.url?.split('/').pop()?.split('?')[0]||'']).sort((a,b)=>a[0]-b[0]);
      fs.writeFileSync(path.join(process.env.SHOTS,'nav-events.json'),JSON.stringify(short));
    }
    for(const e of events){
      if(e.dur)time[e.name]=(time[e.name]||0)+Math.round(e.dur/1000);
      if(e.name==='Paint'){
        const key=(e.args?.data?.nodeName||'?').slice(0,55);paints[key]=(paints[key]||0)+1;
      }
    }
    for(const info of [time,paints])console.log(Object.entries(info).sort((a,b)=>b[1]-a[1]).slice(0,12));
  }
  if(process.env.SHOTS){
    fs.mkdirSync(process.env.SHOTS,{recursive:true});
    fs.writeFileSync(path.join(process.env.SHOTS,'nav.json'),JSON.stringify(results));
  }
  if(!process.env.STEPS)assert(await page.evaluate(()=>$('sidebar').classList.contains('open')&&!$('spPanel').classList.contains('open')&&!$('contactsPanel').classList.contains('show')));
};
