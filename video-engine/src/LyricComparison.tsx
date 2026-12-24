import {AbsoluteFill, cancelRender, continueRender, delayRender, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type sample from '../../data/sample.json';

const fonts = [
  ['Jakarta', 'plus-jakarta-sans-latin', '500', 'normal'],
  ['Jakarta', 'plus-jakarta-sans-latin', '600', 'normal'],
  ['Jakarta', 'plus-jakarta-sans-latin', '600', 'italic'],
  ['Amiri', 'amiri-arabic', '400', 'normal'],
  ['Amiri', 'amiri-arabic', '700', 'normal'],
];
const handle = delayRender('Local fonts');
Promise.all(fonts.map(async ([family, name, weight, style]) => {
  const url = staticFile(`fonts/${name}-${weight}-${style}.woff2`);
  document.fonts.add(await new FontFace(family, `url("${url}")`, {weight, style}).load());
})).then(() => continueRender(handle)).catch(cancelRender);

const dust = Array.from({length: 54}, (_, i) => ({
  x: random(`x${i}`)*1080, y: random(`y${i}`)*2200, depth: 1 + i%3,
}));
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ink = '#332622';
const rust = '#963d24';

export function LyricComparison({languages, hook, x, y}: typeof sample) {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const time = frame / fps;
  const cut = Math.round(x.seconds * fps);
  const isY = frame >= cut;
  const blend = interpolate(frame, [cut-7, cut+7], [0,1], clamp);
  const enter = spring({fps, frame, config:{damping:17, stiffness:105}});
  const breath = Math.sin(time * Math.PI / 2);
  const pan = Math.sin(time * Math.PI / 6);
  const rise = (start: number) => {
    const opacity = interpolate(frame, [start,start+17], [0,1], clamp);
    return {opacity, transform:`translateY(${(1-opacity)**2 * 38}px)`};
  };
  return <AbsoluteFill style={{background:'linear-gradient(165deg,#F5E6CA,#E8D5B5)', color:ink, fontFamily:'Jakarta', fontWeight:500, textAlign:'center'}}>
    <div style={{position:'absolute',inset:0,background:'radial-gradient(ellipse at 50% 36%,#fffae3ab,transparent 68%)'}}/>
    {dust.map(({x,y,depth},i) => <div key={i} style={{position:'absolute',width:depth*3,height:depth*3,borderRadius:'50%',background:'#fffef0',boxShadow:'0 0 14px 5px #fff6c8', opacity:0.46+0.28*Math.sin(time+i), transform:`translate(${x+depth*10*pan}px,${(y+2200-time*depth*8)%2200-100}px)`}}/>)}
    <div style={{position:'absolute',top:166,width:'100%',fontSize:29,letterSpacing:6,fontWeight:600,color:rust}}>{languages}</div>
    <div style={{position:'absolute',top:243,width:'100%',fontSize:78,lineHeight:1.22,fontWeight:600,fontStyle:'italic',letterSpacing:-3,whiteSpace:'pre-line',opacity:Math.min(enter,1),transform:`translateY(${(1-enter)*54}px) scale(${.94+.06*enter})`}}>{hook}</div>
    <svg width="1080" height="810" viewBox="0 0 1080 810" style={{position:'absolute',top:434}}>
      <g transform={`translate(${-16*pan} 0)`}>
        <circle cx="540" cy="392" r="334" fill="#e7ac68" opacity=".49"/>
        <circle cx="540" cy="392" r="351" stroke="#ca8549" strokeWidth="2" fill="none" opacity=".65"/>
        <path fill="#fff0c8" d="M213 317q48-44 103 0h-103M622 176q59-58 119 0h-119"/>
      </g>
      <ellipse cx="540" cy="699" rx={291-breath*6} ry="32" fill="#86481b" opacity=".18"/>
      <g fill="#275854" transform={`translate(${28*pan} ${breath*13})`}>
        <path d="M133 300v-96l85-20v92a23 17 -20 1 1 -11-14v-49l-63 16v65a23 17 -20 1 1 -11-10Z"/>
        <path d="M895 452v-96q15 26 42 35v22l-30-16v53a25 18 -20 1 1-12-13Z"/>
      </g>
      {[[850,181],[942,266],[140,489],[231,593]].map(([x,y],i)=><path key={i} fill={i%2 ? '#fffaf0' : '#b35b30'} transform={`translate(${x+pan*36} ${y}) scale(${.85+.24*Math.sin(time*2+i)})`} d="M0-33Q3-3 24 0Q3 3 0 33Q-3 3-24 0Q-3-3 0-33"/>)}
    </svg>
    <div style={{position:'absolute',top:521,left:212,width:656,height:636,transformOrigin:'50% 95%',transform:`translate(${pan*8}px,${-10*breath}px) scale(${1+.015*breath}) rotate(${1.8*pan}deg)`}}>
      {[x,y].map((part,i) => <Img key={i} src={staticFile(`sprites/${part.sprite}`)} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',opacity:i ? blend : 1-blend}}/>)}
    </div>
    <div style={{position:'absolute',top:1260,width:'100%'}}>
      <div style={{color:rust,fontSize:30,letterSpacing:5,fontWeight:600}}>{isY ? y.label : x.label}</div>
      {isY ? <>
        <div dir="rtl" lang="ar" style={{fontFamily:'Amiri',fontWeight:700,fontSize:97,lineHeight:1.72,marginTop:31,color:'#214c47'}}>
          {y.lines.map((line,i) => <div key={i} style={rise(cut+12*i)}>{line}</div>)}
        </div>
        <div style={{...rise(cut+12*y.lines.length+9),fontSize:45,marginTop:10}}>{y.translation}</div>
      </> : <div style={{opacity:interpolate(frame,[cut-9,cut],[1,0],clamp)}}>
        {x.lines.map((line,i)=><div key={i} style={{...rise(13+i*13),fontWeight:600,fontSize:66,lineHeight:1.35,marginTop:i?0:47}}>{line}</div>)}
      </div>}
    </div>
    <div style={{position:'absolute',left:150,top:1740,width:780,height:4,background:'#76330e32'}}>
      <div style={{background:rust,width:`${100*(frame+1)/durationInFrames}%`,height:4}}/>
      <div style={{background:rust,position:'absolute',top:-7,left:`${100*cut/durationInFrames}%`,width:4,height:18}}/>
    </div>
  </AbsoluteFill>;
}
