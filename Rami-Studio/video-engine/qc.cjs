const path=require('node:path');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {write,decode,peak,stride}=require('./audio.cjs');
function similarity(a,b){
  let aa=0,bb=0,ab=0;
  for(let i=0;i<a.length;i++){aa+=a[i]*a[i];bb+=b[i]*b[i];ab+=a[i]*b[i]}
  return ab/Math.sqrt(aa*bb);
}
module.exports=function qc(folder,cfg,video,step){
  const [vo,music,mix]=['vo','music','audio-preview'].map(f=>decode(path.join(folder,`${f}.wav`)));
  const encoded=decode(video);
  const songs=cfg.parts.filter(p=>p.track==='music');
  const evidence={decode:'OK',peakMix:peak(mix),peakAAC:peak(encoded),firstVoiceMs:cfg.firstVoiceMs,
    peakMusicBeforeX:peak(music.subarray(0,songs[0].start*stride)),stemError:0,leak:0,openDuringMusic:0,clips:[]};
  assert.equal(mix.length,cfg.frames*stride);
  for(let i=0;i<mix.length;i++){
    evidence.stemError=Math.max(evidence.stemError,Math.abs(mix[i]-vo[i]-music[i]));
    const during=songs.some(s=>i>=s.start*stride&&i<s.end*stride);
    evidence.leak=Math.max(evidence.leak,Math.abs(during?vo[i]:music[i]));
  }
  for(const s of songs){
    const src=decode(s.file,s.offset,(s.end-s.start)/cfg.fps);
    const a=s.start*stride+4800,b=Math.min(s.end*stride,s.start*stride+src.length)-4800;
    const signal=music.subarray(a,b);
    evidence.clips.push({id:s.key,offset:s.offset,sourceToStem:similarity(signal,src.subarray(4800)),stemToAAC:similarity(signal,encoded.subarray(a,b))});
    evidence.openDuringMusic+=cfg.mouth.slice(s.start,s.end).filter(m=>m!=='diam').length;
  }
  const wanted=[0,...cfg.shots.flatMap(s=>[s.frame,s.frame+Math.floor((s.until-s.frame)*.72)]),...songs.flatMap(s=>[s.start-2,s.start+3,s.end-2,s.end+2]),...cfg.shots.filter(s=>s.gesture==='kembali').map(s=>Math.floor((s.frame+s.until)/2)),cfg.frames-1];
  const indices=[...new Set(wanted.filter(f=>f>=0&&f<cfg.frames).map(f=>Math.floor(f/step)))].sort((a,b)=>a-b);
  function sheet(list,filter,out){
    const select=list.map(n=>`eq(n,${n})`).join('+');
    execFileSync('ffmpeg',['-v','error','-nostdin','-n','-i',video,'-vf',`select='${select}',${filter}`,'-frames:v','1',path.join(folder,out)]);
  }
  evidence.sheets=[];
  for(let i=0;i<indices.length;i+=8){
    const batch=indices.slice(i,i+8),file=`sheet-${1+i/8}.jpg`;
    sheet(batch,'scale=288:512,tile=4x2',file);evidence.sheets.push({file,frames:batch});
  }
  if(step===1){
    const y=songs[1];const list=y.phrases.map(q=>y.start+Math.round(q.at*cfg.fps)+2);
    sheet(list,`crop=1080:450:0:180,tile=1x${list.length}`,'arab.png');
  }
  write(path.join(folder,'qc.json'),evidence);
  assert(evidence.stemError<.00001 && !evidence.leak && !evidence.openDuringMusic && evidence.peakMix<1 && evidence.peakAAC<1);
  assert(evidence.clips.every(c=>c.sourceToStem>.98&&c.stemToAAC>.94));
};
