'use strict';
// Read the 600 x 315 GIFs made for these previews. Frames can be partial
// updates with a transparent index. These animations preserve the prior frame.
function decode(data, snapshot=(pixels)=>pixels.slice()){
 const b=new Uint8Array(data), frames=[], w=600,h=315;
 let off=6, transparent=-1, delay=100, elapsed=0;
 frames.ends=[];
 const byte=()=>b[off++], word=()=>byte()+256*byte();
 function palette(flags){const start=off;if(flags&128)off+=3*(2<<(flags&7));return start}
 function blocks(){let n;while((n=byte())>0)off+=n}
 if(word()!==w||word()!==h)throw Error("size");
 const flags=byte();off+=2;
 const common=palette(flags), pix=new Uint8ClampedArray(w*h*4);
 const prefix=new Uint16Array(4096), lit=new Uint8Array(4096), stack=new Uint8Array(4097);
 while(off<b.length){
  const marker=byte();
  if(marker===59)break;
  if(marker===33){
   if(byte()===249){
    byte();const control=byte();delay=word()*10;const k=byte();transparent=(control&1)?k:-1;byte();
   }else blocks();
   continue;
  }
  if(marker!==44)throw Error("GIF frame");
  const x=word(),y=word(),cw=word(),ch=word(),f=byte(),pal=(f&128)?palette(f):common;
  const min=byte(),clear=1<<min, end=clear+1;
  for(let i=0;i<clear;i++)lit[i]=i;
  let width=min+1,free=end+1,idx=0,prev=-1,first=0,rem=0,buffer=0,bits=0;
  while(idx<cw*ch){
   while(bits<width){
    if(!rem){rem=byte();if(!rem)throw Error("short frame")}
    buffer|=byte()<<bits;bits+=8;rem--;
   }
   let code=buffer&((1<<width)-1);buffer>>>=width;bits-=width;
   if(code===end)break;
   if(code===clear){width=min+1;prev=-1;free=end+1;continue}
   const incoming=code;let sp=0;
   if(code>=free){stack[sp++]=first;code=prev}
   while(code>=clear&&sp<4096){stack[sp++]=lit[code];code=prefix[code]}
   first=lit[code];stack[sp++]=first;
   if(prev!==-1&&free<4096){prefix[free]=prev;lit[free++]=first;if(free===(1<<width)&&width<12)width++}
   prev=incoming;
   while(sp){
    const color=stack[--sp];
    if(color!==transparent){
     const p=4*((y+Math.floor(idx/cw))*w+x+idx%cw),c=pal+3*color;
     pix[p]=b[c];pix[p+1]=b[c+1];pix[p+2]=b[c+2];pix[p+3]=255;
    }
    idx++;
   }
  }
  off+=rem;blocks();
  frames.push(snapshot(pix,x,y,cw,ch));elapsed+=delay;frames.ends.push(elapsed);
  transparent=-1;delay=100;
 }
 if(!frames.length||!elapsed)throw Error("duration");
 return frames;
}
// Keep only the rectangle updated by each frame, including its background.
function rectangle(pixels,x,y,w,h){
 const data=new Uint8ClampedArray(w*h*4);
 if(w===600)data.set(pixels.subarray(y*2400,(y+h)*2400));
 else for(let row=0;row<h;row++){
  const start=((y+row)*600+x)*4;
  data.set(pixels.subarray(start,start+w*4),row*w*4);
 }
 return {x,y,image:new ImageData(data,w,h)};
}
const byId=id=>document.getElementById(id);
const pause=byId('pause'), replay=byId('replay'), range=byId('timeline'), clock=document.querySelector('output');
async function loadStudy(figure){
 const image=figure.querySelector('img'),canvas=figure.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 const response=await fetch(image.src);
 if(!response.ok || !ctx)throw Error('Cannot load preview');
 const frames=decode(await response.arrayBuffer(),rectangle);
 if(frames.length!==86||frames.ends[85]!==6000)throw Error('Incomplete preview');
 let at=-1;
 function draw(time){
  const target=frames.ends.findIndex(end=>end>time);
  if(target<at)at=-1;
  while(at<target){
   const f=frames[++at];ctx.putImageData(f.image,f.x,f.y);
  }
 }
 return {draw,show(){canvas.hidden=false;image.hidden=true;image.removeAttribute('src')}};
}
Promise.all(Array.from(document.querySelectorAll('figure'),loadStudy)).then(studies=>{
 let active=false,now=0,start=0,job=0;
 function draw(time){
  now=time;studies.forEach(s=>s.draw(Math.min(time,5999)));
  range.value=Math.round(time/10)*10;
  const message=(Math.floor(time/100)/10).toFixed(1)+' / 6 s';
  if(clock.textContent!==message)clock.textContent=message;
 }
 function tick(frame){
  if(!active)return;
  draw(Math.max(0,frame-start)%6000);
  job=requestAnimationFrame(tick);
 }
 function play(on){
  active=on;cancelAnimationFrame(job);pause.textContent=on?'Pause':'Play';
  if(on){start=performance.now()-now;job=requestAnimationFrame(tick)}
 }
 pause.onclick=()=>play(!active);
 replay.onclick=()=>{draw(0);play(true)};
 range.oninput=()=>{play(false);draw(+range.value)};
 draw(0);studies.forEach(s=>s.show());
 range.disabled=pause.disabled=replay.disabled=false;play(true);
}).catch(()=>{
 clock.textContent='GIF view';range.hidden=pause.hidden=true;
 replay.disabled=false;replay.textContent='Reload';replay.onclick=()=>location.reload();
});
