/* Production homepage smoke check across desktop, laptop, tablet and phone. */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright';

// Measure the composited page. An opaque portrait can cover a working canvas.
async function portraitShade(page,x,y){
  const clip={x:x-16,y:y-16,width:32,height:32};
  const png=await page.screenshot({clip,scale:'css'});
  return page.evaluate(async data=>{
    const image=new Image();
    image.src='data:image/png;base64,'+data;
    await image.decode();
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,image.width,image.height).data;
    let sum=0;
    for(let i=0;i<pixels.length;i+=4)sum+=pixels[i];
    return sum/(pixels.length/4);
  },png.toString('base64'));
}

async function checkPortraitSwipe(page){
  // Both samples are on light skin, clear of the book links at 390 x 844.
  await page.locator('.home-portrait img').evaluate(image=>image.decode());
  const cheek=await portraitShade(page,121,685);
  const neck=await portraitShade(page,172,805);
  if(cheek>254 || neck>254)throw new Error('The white canvas hides the portrait at rest');
  const session=await page.context().newCDPSession(page);
  const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{
    type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]
  });
  // Allow for the 30 fps mobile renderer before sampling each touch position.
  const paint=()=>page.evaluate(async()=>{
    for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
  });
  let cheekChange,neckChange;
  await touch('touchStart',96,663);
  try{
    await touch('touchMove',121,685);
    await paint();
    cheekChange=Math.abs(cheek-await portraitShade(page,121,685));
    await touch('touchMove',140,719);
    await touch('touchMove',156,762);
    await touch('touchMove',172,805);
    await paint();
    neckChange=Math.abs(neck-await portraitShade(page,172,805));
    await page.screenshot({path:'qa-screenshots/phone-portrait-touch.png'});
  }finally{
    await touch('touchEnd');
    await session.detach();
  }
  // A slight translation of the underlying photo alone must not pass.
  if(cheekChange<20 || neckChange<20)
    throw new Error('Touch reveal missing over portrait: '+JSON.stringify({cheekChange,neckChange}));
}

const root=process.cwd();
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript',
  '.json':'application/json','.mp3':'audio/mpeg','.png':'image/png',
  '.svg':'image/svg+xml','.jpg':'image/jpeg','.mp4':'video/mp4','.ico':'image/x-icon',
  '.webmanifest':'application/manifest+json','.woff2':'font/woff2','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(error,data)=>{
    if(error){res.writeHead(404).end();return;}
    res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
    res.end(data);
  });
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({headless:true,args:[
  '--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist',
  '--use-gl=angle','--use-angle=swiftshader'
]});
fs.mkdirSync('qa-screenshots',{recursive:true});
try{
  for(const spec of [
    {name:'desktop',width:1440,height:900,mobile:false,dpr:1},
    {name:'phone',width:390,height:844,mobile:true,dpr:2},
    {name:'small-phone',width:320,height:568,mobile:true,dpr:2},
    {name:'phone-landscape',width:844,height:390,mobile:true,dpr:2},
    {name:'tablet',width:768,height:1024,mobile:true,dpr:2},
    {name:'tablet-landscape',width:1024,height:768,mobile:true,dpr:2},
    {name:'laptop',width:1366,height:768,mobile:false,dpr:1},
    {name:'wide-desktop',width:1920,height:1080,mobile:false,dpr:1}
  ]){
    const context=await browser.newContext({
      viewport:{width:spec.width,height:spec.height},
      isMobile:spec.mobile,hasTouch:spec.mobile,deviceScaleFactor:spec.dpr
    });
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base,{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForFunction(()=>window.__KBJ_DIAGNOSTICS?.renderer==='WebGL2 fluid ink reveal',undefined,{timeout:30000});
    if((await page.locator('h1').textContent())?.trim()!=='Kile Jones')
      throw new Error('The homepage name is not Kile Jones');
    if(await page.locator('main > section').count()!==1)
      throw new Error('The homepage must have a single opening stage');
    if(await page.locator('.pill-nav a').count()!==0)
      throw new Error('Substack should appear only in the dropdown');
    if(await page.locator('.detector-feature').count()!==0)
      throw new Error('Detector image returned to the homepage');
    await page.locator('#menu-toggle').click();
    if(await page.locator('.mobile-drawer a').nth(1).getAttribute('href')!=='https://play.google.com/store/apps/details?id=com.kilejones.antizionismdetector')
      throw new Error('Detector menu link must open Google Play');
    await page.keyboard.press('Escape');
    await page.screenshot({path:'qa-screenshots/'+spec.name+'-hero.png'});

    const clean=await page.evaluate(()=>({
      renderer:window.__KBJ_DIAGNOSTICS?.renderer,
      parallax:window.__KBJ_DIAGNOSTICS?.parallax,
      materialsEnabled:window.__KBJ_DIAGNOSTICS?.materialsEnabled,
      nativeFilmLoaded:!!document.querySelector('#hero-video')?.getAttribute('src'),
      plateCount:document.querySelectorAll('.hero-art-plate,.hero-gpu-layer').length
    }));
    if(!['Canvas 2D ink reveal','WebGL2 fluid ink reveal'].includes(clean.renderer) || clean.materialsEnabled!==false
      || clean.nativeFilmLoaded || clean.plateCount)
      throw new Error('Artwork is still active on the clean homepage: '+JSON.stringify(clean));
    if(clean.renderer==='WebGL2 fluid ink reveal' && !Array.isArray(clean.parallax))
      throw new Error('Ink renderer must expose its pointer response');
    if(spec.name==='desktop'){
      const corner={x:spec.width-260,y:spec.height-230,width:190,height:160};
      const before=await page.screenshot({clip:corner});
      await page.mouse.move(corner.x+95,corner.y+80);
      await page.waitForTimeout(160);
      const after=await page.screenshot({clip:corner});
      if(before.equals(after))throw new Error('The open canvas does not react away from the lettering');
      await page.screenshot({path:'qa-screenshots/'+spec.name+'-pointer.png'});
      const menuBox=await page.locator('#menu-toggle').evaluate(el=>el.getBoundingClientRect().left);
      await page.mouse.move(spec.width-10,spec.height/2);
      await page.waitForFunction(()=>window.__KBJ_DIAGNOSTICS.scene[0]<-1,undefined,{timeout:4000});
      await page.mouse.move(10,spec.height/2);
      await page.waitForFunction(()=>window.__KBJ_DIAGNOSTICS.scene[0]>1,undefined,{timeout:4000});
      const menuBoxAfter=await page.locator('#menu-toggle').evaluate(el=>el.getBoundingClientRect().left);
      if(Math.abs(menuBoxAfter-menuBox)>.1)throw new Error('The dropdown controls must stay outside the parallax stage');
    }else if(spec.name==='phone'){
      await checkPortraitSwipe(page);
      await page.mouse.move(20,spec.height/2);
      await page.mouse.down();
      await page.mouse.move(spec.width-20,spec.height/2,{steps:8});
      await page.waitForFunction(()=>Math.abs(window.__KBJ_DIAGNOSTICS.scene[0])>1,undefined,{timeout:4000});
      await page.screenshot({path:'qa-screenshots/'+spec.name+'-touch.png'});
      await page.mouse.up();
      await page.waitForFunction(()=>Math.abs(window.__KBJ_DIAGNOSTICS.scene[0])<.5,undefined,{timeout:4000});
    }
    const bounds=await page.evaluate(()=>({
      scrollWidth:document.documentElement.scrollWidth,innerWidth:innerWidth,
      scrollHeight:document.documentElement.scrollHeight,innerHeight:innerHeight
    }));
    if(bounds.scrollWidth>bounds.innerWidth+2 || bounds.scrollHeight>bounds.innerHeight+2)
      throw new Error('Homepage has overflow or extra panels: '+JSON.stringify(bounds));

    if(await page.locator('#music-toggle').count()!==1)throw new Error('Music control missing');
    if(!(await page.locator('.book-feature-cover img').evaluate(async img=>{await img.decode();return img.naturalWidth>0;})))throw new Error('Book cover did not decode');
    if(!(await page.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('900 32px Unbounded','KILE JONES');})))throw new Error('Wordmark font not loaded');
    await page.locator('#menu-toggle').click();
    if(await page.locator('#menu-toggle').getAttribute('aria-expanded')!=='true'
      || await page.locator('#mobile-drawer a').count()!==11
      || await page.locator('a[href="/beware/"]').count()!==1
      || await page.locator('#mobile-drawer a').nth(2).getAttribute('href')!=='/theleftarm/'
      || await page.locator('#mobile-drawer a').nth(2).innerText()!=='The Left Arm'
      || await page.locator('#mobile-drawer a').nth(3).getAttribute('href')!=='/beware/'
      || await page.locator('#mobile-drawer a').nth(3).innerText()!=='Beware'
      || await page.locator('#mobile-drawer a').nth(7).getAttribute('href')!=='publications.html'
      || await page.locator('#mobile-drawer a').nth(7).innerText()!=='Writing & Research'
      || await page.locator('#mobile-drawer a').first().innerText()!=='Inverted World')
      throw new Error('Menu failed');
    await page.keyboard.press('Escape');
    if(await page.locator('#menu-toggle').getAttribute('aria-expanded')!=='false')
      throw new Error('Menu did not close');
    if(errors.length)throw new Error('Browser exceptions: '+errors.join('; '));
    console.log(JSON.stringify({device:spec.name,renderer:clean.renderer,bounds,controls:'passed'}));
    await context.close();
  }
}finally{
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
