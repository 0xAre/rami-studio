const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {setTimeout:delay}=require('node:timers/promises')
const root=path.resolve(__dirname,'..')
const assets=path.join(root,'assets')
const fonts={NaskhLab:'fonts/NotoNaskhArabic-Bold.ttf',SansLab:'fonts/DMSans_700Bold.ttf'}
const data=f=>fs.readFileSync(path.join(assets,f)).toString('base64')
module.exports=async function chromeRenderer(cfg,width,run){
 const src={}
 for(const shot of cfg.shots){
   for(const [part,value] of Object.entries(shot.pose))src[part+'/'+value]=cfg.rig+'/'+part+'/'+value+'.png'
 }
 for(const key of ['Badan','Kepala','Headphone-Leher','Mata/kedip','Mulut/diam','Mulut/a','Mulut/o','Mulut/bicara'])src[key]=cfg.rig+'/'+key+'.png'
 for(const [key,preset] of Object.entries(cfg.presets))src[key]=preset.background
 const paths=[process.env.CHROME_PATH,...[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA].filter(Boolean).map(p=>path.join(p,'Google/Chrome/Application/chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
 const exe=paths.find(p=>p&&fs.existsSync(p))
 if(!exe)throw Error('Isi CHROME_PATH dengan lokasi Chrome.')
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'rami-'))
 const chrome=spawn(exe,['--headless','--no-first-run','--no-default-browser-check','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+temp,'about:blank'],{stdio:'ignore'})
 let ws,failure
 chrome.on('error',e=>failure=e)
 const shutdown=async()=>{ws?.close();if(chrome.exitCode===null&&chrome.pid){chrome.kill();await Promise.race([once(chrome,'exit'),delay(1500)])}
 try{fs.rmSync(temp,{recursive:true,force:true,maxRetries:4,retryDelay:250})}catch{console.warn('Profil sementara masih digunakan',temp)}}
 try {
 const marker=path.join(temp,'DevToolsActivePort')
 let tab
 for(let i=0;i<150&&!tab;i++){
   if(failure||chrome.exitCode!==null)throw failure||Error('Chrome berhenti sebelum siap')
   await delay(100)
   if(!fs.existsSync(marker))continue
   const port=Number(fs.readFileSync(marker,'utf8').split('\n')[0])
   if(!port)continue
   try{const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(1500)})).json()
   tab=tabs.find(a=>a.type==='page'&&a.url==='about:blank')}catch{}
 }
 if(!tab)throw Error('Chrome CDP belum siap')
 ws=new WebSocket(tab.webSocketDebuggerUrl)
 await once(ws,'open')
 let seq=0
 function evaluate(expression){return new Promise((resolve,reject)=>{
   const id=++seq
   const timer=setTimeout(()=>{ws.removeEventListener('message',onmsg);reject(Error('CDP timeout'))},30000)
   function onmsg(event){
     const r=JSON.parse(event.data);if(r.id!==id)return
     ws.removeEventListener('message',onmsg);clearTimeout(timer)
     if(r.error||r.result.exceptionDetails)return reject(Error(JSON.stringify(r.error||r.result.exceptionDetails)))
     resolve(r.result.result.value)
   }
   ws.addEventListener('message',onmsg)
   ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}))
 })}
 await evaluate(fs.readFileSync(path.join(__dirname,'scene.js'),'utf8')+'\n;void 0')
 await evaluate(`window.cv=document.createElement("canvas");cv.width=${width};cv.height=${width*16/9};window.ctx=cv.getContext("2d",{alpha:false});ctx.scale(${width/1080},${width/1080});window.images={};window.config=${JSON.stringify(cfg)};void 0`)
 for(const [name,f]of Object.entries(fonts))await evaluate('new FontFace("'+name+'","url(data:font/ttf;base64,'+data(f)+')").load().then(f=>{document.fonts.add(f);return f.status})')
 for(const [key,f]of Object.entries(src)){
   const k=JSON.stringify(key)
   await evaluate('images['+k+']=new Image();images['+k+'].src="data:image/png;base64,'+data(f)+'";images['+k+'].decode().then(()=>true)')
 }
 await run(async (n,mood=cfg.mood)=>Buffer.from(await evaluate(`scene(ctx,images,config,${n},${JSON.stringify(mood)});cv.toDataURL("image/jpeg",.96).split(",")[1]`),'base64'))
 } finally {await shutdown()}
}
