(() => {
  'use strict';
  const viewer=document.getElementById('story-viewer');
  const story=window.UZStory;
  if(!viewer||!story)return;
  const rail=document.createElement('div');
  rail.className='chapter-rail';
  rail.setAttribute('role','group');
  rail.setAttribute('aria-label','Navigate the story');
  let names=[],buttons=[];
  viewer.appendChild(rail);
  function syncRail(){
    const current=story.chapters;
    if(names.join('\n')!==current.join('\n')){
      names=current;rail.replaceChildren();
      buttons=names.map((name,index)=>{
        const button=document.createElement('button');button.type='button';
        button.setAttribute('aria-label',name);button.title=name;
        button.addEventListener('click',()=>story.goTo(index));
        rail.appendChild(button);return button;
      });
    }
    const index=story.chapterIndex;
    buttons.forEach((button,i)=>{if(i===index)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
    const imageAction=viewer.querySelector('.viewer-examine');
    if(imageAction){
      imageAction.hidden=!story.content.photos.some(photo=>photo.src);
      imageAction.textContent=viewer.classList.contains('is-news-photo')?'VIEW IMAGE':'VIEW PHOTOGRAPHS';
    }
    const shareAction=viewer.querySelector('.story-next-action');
    if(shareAction)shareAction.hidden=index!==names.length-1;
  }
  ['uz-viewer-open','uz-story-rotate','uz-chapter-change'].forEach(name=>addEventListener(name,syncRail));
  const explore=document.createElement('button');
  explore.type='button';explore.className='viewer-examine';explore.textContent='VIEW PHOTOGRAPHS';
  viewer.appendChild(explore);
  const share=document.createElement('a');
  share.className='story-next-action';share.href='#submit';share.textContent='Share your story';share.hidden=true;
  share.addEventListener('click',()=>document.getElementById('viewer-close').click());
  document.getElementById('viewer-public-story').appendChild(share);
  syncRail();
  const presentation=document.createElement('dialog');
  presentation.className='story-presentation';
  presentation.setAttribute('aria-label','Photographs');
  presentation.innerHTML='<button type="button" class="presentation-close" aria-label="Close image">×</button><div class="presentation-stage"><img alt=""><blockquote hidden></blockquote></div><div class="presentation-controls"><button type="button" class="presentation-prev" aria-label="Previous photograph">←</button><progress aria-label="Photograph position"></progress><button type="button" class="presentation-next" aria-label="Next photograph">→</button><button type="button" class="presentation-playback">PAUSE</button></div>';
  document.body.appendChild(presentation);
  const stage=presentation.querySelector('.presentation-stage');
  const photo=stage.querySelector('img'),quote=stage.querySelector('blockquote');
  const previous=presentation.querySelector('.presentation-prev'),next=presentation.querySelector('.presentation-next');
  const progress=presentation.querySelector('progress'),close=presentation.querySelector('.presentation-close');
  let photos=story.content.photos.filter(item=>item.src);
  const playback=presentation.querySelector('.presentation-playback');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const preparedImages=new Map();
  let index=0,timer=null,previousFocus=null,paused=false,slides=photos;
  let pending=0,loading=false,fade=null;
  progress.max=photos.length;
  function stop(){clearTimeout(timer);timer=null;}
  function prepareImage(src){
    if(!preparedImages.has(src)){
      const image=new Image();image.decoding='async';image.src=src;
      preparedImages.set(src,image.decode());
    }
    return preparedImages.get(src);
  }
  function clearFade(){
    if(fade){fade.animation.cancel();fade.element.remove();fade=null;}
  }
  async function show(newIndex,instant=false){
    stop();
    const request=++pending;
    const nextIndex=(newIndex+slides.length)%slides.length;
    const nextSlide=slides[nextIndex];
    loading=true;
    try{await prepareImage(nextSlide.src);}catch{
      if(request===pending){loading=false;start();}
      return;
    }
    if(request!==pending||!presentation.open)return;
    loading=false;
    clearFade();
    stage.scrollTop=0;
    let outgoing=null;
    if(!instant&&!reduced.matches&&photo.hasAttribute('src')&&photo.complete&&photo.naturalWidth){
      outgoing=document.createElement('div');
      outgoing.className='presentation-outgoing';
      outgoing.setAttribute('aria-hidden','true');outgoing.inert=true;
      outgoing.append(photo.cloneNode(true),quote.cloneNode(true));
    }
    index=nextIndex;
    photo.src=slides[index].src;
    photo.alt=slides[index].alt||story.content.firstName;
    const text=String(slides[index].quote||'').trim();
    quote.textContent=text?'“'+text+'”':'';
    quote.hidden=!quote.textContent;
    presentation.classList.toggle('has-quote',!quote.hidden);
    progress.value=index+1;
    presentation.dataset.slide=String(index);
    if(outgoing){
      stage.appendChild(outgoing);
      const animation=outgoing.animate([{opacity:1},{opacity:0}],{duration:500,easing:'ease-in-out'});
      fade={element:outgoing,animation};
      animation.finished.then(()=>{outgoing.remove();if(fade?.element===outgoing)fade=null;},()=>outgoing.remove());
    }
    start();
  }
  function start(){
    stop();
    const readingTime=quote.textContent.trim().split(/\s+/).length>=18?8000:6000;
    if(!paused&&!loading&&!document.hidden&&presentation.open&&slides.length>1)timer=setTimeout(()=>show(index+1),readingTime);
  }
  function setPaused(value){paused=value;playback.textContent=paused?'PLAY':'PAUSE';playback.setAttribute('aria-label',paused?'Play photograph presentation':'Pause photograph presentation');start();}
  function end(){++pending;loading=false;stop();clearFade();if(presentation.open)presentation.close();previousFocus?.focus({preventScroll:true});}
  explore.addEventListener('click',()=>{
    photos=story.content.photos.filter(item=>item.src);
    if(!photos.length)return;
    previousFocus=document.activeElement;
    const artifact=viewer.classList.contains('is-news-photo');
    slides=artifact?[{src:story.content.reasonImage,quote:'',alt:'New York Times screenshot, October 2023'}]:photos;
    progress.max=slides.length;
    previous.hidden=next.hidden=playback.hidden=slides.length<2;
    presentation.setAttribute('aria-label',artifact?'New York Times screenshot, October 2023':'Photographs');
    setPaused(reduced.matches);presentation.showModal();close.focus({preventScroll:true});show(0,true);
  });
  close.addEventListener('click',end);
  presentation.addEventListener('close',()=>{++pending;loading=false;stop();clearFade();photo.removeAttribute('src');});
  presentation.addEventListener('cancel',event=>{event.preventDefault();end();});
  previous.addEventListener('click',()=>show(index-1));
  next.addEventListener('click',()=>show(index+1));
  playback.addEventListener('click',()=>setPaused(!paused));
  ['wheel','touchmove'].forEach(name=>presentation.querySelector('.presentation-stage').addEventListener(name,()=>{if(presentation.open&&!paused)setPaused(true);},{passive:true}));
  document.addEventListener('keydown',event=>{
    if(!presentation.open)return;
    if(['ArrowLeft','ArrowRight','Escape'].includes(event.key)){
      event.preventDefault();event.stopImmediatePropagation();
      if(event.key==='Escape')end();else show(index+(event.key==='ArrowRight'?1:-1));
    }
  },true);
  document.addEventListener('visibilitychange',()=>{if(!presentation.open)return;if(document.hidden)stop();else start();});
  reduced.addEventListener('change',()=>{if(reduced.matches){clearFade();if(presentation.open)setPaused(true);}});
  addEventListener('uz-viewer-close',end);
  addEventListener('pagehide',()=>{++pending;loading=false;stop();clearFade();});
  photos.forEach(item=>{prepareImage(item.src).catch(()=>preparedImages.delete(item.src));});
})();
