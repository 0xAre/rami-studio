const fs = require('node:fs');
const path = require('node:path');
const {execFileSync, spawnSync} = require('node:child_process');
const assert = require('node:assert/strict');
const bank = require('../data/hooks.json');
const {voice, moods} = require('../data/presets.json');
const rate = 48000, fps = 30, perFrame = rate / fps, stride = 2 * perFrame;
const frames = seconds => Math.ceil(seconds * fps - 1e-8);
const raw = ['-f','f32le','-ar','48000','-ac','2'];
const write = (file, data) => fs.writeFileSync(file, JSON.stringify(data,null,2), {flag:'wx'});
function wav(file, pcm) {
  execFileSync('ffmpeg',['-v','error','-n',...raw,'-i','pipe:0','-c:a','pcm_s24le',file],{input:pcm});
}
function probe(file) {
  return JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',file]));
}
function decode(file, offset=0, seconds) {
  const bytes = execFileSync('ffmpeg',['-v','error','-xerror','-nostdin','-i',file,'-map','0:a:0',
    '-ss',String(offset),...(seconds ? ['-t',String(seconds)] : []),...raw,'pipe:1'],{maxBuffer:64*1024*1024});
  return new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4);
}
function peak(pcm) {
  let max=0;
  for(const x of pcm) max=Math.max(max,Math.abs(x));
  return max;
}
// Two original phrases. Each spans sixteen subdivisions; the final note rings out.
function motif(id,seconds) {
  const out=new Float32Array(Math.round(seconds*rate)*2);
  const notes = id==='x' ? [64,67,71,74,72,null,67,null,64,67,71,69,67,null,null,null]
    : [62,63,66,67,69,null,67,66,63,62,60,63,62,null,null,null];
  const bass = id==='x' ? [48,45,41,43] : [38,43,39,38];
  function pluck(step,midi,level,pan,decay) {
    const start=Math.round(rate*seconds*step/16), hz=440*2**((midi-69)/12);
    for(let j=start; j<out.length/2 && j-start<rate*3;j++) {
      const t=(j-start)/rate, a=t*hz*2*Math.PI;
      const tone=Math.sin(a)+.32*Math.sin(2.001*a)*Math.exp(-3*t)+(id==='y'?.28:.08)*Math.sin(3*a)*Math.exp(-5*t);
      const v=level*tone*(1-Math.exp(-190*t))*Math.exp(-decay*t);
      out[2*j]+=v*(1-pan);out[2*j+1]+=v*(1+pan);
    }
  }
  bass.forEach((n,i)=>{pluck(i*4,n,.16,-.1,1.55);pluck(i*4+.08,n+7,.075,.3,1.8)});
  notes.forEach((n,i)=>{if(n){pluck(i,n,.2,i%2?.16:-.16,id==='x'?2.7:3.5);pluck(i+.7,n,.036,.35,3.1)}});
  return out;
}
function level(pcm,isMusic) {
  const r=spawnSync('ffmpeg',['-hide_banner',...raw,'-i','pipe:0','-af','ebur128=framelog=verbose','-f','null','-'],{input:pcm,encoding:'utf8'});
  if(r.status!==0) throw Error(r.stderr);
  const lufs=Number(r.stderr.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]);
  assert(Number.isFinite(lufs)&&lufs>-65,'Take terlalu hening atau pendek');
  const gain=Math.min(.78/peak(pcm),10**(((isMusic?-18:-16)-lufs)/20));
  const fade=rate*(isMusic?.018:.002)*2;
  for(let i=0;i<pcm.length;i++) pcm[i]*=gain*Math.min(1,i/fade,(pcm.length-1-i)/fade);
  return {inputLUFS:lufs,gain};
}
function lips(pcm) {
  const result=[];
  let prev=0;
  for(let i=0;i<pcm.length;i+=stride){
    let power=0;
    for(let j=i;j<i+stride;j++) power+=pcm[j]**2;
    const rms=Math.sqrt(power/stride);
    prev=rms<.008 ? 0 : .65*rms+.35*prev;
    result.push(prev===0?'diam':prev<.061?'bicara':prev<.125?'o':'a');
  }
  return result;
}
function prepare(ep,dir,variant='A',opening=false) {
  fs.mkdirSync(dir,{recursive:true});
  const hookId=variant==='B'?ep.alt:ep.hook;
  const hook=bank.hooks.find(h=>h.id===hookId);
  assert(hook && moods[ep.mood] && /^[\w-]+$/.test(ep.rig),'Hook, preset atau rig tidak valid');
  const takes={...ep.vo,hook:{...(variant==='B'?ep.vo.alt:ep.vo.hook),text:hook.text}};
  const ids=opening?['hook','intro']:['hook','intro','x','bridge','y','end'];
  const slots=ids.filter(k=>takes[k]?.text);
  const voiced=slots.every(k=>takes[k].file);
  assert(voiced || slots.every(k=>!takes[k].file),'Lengkapi seluruh take VO yang dipakai atau biarkan semuanya null');
  let cursor=0;
  const sources=[];
  const parts=ids.map((key,index)=>{
    const music=key==='x'||key==='y', p=music?ep.music[key]:takes[key];
    const offset=music?p.offset:0;
    assert(Number.isFinite(offset)&&offset>=0 && Number.isFinite(p.seconds)&&p.seconds>0 && p.seconds<=60);
    if(music){
      assert(p.phrases[0]?.at===0 && p.phrases.every((q,i)=>q.text&&q.id&&q.at<p.seconds&&(!i||q.at>p.phrases[i-1].at)));
      assert(['id','jv','en','ar'].includes(p.language) && (key==='y')===(p.language==='ar'));
      if(!ep.demo) assert(p.file&&p.permission&&p.verified&&p.artist&&p.title,'Lagu harus terverifikasi dan memiliki izin');
    }
    let file=p.file, pcm, measured=null, adjustment;
    if(music&&!file){
      assert(ep.demo && offset===0,'Motif demo dimulai dari 0');
      file=path.join(dir,`motif-${key}.wav`);wav(file,motif(key,p.seconds));
    }
    if(file){
      assert(fs.statSync(file).isFile());
      measured=Number(probe(file).format.duration);
      assert(measured>offset && (music ? measured+.001>=offset+p.seconds : measured<60),`Durasi tidak sesuai: ${file}`);
      pcm=decode(file,offset,music?p.seconds:undefined);
      if(music) assert(Math.abs(pcm.length/2-rate*p.seconds)<=2,'Cuplikan terpotong');
      adjustment=level(pcm,music);
    } else pcm=new Float32Array(frames(p.seconds)*stride);
    const start=cursor, end=start+Math.ceil(pcm.length/stride);
    cursor=end+(index===ids.length-1?0:5);
    sources.push(pcm);
    return {key,track:music?'music':file?'vo':'silent',file,sourceSeconds:measured,offset,start,end,startSeconds:start/fps,endSeconds:end/fps,adjustment,
      ...(music?{language:p.language,caption:ep.demo?p.label:`${p.title} · ${p.artist}`,phrases:p.phrases}:{text:p.text,read:p.read})};
  });
  const vo=new Float32Array(cursor*stride), music=new Float32Array(vo.length);
  parts.forEach((p,i)=>(p.track==='music'?music:vo).set(sources[i],p.start*stride));
  const mix=vo.map((v,i)=>v+music[i]);
  assert(peak(mix)<.81);
  const mouth=lips(vo);
  for(const p of parts){
    const [a,b]=[p.start*stride,p.end*stride];
    if(p.track!=='music') assert(peak(music.subarray(a,b))===0);
    if(p.track!=='vo') assert(mouth.slice(p.start,p.end).every(v=>v==='diam'));
  }
  const firstVoice=vo.findIndex(x=>Math.abs(x)>.008);
  if(voiced) assert(firstVoice>=0&&firstVoice<=rate*.15*2,'Pangkas hening awal hook, jangan potong suku kata');
  const shots=ep.shots.filter(s=>ids.includes(s.cue)).map(s=>{
    const p=parts.find(p=>p.key===s.cue);
    assert(s.at>=0&&s.at<1 && Object.values(s.pose).every(x=>/^[a-z]+$/.test(x)));
    const frame=p.start+Math.round((p.end-p.start)*s.at);
    return {...s,frame,time:frame/fps};
  });
  shots.forEach((s,i)=>{s.until=shots[i+1]?.frame??cursor;assert(s.until>s.frame)});
  for(const p of parts) assert(shots.some(s=>s.cue===p.key&&s.frame===p.start));
  const plan={id:ep.id,theme:ep.theme,hookId,variant,rig:ep.rig,mood:ep.mood,presets:moods,voice,voiced,demo:ep.demo,
    fps,frames:cursor,duration:cursor/fps,firstVoiceMs:firstVoice<0?null:firstVoice*500/rate,parts,shots,mouth};
  wav(path.join(dir,'vo.wav'),vo);wav(path.join(dir,'music.wav'),music);wav(path.join(dir,'audio-preview.wav'),mix);
  write(path.join(dir,'timeline.json'),plan);
  fs.writeFileSync(path.join(dir,'cue-sheet.tsv'),['slot\tin_s\tout_s\toffset_s\ttrack\ttext',...parts.map(p=>[p.key,p.startSeconds,p.endSeconds,p.offset,p.track,p.text||p.caption].join('\t'))].join('\n'));
  fs.writeFileSync(path.join(dir,'naskah-vo.txt'),[voice.record,...slots.map(k=>`\n${k}.wav | ${takes[k].read}\n${takes[k].text}`)].join('\n'));
  return plan;
}
module.exports={prepare,probe,decode,peak,write,lips,stride};
