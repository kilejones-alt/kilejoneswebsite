(() => {
'use strict';
const {PI, sin, cos, abs, min, max}=Math;
const clamp=x=>max(0,min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));

function wordBits(w) {
  // Per-word type widths keep a single clear pixel between adjacent letters.
  const face = {
    T: ['111', '010', '010', '010', '010'],
    H: ['1001', '1001', '1111', '1001', '1001'],
    E: ['111', '100', '111', '100', '111'],
    wideE: ['1111', '1000', '1110', '1000', '1111'],
    L: ['10', '10', '10', '10', '11'],
    F: ['11', '10', '11', '10', '10'],
    A: ['010', '101', '111', '101', '101'],
    R: ['110', '101', '110', '101', '101'],
    M: ['10001', '11011', '10101', '10001', '10001']
  };
  const glyphs = {
    THE: [face.T, face.H, face.wideE],
    LEFT: [face.L, face.E, face.F, face.T],
    ARM: [face.A, face.R, face.M]
  }[w];
  return [0, 1, 2, 3, 4].map(y => glyphs.map(g => g[y]).join('0'));
}

function smallTitle(g,t){
 const words=['THE','LEFT','ARM'],f=t/(2*Math.PI)*3,n=Math.floor(f)%3,phase=f-Math.floor(f);
 const z=Math.max(0,Math.min(1,(phase-.70)/.30)),s=z*z*(3-2*z);
 g.fillStyle='#502345';g.fillRect(0,0,100,100);
 g.fillStyle='#fff';
 const small=g.canvas.width===16;
 g.save();g.beginPath();g.rect(0,small?21.875:23.4375,100,37.5);g.clip();
 const unit=6.25;
 for(let k=0;k<2;k++){
  const word=words[(n+k)%3],bits=wordBits(word),y=(small?4:4.5)+(k-s)*10.5;
  if(small){
   const extra={THE:6,LEFT:9,ARM:2}[word];
   for(let l=0;l<5;l++)bits[l]=bits[l].slice(0,extra)+bits[l][extra-1]+bits[l].slice(extra);
  }
  g.save();g.scale(unit,unit);
  g.beginPath();
  for(let r=0;r<bits.length;r++){
   for(let x=0;x<bits[r].length;x++)if(bits[r][x]==='1'){
    g.rect(x+(small?1:1.5),y+r*(small?1:.9),1,small?1:.9);
   }
  }
  g.fill();g.restore();
 }
 g.restore();
 g.fillRect((small?5:5.5)*unit,11*unit,(small?6:5)*unit,unit);
}
function spin(g,t){
 const {PI,sin}=Math;
 g.fillStyle='#111';g.fillRect(0,0,100,100);
 g.save();g.translate(50,50);g.rotate(t*.5);
 for(let i=0;i<8;i++){
  g.rotate(PI/4);const d=(i%2?39:45)+4*sin(2*t-i*PI/2);
  g.beginPath();g.moveTo(0,-6);g.bezierCurveTo(-3,-13,-13,-24,-10,-d+11);g.quadraticCurveTo(-8,-d+4,0,-d);
  g.quadraticCurveTo(9,-d+6,11,-d+12);g.bezierCurveTo(13,-23,5,-17,0,-6);
  g.closePath();g.fillStyle=i%2?'#a1a1a1':'#fff';g.fill();
 }
 g.restore();
}

function draw(canvas,t){
 const g=canvas.getContext('2d'),s=canvas.width,k=s===32,r=s*(k?.356:.352);
 const a=t-.72+.066*sin(2*t),b=a+.29+.13*sin(t);
 const phase=.5+.5*cos(2*t-.18),p=(k?.255:.089)*(.74+.26*phase);
 const dx=r*p*cos(b),dy=r*p*sin(b),fx=cos(a)*r*(1+p*.55),fy=sin(a)*r*(1+p*.55);
 g.clearRect(0,0,s,s);g.save();g.translate(s/2,s/2);
 if(k){g.fillStyle='#08080b';g.beginPath();g.roundRect(-s/2,-s/2,s,s,6);g.fill()}
 g.beginPath();g.arc(dx,dy,r,0,2*PI);g.fillStyle='#fff';
 g.shadowColor='rgba(235,240,255,.67)';g.shadowBlur=r*.17;g.fill();
 g.shadowColor='rgba(248,249,255,.52)';g.shadowBlur=r*.048;g.fill();
 g.shadowBlur=0;g.shadowColor='transparent';g.fillStyle='#000';g.beginPath();g.arc(0,0,r,0,2*PI);g.fill();
 g.strokeStyle=k?'#707074':'#242426';g.lineWidth=k?1.55:1.2;g.stroke();
 g.translate(fx,fy);g.rotate(.30);
 const light=g.createRadialGradient(0,0,0,0,0,r*.42);
 light.addColorStop(0,'white');light.addColorStop(k?.17:.073,'white');
 light.addColorStop(k?.32:.2,'rgba(255,255,255,.68)');
 light.addColorStop(.6,'rgba(235,240,255,.11)');light.addColorStop(1,'rgba(235,240,255,0)');
 g.fillStyle=light;g.fillRect(-r*.42,-r*.42,r*.84,r*.84);
 if(!k){
   g.fillStyle='#fff';const v=r*(.16+.055*phase);
   for(let i=0;i<4;i++){g.beginPath();g.moveTo(-.033*r,0);g.lineTo(0,v);g.lineTo(.033*r,0);g.fill();g.rotate(PI/2)}
 }
 g.restore();
}

function guestIcon(g,t){const white="#fff",ink="#111";
const rect=(x,y,w,h,c,r=0)=>{
    g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
  };
  const path=(c,...segments)=>{
    g.beginPath();g.moveTo(...segments[0]);
    for(const s of segments.slice(1)){
      if(s.length===2)g.lineTo(...s);
      else if(s.length===4)g.quadraticCurveTo(...s);
      else g.bezierCurveTo(...s);
    }
    g.closePath();g.fillStyle=c;g.fill();
  };
  
rect(0,0,100,100,ink);
// A question passes from one speaker to the reply.
    const d=Math.min(1,Math.max(0,.5-1.7*cos(2*t)));
    const x=114*d*d*(3-2*d);
    g.save();g.translate(-x,0);
    g.fillStyle=white;g.beginPath();g.ellipse(47,45,39,37,0,0,2*PI);g.fill();
    g.fillStyle=ink;g.beginPath();g.ellipse(47,45,19,30,0,0,2*PI);g.fill();
    path(white,[40,77],[66,70,71,96,92,80],[96,85],[74,110,48,78,33,82]);g.restore();
    g.save();g.translate(114-x,0);
    rect(-7,0,114,100,white);
    path(ink,[6,87],[6,81],[14,81,19,69],[45,10],[57,10],[85,74],[88,81,95,81],[95,87],[55,87],[55,81],[66,81,62,73],[43,28],[24,73],[20,81,34,81],[34,87]);
    rect(27,56,40,8,ink);g.restore();
  }

function portraitIcon(g,t,portrait){const white="#fff";g.fillStyle="#101113";g.fillRect(0,0,100,100);
g.save();g.beginPath();g.arc(50,50,41,0,2*PI);g.clip();
  g.imageSmoothingQuality='high';g.drawImage(portrait,31,78,645,674,7,8,86,88);g.restore();
  for(let i=0;i<2;i++){
   let a=t+PI*i+.14;
   g.beginPath();g.arc(50,50,46,a,a+2.17+.55*sin(t*2));g.strokeStyle=white;g.lineWidth=5.6;g.lineCap='round';g.stroke()
  }
 }

function warningIcon(g,t){const {pow}=Math;g.fillStyle="#000";g.fillRect(0,0,100,100);
const letters={
   B:['1110','1001','1110','1001','1001','1110'],
   E:['1111','1000','1110','1000','1000','1111'],
   W:['10001','10001','10001','10101','10101','01010'],
   A:['0110','1001','1001','1111','1001','1001'],
   R:['1110','1001','1001','1110','1010','1001']
  };
  g.scale(6.25,6.25);
  for(let l=0;l<6;l++){
   const letter='BEWARE'[l],x=l===2?10:1+5*(l%3),y=l>2?9:1;
   const q=(t/PI+1.72-l*.083333)%1;
   const col=255-112*pow((1+cos(q*PI*2))/2,14);
   g.fillStyle='rgb('+[col|0,col|0,col|0].join(',')+')';
   for(let r=0;r<6;r++){
    const bits=l===1?letters[letter][r].slice(0,3):letters[letter][r];
    for(let i=0;i<bits.length;){
     if(bits[i]==='0'){i++;continue}
     let start=i;while(bits[i]==='1')i++;
     g.fillRect(x+start,y+r,(i-start)+.002,1.002);
    }
   }
  }
 }

function renderTab(canvas,key,t,portrait){
 if(key==='eclipse')return draw(canvas,t);
 const g=canvas.getContext('2d'),sz=canvas.width,white='#fff';
g.clearRect(0,0,sz,sz);g.save();g.scale(sz/100,sz/100);

const box=(x,y,w,h,r,col)=>{g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
 const poly=(points,col)=>{g.fillStyle=col;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};

 g.beginPath();g.roundRect(0,0,100,100,key==='beware'?7:12);g.clip();
 const bg=c=>{g.fillStyle=c;g.fillRect(0,0,100,100)};
 if(key==='portrait')portraitIcon(g,t,portrait);
 if(key==='qa')guestIcon(g,t);
 if(key==='flower')spin(g,t);
 if(key==='arm')smallTitle(g,t);
 if(key==='beware')warningIcon(g,t);
if(key==='speaking'){
   bg('#303135');
   for(let j=-2;j<=2;j++){
     const peak=(1-.29*abs(j)),p=sin(7*t-j*1.31)+.45*cos(t*11+.6*j)+.4*sin(4*t+2.81*j);
     let h=10+peak*(37+17*p);
     box(45+16*j,50-h/2,10,h,5,white);
   }
 }

if(key==='uz'){
   bg('#a7f3ef');const c='#a3003c';
   for(let j=0;j<2;j++){
     let u=(t/(2*PI)*2+1-j*.28)%1;
     g.save();g.translate(j?54:12,17-119*smooth((u-.22)*4.1));
     for(let z of [0,119]){
       g.save();g.translate(0,z);
       if(!j){
         g.beginPath();g.moveTo(0,0);g.lineTo(12,0);g.lineTo(12,48);g.bezierCurveTo(12,57,22,57,22,48);
         g.lineTo(22,0);g.lineTo(34,0);g.lineTo(34,49);g.bezierCurveTo(34,72,0,72,0,49);g.closePath();g.fillStyle=c;g.fill();
       }else poly([[0,0],[32,0],[32,11],[12,55],[33,55],[33,66],[0,66],[0,55],[20,11],[0,11]],c);
       g.restore();
     }
     g.restore();
   }
 }
 g.restore();
}

const tabIcon = document.getElementById('kj-tab-icon');
if (!tabIcon) return;
const key = tabIcon.dataset.tab;
const still = tabIcon.href;
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const source = key === 'portrait' ? document.querySelector('.home-portrait img') : null;
const tile = document.createElement('canvas');
const context = tile.getContext('2d');
if (!context || typeof context.roundRect !== 'function') return;
const size = (key === 'arm' || key === 'beware') && window.devicePixelRatio < 1.5 ? 16 : 32;
tile.width = tile.height = size;
const period = ['eclipse', 'speaking', 'uz'].includes(key) ? 8000 : 6000;
const frames = [];
let timer, start, previous = '', suspended = false;
function stopMotion() {
  clearTimeout(timer);
  previous = '';
}
function tick() {
  const phase = (performance.now() - start) % period;
  const index = Math.floor(phase / 50);
  if (!frames[index]) {
    renderTab(tile, key, 2 * Math.PI * index * 50 / period, source);
    frames[index] = tile.toDataURL('image/png');
  }
  if (previous !== frames[index]) {
    const update = frames[index];
    tabIcon.href = update;
    previous = update;
  }
  timer = setTimeout(tick, document.hidden ? 1000 : 50);
}
function startMotion() {
  stopMotion();
  if (suspended) return;
  if (motion.matches) {
    tabIcon.href = still;
    tabIcon.setAttribute('sizes', '32x32');
    return;
  }
  if (key === 'portrait' && (!source || !source.naturalWidth)) return;
  tabIcon.setAttribute('sizes', size + 'x' + size);
  start = performance.now();
  tick();
}
if (source && !source.complete) source.addEventListener('load', startMotion, {once:true});
if (motion.addEventListener) motion.addEventListener('change', startMotion);
window.addEventListener('pagehide', () => { suspended = true; stopMotion(); });
window.addEventListener('pageshow', e => { if (e.persisted) { suspended = false; startMotion(); } });
document.addEventListener('visibilitychange', () => {
  if (timer && !motion.matches && !suspended && previous) {
    clearTimeout(timer);
    tick();
  }
});
startMotion();

})();
