const fs=require('node:fs');
const path=require('node:path');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const assert=require('node:assert/strict');
const {prepare,probe,write}=require('./audio.cjs');
const chrome=require('./chrome.cjs');
const [action,file]=process.argv.slice(2);
assert(['validate','preview','render'].includes(action)&&file,'node video-engine/studio.cjs validate|preview|render data/01.json');
const ep=JSON.parse(fs.readFileSync(file,'utf8'));
assert(/^[\w-]+$/.test(ep.id));
const encoder=process.env.RAMI_ENCODER||'h264_amf';
assert(['h264_amf','libx264'].includes(encoder));
fs.mkdirSync('output',{recursive:true});
const dir=fs.mkdtempSync(path.resolve('output',`${ep.id}-${action}-`));
console.log(dir);
async function render(folder,variant,opening,full){
  const start=performance.now();
  const cfg=prepare(ep,folder,variant,opening);
  const step=full?1:2,width=full?1080:432;
  const dst=path.join(folder,full?'pilot.mp4':opening?`opening-${variant}.mp4`:'preview.mp4');
  if(action==='validate'){
    assert(cfg.shots.length>0);
    for(const shot of cfg.shots)for(const [layer,id] of Object.entries(shot.pose))assert(fs.existsSync(`assets/${cfg.rig}/${layer}/${id}.png`));
    console.log('validated',cfg.frames,cfg.duration);return;
  }
  await chrome(cfg,width,async draw=>{
    if(!full&&!opening){
      for(const mood of ['galau','romantis','energik']) fs.writeFileSync(path.join(folder,`${mood}.jpg`),await draw(cfg.shots[3].frame+6,mood));
    }
    const ff=spawn('ffmpeg',['-v','error','-n','-nostdin','-f','image2pipe','-framerate',String(cfg.fps/step),'-vcodec','mjpeg','-i','pipe:0',
      '-i',path.join(folder,'audio-preview.wav'),'-map','0:v:0','-map','1:a:0','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
      '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:v',encoder,...(encoder==='h264_amf'?['-b:v',full?'10M':'2M']:['-crf','17','-preset','veryfast']),
      '-c:a','aac','-b:a','192k','-ar','48000','-ac','2','-movflags','+faststart',dst],{stdio:['pipe','ignore','inherit']});
    const done=once(ff,'close');done.catch(()=>{});
    let pipeError;ff.stdin.on('error',e=>pipeError=e);
    try{
      for(let i=0;i<cfg.frames;i+=step){
        const jpeg=await draw(i);
        if(pipeError||ff.exitCode!==null)throw pipeError||Error('FFmpeg berhenti');
        await new Promise((ok,no)=>ff.stdin.write(jpeg,e=>e?no(e):ok()));
      }
    }finally{ff.stdin.end()}
    if((await done)[0]!==0) throw Error('Encoding gagal');
  });
  const result=probe(dst), seconds=(performance.now()-start)/1000;
  const v=result.streams.find(s=>s.codec_type==='video'), a=result.streams.find(s=>s.codec_type==='audio');
  const report={encoder,seconds,frames:Number(v.nb_frames),width:v.width,height:v.height,fps:v.avg_frame_rate,video:v.codec_name,pix_fmt:v.pix_fmt,audio:a.codec_name,sample_rate:a.sample_rate,channels:a.channels,videoSeconds:+v.duration,audioSeconds:+a.duration,bytes:+result.format.size};
  write(path.join(folder,'report.json'),report);console.log(dst,report);
  assert(v.width===width&&v.height===width*16/9&&v.codec_name==='h264'&&v.pix_fmt==='yuv420p'&&v.avg_frame_rate===`${cfg.fps/step}/1`&&+v.nb_frames===Math.ceil(cfg.frames/step));
  assert(a.codec_name==='aac'&&a.channels===2&&+a.sample_rate===48000&&Math.abs(a.duration-v.duration)<=step/cfg.fps+.00001);
  execFileSync('ffmpeg',['-v','error','-xerror','-nostdin','-i',dst,'-map','0:v','-map','0:a','-f','null','-']);
  if(!opening){require('./qc.cjs')(folder,cfg,dst,step)}
}
async function main(){
  if(action==='preview') for(const variant of ['A','B']) await render(path.join(dir,variant),variant,true,false);
  await render(dir,'A',false,action==='render');
}
main().catch(err=>{console.error(err);process.exitCode=1});
