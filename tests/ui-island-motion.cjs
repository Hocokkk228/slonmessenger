// ISLAND_MOTION=1 node tests/ui-perf.cjs
// Только тестовая панель. Не создаём соединение и не запрашиваем микрофон.
const assert=require('node:assert/strict');

module.exports=async function islandMotion(page,{shot,mobile}){
  page.setDefaultTimeout(5000);
  const read=fn=>page.evaluate(fn);
  const settle=()=>page.waitForTimeout(380);
  await read(()=>{_hubUser=_hubStarted=myUsername;_hubWs={readyState:1,send(){}};_hubUp=true;_apiToken=()=>true;updateReconBanner();});
  if(!mobile){
    const prefs=await read(()=>{
      localStorage.setItem('sl_glass','auto');
      localStorage.setItem('sl_glass_auto_v2','off');
      _perfLoad();
      const saved=[_glassMode(),_glassStatus()];
      const card=document.createElement('div');
      card.innerHTML=_glassPicks();document.body.appendChild(card);
      const pick=i=>card.querySelectorAll('.sp-pick')[i].click();
      const result=()=>[...['glass-off','perf-noblur','glass-lo'].map(k=>document.body.classList.contains(k))];
      const auto=result();
      myPerf.blur=false;_perfApply();
      const off=result();
      pick(1);const max=result();
      myPerf.level=0;_perfApply();const low=result();
      pick(2);const lite=result();pick(3);const manual=result();
      myPerf.level=2;_perfApply();pick(1);
      const current=$('glassStatus').textContent;card.remove();
      return {saved,auto,off,max,low,lite,manual,current};
    });
    assert.equal(prefs.saved[0],'auto');
    assert.equal(prefs.auto[0],false,'legacy auto-off cannot disable PC glass');
    assert.deepEqual(prefs.off,[true,true,false]);
    assert.deepEqual(prefs.max,[false,false,false]);
    assert.deepEqual(prefs.low,[false,false,false]);
    assert.deepEqual(prefs.lite,[false,false,true]);
    assert.deepEqual(prefs.manual,[true,true,false]);
    assert.match(prefs.current,/полное стекло/);
    await page.waitForFunction(()=>['#sidebar','.sb-search-wrap','.side-dock'].every(sel=>{
      const el=document.querySelector(sel);
      if(!el)return false;
      const style=getComputedStyle(el),backdrop=style.backdropFilter||style.webkitBackdropFilter||'';
      if($('chatPane').classList.contains('glass-direct'))return backdrop.includes('slonLens');
      // Safari использует системное размытие, а смещение отражения — на самих контролах.
      return backdrop.includes('blur(')&&(sel==='#sidebar'||el.style.getPropertyValue('--proj-filter').includes('slonLens'));
    }));
    await read(()=>openChat('peer12'));
    await settle();await shot(page,'desktop-glass');
  }
  await read(()=>{
    _islandInit();
    $('mcName').textContent='Локальный разговор';
    $('mcTimer').textContent='02:34';
    $('miniCall').classList.add('show');
    _islandPos();
  });
  const call=page.locator('#miniCall');
  await settle();
  const compact=await call.boundingBox();
  assert.equal(compact.width,124);
  await call.click();
  await settle();
  assert(await read(()=>{
    const r=$('miniCall').getBoundingClientRect();
    return r.x>=7&&r.right<=innerWidth-7&&r.width>260&&[...$('miniCall').querySelectorAll('button')].every(b=>{
      const q=b.getBoundingClientRect();
      return b.contains(document.elementFromPoint(q.left+q.width/2,q.top+q.height/2));
    });
  }),'open island and buttons fit');
  await call.click({position:{x:28,y:28}});
  await settle();
  const orig=await call.boundingBox();
  assert.equal(orig.width,124);
  await page.mouse.move(orig.x+36,orig.y+26);
  await page.mouse.down();
  await page.mouse.move(110,146,{steps:10});
  await settle();
  const drag=await call.boundingBox();
  assert(Math.abs(drag.x-74)<5&&Math.abs(drag.y-120)<5);
  assert(await read(()=>!!$('miniCall').style.translate&&!$('miniCall').classList.contains('open')));
  await page.mouse.up();
  await settle();
  assert(await read(()=>{
    const saved=LS.get('sl_islandPos'),r=$('miniCall').getBoundingClientRect();
    return !$('miniCall').style.translate&&!$('miniCall').classList.contains('open')&&
      Math.abs(r.x-saved.x)<1&&Math.abs(r.y-saved.y)<1;
  }));
  await read(()=>{_islandToggle(true);_islandToggle(false);_islandToggle(true);});
  await settle();
  await shot(page,'call-island');
  await page.emulateMedia({reducedMotion:'reduce'});
  assert(await read(()=>{
    _islandToggle(false);
    return !$('miniCall').getAnimations().some(a=>a.playState==='running');
  }));
  console.log('OK: PC glass controls, call panel tap, drag, boundary and reduced motion');
};
