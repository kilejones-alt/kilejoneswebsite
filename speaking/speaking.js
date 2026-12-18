const t=document.querySelector('.nav-toggle'),n=document.querySelector('.nav-content');
function setMenu(open){t.setAttribute('aria-expanded',String(open));n.hidden=!open;}
t.addEventListener('click',()=>setMenu(n.hidden));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!n.hidden){setMenu(false);t.focus();}});
document.addEventListener('click',e=>{if(!e.target.closest('nav')&&!n.hidden)setMenu(false);});
