// Изолированные callback-и двух вкладок. Firebase в этом тесте не загружается.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../js/groups.js'),'utf8');
function app(){
  const hooks={},notices=[],previews=[];
  const ctx=vm.createContext({
    myUsername:'alice',activeChat:null,_fbDb:{},_fbReady:()=>true,_fbRef:(_,key)=>key,
    _grpMsgListeners:{},_fbOnChildAdded:(path,fn)=>{hooks[path]=fn;return ()=>delete hooks[path];},
    groups:{},grpHist:{},peerNames:{},peerAvatars:{},mutedChats:{},$:()=>null,
    addSbGroup(){},saveAll(){},toast(){},fmtTime:()=>'',console,_notifOn:()=>false,
    addUnread:gid=>notices.push(gid),updatePreview:(gid,text)=>previews.push(text),
    _fbOnce:async key=>({val:()=>key.endsWith('/meta')?{slonShape:'heart',total:1,dur:12}:'data:video/webm;base64,QQ=='}),
    _saveMediaToIdb:async()=>true,_scShape:k=>k
  });
  ctx.window=ctx;
  vm.runInContext(src,ctx);
  ctx._fbListenMyGroups();ctx._fbListenAllGrpMsgs();
  const group=()=>hooks['user_groups/alice']({key:'g_demo',val:()=>({members:['alice','boris'],admin:'boris',name:'Демо'})});
  const send=rec=>hooks['grp_msgs/g_demo']({val:()=>rec});
  return {ctx,hooks,notices,previews,group,send};
}
test('группа пришла после запуска. Видны свои записи с другого окна, без дублей и лишних уведомлений',async()=>{
  const {ctx,notices,previews,group,send}=app();group();
  const text={sid:'alice',id:'a',text:'Текст',ts:Date.now()};
  const clip={sid:'alice',id:'b',type:'slon',ts:text.ts-5000};
  send(text);send(text);send(clip);send(clip);
  await new Promise(r=>setImmediate(r));
  const history=ctx.grpHist.g_demo;
  assert.equal(history.length,2);
  assert.equal(history[0].slonShape,'heart');assert.equal(history[0].sender,'me');
  assert.equal(history[1].sender,'me');assert.equal(history[1].text,'Текст');
  assert.deepEqual(notices,[]);assert.deepEqual(previews,['Вы: Текст']);
  send({sid:'boris',text:'Ответ',id:'d',ts:text.ts+2000});
  assert.equal(history[2].sender,'inc');assert.deepEqual(notices,['g_demo']);
});
test('смена аккаунта во время загрузки группового видео',async()=>{
  const {ctx,group,send}=app();group();
  send({sid:'alice',id:'m',type:'slon',ts:Date.now()});
  ctx.myUsername='kate';
  send({sid:'alice',text:'Текст',id:'msg',ts:Date.now()});
  await new Promise(r=>setImmediate(r));assert.equal(ctx.grpHist.g_demo.length,0);
});
