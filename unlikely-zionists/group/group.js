(() => {
  'use strict';
  const config=window.UnlikelyZionistsCommunity;
  const byId=id=>document.getElementById(id);
  const room=byId('group-room'),cover=byId('room-cover'),video=byId('group-video');
  const enter=byId('room-open'),back=byId('group-back'),direct=byId('group-call');
  const message=byId('room-status'),signup=byId('group-signup');
  const form=byId('group-form'),submit=byId('group-submit'),status=byId('group-status');
  let roomURL;
  try{
    roomURL=new URL(config.room);
    if(roomURL.origin!=='https://meet.jit.si'||!/^\/[A-Za-z0-9_-]+$/.test(roomURL.pathname))throw Error();
  }catch{
    message.textContent='The room is unavailable. Please try again later.';
    signup.hidden=true;
    return;
  }
  roomURL.hash='config.startWithAudioMuted=true&config.startWithVideoMuted=true&config.prejoinConfig.enabled=true';
  let meeting=null,loading=null,attempt=0,registeredName='',busy=false;
  function loadAPI(){
    if(window.JitsiMeetExternalAPI)return Promise.resolve();
    if(loading)return loading;
    loading=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      const timer=setTimeout(fail,12000);
      function fail(){
        clearTimeout(timer);
        script.onload=script.onerror=null;
        script.remove();
        loading=null;
        reject(new Error('Video service unavailable'));
      }
      script.src='https://meet.jit.si/external_api.js';
      script.referrerPolicy='no-referrer';
      script.onload=()=>{
        if(!window.JitsiMeetExternalAPI)return fail();
        clearTimeout(timer);
        resolve();
      };
      script.onerror=fail;
      document.head.append(script);
    });
    return loading;
  }
  function closeRoom(focus=true,retry=false){
    attempt++;
    const call=meeting;
    if(!retry){registeredName="";direct.hidden=true;direct.removeAttribute("href");enter.textContent="Join the room";}
    else enter.textContent="Retry connection";
    meeting=null;
    try{call?.dispose();}finally{
      video.replaceChildren();
      room.classList.remove('is-open');
      video.hidden=true;
      cover.hidden=false;
      enter.disabled=false;
      back.hidden=true;
      message.textContent='';
      if(focus)enter.focus({preventScroll:true});
    }
  }
  async function openRoom(){
    if(enter.disabled||meeting)return;
    const id=++attempt;
    enter.disabled=true;
    back.hidden=false;
    direct.href=roomURL.href;
    direct.hidden=false;
    message.textContent='Opening Jitsi…';
    try{
      await loadAPI();
      if(id!==attempt)return;
      const call=new window.JitsiMeetExternalAPI(roomURL.host,{
        roomName:roomURL.pathname.slice(1),width:'100%',height:'100%',parentNode:video,
        userInfo:{displayName:registeredName},
        configOverwrite:{startWithAudioMuted:true,startWithVideoMuted:true,prejoinConfig:{enabled:true}}
      });
      meeting=call;
      const frame=call.getIFrame();
      frame.title='The Unlikely Zionists group call';
      frame.setAttribute('allow','camera; microphone; fullscreen; display-capture; autoplay');
      call.addListener('readyToClose',()=>{if(id===attempt)closeRoom();});
      call.addListener('errorOccurred',e=>{
        if(id===attempt&&e?.type==='CONFERENCE'&&e?.details?.isFatal){
          closeRoom(true,true);
          message.textContent='The call could not connect. Try opening it in Jitsi.';
        }
      });
      room.classList.add('is-open');
      video.hidden=false;
      cover.hidden=true;
      message.textContent='';
      room.scrollIntoView({block:'start',behavior:'instant'});
      frame.focus({preventScroll:true});
    }catch{
      if(id!==attempt)return;
      closeRoom(true,true);
      message.textContent='The video screen could not load. Try again or open the room in Jitsi.';
    }
  }
  back.addEventListener('click',()=>closeRoom());
  const preview=byId('preview'),camera=byId('preview-camera'),previewButton=byId('preview-button');
  const fields=byId('request-fields'),purpose=byId('purpose'),details=byId('request-details');
  const name=byId('group-name'),email=byId('group-email');
  const endpoint=config.endpoint;
  const actions={
    join:{title:'Join the room',info:'Kile receives your name and email. Your name will appear in Jitsi.',button:'Continue to live room',success:'Your request was received.'},
    signup:{title:'Sign up',info:'Leave your details with Kile for group updates.',button:'Sign up',success:'Thank you for signing up for group updates.'},
    post:{title:'Submit a post',info:'Kile will review your post before anything appears publicly.',label:'YOUR POST',button:'Send for review',success:'Your post was submitted to Kile for review.'},
    lead:{title:'Lead a conversation',info:'Tell Kile what you would like to discuss and when you are available.',label:'TOPIC AND AVAILABILITY',button:'Offer to lead',success:'Your proposal was submitted to Kile.'}
  };
  let cameraAttempt=0,selected='';
  const drafts={post:'',lead:''};
  function stopPreview(){
    cameraAttempt++;
    camera.srcObject?.getTracks().forEach(track=>track.stop());
    camera.srcObject=null;
    preview.hidden=true;
    previewButton.disabled=false;
    if(!meeting)cover.hidden=false;
  }
  previewButton.hidden=!navigator.mediaDevices?.getUserMedia;
  previewButton.addEventListener('click',async()=>{
    if(meeting||busy||enter.disabled)return;
    const token=++cameraAttempt;
    previewButton.disabled=true;
    message.textContent='';
    room.scrollIntoView({block:'nearest'});
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user'}});
      if(cameraAttempt!==token){stream.getTracks().forEach(track=>track.stop());return;}
      camera.srcObject=stream;cover.hidden=true;preview.hidden=false;
      await camera.play();
      if(cameraAttempt===token)byId('preview-stop').focus({preventScroll:true});
    }catch{
      if(cameraAttempt===token){
        stopPreview();
        message.textContent='Camera preview is unavailable. You can still join and listen.';
      }
    }
  });
  byId('preview-stop').addEventListener('click',()=>{stopPreview();previewButton.focus({preventScroll:true});});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPreview();});
  window.addEventListener('pagehide',()=>{stopPreview();closeRoom(false);});
  const sync=()=>{submit.disabled=busy||!selected||!form.checkValidity()||!name.value.trim()||(!details.disabled&&!details.value.trim());};
  function selectAction(value){
    if(busy||!Object.hasOwn(actions,value))return;
    if(selected==='post'||selected==='lead')drafts[selected]=details.value;
    stopPreview();
    const action=actions[value];
    selected=value;
    form.elements.group_action.value=value;
    fields.hidden=false;fields.disabled=false;
    byId('request-title').textContent=action.title;
    byId('request-description').textContent=action.info;
    byId('details-wrap').hidden=details.disabled=!action.label;
    details.required=!!action.label;
    details.value=drafts[value]||'';
    byId('details-label').textContent=action.label||'';
    submit.textContent=action.button;
    status.textContent='';
    sync();
  }
  purpose.addEventListener('change',e=>{
    selectAction(e.target.value);
    if(e.target.matches(':focus-visible'))return;
    signup.scrollIntoView({block:'start'});
  });
  enter.disabled=false;
  function requestEntry(){
    if(busy)return;
    stopPreview();
    if(registeredName)return openRoom();
    selectAction('join');
    signup.scrollIntoView({block:'start'});
    name.focus({preventScroll:true});
  }
  enter.addEventListener('click',requestEntry);
  byId('preview-join').addEventListener('click',requestEntry);
  async function confirmReceipt(reference){
    for(let i=0;i<10;i++){
      const response=await fetch(endpoint+'?'+new URLSearchParams({action:'receipt',reference}),{
        credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)
      });
      const result=await response.json();
      if(!response.ok||!result?.ok)throw Error();
      if(result.saved)return;
      await new Promise(resolve=>setTimeout(resolve,1500));
    }
    throw Error();
  }
  form.addEventListener('input',sync);
  form.addEventListener('change',sync);
  if(form.elements.group_action.value)selectAction(form.elements.group_action.value);
  sync();
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    sync();
    if(submit.disabled||!form.reportValidity()||byId('group-website').value)return;
    if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint||'')){
      status.textContent='The form is temporarily unavailable.';
      return;
    }
    if(selected==='join'&&meeting){room.scrollIntoView();return;}
    stopPreview();
    const value=selected;
    name.value=name.value.trim();
    email.value=email.value.trim();
    const displayName=name.value;
    busy=true;sync();form.setAttribute('aria-busy','true');status.textContent='Sending…';
    try{
      const dispatch=window.UnlikelyZionistsMail.send(form,'Group request');
      purpose.disabled=fields.disabled=true;
      const receipt=await dispatch;
      if(!receipt?.received||!receipt.stored)throw Error();
      await confirmReceipt(receipt.id);
      form.reset();
      if(value==='post'||value==='lead')drafts[value]='';
      selected='';fields.hidden=true;
      status.textContent=actions[value].success;
      if(value==='join'){
        registeredName=displayName;
        await openRoom();
      }
    }catch{
      status.textContent='We could not confirm your request. Please wait before trying again, or use Contact below.';
    }finally{
      busy=false;
      purpose.disabled=false;fields.disabled=fields.hidden;
      form.removeAttribute('aria-busy');sync();
    }
  });
})();
