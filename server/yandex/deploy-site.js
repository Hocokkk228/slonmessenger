// Опубликовать копию SLON с основной площадкой YC: node server/yandex/deploy-site.js
const {execFile}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {promisify}=require('node:util');
const exec=promisify(execFile);
// Официальный установщик складывает CLI в домашний каталог. Неинтерактивный
// shell на macOS может не загружать ~/.zshrc.
const binary=process.platform==='win32'?'yc.exe':'yc';
const local=path.join(os.homedir(),'yandex-cloud','bin',binary);
const YC=fs.existsSync(local)?local:binary;
const ROOT=path.resolve(__dirname,'..','..'),BUCKET='slonmessenger';
const files=['style.css','manifest.json','sw.js','privacy.html','terms.html'];
const mime={
  '.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8','.html':'text/html; charset=utf-8',
  '.png':'image/png','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml'
};
function walk(dir){
  for(const entry of fs.readdirSync(path.join(ROOT,dir),{withFileTypes:true})){
    if(entry.name.startsWith('.'))continue;
    const rel=path.posix.join(dir,entry.name);
    if(entry.isDirectory())walk(rel);
    else if(entry.isFile()&&(dir==='js'||dir.startsWith('js/')?/\.js$/i:/\.(?:png|webp|avif|svg)$/i).test(rel))files.push(rel);
  }
}
for(const dir of ['js','icons','img'])walk(dir);
async function upload(rel,src=path.join(ROOT,rel)){
  const args=['storage','s3','cp',src,'s3://'+BUCKET+'/'+rel,'--quiet','--content-type',mime[path.extname(rel)],
    '--cache-control',/^(?:index\.html|version\.json|sw\.js)$/.test(rel)?'no-cache':'public, max-age=300'];
  for(let n=0;;n++){
    try{await exec(YC,args,{windowsHide:true,timeout:60000});return;}
    catch(e){
      if(n===2||e.code==='ENOENT')throw Error('Не загружен '+rel+' (код '+e.code+')');
      await new Promise(resolve=>setTimeout(resolve,900*(n+1)));
    }
  }
}
async function publish(){
  try{await exec(YC,['version'],{windowsHide:true,timeout:15000});}
  catch{throw Error('Не удалось запустить Yandex Cloud CLI ('+binary+').');}
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'slon-site-'));
  const index=path.join(tmp,'index.html');
  try{
    const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
    fs.writeFileSync(index,html.replace(/<head([^>]*)>/i,'<head$1><script>window.SLON_SRV="yc"</script>'));
    const queue=files.slice(),failed=[];
    let done=0;
    async function worker(){
      while(queue.length&&failed.length<4){
        const rel=queue.shift();
        try{await upload(rel);if(++done%20===0)console.log(done+' / '+files.length);}
        catch(e){failed.push(e.message);}
      }
    }
    await Promise.all([worker(),worker(),worker(),worker()]);
    if(failed.length)throw Error(failed.join(', '));
    // Точка входа и предложение обновиться появляются после всех ресурсов.
    await upload('index.html',index);
    await upload('version.json');
    console.log('Готово',done+2,'файлов → https://'+BUCKET+'.website.yandexcloud.net');
  }finally{
    fs.rmSync(index,{force:true});fs.rmdirSync(tmp);
  }
}
publish().catch(e=>{console.error(e.message);process.exitCode=1;});
