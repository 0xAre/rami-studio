const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {setTimeout:delay}=require('node:timers/promises')
const root=path.resolve(__dirname,'..')
const cfg=JSON.parse(fs.readFileSync(path.join(root,'data/scene.json'),'utf8').replace(/^\uFEFF/,''))
const audio=process.argv[2]?path.resolve(process.argv[2]):path.resolve(root,cfg.audio)
const start=Number(process.argv[3]??cfg.offset),count=cfg.fps*cfg.duration
if(!fs.statSync(audio).isFile()||!Number.isFinite(start)||start<0||!Number.isInteger(count)||cfg.duration<=0||cfg.fps!==30)throw Error('Periksa audio, offset, durasi dan fps')
for(const list of [cfg.lines,cfg.poses])if(list[0]?.at!==0||list.some((it,i)=>it.at>=cfg.duration||i&&it.at<=list[i-1].at))throw Error('Urutkan waktu dari 0.')
const src={bg:'Kafe-Hujan.png'}
for(let f of ['Badan','Headphone-Leher','Kepala','Mata/kedip',...cfg.poses.flatMap(p=>['Mata/'+p.eyes,'Alis/'+p.brow,'Mulut/'+p.mouth])])src[f]='sprites/'+f+'.png'
const assets=path.join(root,'assets'),fonts={NaskhLab:'fonts/NotoNaskhArabic-Bold.ttf',SansLab:'fonts/DMSans_700Bold.ttf'}
const probe=f=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',f],{encoding:'utf8'}))
const input=probe(audio)
if(!input.streams.some(s=>s.codec_type==='audio')||Number(input.format.duration)+.01<start+cfg.duration)throw Error('Audio terlalu pendek atau tidak terbaca. Periksa offset.')
const output=path.join(root,'output','run-'+Date.now())
fs.mkdirSync(output,{recursive:true})
const data=f=>fs.readFileSync(path.join(assets,f)).toString('base64')
async function chromeRenderer(){
 const paths=[process.env.CHROME_PATH,...[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA].filter(Boolean).map(p=>path.join(p,'Google/Chrome/Application/chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
 const exe=paths.find(p=>p&&fs.existsSync(p))
 if(!exe)throw Error('Isi CHROME_PATH dengan lokasi Chrome.')
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'rami-'))
 const chrome=spawn(exe,['--headless','--no-first-run','--no-default-browser-check','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+temp,'about:blank'],{stdio:'ignore'})
 let ws,failure
 chrome.on('error',e=>failure=e)
 shutdown=async()=>{ws?.close();if(chrome.exitCode===null&&chrome.pid){chrome.kill();await Promise.race([once(chrome,'exit'),delay(1500)])}
 try{fs.rmSync(temp,{recursive:true,force:true,maxRetries:4,retryDelay:250})}catch{console.warn('Profil sementara masih digunakan',temp)}}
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
 await evaluate('window.cv=document.createElement("canvas");cv.width=1080;cv.height=1920;window.ctx=cv.getContext("2d",{alpha:false});window.images={};window.config='+JSON.stringify(cfg)+';void 0')
 for(const [name,f]of Object.entries(fonts))await evaluate('new FontFace("'+name+'","url(data:font/ttf;base64,'+data(f)+')").load().then(f=>{document.fonts.add(f);return f.status})')
 for(const [key,f]of Object.entries(src)){
   const k=JSON.stringify(key)
   await evaluate('images['+k+']=new Image();images['+k+'].src="data:image/png;base64,'+data(f)+'";images['+k+'].decode().then(()=>true)')
 }
 return async n=>Buffer.from(await evaluate('scene(ctx,images,config,'+n+');cv.toDataURL("image/jpeg",.96).split(",")[1]'),'base64')
}
async function nativeRenderer(){
 const {createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas')
 for(const [k,v]of Object.entries(fonts))if(!GlobalFonts.registerFromPath(path.join(assets,v),k))throw Error('Font '+k)
 const images={};for(const [k,v]of Object.entries(src))images[k]=await loadImage(path.join(assets,v))
 const canvas=createCanvas(1080,1920),ctx=canvas.getContext('2d'),draw=require('./scene.js')
 return async n=>{draw(ctx,images,cfg,n);return canvas.toBuffer('image/jpeg',96)}
}
let shutdown=async()=>{}
async function main(){
 const startTime=Date.now(),native=process.env.RAMI_RENDERER==='native'
 const draw=await(native?nativeRenderer():chromeRenderer())
 const requested=process.env.RAMI_ENCODER||(process.platform==='win32'?'h264_amf':'libx264')
 if(!['h264_amf','libx264'].includes(requested))throw Error('Encoder tidak dikenal')
 const mp4=path.join(output,'Rami-Lab.mp4')
 const options=requested==='h264_amf'?['-b:v','10M']:['-preset','veryfast','-crf','17','-threads','4']
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-n','-f','image2pipe','-framerate',String(cfg.fps),'-vcodec','mjpeg','-i','pipe:0','-ss',String(start),'-t',String(cfg.duration),'-i',audio,'-map','0:v:0','-map','1:a:0','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v',requested,...options,'-c:a','aac','-b:a','192k','-ar','48000','-t',String(cfg.duration),'-movflags','+faststart',mp4],{stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close');done.catch(()=>{})
 let pipeError;ff.stdin.on('error',e=>pipeError=e)
 try{for(let i=0;i<count;i++){
   const jpg=await draw(i)
   if([75,147,255,327].includes(i))fs.writeFileSync(path.join(output,'frame-'+i+'.jpg'),jpg)
   if(pipeError||ff.exitCode!==null)throw pipeError||Error('FFmpeg berhenti')
   await new Promise((ok,no)=>ff.stdin.write(jpg,e=>e?no(e):ok()))
   if(i%60===0)console.log(i+'/'+count)
 }}finally{ff.stdin.end()}
 if((await done)[0])throw Error('Encoding gagal. Jika AMF gagal, pilih RAMI_ENCODER=libx264 dan ulangi.')
 const result=probe(mp4),v=result.streams.find(s=>s.codec_type==='video'),a=result.streams.find(s=>s.codec_type==='audio')
 const report={renderer:native?'native':'chrome',encoder:requested,seconds:(Date.now()-startTime)/1000,video:v.codec_name,width:v.width,height:v.height,fps:v.avg_frame_rate,frames:Number(v.nb_frames),pix_fmt:v.pix_fmt,duration:v.duration,audio:a?.codec_name,audioDuration:a?.duration,size:Number(result.format.size)}
 fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));console.log(output,report)
 if(v.width!==1080||v.height!==1920||v.codec_name!=='h264'||v.avg_frame_rate!=='30/1'||v.pix_fmt!=='yuv420p'||+v.nb_frames!==count||a?.codec_name!=='aac'||Math.abs(+a.duration-cfg.duration)>.08)throw Error('Periksa report.json')
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>shutdown())
