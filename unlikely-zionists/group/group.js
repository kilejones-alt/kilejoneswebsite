(() => {
  'use strict';
  const config=window.UnlikelyZionistsCommunity;
  const endpoint=config?.endpoint;
  const layout=document.querySelector('.group-layout');
  const form=document.getElementById('group-form'),submit=document.getElementById('group-submit');
  const status=document.getElementById('group-status'),room=document.getElementById('group-room');
  const video=document.getElementById('group-video');
  let busy=false,meeting=null,meetingLoader=null;
  const configured=()=>/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint||'');
  const sync=()=>{submit.disabled=busy||!form.checkValidity();};
  async function request(params){
    if(!configured())throw new Error('unavailable');
    const response=await fetch(endpoint+'?'+new URLSearchParams(params),{
      credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)
    });
    const result=await response.json();
    if(!response.ok||!result?.ok)throw new Error('unavailable');
    return result;
  }
  async function confirmReceipt(reference){
    // A relay acceptance is not proof that the private Sheet has saved a row.
    for(let attempt=0;attempt<10;attempt++){
      const receipt=await request({action:'receipt',reference});
      if(receipt.saved)return;
      await new Promise(resolve=>setTimeout(resolve,1500));
    }
    throw new Error('unconfirmed');
  }
  function loadMeetingAPI(){
    if(window.JitsiMeetExternalAPI)return Promise.resolve();
    if(meetingLoader)return meetingLoader;
    meetingLoader=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='https://meet.jit.si/external_api.js';
      script.onload=()=>window.JitsiMeetExternalAPI?resolve():reject(new Error('meeting API unavailable'));
      script.onerror=()=>reject(new Error('meeting API unavailable'));
      document.head.append(script);
    });
    return meetingLoader;
  }
  async function startMeeting(displayName){
    const roomURL=new URL(config.room);
    if(roomURL.origin!=='https://meet.jit.si')throw new Error('meeting room unavailable');
    await loadMeetingAPI();
    if(room.hidden)return;
    meeting=new window.JitsiMeetExternalAPI(roomURL.host,{
      roomName:roomURL.pathname.slice(1),width:'100%',height:'100%',parentNode:video,
      userInfo:{displayName}
    });
    meeting.getIFrame()?.setAttribute('allow','camera; microphone; fullscreen; display-capture; autoplay');
  }
  function stopMeeting(){
    meeting?.dispose();meeting=null;video.replaceChildren();
  }
  form.addEventListener('input',sync);form.addEventListener('change',sync);sync();
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(busy||!form.reportValidity())return;
    if(!configured()){status.textContent='We could not confirm delivery. Please wait before trying again, or use the email link below.';return;}
    busy=true;sync();form.setAttribute('aria-busy','true');status.textContent='Sending…';
    try{
      const displayName=document.getElementById('group-name').value.trim();
      const receipt=await window.UnlikelyZionistsMail.send(form,'Group request');
      await confirmReceipt(receipt.id);
      form.hidden=true;room.hidden=false;layout.classList.add('is-in-room');status.textContent='';form.reset();
      document.getElementById('group-call').href=config.room;
      try{await startMeeting(displayName);}catch(error){console.warn('Embedded group conversation unavailable:',error.message);}
      document.getElementById('group-call').focus();
    }catch(error){console.warn('Group submission was not confirmed:',error.message);status.textContent='We could not confirm delivery. Please wait before trying again, or use the email link below.';}
    finally{busy=false;form.removeAttribute('aria-busy');sync();}
  });
  document.getElementById('group-back').addEventListener('click',()=>{
    stopMeeting();room.hidden=true;form.hidden=false;layout.classList.remove('is-in-room');
    document.getElementById('group-name').focus();
  });
  window.addEventListener('pagehide',stopMeeting);
})();
