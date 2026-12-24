(() => {
  'use strict';

  const canvas = document.querySelector('#hero-canvas');
  if (!canvas) return;
  const hero = canvas.parentElement;
  const portrait = hero.querySelector('.home-portrait');

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const menuToggle = document.querySelector('#menu-toggle');
  const mobileDrawer = document.querySelector('#mobile-drawer');
  const musicToggle = document.querySelector('#music-toggle');
  const audio = document.querySelector('#background-music');
  const video = document.querySelector('#hero-video');
  const cursorRoot = document.querySelector('#elite-cursor');
  const cursorRing = cursorRoot?.querySelector('.elite-cursor-ring');
  const cursorDot = cursorRoot?.querySelector('.elite-cursor-dot');

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarsePointer = matchMedia('(pointer: coarse)').matches;
  const finePointer = matchMedia('(pointer: fine) and (hover:hover)').matches;
  const ua=navigator.userAgent||'';
  const iPadDesktop=navigator.platform==='MacIntel' && navigator.maxTouchPoints>1;
  const isIOS=/iPhone|iPad|iPod/.test(ua) || iPadDesktop;
  const isSafari=/Safari/.test(ua) && !/Chrome|CriOS|Chromium|Edg|OPR|FxiOS/.test(ua);

  // Keep the earlier material pipeline available for future art direction.
  // The public homepage uses one continuous, responsive surface and type.
  const SHOW_MATERIALS = false;
  const PAPER = '#ffffff';
  const INK = '#09090a';
  const MODE_SECONDS = 6.8;
  const TRANSITION_SECONDS = 1.35;
  // Six material worlds and two moving-image passages.
  const MODE_NAMES = ['MIDNIGHT CERAMIC', 'NEON PINK LATEX', 'AMBER RESIN', 'MATTE BLACK', 'FOLDED GLASS', 'SILVER FOIL', 'ARCHIVAL FOOTAGE', 'LENIN FOOTAGE'];
  const SOLID_COLORS = ['#071226', '#FF0668', '#FF5A00', '#050506', '#00D9C6', '#C9D1DD', '#202124', '#638fb5'];

  // Run 9 is the production homepage. Older ?try= values remain available
  // for comparison and emergency regression checks.
  const requestedTry=Number(new URLSearchParams(location.search).get('try'));
  const HERO_TRY = Math.max(1, Math.min(9, Number.isFinite(requestedTry)&&requestedTry>0 ? requestedTry : 9));
  const HERO_PROFILES = {
    1:{name:'soft-mass',family:'"Instrument Sans","Helvetica Neue",Arial,sans-serif',weight:700,horizontal:.965,
       gravity:2650,restitution:.23,damping:4.8,squash:.074,wobble:14.2,delay:.26,parallax:1.30},
    2:{name:'dense-rubber',family:'"Archivo","Helvetica Neue",Arial,sans-serif',weight:760,horizontal:.955,
       gravity:3150,restitution:.31,damping:5.2,squash:.095,wobble:16.4,delay:.20,parallax:1.55},
    3:{name:'editorial-elastic',family:'"Space Grotesk","Helvetica Neue",Arial,sans-serif',weight:650,horizontal:.972,
       gravity:2850,restitution:.27,damping:4.3,squash:.086,wobble:12.8,delay:.30,parallax:1.78},
    4:{name:'quiet-heavy',family:'"IBM Plex Sans","Helvetica Neue",Arial,sans-serif',weight:600,horizontal:.948,
       gravity:3500,restitution:.17,damping:6.0,squash:.060,wobble:18.4,delay:.16,parallax:1.18,oil:1.0},
    5:{name:'nothin-viscous',family:'"Instrument Sans","Helvetica Neue",Arial,sans-serif',weight:700,horizontal:.965,
       gravity:0,restitution:0,damping:0,squash:0,wobble:0,delay:0,parallax:2.15,oil:1.75},
    6:{name:'nothin-deep',family:'"Instrument Sans","Helvetica Neue",Arial,sans-serif',weight:700,horizontal:.965,
       gravity:0,restitution:0,damping:0,squash:0,wobble:0,delay:0,parallax:2.75,oil:2.25},
    7:{name:'nothin-layered-physics',family:'"Instrument Sans","Helvetica Neue",Arial,sans-serif',weight:700,horizontal:.965,
       gravity:0,restitution:0,damping:0,squash:0,wobble:0,delay:0,parallax:2.42,oil:2.55,material:1},
    8:{name:'nothin-material-choreography',family:'"Instrument Sans","Helvetica Neue",Arial,sans-serif',weight:700,horizontal:.965,
       gravity:0,restitution:0,damping:0,squash:0,wobble:0,delay:0,parallax:2.42,oil:2.35,material:2,
       durations:[7.6,6.8,6.3,5.5,6.6,7.4],transition:1.10},
    9:{name:'unbounded-ink',family:'"Unbounded","Arial Black",sans-serif',weight:900,horizontal:1,
       gravity:0,restitution:0,damping:0,squash:0,wobble:0,delay:0,parallax:2.38,oil:2.18,material:3,
       durations:[7.9,7.1,6.7,5.8,7.0,7.7,8.0,10.0],transition:.96}
  };
  for(const k of [1,2,3,4]) if(!('oil' in HERO_PROFILES[k])) HERO_PROFILES[k].oil=1.0;
  const HERO_PROFILE = HERO_PROFILES[HERO_TRY];
  document.documentElement.dataset.heroTry = String(HERO_TRY);
  const state = {
    w: 0,
    h: 0,
    dpr: 1,
    mobile: false,
    running: true,
    start: performance.now(),
    lastDraw: 0,
    last: performance.now(),
    mode: 0,
    nextMode: 1,
    modeStart: performance.now(),
    mix: 0,
    fps: 60,
    frames: 0,
    fpsMark: performance.now(),
    qualityScale: 1,
    qualityLevel: 0,
    qualityReason: 'full',
    lowFpsWindows: 0,
    highFpsWindows: 0,
    qualityChangedAt: performance.now(),
    targetFps: 60,
    cleanX: 0,
    cleanY: 0,
    cleanVX: 0,
    cleanVY: 0,
    cleanWarpX: 0,
    cleanWarpY: 0,
    cleanWarpVX: 0,
    cleanWarpVY: 0,
    cleanTrailX: 0,
    cleanTrailY: 0,
    cleanTrailVX: 0,
    cleanTrailVY: 0,
    cleanGpuActive: false,
    inkBlobs: [],
    inkWasIdle: false,
    bounds:null, mark:null, lastGesture:null, photoStart:0, photoFade:0,
    lastInkAt: 0,
    lastInkPoint: null,
    sceneX: 0,
    sceneY: 0,
    sceneVX: 0,
    sceneVY: 0,
    // The typography itself stays front-facing. Pointer energy is routed into
    // the internal world rather than scaling or tilting the wordmark.
    letterScale: 1,
    letterHoverUntil: 0,
    entry: {
      initialized:false, y:0, vy:0, impact:0, impactAt:0,
      scaleX:1, scaleY:1, settled:false, startedAt:performance.now()
    },
  };

  const pointer = {
    x: innerWidth * 0.5,
    y: innerHeight * 0.5,
    nx: 0,
    ny: 0,
    px: innerWidth * 0.5,
    py: innerHeight * 0.5,
    vx: 0,
    vy: 0,
    speed: 0,
    active: false,
    down: false,
    overCanvas: false,
    strokeStart: null,
    glyphHover: false,
    nvx: 0,
    nvy: 0,
    speedN: 0,
    lastT: performance.now(),
  };

  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d');
  const sceneA = document.createElement('canvas');
  const sceneACtx = sceneA.getContext('2d');
  const sceneB = document.createElement('canvas');
  const sceneBCtx = sceneB.getContext('2d');

  // Progressive GPU stage; the established 2D/video renderer stays intact.
  const gpuRenderer = SHOW_MATERIALS ? (window.KBJGpuRenderer?.create(canvas, video) || null) : null;
  let inkRenderer = null;
  let inkPending = !SHOW_MATERIALS && !reduceMotion;
  let layoutKey = '';
  let frameRequest = null;
  function scheduleFrame(){
    if(frameRequest===null && state.running) frameRequest=requestAnimationFrame(frame);
  }

  setupUI();
  setupCursor();
  if (SHOW_MATERIALS) setupVideo();
  // Paint the lightweight wordmark first. Load its exact font explicitly so
  // the GPU relief is built once from the final glyphs, not from fallback type.
  resize();
  const heroFont = `${HERO_PROFILE.weight} 32px ${HERO_PROFILE.family}`;
  const fontReady = document.fonts?.load(heroFont,'KILE JONES') || Promise.resolve();
  Promise.resolve(fontReady).catch(()=>{}).then(()=>{
    resize();
    // Let the static frame and controls paint before synchronous GPU setup.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(inkPending){
        inkPending=false;
        inkRenderer=window.KBJInkRenderer?.create(canvas)||null;
        inkRenderer?.resize(maskCanvas,state.bounds);
        // Same sweep duration and interval, measured from the ready stage.
        state.start=performance.now();
      }
    }));
  });
  document.fonts?.ready.then(() => { if(state.running) resize(); });
  addEventListener('resize', debounce(resize, 80), { passive: true });
  window.visualViewport?.addEventListener('resize',debounce(resize,120),{passive:true});
  addEventListener('orientationchange',()=>setTimeout(resize,120),{passive:true});
  addEventListener('pageshow',event=>{
    if(event.persisted){
      state.last=performance.now();
      resize();
      if(!state.running){state.running=true;scheduleFrame();}
    }
  },{passive:true});
  document.addEventListener('visibilitychange', () => {
    state.running = !document.hidden;
    if (!state.running && frameRequest!==null) {cancelAnimationFrame(frameRequest);frameRequest=null;}
    if (state.running) {
      state.last = performance.now();
      state.lastDraw = 0;
      scheduleFrame();
    }
  });

  scheduleFrame();
  // GitHub Pages controls its own HTTP Cache-Control. A narrowly scoped
  // browser cache retains only the exact versioned homepage assets, never HTML.
  if('serviceWorker' in navigator && location.pathname==='/'){
    const register=()=>navigator.serviceWorker.register('/home-cache-v1.js').catch(()=>{});
    const idle=()=>window.requestIdleCallback ? requestIdleCallback(register,{timeout:5000}) : setTimeout(register,2000);
    if(document.readyState==='complete')idle();
    else window.addEventListener('load',idle,{once:true});
  }

  function setupUI() {
    let menuCloseTimer=0;
    const cancelMenuClose=()=>{clearTimeout(menuCloseTimer);menuCloseTimer=0;};
    const closeAfterPointerLeave=(delay=230)=>{
      if(!finePointer)return;
      cancelMenuClose();
      menuCloseTimer=setTimeout(()=>{
        if(mobileDrawer?.classList.contains('is-open')){
          setMenu(false);
        }
      },delay);
    };
    const setMenu = (open) => {
      if (!menuToggle || !mobileDrawer) return;
      if(!open)cancelMenuClose();
      menuToggle.setAttribute('aria-expanded', String(open));
      mobileDrawer.classList.toggle('is-open', open);
      mobileDrawer.setAttribute('aria-hidden', String(!open));
      mobileDrawer.inert = !open;
    };

    menuToggle?.addEventListener('click', (event) => {
      // Mouse hover already opens this menu. A mouse click must not
      // immediately reverse that opening; touch and keyboard still toggle.
      const open=menuToggle.getAttribute('aria-expanded')==='true';
      setMenu(finePointer && event.detail>0 ? true : !open);
    });
    if(finePointer){
      // Desktop: open by hovering, without requiring a click.
      // Keep a small bridge across the gap between pill and dropdown.
      menuToggle?.addEventListener('pointerenter',()=>{
        cancelMenuClose();setMenu(true);
      },{passive:true});
      menuToggle?.addEventListener('pointerleave',()=>closeAfterPointerLeave(300),{passive:true});
      mobileDrawer?.addEventListener('pointerenter',cancelMenuClose,{passive:true});
      mobileDrawer?.addEventListener('pointerleave',()=>closeAfterPointerLeave(180),{passive:true});
      window.addEventListener('blur',()=>setMenu(false));
    }
    document.addEventListener('click', (e) => {
      if (!menuToggle || !mobileDrawer) return;
      if (menuToggle.contains(e.target) || mobileDrawer.contains(e.target)) return;
      setMenu(false);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

    const updateMusicButton = () => {
      if (!audio || !musicToggle) return;
      const active = !audio.paused && !audio.ended;
      musicToggle.classList.toggle('is-active', active);
      musicToggle.setAttribute('aria-pressed', String(active));
      musicToggle.setAttribute('aria-label', active ? 'Pause background music' : 'Play background music');
    };

    musicToggle?.addEventListener('click', async () => {
      if (!audio) return;
      audio.volume = 0.28;
      if (audio.paused) {
        try { await audio.play(); } catch (_) {}
      } else {
        audio.pause();
      }
      updateMusicButton();
    });

    audio?.addEventListener('play', updateMusicButton);
    audio?.addEventListener('pause', updateMusicButton);
  }

  function setupVideo() {
    if (!video) return;
    if (!video.getAttribute('src') && video.dataset.src) video.src = video.dataset.src;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    const tryPlay = () => {
      if (!reduceMotion && !gpuRenderer) video.play().catch(() => {});
    };
    video.addEventListener('canplay', tryPlay, { once: true });
    tryPlay();
    ['pointerdown', 'touchstart', 'keydown'].forEach((name) => addEventListener(name, tryPlay, { once: true, passive: true }));
  }

  function setupCursor() {
    // Keep a native OS cursor: no oversized rings, trails or hover morphs.
    // Pointer coordinates still drive gentle artwork parallax.
    const updatePointer=(e)=>{
      const x=e.clientX,y=e.clientY,now=performance.now();
      const seconds=Math.max(.004,Math.min(.05,(now-pointer.lastT)/1000||.0167));
      const first=!pointer.active || !pointer.overCanvas || e.type==='pointerdown';
      const dx=first?0:x-pointer.x,dy=first?0:y-pointer.y;
      if(first){pointer.nvx=0;pointer.nvy=0;}
      if(!first && !dx && !dy)return;
      state.lastGesture=now;
      pointer.vx=dx;
      pointer.vy=dy;
      pointer.speed=Math.min(1,Math.hypot(dx,dy)/28);

      // Frame-rate-independent normalized velocity. Raw pointer events can
      // arrive much faster than pointermove; measuring pixels/event made fast
      // hardware mice look artificially slow.
      const instantVX=dx/Math.max(1,state.w)/seconds;
      const instantVY=dy/Math.max(1,state.h)/seconds;
      const a=1-Math.exp(-seconds*22);
      pointer.nvx+=(instantVX-pointer.nvx)*a;
      pointer.nvy+=(instantVY-pointer.nvy)*a;
      pointer.speedN=Math.min(3,Math.hypot(pointer.nvx,pointer.nvy));
      pointer.lastT=now;

      pointer.x=x;pointer.y=y;
      pointer.nx=state.w?(x/state.w)*2-1:0;
      pointer.ny=state.h?(y/state.h)*2-1:0;
      pointer.active=true;
      pointer.overCanvas=x>=0&&y>=0&&x<=state.w&&y<=state.h
        && !e.target?.closest?.('.site-header,.mobile-drawer,.book-feature,.substack-pill');
    };
    // Listen to pointermove unconditionally; raw updates are an additional
    // high-frequency input when the browser provides them, never the only one.
    addEventListener('pointermove',updatePointer,{passive:true});
    if('onpointerrawupdate' in window)
      addEventListener('pointerrawupdate',updatePointer,{passive:true});
    addEventListener('pointerdown',e=>{
      pointer.down=true;
      updatePointer(e);
      // Keep the first point even if a fast swipe crosses several pixels
      // between animation frames. Let the browser own taps on real links.
      if(e.pointerType==='touch' && pointer.overCanvas && !reduceMotion){
        pointer.strokeStart=[e.clientX/state.w,1-e.clientY/state.h];
        if(hero.hasPointerCapture?.(e.pointerId)===false && e.isTrusted)
          hero.setPointerCapture(e.pointerId);
      }
    },{passive:true});
    for(const name of ['pointerup','pointercancel'])
      addEventListener(name,()=>{
        pointer.down=false;
        if(name==='pointercancel')pointer.strokeStart=null;
      },{passive:true});
    const resetPointer=()=>{pointer.active=false;pointer.down=false;pointer.overCanvas=false;};
    addEventListener('blur',resetPointer);
    document.documentElement.addEventListener('pointerleave',resetPointer,{passive:true});
    hero.addEventListener('pointerleave',()=>{pointer.overCanvas=false;},{passive:true});
  }

  function resize() {
    state.w = Math.max(320, canvas.parentElement.clientWidth || innerWidth);
    state.h = Math.max(320, canvas.parentElement.clientHeight || innerHeight);
    state.mobile = state.w <= 700 && state.h >= state.w;
    // Cache the portrait's untransformed bounds. Follow its CSS fade along
    // the vertical axis on phones and the horizontal axis in wider layouts.
    if(portrait){
      state.photoStart=state.mobile ? portrait.offsetTop : portrait.offsetLeft;
      state.photoFade=state.mobile ? portrait.offsetHeight*.38 : portrait.offsetWidth*.42;
    }
    const compact = state.mobile || (coarsePointer && state.h <= 700);

    // iOS Safari is much more sensitive to transient GPU memory pressure.
    // Keep the same visual composition, but start from a lower pixel ceiling.
    const baseBudget = compact
      ? (isIOS ? 1_220_000 : 1_700_000)
      : (isSafari ? 3_050_000 : 3_600_000);
    const pixelBudget=baseBudget*state.qualityScale;
    const baseCap=compact
      ? (isIOS ? 1.32 : 1.5)
      : (isSafari ? 1.58 : 1.75);
    let dpr = Math.min(devicePixelRatio || 1, baseCap*Math.sqrt(state.qualityScale));
    const requested = state.w * state.h * dpr * dpr;
    if (requested > pixelBudget) dpr *= Math.sqrt(pixelBudget / requested);
    state.dpr = Math.max(isIOS?.92:1, dpr);

    const bw = Math.max(1, Math.round(state.w * state.dpr));
    const bh = Math.max(1, Math.round(state.h * state.dpr));
    const fontLoaded = !document.fonts || document.fonts.check(`${HERO_PROFILE.weight} 32px ${HERO_PROFILE.family}`,'KILE JONES');
    const navBottom=menuToggle?.getBoundingClientRect().bottom||58;
    const key=[state.w,state.h,bw,bh,state.dpr,state.mobile,fontLoaded,navBottom].join('|');
    if(key===layoutKey)return;
    layoutKey=key;
    state.staticPainted=false;
    [canvas, maskCanvas, sceneA, sceneB].forEach((c) => { c.width = bw; c.height = bh; });
    canvas.style.width = `${state.w}px`;
    canvas.style.height = `${state.h}px`;

    [ctx, maskCtx, sceneACtx, sceneBCtx].forEach((g) => {
      g.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
    });

    if(!state.entry.initialized){
      state.entry.initialized=true;
      const staticHero=HERO_TRY>=5;
      state.entry.y=(reduceMotion||staticHero)?0:-Math.max(state.h*1.18,720);
      state.entry.vy=0;
      state.entry.startedAt=performance.now();
      state.entry.settled=reduceMotion||staticHero;
    }
    buildMask();
    inkRenderer?.resize(maskCanvas,state.bounds);
    gpuRenderer?.resize(state.w,state.h,state.dpr,maskCanvas,state.qualityScale,isIOS);
    // Put the WebGL plane above the viewport before first paint so there is
    // no flash of the final wordmark followed by a belated fall.
    gpuRenderer?.updatePhysicalTransform?.(state.entry);
  }

  function buildMask() {
    const g = maskCtx;
    g.clearRect(0, 0, state.w, state.h);
    g.fillStyle = INK;
    g.strokeStyle = INK;
    g.textBaseline = 'middle';

    const family = HERO_PROFILE.family;
    const weight = HERO_PROFILE.weight;
    const horizontal = HERO_PROFILE.horizontal * (state.mobile ? .985 : 1);

    // Production typography: KILE / JONES share one size and one left edge.
    // The wordmark is deliberately smaller than the previous full-width build,
    // while the broad glyph strokes retain large windows into the moving worlds.
    if(HERO_TRY>=9){
      const targetW = state.w * (state.mobile ? .90 : .56) / horizontal;
      const navBottom = menuToggle?.getBoundingClientRect().bottom || 58;
      const maxSize = state.mobile ? (state.h*.46-navBottom-54)/1.77 : state.h*.32;
      const size = fitTrackedFont(g,'JONES',family,weight,targetW,maxSize);
      const tracking = size * (state.mobile ? .040 : .045);
      const left = state.w * .045;
      const centerY = state.mobile
        ? Math.max(state.h*.19, navBottom+14+size*.9)
        : state.h*.51;
      const lineGap = Math.min(size * .82, state.h * (state.mobile ? .22 : .30));
      const yTop = centerY - lineGap * .5;
      const yBottom = centerY + lineGap * .5;
      g.font=`${weight} ${size}px ${family}`;
      const markWidth=measureTrackedText(g,'JONES',tracking)*horizontal;
      state.mark={left,width:markWidth,centerY,lineGap};
      state.bounds=[Math.max(0,(left-size*.08)/state.w),Math.max(0,(yTop-size*.63)/state.h),
                    Math.min(1,(left+markWidth+size*.08)/state.w),Math.min(1,(yBottom+size*.63)/state.h)];
      // Lets the Substack button sit just under the name at any screen size.
      const heroBox = document.querySelector('.hero');
      if(heroBox){ heroBox.style.setProperty('--mark-left', left + 'px'); heroBox.style.setProperty('--mark-bottom', (yBottom + size * .46) + 'px'); }

      g.save();
      g.textAlign='left';
      g.translate(left,0);
      g.scale(horizontal,1);
      g.lineJoin='round';
      g.lineCap='round';
      g.font=`${weight} ${size}px ${family}`;
      g.lineWidth=Math.max(.6,size*.0025);
      drawTrackedText(g,'KILE',0,yTop,tracking);
      drawTrackedText(g,'JONES',0,yBottom,tracking);
      g.restore();
      return;
    }

    // Older ?try= modes remain unchanged for regression comparison.
    g.textAlign = 'center';
    const targetW = state.w * .925 / horizontal;
    const top = fitFont(g, 'KILE', family, weight, targetW,
      Math.min(state.w * (state.mobile ? .45 : .59), state.h * (state.mobile ? .275 : .43)));
    const bottom = fitFont(g, 'JONES', family, weight, targetW,
      Math.min(state.w * (state.mobile ? .50 : .64), state.h * (state.mobile ? .33 : .475)));

    const middle = state.h * (state.mobile ? .525 : .535);
    const separation = (top + bottom) * (state.mobile ? .305 : .268);
    g.save();
    g.translate(state.w / 2, 0);
    g.scale(horizontal, 1);
    g.lineJoin = 'round';
    g.font = `${weight} ${top}px ${family}`;
    g.lineWidth = Math.max(.45, top * .0025);
    g.strokeText('KILE', 0, middle - separation);
    g.fillText('KILE', 0, middle - separation);
    g.font = `${weight} ${bottom}px ${family}`;
    g.lineWidth = Math.max(.45, bottom * .0025);
    g.strokeText('JONES', 0, middle + separation);
    g.fillText('JONES', 0, middle + separation);
    g.restore();
  }

  function measureTrackedText(g,text,tracking){
    let width=0;
    for(let i=0;i<text.length;i++){
      width+=g.measureText(text[i]).width;
      if(i<text.length-1) width+=tracking;
    }
    return width;
  }

  function drawTrackedText(g,text,x,y,tracking){
    let cursor=x;
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      g.strokeText(ch,cursor,y);
      g.fillText(ch,cursor,y);
      cursor+=g.measureText(ch).width+(i<text.length-1?tracking:0);
    }
  }

  function fitTrackedFont(g,text,family,weight,targetW,maxSize){
    let lo=16;
    let hi=Math.max(16,maxSize);
    for(let i=0;i<18;i++){
      const mid=(lo+hi)*.5;
      g.font=`${weight} ${mid}px ${family}`;
      const tracking=mid*(state.mobile?.040:.045);
      if(measureTrackedText(g,text,tracking)<=targetW) lo=mid;
      else hi=mid;
    }
    return lo;
  }

  function fitFont(g, text, family, weight, targetW, maxSize) {
    let lo = 16;
    let hi = Math.max(16, maxSize);
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) * 0.5;
      g.font = `${weight} ${mid}px ${family}`;
      if (g.measureText(text).width <= targetW) lo = mid;
      else hi = mid;
    }
    return lo;
  }

  function updateLetterHover() {
    // Run 9 has no glyph-hover scaling. Avoid a synchronous getImageData()
    // readback every rendered frame on the production homepage.
    state.letterScale=1;
    if(HERO_TRY>=9){pointer.glyphHover=false;return;}
    let hit=false;
    if(finePointer&&pointer.active&&pointer.overCanvas&&
       pointer.x>=0&&pointer.x<state.w&&pointer.y>=0&&pointer.y<state.h){
      const bx=Math.floor(pointer.x/state.w*maskCanvas.width);
      const by=Math.floor(pointer.y/state.h*maskCanvas.height);
      if(bx>=0&&by>=0&&bx<maskCanvas.width&&by<maskCanvas.height)
        hit=maskCtx.getImageData(bx,by,1,1).data[3]>42;
    }
    pointer.glyphHover=hit;
  }

  function updateEntry(now,dt){
    const e=state.entry,p=HERO_PROFILE;
    if(reduceMotion||HERO_TRY>=5){e.y=0;e.vy=0;e.scaleX=e.scaleY=1;e.settled=true;return;}
    if(e.settled)return;
    const age=(now-e.startedAt)/1000;
    if(age<p.delay)return;
    e.vy+=p.gravity*dt;
    e.y+=e.vy*dt;
    if(e.y>=0){
      const impact=Math.abs(e.vy);
      e.y=0;
      e.impact=Math.min(1,impact/2100);
      e.impactAt=now;
      e.vy=-impact*p.restitution;
    }
    if(e.y<0)e.vy*=Math.exp(-.12*dt);
    else e.vy*=Math.exp(-p.damping*dt);

    const since=Math.max(0,(now-e.impactAt)/1000);
    const pulse=e.impactAt?e.impact*Math.exp(-p.wobble*.42*since)*Math.cos(p.wobble*since):0;
    e.scaleY=1-p.squash*pulse;
    e.scaleX=1+p.squash*.58*pulse;

    if(age>1.0 && Math.abs(e.vy)<8 && Math.abs(e.y)<.6 && since>.55){
      e.y=0;e.vy=0;e.scaleX=1;e.scaleY=1;e.settled=true;
    }
  }

  function updateMode(now) {
    const sceneParam=new URLSearchParams(location.search).get('scene');
    const force=sceneParam!==null ? Number(sceneParam) : window.__KBJ_FORCE_SCENE;
    if(Number.isInteger(force) && force>=0 && force<MODE_NAMES.length){
      state.mode=force;state.nextMode=(force+1)%MODE_NAMES.length;
      state.mix=0;state.modeStart=now;return;
    }
    const duration=()=>HERO_PROFILE.durations?.[state.mode]||MODE_SECONDS;
    let elapsed=(now-state.modeStart)/1000;
    // Run 8 uses scene-specific holds; carry the exact remainder so long
    // frames never make the choreography drift out of rhythm.
    while(elapsed>=duration()){
      const finishedDuration=duration();
      state.mode=(state.mode+1)%MODE_NAMES.length;
      state.nextMode=(state.mode+1)%MODE_NAMES.length;
      state.modeStart+=finishedDuration*1000;
      elapsed=(now-state.modeStart)/1000;
    }
    const d=duration();
    const trans=HERO_PROFILE.transition||TRANSITION_SECONDS;
    const start=d-trans;
    const x=Math.max(0,Math.min(1,(elapsed-start)/trans));
    state.mix=x*x*(3-2*x);
  }

  function updateAdaptiveQuality(now,fps){
    if(HERO_TRY<9 || reduceMotion) return;
    const target=state.targetFps;
    const sinceChange=now-state.qualityChangedAt;
    if(now-state.start<6000 || sinceChange<4500) return;

    if(fps<target*.72){
      state.lowFpsWindows++;
      state.highFpsWindows=0;
    }else if(fps>target*.92){
      state.highFpsWindows++;
      state.lowFpsWindows=0;
    }else{
      state.lowFpsWindows=Math.max(0,state.lowFpsWindows-1);
      state.highFpsWindows=0;
    }

    const steps=isIOS?[1,.82,.68]:[1,.86,.72];
    if(state.lowFpsWindows>=3 && state.qualityLevel<steps.length-1){
      state.qualityLevel++;
      state.qualityScale=steps[state.qualityLevel];
      state.qualityReason='sustained-low-fps';
      state.qualityChangedAt=now;
      state.lowFpsWindows=state.highFpsWindows=0;
      resize();
    }else if(state.highFpsWindows>=8 && state.qualityLevel>0){
      state.qualityLevel--;
      state.qualityScale=steps[state.qualityLevel];
      state.qualityReason='recovered';
      state.qualityChangedAt=now;
      state.lowFpsWindows=state.highFpsWindows=0;
      resize();
    }
  }

    function frame(now) {
    frameRequest=null;
    if (!state.running) return;
    scheduleFrame();
    // The figure gallery has its own inexpensive motion; stop drawing the
    // hidden WebGL hero while visitors are below it.
    if(window.scrollY>=state.h){
      state.modeStart+=Math.max(0,now-state.last);
      state.last=now;
      return;
    }
    // Hardware-aware redraw budget: pointer coordinates are still sampled at
    // full frequency; expensive material and alpha masks are not.
    const targetFps=state.mobile || coarsePointer ? 30 : HERO_TRY>=9 ? 60 : 50;
    state.targetFps=targetFps;
    const interval = 1000 / targetFps;
    const sinceDraw=now-state.lastDraw;
    if(sinceDraw<interval-.85)return;
    state.lastDraw=now-Math.max(0,Math.min(interval-.01,sinceDraw-interval));

    const elapsed = Math.max(0.001, (now - state.last) / 1000);
    // Fluid simulation clamps to 50ms for numerical stability; the visual
    // hover spring must instead use real wall time so the title still returns
    // smoothly under low FPS, software WebGL or heavy mobile GPU load.
    const dt = Math.min(0.05, elapsed);
    state.last = now;
    const t = (now - state.start) / 1000;
    if(HERO_TRY>=9 && pointer.active){
      const idle=(now-pointer.lastT)/1000;
      if(idle>.032){
        // Preserve a short physical tail after a mouse gesture, then let it
        // decay continuously rather than freezing the last velocity sample.
        const tail=Math.exp(-Math.min(.05,elapsed)*2.15);
        pointer.nvx*=tail;
        pointer.nvy*=tail;
        pointer.speedN=Math.hypot(pointer.nvx,pointer.nvy);
      }
    }
    updateLetterHover();
    updateEntry(now,Math.min(.05,elapsed));
    if (!SHOW_MATERIALS) {
      if(reduceMotion && state.staticPainted)return;
      drawCleanWordmark(dt,now);
      state.staticPainted=true;
      window.__KBJ_DIAGNOSTICS = {
        renderer:state.cleanGpuActive ? 'WebGL2 fluid ink reveal' : 'Canvas 2D ink reveal',heroTry:HERO_TRY,
        materialsEnabled:false,parallax:[+state.cleanX.toFixed(2),+state.cleanY.toFixed(2)],
        scene:[+state.sceneX.toFixed(2),+state.sceneY.toFixed(2)],
        warp:[+state.cleanWarpX.toFixed(3),+state.cleanWarpY.toFixed(3)],
        trail:[+state.cleanTrailX.toFixed(3),+state.cleanTrailY.toFixed(3)],
        viewport:[state.w,state.h],dpr:+state.dpr.toFixed(2),
        reducedMotion:reduceMotion,isIOS,isSafari
      };
      return;
    }
    updateMode(now);

    // The GPU draws the actual glyph mask and footage without readback.
    // If the CDN blocks CORS or WebGL fails, the original pipeline runs.
    const gpuActive = !!gpuRenderer?.render({
      now, dt, pointer, mode:state.mode, nextMode:state.nextMode,
      mix:state.mix, reducedMotion:reduceMotion,
      letterScale:state.letterScale,
      entry:state.entry, heroTry:HERO_TRY,
      parallaxGain:HERO_PROFILE.parallax, oilGain:HERO_PROFILE.oil,
      materialQuality:HERO_PROFILE.material||0,
      qualityScale:state.qualityScale,isIOS
    });
    if (gpuActive) {
      canvas.style.visibility = 'hidden';
      state.frames++;
      if (now - state.fpsMark >= 1000) {
        state.fps = Math.round(state.frames * 1000 / (now - state.fpsMark));
        updateAdaptiveQuality(now,state.fps);
        state.frames = 0;
        state.fpsMark = now;
      }
      window.__KBJ_DIAGNOSTICS = {
        renderer:'WebGL2 GPU',fps:state.fps,
        mode:MODE_NAMES[state.mode],nextMode:MODE_NAMES[state.nextMode],
        mix:+state.mix.toFixed(3), dpr:+state.dpr.toFixed(2),
        videoReady:true,
        modeSeconds:HERO_PROFILE.durations?.[state.mode]||MODE_SECONDS,
        transitionSeconds:HERO_PROFILE.transition||TRANSITION_SECONDS,
        solidColors:SOLID_COLORS,
        letterScale:+state.letterScale.toFixed(4),
        letterHover:pointer.glyphHover,
        heroTry:HERO_TRY,heroProfile:HERO_PROFILE.name,
        parallaxGain:HERO_PROFILE.parallax,oilGain:HERO_PROFILE.oil,
        materialQuality:HERO_PROFILE.material||0,
        qualityScale:+state.qualityScale.toFixed(2),
        qualityLevel:state.qualityLevel,qualityReason:state.qualityReason,
        targetFps:state.targetFps,isIOS,isSafari,
        entrySettled:state.entry.settled,
        gpu:gpuRenderer.diagnostic()
      };
      return;
    }
    canvas.style.visibility = 'visible';

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, state.w, state.h);

    // Canvas fallback follows the same physical entrance transform.
    ctx.save();
    ctx.translate(state.w/2,state.h/2 + state.entry.y);
    ctx.scale(state.entry.scaleX,state.entry.scaleY);
    ctx.translate(-state.w/2,-state.h/2);
    ctx.fillStyle = INK;
    ctx.drawImage(maskCanvas, 0, 0, state.w, state.h);
    ctx.restore();

    renderMode(sceneACtx, state.mode, t, dt);
    compositeMasked(sceneA, 1 - state.mix);

    if (state.mix > 0.001) {
      renderMode(sceneBCtx, state.nextMode, t, dt);
      compositeMasked(sceneB, state.mix);
    }

    state.frames++;
    if (now - state.fpsMark >= 1000) {
      state.fps = Math.round((state.frames * 1000) / (now - state.fpsMark));
      updateAdaptiveQuality(now,state.fps);
      state.frames = 0;
      state.fpsMark = now;
    }

    window.__KBJ_DIAGNOSTICS = {
      mode: MODE_NAMES[state.mode],
      nextMode: MODE_NAMES[state.nextMode],
      mix: +state.mix.toFixed(3),
      fps: state.fps,
      dpr: +state.dpr.toFixed(2),
      viewport: [state.w, state.h],
      pointer: [Math.round(pointer.x), Math.round(pointer.y)],
      modeSeconds:HERO_PROFILE.durations?.[state.mode]||MODE_SECONDS,
      transitionSeconds:HERO_PROFILE.transition||TRANSITION_SECONDS,
      solidColors:SOLID_COLORS,
      letterScale:+state.letterScale.toFixed(4),
      letterHover:pointer.glyphHover,
      heroTry:HERO_TRY,heroProfile:HERO_PROFILE.name,
      parallaxGain:HERO_PROFILE.parallax,oilGain:HERO_PROFILE.oil,
      materialQuality:HERO_PROFILE.material||0,
      qualityScale:+state.qualityScale.toFixed(2),
      qualityLevel:state.qualityLevel,qualityReason:state.qualityReason,
      targetFps:state.targetFps,isIOS,isSafari,
      entrySettled:state.entry.settled,
      rawPointerInput: 'onpointerrawupdate' in window,
      videoReady: !!video && video.readyState >= 2,
      renderer: 'original Canvas 2D fallback',
      gpu: gpuRenderer?.diagnostic() || {status:'not supported or reduced motion'},
    };
  }

  // Critically damped pointer response: stable across frame rates and without
  // the overshoot that makes a plain wordmark feel like a floating card.
  function springAxis(position, velocity, target, dt, omega = 15) {
    const f = 1 + 2 * omega * dt;
    const inv = 1 / (f + omega * omega * dt * dt);
    return [
      (f * position + dt * velocity + omega * omega * dt * dt * target) * inv,
      (velocity + omega * omega * dt * (target - position)) * inv
    ];
  }

  // A brief, interruptible pass over the type shows touch users the interaction.
  // Keep the white field still between passes and let input take over immediately.
  function guidedSweep(now) {
    if(reduceMotion || inkPending || !state.mark || pointer.down || mobileDrawer?.classList.contains('is-open'))return null;
    const age=(now-(state.lastGesture??state.start))*.001;
    const delay=state.lastGesture===null ? .55 : 9;
    if(age<delay)return null;
    const t=((age-delay)%12)/1.56;
    if(t>1)return null;
    const {left,width,centerY,lineGap}=state.mark;
    const arc=t*t*(3-2*t);
    const x=(left+width*(.055+.82*arc))/state.w;
    const y=(centerY+lineGap*(-.45+.95*arc+.24*Math.sin(arc*7.2-1.5)))/state.h;
    const envelope=Math.min(1,t*7,(1-t)*7);
    return {x,y,strength:envelope*.52,light:(arc-.5)*envelope};
  }

  function drawCleanWordmark(dt,now) {
    const strokeStart=pointer.strokeStart;
    pointer.strokeStart=null;
    const activeInput = !reduceMotion && (!!strokeStart ||
      (pointer.active && pointer.overCanvas && (!coarsePointer || pointer.down)));
    const nx = activeInput ? Math.max(-1,Math.min(1,pointer.nx)) : 0;
    const ny = activeInput ? Math.max(-1,Math.min(1,pointer.ny)) : 0;
    const sweep=strokeStart ? null : guidedSweep(now);
    // The surface moves within its viewport; never translate the viewport
    // itself and expose empty gutters along its edges.
    [state.sceneX,state.sceneVX] = springAxis(state.sceneX,state.sceneVX,
      -nx*Math.min(state.mobile?10:18,state.w*.018),dt,8);
    [state.sceneY,state.sceneVY] = springAxis(state.sceneY,state.sceneVY,
      -ny*Math.min(state.mobile?7:12,state.h*.015),dt,8);
    if(portrait){
      const transform=`translate3d(${state.sceneX.toFixed(2)}px,${state.sceneY.toFixed(2)}px,0)`;
      if(portrait.style.transform!==transform)portrait.style.transform=transform;
    }
    if(hero.style.transform!=='none')hero.style.transform='none';
    const targetX = nx * Math.min(state.mobile?5:12,state.w*.012);
    const targetY = ny * Math.min(state.mobile?4:8,state.h*.010);
    [state.cleanX,state.cleanVX] = springAxis(state.cleanX,state.cleanVX,targetX,dt);
    [state.cleanY,state.cleanVY] = springAxis(state.cleanY,state.cleanVY,targetY,dt);
    const warpTargetX = activeInput ? Math.max(-.65,Math.min(.65,pointer.nvx*.22)) : 0;
    const warpTargetY = activeInput ? Math.max(-.65,Math.min(.65,pointer.nvy*.22)) : 0;
    [state.cleanWarpX,state.cleanWarpVX] = springAxis(state.cleanWarpX,state.cleanWarpVX,warpTargetX,dt);
    [state.cleanWarpY,state.cleanWarpVY] = springAxis(state.cleanWarpY,state.cleanWarpVY,warpTargetY,dt);
    const anchorX = nx;
    const anchorY = ny;
    [state.cleanTrailX,state.cleanTrailVX] = springAxis(state.cleanTrailX,state.cleanTrailVX,anchorX,dt,9);
    [state.cleanTrailY,state.cleanTrailVY] = springAxis(state.cleanTrailY,state.cleanTrailVY,anchorY,dt,9);
    const photoEdge=state.photoStart+(state.mobile ? state.sceneY : state.sceneX);
    const fade=state.photoFade;
    const photoAxis=fade ? [state.mobile ? 0 : state.w/fade,
      state.mobile ? state.h/fade : 0,-photoEdge/fade] : [0,0,0];
    state.cleanGpuActive = !!inkRenderer?.render({
      photoAxis,strokeStart,
      width:state.w,height:state.h,x:state.cleanX,y:state.cleanY,
      pointerX:nx,pointerY:ny,
      trailX:state.cleanTrailX,trailY:state.cleanTrailY,
      impulseX:state.cleanWarpX,impulseY:state.cleanWarpY,
      time:(performance.now()-state.start)/1000,energy:activeInput?pointer.speedN:0,
      active:activeInput,dt,sweep
    });
    if (state.cleanGpuActive) {
      canvas.style.visibility = 'hidden';
      return;
    }
    canvas.style.visibility = 'visible';
    ctx.setTransform(state.dpr,0,0,state.dpr,0,0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    drawSurfaceFallback(ctx,state.w,state.h,activeInput,sweep,photoEdge,strokeStart);
  }

  function drawSurfaceFallback(g,w,h,active,sweep,photoEdge,strokeStart) {
    const now=performance.now();
    g.clearRect(0,0,w,h);
    g.drawImage(maskCanvas,state.cleanX,state.cleanY,w,h);
    const idle=!!sweep;
    const seconds=(now-state.start)/1000;
    const inkX=idle?w*sweep.x:pointer.x;
    const inkY=idle?h*sweep.y:pointer.y;
    if((!idle&&!active)||idle!==state.inkWasIdle){state.lastInkPoint=null;state.inkWasIdle=idle;}
    if(strokeStart)state.lastInkPoint={x:strokeStart[0]*w,y:(1-strokeStart[1])*h};
    const moved=!state.lastInkPoint || Math.hypot(inkX-state.lastInkPoint.x,inkY-state.lastInkPoint.y)>5;
    if(strokeStart || ((active||idle) && now-state.lastInkAt>25 && moved)){
      const old=state.lastInkPoint||{x:inkX,y:inkY};
      const distance=Math.hypot(inkX-old.x,inkY-old.y);
      const steps=Math.min(32,Math.max(1,Math.ceil(distance/34)));
      for(let i=1;i<=steps;i++){
        const fraction=i/steps;
        state.inkBlobs.push({x:old.x+(inkX-old.x)*fraction,
          y:old.y+(inkY-old.y)*fraction,at:now,r:Math.max(24,Math.min(w,h)*(idle?.073:.09)),phase:seconds*2+i});
      }
      state.lastInkAt=now;state.lastInkPoint={x:inkX,y:inkY};
    }
    state.inkBlobs=state.inkBlobs.filter(b=>now-b.at<1900).slice(-100);
    if(!state.inkBlobs.length)return;
    const area=sceneBCtx,metal=sceneACtx;
    area.clearRect(0,0,w,h);
    for(const blob of state.inkBlobs){
      const life=1-(now-blob.at)/1900;
      area.fillStyle='#000';
      area.beginPath();area.ellipse(blob.x,blob.y,blob.r*(.65+life*.35),blob.r*(.54+life*.3),blob.phase*.37,0,Math.PI*2);area.fill();
      area.beginPath();area.ellipse(blob.x+blob.r*.38*Math.sin(blob.phase),blob.y+blob.r*.28*Math.cos(blob.phase),blob.r*(.3+life*.18),blob.r*(.21+life*.13),-blob.phase*.52,0,Math.PI*2);area.fill();
    }
    if(state.photoFade){
      const end=photoEdge+state.photoFade;
      const wash=state.mobile ? area.createLinearGradient(0,photoEdge,0,end)
        : area.createLinearGradient(photoEdge,0,end,0);
      wash.addColorStop(0,'#000');
      wash.addColorStop(1,'rgba(26,30,42,.6)');
      area.globalCompositeOperation='source-in';
      area.fillStyle=wash;area.fillRect(0,0,w,h);
      area.globalCompositeOperation='source-over';
      // A bright rim remains legible even on the dark shirt and background.
      g.shadowColor='rgba(227,233,255,.95)';
      g.shadowBlur=5*state.dpr;
    }
    g.drawImage(sceneB,0,0,w,h);
    g.shadowBlur=0;
    metal.clearRect(0,0,w,h);
    metal.drawImage(maskCanvas,state.cleanX,state.cleanY,w,h);
    metal.globalCompositeOperation='source-in';
    const shine=metal.createLinearGradient(0,h*.24,w*.5,h*.8);
    shine.addColorStop(0,'#363942');shine.addColorStop(.26,'#c4cad5');
    shine.addColorStop(.52,'#61656f');shine.addColorStop(.69,'#f2f3f6');shine.addColorStop(1,'#777b87');
    metal.fillStyle=shine;metal.fillRect(0,0,w,h);
    metal.globalCompositeOperation='destination-in';metal.drawImage(sceneB,0,0,w,h);
    metal.globalCompositeOperation='source-over';
    g.drawImage(sceneA,0,0,w,h);
  }

  function renderMode(g, mode, t, dt) {
    g.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, state.w, state.h);

    // Canvas2D accessibility / device fallback matches the live GPU colors.
    // No 3D objects, videos, gradients, or blending between frames.
    g.fillStyle = SOLID_COLORS[mode % SOLID_COLORS.length];
    g.fillRect(0, 0, state.w, state.h);
  }

  function compositeMasked(scene, alpha) {
    if (alpha <= 0) return;
    const g = scene === sceneA ? sceneACtx : sceneBCtx;
    g.save();
    g.globalCompositeOperation = 'destination-in';
    g.globalAlpha = 1;
    g.translate(state.w/2,state.h/2);
    g.scale(state.letterScale,state.letterScale);
    g.translate(-state.w/2,-state.h/2);
    g.drawImage(maskCanvas, 0, 0, state.w, state.h);
    g.restore();

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(scene, 0, 0, state.w, state.h);
    ctx.restore();
  }


  // Full-bleed moving foil environment: letters are windows onto a scene,
  // not isolated tiny pictures pasted in black glyphs.
  // The background is real moving footage. The GPU fluid is a translucent
  // reveal on top, rather than another full-screen flat illustration.
  function drawFluidOverlay(g, t, material, opacity) {
    const fluid = window.KBJEnvironment?.render(material,state.w,state.h,t,
      pointer.nx,pointer.ny,pointer.active && pointer.overCanvas && !reduceMotion,!reduceMotion);
    if(!fluid) return;
    g.save();
    g.globalAlpha=opacity;
    g.drawImage(fluid,0,0,state.w,state.h);
    g.restore();
  }

  function drawFoilWorld(g, t) {
    drawVideo(g,t);
    drawFluidOverlay(g,t,1,.97);
  }

  function drawLiquidSilver(g, t) {
    drawVideo(g,t);
    drawFluidOverlay(g,t,2,.97);
  }

  function drawVideo(g, t) {
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      // Neutral fallback while media initializes.
      g.fillStyle = '#111';
      g.fillRect(0, 0, state.w, state.h);
      for (let y = 0; y < state.h; y += 6) {
        const v = 25 + ((y / 6) % 3) * 8;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(0, y, state.w, 3);
      }
      return;
    }

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const scale = Math.max(state.w / vw, state.h / vh) * 1.012;
    const dw = vw * scale;
    const dh = vh * scale;
    const maxShiftX = Math.max(0, (dw - state.w) * .46);
    const maxShiftY = Math.max(0, (dh - state.h) * .46);
    const x = (state.w - dw) * .5 - pointer.nx * Math.min(maxShiftX, state.w * .08) + Math.sin(t * .12) * 5;
    const y = (state.h - dh) * .5 - pointer.ny * Math.min(maxShiftY, state.h * .075);
    g.drawImage(video, x, y, dw, dh);
  }

  function smoothstep(x) {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  }

  function debounce(fn, ms) {
    let timer = 0;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }
})();
