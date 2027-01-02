// Изолированный тест обработчика. Ни ключа, ни соединения с музыкальными сервисами.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('server/yandex/index.js','utf8');
const env={},calls=[];
const ctx=vm.createContext({
  process:{env},Date,URLSearchParams,AbortSignal,
  J:body=>({statusCode:200,body}),E:(code,message,statusCode=400)=>({statusCode,code}),
  async fetch(url,opts){
    calls.push({url,opts});
    if(url.includes('failed'))throw Error('offline');
    return {ok:true,json:async()=>({items:[
      {id:{videoId:'testOnly_00'},snippet:{title:'Тестовая запись',channelTitle:'Канал',thumbnails:{medium:{url:'https://i.ytimg.com/test.jpg'}}}},
      {id:{videoId:'bad'}}
    ]})};
  }
});
vm.runInContext(src.slice(src.indexOf('const videoSearches'),src.indexOf('const PM_MAX')),ctx);
(async()=>{
  assert.equal((await ctx.findVideos(null,{q:'запись'})).statusCode,401);
  assert.equal((await ctx.findVideos('alice',{q:'запись'})).statusCode,503);
  env.YOUTUBE_API_KEY='test-placeholder';
  assert.equal((await ctx.findVideos('bob',{q:'  '})).statusCode,400);
  const hits=await Promise.all(['alice','bob','alice'].map(u=>ctx.findVideos(u,{q:'Тест & +'})));
  assert.equal(calls.length,1);
  const url=new URL(calls[0].url);
  assert.equal(url.host,'www.googleapis.com');assert.equal(url.searchParams.get('q'),'Тест & +');
  assert.equal(url.searchParams.get('videoEmbeddable'),'true');assert.equal(url.searchParams.get('videoSyndicated'),'true');
  assert(!url.searchParams.has('key'));assert(!JSON.stringify(hits).includes(env.YOUTUBE_API_KEY));
  assert(hits.every(x=>x.body.items.length===1&&x.body.items[0].title==='Тестовая запись'));
  assert.equal((await ctx.findVideos('alice',{q:'другая запись'})).statusCode,429);
  assert.equal((await ctx.findVideos('carol',{q:'failed'})).statusCode,502);
  assert.equal((await ctx.findVideos('david',{q:'failed'})).statusCode,502);
  assert.equal(calls.length,3);
  console.log('OK: search metadata, shared requests, only embeddable videos, retry after failure');
})().catch(err=>{console.error(err);process.exitCode=1;});
