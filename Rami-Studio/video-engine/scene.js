// All dimensions below are in the 1080 x 1920 master, including preview renders.
function scene(c, images, cfg, frame, mood) {
  const preset=cfg.presets[mood], t=frame/cfg.fps;
  const shot=cfg.shots.findLast(s=>s.frame<=frame);
  const part=cfg.parts.find(p=>p.key===shot.cue);
  const u=(frame-shot.frame)/(shot.until-shot.frame), elapsed=(frame-shot.frame)/cfg.fps;
  const [z,cx,cy]=shot.camera;
  const ease=x=>(1-Math.cos(Math.PI*Math.max(0,Math.min(1,x))))/2;
  const path=(d,color,stroke=0)=>{const p=new Path2D(d);if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke(p)}else{c.fillStyle=color;c.fill(p)}};
  function box(x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()}
  const ink='#221d29', skin='#ffc69e', accent=preset.accent;
  c.save();c.lineCap='round';c.lineJoin='round';
  const phase=(t-.72*Math.max(0,t-(cfg.parts.find(p=>p.key==='y')?.startSeconds??cfg.duration)))*preset.speed;
  const zoom=1.05+phase*.0025;
  c.save();c.filter=preset.filter;
  c.drawImage(images[mood],540-540*zoom+phase*1.8,960-960*zoom,1080*zoom,1920*zoom);
  c.restore();c.globalAlpha=preset.opacity;box(0,0,1080,1920,0,preset.tint);c.globalAlpha=1;
  if(preset.motion==='gerimis'){
    for(let i=0;i<80;i++){
      const x=(i*173)%1080,y=(i*311+phase*(220+i%5*82))%1700-100;
      path(`M${x} ${y}l-4 42`,'#b6ddff38',2);
    }
  }else if(preset.motion==='kaca'){
    c.save();c.translate(-phase*12,0);
    path('M0 1080Q350 660 700 950T1550 850V1500H0Z','#5e405793');c.restore();
    box(1050-(phase*410)%1220,0,75,1800,0,'#2c234abb');
    path('M50 0L420 1200L510 1200L140 0Z','#fff5dd29');
  }else if(preset.motion==='kota'){
    for(let n=0;n<11;n++){
      const x=115*n-60+phase%6*5,y=770+95*(n*7%4);
      box(x,y,110,850,2,n%2?'#164777':'#267aa0');
      for(let i=0;i<3;i++)box(x+20+i*27,y+24,12,90,0,'#ffcf6d');
    }
  }
  const shade=c.createLinearGradient(0,0,0,845);
  shade.addColorStop(0,'#061225ea');shade.addColorStop(.59,'#061225c9');shade.addColorStop(1,'#06122500');
  box(0,0,1080,855,0,shade);

  // Screen-space phone, one supporting palm with an articulated thumb.
  function phone(x,y,scale,angle,action,light){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
    const cancel=action==='kembali', closed=action==='lega'||(cancel&&u>.59);
    function hand(d){path(d,ink,14);path(d,skin)}
    hand('M-159 170 Q-200 110 -213 8 Q-216 -38 -178 -28 L-115 53 L110 26 Q221 -92 229 43 L232 221 Q226 327 190 395 L203 554 L-42 563 L-39 389Z');
    path('M-54 430L218 403L318 1190H-79Z','#fff9ed');path('M-54 430L218 403L318 1190H-79Z',ink,10);
    path('M-47 491L225 463','#b4bdd4',6);
    box(-178,-324,356,649,53,ink);box(-171,-317,342,635,48,'#96a1b5');box(-165,-311,330,625,44,'#182339');
    box(-151,-296,302,594,34,closed?'#263554':'#fff3d8');
    box(-42,-281,84,14,8,ink);
    if(!closed){
      dot(0,-126,66,'#e2d1b5');dot(0,-143,21,'#69667a');
      path('M-39 -94Q0 -154 39 -94Q0 -61 -39 -94','#69667a');
      for(let n=-1;n<=1;n++)dot(n*21,-20,5,'#aa9478');
      dot(0,91,57,'#077855');
      path('M-31 66Q-18 118 26 122L36 103L12 91L4 101Q-9 94 -14 82L-5 76L-17 55Z','#fff');
      box(-126,183,252,2,0,'#d3bea0');
      if(cancel&&u>.4)dot(-75,233,41,'#eab462');
      path('M-57 214L-88 233L-57 252M-86 233H-37','#252942',10);
      box(4,226,77,11,5,'#bfac90');
    }else{
      path('M-28 -14V-35A28 28 0 0 1 28 -35V-14','#fed39c',9);box(-43,-16,86,62,13,'#fed39c');dot(0,10,8,ink);
    }
    box(-151,-296,302,594,34,`rgba(4,12,39,${(1-light)*.61})`);
    for(let i=0;i<3;i++){
      const y=28+i*64;hand(`M-197 ${y}c-46 -22 -54 56 -12 57l41 -7c45 -9 32 -66 -9 -55Z`);
    }
    const reach=action==='tahan'?ease(u*2.3)-.17*ease((u-.75)*4):0;
    const back=cancel?ease(u*2.4)-ease((u-.59)*3):0;
    const tx=152-54*reach-224*back,ty=130-41*reach+104*back;
    hand(`M222 254Q245 142 ${tx+43} ${ty-20}Q${tx-4} ${ty-50} ${tx-18} ${ty-10}Q${tx-27} ${ty+7} ${tx+4} ${ty+40}L153 284L163 329`);
    path(`M${tx+4} ${ty+9}q-11 -15 4 -23q18 -6 34 15`,'#cf805e',4);
    c.restore();
  }
  if(shot.prop==='insert'){
    box(0,625,1080,1295,0,'#04112730');
    phone(cx,cy,z*(1.19+.04*ease(u)),-.07,shot.gesture,shot.light);
  }else{
    const drop=shot.gesture==='turun'?ease(u*1.6):shot.gesture==='redup'?1:0;
    const lift=shot.gesture==='angkat'?1-ease(u*2.4):0;
    const light=shot.light*(1-.56*drop);
    const accentBeat=preset.motion==='kota'?Math.sin(Math.PI*ease(elapsed*3)):0;
    const k=z*(1+.019*ease(u)+(preset.motion==='punch'&&shot.cue==='end'?.09:0));
    const shoulder=26*drop-15*accentBeat+7*ease(u*2)-7*ease((u-.5)*2);
    c.save();c.translate(cx,cy+shoulder);c.scale(k,k);c.translate(-963,-998);
    const layer=(name,y=0)=>c.drawImage(images[name],0,y,1920,1920);
    c.save();c.translate(963,998);c.scale(1,1-.014*drop);c.translate(-963,-998);
    layer('Badan');layer('Headphone-Leher');c.restore();
    if(preset.motion==='angin'){
      c.save();c.translate(578,1465);c.rotate(.09*Math.sin(2*phase));
      path('M0 0L-110 360L28 320L102 30Z','#2c3a60');path('M8 100L40 165L-7 209L-37 156Z','#d4d9e7',7);c.restore();
    }
    c.translate(963,998);c.rotate((shot.tilt+(1-ease(elapsed*2.7))*-2.5+drop)*Math.PI/180);c.translate(-963,-998);
    layer('Kepala');layer('Alis/'+shot.pose.Alis,-10*accentBeat-5*(1-ease(elapsed*4)));
    const blink=shot.cut==='kedip'&&elapsed<.10;
    layer('Mata/'+(blink?'kedip':shot.pose.Mata));
    const speaking=part.track==='vo'&&frame<part.end;
    layer('Mulut/'+(speaking?cfg.mouth[frame]:shot.pose.Mulut));
    const glow=c.createRadialGradient(1220,812,2,1220,812,275);
    glow.addColorStop(0,`rgba(255,224,152,${light*.58})`);glow.addColorStop(1,'#ffca7100');
    box(935,530,565,580,0,glow);c.restore();
    const toward=shot.gesture==='dekatkan'?ease(u*1.45):0;
    phone(803+lift*40-27*toward,1440+drop*270+lift*100-65*toward, .59+.055*toward,.12-.12*toward,shot.gesture,light);
  }
  // Caption coordinates never inherit camera transforms.
  function label(text,y,size,color,arab=false,limit=852){
    c.direction=arab?'rtl':'ltr';c.textAlign='center';c.textBaseline='alphabetic';
    do{c.font=`${size--}px ${arab?'NaskhLab':'SansLab'}`}while(c.measureText(text).width>limit && size>36);
    if(c.measureText(text).width>limit) throw Error('Pecah frasa: '+text);
    c.fillStyle=color;c.fillText(text,511,y);
  }
  const status=[!cfg.voiced&&'DRAF TANPA VO',cfg.demo&&'DEMO AUDIO'].filter(Boolean).join('   /   ');
  if(status)label(status,163,30,'#d9e2ef');
  if(frame<part.end){
    if(part.track==='music'){
      const phrase=part.phrases.findLast(p=>p.at<=(frame-part.start)/cfg.fps);
      label(part.caption.toUpperCase(),272,34,'#f9e4ca');
      label(phrase.text,433,part.language==='ar'?101:75,accent,part.language==='ar');
      label(phrase.id,554,53,'#fffaf2');
    }else if(part.text){
      const words=part.text.split(' ');
      const split=words.reduce((best,_,i)=>Math.abs(words.slice(0,i).join(' ').length-part.text.length/2)<Math.abs(words.slice(0,best).join(' ').length-part.text.length/2)?i:best,1);
      label(words.slice(0,split).join(' '),342,81,'#fff8e9');
      label(words.slice(split).join(' '),447,81,accent);
    }
  }
  c.restore();
}
