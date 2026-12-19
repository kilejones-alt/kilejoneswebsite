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
if(typeof document!=='undefined'){
 const img=document.querySelector('img'), canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d'), range=document.querySelector('input'), btn=document.querySelector('button'), clock=document.querySelector('output');
 const source=img.src;
 fetch(source).then(r=>r.arrayBuffer()).then(bytes=>decode(bytes,rectangle)).then(frames=>{
  const ends=frames.ends,total=ends[ends.length-1];
  const display=t=>Math.floor(t/60000)+':'+String(Math.floor(t/1000)%60).padStart(2,'0');
  let playing=false,start=0,position=0,index=-1,request=0;
  range.max=total-10;range.step=10;range.setAttribute('aria-label','Animation time');
  function draw(ms){
   position=ms;
   const target=ends.findIndex(end=>ms<end);
   if(target<index)index=-1;
   // Rebuild skipped regions after a seek or a late display refresh.
   while(index<target){
    const frame=frames[++index];
    ctx.putImageData(frame.image,frame.x,frame.y);
   }
   range.value=Math.floor(ms/10)*10;
   const value=display(ms)+' / '+display(total);
   if(clock.textContent!==value)clock.textContent=value;
  }
  function tick(now){
   if(!playing)return;
   draw(Math.max(0,now-start)%total);
   request=requestAnimationFrame(tick);
  }
  function play(state){
   playing=state;btn.textContent=state?'Pause':'Play';
   cancelAnimationFrame(request);
   if(state){start=performance.now()-position;request=requestAnimationFrame(tick)}
  }
  btn.onclick=()=>play(!playing);
  range.oninput=()=>{play(false);draw(Number(range.value))};
  const startAtPortrait = typeof location!=='undefined' && location.hash==='#portrait';
  const full=document.querySelector('a[href="#full"]'),portrait=document.querySelector('a[href="#portrait"]');
  function begin(short){
   const at=short?11550:0;
   draw(at);
   if(full && portrait){
    full.setAttribute('aria-current', short?'false':'true');
    portrait.setAttribute('aria-current', short?'true':'false');
   }
  }
  if(full && portrait){
   full.onclick=event=>{event.preventDefault();history.replaceState(null,'','#full');begin(false);play(true)};
   portrait.onclick=event=>{event.preventDefault();history.replaceState(null,'','#portrait');begin(true);play(true)};
  }
  begin(startAtPortrait);img.hidden=true;canvas.hidden=false;document.querySelector('.controls').hidden=false;
  img.removeAttribute('src');
  play(true);
 }).catch(()=>{img.src=source;img.hidden=false;canvas.hidden=true;document.querySelector('.controls').hidden=true});
}
