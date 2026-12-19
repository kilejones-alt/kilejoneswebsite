'use strict';
// Read the 600 x 315 GIFs made for these previews. Frames can be partial
// updates with a transparent index. All three preserve the prior frame.
function decode(data){
 const b=new Uint8Array(data), frames=[], w=600,h=315;
 let off=6, transparent=-1;
 const byte=()=>b[off++], word=()=>byte()+256*byte();
 function palette(flags){const start=off;if(flags&128)off+=3*(2<<(flags&7));return start}
 function blocks(){let n;while((n=byte())>0)off+=n}
 if(word()!==w||word()!==h)throw Error("size");
 const flags=byte();off+=2;
 const common=palette(flags), pix=new Uint8ClampedArray(w*h*4);
 const prefix=new Uint16Array(4096), lit=new Uint8Array(4096), stack=new Uint8Array(4097);
 for(let i=0;i<256;i++)lit[i]=i;
 while(off<b.length){
  const marker=byte();
  if(marker===59)break;
  if(marker===33){
   if(byte()===249){
    byte();const control=byte();word();const k=byte();transparent=(control&1)?k:-1;byte();
   }else blocks();
   continue;
  }
  if(marker!==44)throw Error("GIF frame");
  const x=word(),y=word(),cw=word(),ch=word(),f=byte(),pal=(f&128)?palette(f):common;
  const min=byte(),clear=1<<min, end=clear+1;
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
  off+=rem;blocks();frames.push(pix.slice());transparent=-1;
 }
 if(frames.length!==100)throw Error("duration");
 return frames;
}
if(typeof document!=='undefined'){
 const img=document.querySelector('img'), canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d'), range=document.querySelector('input'), btn=document.querySelector('button'), clock=document.querySelector('output');
 fetch(img.src).then(r=>r.arrayBuffer()).then(decode).then(frames=>{
  let playing=true,start=performance.now(),index=-1;
  function draw(i){
   if(i===index)return;
   ctx.putImageData(new ImageData(frames[i],600,315),0,0);index=i;
   range.value=i;clock.textContent='0:'+String(Math.floor(i/5)).padStart(2,'0')+' / 0:20';
  }
  function play(state){
   playing=state;btn.textContent=state?'Pause':'Play';
   if(state)start=performance.now()-index*200;
  }
  btn.onclick=()=>play(!playing);
  range.oninput=()=>{play(false);draw(Number(range.value))};
  draw(0);img.hidden=true;canvas.hidden=false;document.querySelector('.controls').hidden=false;
  setInterval(()=>{if(playing&&!document.hidden)draw(Math.floor((performance.now()-start)/200)%100)},40);
 }).catch(()=>{img.hidden=false;canvas.hidden=true;document.querySelector('.controls').hidden=true});
}
