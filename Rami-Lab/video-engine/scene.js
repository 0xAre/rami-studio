function scene(c,img,cfg,frame){
  const t=frame/cfg.fps, pi=Math.PI
  const smooth=x=>(1-Math.cos(pi*Math.max(0,Math.min(1,x))))/2
  const active=arr=>arr.findLastIndex(a=>t>=a.at)
  const idx=active(cfg.lines), line=cfg.lines[idx], end=cfg.lines[idx+1]?.at??cfg.duration
  const j=active(cfg.poses),pose=cfg.poses[j],last=cfg.poses[j-1]||pose
  const tilt=last.tilt+(pose.tilt-last.tilt)*smooth((t-pose.at)/.56)+1.2*Math.sin(t*1.88)
  const shut=cfg.poses.slice(1).some(p=>Math.abs(t-p.at)<.064)
  c.fillStyle='#011333'; c.fillRect(0,0,1080,1920)
  const zoom=1.015+.02*smooth(t/cfg.duration)
  c.drawImage(img.bg,540-540*zoom+6*Math.sin(t*.45),960-960*zoom,1080*zoom,1920*zoom)
  for(let n=0;n<98;n++){
    const x=56+(n*137)%965,y=(n*313+t*(160+n%6*64))%1660-80
    c.beginPath(); c.moveTo(x,y);c.lineTo(x-3,y+25+n%4*10);c.lineWidth=1.6
    c.strokeStyle='rgba(182,211,255,0.16)'; c.stroke()
  }
  c.save()
  c.translate(478+7*Math.sin(t*.52),1957+5*Math.cos(t*2))
  const k=.672+.031*smooth(t/cfg.duration)
  c.scale(k,k);c.translate(-960,-1828)
  const layer=key=>c.drawImage(img[key],0,0,1920,1920)
  layer('Badan');layer('Headphone-Leher')
  c.translate(963,998);c.rotate(tilt*pi/180);c.translate(-963,-998)
  layer('Kepala');layer('Alis/'+pose.brow);layer('Mata/'+(shut?'kedip':pose.eyes));layer('Mulut/'+pose.mouth)
  c.restore()
  c.textAlign='center';c.textBaseline='alphabetic'
  function label(s,y,size,color,arab=false){
    c.direction=arab?'rtl':'ltr'
    const font=arab?'NaskhLab':'SansLab'
    do{c.font=size+'px '+font;size--}while(c.measureText(s).width>866&&size>=40)
    if(c.measureText(s).width>866)throw Error('Potong baris yang terlalu panjang: '+s)
    c.fillStyle=color;c.fillText(s,523,y)
  }
  const x=smooth((t-line.at)/.32)*(1-smooth((t-end+.33)/.33))
  const y=smooth((t-line.arabicAt)/.42)
  c.save();c.globalAlpha=x
  for(let n=-5;n<=5;n++){
    const a=8+30*Math.abs(Math.sin(n*1.36+t*4))*Math.cos(n*.2)
    c.fillStyle='#FEC283';c.fillRect(520+n*14,264-a/2,6,a)
  }
  label(line.latin,416+14*(1-x),63,'#FFF6E9')
  c.globalAlpha=x*y;label(line.arabic,592+18*(1-y),98,'#FFD193',true)
  c.restore()
}
if(typeof module!=='undefined')module.exports=scene
