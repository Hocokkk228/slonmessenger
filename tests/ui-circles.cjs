// CIRCLES=1 node tests/ui-perf.cjs. Локальный видеопоток из canvas,
// закрытый аудиовыход и заглушки доставки. Камера и микрофон не нужны.
const assert=require('node:assert/strict');
module.exports=async function circles(page,{shot}){
  page.setDefaultTimeout(7500);
  await page.evaluate(()=>{
    openChat('peer1');
    window.sentClips=[];
    _mlSendMedia=async(chat,id,k,data,meta)=>{sentClips.push([chat,k,meta.slonShape,data.length]);return true;};
    _sendGrpMedia=async(chat,id,k,data,dur,mime,shape)=>sentClips.push([chat,k,shape,data.length]);
    _rcSetMode('slon');
    const cv=document.createElement('canvas');cv.width=420;cv.height=420;
    const g=cv.getContext('2d');
    const paint=()=>{
      const grad=g.createLinearGradient(0,0,320,380);
      grad.addColorStop(0,'#1b3470');grad.addColorStop(.58,'#b05997');grad.addColorStop(1,'#ffb68a');
      g.fillStyle=grad;g.fillRect(0,0,420,420);
      g.fillStyle='#ffddb7';g.beginPath();g.arc(210+18*Math.sin(performance.now()/700),178,65,0,2*Math.PI);g.fill();
      g.fillStyle='#353061';g.beginPath();g.moveTo(-20,200);g.lineTo(258,300);g.lineTo(430,202);g.lineTo(430,430);g.lineTo(-20,430);g.fill();
      g.fillStyle='#171f42';g.beginPath();g.moveTo(-1,310);g.lineTo(150,243);g.lineTo(435,340);g.lineTo(435,426);g.lineTo(-10,426);g.fill();
    };
    paint();window.scene=cv.toDataURL();
    _rcGetStream=async()=>{
      const stream=cv.captureStream(12);
      const silence=new AudioContext(),dest=silence.createMediaStreamDestination();
      const zero=silence.createConstantSource();zero.offset.value=0;zero.connect(dest);zero.start();
      await silence.resume();
      stream.addTrack(dest.stream.getAudioTracks()[0]);window.testAC=silence;
      window.testIV=setInterval(paint,80);
      return stream;
    };
  });
  await page.waitForTimeout(430);
  await page.locator('#rcShapeBtn').click();
  assert.equal(await page.locator('#rcShapes button').count(),4);
  assert.equal(await page.locator('#rcShapes button[aria-pressed=true]').getAttribute('data-shape'),'circle');
  await page.locator('#rcShapes [data-shape=hex]').click();
  assert.equal(await page.evaluate(()=>_rcShape()),'hex');
  assert.equal(await page.locator('#rcShapes').isVisible(),false);
  if(!process.env.WEBKIT){
    await page.evaluate(()=>startSlonRec());
    await page.locator('#rcCircle.show').waitFor();
    assert.equal(await page.locator('#rcCircle').getAttribute('data-shape'),'hex');
    await page.locator('#rcShapes [data-shape=heart]').click();
    await page.waitForTimeout(1350);
    await shot(page,'record');
    assert(await page.evaluate(()=>_rec?.shape==='heart'&&_rec.mr.state==='recording'));
    await page.evaluate(()=>stopAndSendRec());
    await page.waitForFunction(()=>sentClips.length===1);
    const sent=await page.evaluate(()=>sentClips[0]);
    assert.deepEqual(sent.slice(0,3),['peer1','slon','heart']);assert(sent[3]>160);
    await page.evaluate(()=>{clearInterval(testIV);testAC.close();});
    const clip=page.locator('.sc-face').last();
    await clip.click();await page.waitForTimeout(60);
    assert(await clip.evaluate(b=>b.querySelector('video')._scLoud));
    await clip.click();assert(await clip.evaluate(b=>b.querySelector('video').paused));
    await page.evaluate(()=>_scPlaying?.());
  }
  const transfer=await page.evaluate(async()=>{
    const old=_srvDownload,oldSave=_saveMediaToIdb;
    _srvDownload=async()=>scene;_saveMediaToIdb=async()=>true;
    const m=await _mlMaterialize('some',{id:'demo1',k:'slon',chat:'peer1',out:true,slonShape:'square',ts:42,m:'file'});
    _srvDownload=old;_saveMediaToIdb=oldSave;
    const host=$('msgs');host.replaceChildren();
    for(const [i,shape] of [undefined,m.slonShape,'hex','heart'].entries()){
      const video={id:'circle'+i,ts:123,time:'18:05',sender:i%2?'me':'inc',slonData:'idb:synthetic:slon',slonDur:18,slonShape:shape,status:'delivered'};
      appendMsg(video,host);
      const vid=host.lastElementChild.querySelector('video');
      vid._scLoad=async()=>null;vid.poster=scene;
    }
    host.style.scrollBehavior='auto';host.scrollTop=0;
    return [_scShape('bad-mode'),...Array.from(document.querySelectorAll('#msgs .sc-face'),v=>v.dataset.shape)];
  });
  assert.deepEqual(transfer,['circle','circle','square','hex','heart']);
  await page.waitForTimeout(450);await shot(page,'shapes');
  const sizes=await page.locator('#msgs .sc-face').evaluateAll(nodes=>nodes.map(b=>{
    const rect=b.getBoundingClientRect();
    return [rect.width,rect.height,getComputedStyle(b).maskImage!=='none',b.querySelector('path').getAttribute('d').length,rect.x];
  }));
  for(const [i,[w,h,masked,len,x]] of sizes.entries()){
    assert(w>=148&&Math.abs(w-h)<1&&x>=0,JSON.stringify(sizes));
    if(i>0)assert(masked);
    assert(len>20);
  }
  await page.evaluate(()=>{const h=$('msgs');h.scrollTop=h.scrollHeight;});
  await page.waitForTimeout(250);await shot(page,'shapes-lower');
  const group=await page.evaluate(()=>{
    const chat=activeChat;activeChat='g_demo';sendSlonMsg(scene,4,'video/webm',false,'hex');activeChat=chat;
    return [grpHist.g_demo[0].slonShape,...sentClips.at(-1).slice(0,3)];
  });
  assert.deepEqual(group,['hex','g_demo','slon','hex']);
  console.log('OK: preview, masks, personal chat, group, legacy shape fallback');
};
